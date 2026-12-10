import Link from "next/link";
import {
  Award,
  BookOpen,
  Calendar,
  Mail,
  MapPin,
  Phone,
  Users,
} from "lucide-react";
import { Button, Card, CardContent } from "@sms/ui";
import { getCachedSchoolProfile } from "@/lib/school-profile";
import { LandingHeader } from "@/components/landing-header";

export default async function SchoolLandingPage() {
  const profile = await getCachedSchoolProfile();

  if (profile.status !== "live") {
    return (
      <div className="min-h-screen bg-[var(--background)] flex items-center justify-center p-4">
        <Card className="w-full max-w-lg">
          <CardContent className="p-8 text-center space-y-4">
            {profile.logoUrl ? (
              <img
                src={profile.logoUrl}
                alt={profile.name}
                className="mx-auto h-14 w-14 rounded-[var(--radius-sm)] object-contain"
              />
            ) : (
              <div className="mx-auto h-12 w-12 rounded-[var(--radius-sm)] bg-[var(--primary)] text-[var(--primary-foreground)] flex items-center justify-center text-base font-semibold">
                {profile.shortName.slice(0, 2).toUpperCase()}
              </div>
            )}
            <h1 className="text-2xl font-semibold text-[var(--foreground)]">
              {profile.name}
            </h1>
            {profile.slogan ? (
              <p className="text-base text-[var(--foreground-muted)]">
                {profile.slogan}
              </p>
            ) : null}
            <p className="text-base text-[var(--foreground-muted)] pt-2">
              {profile.status === "suspended"
                ? "This school portal is temporarily unavailable. Please contact the school office."
                : "Coming soon. Our school portal is being set up and will open shortly."}
            </p>
            <div className="pt-2">
              <Link href="/login">
                <Button variant="secondary">Staff and admin log in</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const locationLine = [profile.address, profile.town, profile.region]
    .filter(Boolean)
    .join(", ");
  const headerSubtitle = [profile.schoolType, profile.town]
    .filter(Boolean)
    .join(" · ");
  const hasGallery = profile.showGallery && profile.galleryImages.length > 0;

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] flex flex-col">
      <LandingHeader
        name={profile.name}
        shortName={profile.shortName}
        subtitle={headerSubtitle}
        logoUrl={profile.logoUrl}
        showAdmissions={profile.showAdmissions}
        showGallery={hasGallery}
      />

      <main className="flex-1">
        {/* Hero Section — Full-bleed dark institutional hero */}
        <section
          id="home"
          className="relative min-h-[86svh] flex items-end overflow-hidden bg-[var(--primary)] text-white"
        >
          {profile.bannerUrl || profile.galleryImages[0]?.url ? (
            <img
              src={profile.bannerUrl || profile.galleryImages[0]?.url}
              alt={`${profile.name} campus`}
              className="absolute inset-0 h-full w-full object-cover object-center"
            />
          ) : null}
          <div
            className="absolute inset-0"
            style={{
              background:
                profile.bannerUrl || profile.galleryImages[0]?.url
                  ? "linear-gradient(to top, color-mix(in srgb, var(--primary) 94%, transparent) 12%, color-mix(in srgb, var(--primary) 62%, transparent) 55%, color-mix(in srgb, var(--primary) 36%, transparent) 100%), radial-gradient(circle at 85% 20%, color-mix(in srgb, var(--accent) 14%, transparent), transparent 50%)"
                  : "radial-gradient(circle at 80% 20%, color-mix(in srgb, var(--accent) 18%, transparent), transparent 45%), linear-gradient(155deg, color-mix(in srgb, var(--primary) 88%, black), var(--primary) 55%, color-mix(in srgb, var(--primary) 78%, black))",
            }}
          />

          <div className="relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 pt-28 pb-14 sm:pt-36 sm:pb-16">
            <div className="flex flex-wrap items-center gap-3 mb-5">
              <span className="inline-block rounded-full border border-[var(--accent)]/50 bg-[var(--accent)]/15 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-[var(--accent)]">
                {profile.schoolType} School
              </span>
              {profile.slogan ? (
                <span className="border-l-2 border-[#2F8F5B] pl-3 text-sm italic text-white/85">
                  &ldquo;{profile.slogan}&rdquo;
                </span>
              ) : null}
            </div>

            <h1 className="max-w-3xl text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.06] text-white">
              {profile.name}
            </h1>

            <p className="mt-5 max-w-2xl text-base sm:text-lg text-white/85 leading-relaxed">
              {profile.welcomeMessage ||
                `Welcome to ${profile.name}. Access live class scores, daily attendance, homework assignments, and official end-of-term report cards online.`}
            </p>

            <div className="mt-8 flex flex-wrap gap-3.5">
              <Link
                href="/login"
                className="inline-flex items-center justify-center rounded-full bg-[var(--accent)] px-7 py-3.5 text-sm sm:text-base font-bold text-[#0a2b3d] shadow-lg transition-transform hover:-translate-y-0.5"
              >
                Portal log in
              </Link>
              <a
                href="#about"
                className="inline-flex items-center justify-center rounded-full border border-white/65 px-7 py-3.5 text-sm sm:text-base font-semibold text-white transition-colors hover:bg-white hover:text-[#0a2b3d]"
              >
                Explore our school
              </a>
            </div>

            <dl className="mt-12 pt-8 border-t border-white/20 grid grid-cols-2 sm:grid-cols-4 gap-6">
              <div>
                <dt className="text-2xl sm:text-3xl font-bold text-[var(--accent)]">
                  {profile.schoolType}
                </dt>
                <dd className="mt-1 text-xs sm:text-sm text-white/75">
                  Academic level &amp; curriculum
                </dd>
              </div>
              <div>
                <dt className="text-2xl sm:text-3xl font-bold text-[var(--accent)] truncate">
                  {profile.town || profile.region || "Ghana"}
                </dt>
                <dd className="mt-1 text-xs sm:text-sm text-white/75">
                  Campus location
                </dd>
              </div>
              <div>
                <dt className="text-2xl sm:text-3xl font-bold text-[var(--accent)]">
                  3 Portals
                </dt>
                <dd className="mt-1 text-xs sm:text-sm text-white/75">
                  Students, parents &amp; teachers
                </dd>
              </div>
              <div>
                <dt className="text-2xl sm:text-3xl font-bold text-[var(--accent)]">
                  24/7
                </dt>
                <dd className="mt-1 text-xs sm:text-sm text-white/75">
                  Live grades &amp; verified reports
                </dd>
              </div>
            </dl>
          </div>
        </section>

        {/* About & Institutional Pillars */}
        <section id="about" className="py-16 sm:py-20 bg-[var(--background)]">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="grid gap-8 lg:grid-cols-12 items-center">
              <div className="lg:col-span-7 space-y-4">
                <span className="text-xs font-bold uppercase tracking-widest text-[#1e633e]">
                  About {profile.shortName}
                </span>
                <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[var(--foreground)]">
                  Building strong foundations for every learner
                </h2>
                <p className="text-base sm:text-lg text-[var(--foreground-muted)] leading-relaxed whitespace-pre-line">
                  {profile.aboutText ||
                    `${profile.name} is dedicated to strong academic foundations, discipline, and close partnership with parents.`}
                </p>
              </div>
              <div className="lg:col-span-5">
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-7 shadow-sm space-y-4">
                  {profile.logoUrl ? (
                    <img
                      src={profile.logoUrl}
                      alt={profile.name}
                      className="h-16 w-16 rounded-md object-contain"
                    />
                  ) : (
                    <div className="h-14 w-14 rounded-lg bg-[var(--primary)] text-white flex items-center justify-center text-lg font-bold">
                      {profile.shortName.slice(0, 3).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-[var(--foreground-muted)]">
                      Vision &amp; Core Values
                    </div>
                    <p className="mt-2 text-base text-[var(--foreground)] leading-relaxed whitespace-pre-line">
                      {profile.visionText ||
                        profile.slogan ||
                        "Excellence, integrity, and continuous growth for every learner."}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              <div className="rounded-lg border border-[var(--border)] border-t-4 border-t-[var(--accent)] bg-[var(--surface)] p-6 shadow-sm transition-transform hover:-translate-y-0.5">
                <div className="text-xs font-bold uppercase tracking-wider text-[var(--foreground-muted)]">
                  Academic Rigour
                </div>
                <h3 className="mt-2 text-xl font-bold text-[var(--foreground)]">
                  Continuous Assessment
                </h3>
                <p className="mt-2 text-sm text-[var(--foreground-muted)] leading-relaxed">
                  Track class tests, homework, and end-of-term exams transparently across every subject.
                </p>
              </div>
              <div className="rounded-lg border border-[var(--border)] border-t-4 border-t-[#2F8F5B] bg-[var(--surface)] p-6 shadow-sm transition-transform hover:-translate-y-0.5">
                <div className="text-xs font-bold uppercase tracking-wider text-[#1e633e]">
                  Family Partnership
                </div>
                <h3 className="mt-2 text-xl font-bold text-[var(--foreground)]">
                  Real-Time Updates
                </h3>
                <p className="mt-2 text-sm text-[var(--foreground-muted)] leading-relaxed">
                  Parents and guardians follow attendance, homework progress, and school notices in one place.
                </p>
              </div>
              <div className="rounded-lg border border-[var(--border)] border-t-4 border-t-[#1A8FCB] bg-[var(--surface)] p-6 shadow-sm transition-transform hover:-translate-y-0.5">
                <div className="text-xs font-bold uppercase tracking-wider text-[#0f5e87]">
                  Trusted Records
                </div>
                <h3 className="mt-2 text-xl font-bold text-[var(--foreground)]">
                  QR-Verified Reports
                </h3>
                <p className="mt-2 text-sm text-[var(--foreground-muted)] leading-relaxed">
                  Official end-of-term report cards include instant digital verification for authenticity.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Portals & Academics */}
        <section
          id="academics"
          className="border-y border-[var(--border)] bg-[var(--surface)] py-16 sm:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="max-w-2xl">
              <span className="text-xs font-bold uppercase tracking-widest text-[#1e633e]">
                Digital Campus
              </span>
              <h2 className="mt-1 text-3xl sm:text-4xl font-bold tracking-tight text-[var(--foreground)]">
                School Portals &amp; Academic Tools
              </h2>
              <p className="mt-2 text-base text-[var(--foreground-muted)]">
                Dedicated workspaces for students, parents, teachers, and school leadership.
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-6 flex flex-col justify-between space-y-5 shadow-sm">
                <div className="space-y-3">
                  <div className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-[var(--primary)] text-[var(--accent)]">
                    <BookOpen className="h-5 w-5" strokeWidth={1.75} />
                  </div>
                  <h3 className="text-xl font-bold text-[var(--foreground)]">
                    Student Portal
                  </h3>
                  <p className="text-sm text-[var(--foreground-muted)] leading-relaxed">
                    Sign in with your Student ID and PIN to view homework, mark assignments in progress, and check class scores.
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-0.5 text-xs font-medium text-[var(--foreground-muted)]">
                      Homework
                    </span>
                    <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-0.5 text-xs font-medium text-[var(--foreground-muted)]">
                      Class Scores
                    </span>
                    <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-0.5 text-xs font-medium text-[var(--foreground-muted)]">
                      Timetable
                    </span>
                  </div>
                </div>
                <Link
                  href="/login"
                  className="inline-flex w-fit items-center justify-center rounded-full bg-[var(--primary)] px-5 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
                >
                  Student log in
                </Link>
              </div>

              <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-6 flex flex-col justify-between space-y-5 shadow-sm">
                <div className="space-y-3">
                  <div className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-[#1e633e] text-white">
                    <Users className="h-5 w-5" strokeWidth={1.75} />
                  </div>
                  <h3 className="text-xl font-bold text-[var(--foreground)]">
                    Parent Portal
                  </h3>
                  <p className="text-sm text-[var(--foreground-muted)] leading-relaxed">
                    Follow all your children in one login with live score updates, attendance records, and school notices.
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-0.5 text-xs font-medium text-[var(--foreground-muted)]">
                      Attendance
                    </span>
                    <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-0.5 text-xs font-medium text-[var(--foreground-muted)]">
                      Notices
                    </span>
                    <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-0.5 text-xs font-medium text-[var(--foreground-muted)]">
                      Term Results
                    </span>
                  </div>
                </div>
                <Link
                  href="/login"
                  className="inline-flex w-fit items-center justify-center rounded-full bg-[var(--primary)] px-5 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
                >
                  Parent log in
                </Link>
              </div>

              <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-6 flex flex-col justify-between space-y-5 shadow-sm">
                <div className="space-y-3">
                  <div className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-[var(--accent)] text-[#0a2b3d]">
                    <Award className="h-5 w-5" strokeWidth={1.75} />
                  </div>
                  <h3 className="text-xl font-bold text-[var(--foreground)]">
                    Timetable &amp; Reports
                  </h3>
                  <p className="text-sm text-[var(--foreground-muted)] leading-relaxed">
                    View the public class timetable anytime, and unlock official QR-verified end-of-term report cards.
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-0.5 text-xs font-medium text-[var(--foreground-muted)]">
                      Class Schedule
                    </span>
                    <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-0.5 text-xs font-medium text-[var(--foreground-muted)]">
                      QR Verification
                    </span>
                  </div>
                </div>
                <Link
                  href="/timetable"
                  className="inline-flex w-fit items-center justify-center gap-1.5 rounded-full border border-[var(--primary)] px-5 py-2 text-sm font-semibold text-[var(--primary)] transition-colors hover:bg-[var(--primary)] hover:text-white"
                >
                  <Calendar className="h-4 w-4" />
                  View timetable
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Admissions */}
        {profile.showAdmissions ? (
          <section
            id="admissions"
            className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-14"
          >
            <div className="rounded-xl bg-[var(--primary)] text-white p-8 sm:p-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6 shadow-md">
              <div className="space-y-2">
                <span className="text-xs font-bold uppercase tracking-widest text-[var(--accent)]">
                  Admissions Open
                </span>
                <h2 className="text-2xl sm:text-3xl font-bold">
                  Join {profile.name}
                </h2>
                <p className="text-base text-white/80 max-w-xl">
                  Interested in enrolling at {profile.name}? Contact our school
                  office for entry requirements and term dates.
                </p>
              </div>
              {profile.phone ? (
                <a
                  href={`tel:${profile.phone}`}
                  className="inline-flex shrink-0 items-center justify-center rounded-full bg-[var(--accent)] px-6 py-3 text-sm font-bold text-[#0a2b3d] shadow-md transition-transform hover:-translate-y-0.5"
                >
                  Call {profile.phone}
                </a>
              ) : null}
            </div>
          </section>
        ) : null}

        {/* Gallery */}
        {hasGallery ? (
          <section
            id="gallery"
            className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-12 space-y-6"
          >
            <div>
              <h2 className="text-2xl font-semibold">Campus gallery</h2>
              <p className="mt-1 text-base text-[var(--foreground-muted)]">
                Life and activities at {profile.name}.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {profile.galleryImages.map((img) => (
                <Card key={img.key} className="overflow-hidden">
                  <img
                    src={img.url}
                    alt={img.alt}
                    className="h-52 w-full object-cover"
                  />
                  {img.caption ? (
                    <CardContent className="p-3 text-sm text-[var(--foreground-muted)]">
                      {img.caption}
                    </CardContent>
                  ) : null}
                </Card>
              ))}
            </div>
          </section>
        ) : null}

        {/* Contact */}
        <section
          id="contact"
          className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-12 space-y-6"
        >
          <div>
            <h2 className="text-2xl font-semibold">Contact us</h2>
            <p className="mt-1 text-base text-[var(--foreground-muted)]">
              Reach the school administration office.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Card>
              <CardContent className="p-5 flex items-start gap-3">
                <MapPin className="h-5 w-5 text-[var(--primary)] shrink-0 mt-0.5" strokeWidth={1.75} />
                <div>
                  <div className="text-sm font-semibold">Location</div>
                  <div className="text-sm text-[var(--foreground-muted)]">
                    {locationLine || "Contact school office for address"}
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5 flex items-start gap-3">
                <Phone className="h-5 w-5 text-[var(--primary)] shrink-0 mt-0.5" strokeWidth={1.75} />
                <div>
                  <div className="text-sm font-semibold">Phone</div>
                  <div className="text-sm text-[var(--foreground-muted)]">
                    {profile.phone || "Not listed"}
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5 flex items-start gap-3">
                <Mail className="h-5 w-5 text-[var(--primary)] shrink-0 mt-0.5" strokeWidth={1.75} />
                <div>
                  <div className="text-sm font-semibold">Email</div>
                  <div className="text-sm text-[var(--foreground-muted)]">
                    {profile.email || "Not listed"}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>
      </main>

      {/* Dark Institutional Footer */}
      <footer className="bg-[var(--primary)] text-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6 text-sm text-white/75">
          <div>
            <div className="text-base font-bold text-white">
              {profile.name}
            </div>
            {profile.slogan ? (
              <div className="text-xs mt-1 text-[var(--accent)]">
                &ldquo;{profile.slogan}&rdquo;
              </div>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <a href="#about" className="hover:text-white transition-colors">
              About
            </a>
            <a href="#academics" className="hover:text-white transition-colors">
              Portals
            </a>
            <a href="#contact" className="hover:text-white transition-colors">
              Contact
            </a>
            <Link
              href="/login"
              className="rounded-full bg-[var(--accent)] px-4 py-1.5 font-bold text-[#0a2b3d]"
            >
              Portal log in
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
