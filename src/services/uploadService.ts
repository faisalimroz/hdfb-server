import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { loadEnv } from '../config/env';
import { AppError } from '../utils/AppError';

const IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const MEDIA_MIME_TYPES = new Set([
  ...IMAGE_MIME_TYPES,
  'video/mp4',
  'video/webm',
]);

const CV_MIME_TYPES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

function ensureDir(dirPath: string): void {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function createStorage(subDir: string): multer.StorageEngine {
  return multer.diskStorage({
    destination(_req, _file, cb) {
      const env = loadEnv();
      const targetDir = path.resolve(process.cwd(), env.UPLOAD_DIR, subDir);
      ensureDir(targetDir);
      cb(null, targetDir);
    },
    filename(_req, file, cb) {
      const ext = path.extname(file.originalname).toLowerCase().replace(/[^a-z0-9.]/g, '');
      const uniqueName = `${Date.now()}-${crypto.randomUUID()}${ext}`;
      cb(null, uniqueName);
    },
  });
}

function createUploader(subDir: string, allowedMimes: Set<string>, fieldLabel: string) {
  const maxMb = Number(process.env.MAX_UPLOAD_SIZE_MB) || 10;
  return multer({
    storage: createStorage(subDir),
    limits: {
      fileSize: maxMb * 1024 * 1024,
    },
    fileFilter(_req, file, cb) {
      if (!allowedMimes.has(file.mimetype)) {
        cb(
          new AppError(
            `Unsupported ${fieldLabel} file type (${file.mimetype})`,
            400
          )
        );
        return;
      }
      cb(null, true);
    },
  });
}

export const uploadImage = createUploader('images', IMAGE_MIME_TYPES, 'image');
export const uploadMedia = createUploader('media', MEDIA_MIME_TYPES, 'media');
export const uploadCv = createUploader('cvs', CV_MIME_TYPES, 'CV');

export function buildUploadedFileUrl(subDir: string, filename: string): string {
  return `/uploads/${subDir}/${filename}`;
}
