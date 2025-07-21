import type { Express } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import path from "path";
import { storage } from "./storage";
import stagingRoutes from "./staging-routes";
import { db } from "./db";
import { 
  searchFiltersSchema, 
  insertOfficerSchema, 
  insertCaseSchema, 
  insertCommentSchema,
  registrationSchema,
  profileUpdateSchema,
  passwordChangeSchema,
  verificationActionSchema,
  lawyers,
  verificationRequests,
  cases,
  officers as officersTable,
  comments
} from "@shared/schema";
import { 
  requireVerified, 
  requireAdminAuth,
  hashPassword, 
  comparePassword, 
  generateToken, 
  verifyBarreauNumber,
  createAuthMiddleware,
  type AuthenticatedRequest 
} from "./auth";
import { eq } from "drizzle-orm";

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
  // Create auth middleware with storage
  const requireAuth = createAuthMiddleware(storage);
  // Authentication routes
  app.post("/api/auth/register", async (req, res) => {
    try {
      const userData = registrationSchema.parse(req.body);
      
      // Check if email already exists
      const [existingUser] = await db.select().from(lawyers).where(eq(lawyers.email, userData.email));
      if (existingUser) {
        return res.status(409).json({ message: "Cette adresse courriel est déjà utilisée" });
      }

      // Check if Barreau number already exists
      const [existingBarreau] = await db.select().from(lawyers).where(eq(lawyers.barreauNumber, userData.barreauNumber));
      if (existingBarreau) {
        return res.status(409).json({ message: "Ce numéro du Barreau est déjà enregistré" });
      }

      // Verify Barreau number
      const isValidLawyer = await verifyBarreauNumber(userData.barreauNumber, userData.firstName, userData.lastName);
      
      // Create user account
      const [newUser] = await db.insert(lawyers).values({
        ...userData,
        isVerified: isValidLawyer,
        isActive: isValidLawyer, // Auto-activate if verification passes
        verificationRequestedAt: new Date(),
        verifiedAt: isValidLawyer ? new Date() : null,
      }).returning();

      // Create verification request for manual review if needed
      if (!isValidLawyer) {
        await db.insert(verificationRequests).values({
          lawyerId: newUser.id,
          barreauNumber: userData.barreauNumber,
          firstName: userData.firstName,
          lastName: userData.lastName,
          email: userData.email,
          status: 'pending',
        });
      }

      res.status(201).json({
        message: isValidLawyer ? "Inscription réussie et compte activé" : "Inscription soumise pour vérification",
        status: isValidLawyer ? "active" : "pending_verification",
        requiresManualReview: !isValidLawyer
      });
    } catch (error) {
      console.error('Registration error:', error);
      res.status(400).json({ message: "Erreur lors de l'inscription" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = req.body;
      
      console.log(`[DEBUG] Login attempt for email: ${email}`);
      
      if (!email || !password) {
        return res.status(400).json({ message: "Email et mot de passe requis" });
      }

      // Check in database first
      const [user] = await db.select().from(lawyers).where(eq(lawyers.email, email));
      
      console.log(`[DEBUG] User found in database: ${!!user}`);
      if (user) {
        console.log(`[DEBUG] User details: ${user.firstName} ${user.lastName}, isActive: ${user.isActive}, hasPassword: ${!!user.password}`);
      }
      
      if (!user) {
        return res.status(401).json({ message: "Identifiants invalides" });
      }

      if (!user.password) {
        return res.status(401).json({ message: "Compte non configuré" });
      }
      
      const isValidPassword = await comparePassword(password, user.password);
      console.log(`[DEBUG] Password validation result: ${isValidPassword}`);
      
      if (!isValidPassword) {
        return res.status(401).json({ message: "Mot de passe incorrect" });
      }
      
      if (!user.isActive) {
        return res.status(403).json({ 
          message: "Compte non activé",
          status: user.isVerified === false ? 'pending_verification' : 'rejected'
        });
      }

      // Update last login
      await db.update(lawyers).set({ lastLoginAt: new Date() }).where(eq(lawyers.id, user.id));

      const token = generateToken({ id: user.id, email: user.email });
      
      res.cookie('auth_token', token, { 
        httpOnly: true, 
        secure: process.env.NODE_ENV === 'production',
        maxAge: 30 * 24 * 60 * 60 * 1000 // 30 days
      });

      res.json({
        message: "Connexion réussie",
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          barreauNumber: user.barreauNumber,
          isVerified: user.isVerified,
          isActive: user.isActive
        },
        token
      });
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ message: "Erreur de connexion" });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    res.clearCookie('auth_token', { path: '/' });
    res.json({ message: "Déconnexion réussie" });
  });

  app.get("/api/auth/me", requireAuth, async (req: AuthenticatedRequest, res) => {
    // Remove password field if it exists for security
    const { password, ...userWithoutPassword } = req.user! as any;
    res.json(userWithoutPassword);
  });

  app.patch("/api/auth/profile", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const userData = profileUpdateSchema.parse(req.body);
      const userId = req.user!.id;
      
      // Check if email is being changed and if it's already in use
      if (userData.email !== req.user!.email) {
        const [existingUser] = await db.select().from(lawyers).where(eq(lawyers.email, userData.email));
        if (existingUser && existingUser.id !== userId) {
          return res.status(409).json({ message: "Cette adresse courriel est déjà utilisée" });
        }
      }

      const [updatedUser] = await db.update(lawyers)
        .set({
          ...userData,
          updatedAt: new Date(),
        })
        .where(eq(lawyers.id, userId))
        .returning();

      res.json({
        message: "Profil mis à jour avec succès",
        user: {
          id: updatedUser.id,
          email: updatedUser.email,
          firstName: updatedUser.firstName,
          lastName: updatedUser.lastName,
          barreauNumber: updatedUser.barreauNumber,
          phone: updatedUser.phone,
          firmName: updatedUser.firmName,
          address: updatedUser.address,
          city: updatedUser.city,
          postalCode: updatedUser.postalCode,
          specializations: updatedUser.specializations,
          bio: updatedUser.bio,
          isVerified: updatedUser.isVerified,
          isActive: updatedUser.isActive
        }
      });
    } catch (error) {
      console.error('Profile update error:', error);
      res.status(400).json({ message: "Erreur lors de la mise à jour du profil" });
    }
  });

  app.patch("/api/auth/password", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const { currentPassword, newPassword } = passwordChangeSchema.parse(req.body);
      const userId = req.user!.id;

      // Get current user data
      const [user] = await db.select().from(lawyers).where(eq(lawyers.id, userId));
      if (!user) {
        return res.status(404).json({ message: "Utilisateur non trouvé" });
      }

      // Verify current password if user has one
      if (user.password) {
        const isCurrentPasswordValid = await comparePassword(currentPassword, user.password);
        if (!isCurrentPasswordValid) {
          return res.status(401).json({ message: "Mot de passe actuel incorrect" });
        }
      }
      
      // Hash the new password
      const hashedNewPassword = await hashPassword(newPassword);

      // Update the password
      await db.update(lawyers)
        .set({
          password: hashedNewPassword,
          updatedAt: new Date()
        })
        .where(eq(lawyers.id, userId));

      res.json({ message: "Mot de passe modifié avec succès" });
    } catch (error) {
      console.error('Password change error:', error);
      res.status(400).json({ message: "Erreur lors du changement de mot de passe" });
    }
  });

  // Admin routes for verification management  
  app.get("/api/admin/verification-requests", requireAuth, async (req: AuthenticatedRequest, res) => {
    // Check admin access
    if (req.user?.email !== "admin@agents.ca") {
      return res.status(403).json({ message: "Accès administrateur requis" });
    }
    try {
      const requests = await db.select().from(verificationRequests);
      
      res.json(requests.map(request => ({
        id: request.id,
        barreauNumber: request.barreauNumber,
        firstName: request.firstName,
        lastName: request.lastName,
        email: request.email,
        specialization: request.specialization,
        yearsOfExperience: request.yearsOfExperience,
        status: request.status,
        submittedAt: request.submittedAt?.toISOString(),
        reviewedAt: request.reviewedAt?.toISOString(),
        reviewedBy: request.reviewedBy,
        notes: request.notes
      })));
    } catch (error) {
      console.error('Admin verification requests error:', error);
      res.status(500).json({ message: "Erreur lors de la récupération des demandes: " + (error as Error).message });
    }
  });

  app.patch("/api/admin/verification-requests/:id", requireAuth, requireVerified, async (req, res) => {
    try {
      const { id } = req.params;
      const { status, reviewNotes } = req.body;
      
      // Use storage interface to handle the update
      const result = await storage.updateVerificationRequest(parseInt(id), { status, reviewNotes }, (req as AuthenticatedRequest).user?.id || 0);
      
      if (!result) {
        return res.status(404).json({ message: "Demande non trouvée" });
      }

      res.json({ message: "Demande mise à jour avec succès" });
    } catch (error) {
      console.error('Verification request update error:', error);
      res.status(500).json({ message: "Erreur lors de la mise à jour" });
    }
  });

  // Protected routes (require authentication)
  
  // Officers
  // Check for duplicate officers before creating
  app.post("/api/officers/check-duplicates", requireAuth, async (req, res) => {
    try {
      const { matricule, firstName, lastName } = req.body;
      
      // Check for exact matricule match
      const exactMatch = await storage.getOfficerByMatricule(matricule);
      
      if (exactMatch) {
        return res.json({
          exists: true,
          exactMatch: {
            id: exactMatch.id,
            name: `${exactMatch.firstName} ${exactMatch.lastName}`,
            matricule: exactMatch.matricule,
            department: exactMatch.department,
            division: exactMatch.division
          }
        });
      }

      // Check for similar officers (name-based)
      if (firstName && lastName) {
        const similarOfficers = await storage.findSimilarOfficers(firstName, lastName, matricule);
        
        if (similarOfficers.length > 0) {
          return res.json({
            exists: true,
            similarOfficers: similarOfficers.slice(0, 3).map(officer => ({
              id: officer.id,
              name: `${officer.firstName} ${officer.lastName}`,
              matricule: officer.matricule,
              department: officer.department,
              division: officer.division
            }))
          });
        }
      }

      res.json({ exists: false });
    } catch (error) {
      console.error("Error checking duplicates:", error);
      res.status(500).json({ message: "Erreur lors de la vérification des doublons" });
    }
  });

  app.get("/api/officers", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      // Use database directly instead of MemStorage
      const dbOfficers = await db.select().from(officersTable);
      
      // Attach stats to each officer from database
      const officersWithStats = await Promise.all(
        dbOfficers.map(async (officer) => {
          const casesCount = await db.select().from(cases).where(eq(cases.officerId, officer.id));
          const commentsCount = await db.select().from(comments).where(eq(comments.officerId, officer.id));
          
          return {
            ...officer,
            caseCount: casesCount.length,
            commentCount: commentsCount.length,
            totalCases: casesCount.length,
            totalComments: commentsCount.length
          };
        })
      );
      
      res.json(officersWithStats);
    } catch (error: any) {
      console.error("Error fetching officers:", error);
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/officers/:id", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "ID invalide" });
      }

      const officer = await storage.getOfficer(id);
      if (!officer) {
        return res.status(404).json({ message: "Agent non trouvé" });
      }

      // Get cases directly from database to ensure violations are included
      const dbCases = await db.select().from(cases).where(eq(cases.officerId, id));
      const comments = await storage.getCommentsByOfficerId(id);
      const stats = await storage.getOfficerStats(id);

      // Add document count to each case
      const casesWithDocCount = await Promise.all(
        dbCases.map(async (caseItem) => {
          const documents = await storage.getDocumentsByCaseId(caseItem.id);
          return {
            ...caseItem,
            documentCount: documents.length
          };
        })
      );

      console.log('Cases with document count for officer', id, ':', casesWithDocCount.map(c => ({ 
        id: c.id, 
        title: c.title, 
        violations: c.allegedViolations,
        assignedLawyer: c.assignedLawyer,
        lawFirm: c.lawyerFirm,
        verdict: c.verdict,
        documentCount: c.documentCount
      })));

      const officerDetails = {
        ...officer,
        cases: casesWithDocCount,
        comments,
        ...stats
      };

      res.json(officerDetails);
    } catch (error: any) {
      console.error("Error fetching officer:", error);
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/officers", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const result = insertOfficerSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({
          message: "Données invalides",
          errors: result.error.errors,
        });
      }

      // Check for exact matricule duplicate before creating
      const [existingOfficer] = await db.select().from(officersTable).where(eq(officersTable.matricule, result.data.matricule));
      if (existingOfficer) {
        return res.status(409).json({ 
          message: `Un agent avec le matricule "${result.data.matricule}" existe déjà.`,
          conflictType: "matricule_duplicate",
          existingOfficer: {
            id: existingOfficer.id,
            name: `${existingOfficer.firstName} ${existingOfficer.lastName}`,
            matricule: existingOfficer.matricule,
            department: existingOfficer.department
          }
        });
      }

      // Create officer directly in database
      const [newOfficer] = await db.insert(officersTable).values(result.data).returning();
      
      // Add audit log for officer creation
      await db.insert(comments).values({
        officerId: newOfficer.id,
        authorName: `${req.user!.firstName} ${req.user!.lastName}`,
        content: `Profil créé par ${req.user!.firstName} ${req.user!.lastName} (${req.user!.barreauNumber})`,
        severity: "info",
        caseId: null
      });
      
      res.status(201).json(newOfficer);
    } catch (error: any) {
      console.error("Error creating officer:", error);
      res.status(500).json({ message: error.message });
    }
  });

  app.patch("/api/officers/:id", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "ID invalide" });
      }

      console.log("Updating officer:", id, "with data:", req.body);

      const result = insertOfficerSchema.partial().safeParse(req.body);
      if (!result.success) {
        console.error("Validation errors:", result.error.errors);
        return res.status(400).json({
          message: "Données invalides",
          errors: result.error.errors,
        });
      }

      const officer = await storage.updateOfficer(id, result.data, req.user!);
      if (!officer) {
        return res.status(404).json({ message: "Agent non trouvé" });
      }

      console.log("Officer updated successfully:", officer);
      res.json(officer);
    } catch (error: any) {
      console.error("Error updating officer:", error);
      res.status(500).json({ message: error.message });
    }
  });

  app.delete("/api/admin/officers/:id", requireAdminAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "ID invalide" });
      }

      console.log("Admin deleting officer:", id, "by user:", req.user!.email);

      const officer = await storage.deleteOfficer(id, req.user!);
      if (!officer) {
        return res.status(404).json({ message: "Agent non trouvé" });
      }

      console.log("Officer deleted successfully:", officer.id);
      res.json({ message: "Agent supprimé avec succès", officer });
    } catch (error: any) {
      console.error("Error deleting officer:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Cases
  app.post("/api/officers/:id/cases", requireAuth, upload.array('documents', 10), async (req: AuthenticatedRequest, res) => {
    try {
      const officerId = parseInt(req.params.id);
      if (isNaN(officerId)) {
        return res.status(400).json({ message: "ID d'agent invalide" });
      }

      // Parse allegedViolations from JSON string if present
      let allegedViolations = [];
      if (req.body.allegedViolations) {
        try {
          allegedViolations = JSON.parse(req.body.allegedViolations);
        } catch (e) {
          allegedViolations = [];
        }
      }

      const result = insertCaseSchema.safeParse({
        ...req.body,
        officerId,
        allegedViolations
      });

      if (!result.success) {
        return res.status(400).json({
          message: "Données invalides",
          errors: result.error.errors,
        });
      }

      const newCase = await storage.createCase({
        ...result.data,
        assignedLawyer: result.data.assignedLawyer || null,
        lawyerFirm: result.data.lawyerFirm || null,
      });

      // Handle multiple document uploads if present
      if (req.files && Array.isArray(req.files)) {
        for (const file of req.files) {
          await storage.createDocument({
            caseId: newCase.id,
            filename: file.filename,
            originalName: file.originalname,
            mimeType: file.mimetype,
            size: file.size
          });
        }
      }
      
      // Add audit log for case creation
      await storage.createComment({
        officerId,
        authorName: `${req.user!.firstName} ${req.user!.lastName}`,
        content: `Dossier "${newCase.title}" créé par ${req.user!.firstName} ${req.user!.lastName} (${req.user!.barreauNumber})`,
        severity: "info",
        caseId: newCase.id
      });
      
      res.status(201).json(newCase);
    } catch (error: any) {
      console.error("Error creating case:", error);
      res.status(500).json({ message: error.message });
    }
  });

  app.patch("/api/cases/:id", requireAuth, upload.array('documents', 10), async (req: AuthenticatedRequest, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        console.error(`Invalid case ID: ${req.params.id}`);
        return res.status(400).json({ message: "ID de dossier invalide" });
      }

      const updateData = req.body;
      console.log('=== CASE UPDATE REQUEST ===');
      console.log('Case ID:', id);
      console.log('Update data received:', JSON.stringify(updateData, null, 2));
      console.log('User:', req.user);

      // Validate the case exists first
      const [existingCase] = await db.select().from(cases).where(eq(cases.id, id)).limit(1);
      if (!existingCase) {
        console.error(`Case not found with ID: ${id}`);
        return res.status(404).json({ message: "Dossier non trouvé" });
      }

      console.log('Existing case:', JSON.stringify(existingCase, null, 2));

      // Convert date to proper Date object
      let dateValue = updateData.date;
      if (typeof dateValue === 'string') {
        dateValue = new Date(dateValue);
      }

      // Parse allegedViolations if it's a JSON string
      let allegedViolations = [];
      if (updateData.allegedViolations) {
        if (typeof updateData.allegedViolations === 'string') {
          try {
            allegedViolations = JSON.parse(updateData.allegedViolations);
          } catch (e) {
            allegedViolations = [];
          }
        } else if (Array.isArray(updateData.allegedViolations)) {
          allegedViolations = updateData.allegedViolations;
        }
      }

      const updateFields = {
        title: updateData.title,
        caseNumber: updateData.caseNumber,
        court: updateData.court,
        date: dateValue,
        status: updateData.status,
        allegedViolations: allegedViolations,
        assignedLawyer: updateData.assignedLawyer || null,
        lawyerFirm: updateData.lawyerFirm || null,
        verdict: updateData.verdict || null,
        updatedAt: new Date(),
      };

      console.log('Update fields:', JSON.stringify(updateFields, null, 2));

      // Update directly in database
      const [updatedCase] = await db.update(cases)
        .set(updateFields)
        .where(eq(cases.id, id))
        .returning();

      if (!updatedCase) {
        console.error('Failed to update case - no rows returned');
        return res.status(404).json({ message: "Échec de la mise à jour du dossier" });
      }

      // Handle new document uploads
      if (req.files && Array.isArray(req.files)) {
        for (const file of req.files) {
          await storage.createDocument({
            caseId: id,
            filename: file.filename,
            originalName: file.originalname,
            mimeType: file.mimetype,
            size: file.size
          });
        }
      }

      // Handle document deletions
      if (req.body.documentsToDelete) {
        try {
          const documentsToDelete = JSON.parse(req.body.documentsToDelete);
          if (Array.isArray(documentsToDelete)) {
            for (const docId of documentsToDelete) {
              await storage.deleteDocument(docId);
            }
          }
        } catch (e) {
          console.error('Error parsing documentsToDelete:', e);
        }
      }

      console.log('Successfully updated case:', JSON.stringify(updatedCase, null, 2));
      res.json(updatedCase);
    } catch (error: any) {
      console.error("Error updating case:", error);
      console.error("Error stack:", error.stack);
      res.status(500).json({ message: `Erreur serveur: ${error.message}` });
    }
  });

  // Comments
  app.post("/api/officers/:id/comments", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const officerId = parseInt(req.params.id);
      if (isNaN(officerId)) {
        return res.status(400).json({ message: "ID d'agent invalide" });
      }

      const result = insertCommentSchema.safeParse({
        ...req.body,
        officerId,
        authorName: `${req.user!.firstName} ${req.user!.lastName}` // Override with authenticated user
      });

      if (!result.success) {
        return res.status(400).json({
          message: "Données invalides",
          errors: result.error.errors,
        });
      }

      const comment = await storage.createComment(result.data);
      res.status(201).json(comment);
    } catch (error: any) {
      console.error("Error creating comment:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Recent activities for dashboard
  app.get("/api/recent-activities", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 20;
      const activities = await storage.getRecentActivities(limit);
      res.json(activities);
    } catch (error: any) {
      console.error("Error fetching recent activities:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Statistics for dashboard page
  app.get("/api/statistics", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const lawyerId = req.user!.id;
      
      // Get followed officers for this lawyer
      const followedOfficers = await storage.getFollowedOfficers(lawyerId);
      
      // Get recent activities
      const recentActivities = await storage.getRecentActivities(20);
      
      // Build statistics response
      const statistics = {
        totalOfficers: 0,
        totalCases: 0,
        totalComments: 0,
        recentActivity: recentActivities.length,
        agentsToFollow: followedOfficers.map(follow => ({
          id: follow.id,
          officerId: follow.officerId,
          officerName: follow.officerName || `${follow.officer?.firstName} ${follow.officer?.lastName}`,
          department: follow.officer?.department || 'Non spécifié',
          notes: follow.notes,
          totalCases: follow.officer?.totalCases || 0,
          recentActivity: follow.createdAt ? `Ajouté ${new Date(follow.createdAt).toLocaleDateString('fr-CA')}` : 'Récemment'
        })),
        recentActivities: recentActivities.map(activity => ({
          id: activity.id,
          type: activity.type,
          title: activity.title,
          content: activity.content,
          authorName: activity.authorName,
          officerName: activity.officerName,
          officerId: activity.officerId,
          caseId: activity.caseId,
          date: activity.date,
          severity: activity.severity
        }))
      };
      
      res.json(statistics);
    } catch (error: any) {
      console.error("Error fetching statistics:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Get officers with optional filters
  app.get("/api/officers", requireAuth, async (req, res) => {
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



  // Create new officer
  app.post("/api/officers", requireAuth, requireVerified, async (req, res) => {
    try {
      const officerData = insertOfficerSchema.parse(req.body);
      
      // Check if matricule already exists
      const existing = await storage.getOfficerByMatricule(officerData.matricule);
      if (existing) {
        return res.status(409).json({ message: "Un policier avec ce matricule existe déjà" });
      }

      const officer = await storage.createOfficer(officerData);
      res.status(201).json(officer);
    } catch (error) {
      console.error('Officer creation error:', error);
      res.status(400).json({ message: "Données du policier invalides" });
    }
  });

  // Create new case
  app.post("/api/cases", requireAuth, requireVerified, upload.single('document'), async (req, res) => {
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

  // Update case
  app.patch("/api/cases/:id", requireAuth, requireVerified, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const caseData = insertCaseSchema.partial().parse({
        ...req.body,
        date: req.body.date ? new Date(req.body.date) : undefined
      });

      const updatedCase = await storage.updateCase(id, caseData);
      if (!updatedCase) {
        return res.status(404).json({ message: "Dossier non trouvé" });
      }

      res.json(updatedCase);
    } catch (error) {
      console.error('Case update error:', error);
      res.status(400).json({ message: "Données du dossier invalides" });
    }
  });

  // Create new comment
  app.post("/api/comments", requireAuth, requireVerified, async (req, res) => {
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

  // Get document by ID (metadata only)
  app.get("/api/documents/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const document = await storage.getDocument(id);
      
      if (!document) {
        return res.status(404).json({ message: "Document not found" });
      }

      res.json(document);
    } catch (error) {
      res.status(400).json({ message: "Invalid document ID" });
    }
  });

  // Download document file
  app.get("/api/documents/:id/download", async (req, res) => {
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
      console.error('Document download error:', error);
      res.status(400).json({ message: "Invalid document ID" });
    }
  });

  // Get case documents
  app.get("/api/cases/:id/documents", async (req, res) => {
    try {
      const caseId = parseInt(req.params.id);
      console.log(`Getting documents for case ${caseId}`);
      const documents = await storage.getDocumentsByCaseId(caseId);
      console.log(`Found ${documents.length} documents for case ${caseId}:`, documents);
      res.json(documents);
    } catch (error) {
      console.error('Error getting case documents:', error);
      res.status(400).json({ message: "Invalid case ID" });
    }
  });

  // Admin routes for lawyer verification
  app.get("/api/admin/verification-requests", requireAdminAuth, async (req: AuthenticatedRequest, res) => {
    try {
      console.log('Admin verification requests - User email:', req.user?.email);
      
      // Get verification requests with reviewer info
      const requests = await db.select().from(verificationRequests).orderBy(verificationRequests.submittedAt);
      
      console.log(`Found ${requests.length} verification requests in database`);
      res.json(requests);
    } catch (error: any) {
      console.error("Error fetching verification requests:", error);
      res.status(500).json({ message: error.message });
    }
  });

  app.patch("/api/admin/verification-requests/:id", requireAdminAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "ID invalide" });
      }

      const result = verificationActionSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({
          message: "Données invalides",
          errors: result.error.errors,
        });
      }

      const updatedRequest = await storage.updateVerificationRequest(
        id, 
        result.data, 
        req.user!.id
      );

      if (!updatedRequest) {
        return res.status(404).json({ message: "Demande non trouvée" });
      }

      res.json(updatedRequest);
    } catch (error: any) {
      console.error("Error updating verification request:", error);
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/admin/lawyers", requireAdminAuth, async (req: AuthenticatedRequest, res) => {
    try {
      console.log('Admin lawyers - User email:', req.user?.email);
      
      // Select only safe fields, NEVER include password
      const lawyersList = await db.select({
        id: lawyers.id,
        email: lawyers.email,
        firstName: lawyers.firstName,
        lastName: lawyers.lastName,
        barreauNumber: lawyers.barreauNumber,
        phone: lawyers.phone,
        firmName: lawyers.firmName,
        specializations: lawyers.specializations,
        isVerified: lawyers.isVerified,
        isActive: lawyers.isActive,
        createdAt: lawyers.createdAt,
        updatedAt: lawyers.updatedAt,
        lastLoginAt: lawyers.lastLoginAt,
        verifiedAt: lawyers.verifiedAt
      }).from(lawyers).orderBy(lawyers.createdAt);
      
      console.log(`Found ${lawyersList.length} lawyers in database`);
      res.json(lawyersList);
    } catch (error: any) {
      console.error("Error fetching lawyers:", error);
      res.status(500).json({ message: error.message });
    }
  });

  app.patch("/api/admin/lawyers/:id/status", requireAdminAuth, async (req: AuthenticatedRequest, res) => {
    try {
      console.log('Admin update lawyer status - User email:', req.user?.email);
      
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "ID invalide" });
      }

      const { isActive } = req.body;
      if (typeof isActive !== "boolean") {
        return res.status(400).json({ message: "Statut invalide" });
      }

      console.log(`Updating lawyer ${id} status to: ${isActive}`);

      // Direct database update
      const [updatedLawyer] = await db.update(lawyers)
        .set({ 
          isActive: isActive,
          updatedAt: new Date()
        })
        .where(eq(lawyers.id, id))
        .returning();

      if (!updatedLawyer) {
        return res.status(404).json({ message: "Avocat non trouvé" });
      }

      console.log('Lawyer status updated successfully:', updatedLawyer.id);
      res.json(updatedLawyer);
    } catch (error: any) {
      console.error("Error updating lawyer status:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Additional admin routes for comprehensive lawyer management
  app.patch("/api/admin/lawyers/:id", requireAdminAuth, async (req: AuthenticatedRequest, res) => {
    try {
      console.log('Admin update lawyer - User email:', req.user?.email);
      
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "ID invalide" });
      }

      const { firstName, lastName, email, phone, firmName, specializations, isVerified, isActive } = req.body;

      const updateData: any = {};
      if (firstName !== undefined) updateData.firstName = firstName;
      if (lastName !== undefined) updateData.lastName = lastName;
      if (email !== undefined) updateData.email = email;
      if (phone !== undefined) updateData.phone = phone;
      if (firmName !== undefined) updateData.firmName = firmName;
      if (specializations !== undefined) updateData.specializations = specializations;
      if (isVerified !== undefined) updateData.isVerified = isVerified;
      if (isActive !== undefined) updateData.isActive = isActive;
      
      updateData.updatedAt = new Date();

      const [updatedLawyer] = await db.update(lawyers)
        .set(updateData)
        .where(eq(lawyers.id, id))
        .returning();

      if (!updatedLawyer) {
        return res.status(404).json({ message: "Avocat non trouvé" });
      }

      console.log('Lawyer updated successfully:', updatedLawyer.id);
      
      // Remove password from response
      const { password, ...safeUpdatedLawyer } = updatedLawyer;
      res.json(safeUpdatedLawyer);
    } catch (error: any) {
      console.error("Error updating lawyer:", error);
      res.status(500).json({ message: error.message });
    }
  });

  app.delete("/api/admin/lawyers/:id", requireAdminAuth, async (req: AuthenticatedRequest, res) => {
    try {
      console.log('Admin delete lawyer - User email:', req.user?.email);
      
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "ID invalide" });
      }

      // First delete related verification requests
      await db.delete(verificationRequests).where(eq(verificationRequests.lawyerId, id));

      // Then delete the lawyer
      const [deletedLawyer] = await db.delete(lawyers).where(eq(lawyers.id, id)).returning();

      if (!deletedLawyer) {
        return res.status(404).json({ message: "Avocat non trouvé" });
      }

      console.log('Lawyer deleted successfully:', deletedLawyer.id);
      
      // Remove password from response
      const { password, ...safeDeletedLawyer } = deletedLawyer;
      res.json({ message: "Avocat supprimé avec succès", lawyer: safeDeletedLawyer });
    } catch (error: any) {
      console.error("Error deleting lawyer:", error);
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/admin/lawyers/:id/reset-password", requireAdminAuth, async (req: AuthenticatedRequest, res) => {
    try {
      console.log('Admin reset password - User email:', req.user?.email);
      
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "ID invalide" });
      }

      const { newPassword } = req.body;
      if (!newPassword || newPassword.length < 6) {
        return res.status(400).json({ message: "Mot de passe invalide (minimum 6 caractères)" });
      }

      const hashedPassword = await hashPassword(newPassword);

      // Update in database
      const [updatedLawyer] = await db.update(lawyers)
        .set({ 
          password: hashedPassword,
          updatedAt: new Date()
        })
        .where(eq(lawyers.id, id))
        .returning();

      if (!updatedLawyer) {
        return res.status(404).json({ message: "Avocat non trouvé" });
      }

      // Also update in MemStorage for consistency
      await storage.updateLawyerPassword(id, hashedPassword);

      console.log('Password reset successfully for lawyer:', updatedLawyer.id);
      res.json({ message: "Mot de passe réinitialisé avec succès" });
    } catch (error: any) {
      console.error("Error resetting password:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Follow/Unfollow officers
  app.post("/api/officers/:id/follow", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const officerId = parseInt(req.params.id);
      if (isNaN(officerId)) {
        return res.status(400).json({ message: "ID d'agent invalide" });
      }

      const { notes } = req.body;
      const lawyerId = req.user!.id;

      // Check if already following
      const followedOfficers = await storage.getFollowedOfficers(lawyerId);
      const alreadyFollowing = followedOfficers.some(f => f.officerId === officerId);
      
      if (alreadyFollowing) {
        return res.status(400).json({ message: "Agent déjà dans votre liste de suivi" });
      }

      const result = await storage.followOfficer(lawyerId, officerId, notes);
      res.status(201).json(result);
    } catch (error: any) {
      console.error("Error following officer:", error);
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/officers/unfollow", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const { officerId } = req.body;
      if (!officerId) {
        return res.status(400).json({ message: "ID d'agent requis" });
      }

      const lawyerId = req.user!.id;
      await storage.unfollowOfficer(lawyerId, officerId);
      res.status(200).json({ message: "Agent retiré de la liste de suivi" });
    } catch (error: any) {
      console.error("Error unfollowing officer:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Notifications API routes
  app.get("/api/notifications", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const unreadOnly = req.query.unreadOnly === 'true';
      const notifications = await storage.getNotifications(req.user!.id, unreadOnly);
      res.json(notifications);
    } catch (error: any) {
      console.error("Error fetching notifications:", error);
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/notifications/count", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const count = await storage.getUnreadNotificationCount(req.user!.id);
      res.json({ count });
    } catch (error: any) {
      console.error("Error fetching notification count:", error);
      res.status(500).json({ message: error.message });
    }
  });

  app.patch("/api/notifications/:id/read", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.markNotificationAsRead(id);
      res.json({ message: "Notification marquée comme lue" });
    } catch (error: any) {
      console.error("Error marking notification as read:", error);
      res.status(500).json({ message: error.message });
    }
  });

  app.patch("/api/notifications/read-all", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      await storage.markAllNotificationsAsRead(req.user!.id);
      res.json({ message: "Toutes les notifications marquées comme lues" });
    } catch (error: any) {
      console.error("Error marking all notifications as read:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Feedback routes
  app.post("/api/feedback/logout", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const { comment, category, rating } = req.body;
      if (!comment || comment.trim() === '') {
        return res.status(400).json({ message: "Commentaire requis" });
      }

      // Save logout feedback to database
      const logoutFeedback = {
        userId: req.user!.id,
        userEmail: req.user!.email,
        userName: `${req.user!.firstName} ${req.user!.lastName}`,
        comment: comment.trim(),
        category: category || 'general',
        rating: rating || null,
        type: 'logout',
        createdAt: new Date()
      };

      // For now, save to memory storage (in a real app, this would go to a database)
      await storage.saveLogoutFeedback(logoutFeedback);
      
      console.log(`[LOGOUT FEEDBACK] User: ${req.user!.email}, Category: ${category || 'general'}, Rating: ${rating || 'N/A'}, Comment: ${comment}`);
      
      res.json({ message: "Commentaire de déconnexion sauvegardé" });
    } catch (error: any) {
      console.error("Error saving logout feedback:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Admin route for password reset
  app.post("/api/admin/reset-password", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      // Check admin access
      if (req.user?.email !== "admin@agents.ca") {
        return res.status(403).json({ message: "Accès administrateur requis" });
      }

      const { userId, newPassword } = req.body;
      
      if (!userId || !newPassword) {
        return res.status(400).json({ message: "ID utilisateur et nouveau mot de passe requis" });
      }

      if (newPassword.length < 6) {
        return res.status(400).json({ message: "Le mot de passe doit contenir au moins 6 caractères" });
      }

      // Hash the new password
      const hashedPassword = await hashPassword(newPassword);

      // Update password in database
      const [updatedUser] = await db.update(lawyers)
        .set({ 
          password: hashedPassword,
          updatedAt: new Date()
        })
        .where(eq(lawyers.id, userId))
        .returning();

      if (!updatedUser) {
        return res.status(404).json({ message: "Utilisateur non trouvé" });
      }

      console.log(`[ADMIN] Password reset for user: ${updatedUser.email} by admin: ${req.user.email}`);
      res.json({ message: "Mot de passe réinitialisé avec succès" });
    } catch (error: any) {
      console.error("Error resetting password:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Admin route to get logout feedback
  app.get("/api/admin/logout-feedback", requireAdminAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const feedback = await storage.getLogoutFeedback();
      res.json(feedback);
    } catch (error: any) {
      console.error("Error getting logout feedback:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Admin route to delete logout feedback
  app.delete("/api/admin/logout-feedback/:id", requireAdminAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteLogoutFeedback(id);
      res.json({ message: "Commentaire supprimé avec succès" });
    } catch (error: any) {
      console.error("Error deleting logout feedback:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Add staging routes
  app.use(stagingRoutes);

  const httpServer = createServer(app);
  return httpServer;
}
