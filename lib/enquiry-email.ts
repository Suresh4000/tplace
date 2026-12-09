import { randomBytes } from "node:crypto";
import nodemailer from "nodemailer";

export async function notifyNewEnquiry(productSlug: string) {
  const reference = randomBytes(6).toString("hex");
  const sender = process.env.GMAIL_SMTP_USER?.trim();
  const password = process.env.GMAIL_SMTP_APP_PASSWORD?.replace(/\s/g, "");
  const recipient = process.env.TPLACE_ENQUIRY_EMAIL?.trim();

  if (!sender || !password || !recipient) {
    console.warn("tplace enquiry email skipped: Gmail SMTP is not configured.", { reference });
    return;
  }

  try {
    const transport = nodemailer.createTransport({
      service: "gmail",
      auth: { user: sender, pass: password },
      connectionTimeout: 5_000,
      greetingTimeout: 5_000,
      socketTimeout: 10_000,
    });

    const mail = await transport.sendMail({
      from: { name: "tplace", address: sender },
      to: recipient,
      subject: `New tplace product enquiry [${reference}]`,
      text: `A visitor submitted an enquiry for ${productSlug}.\n\nOpen Recent enquiries in the tplace admin dashboard to read it and reply.`,
    });
    if (!mail.accepted.length) {
      console.error("tplace enquiry email rejected by SMTP", { reference, messageId: mail.messageId });
      return;
    }
    console.info("tplace enquiry email accepted by SMTP", { reference, messageId: mail.messageId });
  } catch (error) {
    console.error("tplace enquiry email failed", {
      reference,
      code: (error as { code?: string } | null)?.code ?? "unknown",
    });
  }
}
