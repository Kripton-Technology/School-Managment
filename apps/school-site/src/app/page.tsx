import Link from "next/link";
import { Button, Card, CardContent } from "@sms/ui";
import { getCachedSchoolProfile } from "@/lib/school-profile";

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

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] flex flex-col">
      {/* Header */}
      <header className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            {profile.logoUrl ? (
              <img
                src={profile.logoUrl}
                alt={profile.name}
                className="h-9 w-9 rounded-[var(--radius-sm)] object-contain shrink-0"
              />
            ) : (
              <div className="h-9 w-9 rounded-[var(--radius-sm)] bg-[var(--primary)] text-[var(--primary-foreground)] flex items-center justify-center text-xs font-semibold shrink-0">
                {profile.shortName.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="text-base font-semibold truncate">
                {profile.name}
              </div>
              {profile.slogan ? (
                <div className="text-xs text-[var(--foreground-muted)] truncate">
                  {profile.slogan}
                </div>
              ) : null}
            </div>
          </div>

          <Link href="/login" className="shrink-0">
            <Button size="sm">Log in</Button>
          </Link>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Banner */}
        {profile.bannerUrl ? (
          <div className="overflow-hidden rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)]">
            <img
              src={profile.bannerUrl}
              alt={`${profile.name} campus`}
              className="w-full h-56 sm:h-72 object-cover"
            />
          </div>
        ) : null}

        {/* Welcome & About */}
        {!profile.welcomeMessage && !profile.aboutText ? (
          <Card>
            <CardContent className="p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-lg font-semibold">
                  Welcome to {profile.name}
                </h2>
                <p className="text-base text-[var(--foreground-muted)]">
                  Sign in to view class scores, attendance, homework, and term
                  results.
                </p>
              </div>
              <Link href="/login" className="shrink-0">
                <Button>Log in to portal</Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {profile.welcomeMessage ? (
              <Card>
                <CardContent className="p-6 space-y-2">
                  <h2 className="text-lg font-semibold">Welcome message</h2>
                  <p className="text-base text-[var(--foreground-muted)] whitespace-pre-line">
                    {profile.welcomeMessage}
                  </p>
                </CardContent>
              </Card>
            ) : null}

            {profile.aboutText ? (
              <Card>
                <CardContent className="p-6 space-y-2">
                  <h2 className="text-lg font-semibold">About our school</h2>
                  <p className="text-base text-[var(--foreground-muted)] whitespace-pre-line">
                    {profile.aboutText}
                  </p>
                </CardContent>
              </Card>
            ) : null}
          </div>
        )}

        {profile.visionText ? (
          <Card>
            <CardContent className="p-6 space-y-2">
              <h2 className="text-lg font-semibold">Vision and core values</h2>
              <p className="text-base text-[var(--foreground-muted)] whitespace-pre-line">
                {profile.visionText}
              </p>
            </CardContent>
          </Card>
        ) : null}

        {profile.showAdmissions ? (
          <Card>
            <CardContent className="p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-lg font-semibold">Admissions</h2>
                <p className="text-base text-[var(--foreground-muted)]">
                  Contact the school office for enrollment and term dates.
                </p>
              </div>
              {profile.phone ? (
                <a href={`tel:${profile.phone}`}>
                  <Button variant="secondary">Call {profile.phone}</Button>
                </a>
              ) : null}
            </CardContent>
          </Card>
        ) : null}

        {/* Gallery */}
        {profile.showGallery && profile.galleryImages.length > 0 ? (
          <section className="space-y-4">
            <h2 className="text-lg font-semibold">Gallery</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {profile.galleryImages.map((img) => (
                <Card key={img.key} className="overflow-hidden">
                  <img
                    src={img.url}
                    alt={img.alt}
                    className="h-48 w-full object-cover"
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
      </main>

      {/* Contact Footer */}
      <footer className="border-t border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-sm text-[var(--foreground-muted)]">
          <div>
            <div className="font-semibold text-[var(--foreground)]">
              {profile.name}
            </div>
            {locationLine ? <div>{locationLine}</div> : null}
          </div>
          <div className="flex flex-wrap gap-4">
            {profile.phone ? <span>Phone: {profile.phone}</span> : null}
            {profile.email ? <span>Email: {profile.email}</span> : null}
            {profile.website ? <span>{profile.website}</span> : null}
          </div>
        </div>
      </footer>
    </div>
  );
}
