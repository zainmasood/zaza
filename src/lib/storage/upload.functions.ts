import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { assertCanAccessAssignment, assertSupportOrManagerRole } from "@/lib/auth/rbac.server";
import { requireAuth } from "@/lib/db/middleware";
import { saveUploadedFile, splitStoragePath } from "@/lib/storage/local-storage.server";

const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;
const MAX_UPLOAD_BASE64_CHARS = Math.ceil(MAX_UPLOAD_BYTES / 3) * 4;

const imageExtensions = new Set(["jpg", "jpeg", "png", "webp"]);
const documentExtensions = new Set(["pdf", "csv", "xlsx", "xls", "txt"]);
const batteryFileExtensions = new Set(["log", "csv", "txt"]);
const allowedExtensions = new Set([
  ...imageExtensions,
  ...documentExtensions,
  ...batteryFileExtensions,
]);

const uploadSchema = z.object({
  filePath: z.string().trim().min(3).max(500),
  fileBase64: z.string().min(1).max(MAX_UPLOAD_BASE64_CHARS),
  contentType: z.string().trim().max(120).optional(),
});

function getExtension(filePath: string) {
  const { fileName } = splitStoragePath(filePath);
  const dot = fileName.lastIndexOf(".");
  return dot === -1 ? "" : fileName.slice(dot + 1).toLowerCase();
}

function assertImageMagicBytes(buffer: Buffer, ext: string) {
  const isJpeg =
    buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isPng =
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a;
  const isWebp =
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP";

  if ((ext === "jpg" || ext === "jpeg") && !isJpeg) throw new Error("ملف الصورة غير صالح");
  if (ext === "png" && !isPng) throw new Error("ملف الصورة غير صالح");
  if (ext === "webp" && !isWebp) throw new Error("ملف الصورة غير صالح");
}

function assertUploadContent(filePath: string, buffer: Buffer, contentType?: string) {
  if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
    throw new Error("حجم الملف غير صالح");
  }

  const ext = getExtension(filePath);
  if (!allowedExtensions.has(ext)) {
    throw new Error("امتداد الملف غير مسموح");
  }

  const normalizedContentType = contentType?.toLowerCase();
  if (imageExtensions.has(ext)) {
    if (normalizedContentType && !normalizedContentType.startsWith("image/")) {
      throw new Error("نوع محتوى الصورة غير صالح");
    }
    assertImageMagicBytes(buffer, ext);
  }

  if (ext === "pdf" && buffer.subarray(0, 4).toString("ascii") !== "%PDF") {
    throw new Error("ملف PDF غير صالح");
  }

  if (ext === "xlsx" && buffer.subarray(0, 2).toString("ascii") !== "PK") {
    throw new Error("ملف الجدول غير صالح");
  }

  if (ext === "xls") {
    const isOle =
      buffer.length >= 4 &&
      buffer[0] === 0xd0 &&
      buffer[1] === 0xcf &&
      buffer[2] === 0x11 &&
      buffer[3] === 0xe0;
    const isZipBased = buffer.subarray(0, 2).toString("ascii") === "PK";
    if (!isOle && !isZipBased) throw new Error("ملف الجدول غير صالح");
  }
}

async function assertCanUploadToPath(
  db: Parameters<typeof assertCanAccessAssignment>[0],
  userId: string,
  roles: Parameters<typeof assertCanAccessAssignment>[2],
  filePath: string,
) {
  const [scope, id] = filePath.trim().replace(/\\/g, "/").replace(/^\/+/, "").split("/");
  if (!scope || !id) throw new Error("مسار الملف غير صالح");

  if (scope === "assignment") {
    await assertCanAccessAssignment(db, userId, roles, id);
    return;
  }

  if (scope === "ticket" || scope === "knowledge_base") {
    assertSupportOrManagerRole(roles);
    return;
  }

  throw new Error("مسار الملف غير مسموح");
}

export const uploadAttachmentFile = createServerFn({ method: "POST" })
  .middleware([requireAuth])
  .inputValidator((input) => uploadSchema.parse(input))
  .handler(async ({ context, data }) => {
    await assertCanUploadToPath(context.db, context.userId, context.roles, data.filePath);

    if (!/^[A-Za-z0-9+/]+={0,2}$/.test(data.fileBase64) || data.fileBase64.length % 4 !== 0) {
      throw new Error("ترميز الملف غير صالح");
    }

    const buffer = Buffer.from(data.fileBase64, "base64");
    assertUploadContent(data.filePath, buffer, data.contentType);
    saveUploadedFile(data.filePath, buffer);
    return { ok: true, path: data.filePath };
  });
