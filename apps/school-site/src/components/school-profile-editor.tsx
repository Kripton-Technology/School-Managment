"use client";

import * as React from "react";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { Award, BookOpen, Home, Megaphone, Settings, Users } from "lucide-react";
import {
  AppShell,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  FormField,
  Input,
  PageHeader,
  useToast,
} from "@sms/ui";

export function SchoolProfileEditor({
  schoolName,
  userName,
  initial,
}: {
  schoolName: string;
  userName: string;
  initial: {
    welcomeMessage: string;
    aboutText: string;
    visionText: string;
    phone: string;
    email: string;
    address: string;
    showAdmissions: boolean;
    showGallery: boolean;
  };
}) {
  const { toast } = useToast();
  const [welcomeMessage, setWelcomeMessage] = React.useState(
    initial.welcomeMessage
  );
  const [aboutText, setAboutText] = React.useState(initial.aboutText);
  const [visionText, setVisionText] = React.useState(initial.visionText);
  const [phone, setPhone] = React.useState(initial.phone);
  const [email, setEmail] = React.useState(initial.email);
  const [address, setAddress] = React.useState(initial.address);
  const [showAdmissions, setShowAdmissions] = React.useState(
    initial.showAdmissions
  );
  const [showGallery, setShowGallery] = React.useState(initial.showGallery);
  const [saving, setSaving] = React.useState(false);

  const navItems = [
    { href: "/admin", label: "Home", icon: <Home className="h-5 w-5" strokeWidth={1.75} /> },
    { href: "#students", label: "Students", icon: <Users className="h-5 w-5" strokeWidth={1.75} /> },
    { href: "#classes", label: "Classes", icon: <BookOpen className="h-5 w-5" strokeWidth={1.75} /> },
    { href: "#results", label: "Results", icon: <Award className="h-5 w-5" strokeWidth={1.75} /> },
    { href: "#announcements", label: "Notices", icon: <Megaphone className="h-5 w-5" strokeWidth={1.75} /> },
    { href: "/admin/profile", label: "School page", icon: <Settings className="h-5 w-5" strokeWidth={1.75} />, active: true },
  ];

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          welcomeMessage,
          aboutText,
          visionText,
          phone,
          email,
          address,
          showAdmissions,
          showGallery,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Could not save changes.", "error");
        return;
      }
      toast("School page updated.", "success");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell
      brandName={schoolName}
      navItems={navItems}
      userName={userName}
      LinkComponent={Link}
      onLogout={() => signOut({ callbackUrl: "/login" })}
    >
      <PageHeader
        title="School page content"
        description="Update your welcome message, about text, and contact details."
        action={
          <Link href="/" target="_blank">
            <Button variant="secondary">View live school page</Button>
          </Link>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>Public landing page</CardTitle>
          <CardDescription>
            Payment mode, fees, and domain settings are managed by the platform owner.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-4">
          <form onSubmit={handleSave} className="space-y-4">
            <FormField id="sp-welcome" label="Welcome message">
              <textarea
                id="sp-welcome"
                rows={3}
                value={welcomeMessage}
                onChange={(e) => setWelcomeMessage(e.target.value)}
                className="w-full rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface)] p-3 text-base"
              />
            </FormField>
            <FormField id="sp-about" label="About the school">
              <textarea
                id="sp-about"
                rows={4}
                value={aboutText}
                onChange={(e) => setAboutText(e.target.value)}
                className="w-full rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface)] p-3 text-base"
              />
            </FormField>
            <FormField id="sp-vision" label="Vision and core values">
              <textarea
                id="sp-vision"
                rows={2}
                value={visionText}
                onChange={(e) => setVisionText(e.target.value)}
                className="w-full rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface)] p-3 text-base"
              />
            </FormField>
            <div className="grid gap-4 sm:grid-cols-3">
              <FormField id="sp-phone" label="Phone">
                <Input
                  id="sp-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </FormField>
              <FormField id="sp-email" label="Email">
                <Input
                  id="sp-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </FormField>
              <FormField id="sp-address" label="Address">
                <Input
                  id="sp-address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </FormField>
            </div>
            <div className="flex flex-wrap gap-6 pt-2">
              <label className="flex items-center gap-2 text-base">
                <input
                  type="checkbox"
                  checked={showGallery}
                  onChange={(e) => setShowGallery(e.target.checked)}
                />
                Show gallery section
              </label>
              <label className="flex items-center gap-2 text-base">
                <input
                  type="checkbox"
                  checked={showAdmissions}
                  onChange={(e) => setShowAdmissions(e.target.checked)}
                />
                Show admissions section
              </label>
            </div>
            <div className="flex justify-end pt-2">
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save changes"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </AppShell>
  );
}
