export interface SendEmailInput {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export interface EmailProvider {
  send(input: SendEmailInput): Promise<{ id: string }>;
}

export class ConsoleEmailProvider implements EmailProvider {
  async send(input: SendEmailInput): Promise<{ id: string }> {
    console.info("[Email:Console]", {
      to: input.to,
      subject: input.subject,
      preview: input.text.slice(0, 120),
    });
    return { id: `console-email-${Date.now()}` };
  }
}

export class ResendEmailProvider implements EmailProvider {
  constructor(
    private readonly apiKey: string,
    private readonly fromEmail: string
  ) {}

  async send(input: SendEmailInput): Promise<{ id: string }> {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: this.fromEmail,
        to: [input.to],
        subject: input.subject,
        text: input.text,
        html: input.html,
      }),
    });

    const data = (await res.json()) as { id?: string; message?: string };
    if (!res.ok || !data.id) {
      throw new Error(data.message || "Resend email failed");
    }
    return { id: data.id };
  }
}

export interface SendSmsInput {
  to: string;
  message: string;
}

export interface SmsProvider {
  send(input: SendSmsInput): Promise<{ id: string }>;
}

export class ConsoleSmsProvider implements SmsProvider {
  async send(input: SendSmsInput): Promise<{ id: string }> {
    console.info("[SMS:Console]", {
      to: input.to,
      message: input.message,
    });
    return { id: `console-sms-${Date.now()}` };
  }
}

export class ArkeselSmsProvider implements SmsProvider {
  constructor(
    private readonly apiKey: string,
    private readonly senderId: string
  ) {}

  async send(input: SendSmsInput): Promise<{ id: string }> {
    const res = await fetch("https://sms.arkesel.com/api/v2/sms/send", {
      method: "POST",
      headers: {
        "api-key": this.apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        sender: this.senderId,
        message: input.message,
        recipients: [input.to.replace(/^\+/, "")],
      }),
    });

    if (!res.ok) {
      throw new Error(`Arkesel SMS failed (${res.status})`);
    }
    return { id: `arkesel-${Date.now()}` };
  }
}

export class MNotifySmsProvider implements SmsProvider {
  constructor(
    private readonly apiKey: string,
    private readonly senderId: string
  ) {}

  async send(input: SendSmsInput): Promise<{ id: string }> {
    const res = await fetch(
      `https://api.mnotify.com/api/sms/quick?key=${encodeURIComponent(this.apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipient: [input.to.replace(/^\+/, "")],
          sender: this.senderId,
          message: input.message,
          is_schedule: false,
        }),
      }
    );

    if (!res.ok) {
      throw new Error(`mNotify SMS failed (${res.status})`);
    }
    return { id: `mnotify-${Date.now()}` };
  }
}

export function getEmailProvider(): EmailProvider {
  if (
    process.env.EMAIL_PROVIDER === "resend" &&
    process.env.RESEND_API_KEY &&
    process.env.RESEND_FROM_EMAIL
  ) {
    return new ResendEmailProvider(
      process.env.RESEND_API_KEY,
      process.env.RESEND_FROM_EMAIL
    );
  }
  return new ConsoleEmailProvider();
}

export function getSmsProvider(): SmsProvider {
  const senderId = process.env.SMS_SENDER_ID || "SchoolSMS";
  if (process.env.SMS_PROVIDER === "arkesel" && process.env.ARKESEL_API_KEY) {
    return new ArkeselSmsProvider(process.env.ARKESEL_API_KEY, senderId);
  }
  if (process.env.SMS_PROVIDER === "mnotify" && process.env.MNOTIFY_API_KEY) {
    return new MNotifySmsProvider(process.env.MNOTIFY_API_KEY, senderId);
  }
  return new ConsoleSmsProvider();
}
