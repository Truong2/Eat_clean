import { Injectable } from "@nestjs/common";
import { S3Client, PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import * as crypto from "node:crypto";
import { Errors } from "../../common/errors";

const ALLOWED_MIME = (process.env.MEDIA_ALLOWED_MIME ?? "image/jpeg,image/png,image/webp").split(",");
const MAX_UPLOAD_BYTES = Number(process.env.MEDIA_MAX_UPLOAD_MB ?? 5) * 1024 * 1024;

@Injectable()
export class MediaService {
  private readonly s3 = new S3Client({
    endpoint: process.env.S3_ENDPOINT,
    region: process.env.S3_REGION ?? "auto",
    forcePathStyle: true,
    credentials: {
      accessKeyId: process.env.S3_ACCESS_KEY_ID!,
      secretAccessKey: process.env.S3_SECRET_ACCESS_KEY!,
    },
  });

  /** FR17/FR10 — validate mime/size (OPEN-04 default), lưu object storage, KHÔNG lưu binary trong DB */
  async uploadImage(
    file: Express.Multer.File,
    folder: "products" | "qr",
  ): Promise<{ objectKey: string; publicUrl: string }> {
    if (!file) throw Errors.mediaUploadFailed();
    if (!ALLOWED_MIME.includes(file.mimetype)) throw Errors.mediaUploadFailed();
    if (file.size > MAX_UPLOAD_BYTES) throw Errors.mediaUploadFailed();

    const objectKey = `${folder}/${crypto.randomUUID()}-${file.originalname}`;

    try {
      await this.s3.send(
        new PutObjectCommand({
          Bucket: process.env.S3_BUCKET,
          Key: objectKey,
          Body: file.buffer,
          ContentType: file.mimetype,
        }),
      );
    } catch {
      throw Errors.mediaUploadFailed();
    }

    return { objectKey, publicUrl: `${process.env.S3_PUBLIC_BASE_URL}/${objectKey}` };
  }

  async deleteImage(objectKey: string): Promise<void> {
    await this.s3.send(new DeleteObjectCommand({ Bucket: process.env.S3_BUCKET, Key: objectKey }));
  }
}
