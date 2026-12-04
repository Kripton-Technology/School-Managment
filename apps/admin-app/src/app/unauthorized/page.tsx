import Link from "next/link";
import { Button, Card, CardContent } from "@sms/ui";

export default function AdminUnauthorizedPage() {
  return (
    <div className="min-h-screen bg-[var(--background)] flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardContent className="p-6 text-center space-y-4">
          <h1 className="text-2xl font-semibold text-[var(--foreground)]">
            Access denied
          </h1>
          <p className="text-base text-[var(--foreground-muted)]">
            Your account role does not have permission to open this page.
          </p>
          <Link href="/" className="inline-block">
            <Button variant="secondary">Back to overview</Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
