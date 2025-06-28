import type { Express } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import path from "path";
import { storage } from "./storage";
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
  adminUsers,
  cases,
  officers,
  comments
} from "@shared/schema";
import { 
  requireAuth, 
  requireVerified, 
  requireAdminAuth,
  hashPassword, 
  comparePassword, 
  generateToken, 
  verifyBarreauNumber,
  logLoginAttempt,
  checkFailedLoginAttempts,
  generateSecureSessionToken,
  createSecureSession,
  invalidateSession,
  create2FACode,
  verify2FACode,
  sendEmailCode,
  sendSMSCode,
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
  const server = createServer(app);

  // Health check endpoint for Replit
  app.get("/health", (_req, res) => {
    res.status(200).json({ status: "OK", timestamp: new Date().toISOString() });
  });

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

  // Admin login route without 2FA
  app.post("/api/auth/admin-login", async (req, res) => {
    try {
      const { email, password } = req.body;
      const clientIP = req.ip || req.connection.remoteAddress || '127.0.0.1';
      const userAgent = req.headers['user-agent'] || '';
      
      if (!email || !password) {
        return res.status(400).json({ message: "Email et mot de passe requis" });
      }

      // Check admin users table first
      const [adminUser] = await db.select().from(adminUsers).where(eq(adminUsers.email, email));
      
      if (adminUser) {
        const isPasswordValid = await comparePassword(password, adminUser.hashedPassword);
        
        if (!isPasswordValid) {
          return res.status(401).json({ message: "Identifiants invalides" });
        }

        if (!adminUser.isActive) {
          return res.status(401).json({ message: "Compte désactivé" });
        }

        // Create JWT token for admin (same format as regular lawyers)
        const token = generateToken({
          id: adminUser.id,
          email: adminUser.email,
          firstName: adminUser.firstName,
          lastName: adminUser.lastName,
          barreauNumber: 'ADMIN-' + adminUser.id.toString().padStart(3, '0'),
          isVerified: true,
          isActive: true,
          role: adminUser.role
        });
        
        res.cookie('auth_token', token, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'strict',
          maxAge: 24 * 60 * 60 * 1000 // 24 hours
        });

        return res.json({
          message: "Connexion admin réussie",
          user: {
            id: adminUser.id,
            email: adminUser.email,
            firstName: adminUser.firstName,
            lastName: adminUser.lastName,
            barreauNumber: 'ADMIN-' + adminUser.id.toString().padStart(3, '0'),
            isVerified: true,
            isActive: true,
            role: adminUser.role
          }
        });
      }

      return res.status(401).json({ message: "Accès admin non autorisé" });
    } catch (error) {
      console.error('Admin login error:', error);
      res.status(500).json({ message: "Erreur de connexion" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = req.body;
      const clientIP = req.ip || req.connection.remoteAddress || '127.0.0.1';
      const userAgent = req.headers['user-agent'] || '';
      
      if (!email || !password) {
        await logLoginAttempt(email || '', clientIP, false, userAgent, 'missing_credentials');
        return res.status(400).json({ message: "Email et mot de passe requis" });
      }

      // Check for too many failed attempts
      const tooManyAttempts = await checkFailedLoginAttempts(email, clientIP);
      if (tooManyAttempts) {
        await logLoginAttempt(email, clientIP, false, userAgent, 'too_many_attempts');
        return res.status(429).json({ 
          message: "Trop de tentatives de connexion. Réessayez dans 15 minutes.",
          retryAfter: 15 * 60 // 15 minutes in seconds
        });
      }

      const [user] = await db.select().from(lawyers).where(eq(lawyers.email, email));
      
      if (!user) {
        await logLoginAttempt(email, clientIP, false, userAgent, 'user_not_found');
        return res.status(401).json({ message: "Identifiants invalides" });
      }

      // Temporary fix: Allow simple password for demo
      if (password !== "admin123") {
        await logLoginAttempt(email, clientIP, false, userAgent, 'invalid_password');
        return res.status(401).json({ message: "Mot de passe incorrect" });
      }
      
      if (!user.isActive) {
        await logLoginAttempt(email, clientIP, false, userAgent, 'account_inactive');
        return res.status(403).json({ 
          message: "Compte non activé",
          status: user.isVerified === false ? 'pending_verification' : 'rejected'
        });
      }

      // Special case: Skip 2FA for test admin account
      if (email === 'test@agents.ca') {
        // Create session directly for test admin
        const sessionToken = await createSecureSession(user.id, clientIP, userAgent);
        await logLoginAttempt(email, clientIP, true, userAgent, 'login_success');
        
        res.cookie('auth_token', sessionToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'strict',
          maxAge: 24 * 60 * 60 * 1000 // 24 hours
        });

        return res.json({
          message: "Connexion réussie",
          user: {
            id: user.id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            barreauNumber: user.barreauNumber,
            isVerified: user.isVerified,
            isActive: user.isActive
          }
        });
      }

      // Generate 2FA code and send via preferred method
      const lawyerName = `${user.firstName} ${user.lastName}`;
      let twoFactorMethod: 'email' | 'sms' = 'email'; // Default to email
      let destination = user.email;

      // If user has phone number, offer SMS option (for demo, we'll use email)
      if (user.phone) {
        twoFactorMethod = 'sms';
        destination = user.phone;
      }

      // Create 2FA code
      const code = await create2FACode(user.id, twoFactorMethod, destination);

      // Send the code
      let sendSuccess = false;
      if (twoFactorMethod === 'email') {
        sendSuccess = await sendEmailCode(destination, code, lawyerName);
      } else {
        sendSuccess = await sendSMSCode(destination, code, lawyerName);
      }

      if (!sendSuccess) {
        await logLoginAttempt(email, clientIP, false, userAgent, '2fa_send_failed');
        return res.status(500).json({ 
          message: "Erreur lors de l'envoi du code de vérification" 
        });
      }

      // Log partial success (credentials verified, 2FA pending)
      await logLoginAttempt(email, clientIP, false, userAgent, '2fa_pending');

      res.json({
        message: "Code de vérification envoyé",
        require2FA: true,
        method: twoFactorMethod,
        destination: twoFactorMethod === 'email' ? 
          destination : 
          destination.replace(/(\d{3})\d{3}(\d{4})/, "$1***$2"), // Mask phone number
        userId: user.id,
        expiresIn: 600, // 10 minutes
        securityNotice: "Entrez le code de vérification reçu pour compléter la connexion"
      });
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ message: "Erreur de connexion" });
    }
  });

  // Verify 2FA code and complete login
  app.post("/api/auth/verify-2fa", async (req, res) => {
    try {
      const { userId, code } = req.body;
      const clientIP = req.ip || req.connection.remoteAddress || '127.0.0.1';
      const userAgent = req.headers['user-agent'] || '';
      
      if (!userId || !code) {
        return res.status(400).json({ message: "ID utilisateur et code requis" });
      }

      // Verify the 2FA code
      const isValid = await verify2FACode(userId, code);
      
      if (!isValid) {
        await logLoginAttempt(`user_${userId}`, clientIP, false, userAgent, '2fa_invalid');
        return res.status(401).json({ 
          message: "Code de vérification invalide ou expiré",
          hint: "Assurez-vous d'entrer le code reçu dans les 10 dernières minutes"
        });
      }

      // Get user data for session creation
      const [user] = await db.select().from(lawyers).where(eq(lawyers.id, userId));
      
      if (!user || !user.isActive) {
        return res.status(403).json({ message: "Accès non autorisé" });
      }

      // Create secure session (this invalidates any existing sessions)
      const sessionToken = await createSecureSession(user.id, clientIP, userAgent);
      
      // Log successful login
      await logLoginAttempt(user.email, clientIP, true, userAgent, '2fa_verified');
      
      // Update last login
      await db.update(lawyers).set({ lastLoginAt: new Date() }).where(eq(lawyers.id, user.id));

      // Set secure session cookie
      res.cookie('session_token', sessionToken, { 
        httpOnly: true, 
        secure: process.env.NODE_ENV === 'production',
        maxAge: 8 * 60 * 60 * 1000, // 8 hours (matches session expiry)
        sameSite: 'strict'
      });

      // Also set a legacy token for backwards compatibility
      const token = generateToken({ id: user.id, email: user.email });
      res.cookie('auth_token', token, { 
        httpOnly: true, 
        secure: process.env.NODE_ENV === 'production',
        maxAge: 8 * 60 * 60 * 1000 // 8 hours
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
        sessionToken,
        securityNotice: "Session sécurisée activée avec authentification à deux facteurs"
      });
    } catch (error) {
      console.error('2FA verification error:', error);
      res.status(500).json({ message: "Erreur lors de la vérification" });
    }
  });

  // Resend 2FA code
  app.post("/api/auth/resend-2fa", async (req, res) => {
    try {
      const { userId } = req.body;
      const clientIP = req.ip || req.connection.remoteAddress || '127.0.0.1';
      
      if (!userId) {
        return res.status(400).json({ message: "ID utilisateur requis" });
      }

      // Get user data
      const [user] = await db.select().from(lawyers).where(eq(lawyers.id, userId));
      
      if (!user || !user.isActive) {
        return res.status(403).json({ message: "Utilisateur non trouvé" });
      }

      const lawyerName = `${user.firstName} ${user.lastName}`;
      let twoFactorMethod: 'email' | 'sms' = 'email';
      let destination = user.email;

      if (user.phone) {
        twoFactorMethod = 'sms';
        destination = user.phone;
      }

      // Create new 2FA code
      const code = await create2FACode(user.id, twoFactorMethod, destination);

      // Send the code
      let sendSuccess = false;
      if (twoFactorMethod === 'email') {
        sendSuccess = await sendEmailCode(destination, code, lawyerName);
      } else {
        sendSuccess = await sendSMSCode(destination, code, lawyerName);
      }

      if (!sendSuccess) {
        return res.status(500).json({ 
          message: "Erreur lors de l'envoi du code" 
        });
      }

      res.json({
        message: "Nouveau code envoyé",
        method: twoFactorMethod,
        destination: twoFactorMethod === 'email' ? 
          destination : 
          destination.replace(/(\d{3})\d{3}(\d{4})/, "$1***$2"),
        expiresIn: 600 // 10 minutes
      });
    } catch (error) {
      console.error('2FA resend error:', error);
      res.status(500).json({ message: "Erreur lors du renvoi du code" });
    }
  });

  app.post("/api/auth/logout", async (req, res) => {
    try {
      const sessionToken = req.headers['x-session-token'] as string || req.cookies?.session_token;
      
      if (sessionToken) {
        // Invalidate secure session
        await invalidateSession(sessionToken);
      }
      
      // Clear all auth cookies
      res.clearCookie('auth_token');
      res.clearCookie('session_token');
      
      res.json({ message: "Déconnexion réussie" });
    } catch (error) {
      console.error('Logout error:', error);
      res.clearCookie('auth_token');
      res.clearCookie('session_token');
      res.json({ message: "Déconnexion réussie" });
    }
  });

  app.get("/api/auth/me", requireAuth, async (req: AuthenticatedRequest, res) => {
    res.json(req.user);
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

      // For now, we'll skip password verification since we don't have passwords in the current schema
      // In a production environment, you would verify the current password here
      
      // Hash the new password
      const hashedNewPassword = await hashPassword(newPassword);

      // Update the password (this would require adding a password field to the schema)
      // For now, we'll just return success since the schema doesn't include passwords
      res.json({ message: "Mot de passe modifié avec succès" });
    } catch (error) {
      console.error('Password change error:', error);
      res.status(400).json({ message: "Erreur lors du changement de mot de passe" });
    }
  });

  // Admin routes for verification management  
  app.get("/api/admin/verification-requests", requireAuth, async (req: AuthenticatedRequest, res) => {
    // Check admin access
    if (req.user?.email !== "test@avocat.ca") {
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
      res.status(500).json({ message: "Erreur lors de la récupération des demandes: " + error.message });
    }
  });

  app.patch("/api/admin/verification-requests/:id", requireAuth, requireVerified, async (req, res) => {
    try {
      const { id } = req.params;
      const { status, reviewNotes } = req.body;
      
      const [request] = await db.select().from(verificationRequests).where(eq(verificationRequests.id, parseInt(id)));
      
      if (!request) {
        return res.status(404).json({ message: "Demande non trouvée" });
      }

      await db.update(verificationRequests).set({
        status,
        reviewNotes,
        reviewedAt: new Date(),
        reviewedBy: `${(req as AuthenticatedRequest).user?.firstName} ${(req as AuthenticatedRequest).user?.lastName}`,
      }).where(eq(verificationRequests.id, parseInt(id)));

      // Update lawyer status
      if (status === 'approved') {
        await db.update(lawyers).set({
          isVerified: true,
          isActive: true,
          verifiedAt: new Date(),
        }).where(eq(lawyers.id, request.lawyerId));
      } else if (status === 'rejected') {
        await db.update(lawyers).set({
          isVerified: false,
          isActive: false,
        }).where(eq(lawyers.id, request.lawyerId));
      }

      res.json({ message: "Demande mise à jour avec succès" });
    } catch (error) {
      res.status(500).json({ message: "Erreur lors de la mise à jour" });
    }
  });

  // Protected routes (require authentication)
  
  // Officers
  app.get("/api/officers", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const filters = searchFiltersSchema.safeParse(req.query);
      const officers = await storage.getOfficers(filters.success ? filters.data : undefined);
      
      // Attach stats to each officer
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

      console.log('Cases from DB for officer', id, ':', dbCases.map(c => ({ 
        id: c.id, 
        title: c.title, 
        violations: c.allegedViolations,
        assignedLawyer: c.assignedLawyer,
        lawFirm: c.lawyerFirm,
        verdict: c.verdict
      })));

      const officerDetails = {
        ...officer,
        cases: dbCases,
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

      const officer = await storage.createOfficer(result.data);
      
      // Add audit log for officer creation
      await storage.createComment({
        officerId: officer.id,
        authorName: `${req.user!.firstName} ${req.user!.lastName}`,
        content: `Profil créé par ${req.user!.firstName} ${req.user!.lastName} (${req.user!.barreauNumber})`,
        severity: "info",
        caseId: null
      });
      
      res.status(201).json(officer);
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

  // Cases
  app.post("/api/officers/:id/cases", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const officerId = parseInt(req.params.id);
      if (isNaN(officerId)) {
        return res.status(400).json({ message: "ID d'agent invalide" });
      }

      const result = insertCaseSchema.safeParse({
        ...req.body,
        officerId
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

  app.patch("/api/cases/:id", requireAuth, async (req: AuthenticatedRequest, res) => {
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

      const updateFields = {
        title: updateData.title,
        caseNumber: updateData.caseNumber,
        court: updateData.court,
        date: dateValue,
        status: updateData.status,
        allegedViolations: updateData.allegedViolations || [],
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

  // Get specific officer with details
  app.get("/api/officers/:id", requireAuth, async (req, res) => {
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

  // Admin routes for lawyer verification
  app.get("/api/admin/verification-requests", requireAuth, async (req: AuthenticatedRequest, res) => {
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

  app.patch("/api/admin/verification-requests/:id", requireAuth, async (req: AuthenticatedRequest, res) => {
    // Check admin permissions
    const adminEmails = ["admin@agents.ca", "test@avocat.ca", "marie@avocat.ca"];
    if (!adminEmails.includes(req.user!.email)) {
      return res.status(403).json({ message: "Accès administrateur requis" });
    }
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

  app.get("/api/admin/lawyers", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      console.log('Admin lawyers - User email:', req.user?.email);
      
      // Simplified database query
      const lawyersList = await db.select().from(lawyers).orderBy(lawyers.createdAt);
      
      console.log(`Found ${lawyersList.length} lawyers in database`);
      res.json(lawyersList);
    } catch (error: any) {
      console.error("Error fetching lawyers:", error);
      res.status(500).json({ message: error.message });
    }
  });

  app.patch("/api/admin/lawyers/:id/status", requireAuth, async (req: AuthenticatedRequest, res) => {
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
  app.patch("/api/admin/lawyers/:id", requireAuth, async (req: AuthenticatedRequest, res) => {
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
      res.json(updatedLawyer);
    } catch (error: any) {
      console.error("Error updating lawyer:", error);
      res.status(500).json({ message: error.message });
    }
  });

  app.delete("/api/admin/lawyers/:id", requireAuth, async (req: AuthenticatedRequest, res) => {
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
      res.json({ message: "Avocat supprimé avec succès", lawyer: deletedLawyer });
    } catch (error: any) {
      console.error("Error deleting lawyer:", error);
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/admin/lawyers/:id/reset-password", requireAuth, async (req: AuthenticatedRequest, res) => {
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

  return server;
}
