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
    primaryColor: string;
    accentColor: string;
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
  const [primaryColor, setPrimaryColor] = React.useState(
    initial.primaryColor || "#0A2B3D"
  );
  const [accentColor, setAccentColor] = React.useState(
    initial.accentColor || "#E8A838"
  );
  const [saving, setSaving] = React.useState(false);

  const presets = [
    { label: "Ocean & Gold", primary: "#0A2B3D", accent: "#E8A838" },
    { label: "Royal & Gold", primary: "#1D3557", accent: "#F4A261" },
    { label: "Forest & Gold", primary: "#1B4332", accent: "#E9C46A" },
    { label: "Burgundy & Gold", primary: "#5C162E", accent: "#E8A838" },
    { label: "Slate & Sky", primary: "#0F172A", accent: "#38BDF8" },
  ];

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
          primaryColor,
          accentColor,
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
            <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--background)] p-4 space-y-4">
              <div>
                <div className="text-sm font-semibold text-[var(--foreground)]">
                  School theme colors
                </div>
                <p className="text-xs text-[var(--foreground-muted)]">
                  Choose a preset or pick custom brand and accent colors for your school site.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {presets.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      setPrimaryColor(p.primary);
                      setAccentColor(p.accent);
                    }}
                    className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold hover:border-[var(--foreground)]"
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-black/15"
                      style={{ backgroundColor: p.primary }}
                    />
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-black/15"
                      style={{ backgroundColor: p.accent }}
                    />
                    {p.label}
                  </button>
                ))}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField id="sp-primary" label="Primary color (Hero & Footer)">
                  <div className="flex items-center gap-2">
                    <input
                      id="sp-primary"
                      type="color"
                      value={primaryColor}
                      onChange={(e) => setPrimaryColor(e.target.value)}
                      className="h-10 w-12 cursor-pointer rounded border border-[var(--border-strong)] bg-[var(--surface)] p-1"
                    />
                    <Input
                      value={primaryColor}
                      onChange={(e) => setPrimaryColor(e.target.value)}
                      pattern="^#[0-9a-fA-F]{6}$"
                      placeholder="#0A2B3D"
                    />
                  </div>
                </FormField>
                <FormField id="sp-accent" label="Accent color (Buttons & Highlights)">
                  <div className="flex items-center gap-2">
                    <input
                      id="sp-accent"
                      type="color"
                      value={accentColor}
                      onChange={(e) => setAccentColor(e.target.value)}
                      className="h-10 w-12 cursor-pointer rounded border border-[var(--border-strong)] bg-[var(--surface)] p-1"
                    />
                    <Input
                      value={accentColor}
                      onChange={(e) => setAccentColor(e.target.value)}
                      pattern="^#[0-9a-fA-F]{6}$"
                      placeholder="#E8A838"
                    />
                  </div>
                </FormField>
              </div>
              <div
                className="rounded-lg p-4 flex items-center justify-between gap-4 text-white"
                style={{ backgroundColor: primaryColor }}
              >
                <div>
                  <div
                    className="text-xs font-bold uppercase tracking-wider"
                    style={{ color: accentColor }}
                  >
                    Live color preview
                  </div>
                  <div className="text-sm font-semibold">{schoolName}</div>
                </div>
                <span
                  className="rounded-full px-4 py-1.5 text-xs font-bold text-[#0a2b3d]"
                  style={{ backgroundColor: accentColor }}
                >
                  Portal log in
                </span>
              </div>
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
