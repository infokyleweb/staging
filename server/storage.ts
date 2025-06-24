import { 
  officers, cases, comments, documents,
  type Officer, type InsertOfficer,
  type Case, type InsertCase,
  type Comment, type InsertComment,
  type Document, type InsertDocument,
  type SearchFilters
} from "@shared/schema";

export interface IStorage {
  // Officers
  getOfficers(filters?: SearchFilters): Promise<Officer[]>;
  getOfficer(id: number): Promise<Officer | undefined>;
  getOfficerByMatricule(matricule: string): Promise<Officer | undefined>;
  createOfficer(officer: InsertOfficer): Promise<Officer>;
  updateOfficer(id: number, officer: Partial<InsertOfficer>, user?: any): Promise<Officer | undefined>;
  
  // Cases
  getCasesByOfficerId(officerId: number): Promise<Case[]>;
  getCase(id: number): Promise<Case | undefined>;
  createCase(caseData: InsertCase): Promise<Case>;
  updateCase(id: number, caseData: Partial<InsertCase>, user?: any): Promise<Case | undefined>;
  
  // Comments
  getCommentsByOfficerId(officerId: number): Promise<Comment[]>;
  createComment(comment: InsertComment): Promise<Comment>;
  
  // Documents
  getDocumentsByCaseId(caseId: number): Promise<Document[]>;
  getDocument(id: number): Promise<Document | undefined>;
  createDocument(document: InsertDocument): Promise<Document>;
  
  // Statistics
  getOfficerStats(officerId: number): Promise<{
    totalCases: number;
    totalComments: number;
    lastActivity: Date | null;
  }>;
  getRecentActivities(limit?: number): Promise<any[]>;
}

export class MemStorage implements IStorage {
  private officers: Map<number, Officer> = new Map();
  private cases: Map<number, Case> = new Map();
  private comments: Map<number, Comment> = new Map();
  private documents: Map<number, Document> = new Map();
  private currentOfficerId = 1;
  private currentCaseId = 1;
  private currentCommentId = 1;
  private currentDocumentId = 1;

  constructor() {
    // Initialize with some sample data
    this.seedData();
  }

  private seedData() {
    // Sample officers
    const officer1 = this.createOfficer({
      firstName: "Marie-Claude",
      lastName: "Dubois",
      matricule: "50247",
      department: "SPVM",
      division: "Poste 12",
      rank: "Agent patrouilleur",
      tqeCertified: true,
      tqeExpiryDate: new Date('2025-12-31')
    });

    const officer2 = this.createOfficer({
      firstName: "Jean-François",
      lastName: "Laroche",
      matricule: "41892",
      department: "Sûreté du Québec",
      division: "Région métropolitaine",
      rank: "Sergent détective",
      tqeCertified: false,
      tqeExpiryDate: null
    });

    const officer3 = this.createOfficer({
      firstName: "Pierre-Luc",
      lastName: "Gagnon",
      matricule: "33451",
      department: "SPVM",
      division: "Poste 31",
      rank: "Constable spécial",
      tqeCertified: true,
      tqeExpiryDate: new Date('2024-06-15') // Expired
    });

    // Add sample cases
    this.createCase({
      officerId: 1,
      title: "R. c. Martin, Pierre-Alexandre",
      caseNumber: "500-01-123456-789",
      court: "Cour du Québec, Montréal",
      date: new Date("2024-03-15"),
      status: "Terminé",
      documentPath: null
    });

    this.createCase({
      officerId: 2,
      title: "R. c. Tremblay, Sophie",
      caseNumber: "200-01-987654-321",
      court: "Cour supérieure du Québec",
      date: new Date("2024-05-22"),
      status: "En cours",
      documentPath: null
    });

    // Add sample comments
    this.createComment({
      officerId: 1,
      authorName: "Me. Jean Tremblay",
      content: "Agent très professionnel lors du témoignage. Réponses claires et factuelles.",
      severity: "info",
      caseId: 1
    });

    this.createComment({
      officerId: 2,
      authorName: "Me. Marie Bouchard",
      content: "Quelques incohérences dans le témoignage concernant l'heure d'arrestation.",
      severity: "concern",
      caseId: 2
    });
  }

  async getOfficers(filters?: SearchFilters): Promise<Officer[]> {
    let result = Array.from(this.officers.values());

    if (filters) {
      if (filters.officerName) {
        const searchTerm = filters.officerName.toLowerCase();
        result = result.filter(officer => 
          officer.firstName.toLowerCase().includes(searchTerm) ||
          officer.lastName.toLowerCase().includes(searchTerm)
        );
      }

      if (filters.matricule) {
        result = result.filter(officer => 
          officer.matricule.includes(filters.matricule!)
        );
      }

      if (filters.department && filters.department !== "") {
        result = result.filter(officer => 
          officer.department.toLowerCase().includes(filters.department!.toLowerCase())
        );
      }
    }

    return result;
  }

  async getOfficer(id: number): Promise<Officer | undefined> {
    return this.officers.get(id);
  }

  async getOfficerByMatricule(matricule: string): Promise<Officer | undefined> {
    return Array.from(this.officers.values()).find(
      officer => officer.matricule === matricule
    );
  }

  async createOfficer(insertOfficer: InsertOfficer): Promise<Officer> {
    const id = this.currentOfficerId++;
    const officer: Officer = {
      ...insertOfficer,
      id,
      createdAt: new Date(),
      division: insertOfficer.division || null,
      rank: insertOfficer.rank || null,
      tqeCertified: insertOfficer.tqeCertified || false,
      tqeExpiryDate: insertOfficer.tqeExpiryDate || null
    };
    this.officers.set(id, officer);
    return officer;
  }

  async updateOfficer(id: number, updateData: Partial<InsertOfficer>, user?: any): Promise<Officer | undefined> {
    const existingOfficer = this.officers.get(id);
    if (!existingOfficer) {
      return undefined;
    }

    const updatedOfficer: Officer = {
      ...existingOfficer,
      ...updateData,
      id, // Ensure id doesn't change
      createdAt: existingOfficer.createdAt, // Preserve creation date
    };

    this.officers.set(id, updatedOfficer);

    // Add audit log comment for the update
    const changes = [];
    if (updateData.firstName && updateData.firstName !== existingOfficer.firstName) {
      changes.push(`Prénom: ${existingOfficer.firstName} → ${updateData.firstName}`);
    }
    if (updateData.lastName && updateData.lastName !== existingOfficer.lastName) {
      changes.push(`Nom: ${existingOfficer.lastName} → ${updateData.lastName}`);
    }
    if (updateData.matricule && updateData.matricule !== existingOfficer.matricule) {
      changes.push(`Matricule: ${existingOfficer.matricule} → ${updateData.matricule}`);
    }
    if (updateData.department && updateData.department !== existingOfficer.department) {
      changes.push(`Département: ${existingOfficer.department} → ${updateData.department}`);
    }
    if (updateData.division !== undefined && updateData.division !== existingOfficer.division) {
      changes.push(`Division: ${existingOfficer.division || 'N/A'} → ${updateData.division || 'N/A'}`);
    }
    if (updateData.rank !== undefined && updateData.rank !== existingOfficer.rank) {
      changes.push(`Grade: ${existingOfficer.rank || 'N/A'} → ${updateData.rank || 'N/A'}`);
    }
    if (updateData.tqeCertified !== undefined && updateData.tqeCertified !== existingOfficer.tqeCertified) {
      changes.push(`Certification TQE: ${existingOfficer.tqeCertified ? 'Oui' : 'Non'} → ${updateData.tqeCertified ? 'Oui' : 'Non'}`);
    }
    if (updateData.tqeExpiryDate !== undefined && updateData.tqeExpiryDate !== existingOfficer.tqeExpiryDate) {
      const oldDate = existingOfficer.tqeExpiryDate ? new Date(existingOfficer.tqeExpiryDate).toLocaleDateString('fr-CA') : 'N/A';
      const newDate = updateData.tqeExpiryDate ? new Date(updateData.tqeExpiryDate).toLocaleDateString('fr-CA') : 'N/A';
      changes.push(`Expiration TQE: ${oldDate} → ${newDate}`);
    }

    if (changes.length > 0) {
      const authorName = user ? `${user.firstName} ${user.lastName}` : "Système";
      const authorInfo = user ? ` (${user.barreauNumber})` : "";
      await this.createComment({
        officerId: id,
        authorName,
        content: `Profil modifié par ${authorName}${authorInfo}: ${changes.join(', ')}`,
        severity: "info",
        caseId: null
      });
    }

    return updatedOfficer;
  }

  async getCasesByOfficerId(officerId: number): Promise<Case[]> {
    return Array.from(this.cases.values()).filter(
      caseItem => caseItem.officerId === officerId
    );
  }

  async getCase(id: number): Promise<Case | undefined> {
    return this.cases.get(id);
  }

  async createCase(insertCase: InsertCase): Promise<Case> {
    const id = this.currentCaseId++;
    const caseItem: Case = {
      ...insertCase,
      id,
      createdAt: new Date(),
      documentPath: insertCase.documentPath || null
    };
    this.cases.set(id, caseItem);
    return caseItem;
  }

  async updateCase(id: number, caseData: Partial<InsertCase>, user?: any): Promise<Case | undefined> {
    const existingCase = this.cases.get(id);
    if (!existingCase) {
      return undefined;
    }

    const updatedCase: Case = {
      ...existingCase,
      ...caseData,
      id,
      createdAt: existingCase.createdAt,
    };

    this.cases.set(id, updatedCase);

    // Add audit log for case update
    const changes = [];
    if (caseData.title && caseData.title !== existingCase.title) {
      changes.push(`Titre: "${existingCase.title}" → "${caseData.title}"`);
    }
    if (caseData.caseNumber && caseData.caseNumber !== existingCase.caseNumber) {
      changes.push(`Numéro: ${existingCase.caseNumber} → ${caseData.caseNumber}`);
    }
    if (caseData.court && caseData.court !== existingCase.court) {
      changes.push(`Tribunal: ${existingCase.court} → ${caseData.court}`);
    }
    if (caseData.status && caseData.status !== existingCase.status) {
      changes.push(`Statut: ${existingCase.status} → ${caseData.status}`);
    }
    if (caseData.date && caseData.date !== existingCase.date) {
      const oldDate = new Date(existingCase.date).toLocaleDateString('fr-CA');
      const newDate = new Date(caseData.date).toLocaleDateString('fr-CA');
      changes.push(`Date: ${oldDate} → ${newDate}`);
    }

    if (changes.length > 0) {
      const authorName = user ? `${user.firstName} ${user.lastName}` : "Système";
      const authorInfo = user ? ` (${user.barreauNumber})` : "";
      await this.createComment({
        officerId: existingCase.officerId,
        authorName,
        content: `Dossier "${updatedCase.title}" modifié par ${authorName}${authorInfo}: ${changes.join(', ')}`,
        severity: "info",
        caseId: id
      });
    }

    return updatedCase;
  }

  async getCommentsByOfficerId(officerId: number): Promise<Comment[]> {
    return Array.from(this.comments.values()).filter(
      comment => comment.officerId === officerId
    );
  }

  async createComment(insertComment: InsertComment): Promise<Comment> {
    const id = this.currentCommentId++;
    const comment: Comment = {
      ...insertComment,
      id,
      createdAt: new Date(),
      caseId: insertComment.caseId || null
    };
    this.comments.set(id, comment);
    return comment;
  }

  async getDocumentsByCaseId(caseId: number): Promise<Document[]> {
    return Array.from(this.documents.values()).filter(
      document => document.caseId === caseId
    );
  }

  async getDocument(id: number): Promise<Document | undefined> {
    return this.documents.get(id);
  }

  async createDocument(insertDocument: InsertDocument): Promise<Document> {
    const id = this.currentDocumentId++;
    const document: Document = {
      ...insertDocument,
      id,
      createdAt: new Date()
    };
    this.documents.set(id, document);
    return document;
  }

  async getOfficerStats(officerId: number): Promise<{
    totalCases: number;
    totalComments: number;
    lastActivity: Date | null;
  }> {
    const officerCases = await this.getCasesByOfficerId(officerId);
    const officerComments = await this.getCommentsByOfficerId(officerId);
    
    const activities = [
      ...officerCases.map(c => c.createdAt),
      ...officerComments.map(c => c.createdAt)
    ].filter(Boolean) as Date[];

    const lastActivity = activities.length > 0 
      ? new Date(Math.max(...activities.map(d => d.getTime())))
      : null;

    return {
      totalCases: officerCases.length,
      totalComments: officerComments.length,
      lastActivity
    };
  }

  async getRecentActivities(limit: number = 20): Promise<any[]> {
    // Get all comments sorted by creation date (most recent first)
    const allComments = Array.from(this.comments.values())
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, limit);

    // Enrich with officer information and categorize
    const activities = await Promise.all(
      allComments.map(async (comment) => {
        const officer = await this.getOfficer(comment.officerId);
        const officerName = officer ? `${officer.firstName} ${officer.lastName}` : 'Agent inconnu';
        
        let type = 'comment';
        let title = 'Commentaire ajouté';
        
        if (comment.content.includes('Profil créé') || comment.content.includes('Profil modifié')) {
          type = 'profile_update';
          title = comment.content.includes('créé') ? 'Profil créé' : 'Profil modifié';
        } else if (comment.content.includes('Dossier') && (comment.content.includes('créé') || comment.content.includes('modifié'))) {
          type = 'case_update';
          title = comment.content.includes('créé') ? 'Nouveau dossier' : 'Dossier modifié';
        }

        return {
          id: comment.id,
          type,
          title,
          content: comment.content,
          authorName: comment.authorName,
          officerName,
          officerId: comment.officerId,
          caseId: comment.caseId,
          date: comment.createdAt,
          severity: comment.severity
        };
      })
    );

    return activities;
  }
}

export const storage = new MemStorage();
