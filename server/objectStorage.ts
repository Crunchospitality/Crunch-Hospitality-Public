import { Storage, File } from "@google-cloud/storage";
import { randomUUID } from "crypto";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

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

  async generatePdfFromSections(sections: { title: string; body: string }[], reportTitle: string): Promise<Buffer> {
    console.log(`📄 [PDF-LIB] Generating PDF with ${sections.length} sections...`);
    
    const pdfDoc = await PDFDocument.create();
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    
    const margin = 50;
    const fontSizeTitle = 18;
    const fontSizeSectionTitle = 14;
    const fontSizeBody = 10;
    const lineHeight = fontSizeBody + 4;
    const pageWidth = 612; // Letter size
    const pageHeight = 792;
    const textWidth = pageWidth - margin * 2;
    
    // Helper to wrap text
    const wrapText = (text: string, maxWidth: number, fontSize: number): string[] => {
      if (!text) return [];
      const words = text.split(/\s+/);
      const lines: string[] = [];
      let currentLine = '';
      
      for (const word of words) {
        const testLine = currentLine ? `${currentLine} ${word}` : word;
        const width = font.widthOfTextAtSize(testLine, fontSize);
        if (width > maxWidth && currentLine) {
          lines.push(currentLine);
          currentLine = word;
        } else {
          currentLine = testLine;
        }
      }
      if (currentLine) lines.push(currentLine);
      return lines;
    };
    
    // Title page
    let page = pdfDoc.addPage([pageWidth, pageHeight]);
    let y = pageHeight - margin;
    
    // Report title
    page.drawText(reportTitle, {
      x: margin,
      y: y - fontSizeTitle,
      size: fontSizeTitle,
      font: boldFont,
      color: rgb(0.12, 0.16, 0.25),
    });
    y -= fontSizeTitle + 30;
    
    // Date
    const dateStr = new Date().toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
    page.drawText(`Generated: ${dateStr}`, {
      x: margin,
      y,
      size: 10,
      font,
      color: rgb(0.4, 0.4, 0.4),
    });
    y -= 40;
    
    // Each section
    for (const section of sections) {
      if (!section.body || section.body.trim().length === 0) continue;
      
      // Check if we need a new page for section title
      if (y < margin + 100) {
        page = pdfDoc.addPage([pageWidth, pageHeight]);
        y = pageHeight - margin;
      }
      
      // Section title
      page.drawText(section.title.toUpperCase(), {
        x: margin,
        y,
        size: fontSizeSectionTitle,
        font: boldFont,
        color: rgb(0.12, 0.16, 0.25),
      });
      y -= fontSizeSectionTitle + 15;
      
      // Section body - wrap and paginate
      const lines = wrapText(section.body, textWidth, fontSizeBody);
      
      for (const line of lines) {
        if (y < margin + lineHeight) {
          page = pdfDoc.addPage([pageWidth, pageHeight]);
          y = pageHeight - margin;
        }
        
        page.drawText(line, {
          x: margin,
          y,
          size: fontSizeBody,
          font,
          color: rgb(0.2, 0.2, 0.2),
        });
        y -= lineHeight;
      }
      
      y -= 20; // Space between sections
    }
    
    const pdfBytes = await pdfDoc.save();
    console.log(`✅ [PDF-LIB] PDF generated (${pdfBytes.length} bytes)`);
    
    return Buffer.from(pdfBytes);
  }

  async uploadReportAsPdf(
    htmlContent: string,
    filename: string
  ): Promise<{ publicUrl: string; objectPath: string }> {
    console.log(`📄 [PDF] uploadReportAsPdf called - converting to sections-based PDF...`);
    
    // Extract text content from HTML for pdf-lib (simple extraction)
    const textContent = htmlContent
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
      .replace(/<[^>]+>/g, '\n')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
    
    // Create a simple single-section PDF from the extracted text
    const sections = [{ title: 'BARSCAN Report', body: textContent }];
    const pdfBuffer = await this.generatePdfFromSections(sections, 'Premeeting Report');
    
    return this.uploadPdfBuffer(pdfBuffer, filename);
  }

  async uploadCombinedReportPdf(
    reportContent: string,
    accountName: string,
    filename: string
  ): Promise<{ publicUrl: string; objectPath: string }> {
    console.log(`📄 [PDF-LIB] Generating combined report PDF for ${accountName}...`);
    
    // Parse the report content into sections
    const sections: { title: string; body: string }[] = [];
    const sectionMatches = reportContent.split(/===\s*([^=]+)\s*===/);
    
    for (let i = 1; i < sectionMatches.length; i += 2) {
      const title = sectionMatches[i]?.trim() || 'Section';
      const body = sectionMatches[i + 1]?.trim() || '';
      if (body) {
        sections.push({ title, body });
      }
    }
    
    // If no sections found, use the whole content
    if (sections.length === 0 && reportContent) {
      sections.push({ title: 'Report', body: reportContent });
    }
    
    const pdfBuffer = await this.generatePdfFromSections(sections, `BARSCAN Report: ${accountName}`);
    return this.uploadPdfBuffer(pdfBuffer, filename);
  }

  async uploadPdfBuffer(
    pdfBuffer: Buffer,
    filename: string
  ): Promise<{ publicUrl: string; objectPath: string }> {
    const objectId = `${Date.now()}-${randomUUID()}`;
    const sanitizedFilename = filename.replace(/[^a-zA-Z0-9-_\.]/g, '_').replace(/\.html$/, '.pdf');
    const objectName = `.private/reports/${objectId}-${sanitizedFilename}`;

    const bucketName = getDefaultBucketName();
    const bucket = objectStorageClient.bucket(bucketName);
    const file = bucket.file(objectName);
    
    await file.save(pdfBuffer, {
      contentType: 'application/pdf',
      resumable: false,
    });
    console.log(`✅ [PDF] PDF uploaded to ${objectName} (${pdfBuffer.length} bytes)`);

    // Build the full public URL that Airtable can access
    const baseUrl = process.env.APP_URL || 
                   (process.env.REPLIT_DEV_DOMAIN ? `https://${process.env.REPLIT_DEV_DOMAIN}` : null);
    
    const relativePath = `/objects/${objectName}`;
    const publicUrl = baseUrl ? `${baseUrl}${relativePath}` : relativePath;
    
    console.log(`✅ [PDF] Public URL: ${publicUrl}`);

    return {
      publicUrl,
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
