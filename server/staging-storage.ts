import { 
  officers, cases, comments, documents,
  type Officer, type InsertOfficer,
  type Case, type InsertCase,
  type Comment, type InsertComment,
  type Document, type InsertDocument,
  type Notification, type InsertNotification,
  type SearchFilters
} from "@shared/schema";
import { IStorage } from "./storage";

export class StagingStorage implements IStorage {
  private officers: Map<number, Officer> = new Map();
  private cases: Map<number, Case> = new Map();
  private comments: Map<number, Comment> = new Map();
  private documents: Map<number, Document> = new Map();
  private lawyers: Map<number, any> = new Map();
  private verificationRequests: Map<number, any> = new Map();
  private adminUsers: Map<number, any> = new Map();
  private followedOfficers: Map<number, any> = new Map();
  private notifications: Map<number, Notification> = new Map();
  private logoutFeedback: Map<number, any> = new Map();
  private currentOfficerId = 1;
  private currentCaseId = 1;
  private currentCommentId = 1;
  private currentDocumentId = 1;
  private currentLawyerId = 1;
  private currentVerificationRequestId = 1;
  private currentAdminId = 1;
  private currentFollowId = 1;
  private currentNotificationId = 1;
  private currentLogoutFeedbackId = 1;

  constructor() {
    this.initializeStagingData();
  }

  private initializeStagingData() {
    this.seedStagingData();
  }

  private seedStagingData() {
    // Staging environment with environment-based credentials
    const stagingAdminHash = process.env.STAGING_ADMIN_HASH || "$2b$10$RlydvIr.FjaIW5ZPJCwcQuhOf5xZSDzHSyafXWSHE6hmjtSVqcJPi";
    const stagingLawyerHash = process.env.STAGING_LAWYER_HASH || "$2b$10$cMbkn7jm2GOWZUvPsNDp.Oe7rScNugku9G0jogor7rlj/FQ8PJNYq";
    
    // Create staging admin user
    this.lawyers.set(1, {
      id: 1,
      email: "staging-admin@agents.ca",
      firstName: "Staging",
      lastName: "Admin",
      phone: "+1-514-000-STAG",
      barreauNumber: "STAGING-ADMIN",
      firmName: "Staging Environment",
      specializations: ["Testing", "Staging"],
      yearsOfExperience: 0,
      password: stagingAdminHash,
      isVerified: true,
      isActive: true,
      isAdmin: true,
      createdAt: new Date(),
      lastLoginAt: null
    });
    
    // Create staging test lawyer
    this.lawyers.set(2, {
      id: 2,
      email: "test-lawyer@agents.ca",
      firstName: "Test",
      lastName: "Lawyer",
      phone: "+1-514-000-TEST",
      barreauNumber: "TEST-12345",
      firmName: "Test Legal Services",
      specializations: ["Criminal Law Testing"],
      yearsOfExperience: 1,
      password: stagingLawyerHash,
      isVerified: true,
      isActive: true,
      isAdmin: false,
      createdAt: new Date(),
      lastLoginAt: null
    });

    // Seed minimal test data
    this.seedTestOfficers();
    this.seedTestCases();
  }

  private seedTestOfficers() {
    const testOfficers = [
      {
        id: 1,
        firstName: "Test",
        lastName: "Officer",
        matricule: "TEST-001",
        department: "Service de police de test",
        rank: "Agent",
        division: "Division test",
        tqeCertified: true,
        tqeExpiryDate: new Date("2025-12-31"),
        createdAt: new Date()
      },
      {
        id: 2,
        firstName: "Jane",
        lastName: "Staging",
        matricule: "STAG-002",
        department: "Service de police de staging",
        rank: "Sergent",
        division: "Division staging",
        tqeCertified: true,
        tqeExpiryDate: new Date("2026-06-30"),
        createdAt: new Date()
      }
    ];

    testOfficers.forEach(officer => {
      this.officers.set(officer.id, officer as Officer);
    });
    this.currentOfficerId = 3;
  }

  private seedTestCases() {
    const testCases = [
      {
        id: 1,
        officerId: 1,
        title: "Test case for staging environment",
        caseNumber: "STAGING-2025-001",
        court: "Cour municipale de test",
        status: "En cours",
        date: new Date("2025-01-15"),
        verdict: null,
        documentPath: null,
        allegedViolations: ["Test Violation"],
        assignedLawyer: "Test Lawyer",
        lawyerFirm: "Test Legal Services",
        createdAt: new Date(),
        updatedAt: null
      },
      {
        id: 2,
        officerId: 2,
        title: "Another test case for validation",
        caseNumber: "STAGING-2025-002",
        court: "Cour municipale de staging",
        status: "Fermé",
        date: new Date("2025-01-20"),
        verdict: "Acquitté",
        documentPath: null,
        allegedViolations: ["Procedural Issue"],
        assignedLawyer: "Staging Admin",
        lawyerFirm: "Staging Environment",
        createdAt: new Date(),
        updatedAt: null
      }
    ];

    testCases.forEach(caseData => {
      this.cases.set(caseData.id, caseData as Case);
    });
    this.currentCaseId = 3;
  }

  // Implement all IStorage methods (delegating to same logic as main storage)
  async getOfficers(filters?: SearchFilters): Promise<Officer[]> {
    let officers = Array.from(this.officers.values());
    
    if (filters) {
      if (filters.officerName) {
        const searchTerm = filters.officerName.toLowerCase();
        officers = officers.filter(officer => 
          officer.firstName.toLowerCase().includes(searchTerm) ||
          officer.lastName.toLowerCase().includes(searchTerm) ||
          officer.matricule.toLowerCase().includes(searchTerm)
        );
      }
      
      if (filters.department) {
        officers = officers.filter(officer => 
          officer.department.toLowerCase().includes(filters.department!.toLowerCase())
        );
      }
      
      if (filters.matricule) {
        officers = officers.filter(officer => 
          officer.matricule.toLowerCase().includes(filters.matricule!.toLowerCase())
        );
      }
    }
    
    return officers;
  }

  async getOfficer(id: number): Promise<Officer | undefined> {
    return this.officers.get(id);
  }

  async getOfficerByMatricule(matricule: string): Promise<Officer | undefined> {
    return Array.from(this.officers.values()).find(officer => officer.matricule === matricule);
  }

  async createOfficer(officer: InsertOfficer): Promise<Officer> {
    const newOfficer = { ...officer, id: this.currentOfficerId++ } as Officer;
    this.officers.set(newOfficer.id, newOfficer);
    return newOfficer;
  }

  async updateOfficer(id: number, officer: Partial<InsertOfficer>, user?: any): Promise<Officer | undefined> {
    const existingOfficer = this.officers.get(id);
    if (!existingOfficer) return undefined;
    
    const updatedOfficer = { ...existingOfficer, ...officer };
    this.officers.set(id, updatedOfficer);
    return updatedOfficer;
  }

  async deleteOfficer(id: number, user?: any): Promise<Officer | undefined> {
    const officer = this.officers.get(id);
    if (officer) {
      this.officers.delete(id);
    }
    return officer;
  }

  async getCasesByOfficerId(officerId: number): Promise<Case[]> {
    return Array.from(this.cases.values()).filter(c => c.officerId === officerId);
  }

  async getCase(id: number): Promise<Case | undefined> {
    return this.cases.get(id);
  }

  async createCase(caseData: InsertCase): Promise<Case> {
    const newCase = { ...caseData, id: this.currentCaseId++ } as Case;
    this.cases.set(newCase.id, newCase);
    return newCase;
  }

  async updateCase(id: number, caseData: Partial<InsertCase>, user?: any): Promise<Case | undefined> {
    const existingCase = this.cases.get(id);
    if (!existingCase) return undefined;
    
    const updatedCase = { ...existingCase, ...caseData };
    this.cases.set(id, updatedCase);
    return updatedCase;
  }

  async getCommentsByOfficerId(officerId: number): Promise<Comment[]> {
    return Array.from(this.comments.values()).filter(c => c.officerId === officerId);
  }

  async createComment(comment: InsertComment): Promise<Comment> {
    const newComment = { ...comment, id: this.currentCommentId++ } as Comment;
    this.comments.set(newComment.id, newComment);
    return newComment;
  }

  async getDocumentsByCaseId(caseId: number): Promise<Document[]> {
    return Array.from(this.documents.values()).filter(d => d.caseId === caseId);
  }

  async getDocument(id: number): Promise<Document | undefined> {
    return this.documents.get(id);
  }

  async createDocument(document: InsertDocument): Promise<Document> {
    const newDocument = { ...document, id: this.currentDocumentId++ } as Document;
    this.documents.set(newDocument.id, newDocument);
    return newDocument;
  }

  async deleteDocument(id: number): Promise<void> {
    this.documents.delete(id);
  }

  async getOfficerStats(officerId: number): Promise<{totalCases: number; totalComments: number; lastActivity: Date | null}> {
    const cases = await this.getCasesByOfficerId(officerId);
    const comments = await this.getCommentsByOfficerId(officerId);
    
    let lastActivity: Date | null = null;
    if (cases.length > 0) {
      lastActivity = new Date(Math.max(...cases.map(c => c.date.getTime())));
    }
    
    return {
      totalCases: cases.length,
      totalComments: comments.length,
      lastActivity
    };
  }

  async getRecentActivities(limit: number = 20): Promise<any[]> {
    return [];
  }

  async getVerificationRequests(): Promise<any[]> {
    return Array.from(this.verificationRequests.values());
  }

  async updateVerificationRequest(id: number, action: any, reviewerId: number): Promise<any> {
    const request = this.verificationRequests.get(id);
    if (request) {
      const updated = { ...request, ...action, reviewerId, reviewedAt: new Date() };
      this.verificationRequests.set(id, updated);
      return updated;
    }
    return null;
  }

  async getAllLawyers(): Promise<any[]> {
    return Array.from(this.lawyers.values());
  }

  async updateLawyerStatus(id: number, isActive: boolean): Promise<any> {
    const lawyer = this.lawyers.get(id);
    if (lawyer) {
      lawyer.isActive = isActive;
      this.lawyers.set(id, lawyer);
      return lawyer;
    }
    return null;
  }

  async followOfficer(lawyerId: number, officerId: number, notes?: string): Promise<any> {
    const follow = {
      id: this.currentFollowId++,
      lawyerId,
      officerId,
      notes: notes || "",
      createdAt: new Date()
    };
    this.followedOfficers.set(follow.id, follow);
    return follow;
  }

  async unfollowOfficer(lawyerId: number, officerId: number): Promise<void> {
    const follows = Array.from(this.followedOfficers.entries());
    for (const [id, follow] of follows) {
      if (follow.lawyerId === lawyerId && follow.officerId === officerId) {
        this.followedOfficers.delete(id);
        break;
      }
    }
  }

  async getFollowedOfficers(lawyerId: number): Promise<any[]> {
    return Array.from(this.followedOfficers.values()).filter(f => f.lawyerId === lawyerId);
  }

  async updateLawyerPassword(id: number, hashedPassword: string): Promise<any> {
    const lawyer = this.lawyers.get(id);
    if (lawyer) {
      lawyer.password = hashedPassword;
      this.lawyers.set(id, lawyer);
      return lawyer;
    }
    return null;
  }

  async createNotification(notification: InsertNotification): Promise<Notification> {
    const newNotification = { ...notification, id: this.currentNotificationId++ } as Notification;
    this.notifications.set(newNotification.id, newNotification);
    return newNotification;
  }

  async getNotifications(lawyerId: number, unreadOnly?: boolean): Promise<Notification[]> {
    let notifications = Array.from(this.notifications.values()).filter(n => n.lawyerId === lawyerId);
    
    if (unreadOnly) {
      notifications = notifications.filter(n => !n.isRead);
    }
    
    return notifications.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async markNotificationAsRead(id: number): Promise<void> {
    const notification = this.notifications.get(id);
    if (notification) {
      notification.isRead = true;
      this.notifications.set(id, notification);
    }
  }

  async markAllNotificationsAsRead(lawyerId: number): Promise<void> {
    Array.from(this.notifications.entries()).forEach(([id, notification]) => {
      if (notification.lawyerId === lawyerId && !notification.isRead) {
        notification.isRead = true;
        this.notifications.set(id, notification);
      }
    });
  }

  async getUnreadNotificationCount(lawyerId: number): Promise<number> {
    return Array.from(this.notifications.values())
      .filter(n => n.lawyerId === lawyerId && !n.isRead).length;
  }

  async saveLogoutFeedback(feedback: any): Promise<any> {
    const newFeedback = { ...feedback, id: this.currentLogoutFeedbackId++ };
    this.logoutFeedback.set(newFeedback.id, newFeedback);
    return newFeedback;
  }

  async getLogoutFeedback(): Promise<any[]> {
    return Array.from(this.logoutFeedback.values());
  }

  async deleteLogoutFeedback(id: number): Promise<void> {
    this.logoutFeedback.delete(id);
  }

  // Staging-specific methods
  async resetStagingData(): Promise<void> {
    this.officers.clear();
    this.cases.clear();
    this.comments.clear();
    this.documents.clear();
    this.notifications.clear();
    this.followedOfficers.clear();
    this.logoutFeedback.clear();
    
    this.currentOfficerId = 1;
    this.currentCaseId = 1;
    this.currentCommentId = 1;
    this.currentDocumentId = 1;
    this.currentFollowId = 1;
    this.currentNotificationId = 1;
    this.currentLogoutFeedbackId = 1;
    
    this.seedStagingData();
  }
}

export const stagingStorage = new StagingStorage();