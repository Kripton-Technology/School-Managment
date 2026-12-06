import NextAuth, { CredentialsSignin, type DefaultSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { eq, or } from "drizzle-orm";
import { headers } from "next/headers";
import { z } from "zod";
import {
  createSchoolDb,
  schoolSchema,
  PostgresRateLimiter,
  type SchoolRole,
} from "@sms/shared";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: SchoolRole;
      userType: "user" | "student";
      sessionVersion: number;
      mustChangePassword: boolean;
    } & DefaultSession["user"];
  }

  interface User {
    id: string;
    role: SchoolRole;
    userType: "user" | "student";
    sessionVersion: number;
    mustChangePassword: boolean;
  }
}

class RateLimitedError extends CredentialsSignin {
  code = "RATE_LIMITED";
}

const loginSchema = z.object({
  identifier: z.string().min(1),
  secret: z.string().min(1),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  session: {
    strategy: "jwt",
    maxAge: 7 * 24 * 60 * 60, // 7 days
  },
  pages: {
    signIn: "/login",
  },
  providers: [
    Credentials({
      credentials: {
        identifier: { label: "Student ID, email, or phone", type: "text" },
        secret: { label: "PIN or password", type: "password" },
      },
      async authorize(rawCredentials) {
        const parsed = loginSchema.safeParse(rawCredentials);
        if (!parsed.success) return null;

        const identifier = parsed.data.identifier.trim();
        const lowerIdentifier = identifier.toLowerCase();
        const db = createSchoolDb();

        const hdrs = await headers();
        const clientIp =
          hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() ||
          hdrs.get("x-real-ip") ||
          "unknown";

        const limiter = new PostgresRateLimiter(
          db,
          schoolSchema.schoolRateLimits
        );
        const rateCheck = await limiter.check({
          key: `school_login:${lowerIdentifier}:${clientIp}`,
          limit: 15,
          windowSeconds: 900,
        });
        if (!rateCheck.allowed) {
          throw new RateLimitedError();
        }

        // 1. Try staff / parent user by email or phone
        const [staffOrParent] = await db
          .select()
          .from(schoolSchema.users)
          .where(
            or(
              eq(schoolSchema.users.email, lowerIdentifier),
              eq(schoolSchema.users.phone, identifier)
            )
          )
          .limit(1);

        if (staffOrParent) {
          if (!staffOrParent.isActive) return null;
          const ok = await bcrypt.compare(
            parsed.data.secret,
            staffOrParent.passwordHash
          );
          if (!ok) return null;

          return {
            id: staffOrParent.id,
            name: staffOrParent.name,
            email: staffOrParent.email ?? undefined,
            role: staffOrParent.role,
            userType: "user",
            sessionVersion: staffOrParent.sessionVersion,
            mustChangePassword: staffOrParent.mustChangePassword,
          };
        }

        // 2. Try student by studentNumber + PIN
        const [student] = await db
          .select()
          .from(schoolSchema.students)
          .where(eq(schoolSchema.students.studentNumber, identifier))
          .limit(1);

        if (!student || !student.isActive) {
          return null;
        }

        const pinOk = await bcrypt.compare(parsed.data.secret, student.pinHash);
        if (!pinOk) return null;

        const needsPinChange = student.mustChangePin || !student.pinUsed;

        await db
          .update(schoolSchema.students)
          .set({
            pinUsed: true,
            mustChangePin: needsPinChange,
            lastLoginAt: new Date(),
          })
          .where(eq(schoolSchema.students.id, student.id));

        return {
          id: student.id,
          name: `${student.firstName} ${student.lastName}`,
          role: "student",
          userType: "student",
          sessionVersion: student.sessionVersion,
          mustChangePassword: needsPinChange,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.sub = user.id;
        token.role = user.role;
        token.userType = user.userType;
        token.sessionVersion = user.sessionVersion;
        token.mustChangePassword = user.mustChangePassword;
      }
      return token;
    },
    async session({ session, token }) {
      if (!token.sub) {
        return { ...session, user: undefined as never };
      }

      if (process.env.DATABASE_URL) {
        const db = createSchoolDb();
        if (token.userType === "student") {
          const [student] = await db
            .select({
              id: schoolSchema.students.id,
              firstName: schoolSchema.students.firstName,
              lastName: schoolSchema.students.lastName,
              isActive: schoolSchema.students.isActive,
              sessionVersion: schoolSchema.students.sessionVersion,
              mustChangePin: schoolSchema.students.mustChangePin,
            })
            .from(schoolSchema.students)
            .where(eq(schoolSchema.students.id, token.sub))
            .limit(1);

          if (
            !student ||
            !student.isActive ||
            student.sessionVersion !== token.sessionVersion
          ) {
            return { ...session, user: undefined as never };
          }

          session.user.id = student.id;
          session.user.name = `${student.firstName} ${student.lastName}`;
          session.user.role = "student";
          session.user.userType = "student";
          session.user.sessionVersion = student.sessionVersion;
          session.user.mustChangePassword = student.mustChangePin;
        } else {
          const [dbUser] = await db
            .select({
              id: schoolSchema.users.id,
              name: schoolSchema.users.name,
              email: schoolSchema.users.email,
              role: schoolSchema.users.role,
              isActive: schoolSchema.users.isActive,
              sessionVersion: schoolSchema.users.sessionVersion,
              mustChangePassword: schoolSchema.users.mustChangePassword,
            })
            .from(schoolSchema.users)
            .where(eq(schoolSchema.users.id, token.sub))
            .limit(1);

          if (
            !dbUser ||
            !dbUser.isActive ||
            dbUser.sessionVersion !== token.sessionVersion
          ) {
            return { ...session, user: undefined as never };
          }

          session.user.id = dbUser.id;
          session.user.name = dbUser.name;
          session.user.email = dbUser.email ?? "";
          session.user.role = dbUser.role;
          session.user.userType = "user";
          session.user.sessionVersion = dbUser.sessionVersion;
          session.user.mustChangePassword = dbUser.mustChangePassword;
        }
      } else {
        session.user.id = token.sub;
        session.user.role = token.role as SchoolRole;
        session.user.userType =
          (token.userType as "user" | "student") ?? "user";
        session.user.sessionVersion = Number(token.sessionVersion ?? 1);
        session.user.mustChangePassword = Boolean(token.mustChangePassword);
      }

      return session;
    },
  },
});
