import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import * as crypto from 'crypto';
import * as fs from 'fs/promises';
import * as path from 'path';
import sharp from 'sharp';

const ALLOWED_MIME_TYPES: Record<string, string[]> = {
  'application/pdf': ['.pdf'],
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/webp': ['.webp'],
};

const ALLOWED_IMAGE_MIME_TYPES: Record<string, string[]> = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/webp': ['.webp'],
};

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export type ImageUploadPreset = 'PHOTO' | 'SIGNATURE';

const IMAGE_PRESETS: Record<
  ImageUploadPreset,
  { width: number; height: number; quality: number }
> = {
  // Standard 35mm x 45mm passport photo (~7:9) at 300 DPI
  PHOTO: { width: 413, height: 531, quality: 82 },
  // Standard horizontal signature (3:1)
  SIGNATURE: { width: 450, height: 150, quality: 82 },
};

export interface StoredFileResult {
  storageKey: string;
  sanitizedOriginalName: string;
  mimeType: string;
  fileExtension: string;
  fileSizeBytes: number;
  checksum: string;
}

@Injectable()
export class PrivateStorageService {
  private readonly baseDir = path.resolve(process.cwd(), 'uploads', 'private');

  async saveCompressedImage(
    buffer: Buffer,
    originalName: string,
    mimeType: string,
    preset: ImageUploadPreset,
  ): Promise<StoredFileResult> {
    if (!buffer || buffer.length === 0) {
      throw new BadRequestException('Uploaded image is empty.');
    }
    if (buffer.length > MAX_FILE_SIZE_BYTES) {
      throw new BadRequestException('Image exceeds maximum allowed size of 5 MB.');
    }

    const allowedExts = ALLOWED_IMAGE_MIME_TYPES[mimeType];
    if (!allowedExts) {
      throw new BadRequestException(
        'Only image files (JPG, JPEG, PNG, WEBP) are allowed for photo and signature uploads.',
      );
    }

    const rawExt = path.extname(originalName).toLowerCase();
    if (!allowedExts.includes(rawExt)) {
      throw new BadRequestException(
        `File extension '${rawExt}' does not match MIME type '${mimeType}'.`,
      );
    }

    if (!this.matchesMagicSignature(buffer, mimeType)) {
      throw new BadRequestException(
        'File content does not match the declared image format.',
      );
    }

    const spec = IMAGE_PRESETS[preset];
    let compressedBuffer: Buffer;
    try {
      compressedBuffer = await sharp(buffer)
        .rotate()
        .flatten({ background: { r: 255, g: 255, b: 255 } })
        .resize({
          width: spec.width,
          height: spec.height,
          fit: 'inside',
          withoutEnlargement: true,
        })
        .jpeg({ quality: spec.quality, mozjpeg: true })
        .toBuffer();
    } catch {
      throw new BadRequestException(
        'Unable to process uploaded image. Please upload a valid JPG, PNG, or WEBP image.',
      );
    }

    await fs.mkdir(this.baseDir, { recursive: true });

    const storageKey = `${crypto.randomUUID()}.jpg`;
    const targetPath = path.join(this.baseDir, storageKey);
    await fs.writeFile(targetPath, compressedBuffer);

    const checksum = crypto
      .createHash('sha256')
      .update(compressedBuffer)
      .digest('hex');
    const baseName = path.basename(originalName, rawExt);
    const sanitizedOriginalName = `${baseName
      .replace(/[^a-zA-Z0-9._-]/g, '_')
      .slice(0, 180)}.jpg`;

    return {
      storageKey,
      sanitizedOriginalName,
      mimeType: 'image/jpeg',
      fileExtension: 'jpg',
      fileSizeBytes: compressedBuffer.length,
      checksum,
    };
  }

  async savePrivateFile(
    buffer: Buffer,
    originalName: string,
    mimeType: string,
  ): Promise<StoredFileResult> {
    if (!buffer || buffer.length === 0) {
      throw new BadRequestException('Uploaded file is empty.');
    }
    if (buffer.length > MAX_FILE_SIZE_BYTES) {
      throw new BadRequestException('File exceeds maximum allowed size of 5 MB.');
    }

    const allowedExts = ALLOWED_MIME_TYPES[mimeType];
    if (!allowedExts) {
      throw new BadRequestException(
        'Unsupported file type. Allowed formats: PDF, JPG, PNG, WEBP.',
      );
    }

    const rawExt = path.extname(originalName).toLowerCase();
    if (!allowedExts.includes(rawExt)) {
      throw new BadRequestException(
        `File extension '${rawExt}' does not match MIME type '${mimeType}'.`,
      );
    }

    // Basic magic-byte check for PDF/JPEG/PNG/WEBP
    if (!this.matchesMagicSignature(buffer, mimeType)) {
      throw new BadRequestException(
        'File content does not match the declared file format.',
      );
    }

    await fs.mkdir(this.baseDir, { recursive: true });

    const storageKey = `${crypto.randomUUID()}${rawExt}`;
    const targetPath = path.join(this.baseDir, storageKey);
    await fs.writeFile(targetPath, buffer);

    const checksum = crypto.createHash('sha256').update(buffer).digest('hex');
    const sanitizedOriginalName = path
      .basename(originalName)
      .replace(/[^a-zA-Z0-9._-]/g, '_')
      .slice(0, 200);

    return {
      storageKey,
      sanitizedOriginalName,
      mimeType,
      fileExtension: rawExt.replace('.', ''),
      fileSizeBytes: buffer.length,
      checksum,
    };
  }

  async readPrivateFile(storageKey: string): Promise<Buffer> {
    const safeKey = path.basename(storageKey);
    const fullPath = path.join(this.baseDir, safeKey);
    if (!fullPath.startsWith(this.baseDir)) {
      throw new BadRequestException('Invalid storage key.');
    }
    try {
      return await fs.readFile(fullPath);
    } catch {
      throw new NotFoundException('Stored document file not found.');
    }
  }

  private matchesMagicSignature(buf: Buffer, mimeType: string): boolean {
    if (buf.length < 4) return false;
    if (mimeType === 'application/pdf') {
      return buf.subarray(0, 4).toString('ascii') === '%PDF';
    }
    if (mimeType === 'image/jpeg') {
      return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    }
    if (mimeType === 'image/png') {
      return (
        buf[0] === 0x89 &&
        buf[1] === 0x50 &&
        buf[2] === 0x4e &&
        buf[3] === 0x47
      );
    }
    if (mimeType === 'image/webp') {
      return (
        buf.length >= 12 &&
        buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buf.subarray(8, 12).toString('ascii') === 'WEBP'
      );
    }
    return false;
  }
}
