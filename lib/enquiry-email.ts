import nodemailer from "nodemailer";

export async function notifyNewEnquiry(productSlug: string) {
  const sender = process.env.GMAIL_SMTP_USER?.trim();
  const password = process.env.GMAIL_SMTP_APP_PASSWORD?.replace(/\s/g, "");
  const recipient = process.env.TPLACE_ENQUIRY_EMAIL?.trim();

  if (!sender || !password || !recipient) {
    console.warn("tplace enquiry email skipped: Gmail SMTP is not configured.");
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

    await transport.sendMail({
      from: { name: "tplace", address: sender },
      to: recipient,
      subject: "New tplace product enquiry",
      text: `A visitor submitted an enquiry for ${productSlug}.\n\nOpen Recent enquiries in the tplace admin dashboard to read it and reply.`,
    });
  } catch (error) {
    console.error("tplace enquiry email failed", {
      code: (error as { code?: string } | null)?.code ?? "unknown",
    });
  }
}
