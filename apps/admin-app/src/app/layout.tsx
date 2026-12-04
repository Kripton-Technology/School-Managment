import type { Metadata } from "next";
import { ToastProvider } from "@sms/ui";
import "./globals.css";

export const metadata: Metadata = {
  title: "Platform Admin",
  description: "School Management System — Platform Owner Admin",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
