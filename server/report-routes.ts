import express, { Request, Response } from 'express';
import { generateReport, generateAllReports } from './report-generator';
import { storage } from './airtable-storage';
import { ReportType, ReportStatus } from '@shared/schema';
import type { ReportTypeValue } from '@shared/schema';

const router = express.Router();

router.get('/visit/:visitId', async (req: Request, res: Response) => {
  try {
    const { visitId } = req.params;
    const reports = await storage.getVisitReports(visitId);
    
    const reportSummary = [
      ReportType.OVERVIEW,
      ReportType.ANALYSIS,
      ReportType.TACTICS,
      ReportType.PREPARATION,
      ReportType.BRAND_SPOTLIGHT,
    ].map(type => {
      const report = reports.find(r => r.reportType === type);
      return {
        reportType: type,
        status: report?.status || ReportStatus.PENDING,
        generatedAt: report?.generatedAt || null,
        hasContent: !!report?.content,
      };
    });
    
    res.json({ visitId, reports: reportSummary });
  } catch (error: any) {
    console.error('Error getting visit reports:', error);
    res.status(500).json({ error: error.message });
  }
});

router.get('/visit/:visitId/:reportType', async (req: Request, res: Response) => {
  try {
    const { visitId, reportType } = req.params;
    
    const validTypes = Object.values(ReportType);
    if (!validTypes.includes(reportType as ReportTypeValue)) {
      return res.status(400).json({ error: `Invalid report type. Must be one of: ${validTypes.join(', ')}` });
    }
    
    const report = await storage.getVisitReport(visitId, reportType);
    
    if (!report) {
      return res.json({
        visitId,
        reportType,
        status: ReportStatus.PENDING,
        content: null,
      });
    }
    
    let parsedContent = null;
    if (report.content) {
      try {
        parsedContent = JSON.parse(report.content);
      } catch (e) {
        parsedContent = report.content;
      }
    }
    
    res.json({
      ...report,
      content: parsedContent,
    });
  } catch (error: any) {
    console.error('Error getting report:', error);
    res.status(500).json({ error: error.message });
  }
});

router.get('/:reportType/:reportId', async (req: Request, res: Response) => {
  try {
    const { reportType, reportId } = req.params;
    
    const validTypes = Object.values(ReportType);
    if (!validTypes.includes(reportType as ReportTypeValue)) {
      return res.status(400).json({ error: `Invalid report type. Must be one of: ${validTypes.join(', ')}` });
    }
    
    const report = await storage.getReportById(reportId);
    
    if (!report) {
      return res.status(404).json({ error: 'Report not found' });
    }
    
    if (report.reportType !== reportType) {
      return res.status(400).json({ error: `Report type mismatch. Expected ${reportType}, got ${report.reportType}` });
    }
    
    let parsedContent = null;
    if (report.content) {
      try {
        parsedContent = JSON.parse(report.content);
      } catch (e) {
        parsedContent = report.content;
      }
    }
    
    res.json({
      ...report,
      content: parsedContent,
    });
  } catch (error: any) {
    console.error('Error getting report by ID:', error);
    res.status(500).json({ error: error.message });
  }
});

router.post('/generate/:reportType', async (req: Request, res: Response) => {
  try {
    const { reportType } = req.params;
    const { visitId, accountId, companyId, userId } = req.body;
    
    if (!visitId || !accountId) {
      return res.status(400).json({ error: 'visitId and accountId are required' });
    }
    
    const validTypes = Object.values(ReportType);
    if (!validTypes.includes(reportType as ReportTypeValue)) {
      return res.status(400).json({ error: `Invalid report type. Must be one of: ${validTypes.join(', ')}` });
    }
    
    const report = await generateReport(
      visitId,
      accountId,
      reportType as ReportTypeValue,
      companyId,
      userId
    );
    
    let parsedContent = null;
    if (report.content) {
      try {
        parsedContent = JSON.parse(report.content);
      } catch (e) {
        parsedContent = report.content;
      }
    }
    
    res.json({
      ...report,
      content: parsedContent,
    });
  } catch (error: any) {
    console.error('Error generating report:', error);
    res.status(500).json({ error: error.message });
  }
});

router.post('/generate-all', async (req: Request, res: Response) => {
  try {
    const { visitId, accountId, companyId, userId } = req.body;
    
    if (!visitId || !accountId) {
      return res.status(400).json({ error: 'visitId and accountId are required' });
    }
    
    const reports = await generateAllReports(visitId, accountId, companyId, userId);
    
    const parsedReports = reports.map(report => {
      let parsedContent = null;
      if (report.content) {
        try {
          parsedContent = JSON.parse(report.content);
        } catch (e) {
          parsedContent = report.content;
        }
      }
      return {
        ...report,
        content: parsedContent,
      };
    });
    
    res.json({ visitId, reports: parsedReports });
  } catch (error: any) {
    console.error('Error generating all reports:', error);
    res.status(500).json({ error: error.message });
  }
});

router.get('/export/:visitId', async (req: Request, res: Response) => {
  try {
    const { visitId } = req.params;
    
    const visit = await storage.getVisit(visitId);
    if (!visit) {
      return res.status(404).json({ error: 'Visit not found' });
    }
    
    const account = await storage.getAccount(visit.accountId);
    const reports = await storage.getVisitReports(visitId);
    
    const exportData = {
      exportedAt: new Date().toISOString(),
      visit: {
        id: visit.id,
        accountName: visit.accountName,
        createdAt: visit.createdAt,
      },
      account: account ? {
        name: account.name,
        address: account.formattedAddress,
        phone: account.phone,
        website: account.website,
        type: account.type,
        googleRating: account.googleRating,
        googleReviewCount: account.googleReviewCount,
      } : null,
      reports: reports.map(report => {
        let parsedContent = null;
        if (report.content) {
          try {
            parsedContent = JSON.parse(report.content);
          } catch (e) {
            parsedContent = report.content;
          }
        }
        return {
          type: report.reportType,
          status: report.status,
          generatedAt: report.generatedAt,
          content: parsedContent,
        };
      }),
    };
    
    const jsonContent = JSON.stringify(exportData, null, 2);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${(visit.accountName || 'report').replace(/[^a-zA-Z0-9]/g, '_')}-barscan-export.json"`);
    res.setHeader('Content-Length', Buffer.byteLength(jsonContent));
    res.send(jsonContent);
  } catch (error: any) {
    console.error('Error exporting reports:', error);
    res.status(500).json({ error: error.message });
  }
});

router.get('/overview', async (req: Request, res: Response) => {
  try {
    const { visitId, accountId, companyId, userId } = req.query;
    
    if (!visitId || !accountId) {
      return res.status(400).json({ error: 'visitId and accountId query params are required' });
    }
    
    const report = await generateReport(
      visitId as string,
      accountId as string,
      ReportType.OVERVIEW,
      companyId as string,
      userId as string | undefined
    );
    
    let parsedContent = null;
    if (report.content) {
      try {
        parsedContent = JSON.parse(report.content);
      } catch (e) {
        parsedContent = report.content;
      }
    }
    
    res.json({
      ...report,
      content: parsedContent,
    });
  } catch (error: any) {
    console.error('Error generating overview report:', error);
    res.status(500).json({ error: error.message });
  }
});

router.get('/analysis', async (req: Request, res: Response) => {
  try {
    const { visitId, accountId, companyId, userId } = req.query;
    
    if (!visitId || !accountId) {
      return res.status(400).json({ error: 'visitId and accountId query params are required' });
    }
    
    const report = await generateReport(
      visitId as string,
      accountId as string,
      ReportType.ANALYSIS,
      companyId as string,
      userId as string | undefined
    );
    
    let parsedContent = null;
    if (report.content) {
      try {
        parsedContent = JSON.parse(report.content);
      } catch (e) {
        parsedContent = report.content;
      }
    }
    
    res.json({
      ...report,
      content: parsedContent,
    });
  } catch (error: any) {
    console.error('Error generating analysis report:', error);
    res.status(500).json({ error: error.message });
  }
});

router.get('/tactics', async (req: Request, res: Response) => {
  try {
    const { visitId, accountId, companyId, userId } = req.query;
    
    if (!visitId || !accountId) {
      return res.status(400).json({ error: 'visitId and accountId query params are required' });
    }
    
    const report = await generateReport(
      visitId as string,
      accountId as string,
      ReportType.TACTICS,
      companyId as string,
      userId as string | undefined
    );
    
    let parsedContent = null;
    if (report.content) {
      try {
        parsedContent = JSON.parse(report.content);
      } catch (e) {
        parsedContent = report.content;
      }
    }
    
    res.json({
      ...report,
      content: parsedContent,
    });
  } catch (error: any) {
    console.error('Error generating tactics report:', error);
    res.status(500).json({ error: error.message });
  }
});

router.get('/preparation', async (req: Request, res: Response) => {
  try {
    const { visitId, accountId, companyId, userId } = req.query;
    
    if (!visitId || !accountId) {
      return res.status(400).json({ error: 'visitId and accountId query params are required' });
    }
    
    const report = await generateReport(
      visitId as string,
      accountId as string,
      ReportType.PREPARATION,
      companyId as string,
      userId as string | undefined
    );
    
    let parsedContent = null;
    if (report.content) {
      try {
        parsedContent = JSON.parse(report.content);
      } catch (e) {
        parsedContent = report.content;
      }
    }
    
    res.json({
      ...report,
      content: parsedContent,
    });
  } catch (error: any) {
    console.error('Error generating preparation report:', error);
    res.status(500).json({ error: error.message });
  }
});

router.get('/brand-spotlight', async (req: Request, res: Response) => {
  try {
    const { visitId, accountId, companyId, userId } = req.query;
    
    if (!visitId || !accountId) {
      return res.status(400).json({ error: 'visitId and accountId query params are required' });
    }
    
    const report = await generateReport(
      visitId as string,
      accountId as string,
      ReportType.BRAND_SPOTLIGHT,
      companyId as string,
      userId as string | undefined
    );
    
    let parsedContent = null;
    if (report.content) {
      try {
        parsedContent = JSON.parse(report.content);
      } catch (e) {
        parsedContent = report.content;
      }
    }
    
    res.json({
      ...report,
      content: parsedContent,
    });
  } catch (error: any) {
    console.error('Error generating brand spotlight report:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
