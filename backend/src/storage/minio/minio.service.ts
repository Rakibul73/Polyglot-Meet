import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import * as Minio from 'minio';
import { AppConfig } from '../../config';

@Injectable()
export class MinioService implements OnModuleInit {
  private readonly client: Minio.Client;
  private readonly logger = new Logger(MinioService.name);
  private readonly defaultBucket = 'polyglot-meet';

  constructor(private readonly config: AppConfig) {
    this.client = new Minio.Client({
      endPoint: config.minioEndpoint,
      port: config.minioPort,
      accessKey: config.minioAccessKey,
      secretKey: config.minioSecretKey,
      useSSL: config.minioUseSsl,
    });
  }

  async onModuleInit(): Promise<void> {
    try {
      await this.ensureBucket(this.defaultBucket);
      this.logger.log(
        `MinIO connected to ${this.config.minioEndpoint}:${this.config.minioPort} (bucket: ${this.defaultBucket})`,
      );
    } catch (err: any) {
      // Log but do not throw — a missing MinIO should not crash the app
      this.logger.error(`MinIO connection failed: ${err.message}`);
    }
  }

  private async ensureBucket(bucket: string): Promise<void> {
    const exists = await this.client.bucketExists(bucket);
    if (!exists) {
      await this.client.makeBucket(bucket);
      this.logger.log(`Created bucket: ${bucket}`);
    }
  }

  async uploadFile(
    bucket: string,
    objectName: string,
    buffer: Buffer,
    contentType: string,
  ): Promise<string> {
    await this.ensureBucket(bucket);
    await this.client.putObject(bucket, objectName, buffer, buffer.length, {
      'Content-Type': contentType,
    });
    return objectName;
  }

  async getFileUrl(bucket: string, objectName: string): Promise<string> {
    if (this.config.minioUseSsl) {
      return this.client.presignedGetObject(bucket, objectName, 24 * 60 * 60);
    }
    return `${this.config.minioUseSsl ? 'https' : 'http'}://${this.config.minioEndpoint}:${this.config.minioPort}/${bucket}/${objectName}`;
  }

  async deleteFile(bucket: string, objectName: string): Promise<void> {
    await this.client.removeObject(bucket, objectName);
  }

  async listFiles(bucket: string, prefix?: string): Promise<Minio.BucketItem[]> {
    const objects: Minio.BucketItem[] = [];
    const stream = this.client.listObjects(bucket, prefix, true);
    for await (const obj of stream) {
      objects.push(obj);
    }
    return objects;
  }

  async uploadToDefaultBucket(
    objectName: string,
    buffer: Buffer,
    contentType: string,
  ): Promise<string> {
    return this.uploadFile(this.defaultBucket, objectName, buffer, contentType);
  }

  async getDefaultBucketUrl(objectName: string): Promise<string> {
    return this.getFileUrl(this.defaultBucket, objectName);
  }
}
