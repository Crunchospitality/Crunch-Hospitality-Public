import { Storage, File } from "@google-cloud/storage";
import { randomUUID } from "crypto";
import puppeteer from "puppeteer";

const REPLIT_SIDECAR_ENDPOINT = "http://127.0.0.1:1106";

function getDefaultBucketName(): string {
  const bucketId = process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID;
  if (!bucketId) {
    throw new Error(
      "DEFAULT_OBJECT_STORAGE_BUCKET_ID not set. Create a bucket in 'Object Storage' tool."
    );
  }
  return bucketId;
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
    const objectId = `${Date.now()}-${randomUUID()}`;
    const sanitizedFilename = filename.replace(/[^a-zA-Z0-9-_\.]/g, '_');
    const objectName = `.private/reports/${objectId}-${sanitizedFilename}`;

    const bucketName = getDefaultBucketName();
    const bucket = objectStorageClient.bucket(bucketName);
    const file = bucket.file(objectName);
    
    await file.save(content, {
      contentType,
      resumable: false,
    });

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
    const bucketName = getDefaultBucketName();
    const bucket = objectStorageClient.bucket(bucketName);
    const file = bucket.file(objectName);
    
    await file.save(content, {
      contentType,
      resumable: false,
    });
    
    return `/objects/${objectName}`;
  }

  async uploadBuffer(
    buffer: Buffer,
    objectPath: string,
    contentType: string
  ): Promise<string> {
    const objectName = `.private/${objectPath}`;
    const bucketName = getDefaultBucketName();
    const bucket = objectStorageClient.bucket(bucketName);
    const file = bucket.file(objectName);
    
    await file.save(buffer, {
      contentType,
      resumable: false,
    });
    
    return `/objects/${objectName}`;
  }

  async convertHtmlToPdf(htmlContent: string): Promise<Buffer> {
    let browser;
    try {
      console.log(`📄 [PDF] Launching Puppeteer browser...`);
      
      // Debug: Save HTML to temp file for inspection
      const fs = await import('fs');
      const debugHtmlPath = '/tmp/debug-report.html';
      fs.writeFileSync(debugHtmlPath, htmlContent);
      console.log(`📄 [PDF DEBUG] HTML saved to ${debugHtmlPath}`);
      
      // Find system Chromium path
      const chromiumPath = process.env.CHROMIUM_PATH || '/nix/store/zi4f80l169xlmivz8vja8wlphq74qqk0-chromium-125.0.6422.141/bin/chromium';
      console.log(`📄 [PDF] Using Chromium at: ${chromiumPath}`);
      
      browser = await puppeteer.launch({
        headless: true,
        executablePath: chromiumPath,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-gpu',
          '--disable-software-rasterizer',
        ],
        timeout: 60000,
      });
      console.log(`✅ [PDF] Browser launched successfully`);
      
      const page = await browser.newPage();
      
      // Set viewport for proper rendering
      await page.setViewport({ width: 1200, height: 1600 });
      
      console.log(`📄 [PDF] Setting page content (${htmlContent.length} chars)...`);
      
      await page.setContent(htmlContent, { 
        waitUntil: 'domcontentloaded',
        timeout: 30000,
      });
      
      // Wait for the report container to be rendered
      await page.waitForSelector('.report-container', { timeout: 5000 }).catch(() => {
        console.log(`⚠️ [PDF] No .report-container found, proceeding anyway`);
      });
      
      console.log(`✅ [PDF] Page content set`);
      
      // Debug: Take screenshot to see what's being rendered
      const screenshotPath = '/tmp/debug-report-screenshot.png';
      await page.screenshot({ path: screenshotPath, fullPage: true });
      console.log(`📄 [PDF DEBUG] Screenshot saved to ${screenshotPath}`);
      
      // Debug: Log page content to verify DOM
      const bodyContent = await page.evaluate(() => {
        const body = document.body;
        return {
          hasReportContainer: !!document.querySelector('.report-container'),
          hasHeader: !!document.querySelector('.report-header'),
          bodyTextLength: body?.textContent?.length || 0,
          firstH1: document.querySelector('h1')?.textContent || 'no h1',
          sectionCount: document.querySelectorAll('.section').length,
        };
      });
      console.log(`📄 [PDF DEBUG] Page content:`, JSON.stringify(bodyContent));
      
      const pdfBuffer = await page.pdf({
        format: 'Letter',
        printBackground: true,
        margin: { top: '0.5in', right: '0.5in', bottom: '0.5in', left: '0.5in' },
      });
      console.log(`✅ [PDF] PDF buffer generated (${pdfBuffer.length} bytes)`);
      
      return Buffer.from(pdfBuffer);
    } catch (error: any) {
      console.error(`❌ [PDF] Puppeteer error: ${error.message}`);
      console.error(`❌ [PDF] Stack trace:`, error.stack);
      throw new Error(`PDF generation failed: ${error.message}`);
    } finally {
      if (browser) {
        try {
          await browser.close();
          console.log(`✅ [PDF] Browser closed`);
        } catch (closeError: any) {
          console.error(`⚠️ [PDF] Error closing browser: ${closeError.message}`);
        }
      }
    }
  }

  async uploadReportAsPdf(
    htmlContent: string,
    filename: string
  ): Promise<{ publicUrl: string; objectPath: string }> {
    const objectId = `${Date.now()}-${randomUUID()}`;
    const sanitizedFilename = filename.replace(/[^a-zA-Z0-9-_\.]/g, '_').replace(/\.html$/, '.pdf');
    const objectName = `.private/reports/${objectId}-${sanitizedFilename}`;

    console.log(`📄 [PDF] Converting HTML to PDF for ${filename}...`);
    const pdfBuffer = await this.convertHtmlToPdf(htmlContent);
    console.log(`✅ [PDF] PDF generated (${pdfBuffer.length} bytes)`);

    const bucketName = getDefaultBucketName();
    const bucket = objectStorageClient.bucket(bucketName);
    const file = bucket.file(objectName);
    
    await file.save(pdfBuffer, {
      contentType: 'application/pdf',
      resumable: false,
    });
    console.log(`✅ [PDF] PDF uploaded to ${objectName}`);

    return {
      publicUrl: `/objects/${objectName}`,
      objectPath: objectName,
    };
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
    try {
      const bucketName = getDefaultBucketName();
      const bucket = objectStorageClient.bucket(bucketName);
      const file = bucket.file(objectPath);
      
      const [exists] = await file.exists();
      if (!exists) {
        return null;
      }
      
      const [content] = await file.download();
      return content;
    } catch (error) {
      console.error('Error downloading object:', error);
      return null;
    }
  }
}
