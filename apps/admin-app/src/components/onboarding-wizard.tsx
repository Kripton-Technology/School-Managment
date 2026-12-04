"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Check, Circle, Trash2 } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  FormField,
  Input,
  PageHeader,
  Select,
  useToast,
} from "@sms/ui";
import type { GalleryImageItem, LaunchChecklistItem } from "@sms/shared";

const STEP_LABELS = [
  "School details",
  "Branding",
  "Landing page",
  "Academics",
  "Money & mode",
  "People",
  "Launch",
];

export interface OnboardingInitialData {
  school: {
    id: string;
    name: string;
    shortName: string;
    domain: string | null;
    deploymentUrl: string | null;
    status: string;
    collectionMode: "platform" | "school";
    resultFeePesewas: number;
    platformSharePct: number;
    schoolSharePct: number;
    settlementBank: string | null;
    settlementAccount: string | null;
    contactPhone: string | null;
    contactEmail: string | null;
    onboardingStep: number;
    hasConnectionString: boolean;
  };
  profile: {
    slogan: string | null;
    schoolType: string;
    address: string | null;
    town: string | null;
    region: string | null;
    website: string | null;
    primaryColor: string;
    logoUrl: string | null;
    bannerUrl: string | null;
    welcomeMessage: string | null;
    aboutText: string | null;
    visionText: string | null;
    showAdmissions: boolean;
    showGallery: boolean;
    galleryImages: GalleryImageItem[];
  } | null;
  checklist: {
    items: LaunchChecklistItem[];
    readyToLaunch: boolean;
  };
}

export function OnboardingWizard({
  initial,
}: {
  initial: OnboardingInitialData;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [step, setStep] = React.useState(
    Math.min(Math.max(initial.school.onboardingStep || 1, 1), 7)
  );
  const [saving, setSaving] = React.useState(false);

  // Step 1
  const [name, setName] = React.useState(initial.school.name);
  const [shortName, setShortName] = React.useState(initial.school.shortName);
  const [slogan, setSlogan] = React.useState(initial.profile?.slogan || "");
  const [schoolType, setSchoolType] = React.useState(
    initial.profile?.schoolType || "Basic"
  );
  const [address, setAddress] = React.useState(initial.profile?.address || "");
  const [town, setTown] = React.useState(initial.profile?.town || "");
  const [region, setRegion] = React.useState(initial.profile?.region || "");
  const [contactPhone, setContactPhone] = React.useState(
    initial.school.contactPhone || ""
  );
  const [contactEmail, setContactEmail] = React.useState(
    initial.school.contactEmail || ""
  );
  const [website, setWebsite] = React.useState(initial.profile?.website || "");
  const [connectionString, setConnectionString] = React.useState("");

  // Step 2
  const [primaryColor, setPrimaryColor] = React.useState(
    initial.profile?.primaryColor || "#1d4ed8"
  );
  const [logoUrl, setLogoUrl] = React.useState<string | null>(
    initial.profile?.logoUrl || null
  );
  const [bannerUrl, setBannerUrl] = React.useState<string | null>(
    initial.profile?.bannerUrl || null
  );
  const [galleryImages, setGalleryImages] = React.useState<GalleryImageItem[]>(
    initial.profile?.galleryImages || []
  );

  // Step 3
  const [welcomeMessage, setWelcomeMessage] = React.useState(
    initial.profile?.welcomeMessage || ""
  );
  const [aboutText, setAboutText] = React.useState(
    initial.profile?.aboutText || ""
  );
  const [visionText, setVisionText] = React.useState(
    initial.profile?.visionText || ""
  );
  const [showAdmissions, setShowAdmissions] = React.useState(
    initial.profile?.showAdmissions ?? false
  );
  const [showGallery, setShowGallery] = React.useState(
    initial.profile?.showGallery ?? true
  );

  // Step 4
  const [academicYearName, setAcademicYearName] = React.useState("2026/2027");
  const [gradingTemplate, setGradingTemplate] = React.useState<
    "ghana_basic" | "ghana_shs"
  >("ghana_basic");
  const [classesList, setClassesList] = React.useState(
    "JHS 1 A, JHS 1 B, JHS 2 A, JHS 3 A"
  );
  const [subjectsList, setSubjectsList] = React.useState(
    "Mathematics, English Language, Integrated Science, Social Studies"
  );

  // Step 5
  const [collectionMode, setCollectionMode] = React.useState<
    "platform" | "school"
  >(initial.school.collectionMode);
  const [resultFeeGhs, setResultFeeGhs] = React.useState(
    String(initial.school.resultFeePesewas / 100)
  );
  const [platformSharePct, setPlatformSharePct] = React.useState(
    String(initial.school.platformSharePct)
  );
  const [schoolSharePct, setSchoolSharePct] = React.useState(
    String(initial.school.schoolSharePct)
  );
  const [settlementBank, setSettlementBank] = React.useState(
    initial.school.settlementBank || ""
  );
  const [settlementAccount, setSettlementAccount] = React.useState(
    initial.school.settlementAccount || ""
  );

  // Step 6
  const [adminName, setAdminName] = React.useState("");
  const [adminEmail, setAdminEmail] = React.useState("");
  const [adminPhone, setAdminPhone] = React.useState("");
  const [temporaryPassword, setTemporaryPassword] = React.useState("");

  // Step 7
  const [domain, setDomain] = React.useState(initial.school.domain || "");
  const [deploymentUrl, setDeploymentUrl] = React.useState(
    initial.school.deploymentUrl || ""
  );
  const [checklist, setChecklist] = React.useState(initial.checklist);

  async function uploadImage(
    file: File,
    folder: string
  ): Promise<{ key: string; url: string } | null> {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("schoolId", initial.school.id);
    fd.append("folder", folder);

    const res = await fetch("/api/uploads", { method: "POST", body: fd });
    const data = await res.json();
    if (!res.ok) {
      toast(data.error || "Image upload failed.", "error");
      return null;
    }
    return { key: data.key, url: data.url };
  }

  async function refreshState() {
    const res = await fetch(`/api/schools/${initial.school.id}/onboarding`);
    if (res.ok) {
      const data = await res.json();
      setChecklist(data.checklist);
    }
  }

  function buildStepData(targetStep: number) {
    switch (targetStep) {
      case 1:
        return {
          name,
          shortName,
          slogan,
          schoolType,
          address,
          town,
          region,
          contactPhone,
          contactEmail,
          website,
          connectionString,
        };
      case 2:
        return { primaryColor, logoUrl, bannerUrl, galleryImages };
      case 3:
        return {
          welcomeMessage,
          aboutText,
          visionText,
          showAdmissions,
          showGallery,
        };
      case 4:
        return {
          academicYearName,
          gradingTemplate,
          classesList,
          subjectsList,
        };
      case 5:
        return {
          collectionMode,
          resultFeeGhs: Number(resultFeeGhs),
          platformSharePct: Number(platformSharePct),
          schoolSharePct: Number(schoolSharePct),
          settlementBank,
          settlementAccount,
        };
      case 6:
        return {
          name: adminName,
          email: adminEmail,
          phone: adminPhone,
          temporaryPassword,
        };
      case 7:
        return { domain, deploymentUrl };
      default:
        return {};
    }
  }

  async function saveCurrentStep(
    advance: boolean,
    action: "save" | "go_live" = "save"
  ) {
    setSaving(true);
    try {
      const res = await fetch(`/api/schools/${initial.school.id}/onboarding`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          step,
          data: buildStepData(step),
          action,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error || "Could not save this step.", "error");
        return;
      }

      await refreshState();
      if (action === "go_live") {
        toast("School is now live.", "success");
        router.push(`/schools/${initial.school.id}`);
        router.refresh();
        return;
      }

      toast(`Step ${step} saved.`, "success");
      if (advance && step < 7) {
        setStep(step + 1);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Onboard ${name}`}
        description={`Step ${step} of 7: ${STEP_LABELS[step - 1]}`}
      />

      {/* Progress bar */}
      <div className="grid grid-cols-7 gap-2">
        {STEP_LABELS.map((label, idx) => {
          const num = idx + 1;
          const active = num === step;
          const done = num < step;
          return (
            <button
              key={label}
              type="button"
              onClick={() => setStep(num)}
              className="text-left space-y-1.5"
            >
              <div
                className="h-2 rounded-[var(--radius-sm)] transition-colors"
                style={{
                  backgroundColor:
                    active || done ? "var(--primary)" : "var(--border)",
                }}
              />
              <span
                className={`hidden sm:block text-xs truncate ${
                  active
                    ? "font-semibold text-[var(--foreground)]"
                    : "text-[var(--foreground-muted)]"
                }`}
              >
                {num}. {label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Step 1: Details */}
      {step === 1 ? (
        <Card>
          <CardHeader>
            <CardTitle>School details</CardTitle>
            <CardDescription>
              Basic identity and isolated Neon database connection.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4 grid gap-4 sm:grid-cols-2">
            <FormField id="s-name" label="School name" required>
              <Input
                id="s-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </FormField>
            <FormField id="s-short" label="Short name" required>
              <Input
                id="s-short"
                value={shortName}
                onChange={(e) => setShortName(e.target.value)}
              />
            </FormField>
            <FormField id="s-slogan" label="Slogan or motto">
              <Input
                id="s-slogan"
                value={slogan}
                onChange={(e) => setSlogan(e.target.value)}
              />
            </FormField>
            <FormField id="s-type" label="School type">
              <Select
                id="s-type"
                value={schoolType}
                onChange={(e) => setSchoolType(e.target.value)}
              >
                <option value="Basic">Basic</option>
                <option value="JHS">JHS</option>
                <option value="SHS">SHS</option>
                <option value="Combined">Combined</option>
              </Select>
            </FormField>
            <FormField id="s-address" label="Address">
              <Input
                id="s-address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </FormField>
            <FormField id="s-town" label="Town">
              <Input
                id="s-town"
                value={town}
                onChange={(e) => setTown(e.target.value)}
              />
            </FormField>
            <FormField id="s-region" label="Region">
              <Input
                id="s-region"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
              />
            </FormField>
            <FormField id="s-phone" label="Main phone">
              <Input
                id="s-phone"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
              />
            </FormField>
            <FormField id="s-email" label="Email">
              <Input
                id="s-email"
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
              />
            </FormField>
            <FormField id="s-web" label="Website">
              <Input
                id="s-web"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
              />
            </FormField>
            <div className="sm:col-span-2">
              <FormField
                id="s-conn"
                label="School Neon pooled connection string"
                hint={
                  initial.school.hasConnectionString
                    ? "Already saved and encrypted. Leave blank to keep existing."
                    : "Encrypted at rest with AES-256-GCM."
                }
              >
                <Input
                  id="s-conn"
                  type="password"
                  value={connectionString}
                  onChange={(e) => setConnectionString(e.target.value)}
                  placeholder="postgresql://..."
                />
              </FormField>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* Step 2: Branding + Live Preview */}
      {step === 2 ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Branding and photos</CardTitle>
              <CardDescription>
                One primary color, logo, banner, and up to 12 gallery photos.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
              <FormField id="b-color" label="Primary color" required>
                <div className="flex items-center gap-3">
                  <input
                    id="b-color"
                    type="color"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="h-11 w-14 rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface)] p-1"
                  />
                  <Input
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="max-w-[140px]"
                  />
                </div>
              </FormField>

              <FormField
                id="b-logo"
                label="School logo"
                hint="PNG, SVG, JPG, or WebP (max 5 MB)"
              >
                <input
                  id="b-logo"
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const res = await uploadImage(file, "logo");
                    if (res) setLogoUrl(res.url);
                  }}
                  className="block w-full text-sm text-[var(--foreground-muted)]"
                />
              </FormField>

              <FormField
                id="b-banner"
                label="Landing page banner photo"
                hint="JPG, PNG, or WebP (max 5 MB)"
              >
                <input
                  id="b-banner"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const res = await uploadImage(file, "banner");
                    if (res) setBannerUrl(res.url);
                  }}
                  className="block w-full text-sm text-[var(--foreground-muted)]"
                />
              </FormField>

              <FormField
                id="b-gallery"
                label={`Gallery photos (${galleryImages.length}/12)`}
              >
                <input
                  id="b-gallery"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  disabled={galleryImages.length >= 12}
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const res = await uploadImage(file, "gallery");
                    if (res) {
                      setGalleryImages((prev) => [
                        ...prev,
                        { key: res.key, url: res.url, alt: `${name} photo` },
                      ]);
                    }
                  }}
                  className="block w-full text-sm text-[var(--foreground-muted)]"
                />
              </FormField>

              {galleryImages.length > 0 ? (
                <div className="space-y-2">
                  {galleryImages.map((img, i) => (
                    <div
                      key={img.key}
                      className="flex items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--border)] p-2"
                    >
                      <img
                        src={img.url}
                        alt={img.alt}
                        className="h-10 w-10 rounded object-cover shrink-0"
                      />
                      <Input
                        value={img.alt}
                        onChange={(e) => {
                          const val = e.target.value;
                          setGalleryImages((prev) =>
                            prev.map((item, idx) =>
                              idx === i ? { ...item, alt: val } : item
                            )
                          );
                        }}
                        placeholder="Alt text"
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label="Remove photo"
                        onClick={() =>
                          setGalleryImages((prev) =>
                            prev.filter((_, idx) => idx !== i)
                          )
                        }
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                      </Button>
                    </div>
                  ))}
                </div>
              ) : null}
            </CardContent>
          </Card>

          {/* Live preview */}
          <Card>
            <CardHeader>
              <CardTitle>Live header preview</CardTitle>
              <CardDescription>
                How the school site header and login button will look.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border)]">
                  <div className="flex items-center gap-3">
                    {logoUrl ? (
                      <img
                        src={logoUrl}
                        alt={name}
                        className="h-9 w-9 rounded-[var(--radius-sm)] object-contain"
                      />
                    ) : (
                      <div
                        className="h-9 w-9 rounded-[var(--radius-sm)] text-white flex items-center justify-center text-xs font-semibold"
                        style={{ backgroundColor: primaryColor }}
                      >
                        {shortName.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <div className="text-base font-semibold text-[var(--foreground)]">
                        {name}
                      </div>
                      {slogan ? (
                        <div className="text-xs text-[var(--foreground-muted)]">
                          {slogan}
                        </div>
                      ) : null}
                    </div>
                  </div>
                  <span
                    className="rounded-[var(--radius-sm)] px-3 py-1.5 text-sm font-semibold text-white"
                    style={{ backgroundColor: primaryColor }}
                  >
                    Log in
                  </span>
                </div>
                {bannerUrl ? (
                  <img
                    src={bannerUrl}
                    alt={`${name} banner`}
                    className="h-40 w-full object-cover"
                  />
                ) : (
                  <div className="h-32 bg-[var(--surface-muted)] flex items-center justify-center text-sm text-[var(--foreground-muted)]">
                    Banner preview
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* Step 3: Landing page content */}
      {step === 3 ? (
        <Card>
          <CardHeader>
            <CardTitle>Landing page content</CardTitle>
            <CardDescription>
              Text and optional sections shown on the public school page.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4 space-y-4">
            <FormField id="c-welcome" label="Welcome message from the head">
              <textarea
                id="c-welcome"
                rows={3}
                value={welcomeMessage}
                onChange={(e) => setWelcomeMessage(e.target.value)}
                className="w-full rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface)] p-3 text-base"
              />
            </FormField>
            <FormField id="c-about" label="About the school">
              <textarea
                id="c-about"
                rows={4}
                value={aboutText}
                onChange={(e) => setAboutText(e.target.value)}
                className="w-full rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface)] p-3 text-base"
              />
            </FormField>
            <FormField id="c-vision" label="Vision and core values">
              <textarea
                id="c-vision"
                rows={2}
                value={visionText}
                onChange={(e) => setVisionText(e.target.value)}
                className="w-full rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface)] p-3 text-base"
              />
            </FormField>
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
          </CardContent>
        </Card>
      ) : null}

      {/* Step 4: Academic setup */}
      {step === 4 ? (
        <Card>
          <CardHeader>
            <CardTitle>Academic setup</CardTitle>
            <CardDescription>
              Initial academic year, terms, grading template, classes, and subjects.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField id="a-year" label="Academic year" required>
                <Input
                  id="a-year"
                  value={academicYearName}
                  onChange={(e) => setAcademicYearName(e.target.value)}
                />
              </FormField>
              <FormField id="a-grade" label="Grading scale template">
                <Select
                  id="a-grade"
                  value={gradingTemplate}
                  onChange={(e) =>
                    setGradingTemplate(
                      e.target.value as "ghana_basic" | "ghana_shs"
                    )
                  }
                >
                  <option value="ghana_basic">
                    Ghana Basic School (BECE 1-9)
                  </option>
                  <option value="ghana_shs">Ghana SHS (WASSCE A1-F9)</option>
                </Select>
              </FormField>
            </div>
            <FormField
              id="a-classes"
              label="Classes (comma separated)"
              required
            >
              <Input
                id="a-classes"
                value={classesList}
                onChange={(e) => setClassesList(e.target.value)}
              />
            </FormField>
            <FormField
              id="a-subjects"
              label="Subjects (comma separated)"
              required
            >
              <Input
                id="a-subjects"
                value={subjectsList}
                onChange={(e) => setSubjectsList(e.target.value)}
              />
            </FormField>
          </CardContent>
        </Card>
      ) : null}

      {/* Step 5: Money & mode */}
      {step === 5 ? (
        <Card>
          <CardHeader>
            <CardTitle>Money and payment mode</CardTitle>
            <CardDescription>
              Result-access fee, split percentage, and collection mode.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4 grid gap-4 sm:grid-cols-2">
            <FormField id="m-mode" label="Collection mode">
              <Select
                id="m-mode"
                value={collectionMode}
                onChange={(e) =>
                  setCollectionMode(e.target.value as "platform" | "school")
                }
              >
                <option value="platform">
                  Mode A: Collected through platform (Paystack)
                </option>
                <option value="school">
                  Mode B: Collected by school (manual settlement)
                </option>
              </Select>
            </FormField>
            <FormField id="m-fee" label="Result fee (GHS)" required>
              <Input
                id="m-fee"
                type="number"
                min="0"
                step="1"
                value={resultFeeGhs}
                onChange={(e) => setResultFeeGhs(e.target.value)}
              />
            </FormField>
            <FormField id="m-plat" label="Platform share (%)" required>
              <Input
                id="m-plat"
                type="number"
                min="0"
                max="100"
                value={platformSharePct}
                onChange={(e) => {
                  const val = e.target.value;
                  setPlatformSharePct(val);
                  const n = Number(val);
                  if (!Number.isNaN(n) && n >= 0 && n <= 100) {
                    setSchoolSharePct(String(100 - n));
                  }
                }}
              />
            </FormField>
            <FormField id="m-sch" label="School share (%)" required>
              <Input
                id="m-sch"
                type="number"
                min="0"
                max="100"
                value={schoolSharePct}
                onChange={(e) => setSchoolSharePct(e.target.value)}
              />
            </FormField>
            {collectionMode === "platform" ? (
              <>
                <FormField id="m-bank" label="Settlement bank or MoMo network">
                  <Input
                    id="m-bank"
                    value={settlementBank}
                    onChange={(e) => setSettlementBank(e.target.value)}
                    placeholder="e.g. MTN Mobile Money or GCB Bank"
                  />
                </FormField>
                <FormField id="m-acct" label="Settlement account or number">
                  <Input
                    id="m-acct"
                    value={settlementAccount}
                    onChange={(e) => setSettlementAccount(e.target.value)}
                  />
                </FormField>
              </>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      {/* Step 6: People */}
      {step === 6 ? (
        <Card>
          <CardHeader>
            <CardTitle>First School Admin account</CardTitle>
            <CardDescription>
              They will be forced to change this temporary password on first login.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4 grid gap-4 sm:grid-cols-2">
            <FormField id="p-name" label="Full name" required>
              <Input
                id="p-name"
                value={adminName}
                onChange={(e) => setAdminName(e.target.value)}
              />
            </FormField>
            <FormField id="p-phone" label="Phone number" required>
              <Input
                id="p-phone"
                value={adminPhone}
                onChange={(e) => setAdminPhone(e.target.value)}
              />
            </FormField>
            <FormField id="p-email" label="Email" required>
              <Input
                id="p-email"
                type="email"
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
              />
            </FormField>
            <FormField id="p-pass" label="Temporary password" required>
              <Input
                id="p-pass"
                type="password"
                value={temporaryPassword}
                onChange={(e) => setTemporaryPassword(e.target.value)}
              />
            </FormField>
          </CardContent>
        </Card>
      ) : null}

      {/* Step 7: Domain & launch checklist */}
      {step === 7 ? (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Domain and deployment URL</CardTitle>
              <CardDescription>
                Where this school site is hosted (used for cache refresh).
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-4 grid gap-4 sm:grid-cols-2">
              <FormField id="d-domain" label="Custom domain">
                <Input
                  id="d-domain"
                  value={domain}
                  onChange={(e) => setDomain(e.target.value)}
                  placeholder="portal.example.edu.gh"
                />
              </FormField>
              <FormField id="d-url" label="Vercel deployment URL">
                <Input
                  id="d-url"
                  value={deploymentUrl}
                  onChange={(e) => setDeploymentUrl(e.target.value)}
                  placeholder="https://example-school.vercel.app"
                />
              </FormField>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Launch checklist</CardTitle>
                <Badge variant={checklist.readyToLaunch ? "success" : "warning"}>
                  {checklist.readyToLaunch ? "Ready" : "Incomplete"}
                </Badge>
              </div>
              <CardDescription>
                Required items must be complete before going live.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-4 space-y-2">
              {checklist.items.map((item) => (
                <div
                  key={item.key}
                  className="flex items-center justify-between py-1.5 border-b border-[var(--border)] last:border-b-0"
                >
                  <div className="flex items-center gap-2 text-sm">
                    {item.complete ? (
                      <Check
                        className="h-4 w-4 text-[var(--success)]"
                        strokeWidth={2}
                      />
                    ) : (
                      <Circle
                        className="h-4 w-4 text-[var(--foreground-subtle)]"
                        strokeWidth={1.75}
                      />
                    )}
                    <span>{item.label}</span>
                  </div>
                  <span className="text-xs text-[var(--foreground-muted)]">
                    {item.required ? "Required" : "Optional"}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* Wizard Footer */}
      <div className="flex items-center justify-between pt-2">
        <Button
          variant="secondary"
          disabled={step === 1 || saving}
          onClick={() => setStep(step - 1)}
        >
          Back
        </Button>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            disabled={saving}
            onClick={() => saveCurrentStep(false)}
          >
            Save progress
          </Button>
          {step < 7 ? (
            <Button disabled={saving} onClick={() => saveCurrentStep(true)}>
              {saving ? "Saving..." : "Save and next"}
            </Button>
          ) : (
            <Button
              disabled={saving || !checklist.readyToLaunch}
              onClick={() => saveCurrentStep(false, "go_live")}
            >
              {saving ? "Launching..." : "Go live"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
