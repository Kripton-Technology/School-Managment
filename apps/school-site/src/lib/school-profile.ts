import { unstable_cache } from "next/cache";
import { createSchoolDb, schoolSchema, type GalleryImageItem } from "@sms/shared";

export interface PublicSchoolProfile {
  id: string | null;
  name: string;
  shortName: string;
  slogan: string | null;
  schoolType: string;
  address: string | null;
  town: string | null;
  region: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  primaryColor: string;
  accentColor: string;
  logoUrl: string | null;
  bannerUrl: string | null;
  welcomeMessage: string | null;
  aboutText: string | null;
  visionText: string | null;
  showAdmissions: boolean;
  showGallery: boolean;
  galleryImages: GalleryImageItem[];
  collectionMode: string;
  status: string;
  version: number;
}

function getFallbackProfile(): PublicSchoolProfile {
  return {
    id: null,
    name: process.env.NEXT_PUBLIC_SCHOOL_NAME || "School Portal",
    shortName: "SMS",
    slogan: null,
    schoolType: "Basic",
    address: null,
    town: null,
    region: null,
    phone: null,
    email: null,
    website: null,
    primaryColor: process.env.NEXT_PUBLIC_PRIMARY_COLOR || "#0A2B3D",
    accentColor: "#E8A838",
    logoUrl: null,
    bannerUrl: null,
    welcomeMessage: null,
    aboutText: null,
    visionText: null,
    showAdmissions: false,
    showGallery: true,
    galleryImages: [],
    collectionMode: "platform",
    status: "setting_up",
    version: 1,
  };
}

async function fetchSchoolProfileFromDb(): Promise<PublicSchoolProfile> {
  if (!process.env.DATABASE_URL) {
    return getFallbackProfile();
  }

  try {
    const db = createSchoolDb();
    const [row] = await db.select().from(schoolSchema.schoolProfile).limit(1);
    if (!row) {
      return getFallbackProfile();
    }

    return {
      id: row.id,
      name: row.name,
      shortName: row.shortName,
      slogan: row.slogan,
      schoolType: row.schoolType,
      address: row.address,
      town: row.town,
      region: row.region,
      phone: row.phone,
      email: row.email,
      website: row.website,
      primaryColor: row.primaryColor || "#0A2B3D",
      accentColor: row.accentColor || "#E8A838",
      logoUrl: row.logoUrl,
      bannerUrl: row.bannerUrl,
      welcomeMessage: row.welcomeMessage,
      aboutText: row.aboutText,
      visionText: row.visionText,
      showAdmissions: row.showAdmissions,
      showGallery: row.showGallery,
      galleryImages: row.galleryImages ?? [],
      collectionMode: row.collectionMode || "platform",
      status: row.status,
      version: row.version,
    };
  } catch {
    return getFallbackProfile();
  }
}

const getCachedSchoolProfileProd = unstable_cache(
  fetchSchoolProfileFromDb,
  ["school-profile-v1"],
  {
    tags: ["school-profile"],
    revalidate: 300,
  }
);

export async function getCachedSchoolProfile(): Promise<PublicSchoolProfile> {
  if (process.env.NODE_ENV === "development") {
    return fetchSchoolProfileFromDb();
  }
  return getCachedSchoolProfileProd();
}
