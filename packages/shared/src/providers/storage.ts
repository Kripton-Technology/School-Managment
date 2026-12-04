import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  DeleteObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

export interface UploadResult {
  key: string;
  url: string;
  sizeBytes: number;
  contentType: string;
}

export interface StorageProvider {
  upload(params: {
    key: string;
    body: Buffer | Uint8Array;
    contentType: string;
  }): Promise<UploadResult>;
  delete(key: string): Promise<void>;
}

/**
 * Local disk fallback for development.
 */
export class LocalDiskStorageProvider implements StorageProvider {
  private readonly baseDir: string;
  private readonly publicUrlPrefix: string;

  constructor(options?: { baseDir?: string; publicUrlPrefix?: string }) {
    this.baseDir =
      options?.baseDir ?? path.join(process.cwd(), "public", "uploads");
    this.publicUrlPrefix = options?.publicUrlPrefix ?? "/uploads";
  }

  async upload(params: {
    key: string;
    body: Buffer | Uint8Array;
    contentType: string;
  }): Promise<UploadResult> {
    const safeKey = params.key.replace(/^\/+/, "").replace(/\.\./g, "");
    const targetPath = path.join(this.baseDir, safeKey);
    await mkdir(path.dirname(targetPath), { recursive: true });
    await writeFile(targetPath, params.body);

    return {
      key: safeKey,
      url: `${this.publicUrlPrefix}/${safeKey}`,
      sizeBytes: params.body.byteLength,
      contentType: params.contentType,
    };
  }

  async delete(key: string): Promise<void> {
    const safeKey = key.replace(/^\/+/, "").replace(/\.\./g, "");
    const targetPath = path.join(this.baseDir, safeKey);
    try {
      await unlink(targetPath);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
        throw error;
      }
    }
  }
}

/**
 * Cloudflare R2 (S3-compatible) storage provider.
 */
export class R2StorageProvider implements StorageProvider {
  private readonly client: S3Client;
  private readonly bucket: string;
  private readonly publicBaseUrl: string;

  constructor(config: {
    accountId: string;
    accessKeyId: string;
    secretAccessKey: string;
    bucket: string;
    publicBaseUrl: string;
  }) {
    this.bucket = config.bucket;
    this.publicBaseUrl = config.publicBaseUrl.replace(/\/$/, "");
    this.client = new S3Client({
      region: "auto",
      endpoint: `https://${config.accountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
      },
    });
  }

  async upload(params: {
    key: string;
    body: Buffer | Uint8Array;
    contentType: string;
  }): Promise<UploadResult> {
    const safeKey = params.key.replace(/^\/+/, "").replace(/\.\./g, "");
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: safeKey,
        Body: params.body,
        ContentType: params.contentType,
      })
    );

    return {
      key: safeKey,
      url: `${this.publicBaseUrl}/${safeKey}`,
      sizeBytes: params.body.byteLength,
      contentType: params.contentType,
    };
  }

  async delete(key: string): Promise<void> {
    const safeKey = key.replace(/^\/+/, "").replace(/\.\./g, "");
    await this.client.send(
      new DeleteObjectCommand({
        Bucket: this.bucket,
        Key: safeKey,
      })
    );
  }
}

export function getStorageProvider(): StorageProvider {
  if (
    process.env.STORAGE_PROVIDER === "r2" &&
    process.env.R2_ACCOUNT_ID &&
    process.env.R2_ACCESS_KEY_ID &&
    process.env.R2_SECRET_ACCESS_KEY &&
    process.env.R2_BUCKET &&
    process.env.R2_PUBLIC_URL
  ) {
    return new R2StorageProvider({
      accountId: process.env.R2_ACCOUNT_ID,
      accessKeyId: process.env.R2_ACCESS_KEY_ID,
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
      bucket: process.env.R2_BUCKET,
      publicBaseUrl: process.env.R2_PUBLIC_URL,
    });
  }

  return new LocalDiskStorageProvider();
}
