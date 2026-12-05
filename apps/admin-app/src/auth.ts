import NextAuth, { CredentialsSignin, type DefaultSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { z } from "zod";
import {
  createAdminDb,
  adminSchema,
  decryptSecret,
  verifyTotpCode,
  isIpAllowed,
  PostgresRateLimiter,
  type AdminRole,
} from "@sms/shared";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: AdminRole;
      sessionVersion: number;
      totpEnabled: boolean;
    } & DefaultSession["user"];
  }

  interface User {
    id: string;
    role: AdminRole;
    sessionVersion: number;
    totpEnabled: boolean;
  }
}

class TotpRequiredError extends CredentialsSignin {
  code = "TOTP_REQUIRED";
}

class InvalidTotpError extends CredentialsSignin {
  code = "INVALID_TOTP";
}

class RateLimitedError extends CredentialsSignin {
  code = "RATE_LIMITED";
}

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  totpCode: z.string().optional(),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  session: {
    strategy: "jwt",
    maxAge: 8 * 60 * 60, // 8 hours for platform admin
  },
  pages: {
    signIn: "/login",
  },
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        totpCode: { label: "Authenticator code", type: "text" },
      },
      async authorize(rawCredentials) {
        const parsed = loginSchema.safeParse(rawCredentials);
        if (!parsed.success) return null;

        const email = parsed.data.email.trim().toLowerCase();
        const db = createAdminDb();
        const hdrs = await headers();
        const clientIp =
          hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() ||
          hdrs.get("x-real-ip") ||
          "unknown";

        const limiter = new PostgresRateLimiter(db, adminSchema.adminRateLimits);
        const rateCheck = await limiter.check({
          key: `admin_login:${email}:${clientIp}`,
          limit: 10,
          windowSeconds: 900,
        });
        if (!rateCheck.allowed) {
          throw new RateLimitedError();
        }

        const [user] = await db
          .select()
          .from(adminSchema.adminUsers)
          .where(eq(adminSchema.adminUsers.email, email))
          .limit(1);

        if (!user || !user.isActive) {
          return null;
        }

        if (!isIpAllowed(clientIp, user.ipAllowlist)) {
          return null;
        }

        const passwordOk = await bcrypt.compare(
          parsed.data.password,
          user.passwordHash
        );
        if (!passwordOk) {
          return null;
        }

        if (user.totpEnabled && user.totpSecretEncrypted) {
          const code = parsed.data.totpCode?.trim();
          if (!code) {
            throw new TotpRequiredError();
          }
          const encKey = process.env.ENCRYPTION_KEY;
          if (!encKey) {
            throw new Error("ENCRYPTION_KEY is required for 2FA verification.");
          }
          const secretBase32 = decryptSecret(user.totpSecretEncrypted, encKey);
          if (!verifyTotpCode(secretBase32, code)) {
            throw new InvalidTotpError();
          }
        }

        await db
          .update(adminSchema.adminUsers)
          .set({ lastLoginAt: new Date(), updatedAt: new Date() })
          .where(eq(adminSchema.adminUsers.id, user.id));

        await db.insert(adminSchema.adminAuditLogs).values({
          actorId: user.id,
          action: "admin.login",
          targetType: "admin_user",
          targetId: user.id,
          ipAddress: clientIp,
        });

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          sessionVersion: user.sessionVersion,
          totpEnabled: user.totpEnabled,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.sub = user.id;
        token.role = user.role;
        token.sessionVersion = user.sessionVersion;
        token.totpEnabled = user.totpEnabled;
      }
      return token;
    },
    async session({ session, token }) {
      if (!token.sub) {
        return { ...session, user: undefined as never };
      }

      if (process.env.ADMIN_DATABASE_URL) {
        const db = createAdminDb();
        const [dbUser] = await db
          .select({
            id: adminSchema.adminUsers.id,
            isActive: adminSchema.adminUsers.isActive,
            sessionVersion: adminSchema.adminUsers.sessionVersion,
            role: adminSchema.adminUsers.role,
            totpEnabled: adminSchema.adminUsers.totpEnabled,
            name: adminSchema.adminUsers.name,
            email: adminSchema.adminUsers.email,
          })
          .from(adminSchema.adminUsers)
          .where(eq(adminSchema.adminUsers.id, token.sub))
          .limit(1);

        if (
          !dbUser ||
          !dbUser.isActive ||
          dbUser.sessionVersion !== token.sessionVersion
        ) {
          return { ...session, user: undefined as never };
        }

        session.user.id = dbUser.id;
        session.user.role = dbUser.role;
        session.user.sessionVersion = dbUser.sessionVersion;
        session.user.totpEnabled = dbUser.totpEnabled;
        session.user.name = dbUser.name;
        session.user.email = dbUser.email;
      } else {
        session.user.id = token.sub;
        session.user.role = token.role as AdminRole;
        session.user.sessionVersion = Number(token.sessionVersion ?? 1);
        session.user.totpEnabled = Boolean(token.totpEnabled);
      }

      return session;
    },
  },
});
