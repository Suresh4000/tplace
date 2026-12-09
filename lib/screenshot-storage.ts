import type { ScreenshotInput } from "./screenshot";

export const screenshotBucket = "product-screenshots";
const extensions = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };

export function screenshotKey(productId: string, id: string, type: ScreenshotInput["type"]) {
  return `screenshots/${productId}/${id}.${extensions[type]}`;
}

export async function verifyScreenshot(blob: Blob, type: ScreenshotInput["type"], size: number) {
  if (blob.type !== type || blob.size !== size) return false;
  const signature = Buffer.from(await blob.slice(0, 12).arrayBuffer());
  switch (type) {
    case "image/png":
      return signature.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"));
    case "image/jpeg":
      return signature.subarray(0, 3).equals(Buffer.from("ffd8ff", "hex"));
    case "image/webp":
      return signature.toString("ascii", 0, 4) === "RIFF" && signature.toString("ascii", 8, 12) === "WEBP";
  }
}
