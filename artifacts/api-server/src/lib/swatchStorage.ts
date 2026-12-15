import { randomUUID } from "crypto";
import {
  ObjectStorageService,
  objectStorageClient,
} from "./objectStorage";

const objectStorageService = new ObjectStorageService();

function parseBucketAndObject(fullPath: string): {
  bucketName: string;
  objectName: string;
} {
  const normalized = fullPath.startsWith("/") ? fullPath : `/${fullPath}`;
  const parts = normalized.split("/");
  if (parts.length < 3) {
    throw new Error(`Invalid object storage path: ${fullPath}`);
  }
  return {
    bucketName: parts[1],
    objectName: parts.slice(2).join("/"),
  };
}

export async function saveSwatchImageBuffer(
  buffer: Buffer,
  contentType: string = "image/png",
): Promise<string> {
  const privateDir = objectStorageService.getPrivateObjectDir();
  const cleanDir = privateDir.endsWith("/") ? privateDir.slice(0, -1) : privateDir;
  const objectId = `swatches/${randomUUID()}.png`;
  const fullPath = `${cleanDir}/${objectId}`;
  const { bucketName, objectName } = parseBucketAndObject(fullPath);

  const bucket = objectStorageClient.bucket(bucketName);
  const file = bucket.file(objectName);
  await file.save(buffer, {
    contentType,
    resumable: false,
    metadata: {
      cacheControl: "public, max-age=31536000, immutable",
    },
  });

  return `/objects/${objectId}`;
}

export async function downloadSwatchImage(objectPath: string): Promise<Response> {
  const file = await objectStorageService.getObjectEntityFile(objectPath);
  return objectStorageService.downloadObject(file, 31536000);
}
