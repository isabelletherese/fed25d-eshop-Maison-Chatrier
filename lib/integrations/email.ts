import "server-only";
import { z } from "zod";

const resendMessage = z.object({
  from: z.email(),
  to: z.email(),
  subject: z.string().min(1),
  text: z.string().min(1),
});
const resendAcceptance = z.object({ id: z.string().min(1) });
export const emailTimeoutMs = 5_000;

export type EmailOutcome = "accepted" | "failed" | "uncertain";

export async function sendEmail(message: unknown, idempotencyKey: string): Promise<EmailOutcome> {
  const payload = resendMessage.safeParse(message);
  const apiKey = process.env.RESEND_API_KEY;
  if (!payload.success || !apiKey) return "failed";

  try {
    const response = await fetch(process.env.RESEND_EMAIL_URL ?? "https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify(payload.data),
      signal: AbortSignal.timeout(emailTimeoutMs),
    });

    if (response.ok) {
      return resendAcceptance.safeParse(await response.json()).success ? "accepted" : "uncertain";
    }
    if (response.status >= 400 && response.status < 500 && ![408, 409].includes(response.status)) {
      return "failed";
    }
  } catch {
    // The provider may have accepted the send before the connection failed.
  }

  return "uncertain";
}
