import fs from "node:fs";
import path from "node:path";

const ATTACHMENTS_DIR =
  process.env.ATTACHMENTS_DIR || path.join(process.cwd(), "data", "attachments");

export function getAttachmentsDir(): string {
  if (!fs.existsSync(ATTACHMENTS_DIR)) {
    fs.mkdirSync(ATTACHMENTS_DIR, { recursive: true });
  }
  return ATTACHMENTS_DIR;
}

function normalizeStoragePath(filePath: string): string {
  const normalized = filePath.trim().replace(/\\/g, "/").replace(/^\/+/, "");
  if (!normalized || normalized.includes("\0")) {
    throw new Error("مسار الملف غير صالح");
  }

  const segments = normalized.split("/");
  if (segments.some((segment) => !segment || segment === "." || segment === "..")) {
    throw new Error("مسار الملف غير صالح");
  }

  if (path.isAbsolute(filePath) || /^[a-zA-Z]:/.test(filePath.trim())) {
    throw new Error("مسار الملف غير صالح");
  }

  return normalized;
}

export function resolveStoragePath(filePath: string): string {
  const normalized = normalizeStoragePath(filePath);
  const base = path.resolve(getAttachmentsDir());
  const resolved = path.resolve(base, normalized);
  const relative = path.relative(base, resolved);
  if (!relative || relative.startsWith("..") || path.isAbsolute(relative)) {
    throw new Error("مسار الملف غير صالح");
  }
  return resolved;
}

export function splitStoragePath(filePath: string) {
  const normalized = normalizeStoragePath(filePath);
  const lastSlashIndex = normalized.lastIndexOf("/");
  if (lastSlashIndex === -1) {
    return { folder: "", fileName: normalized };
  }
  return {
    folder: normalized.slice(0, lastSlashIndex),
    fileName: normalized.slice(lastSlashIndex + 1),
  };
}

export function assertStoragePathsExist(paths: string[]) {
  const uniquePaths = Array.from(new Set(paths.map((v) => v.trim()).filter(Boolean)));

  for (const filePath of uniquePaths) {
    const { fileName } = splitStoragePath(filePath);
    if (!fileName) throw new Error("مسار الملف غير صالح");

    const fullPath = resolveStoragePath(filePath);
    if (!fs.existsSync(fullPath)) {
      throw new Error(`الملف غير موجود في التخزين: ${filePath}`);
    }
  }
}

export function saveUploadedFile(filePath: string, data: Buffer | Uint8Array) {
  const fullPath = resolveStoragePath(filePath);
  const dir = path.dirname(fullPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(fullPath, data);
  return fullPath;
}

export function deleteStorageFile(filePath: string) {
  const fullPath = resolveStoragePath(filePath);
  if (fs.existsSync(fullPath)) {
    fs.unlinkSync(fullPath);
  }
}

export function listStorageFolder(folder: string) {
  const fullDir = folder.trim() ? resolveStoragePath(folder) : getAttachmentsDir();
  if (!fs.existsSync(fullDir)) return [];
  return fs.readdirSync(fullDir).map((name) => ({ name }));
}
