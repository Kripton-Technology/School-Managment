import { createHmac, timingSafeEqual } from "node:crypto";
import type {
  InitializePaymentInput,
  InitializePaymentResult,
  PaymentProvider,
  VerifyPaymentResult,
} from "./payment-and-rate-limit";

export function computeRevenueSplit(
  amountPesewas: number,
  platformSharePct: number
): { platformSharePesewas: number; schoolSharePesewas: number } {
  const platformSharePesewas = Math.round(
    (amountPesewas * platformSharePct) / 100
  );
  return {
    platformSharePesewas,
    schoolSharePesewas: amountPesewas - platformSharePesewas,
  };
}

export class PaystackPaymentProvider implements PaymentProvider {
  constructor(private readonly secretKey: string) {
    if (!secretKey) {
      throw new Error("PAYSTACK_SECRET_KEY is required.");
    }
  }

  async initializeTransaction(
    input: InitializePaymentInput
  ): Promise<InitializePaymentResult> {
    const res = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.secretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: input.email,
        amount: input.amountPesewas,
        reference: input.reference,
        callback_url: input.callbackUrl,
        subaccount: input.subaccountCode || undefined,
        channels: ["mobile_money", "card"],
        metadata: input.metadata,
      }),
    });

    const json = (await res.json()) as {
      status: boolean;
      message?: string;
      data?: {
        authorization_url: string;
        access_code: string;
        reference: string;
      };
    };

    if (!res.ok || !json.status || !json.data) {
      throw new Error(json.message || "Paystack initialization failed");
    }

    return {
      authorizationUrl: json.data.authorization_url,
      accessCode: json.data.access_code,
      reference: json.data.reference,
    };
  }

  async verifyTransaction(reference: string): Promise<VerifyPaymentResult> {
    const res = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      {
        headers: {
          Authorization: `Bearer ${this.secretKey}`,
        },
      }
    );

    const json = (await res.json()) as {
      status: boolean;
      message?: string;
      data?: {
        reference: string;
        status: "success" | "failed" | "abandoned" | "pending";
        amount: number;
        paid_at?: string;
        channel?: string;
        metadata?: Record<string, unknown>;
      };
    };

    if (!res.ok || !json.status || !json.data) {
      throw new Error(json.message || "Paystack verification failed");
    }

    return {
      reference: json.data.reference,
      status: json.data.status,
      amountPesewas: json.data.amount,
      paidAt: json.data.paid_at,
      channel: json.data.channel,
      metadata: json.data.metadata,
    };
  }

  verifyWebhookSignature(rawBody: string, signatureHeader: string): boolean {
    if (!signatureHeader) return false;
    const expected = createHmac("sha512", this.secretKey)
      .update(rawBody)
      .digest("hex");
    const a = Buffer.from(expected, "utf8");
    const b = Buffer.from(signatureHeader, "utf8");
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  }

  async createSubaccount(params: {
    businessName: string;
    settlementBank: string;
    accountNumber: string;
    percentageCharge: number; // platform's share percentage
  }): Promise<{ subaccountCode: string }> {
    const res = await fetch("https://api.paystack.co/subaccount", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.secretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        business_name: params.businessName,
        settlement_bank: params.settlementBank,
        account_number: params.accountNumber,
        percentage_charge: params.percentageCharge,
      }),
    });

    const json = (await res.json()) as {
      status: boolean;
      message?: string;
      data?: { subaccount_code: string };
    };

    if (!res.ok || !json.status || !json.data) {
      throw new Error(json.message || "Could not create Paystack subaccount");
    }

    return { subaccountCode: json.data.subaccount_code };
  }
}
