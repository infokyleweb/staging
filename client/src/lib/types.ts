export interface OfficerWithStats {
  id: number;
  firstName: string;
  lastName: string;
  matricule: string;
  department: string;
  division?: string | null;
  rank?: string | null;
  tqeCertified?: boolean;
  tqeExpiryDate?: Date | null;
  createdAt: Date;
  totalCases: number;
  totalComments: number;
  lastActivity: Date | null;
}

export interface OfficerDetails extends OfficerWithStats {
  cases: Array<{
    id: number;
    title: string;
    caseNumber: string;
    court: string;
    date: Date;
    status: string;
    documentPath?: string | null;
    allegedViolations?: string[] | null;
  }>;
  comments: Array<{
    id: number;
    authorName: string;
    content: string;
    severity: string;
    createdAt: Date;
    caseId?: number | null;
  }>;
}

export interface SearchFilters {
  officerName?: string;
  matricule?: string;
  department?: string;
  period?: string;
  // Case search filters
  caseTitle?: string;
  caseNumber?: string;
  assignedLawyer?: string;
  court?: string;
  caseStatus?: string;
  officerInCase?: string;
}
