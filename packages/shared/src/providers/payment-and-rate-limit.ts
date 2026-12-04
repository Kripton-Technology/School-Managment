export interface InitializePaymentInput {
  email: string;
  amountPesewas: number;
  reference: string;
  callbackUrl: string;
  subaccountCode?: string;
  metadata: {
    schoolId: string;
    studentId: string;
    termId: string;
    [key: string]: string;
  };
}

export interface InitializePaymentResult {
  authorizationUrl: string;
  accessCode: string;
  reference: string;
}

export interface VerifyPaymentResult {
  reference: string;
  status: "success" | "failed" | "abandoned" | "pending";
  amountPesewas: number;
  paidAt?: string;
  channel?: string;
  metadata?: Record<string, unknown>;
}

export interface PaymentProvider {
  initializeTransaction(
    input: InitializePaymentInput
  ): Promise<InitializePaymentResult>;
  verifyTransaction(reference: string): Promise<VerifyPaymentResult>;
  verifyWebhookSignature(rawBody: string, signatureHeader: string): boolean;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: Date;
}

export interface RateLimiter {
  check(params: {
    key: string;
    limit: number;
    windowSeconds: number;
  }): Promise<RateLimitResult>;
}
