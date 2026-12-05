import Link from "next/link";
import {
  Award,
  BookOpen,
  Mail,
  MapPin,
  Phone,
  Users,
} from "lucide-react";
import { Badge, Button, Card, CardContent } from "@sms/ui";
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
        {/* Hero Section */}
        <section
          id="home"
          className="border-b border-[var(--border)] bg-[var(--surface)]"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16 grid gap-8 lg:grid-cols-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="primary">{profile.schoolType} School</Badge>
                {profile.slogan ? (
                  <span className="text-sm text-[var(--foreground-muted)]">
                    Motto: &ldquo;{profile.slogan}&rdquo;
                  </span>
                ) : null}
              </div>

              <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-[var(--foreground)] leading-tight">
                {profile.name}
              </h1>

              <p className="text-base sm:text-lg text-[var(--foreground-muted)] max-w-2xl">
                {profile.welcomeMessage ||
                  `Welcome to ${profile.name}. Access live class scores, daily attendance, homework assignments, and official end-of-term report cards online.`}
              </p>

              <div className="flex flex-wrap gap-3">
                <Link href="/login">
                  <Button size="lg">Portal log in</Button>
                </Link>
                <a href="#about">
                  <Button variant="secondary" size="lg">
                    About the school
                  </Button>
                </a>
              </div>

              <div className="grid grid-cols-3 gap-3 pt-4 border-t border-[var(--border)]">
                <div className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--background)] p-3">
                  <div className="text-xs text-[var(--foreground-muted)]">
                    Level
                  </div>
                  <div className="text-base font-semibold">
                    {profile.schoolType}
                  </div>
                </div>
                <div className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--background)] p-3">
                  <div className="text-xs text-[var(--foreground-muted)]">
                    Location
                  </div>
                  <div className="text-base font-semibold truncate">
                    {profile.town || profile.region || "Ghana"}
                  </div>
                </div>
                <div className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--background)] p-3">
                  <div className="text-xs text-[var(--foreground-muted)]">
                    Portal
                  </div>
                  <div className="text-base font-semibold">24/7 Access</div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5">
              {profile.bannerUrl ? (
                <div className="overflow-hidden rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--background)]">
                  <img
                    src={profile.bannerUrl}
                    alt={`${profile.name} campus`}
                    className="w-full h-64 sm:h-80 object-cover"
                  />
                </div>
              ) : (
                <Card>
                  <CardContent className="p-8 text-center space-y-4">
                    {profile.logoUrl ? (
                      <img
                        src={profile.logoUrl}
                        alt={profile.name}
                        className="mx-auto h-20 w-20 rounded-[var(--radius-sm)] object-contain"
                      />
                    ) : (
                      <div className="mx-auto h-16 w-16 rounded-[var(--radius-md)] bg-[var(--primary)] text-[var(--primary-foreground)] flex items-center justify-center text-xl font-semibold">
                        {profile.shortName.slice(0, 3).toUpperCase()}
                      </div>
                    )}
                    <div className="space-y-1">
                      <div className="text-lg font-semibold">
                        {profile.name}
                      </div>
                      {profile.slogan ? (
                        <div className="text-sm text-[var(--foreground-muted)]">
                          {profile.slogan}
                        </div>
                      ) : null}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </section>

        {/* About & Vision */}
        <section id="about" className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-12 space-y-6">
          <div>
            <h2 className="text-2xl font-semibold">About {profile.shortName}</h2>
            <p className="mt-1 text-base text-[var(--foreground-muted)]">
              Our mission, values, and message from school leadership.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardContent className="p-6 space-y-2">
                <h3 className="text-lg font-semibold">About our school</h3>
                <p className="text-base text-[var(--foreground-muted)] whitespace-pre-line">
                  {profile.aboutText ||
                    `${profile.name} is dedicated to strong academic foundations, discipline, and close partnership with parents.`}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6 space-y-2">
                <h3 className="text-lg font-semibold">Vision and core values</h3>
                <p className="text-base text-[var(--foreground-muted)] whitespace-pre-line">
                  {profile.visionText ||
                    profile.slogan ||
                    "Excellence, integrity, and continuous growth for every learner."}
                </p>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Portals & Academics */}
        <section
          id="academics"
          className="border-y border-[var(--border)] bg-[var(--surface)]"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-12 space-y-6">
            <div>
              <h2 className="text-2xl font-semibold">School portals</h2>
              <p className="mt-1 text-base text-[var(--foreground-muted)]">
                One platform for students, parents, and teachers.
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              <Card>
                <CardContent className="p-6 space-y-3">
                  <BookOpen className="h-5 w-5 text-[var(--primary)]" strokeWidth={1.75} />
                  <h3 className="text-lg font-semibold">Student portal</h3>
                  <p className="text-sm text-[var(--foreground-muted)]">
                    Sign in with your Student ID and PIN to track class tests,
                    homework due dates, and timetables.
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6 space-y-3">
                  <Users className="h-5 w-5 text-[var(--primary)]" strokeWidth={1.75} />
                  <h3 className="text-lg font-semibold">Parent portal</h3>
                  <p className="text-sm text-[var(--foreground-muted)]">
                    Follow all your children in one login with live score
                    updates, attendance records, and notices.
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6 space-y-3">
                  <Award className="h-5 w-5 text-[var(--primary)]" strokeWidth={1.75} />
                  <h3 className="text-lg font-semibold">Verified report cards</h3>
                  <p className="text-sm text-[var(--foreground-muted)]">
                    Unlock and print official end-of-term report cards with
                    QR-code verification.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* Admissions */}
        {profile.showAdmissions ? (
          <section
            id="admissions"
            className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-12"
          >
            <Card>
              <CardContent className="p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="space-y-1">
                  <h2 className="text-2xl font-semibold">Admissions</h2>
                  <p className="text-base text-[var(--foreground-muted)]">
                    Interested in enrolling at {profile.name}? Contact our
                    school office for entry requirements and term dates.
                  </p>
                </div>
                {profile.phone ? (
                  <a href={`tel:${profile.phone}`} className="shrink-0">
                    <Button>Call {profile.phone}</Button>
                  </a>
                ) : null}
              </CardContent>
            </Card>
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

      {/* Footer */}
      <footer className="border-t border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-sm text-[var(--foreground-muted)]">
          <div>
            <div className="font-semibold text-[var(--foreground)]">
              {profile.name}
            </div>
            {profile.slogan ? (
              <div className="text-xs mt-0.5">&ldquo;{profile.slogan}&rdquo;</div>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-5">
            <a href="#about" className="hover:text-[var(--foreground)]">
              About
            </a>
            <a href="#academics" className="hover:text-[var(--foreground)]">
              Portals
            </a>
            <a href="#contact" className="hover:text-[var(--foreground)]">
              Contact
            </a>
            <Link href="/login" className="font-semibold text-[var(--primary)]">
              Portal log in
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
