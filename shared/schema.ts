import { pgTable, text, serial, integer, timestamp, jsonb, varchar, boolean, index, unique } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const officers = pgTable("officers", {
  id: serial("id").primaryKey(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  matricule: text("matricule").notNull().unique(),
  department: text("department").notNull(),
  division: text("division"),
  rank: text("rank"),
  tqeCertified: boolean("tqe_certified").default(false),
  tqeExpiryDate: timestamp("tqe_expiry_date"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const cases = pgTable("cases", {
  id: serial("id").primaryKey(),
  officerId: integer("officer_id").notNull(),
  title: text("title").notNull(),
  caseNumber: text("case_number").notNull(),
  court: text("court").notNull(),
  date: timestamp("date").notNull(),
  status: text("status").notNull(),
  verdict: text("verdict"),
  documentPath: text("document_path"),
  allegedViolations: text("alleged_violations").array().default([]),
  assignedLawyer: text("assigned_lawyer"),
  lawyerFirm: text("lawyer_firm"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const comments = pgTable("comments", {
  id: serial("id").primaryKey(),
  officerId: integer("officer_id").notNull(),
  caseId: integer("case_id"),
  authorName: text("author_name").notNull(),
  content: text("content").notNull(),
  severity: text("severity").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const documents = pgTable("documents", {
  id: serial("id").primaryKey(),
  caseId: integer("case_id").notNull(),
  filename: text("filename").notNull(),
  originalName: text("original_name").notNull(),
  mimeType: text("mime_type").notNull(),
  size: integer("size").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertOfficerSchema = createInsertSchema(officers).omit({
  id: true,
  createdAt: true,
}).extend({
  tqeExpiryDate: z.union([z.date(), z.string().transform((str) => new Date(str))]).optional().nullable(),
});

export const insertCaseSchema = createInsertSchema(cases).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  verdict: z.string().optional(),
});

export const editCaseSchema = insertCaseSchema.extend({
  allegedViolations: z.array(z.string()).optional(),
  verdict: z.string().optional(),
  lawyerFirm: z.string().optional(),
  assignedLawyer: z.string().optional(),
});

// Predefined violation types
export const VIOLATION_TYPES = [
  "Droit à l'avocat non respecté",
  "Droit au silence non respecté", 
  "Absence d'information sur les motifs de l'arrestation",
  "Fouille abusive ou illégale",
  "Détention arbitraire ou prolongée",
  "Usage excessif de la force",
  "Non-respect des droits de la Charte",
  "Procédure d'identification défaillante",
  "Violation du droit à l'interprète",
  "Non-respect des droits des mineurs",
  "Perquisition sans mandat valide",
  "Entrave au droit de communication",
  "Discrimination ou profilage",
  "Autres violations procédurales"
] as const;

// Suggested comments for lawyers
export const COMMENT_SUGGESTIONS = [
  "La juge ne croit pas l'agent de la paix",
  "L'agent se contredit sur plusieurs éléments",
  "Témoignage de l'agent peu crédible",
  "Contradictions dans le rapport d'arrestation",
  "L'agent n'a pas respecté les procédures standard",
  "Manque de formation évident de l'agent",
  "L'agent a agi de façon disproportionnée",
  "Preuve obtenue de façon illégale",
  "Délai déraisonnable entre l'arrestation et les accusations",
  "L'agent a outrepassé ses pouvoirs",
  "Témoignage de l'agent incohérent avec la vidéo",
  "L'agent n'a pas lu les droits correctement",
  "Fouille effectuée sans motifs raisonnables",
  "L'agent a utilisé des techniques d'interrogatoire abusives",
  "Profilage racial évident dans l'intervention"
] as const;

export const insertCommentSchema = createInsertSchema(comments).omit({
  id: true,
  createdAt: true,
}).extend({
  caseId: z.number().nullable().optional(),
});

export const insertDocumentSchema = createInsertSchema(documents).omit({
  id: true,
  createdAt: true,
});

export type InsertOfficer = z.infer<typeof insertOfficerSchema>;
export type Officer = typeof officers.$inferSelect;
export type InsertCase = z.infer<typeof insertCaseSchema>;
export type Case = typeof cases.$inferSelect;
export type InsertComment = z.infer<typeof insertCommentSchema>;
export type Comment = typeof comments.$inferSelect;
export type InsertDocument = z.infer<typeof insertDocumentSchema>;
export type Document = typeof documents.$inferSelect;

// Search filters schema
export const searchFiltersSchema = z.object({
  officerName: z.string().optional(),
  matricule: z.string().optional(),
  department: z.string().optional(),
  period: z.string().optional(),
});

export type SearchFilters = z.infer<typeof searchFiltersSchema>;

// Session storage table for authentication
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// Lawyers/Users table for authentication and validation
export const lawyers = pgTable("lawyers", {
  id: serial("id").primaryKey(),
  email: varchar("email").unique().notNull(),
  firstName: varchar("first_name").notNull(),
  lastName: varchar("last_name").notNull(),
  barreauNumber: varchar("barreau_number").unique().notNull(),
  password: varchar("password"),
  phone: varchar("phone"),
  firmName: varchar("firm_name"),
  address: text("address"),
  city: varchar("city"),
  postalCode: varchar("postal_code"),
  
  // Verification status
  isVerified: boolean("is_verified").default(false),
  verificationToken: varchar("verification_token"),
  verificationRequestedAt: timestamp("verification_requested_at"),
  verifiedAt: timestamp("verified_at"),
  
  // Account status
  isActive: boolean("is_active").default(false),
  accountType: varchar("account_type").notNull().default("standard"), // standard, premium
  
  // Profile
  profileImageUrl: varchar("profile_image_url"),
  bio: text("bio"),
  specializations: text("specializations").array(),
  
  // Timestamps
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
  lastLoginAt: timestamp("last_login_at"),
});

// Verification requests table
export const verificationRequests = pgTable("verification_requests", {
  id: serial("id").primaryKey(),
  lawyerId: integer("lawyer_id"),
  barreauNumber: text("barreau_number").notNull(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  email: text("email").notNull(),
  specialization: text("specialization"),
  yearsOfExperience: integer("years_of_experience"),
  status: text("status").notNull().default("pending"), // pending, approved, rejected
  submittedAt: timestamp("submitted_at").defaultNow(),
  reviewedAt: timestamp("reviewed_at"),
  reviewedBy: integer("reviewed_by"),
  notes: text("notes"),
});

// Admin users table
export const adminUsers = pgTable("admin_users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  hashedPassword: text("hashed_password").notNull(),
  role: text("role").notNull().default("admin"), // admin, super_admin
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Lawyer schemas
export const insertLawyerSchema = createInsertSchema(lawyers).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  lastLoginAt: true,
});

export const insertVerificationRequestSchema = createInsertSchema(verificationRequests).omit({
  id: true,
  submittedAt: true,
  reviewedAt: true,
  reviewedBy: true,
});

export const insertAdminUserSchema = createInsertSchema(adminUsers).omit({
  id: true,
  createdAt: true,
});

export type InsertLawyer = z.infer<typeof insertLawyerSchema>;
export type Lawyer = typeof lawyers.$inferSelect;
export type InsertVerificationRequest = z.infer<typeof insertVerificationRequestSchema>;
export type VerificationRequest = typeof verificationRequests.$inferSelect;
export type InsertAdminUser = z.infer<typeof insertAdminUserSchema>;
export type AdminUser = typeof adminUsers.$inferSelect;

// Active sessions table for security tracking
export const activeSessions = pgTable("active_sessions", {
  id: serial("id").primaryKey(),
  lawyerId: integer("lawyer_id").notNull().references(() => lawyers.id, { onDelete: 'cascade' }),
  sessionToken: text("session_token").notNull().unique(),
  ipAddress: text("ip_address").notNull(),
  userAgent: text("user_agent"),
  location: text("location"), // City, Country from IP
  loginAt: timestamp("login_at").defaultNow(),
  lastActivity: timestamp("last_activity").defaultNow(),
  expiresAt: timestamp("expires_at").notNull(),
  isActive: boolean("is_active").notNull().default(true),
});

// Login attempts table for security monitoring
export const loginAttempts = pgTable("login_attempts", {
  id: serial("id").primaryKey(),
  email: text("email").notNull(),
  ipAddress: text("ip_address").notNull(),
  success: boolean("success").notNull(),
  attemptedAt: timestamp("attempted_at").defaultNow(),
  failureReason: text("failure_reason"), // "invalid_password", "account_suspended", "too_many_attempts"
  userAgent: text("user_agent"),
  location: text("location"),
});

// Two-factor authentication codes table
export const twoFactorCodes = pgTable("two_factor_codes", {
  id: serial("id").primaryKey(),
  email: text("email").notNull(),
  lawyerId: integer("lawyer_id").notNull().references(() => lawyers.id, { onDelete: 'cascade' }),
  code: text("code").notNull(), // 6-digit verification code
  method: text("method").notNull(), // "sms" or "email"
  destination: text("destination").notNull(), // phone number or email
  isUsed: boolean("is_used").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow(),
  expiresAt: timestamp("expires_at").notNull(),
  attempts: integer("attempts").notNull().default(0), // Track verification attempts
});

// Favorites system for lawyers to track specific officers
export const favorites = pgTable("favorites", {
  id: serial("id").primaryKey(),
  lawyerId: integer("lawyer_id").notNull().references(() => lawyers.id, { onDelete: 'cascade' }),
  officerId: integer("officer_id").notNull().references(() => officers.id, { onDelete: 'cascade' }),
  notes: text("notes"), // Personal notes about why this officer is in favorites
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  uniqueFavorite: unique().on(table.lawyerId, table.officerId),
}));

export const insertFavoriteSchema = createInsertSchema(favorites).omit({
  id: true,
  createdAt: true,
});

export type InsertFavorite = z.infer<typeof insertFavoriteSchema>;
export type Favorite = typeof favorites.$inferSelect;

// Security schemas
export const insertActiveSessionSchema = createInsertSchema(activeSessions).omit({
  id: true,
  loginAt: true,
  lastActivity: true,
  isActive: true,
});

export const insertLoginAttemptSchema = createInsertSchema(loginAttempts).omit({
  id: true,
  attemptedAt: true,
});

export type InsertActiveSession = z.infer<typeof insertActiveSessionSchema>;
export type ActiveSession = typeof activeSessions.$inferSelect;
export type InsertLoginAttempt = z.infer<typeof insertLoginAttemptSchema>;
export type LoginAttempt = typeof loginAttempts.$inferSelect;

// Two-factor authentication schemas
export const insertTwoFactorCodeSchema = createInsertSchema(twoFactorCodes).omit({
  id: true,
  createdAt: true,
  isUsed: true,
  attempts: true,
});

export type InsertTwoFactorCode = z.infer<typeof insertTwoFactorCodeSchema>;
export type TwoFactorCode = typeof twoFactorCodes.$inferSelect;


// Registration schema with validation
export const registrationSchema = z.object({
  email: z.string().email("Adresse courriel invalide"),
  firstName: z.string().min(2, "Le prénom doit contenir au moins 2 caractères"),
  lastName: z.string().min(2, "Le nom doit contenir au moins 2 caractères"),
  barreauNumber: z.string().min(4, "Le numéro du Barreau doit contenir au moins 4 caractères"),
  phone: z.string().optional(),
  firmName: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  postalCode: z.string().regex(/^[A-Za-z]\d[A-Za-z] \d[A-Za-z]\d$/, "Code postal invalide (ex: H1A 1A1)").optional(),
  specializations: z.array(z.string()).optional(),
  bio: z.string().optional(),
});

export const profileUpdateSchema = z.object({
  firstName: z.string().min(2, "Le prénom doit contenir au moins 2 caractères"),
  lastName: z.string().min(2, "Le nom doit contenir au moins 2 caractères"),
  email: z.string().email("Adresse courriel invalide"),
  phone: z.string().optional(),
  firmName: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  postalCode: z.string().regex(/^[A-Za-z]\d[A-Za-z] \d[A-Za-z]\d$/, "Code postal invalide (ex: H1A 1A1)").optional(),
  specializations: z.array(z.string()).optional(),
  bio: z.string().optional(),
});

export const passwordChangeSchema = z.object({
  currentPassword: z.string(),
  newPassword: z.string().min(6, "Le nouveau mot de passe doit contenir au moins 6 caractères"),
});

export const adminRegistrationSchema = z.object({
  email: z.string().email("Email invalide"),
  password: z.string().min(8, "Le mot de passe doit contenir au moins 8 caractères"),
  firstName: z.string().min(2, "Le prénom doit contenir au moins 2 caractères"),
  lastName: z.string().min(2, "Le nom doit contenir au moins 2 caractères"),
  role: z.enum(["admin", "super_admin"]).default("admin"),
});

export const verificationActionSchema = z.object({
  action: z.enum(["approve", "reject"]),
  notes: z.string().optional(),
});

export type Registration = z.infer<typeof registrationSchema>;
export type ProfileUpdate = z.infer<typeof profileUpdateSchema>;
export type PasswordChange = z.infer<typeof passwordChangeSchema>;
export type AdminRegistration = z.infer<typeof adminRegistrationSchema>;
export type VerificationAction = z.infer<typeof verificationActionSchema>;
