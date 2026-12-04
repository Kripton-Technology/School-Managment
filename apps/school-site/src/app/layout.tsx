import type { Metadata } from "next";
import { ToastProvider } from "@sms/ui";
import { getCachedSchoolProfile } from "@/lib/school-profile";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const profile = await getCachedSchoolProfile();
  const title = profile.name;
  const description =
    profile.slogan ||
    profile.welcomeMessage ||
    `${profile.name} — Student, Parent, and Staff Portal`;

  return {
    title,
    description,
    icons: profile.logoUrl ? [{ rel: "icon", url: profile.logoUrl }] : undefined,
    openGraph: {
      title,
      description,
      images: profile.bannerUrl
        ? [{ url: profile.bannerUrl }]
        : profile.logoUrl
          ? [{ url: profile.logoUrl }]
          : undefined,
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const profile = await getCachedSchoolProfile();
  const style = {
    "--primary": profile.primaryColor,
    "--primary-hover": profile.primaryColor,
  } as React.CSSProperties;

  return (
    <html lang="en" style={style}>
      <body>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
