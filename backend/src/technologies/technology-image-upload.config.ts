import { randomUUID } from 'crypto';
import type { Request } from 'express';
import { extname, join } from 'path';
import type { FileFilterCallback } from 'multer';
import { diskStorage } from 'multer';
import { isAllowedImageMime } from '../projects/project-image-upload.config';

const ALLOWED_EXT = new Set(['.jpg', '.jpeg', '.png', '.gif', '.webp']);

export const TECHNOLOGY_IMAGES_DIR = join(process.cwd(), 'uploads', 'technologies');

function safeImageExt(originalname: string): string {
  const raw = extname(originalname).toLowerCase();
  return ALLOWED_EXT.has(raw) ? raw : '.jpg';
}

export const technologyImagesMulterOptions = {
  storage: diskStorage({
    destination: TECHNOLOGY_IMAGES_DIR,
    filename: (_req, file, cb) => {
      cb(null, `${randomUUID()}${safeImageExt(file.originalname)}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req: Request, file: Express.Multer.File, cb: FileFilterCallback) => {
    cb(null, isAllowedImageMime(file.mimetype));
  },
};
