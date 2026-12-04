import { NextResponse } from "next/server";
import { getCachedSchoolProfile } from "@/lib/school-profile";

export async function GET() {
  const profile = await getCachedSchoolProfile();

  return NextResponse.json(
    {
      name: profile.name,
      short_name: profile.shortName,
      description: profile.slogan || `${profile.name} School Portal`,
      start_url: "/portal",
      display: "standalone",
      background_color: "#f9fafb",
      theme_color: profile.primaryColor,
      icons: profile.logoUrl
        ? [
            {
              src: profile.logoUrl,
              sizes: "192x192",
              type: "image/png",
            },
          ]
        : [],
    },
    {
      headers: {
        "Content-Type": "application/manifest+json",
      },
    }
  );
}
