import { 
  officers, cases, comments, documents,
  type Officer, type InsertOfficer,
  type Case, type InsertCase,
  type Comment, type InsertComment,
  type Document, type InsertDocument,
  type Notification, type InsertNotification,
  type SearchFilters
} from "@shared/schema";

export interface IStorage {
  // Officers
  getOfficers(filters?: SearchFilters): Promise<Officer[]>;
  getOfficer(id: number): Promise<Officer | undefined>;
  getOfficerByMatricule(matricule: string): Promise<Officer | undefined>;
  findSimilarOfficers(firstName: string, lastName: string, matricule?: string): Promise<Officer[]>;
  createOfficer(officer: InsertOfficer): Promise<Officer>;
  updateOfficer(id: number, officer: Partial<InsertOfficer>, user?: any): Promise<Officer | undefined>;
  deleteOfficer(id: number, user?: any): Promise<Officer | undefined>;
  mergeOfficers(keepId: number, duplicateId: number, user?: any): Promise<Officer | undefined>;
  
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
  deleteDocument(id: number): Promise<void>;
  
  // Statistics
  getOfficerStats(officerId: number): Promise<{
    totalCases: number;
    totalComments: number;
    lastActivity: Date | null;
  }>;
  getRecentActivities(limit?: number): Promise<any[]>;

  // Lawyer verification management
  getVerificationRequests(): Promise<any[]>;
  updateVerificationRequest(id: number, action: any, reviewerId: number): Promise<any>;
  getAllLawyers(): Promise<any[]>;
  updateLawyerStatus(id: number, isActive: boolean): Promise<any>;
  
  // Officer following system
  followOfficer(lawyerId: number, officerId: number, notes?: string): Promise<any>;
  unfollowOfficer(lawyerId: number, officerId: number): Promise<void>;
  getFollowedOfficers(lawyerId: number): Promise<any[]>;
  
  // Password management
  updateLawyerPassword(id: number, hashedPassword: string): Promise<any>;
  
  // Notifications system
  createNotification(notification: InsertNotification): Promise<Notification>;
  getNotifications(lawyerId: number, unreadOnly?: boolean): Promise<Notification[]>;
  markNotificationAsRead(id: number): Promise<void>;
  markAllNotificationsAsRead(lawyerId: number): Promise<void>;
  getUnreadNotificationCount(lawyerId: number): Promise<number>;
  
  // Logout feedback system
  saveLogoutFeedback(feedback: any): Promise<any>;
  getLogoutFeedback(): Promise<any[]>;
  deleteLogoutFeedback(id: number): Promise<void>;
}

export class MemStorage implements IStorage {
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
  private currentLawyerId = 20;
  private currentVerificationRequestId = 1;
  private currentAdminId = 1;
  private currentFollowId = 1;
  private currentNotificationId = 1;
  private currentLogoutFeedbackId = 1;

  constructor() {
    // Initialize with some sample data
    this.initializeData();
  }

  // Méthode pour vérifier si un avocat existe déjà
  async checkLawyerExists(firstName: string, lastName: string, barreauNumber: string, email?: string): Promise<any | null> {
    const lawyers = Array.from(this.lawyers.values());
    
    // Vérifier par numéro du Barreau (plus fiable)
    const byBarreau = lawyers.find(l => l.barreauNumber === barreauNumber);
    if (byBarreau) {
      return byBarreau;
    }
    
    // Vérifier par email
    if (email) {
      const byEmail = lawyers.find(l => l.email.toLowerCase() === email.toLowerCase());
      if (byEmail) {
        return byEmail;
      }
    }
    
    // Vérifier par nom complet (similarité)
    const byName = lawyers.find(l => 
      l.firstName.toLowerCase() === firstName.toLowerCase() && 
      l.lastName.toLowerCase() === lastName.toLowerCase()
    );
    
    return byName || null;
  }

  private initializeData() {
    this.seedData();
  }

  private seedData() {
    // Create sample lawyers with pre-hashed passwords from environment
    // Fallback to default hashed passwords for development (admin123 and lawyer123)
    const adminPasswordHash = process.env.ADMIN_PASSWORD_HASH || "$2b$10$RlydvIr.FjaIW5ZPJCwcQuhOf5xZSDzHSyafXWSHE6hmjtSVqcJPi";
    const lawyerPasswordHash = process.env.LAWYER_PASSWORD_HASH || "$2b$10$cMbkn7jm2GOWZUvPsNDp.Oe7rScNugku9G0jogor7rlj/FQ8PJNYq";
    
    // Create admin user
    this.lawyers.set(7, {
      id: 7,
      email: "admin@agents.ca",
      firstName: "Admin",
      lastName: "System",
      phone: "+1-514-000-0000",
      barreauNumber: "ADMIN-00000",
      firmName: "Administration",
      specializations: ["Administration"],
      yearsOfExperience: 10,
      password: adminPasswordHash,
      isVerified: true,
      isActive: true,
      isAdmin: true,
      createdAt: new Date(),
      lastLoginAt: null
    });
    
    // Create sample lawyers
    this.lawyers.set(2, {
      id: 2,
      email: "marie@avocat.ca",
      firstName: "Marie",
      lastName: "Tremblay",
      phone: "+1-514-555-0001",
      barreauNumber: "12345-QC",
      firmName: "Tremblay & Associés",
      specializations: ["Droit criminel", "Droit pénal"],
      yearsOfExperience: 12,
      password: lawyerPasswordHash,
      isVerified: true,
      isActive: true,
      isAdmin: false,
      createdAt: new Date(),
      lastLoginAt: null
    });
    
    this.lawyers.set(3, {
      id: 3,
      email: "pierre@avocat.ca",
      firstName: "Pierre",
      lastName: "Leblanc",
      phone: "+1-514-555-0002",
      barreauNumber: "67890-QC",
      firmName: "Cabinet Leblanc",
      specializations: ["Droit criminel"],
      yearsOfExperience: 8,
      password: lawyerPasswordHash,
      isVerified: true,
      isActive: true,
      isAdmin: false,
      createdAt: new Date(),
      lastLoginAt: null
    });
    
    // Add more active lawyers from the database with default password
    this.lawyers.set(13, {
      id: 13,
      email: "dvsvddsvf0@gmail.com",
      firstName: "dsjdi",
      lastName: "idfjssjijfjddjdjifij",
      phone: null,
      barreauNumber: "1332323331",
      firmName: "fddfd",
      specializations: [],
      yearsOfExperience: 1,
      password: lawyerPasswordHash,
      isVerified: false,
      isActive: true,
      isAdmin: false,
      createdAt: new Date(),
      lastLoginAt: null
    });
    
    this.lawyers.set(17, {
      id: 17,
      email: "test.verification@avocat.ca",
      firstName: "Jean",
      lastName: "Tremblay",
      phone: null,
      barreauNumber: "123456",
      firmName: "Cabinet Tremblay & Associés",
      specializations: [],
      yearsOfExperience: 5,
      password: lawyerPasswordHash,
      isVerified: true,
      isActive: true,
      isAdmin: false,
      createdAt: new Date(),
      lastLoginAt: null
    });
    
    this.lawyers.set(18, {
      id: 18,
      email: "dolbec123@gmail.com",
      firstName: "Francine",
      lastName: "Dolbec",
      phone: "51445161119",
      barreauNumber: "12345112",
      firmName: "dolbec cabinet",
      specializations: [],
      yearsOfExperience: 3,
      password: lawyerPasswordHash,
      isVerified: true,
      isActive: true,
      isAdmin: false,
      createdAt: new Date(),
      lastLoginAt: null
    });
    
    this.lawyers.set(19, {
      id: 19,
      email: "gabriel.fosse@avocat.ca",
      firstName: "Gabriel",
      lastName: "Fosse",
      phone: "+1-514-555-0019",
      barreauNumber: "19876-QC",
      firmName: "Cabinet Fosse & Associés",
      specializations: ["Droit criminel", "Droit pénal"],
      yearsOfExperience: 7,
      password: lawyerPasswordHash,
      isVerified: true,
      isActive: true,
      isAdmin: false,
      createdAt: new Date(),
      lastLoginAt: null
    });
    
    // Add all other lawyers from the database with default password
    this.lawyers.set(5, {
      id: 5,
      email: "nouveautest1@avocat.ca",
      firstName: "Kyle",
      lastName: "Garcia",
      phone: null,
      barreauNumber: "12312212",
      firmName: "tremblay",
      specializations: [],
      yearsOfExperience: 1,
      password: lawyerPasswordHash,
      isVerified: false,
      isActive: false,
      isAdmin: false,
      createdAt: new Date(),
      lastLoginAt: null
    });
    
    this.lawyers.set(6, {
      id: 6,
      email: "kvgarcia0@gmail.com",
      firstName: "Kyle",
      lastName: "Garcia",
      phone: null,
      barreauNumber: "121233",
      firmName: "tremblay",
      specializations: [],
      yearsOfExperience: 1,
      password: lawyerPasswordHash,
      isVerified: false,
      isActive: false,
      isAdmin: false,
      createdAt: new Date(),
      lastLoginAt: null
    });
    
    this.lawyers.set(8, {
      id: 8,
      email: "jean@gmail.ocm",
      firstName: "Kyle",
      lastName: "Garcia",
      phone: null,
      barreauNumber: "11223323",
      firmName: "tremblay",
      specializations: [],
      yearsOfExperience: 1,
      password: lawyerPasswordHash,
      isVerified: false,
      isActive: false,
      isAdmin: false,
      createdAt: new Date(),
      lastLoginAt: null
    });
    
    this.lawyers.set(9, {
      id: 9,
      email: "avocartssdf@gmail.com",
      firstName: "Kyle",
      lastName: "Garcia",
      phone: null,
      barreauNumber: "sssxsxs",
      firmName: "sxs",
      specializations: [],
      yearsOfExperience: 1,
      password: lawyerPasswordHash,
      isVerified: false,
      isActive: false,
      isAdmin: false,
      createdAt: new Date(),
      lastLoginAt: null
    });
    
    this.lawyers.set(10, {
      id: 10,
      email: "smksddksmdmkdsk@gmail.com",
      firstName: "Kyle",
      lastName: "Garcia",
      phone: null,
      barreauNumber: "11333131",
      firmName: "cskckmkckms",
      specializations: [],
      yearsOfExperience: 1,
      password: lawyerPasswordHash,
      isVerified: false,
      isActive: false,
      isAdmin: false,
      createdAt: new Date(),
      lastLoginAt: null
    });
    
    this.lawyers.set(11, {
      id: 11,
      email: "cdvvdvd0@gmail.com",
      firstName: "scvss",
      lastName: "vdvdv",
      phone: null,
      barreauNumber: "23434324243",
      firmName: "ksdfsmsfmddfskm",
      specializations: [],
      yearsOfExperience: 1,
      password: lawyerPasswordHash,
      isVerified: false,
      isActive: false,
      isAdmin: false,
      createdAt: new Date(),
      lastLoginAt: null
    });
    
    this.lawyers.set(12, {
      id: 12,
      email: "ddca0@gmail.com",
      firstName: "Kyle",
      lastName: "Garcia",
      phone: null,
      barreauNumber: "13323312",
      firmName: "cdddcdcd",
      specializations: [],
      yearsOfExperience: 1,
      password: lawyerPasswordHash,
      isVerified: false,
      isActive: false,
      isAdmin: false,
      createdAt: new Date(),
      lastLoginAt: null
    });
    
    this.lawyers.set(14, {
      id: 14,
      email: "sssakofk@gmail.com",
      firstName: "dddd",
      lastName: "Garcia",
      phone: null,
      barreauNumber: "1231211212",
      firmName: "cabient",
      specializations: [],
      yearsOfExperience: 1,
      password: lawyerPasswordHash,
      isVerified: false,
      isActive: false,
      isAdmin: false,
      createdAt: new Date(),
      lastLoginAt: null
    });
    
    this.lawyers.set(15, {
      id: 15,
      email: "test.phone@avocat.ca",
      firstName: "Test",
      lastName: "Phone",
      phone: "514-123-4567",
      barreauNumber: "PHONE123",
      firmName: "Cabinet Test",
      specializations: [],
      yearsOfExperience: 1,
      password: lawyerPasswordHash,
      isVerified: false,
      isActive: false,
      isAdmin: false,
      createdAt: new Date(),
      lastLoginAt: null
    });
    
    this.lawyers.set(16, {
      id: 16,
      email: "test.nophone@avocat.ca",
      firstName: "Test",
      lastName: "NoPhone",
      phone: "",
      barreauNumber: "NOPHONE123",
      firmName: "Cabinet Test",
      specializations: [],
      yearsOfExperience: 1,
      password: lawyerPasswordHash,
      isVerified: true,
      isActive: false,
      isAdmin: false,
      createdAt: new Date(),
      lastLoginAt: null
    });
    
    // Sample officers
    // Créer des profils d'agents variés
    const officer1 = this.createOfficer({
      firstName: "Marie-Claude",
      lastName: "Dubois",
      matricule: "SPVM-50247",
      department: "SPVM",
      division: "Poste 12",
      rank: "Agent patrouilleur",
      tqeCertified: true,
      tqeExpiryDate: new Date('2025-12-31')
    });

    const officer2 = this.createOfficer({
      firstName: "Jean-François",
      lastName: "Laroche",
      matricule: "SQ-41892",
      department: "Sûreté du Québec",
      division: "Région métropolitaine",
      rank: "Sergent détective",
      tqeCertified: false,
      tqeExpiryDate: null
    });

    const officer3 = this.createOfficer({
      firstName: "Pierre-Luc",
      lastName: "Gagnon",
      matricule: "SPVM-33451",
      department: "SPVM",
      division: "Poste 31",
      rank: "Constable spécial",
      tqeCertified: true,
      tqeExpiryDate: new Date('2024-06-15') // Expired
    });

    const officer4 = this.createOfficer({
      firstName: "Sophie",
      lastName: "Bélanger",
      matricule: "GRC-78945",
      department: "GRC",
      division: "Division C",
      rank: "Caporal",
      tqeCertified: true,
      tqeExpiryDate: new Date('2026-03-15')
    });

    const officer5 = this.createOfficer({
      firstName: "Marc-Antoine",
      lastName: "Tremblay",
      matricule: "SPVQ-12589",
      department: "SPVQ",
      division: "Secteur Centre",
      rank: "Sergent",
      tqeCertified: false,
      tqeExpiryDate: null
    });

    const officer6 = this.createOfficer({
      firstName: "Isabelle",
      lastName: "Morin",
      matricule: "SPVM-67823",
      department: "SPVM",
      division: "Poste 1",
      rank: "Lieutenant",
      tqeCertified: true,
      tqeExpiryDate: new Date('2025-08-20')
    });

    const officer7 = this.createOfficer({
      firstName: "David",
      lastName: "Côté",
      matricule: "SQ-98754",
      department: "Sûreté du Québec",
      division: "Autoroutes",
      rank: "Agent",
      tqeCertified: true,
      tqeExpiryDate: new Date('2024-11-30') // Expired
    });

    const officer8 = this.createOfficer({
      firstName: "Caroline",
      lastName: "Bouchard",
      matricule: "SPVL-45632",
      department: "SPVL",
      division: "Patrouille",
      rank: "Agent patrouilleur",
      tqeCertified: false,
      tqeExpiryDate: null
    });

    const officer9 = this.createOfficer({
      firstName: "François",
      lastName: "Deschamps",
      matricule: "SPVM-78412",
      department: "SPVM",
      division: "Poste 55",
      rank: "Capitaine",
      tqeCertified: true,
      tqeExpiryDate: new Date('2026-01-10')
    });

    const officer10 = this.createOfficer({
      firstName: "Julie",
      lastName: "Lavoie",
      matricule: "SQ-36985",
      department: "Sûreté du Québec",
      division: "Crimes économiques",
      rank: "Sergent détective",
      tqeCertified: false,
      tqeExpiryDate: null
    });

    const officer11 = this.createOfficer({
      firstName: "Martin",
      lastName: "Leblanc",
      matricule: "GRC-14785",
      department: "GRC",
      division: "Division H",
      rank: "Sergent",
      tqeCertified: true,
      tqeExpiryDate: new Date('2025-06-18')
    });

    const officer12 = this.createOfficer({
      firstName: "Nathalie",
      lastName: "Roy",
      matricule: "SPVG-95123",
      department: "SPVG",
      division: "Sécurité publique",
      rank: "Agent",
      tqeCertified: true,
      tqeExpiryDate: new Date('2025-04-22')
    });

    // Nouvel agent avec dossier complet
    const officer13 = this.createOfficer({
      firstName: "Alexandre",
      lastName: "Bergeron",
      matricule: "SPVM-84567",
      department: "SPVM",
      division: "Poste 12",
      rank: "Agent patrouilleur",
      tqeCertified: true,
      tqeExpiryDate: new Date('2025-09-15')
    });

    // Add sample cases for various officers
    this.createCase({
      officerId: 1,
      title: "R. c. Martin, Pierre-Alexandre",
      caseNumber: "500-01-123456-789",
      court: "Cour du Québec, Montréal",
      date: new Date("2024-03-15"),
      status: "Terminé",
      documentPath: null,
      assignedLawyer: "Me. Sophie Lavoie",
      lawyerFirm: "Lavoie & Associés"
    });

    this.createCase({
      officerId: 2,
      title: "R. c. Tremblay, Sophie",
      caseNumber: "200-01-987654-321",
      court: "Cour supérieure du Québec",
      date: new Date("2024-05-22"),
      status: "En cours",
      documentPath: null,
      assignedLawyer: "Me. Jean-François Dubois",
      lawyerFirm: "Cabinet Dubois-Martin"
    });

    this.createCase({
      officerId: 4,
      title: "R. c. Lapointe, Michel",
      caseNumber: "400-73-000123-24",
      court: "Cour du Québec, Québec",
      date: new Date("2024-01-18"),
      status: "Terminé",
      documentPath: null
    });

    this.createCase({
      officerId: 6,
      title: "R. c. Dubé, Caroline",
      caseNumber: "500-01-789456-24",
      court: "Cour municipale de Montréal",
      date: new Date("2024-06-10"),
      status: "En cours",
      documentPath: null
    });

    this.createCase({
      officerId: 9,
      title: "R. c. Girard, François",
      caseNumber: "500-01-456789-24",
      court: "Cour du Québec, Montréal",
      date: new Date("2024-04-05"),
      status: "Reporté",
      documentPath: null
    });

    // Cas pour le nouvel agent Alexandre Bergeron
    this.createCase({
      officerId: 13,
      title: "R. c. Pelletier, Daniel",
      caseNumber: "500-01-234567-25",
      court: "Cour municipale de Montréal",
      date: new Date("2025-01-15"),
      status: "En cours",
      documentPath: null,
      allegedViolations: ["Conduite avec facultés affaiblies", "Refus de fournir un échantillon"],
      assignedLawyer: "Me. Sophie Lalonde",
      lawyerFirm: "Lalonde & Associés"
    });

    // Add sample comments for various officers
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

    this.createComment({
      officerId: 4,
      authorName: "Me. Pierre Lafleur",
      content: "Excellent travail d'investigation. Preuves bien documentées.",
      severity: "info",
      caseId: 3
    });

    this.createComment({
      officerId: 6,
      authorName: "Me. Sylvie Michaud",
      content: "Procédure d'arrestation respectée. Témoignage crédible.",
      severity: "info",
      caseId: 4
    });

    this.createComment({
      officerId: 7,
      authorName: "Me. Robert Gagnon",
      content: "Certification TQE expirée au moment de l'arrestation. Impact sur la validité des preuves.",
      severity: "serious",
      caseId: null
    });

    this.createComment({
      officerId: 9,
      authorName: "Me. Anne Dupuis",
      content: "Leadership exemplaire lors de l'opération. Coordination efficace.",
      severity: "info",
      caseId: 5
    });

    this.createComment({
      officerId: 3,
      authorName: "Me. Claude Beaulieu",
      content: "Attention requise: certification TQE expirée depuis juin 2024.",
      severity: "serious",
      caseId: null
    });

    this.createComment({
      officerId: 11,
      authorName: "Me. Francine Dubois",
      content: "Collaboration inter-organisationnelle remarquable. Professionnel exemplaire.",
      severity: "info",
      caseId: null
    });

    // Commentaires pour le nouvel agent Alexandre Bergeron
    this.createComment({
      officerId: 13,
      authorName: "Me. Sophie Lalonde",
      content: "Première arrestation documentée. Agent méticuleux dans l'application des procédures d'alcootest.",
      severity: "info",
      caseId: 7 // Le cas de R. c. Pelletier, Daniel
    });

    this.createComment({
      officerId: 13,
      authorName: "Me. Sophie Lalonde",
      content: "Certification TQE valide et à jour. Procédure d'administration de l'alcootest conforme aux normes.",
      severity: "info",
      caseId: 7
    });

    // NOUVEAU: Agent et dossier récents pour les mises à jour - ID 14
    const newOfficerId = 14;
    const officer14: Officer = {
      id: newOfficerId,
      firstName: "Étienne",
      lastName: "Moreau", 
      matricule: "SPVM-97823",
      department: "SPVM",
      division: "Poste 16",
      rank: "Agent",
      tqeCertified: true,
      tqeExpiryDate: new Date('2026-01-10'),
      createdAt: new Date()
    };
    this.officers.set(newOfficerId, officer14);
    this.currentOfficerId = Math.max(this.currentOfficerId, newOfficerId + 1);

    // Nouveau dossier très récent - ID 8
    const newCaseId = 8;
    const case8: Case = {
      id: newCaseId,
      title: "R. c. Lemieux, Patricia",
      officerId: newOfficerId,
      status: "En cours",
      date: new Date(),
      caseNumber: "500-01-123789-256",
      court: "Cour municipale de Montréal",
      allegedViolations: ["Code de la sécurité routière - Art. 253", "Refus d'obtempérer"],
      assignedLawyer: "Me. Carole Thibault",
      lawyerFirm: "Thibault & Associés",
      verdict: null,
      documentPath: null,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.cases.set(newCaseId, case8);
    this.currentCaseId = Math.max(this.currentCaseId, newCaseId + 1);

    // Commentaires pour le nouvel agent
    this.createComment({
      officerId: newOfficerId,
      authorName: "Me. Carole Thibault",
      content: "Premier contact avec cet agent. Intervention professionnelle lors de l'arrestation. Procédures respectées.",
      severity: "info",
      caseId: newCaseId
    });

    this.createComment({
      officerId: newOfficerId,
      authorName: "Me. Carole Thibault", 
      content: "Agent coopératif durant l'interrogatoire. Témoignage cohérent et détaillé. Bonne maîtrise des procédures.",
      severity: "info",
      caseId: newCaseId
    });

    // Add sample documents for testing PDF functionality
    this.createDocument({
      caseId: 1, // R. c. Martin, Pierre-Alexandre
      filename: "test-document.pdf",
      originalName: "Témoignage_Agent_Martin.pdf",
      mimeType: "application/pdf",
      size: 601
    });

    this.createDocument({
      caseId: 1, // Additional document for case 1
      filename: "rapport-arrestation.pdf",
      originalName: "Rapport_Arrestation_Martin.pdf",
      mimeType: "application/pdf",
      size: 488
    });

    this.createDocument({
      caseId: 2, // R. c. Tremblay, Sophie  
      filename: "temoignage-policier.pdf",
      originalName: "Témoignage_Policier_Tremblay.pdf",
      mimeType: "application/pdf",
      size: 520
    });

    this.createDocument({
      caseId: 2, // Additional document for case 2
      filename: "test-document-2.pdf",
      originalName: "Rapport_Intervention_Tremblay.pdf",
      mimeType: "application/pdf",
      size: 28
    });

    this.createDocument({
      caseId: 3, // R. c. Leblanc, Marc
      filename: "fouille-illegale-rapport.pdf",
      originalName: "Rapport_Fouille_Illegale_Leblanc.pdf",
      mimeType: "application/pdf",
      size: 525
    });

    // Add sample verification requests
    this.createVerificationRequest({
      lawyerId: null,
      barreauNumber: "12345-QC",
      firstName: "Marie",
      lastName: "Tremblay", 
      email: "marie.tremblay@avocat.ca",
      specialization: "Droit criminel",
      yearsOfExperience: 8,
      status: "pending",
    });

    this.createVerificationRequest({
      lawyerId: null,
      barreauNumber: "67890-QC",
      firstName: "Pierre",
      lastName: "Leblanc",
      email: "pierre.leblanc@droit.ca", 
      specialization: "Droit pénal et criminel",
      yearsOfExperience: 12,
      status: "pending",
    });

    this.createVerificationRequest({
      lawyerId: null,
      barreauNumber: "11111-QC",
      firstName: "Sophie",
      lastName: "Martin",
      email: "sophie.martin@legal.ca",
      specialization: "Défense criminelle",
      yearsOfExperience: 5,
      status: "approved",
      reviewedAt: new Date("2024-11-15"),
      reviewedBy: 1,
      notes: "Vérification réussie. Avocat en règle avec le Barreau.",
    });
  }

  private createVerificationRequest(insertRequest: any): any {
    const request = {
      id: this.currentVerificationRequestId++,
      ...insertRequest,
      submittedAt: new Date(),
      reviewedAt: insertRequest.status !== "pending" ? (insertRequest as any).reviewedAt || new Date() : null,
      reviewedBy: insertRequest.status !== "pending" ? (insertRequest as any).reviewedBy || null : null,
      notes: (insertRequest as any).notes || null,
    };

    this.verificationRequests.set(request.id, request);
    return request;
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

  async findSimilarOfficers(firstName: string, lastName: string, matricule?: string): Promise<Officer[]> {
    const officers = Array.from(this.officers.values());
    const similarities: Array<{officer: Officer, score: number}> = [];

    for (const officer of officers) {
      let score = 0;
      
      // Exact matricule match (highest priority)
      if (matricule && officer.matricule === matricule) {
        score += 100;
      }
      
      // Name similarity scoring
      const firstNameSimilarity = this.calculateNameSimilarity(firstName.toLowerCase(), officer.firstName.toLowerCase());
      const lastNameSimilarity = this.calculateNameSimilarity(lastName.toLowerCase(), officer.lastName.toLowerCase());
      
      score += (firstNameSimilarity * 20) + (lastNameSimilarity * 20);
      
      // Partial matricule match
      if (matricule && officer.matricule.includes(matricule)) {
        score += 10;
      }
      
      // Only consider officers with a reasonable similarity score
      if (score >= 15) {
        similarities.push({ officer, score });
      }
    }

    // Sort by similarity score (highest first) and return officers
    return similarities
      .sort((a, b) => b.score - a.score)
      .map(item => item.officer);
  }

  private calculateNameSimilarity(name1: string, name2: string): number {
    // Simple similarity calculation (can be enhanced with Levenshtein distance)
    if (name1 === name2) return 1.0;
    if (name1.includes(name2) || name2.includes(name1)) return 0.8;
    
    // Check for common prefixes/suffixes
    const minLength = Math.min(name1.length, name2.length);
    let commonChars = 0;
    
    for (let i = 0; i < minLength; i++) {
      if (name1[i] === name2[i]) commonChars++;
      else break;
    }
    
    return commonChars / Math.max(name1.length, name2.length);
  }

  async mergeOfficers(keepId: number, duplicateId: number, user?: any): Promise<Officer | undefined> {
    const keepOfficer = this.officers.get(keepId);
    const duplicateOfficer = this.officers.get(duplicateId);
    
    if (!keepOfficer || !duplicateOfficer) {
      throw new Error("Officers not found for merging");
    }

    // Merge data: keep non-empty values from both officers
    const mergedData: Partial<Officer> = {
      ...keepOfficer,
      // Use duplicate data if keep officer has empty fields
      division: keepOfficer.division || duplicateOfficer.division,
      rank: keepOfficer.rank || duplicateOfficer.rank,
      tqeCertified: keepOfficer.tqeCertified || duplicateOfficer.tqeCertified,
      tqeExpiryDate: keepOfficer.tqeExpiryDate || duplicateOfficer.tqeExpiryDate,
    };

    // Update the officer to keep
    this.officers.set(keepId, { ...keepOfficer, ...mergedData });

    // Move all cases from duplicate to keep officer
    const duplicateCases = Array.from(this.cases.values()).filter(c => c.officerId === duplicateId);
    for (const caseItem of duplicateCases) {
      this.cases.set(caseItem.id, { ...caseItem, officerId: keepId });
    }

    // Move all comments from duplicate to keep officer
    const duplicateComments = Array.from(this.comments.values()).filter(c => c.officerId === duplicateId);
    for (const comment of duplicateComments) {
      this.comments.set(comment.id, { ...comment, officerId: keepId });
    }

    // Delete the duplicate officer
    this.officers.delete(duplicateId);

    // Create audit trail
    if (user) {
      await this.createComment({
        officerId: keepId,
        authorName: `${user.firstName} ${user.lastName}`,
        content: `Fusion de profils: Agent ${duplicateOfficer.firstName} ${duplicateOfficer.lastName} (ID: ${duplicateId}) fusionné avec ce profil.`,
        severity: "info"
      });
    }

    return this.officers.get(keepId);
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
    if (updateData.tqeExpiryDate !== undefined) {
      const oldDate = existingOfficer.tqeExpiryDate ? new Date(existingOfficer.tqeExpiryDate).toLocaleDateString('fr-CA') : 'N/A';
      const newDate = updateData.tqeExpiryDate ? new Date(updateData.tqeExpiryDate).toLocaleDateString('fr-CA') : 'N/A';
      
      // Only add to changes if the formatted dates are actually different
      if (oldDate !== newDate) {
        changes.push(`Expiration TQE: ${oldDate} → ${newDate}`);
      }
    }

    if (changes.length > 0) {
      const authorName = user ? `${user.firstName} ${user.lastName}` : "Système";
      const authorInfo = user ? ` (${user.barreauNumber})` : "";
      
      // Create audit log comment for the update
      await this.createComment({
        officerId: id,
        authorName,
        content: `Profil modifié par ${authorName}${authorInfo}: ${changes.join(', ')}`,
        severity: "info",
        caseId: null
      });

      // Create concise notifications for lawyers following this officer
      const officerName = `${updatedOfficer.firstName} ${updatedOfficer.lastName}`;
      const mainChange = changes[0]; // Only show the most important change
      
      await this.createNotificationsForFollowedOfficer(
        id,
        'profile_update',
        `${officerName} - Profil modifié`,
        `${mainChange} (par ${authorName})`,
        undefined
      );
    }

    return updatedOfficer;
  }

  async deleteOfficer(id: number, user?: any): Promise<Officer | undefined> {
    const existingOfficer = this.officers.get(id);
    if (!existingOfficer) {
      return undefined;
    }

    // Remove officer from officers map
    this.officers.delete(id);

    // Remove all cases associated with this officer
    const casesToDelete = Array.from(this.cases.values()).filter(
      caseItem => caseItem.officerId === id
    );
    casesToDelete.forEach(caseItem => {
      this.cases.delete(caseItem.id);
      
      // Remove all documents associated with deleted cases
      const documentsToDelete = Array.from(this.documents.values()).filter(
        doc => doc.caseId === caseItem.id
      );
      documentsToDelete.forEach(doc => {
        this.documents.delete(doc.id);
      });
    });

    // Remove all comments associated with this officer
    const commentsToDelete = Array.from(this.comments.values()).filter(
      comment => comment.officerId === id
    );
    commentsToDelete.forEach(comment => {
      this.comments.delete(comment.id);
    });

    // Remove all follows/favorites for this officer
    const followsToDelete = Array.from(this.followedOfficers.values()).filter(
      follow => follow.officerId === id
    );
    followsToDelete.forEach(follow => {
      this.followedOfficers.delete(follow.id);
    });

    // Remove all notifications for this officer
    const notificationsToDelete = Array.from(this.notifications.values()).filter(
      notification => notification.officerId === id
    );
    notificationsToDelete.forEach(notification => {
      this.notifications.delete(notification.id);
    });

    // Create audit log
    const authorName = user ? `${user.firstName} ${user.lastName}` : "Système";
    const authorInfo = user ? ` (${user.barreauNumber})` : "";
    const officerName = `${existingOfficer.firstName} ${existingOfficer.lastName}`;
    
    console.log(`Officer deleted: ${officerName} (ID: ${id}) by ${authorName}${authorInfo}`);
    console.log(`Associated data deleted: ${casesToDelete.length} cases, ${commentsToDelete.length} comments, ${followsToDelete.length} follows, ${notificationsToDelete.length} notifications`);

    return existingOfficer;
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
      updatedAt: new Date(),
      documentPath: insertCase.documentPath || null,
      verdict: insertCase.verdict || null,
      allegedViolations: insertCase.allegedViolations || null,
      assignedLawyer: insertCase.assignedLawyer || null,
      lawyerFirm: insertCase.lawyerFirm || null
    };
    this.cases.set(id, caseItem);

    // Create notifications for lawyers following this officer
    const officer = this.officers.get(caseItem.officerId);
    if (officer) {
      const officerName = `${officer.firstName} ${officer.lastName}`;
      await this.createNotificationsForFollowedOfficer(
        caseItem.officerId,
        'case',
        `${officerName} - Nouveau dossier`,
        `${caseItem.title} (${caseItem.court})`,
        caseItem.id
      );
    }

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

      // Create notifications for lawyers following this officer
      const officer = this.officers.get(existingCase.officerId);
      if (officer) {
        const officerName = `${officer.firstName} ${officer.lastName}`;
        const mainChange = changes[0]; // Only show main change
        await this.createNotificationsForFollowedOfficer(
          existingCase.officerId,
          'case',
          `${officerName} - Dossier modifié`,
          mainChange,
          updatedCase.id
        );
      }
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

    // Create notifications for lawyers following this officer (only for user comments, not system-generated audit logs)
    const isSystemAuditLog = comment.content.includes('Profil modifié par') || comment.content.includes('Dossier') && comment.severity === 'info';
    
    if (!isSystemAuditLog) {
      const officer = this.officers.get(comment.officerId);
      if (officer) {
        const officerName = `${officer.firstName} ${officer.lastName}`;
        // Create concise notification based on comment type
        let notificationTitle = `${officerName} - Nouveau commentaire`;
        let notificationContent = comment.content.length > 60 ? 
          comment.content.substring(0, 60) + '...' : 
          comment.content;
        
        if (comment.severity === 'high') {
          notificationTitle = `${officerName} - ⚠️ Critique`;
        } else if (comment.severity === 'medium') {
          notificationTitle = `${officerName} - ⚡ Important`;
        }
        
        await this.createNotificationsForFollowedOfficer(
          comment.officerId,
          'comment',
          notificationTitle,
          notificationContent,
          comment.id
        );
      }
    }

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

  async deleteDocument(id: number): Promise<void> {
    this.documents.delete(id);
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

  async getVerificationRequests(): Promise<any[]> {
    return Array.from(this.verificationRequests.values())
      .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());
  }

  async updateVerificationRequest(id: number, action: any, reviewerId: number): Promise<any> {
    const request = this.verificationRequests.get(id);
    if (!request) return undefined;

    const updatedRequest = {
      ...request,
      status: action.action === "approve" ? "approved" : "rejected",
      reviewedAt: new Date(),
      reviewedBy: reviewerId,
      notes: action.notes || null,
    };

    this.verificationRequests.set(id, updatedRequest);

    // If approved, create or update the lawyer record
    if (action.action === "approve") {
      const existingLawyer = Array.from(this.lawyers.values())
        .find(l => l.email === request.email);

      if (existingLawyer) {
        const updatedLawyer = {
          ...existingLawyer,
          isVerified: true,
          isActive: true,
        };
        this.lawyers.set(existingLawyer.id, updatedLawyer);
      }
    }

    return updatedRequest;
  }

  async getAllLawyers(): Promise<any[]> {
    const lawyers = Array.from(this.lawyers.values());
    
    // Détecter et fusionner les doublons
    const uniqueLawyers = new Map<string, any>();
    const duplicates = [];
    
    for (const lawyer of lawyers) {
      const key = `${lawyer.firstName.toLowerCase()}_${lawyer.lastName.toLowerCase()}_${lawyer.barreauNumber}`;
      
      if (uniqueLawyers.has(key)) {
        // C'est un doublon
        const existing = uniqueLawyers.get(key);
        duplicates.push({
          duplicate: lawyer,
          original: existing
        });
        
        // Garder le plus récent ou le plus complet
        if (lawyer.isVerified && !existing.isVerified) {
          uniqueLawyers.set(key, lawyer);
        } else if (lawyer.createdAt > existing.createdAt && lawyer.isActive) {
          uniqueLawyers.set(key, lawyer);
        }
      } else {
        uniqueLawyers.set(key, lawyer);
      }
    }
    
    // Log les doublons détectés
    if (duplicates.length > 0) {
      console.log(`Doublons détectés: ${duplicates.length} avocats en double`);
      duplicates.forEach(({ duplicate, original }) => {
        console.log(`Doublon: ${duplicate.firstName} ${duplicate.lastName} (${duplicate.email}) - Original: ${original.email}`);
      });
    }
    
    return Array.from(uniqueLawyers.values())
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async updateLawyerStatus(id: number, isActive: boolean): Promise<any> {
    const lawyer = this.lawyers.get(id);
    if (!lawyer) return undefined;

    const updatedLawyer = {
      ...lawyer,
      isActive,
    };

    this.lawyers.set(id, updatedLawyer);
    return updatedLawyer;
  }

  async getRecentActivities(limit: number = 20): Promise<any[]> {
    const activities: any[] = [];

    // Get all comments, cases, and officers with timestamps
    const allComments = Array.from(this.comments.values())
      .filter(comment => comment.createdAt)
      .map(comment => ({ ...comment, type: 'comment', timestamp: comment.createdAt }));

    const allCases = Array.from(this.cases.values())
      .filter(caseItem => caseItem.createdAt)
      .map(caseItem => ({ ...caseItem, type: 'case', timestamp: caseItem.createdAt }));

    const allOfficers = Array.from(this.officers.values())
      .filter(officer => officer.createdAt)
      .map(officer => ({ ...officer, type: 'officer', timestamp: officer.createdAt }));

    // Combine and sort all activities by timestamp
    const allItems = [...allComments, ...allCases, ...allOfficers]
      .sort((a, b) => new Date(b.timestamp!).getTime() - new Date(a.timestamp!).getTime())
      .slice(0, limit);

    // Process each item to create activity records
    for (const item of allItems) {
      if (item.type === 'comment') {
        const officer = await this.getOfficer((item as any).officerId);
        const officerName = officer ? `${officer.firstName} ${officer.lastName}` : 'Agent inconnu';
        
        let activityType = 'comment';
        if ((item as any).content.includes('Profil créé') || (item as any).content.includes('Profil modifié')) {
          activityType = 'profile_update';
        } else if ((item as any).content.includes('Dossier') && ((item as any).content.includes('créé') || (item as any).content.includes('modifié'))) {
          activityType = 'case_update';
        }

        activities.push({
          id: `comment_${item.id}`,
          type: activityType,
          title: (item as any).content,
          content: (item as any).content,
          authorName: (item as any).authorName,
          officerName,
          officerId: (item as any).officerId,
          caseId: (item as any).caseId,
          date: item.timestamp,
          severity: (item as any).severity
        });
      } else if (item.type === 'case') {
        const officer = await this.getOfficer((item as any).officerId);
        const officerName = officer ? `${officer.firstName} ${officer.lastName}` : 'Agent inconnu';

        activities.push({
          id: `case_${item.id}`,
          type: 'case',
          title: `Nouveau dossier: ${(item as any).title}`,
          content: `Dossier ${(item as any).caseNumber} créé pour l'agent ${officerName}`,
          authorName: 'Système',
          officerName,
          officerId: (item as any).officerId,
          caseId: item.id,
          date: item.timestamp,
          severity: 'medium'
        });
      } else if (item.type === 'officer') {
        activities.push({
          id: `officer_${item.id}`,
          type: 'officer',
          title: `Nouvel agent: ${(item as any).firstName} ${(item as any).lastName}`,
          content: `Agent ${(item as any).matricule} ajouté au système`,
          authorName: 'Système',
          officerName: `${(item as any).firstName} ${(item as any).lastName}`,
          officerId: item.id,
          caseId: null,
          date: item.timestamp,
          severity: 'low'
        });
      }
    }

    console.log(`[DEBUG] Found ${activities.length} total activities`);
    return activities;
  }

  async followOfficer(lawyerId: number, officerId: number, notes?: string): Promise<any> {
    const officer = this.officers.get(officerId);
    if (!officer) {
      throw new Error("Agent non trouvé");
    }

    const followId = this.currentFollowId++;
    const follow = {
      id: followId,
      lawyerId,
      officerId,
      officerName: `${officer.firstName} ${officer.lastName}`,
      department: officer.department,
      notes,
      totalCases: 0,
      recentActivity: "Aucune activité",
      createdAt: new Date()
    };

    this.followedOfficers.set(followId, follow);
    return follow;
  }

  async unfollowOfficer(lawyerId: number, officerId: number): Promise<void> {
    const entries = Array.from(this.followedOfficers.entries());
    for (const [id, follow] of entries) {
      if (follow.lawyerId === lawyerId && follow.officerId === officerId) {
        this.followedOfficers.delete(id);
        break;
      }
    }
  }

  async getFollowedOfficers(lawyerId: number): Promise<any[]> {
    return Array.from(this.followedOfficers.values())
      .filter(follow => follow.lawyerId === lawyerId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async updateLawyerPassword(id: number, hashedPassword: string): Promise<any> {
    const lawyer = this.lawyers.get(id);
    if (!lawyer) {
      return null;
    }
    
    lawyer.password = hashedPassword;
    lawyer.updatedAt = new Date();
    this.lawyers.set(id, lawyer);
    
    return lawyer;
  }

  // Notifications system implementation
  async createNotification(insertNotification: InsertNotification): Promise<Notification> {
    const notificationId = this.currentNotificationId++;
    const notification: Notification = {
      id: notificationId,
      lawyerId: insertNotification.lawyerId,
      officerId: insertNotification.officerId,
      type: insertNotification.type,
      title: insertNotification.title,
      message: insertNotification.message,
      relatedId: insertNotification.relatedId || null,
      isRead: false,
      createdAt: new Date(),
    };

    this.notifications.set(notificationId, notification);
    return notification;
  }

  async getNotifications(lawyerId: number, unreadOnly?: boolean): Promise<Notification[]> {
    return Array.from(this.notifications.values())
      .filter(notification => {
        if (notification.lawyerId !== lawyerId) return false;
        if (unreadOnly && notification.isRead) return false;
        return true;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async markNotificationAsRead(id: number): Promise<void> {
    const notification = this.notifications.get(id);
    if (notification) {
      notification.isRead = true;
      this.notifications.set(id, notification);
    }
  }

  async markAllNotificationsAsRead(lawyerId: number): Promise<void> {
    const entries = Array.from(this.notifications.entries());
    for (const [id, notification] of entries) {
      if (notification.lawyerId === lawyerId && !notification.isRead) {
        notification.isRead = true;
        this.notifications.set(id, notification);
      }
    }
  }

  async getUnreadNotificationCount(lawyerId: number): Promise<number> {
    return Array.from(this.notifications.values())
      .filter(notification => notification.lawyerId === lawyerId && !notification.isRead)
      .length;
  }

  async saveLogoutFeedback(feedback: any): Promise<any> {
    const logoutFeedback = {
      id: this.currentLogoutFeedbackId++,
      ...feedback,
      createdAt: new Date()
    };
    
    this.logoutFeedback.set(logoutFeedback.id, logoutFeedback);
    return logoutFeedback;
  }

  async getLogoutFeedback(): Promise<any[]> {
    return Array.from(this.logoutFeedback.values())
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async deleteLogoutFeedback(id: number): Promise<void> {
    this.logoutFeedback.delete(id);
  }

  // Helper method to create notifications for followed officers
  private async createNotificationsForFollowedOfficer(
    officerId: number,
    type: 'comment' | 'case' | 'profile_update',
    title: string,
    message: string,
    relatedId?: number
  ): Promise<void> {
    // Get all lawyers following this officer
    const followingLawyers = Array.from(this.followedOfficers.values())
      .filter(follow => follow.officerId === officerId);

    // Create notification for each following lawyer
    for (const follow of followingLawyers) {
      await this.createNotification({
        lawyerId: follow.lawyerId,
        officerId,
        type,
        title,
        message,
        relatedId,
        isRead: false,
      });
    }
  }
}

export const storage = new MemStorage();
