import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import multer from "multer";
import path from "path";
import fs from "fs";
import { analyzeMenusAndGeneratePitch, extractTextFromFile } from "./ai";
import {
  insertAccountSchema,
  insertCompanyDocumentSchema,
  insertVisitSchema,
} from "@shared/schema";

const uploadsDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const upload = multer({
  storage: multer.diskStorage({
    destination: uploadsDir,
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
      cb(null, file.fieldname + "-" + uniqueSuffix + path.extname(file.originalname));
    },
  }),
  limits: { fileSize: 50 * 1024 * 1024 },
});

export async function registerRoutes(app: Express): Promise<Server> {
  app.get("/api/accounts", async (req, res) => {
    try {
      const accounts = await storage.getAccounts();
      res.json(accounts);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch accounts" });
    }
  });

  app.post("/api/accounts", async (req, res) => {
    try {
      const validatedData = insertAccountSchema.parse(req.body);
      const account = await storage.createAccount(validatedData);
      res.json(account);
    } catch (error) {
      res.status(400).json({ error: "Invalid account data" });
    }
  });

  app.get("/api/company-documents", async (req, res) => {
    try {
      const { category } = req.query;
      const documents = category
        ? await storage.getCompanyDocumentsByCategory(category as string)
        : await storage.getCompanyDocuments();
      res.json(documents);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch documents" });
    }
  });

  app.post("/api/company-documents", (req, res, next) => {
    upload.single("file")(req, res, (err: any) => {
      if (err) {
        if (err.code === "LIMIT_FILE_SIZE") {
          return res.status(400).json({ 
            error: "File is too large. Maximum size is 50MB." 
          });
        }
        console.error("Multer error:", err);
        return res.status(400).json({ 
          error: err.message || "File upload failed" 
        });
      }
      next();
    });
  }, async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      const { title, category } = req.body;
      
      if (!title) {
        return res.status(400).json({ error: "Document title is required" });
      }
      
      if (!category) {
        return res.status(400).json({ error: "Document category is required" });
      }

      const document = await storage.createCompanyDocument({
        title,
        category,
        filename: req.file.filename,
      });

      res.json(document);
    } catch (error: any) {
      console.error("Document upload error:", error);
      res.status(500).json({ error: error.message || "Failed to upload document" });
    }
  });

  app.delete("/api/company-documents/:id", async (req, res) => {
    try {
      const document = await storage.getCompanyDocument(req.params.id);
      if (!document) {
        return res.status(404).json({ error: "Document not found" });
      }

      const filePath = path.join(uploadsDir, document.filename);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }

      await storage.deleteCompanyDocument(req.params.id);
      res.json({ success: true });
    } catch (error: any) {
      console.error("Document delete error:", error);
      res.status(500).json({ error: error.message || "Failed to delete document" });
    }
  });

  app.get("/api/visits", async (req, res) => {
    try {
      const { accountId } = req.query;
      const visits = accountId
        ? await storage.getVisitsByAccount(accountId as string)
        : await storage.getVisits();
      res.json(visits);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch visits" });
    }
  });

  app.get("/api/visits/:id", async (req, res) => {
    try {
      const visit = await storage.getVisit(req.params.id);
      if (!visit) {
        return res.status(404).json({ error: "Visit not found" });
      }

      const recommendations = await storage.getPitchRecommendationsByVisit(visit.id);
      const pourCostAnalysis = await storage.getPourCostAnalysisByVisit(visit.id);

      res.json({ visit, recommendations, pourCostAnalysis });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch visit details" });
    }
  });

  app.post(
    "/api/visits/analyze",
    upload.fields([
      { name: "foodMenu", maxCount: 1 },
      { name: "cocktailMenu", maxCount: 1 },
      { name: "additionalDocs", maxCount: 1 },
    ]),
    async (req, res) => {
      try {
        const { accountName, accountId } = req.body;
        const files = req.files as { [fieldname: string]: Express.Multer.File[] };

        const foodMenuFile = files?.foodMenu?.[0];
        const cocktailMenuFile = files?.cocktailMenu?.[0];
        const additionalDocsFile = files?.additionalDocs?.[0];

        let foodMenuText = null;
        let cocktailMenuText = null;

        try {
          if (foodMenuFile) {
            const buffer = fs.readFileSync(
              path.join(uploadsDir, foodMenuFile.filename)
            );
            foodMenuText = await extractTextFromFile(buffer, foodMenuFile.filename);
          }

          if (cocktailMenuFile) {
            const buffer = fs.readFileSync(
              path.join(uploadsDir, cocktailMenuFile.filename)
            );
            cocktailMenuText = await extractTextFromFile(buffer, cocktailMenuFile.filename);
          }
        } catch (fileError: any) {
          console.error("File extraction error:", fileError);
          return res.status(400).json({ 
            error: `Error processing menu files: ${fileError.message}` 
          });
        }

        if (!foodMenuText && !cocktailMenuText) {
          return res.status(400).json({ 
            error: "At least one menu (food or cocktail) is required for analysis" 
          });
        }

        const companyDocs = await storage.getCompanyDocuments();
        let companyDocsContext = "";
        
        for (const doc of companyDocs) {
          try {
            const docFilePath = path.join(uploadsDir, doc.filename);
            if (fs.existsSync(docFilePath)) {
              const docBuffer = fs.readFileSync(docFilePath);
              const docText = await extractTextFromFile(docBuffer, doc.filename);
              companyDocsContext += `\n\n[${doc.title} - ${doc.category}]\n${docText}`;
            }
          } catch (docError) {
            console.warn(`Failed to extract text from company document ${doc.filename}:`, docError);
            companyDocsContext += `\n\n[${doc.title} - ${doc.category}]\n(Document could not be processed)`;
          }
        }

        const fullContext = companyDocsContext || "No company documents provided. Use general spirit knowledge for recommendations.";

        try {
          const analysis = await analyzeMenusAndGeneratePitch(
            accountName,
            foodMenuText,
            cocktailMenuText,
            fullContext
          );

          const visit = await storage.createVisit({
            accountId: accountId || "",
            accountName,
            foodMenuFilename: foodMenuFile?.filename || null,
            cocktailMenuFilename: cocktailMenuFile?.filename || null,
            additionalDocsFilename: additionalDocsFile?.filename || null,
            pitchSummary: JSON.stringify(analysis.menuAnalysis),
          });

          for (const rec of analysis.pitchRecommendations) {
            await storage.createPitchRecommendation({
              visitId: visit.id,
              ...rec,
            });
          }

          for (const pourCost of analysis.pourCostAnalysis) {
            await storage.createPourCostAnalysis({
              visitId: visit.id,
              spiritName: pourCost.spiritName,
              wholesalePrice: pourCost.wholesalePrice.toString(),
              cocktailName: pourCost.cocktailName,
              cocktailPrice: pourCost.cocktailPrice.toString(),
              pourSize: pourCost.pourSize.toString(),
              pourCost: pourCost.pourCost.toString(),
              pourCostPercentage: pourCost.pourCostPercentage.toString(),
              status: pourCost.status,
            });
          }

          if (accountId) {
            await storage.updateAccountLastVisit(accountId);
          }

          const recommendations = await storage.getPitchRecommendationsByVisit(
            visit.id
          );
          const pourCostAnalysis = await storage.getPourCostAnalysisByVisit(visit.id);

          res.json({ visit, recommendations, pourCostAnalysis });
        } catch (analysisError: any) {
          console.error("AI analysis error:", analysisError);
          
          if (analysisError.message && analysisError.message.includes("OPENAI_API_KEY")) {
            return res.status(503).json({ 
              error: "AI analysis is not available. Please configure the OpenAI API key to enable menu analysis and pitch generation." 
            });
          }
          
          return res.status(500).json({ 
            error: `Analysis failed: ${analysisError.message || "Unknown error"}` 
          });
        }
      } catch (error: any) {
        console.error("Menu analysis endpoint error:", error);
        res.status(500).json({ error: error.message || "Failed to process menu analysis" });
      }
    }
  );

  const httpServer = createServer(app);

  return httpServer;
}
