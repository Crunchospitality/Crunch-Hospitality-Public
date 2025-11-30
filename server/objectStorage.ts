import { Client } from "@replit/object-storage";
import { Storage, File } from "@google-cloud/storage";
import { randomUUID } from "crypto";

const REPLIT_SIDECAR_ENDPOINT = "http://127.0.0.1:1106";

let _replitStorageClient: Client | null = null;

function getReplitStorageClient(): Client {
  if (!_replitStorageClient) {
    _replitStorageClient = new Client();
  }
  return _replitStorageClient;
}

export const objectStorageClient = new Storage({
  credentials: {
    audience: "replit",
    subject_token_type: "access_token",
    token_url: `${REPLIT_SIDECAR_ENDPOINT}/token`,
    type: "external_account",
    credential_source: {
      url: `${REPLIT_SIDECAR_ENDPOINT}/credential`,
      format: {
        type: "json",
        subject_token_field_name: "access_token",
      },
    },
    universe_domain: "googleapis.com",
  },
  projectId: "",
});

export class ObjectNotFoundError extends Error {
  constructor() {
    super("Object not found");
    this.name = "ObjectNotFoundError";
    Object.setPrototypeOf(this, ObjectNotFoundError.prototype);
  }
}

function parseObjectPath(path: string): {
  bucketName: string;
  objectName: string;
} {
  if (!path.startsWith("/")) {
    path = `/${path}`;
  }
  const pathParts = path.split("/");
  if (pathParts.length < 3) {
    throw new Error("Invalid path: must contain at least a bucket name");
  }

  const bucketName = pathParts[1];
  const objectName = pathParts.slice(2).join("/");

  return {
    bucketName,
    objectName,
  };
}

function getObjectNameFromPrivateDir(fullPath: string): string {
  const privateDir = process.env.PRIVATE_OBJECT_DIR || "";
  if (fullPath.startsWith(privateDir)) {
    return fullPath.substring(privateDir.length).replace(/^\//, '');
  }
  const { objectName } = parseObjectPath(fullPath);
  return objectName;
}

export class ObjectStorageService {
  constructor() {}

  getPublicObjectSearchPaths(): Array<string> {
    const pathsStr = process.env.PUBLIC_OBJECT_SEARCH_PATHS || "";
    const paths = Array.from(
      new Set(
        pathsStr
          .split(",")
          .map((path) => path.trim())
          .filter((path) => path.length > 0)
      )
    );
    if (paths.length === 0) {
      throw new Error(
        "PUBLIC_OBJECT_SEARCH_PATHS not set. Create a bucket in 'Object Storage' " +
          "tool and set PUBLIC_OBJECT_SEARCH_PATHS env var (comma-separated paths)."
      );
    }
    return paths;
  }

  getPrivateObjectDir(): string {
    const dir = process.env.PRIVATE_OBJECT_DIR || "";
    if (!dir) {
      throw new Error(
        "PRIVATE_OBJECT_DIR not set. Create a bucket in 'Object Storage' " +
          "tool and set PRIVATE_OBJECT_DIR env var."
      );
    }
    return dir;
  }

  async uploadReportDocument(
    content: string,
    filename: string,
    contentType: string = "text/html"
  ): Promise<{ publicUrl: string; objectPath: string }> {
    const privateObjectDir = this.getPrivateObjectDir();
    if (!privateObjectDir) {
      throw new Error(
        "PRIVATE_OBJECT_DIR not set. Create a bucket in 'Object Storage' " +
          "tool and set PRIVATE_OBJECT_DIR env var."
      );
    }

    const objectId = `${Date.now()}-${randomUUID()}`;
    const sanitizedFilename = filename.replace(/[^a-zA-Z0-9-_\.]/g, '_');
    const objectName = `.private/reports/${objectId}-${sanitizedFilename}`;

    const result = await getReplitStorageClient().uploadFromText(objectName, content);
    
    if (!result.ok) {
      throw new Error(`Failed to upload report document: ${result.error}`);
    }

    return {
      publicUrl: `/objects/${objectName}`,
      objectPath: objectName,
    };
  }

  async uploadFile(
    localPath: string,
    objectPath: string,
    contentType: string
  ): Promise<string> {
    const fs = await import('fs');
    const content = fs.readFileSync(localPath);
    
    const objectName = `.private/${objectPath}`;
    
    const result = await getReplitStorageClient().uploadFromBytes(objectName, content);
    
    if (!result.ok) {
      throw new Error(`Failed to upload file: ${result.error}`);
    }
    
    return `/objects/${objectName}`;
  }

  async uploadBuffer(
    buffer: Buffer,
    objectPath: string,
    contentType: string
  ): Promise<string> {
    const objectName = `.private/${objectPath}`;
    
    const result = await getReplitStorageClient().uploadFromBytes(objectName, buffer);
    
    if (!result.ok) {
      throw new Error(`Failed to upload buffer: ${result.error}`);
    }
    
    return `/objects/${objectName}`;
  }

  async searchPublicObject(filePath: string): Promise<File | null> {
    for (const searchPath of this.getPublicObjectSearchPaths()) {
      const fullPath = `${searchPath}/${filePath}`;
      const { bucketName, objectName } = parseObjectPath(fullPath);
      const bucket = objectStorageClient.bucket(bucketName);
      const file = bucket.file(objectName);

      const [exists] = await file.exists();
      if (exists) {
        return file;
      }
    }
    return null;
  }

  async getObjectEntityFile(objectPath: string): Promise<File> {
    if (!objectPath.startsWith("/objects/")) {
      throw new ObjectNotFoundError();
    }

    const parts = objectPath.slice(1).split("/");
    if (parts.length < 2) {
      throw new ObjectNotFoundError();
    }

    const entityId = parts.slice(1).join("/");
    let entityDir = this.getPrivateObjectDir();
    if (!entityDir.endsWith("/")) {
      entityDir = `${entityDir}/`;
    }
    const objectEntityPath = `${entityDir}${entityId}`;
    const { bucketName, objectName } = parseObjectPath(objectEntityPath);
    const bucket = objectStorageClient.bucket(bucketName);
    const objectFile = bucket.file(objectName);
    const [exists] = await objectFile.exists();
    if (!exists) {
      throw new ObjectNotFoundError();
    }
    return objectFile;
  }

  async downloadAsBytes(objectPath: string): Promise<Buffer | null> {
    const result = await getReplitStorageClient().downloadAsBytes(objectPath);
    if (!result.ok) {
      return null;
    }
    return Buffer.from(result.value as ArrayBuffer);
  }
}
