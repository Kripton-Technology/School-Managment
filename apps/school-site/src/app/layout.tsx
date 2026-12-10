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
    "--accent": profile.accentColor,
  } as React.CSSProperties;

  return (
    <html lang="en" style={style}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600..800&family=Instrument+Sans:wght@400..700&display=swap"
        />
      </head>
      <body>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
