import * as OTPAuth from "otpauth";
import QRCode from "qrcode";

export interface GeneratedTotp {
  secretBase32: string;
  otpauthUri: string;
}

export function generateTotpSecret(
  accountEmail: string,
  issuer = "SMS Platform Admin"
): GeneratedTotp {
  const secret = new OTPAuth.Secret({ size: 20 });
  const totp = new OTPAuth.TOTP({
    issuer,
    label: accountEmail,
    algorithm: "SHA1",
    digits: 6,
    period: 30,
    secret,
  });

  return {
    secretBase32: secret.base32,
    otpauthUri: totp.toString(),
  };
}

export async function generateTotpQrDataUrl(
  otpauthUri: string
): Promise<string> {
  return QRCode.toDataURL(otpauthUri, {
    width: 220,
    margin: 2,
  });
}

export function verifyTotpCode(secretBase32: string, token: string): boolean {
  const clean = token.replace(/\s+/g, "");
  if (!/^\d{6}$/.test(clean)) {
    return false;
  }

  const totp = new OTPAuth.TOTP({
    algorithm: "SHA1",
    digits: 6,
    period: 30,
    secret: OTPAuth.Secret.fromBase32(secretBase32),
  });

  const delta = totp.validate({ token: clean, window: 1 });
  return delta !== null;
}
