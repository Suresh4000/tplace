import { randomBytes } from "node:crypto";
import nodemailer from "nodemailer";
import { siteOrigin } from "./site";

export async function notifyNewEnquiry(productSlug: string | null) {
  const reference = randomBytes(6).toString("hex");
  const sender = process.env.GMAIL_SMTP_USER?.trim();
  const password = process.env.GMAIL_SMTP_APP_PASSWORD?.replace(/\s/g, "");
  const recipient = process.env.TPLACE_ENQUIRY_EMAIL?.trim() || process.env.TPLACE_ADMIN_EMAIL?.trim();

  if (!sender || !password || !recipient) {
    console.warn("tplace enquiry email skipped: Gmail SMTP is not configured.", { reference });
    return;
  }

  let deadline: ReturnType<typeof setTimeout> | undefined;
  try {
    const transport = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 587,
      requireTLS: true,
      auth: { user: sender, pass: password },
      connectionTimeout: 5_000,
      greetingTimeout: 5_000,
      socketTimeout: 10_000,
    });

    const enquiryType = productSlug === null ? "contact" : "product";
    const description = productSlug === null
      ? "A visitor submitted an enquiry through the Contact page."
      : `A visitor submitted an enquiry for ${productSlug}.`;
    const inboxUrl = new URL("/admin?view=enquiries", siteOrigin);
    const timeout = new Promise<never>((_, reject) => {
      deadline = setTimeout(() => {
        reject(Object.assign(new Error("Enquiry SMTP deadline exceeded"), { code: "ETIMEDOUT" }));
      }, 15_000);
    });
    const mail = await Promise.race([timeout, transport.sendMail({
      from: { name: "tplace", address: sender },
      to: recipient,
      subject: `New tplace ${enquiryType} enquiry [${reference}]`,
      text: `${description}\n\nOpen the admin inbox to read it and reply:\n${inboxUrl.href}`,
    })]);
    if (!mail.accepted.length) {
      console.error("tplace enquiry email rejected by SMTP", { reference, messageId: mail.messageId });
      return;
    }
    console.info("tplace enquiry email accepted by SMTP", { reference, messageId: mail.messageId });
  } catch (error) {
    const smtpError = error as { code?: string; responseCode?: number } | null;
    console.error("tplace enquiry email failed", {
      reference,
      code: smtpError?.code ?? "unknown",
      responseCode: smtpError?.responseCode,
    });
  } finally {
    clearTimeout(deadline);
  }
}
