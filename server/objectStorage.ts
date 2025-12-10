import { Storage, File } from "@google-cloud/storage";
import { randomUUID } from "crypto";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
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

  async generatePdfFromSections(sections: { title: string; body: string }[], reportTitle: string, accountName?: string): Promise<Buffer> {
    console.log(`📄 [PDF-LIB] Generating PDF with ${sections.length} sections...`);
    
    const pdfDoc = await PDFDocument.create();
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const italicFont = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);
    
    const margin = 50;
    const headerHeight = 40;
    const fontSizeTitle = 24;
    const fontSizeSubtitle = 14;
    const fontSizeSectionTitle = 12;
    const fontSizeBody = 10;
    const fontSizeBullet = 10;
    const lineHeight = fontSizeBody * 1.6; // 16px - proper 1.6x line height to prevent overlap
    const bulletLineHeight = fontSizeBullet * 1.5; // 15px for bullets
    const pageWidth = 612; // Letter size
    const pageHeight = 792;
    const textWidth = pageWidth - margin * 2;
    
    // Colors
    const primaryColor = rgb(0.13, 0.55, 0.47); // Teal/green brand color
    const darkText = rgb(0.15, 0.15, 0.15);
    const grayText = rgb(0.4, 0.4, 0.4);
    const lightGray = rgb(0.85, 0.85, 0.85);
    
    // Helper to wrap text
    const wrapText = (text: string, maxWidth: number, fontSize: number, useFont = font): string[] => {
      if (!text) return [];
      const words = text.split(/\s+/);
      const lines: string[] = [];
      let currentLine = '';
      
      for (const word of words) {
        const testLine = currentLine ? `${currentLine} ${word}` : word;
        const width = useFont.widthOfTextAtSize(testLine, fontSize);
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
    
    // Determine report type branding
    const isActionReport = reportTitle.toLowerCase().includes('action');
    const headerText = isActionReport ? 'ACTION REPORT' : 'BARSCAN PRE-MEETING REPORT';
    const headerColor = isActionReport ? rgb(0.06, 0.72, 0.51) : primaryColor; // Green for action reports
    
    // Helper to draw page header
    const drawPageHeader = (page: any, pageNum: number) => {
      // Header bar
      page.drawRectangle({
        x: 0,
        y: pageHeight - headerHeight,
        width: pageWidth,
        height: headerHeight,
        color: headerColor,
      });
      
      // Header text - use dynamic report title
      page.drawText(headerText, {
        x: margin,
        y: pageHeight - 26,
        size: 11,
        font: boldFont,
        color: rgb(1, 1, 1),
      });
      
      // Page number
      page.drawText(`Page ${pageNum}`, {
        x: pageWidth - margin - 40,
        y: pageHeight - 26,
        size: 9,
        font,
        color: rgb(1, 1, 1),
      });
    };
    
    // Helper to draw section divider
    const drawSectionDivider = (page: any, yPos: number) => {
      page.drawLine({
        start: { x: margin, y: yPos },
        end: { x: pageWidth - margin, y: yPos },
        thickness: 1,
        color: lightGray,
      });
    };
    
    let pageNum = 1;
    
    // Title page
    let page = pdfDoc.addPage([pageWidth, pageHeight]);
    
    // Title page header bar (larger) - use dynamic color
    page.drawRectangle({
      x: 0,
      y: pageHeight - 120,
      width: pageWidth,
      height: 120,
      color: headerColor,
    });
    
    // Main title - use dynamic report type
    const mainTitle = isActionReport ? 'ACTION' : 'BARSCAN';
    const subtitle = isActionReport ? 'POST-MEETING SUMMARY REPORT' : 'PRE-MEETING INTELLIGENCE REPORT';
    
    page.drawText(mainTitle, {
      x: margin,
      y: pageHeight - 55,
      size: 32,
      font: boldFont,
      color: rgb(1, 1, 1),
    });
    
    page.drawText(subtitle, {
      x: margin,
      y: pageHeight - 85,
      size: 14,
      font,
      color: rgb(0.9, 0.9, 0.9),
    });
    
    let y = pageHeight - 160;
    
    // Account name (if provided)
    if (accountName) {
      page.drawText(accountName, {
        x: margin,
        y,
        size: fontSizeTitle,
        font: boldFont,
        color: darkText,
      });
      y -= fontSizeTitle + 15;
    }
    
    // Date
    const dateStr = new Date().toLocaleDateString('en-US', { 
      weekday: 'long',
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
    page.drawText(dateStr, {
      x: margin,
      y,
      size: 11,
      font: italicFont,
      color: grayText,
    });
    y -= 50;
    
    // Divider line
    drawSectionDivider(page, y);
    y -= 30;
    
    // Each section
    for (const section of sections) {
      if (!section.body || section.body.trim().length === 0) continue;
      
      // Check if we need a new page for section title
      if (y < margin + 120) {
        pageNum++;
        page = pdfDoc.addPage([pageWidth, pageHeight]);
        drawPageHeader(page, pageNum);
        y = pageHeight - headerHeight - 30;
      }
      
      // Section title with accent bar
      page.drawRectangle({
        x: margin,
        y: y - 2,
        width: 4,
        height: fontSizeSectionTitle + 4,
        color: primaryColor,
      });
      
      page.drawText(section.title.toUpperCase(), {
        x: margin + 12,
        y,
        size: fontSizeSectionTitle,
        font: boldFont,
        color: darkText,
      });
      y -= fontSizeSectionTitle + 18;
      
      // Section body - handle bullet points and regular text
      const bodyLines = section.body.split('\n');
      
      for (const rawLine of bodyLines) {
        const line = rawLine.trim();
        if (!line) {
          y -= 8; // Empty line spacing
          continue;
        }
        
        // Check if we need a new page
        if (y < margin + lineHeight) {
          pageNum++;
          page = pdfDoc.addPage([pageWidth, pageHeight]);
          drawPageHeader(page, pageNum);
          y = pageHeight - headerHeight - 30;
        }
        
        // Handle bullet points
        if (line.startsWith('•') || line.startsWith('-') || line.startsWith('*')) {
          const bulletText = line.replace(/^[•\-\*]\s*/, '');
          const wrappedLines = wrapText(bulletText, textWidth - 20, fontSizeBullet);
          
          for (let i = 0; i < wrappedLines.length; i++) {
            if (y < margin + bulletLineHeight) {
              pageNum++;
              page = pdfDoc.addPage([pageWidth, pageHeight]);
              drawPageHeader(page, pageNum);
              y = pageHeight - headerHeight - 30;
            }
            
            if (i === 0) {
              // Draw bullet
              page.drawCircle({
                x: margin + 6,
                y: y + 3,
                size: 2,
                color: primaryColor,
              });
            }
            
            page.drawText(wrappedLines[i], {
              x: margin + 18,
              y,
              size: fontSizeBullet,
              font,
              color: darkText,
            });
            y -= bulletLineHeight;
          }
        } else if (line.includes(':') && line.indexOf(':') < 30) {
          // Handle label: value format
          const colonIndex = line.indexOf(':');
          const label = line.substring(0, colonIndex + 1);
          const value = line.substring(colonIndex + 1).trim();
          
          const labelWidth = boldFont.widthOfTextAtSize(label, fontSizeBody);
          const valueIndent = 15; // Consistent indent for continuation lines
          
          // Draw the label
          page.drawText(label, {
            x: margin,
            y,
            size: fontSizeBody,
            font: boldFont,
            color: darkText,
          });
          
          // Calculate how much space is left on the first line after the label
          const firstLineWidth = textWidth - labelWidth - 5;
          const continuationWidth = textWidth - valueIndent;
          
          // Wrap the value text - first line has less space, continuation lines get more
          const allValueWords = value.split(/\s+/);
          const valueLines: string[] = [];
          let currentLine = '';
          let isFirstLine = true;
          
          for (const word of allValueWords) {
            const testLine = currentLine ? `${currentLine} ${word}` : word;
            const maxWidth = isFirstLine ? firstLineWidth : continuationWidth;
            const width = font.widthOfTextAtSize(testLine, fontSizeBody);
            
            if (width > maxWidth && currentLine) {
              valueLines.push(currentLine);
              currentLine = word;
              isFirstLine = false;
            } else {
              currentLine = testLine;
            }
          }
          if (currentLine) valueLines.push(currentLine);
          
          for (let i = 0; i < valueLines.length; i++) {
            if (i > 0 && y < margin + lineHeight) {
              pageNum++;
              page = pdfDoc.addPage([pageWidth, pageHeight]);
              drawPageHeader(page, pageNum);
              y = pageHeight - headerHeight - 30;
            }
            
            page.drawText(valueLines[i], {
              x: i === 0 ? margin + labelWidth + 5 : margin + valueIndent,
              y: i === 0 ? y : y, // Same y, but we decrement AFTER drawing
              size: fontSizeBody,
              font,
              color: grayText,
            });
            y -= lineHeight;
          }
          
          // If no value was drawn, still decrement y for the label line
          if (valueLines.length === 0) {
            y -= lineHeight;
          }
        } else {
          // Regular text
          const wrappedLines = wrapText(line, textWidth, fontSizeBody);
          
          for (const wrappedLine of wrappedLines) {
            if (y < margin + lineHeight) {
              pageNum++;
              page = pdfDoc.addPage([pageWidth, pageHeight]);
              drawPageHeader(page, pageNum);
              y = pageHeight - headerHeight - 30;
            }
            
            page.drawText(wrappedLine, {
              x: margin,
              y,
              size: fontSizeBody,
              font,
              color: darkText,
            });
            y -= lineHeight;
          }
        }
      }
      
      y -= 25; // Space between sections
      
      // Draw section divider
      if (y > margin + 50) {
        drawSectionDivider(page, y + 10);
      }
    }
    
    // Footer on last page
    page.drawText('Generated by CRUNCH Hospitality', {
      x: margin,
      y: margin - 20,
      size: 8,
      font: italicFont,
      color: grayText,
    });
    
    const pdfBytes = await pdfDoc.save();
    console.log(`✅ [PDF-LIB] PDF generated (${pdfBytes.length} bytes, ${pageNum} pages)`);
    
    return Buffer.from(pdfBytes);
  }

  async generatePdfWithPuppeteer(htmlContent: string): Promise<Buffer> {
    console.log(`📄 [PUPPETEER] Generating styled PDF from HTML...`);
    
    let browser;
    try {
      // Use system-installed Chromium from Nix
      const { execSync } = require('child_process');
      let chromiumPath: string;
      try {
        chromiumPath = execSync('which chromium').toString().trim();
        console.log(`📄 [PUPPETEER] Using system Chromium at: ${chromiumPath}`);
      } catch {
        chromiumPath = '/nix/store/zi4f80l169xlmivz8vja8wlphq74qqk0-chromium-125.0.6422.141/bin/chromium';
        console.log(`📄 [PUPPETEER] Fallback to hardcoded Chromium path`);
      }
      
      browser = await puppeteer.launch({
        headless: true,
        executablePath: chromiumPath,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-gpu',
          '--disable-software-rasterizer'
        ]
      });
      
      const page = await browser.newPage();
      
      await page.setViewport({ width: 1200, height: 800 });
      
      await page.setContent(htmlContent, { 
        waitUntil: 'domcontentloaded',
        timeout: 30000
      });
      
      await page.emulateMediaType('screen');
      
      const pdfBuffer = await page.pdf({
        format: 'Letter',
        printBackground: true,
        preferCSSPageSize: false,
        displayHeaderFooter: true,
        headerTemplate: `
          <div style="width: 100%; font-size: 9px; color: #888; padding: 5px 30px; border-bottom: 1px solid #eee;">
            <span style="float: left;">BARSCAN PRE-MEETING REPORT</span>
            <span style="float: right;">Generated by CRUNCH Hospitality</span>
          </div>
        `,
        footerTemplate: `
          <div style="width: 100%; font-size: 9px; color: #888; padding: 5px 30px; text-align: center;">
            Page <span class="pageNumber"></span> of <span class="totalPages"></span>
          </div>
        `,
        margin: {
          top: '60px',
          right: '30px',
          bottom: '50px',
          left: '30px'
        }
      });
      
      console.log(`✅ [PUPPETEER] PDF generated (${pdfBuffer.length} bytes)`);
      return Buffer.from(pdfBuffer);
      
    } catch (error: any) {
      console.error(`❌ [PUPPETEER] PDF generation failed:`, error);
      throw error;
    } finally {
      if (browser) {
        await browser.close();
      }
    }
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
    
    // Pass account name to generate nicely formatted PDF with branding
    const pdfBuffer = await this.generatePdfFromSections(sections, `BARSCAN Report`, accountName);
    return this.uploadPdfBuffer(pdfBuffer, filename);
  }

  async uploadStyledHtmlReportPdf(
    htmlContent: string,
    accountName: string,
    filename: string
  ): Promise<{ publicUrl: string; objectPath: string }> {
    console.log(`📄 [PUPPETEER] Generating styled PDF from HTML for ${accountName}...`);
    
    try {
      const pdfBuffer = await this.generatePdfWithPuppeteer(htmlContent);
      return this.uploadPdfBuffer(pdfBuffer, filename);
    } catch (error: any) {
      console.error(`❌ [PUPPETEER] Failed, falling back to pdf-lib: ${error.message}`);
      // Fallback to pdf-lib text extraction
      const textContent = htmlContent
        .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
        .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
        .replace(/<[^>]+>/g, '\n')
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&#039;/g, "'")
        .replace(/&quot;/g, '"')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
      
      const sections = [{ title: 'BARSCAN Report', body: textContent }];
      const pdfBuffer = await this.generatePdfFromSections(sections, 'BARSCAN Report', accountName);
      return this.uploadPdfBuffer(pdfBuffer, filename);
    }
  }

  async uploadActionReportPdf(
    actionReport: any,
    accountName: string,
    filename: string
  ): Promise<{ publicUrl: string; objectPath: string }> {
    console.log(`📄 [PDF-LIB] Generating Action Report PDF for ${accountName}...`);
    
    // Build structured sections from the action report data
    const sections: { title: string; body: string }[] = [];
    
    // Meeting Score section
    if (actionReport.overallMeetingScore !== undefined) {
      sections.push({
        title: 'Meeting Score',
        body: `Score: ${actionReport.overallMeetingScore}/10\n\nThis meeting was rated ${actionReport.overallMeetingScore >= 7 ? 'successful' : actionReport.overallMeetingScore >= 5 ? 'neutral' : 'needs improvement'}.`
      });
    }
    
    // Meeting Summary
    if (actionReport.meetingSummary) {
      sections.push({
        title: 'Meeting Summary',
        body: actionReport.meetingSummary
      });
    }
    
    // Key Outcomes
    if (actionReport.keyOutcomes && actionReport.keyOutcomes.length > 0) {
      sections.push({
        title: 'Key Outcomes',
        body: actionReport.keyOutcomes.map((outcome: string, i: number) => `${i + 1}. ${outcome}`).join('\n')
      });
    }
    
    // Action Items
    if (actionReport.actionItems && actionReport.actionItems.length > 0) {
      const itemsText = actionReport.actionItems.map((item: any, i: number) => {
        let text = `${i + 1}. ${item.name || item.description}`;
        if (item.description && item.name) {
          text += `\n   ${item.description}`;
        }
        if (item.priority) {
          text += `\n   Priority: ${item.priority.toUpperCase()}`;
        }
        if (item.dueDate) {
          const dueDate = new Date(item.dueDate).toLocaleDateString();
          text += `\n   Due: ${dueDate}`;
        }
        return text;
      }).join('\n\n');
      
      sections.push({
        title: 'Action Items',
        body: itemsText
      });
    }
    
    // Compared to Plan
    const plan = actionReport.comparedToPlan || actionReport.comparedToplan;
    if (plan) {
      let planText = '';
      if (plan.productsPresented && plan.productsPresented.length > 0) {
        planText += `Products Presented:\n${plan.productsPresented.map((p: string) => `  - ${p}`).join('\n')}\n\n`;
      }
      if (plan.reactionSummary) {
        planText += `Buyer Reaction:\n${plan.reactionSummary}\n\n`;
      }
      if (plan.objectionsHandled && plan.objectionsHandled.length > 0) {
        planText += `Objections Handled:\n${plan.objectionsHandled.map((o: string) => `  - ${o}`).join('\n')}\n\n`;
      }
      if (plan.unexpectedOpportunities && plan.unexpectedOpportunities.length > 0) {
        planText += `Unexpected Opportunities:\n${plan.unexpectedOpportunities.map((o: string) => `  - ${o}`).join('\n')}`;
      }
      if (planText.trim()) {
        sections.push({
          title: 'Compared to Plan',
          body: planText.trim()
        });
      }
    }
    
    // Relationship Notes
    if (actionReport.relationshipNotes) {
      sections.push({
        title: 'Relationship Notes',
        body: actionReport.relationshipNotes
      });
    }
    
    // Next Meeting Focus
    if (actionReport.nextMeetingFocus && actionReport.nextMeetingFocus.length > 0) {
      sections.push({
        title: 'Next Meeting Focus',
        body: actionReport.nextMeetingFocus.map((focus: string, i: number) => `${i + 1}. ${focus}`).join('\n')
      });
    }
    
    // Follow-up date
    if (actionReport.followUpDate) {
      const followUpDate = new Date(actionReport.followUpDate).toLocaleDateString();
      sections.push({
        title: 'Follow-Up Date',
        body: `Next follow-up scheduled for: ${followUpDate}`
      });
    }
    
    // Generate the PDF with the Action Report branding
    const pdfBuffer = await this.generatePdfFromSections(sections, 'Action Report', accountName);
    return this.uploadPdfBuffer(pdfBuffer, filename);
  }

  async uploadPdfBuffer(
    pdfBuffer: Buffer,
    filename: string
  ): Promise<{ publicUrl: string; objectPath: string }> {
    const objectId = `${Date.now()}-${randomUUID()}`;
    const sanitizedFilename = filename.replace(/[^a-zA-Z0-9-_\.]/g, '_').replace(/\.html$/, '.pdf');
    
    // Store in public folder so files can be accessed without authentication
    // This allows Airtable to download the PDF even when Replit is asleep
    const objectName = `public/reports/${objectId}-${sanitizedFilename}`;

    const bucketName = getDefaultBucketName();
    const bucket = objectStorageClient.bucket(bucketName);
    const file = bucket.file(objectName);
    
    await file.save(pdfBuffer, {
      contentType: 'application/pdf',
      resumable: false,
    });
    console.log(`✅ [PDF] PDF uploaded to ${objectName} (${pdfBuffer.length} bytes)`);

    // Build the public URL
    // In production: Use REPLIT_DOMAINS (REPLIT_DEV_DOMAIN is NOT available in production)
    // In development: Use REPLIT_DEV_DOMAIN
    // APP_URL takes priority if explicitly set
    let baseUrl = process.env.APP_URL;
    
    if (!baseUrl) {
      // Check production domain first (REPLIT_DOMAINS is available in production)
      const replitDomains = process.env.REPLIT_DOMAINS;
      if (replitDomains) {
        // REPLIT_DOMAINS is comma-separated, take the first one
        const primaryDomain = replitDomains.split(',')[0].trim();
        if (primaryDomain) {
          baseUrl = `https://${primaryDomain}`;
        }
      }
    }
    
    if (!baseUrl && process.env.REPLIT_DEV_DOMAIN) {
      // Fallback to dev domain (only available in development)
      baseUrl = `https://${process.env.REPLIT_DEV_DOMAIN}`;
    }
    
    const relativePath = `/objects/${objectName}`;
    const publicUrl = baseUrl ? `${baseUrl}${relativePath}` : relativePath;
    
    console.log(`✅ [PDF] Base URL source: ${process.env.APP_URL ? 'APP_URL' : process.env.REPLIT_DOMAINS ? 'REPLIT_DOMAINS' : 'REPLIT_DEV_DOMAIN'}`);
    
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
