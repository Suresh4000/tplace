import { z } from "zod";

export const maxScreenshotBytes = 10 * 1024 * 1024;
export const screenshotTypes = ["image/png", "image/jpeg", "image/webp"] as const;

export const screenshotInput = z.object({
  productId: z.uuid(),
  type: z.enum(screenshotTypes),
  size: z.number().int().min(12).max(maxScreenshotBytes),
  alt: z.string().trim().min(1).max(160),
});

export type ScreenshotInput = z.infer<typeof screenshotInput>;
