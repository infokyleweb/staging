import type { Express } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import path from "path";
import { storage } from "./storage";
import { 
  searchFiltersSchema, 
  insertOfficerSchema, 
  insertCaseSchema, 
  insertCommentSchema 
} from "@shared/schema";

const upload = multer({ 
  dest: 'uploads/',
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'));
    }
  }
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Get officers with optional filters
  app.get("/api/officers", async (req, res) => {
    try {
      const filters = searchFiltersSchema.parse(req.query);
      const officers = await storage.getOfficers(filters);
      
      // Get stats for each officer
      const officersWithStats = await Promise.all(
        officers.map(async (officer) => {
          const stats = await storage.getOfficerStats(officer.id);
          return {
            ...officer,
            ...stats
          };
        })
      );

      res.json(officersWithStats);
    } catch (error) {
      res.status(400).json({ message: "Invalid search parameters" });
    }
  });

  // Get specific officer with details
  app.get("/api/officers/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const officer = await storage.getOfficer(id);
      
      if (!officer) {
        return res.status(404).json({ message: "Officer not found" });
      }

      const cases = await storage.getCasesByOfficerId(id);
      const comments = await storage.getCommentsByOfficerId(id);
      const stats = await storage.getOfficerStats(id);

      res.json({
        ...officer,
        cases,
        comments,
        ...stats
      });
    } catch (error) {
      res.status(400).json({ message: "Invalid officer ID" });
    }
  });

  // Create new officer
  app.post("/api/officers", async (req, res) => {
    try {
      const officerData = insertOfficerSchema.parse(req.body);
      
      // Check if matricule already exists
      const existing = await storage.getOfficerByMatricule(officerData.matricule);
      if (existing) {
        return res.status(409).json({ message: "Officer with this matricule already exists" });
      }

      const officer = await storage.createOfficer(officerData);
      res.status(201).json(officer);
    } catch (error) {
      res.status(400).json({ message: "Invalid officer data" });
    }
  });

  // Create new case
  app.post("/api/cases", upload.single('document'), async (req, res) => {
    try {
      const caseData = insertCaseSchema.parse({
        ...req.body,
        officerId: parseInt(req.body.officerId),
        date: new Date(req.body.date)
      });

      const caseRecord = await storage.createCase(caseData);

      // Handle document upload if present
      if (req.file) {
        await storage.createDocument({
          caseId: caseRecord.id,
          filename: req.file.filename,
          originalName: req.file.originalname,
          mimeType: req.file.mimetype,
          size: req.file.size
        });
      }

      res.status(201).json(caseRecord);
    } catch (error) {
      res.status(400).json({ message: "Invalid case data" });
    }
  });

  // Create new comment
  app.post("/api/comments", async (req, res) => {
    try {
      const commentData = insertCommentSchema.parse({
        ...req.body,
        officerId: parseInt(req.body.officerId),
        caseId: req.body.caseId ? parseInt(req.body.caseId) : null
      });

      const comment = await storage.createComment(commentData);
      res.status(201).json(comment);
    } catch (error) {
      res.status(400).json({ message: "Invalid comment data" });
    }
  });

  // Get document by ID
  app.get("/api/documents/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const document = await storage.getDocument(id);
      
      if (!document) {
        return res.status(404).json({ message: "Document not found" });
      }

      const filePath = path.join('uploads', document.filename);
      res.setHeader('Content-Type', document.mimeType);
      res.setHeader('Content-Disposition', `inline; filename="${document.originalName}"`);
      res.sendFile(path.resolve(filePath));
    } catch (error) {
      res.status(400).json({ message: "Invalid document ID" });
    }
  });

  // Get case documents
  app.get("/api/cases/:id/documents", async (req, res) => {
    try {
      const caseId = parseInt(req.params.id);
      const documents = await storage.getDocumentsByCaseId(caseId);
      res.json(documents);
    } catch (error) {
      res.status(400).json({ message: "Invalid case ID" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
