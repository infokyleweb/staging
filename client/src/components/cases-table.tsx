import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Eye, Edit, User, Calendar, Building2 } from "lucide-react";
import { formatDate } from "date-fns";
import { fr } from "date-fns/locale";

interface CaseItem {
  id: number;
  title: string;
  caseNumber: string;
  court: string;
  date: Date;
  status: string;
  assignedLawyer?: string;
  lawyerFirm?: string;
  allegedViolations?: string[];
  officer: {
    id: number;
    firstName: string;
    lastName: string;
    matricule: string;
    department: string;
  };
}

interface CasesTableProps {
  cases: CaseItem[];
  onViewCase: (caseItem: CaseItem) => void;
  onViewOfficer: (officerId: number) => void;
  isLoading: boolean;
}

export function CasesTable({ cases, onViewCase, onViewOfficer, isLoading }: CasesTableProps) {
  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-gray-200 rounded w-1/4"></div>
            <div className="space-y-2">
              <div className="h-4 bg-gray-200 rounded"></div>
              <div className="h-4 bg-gray-200 rounded w-5/6"></div>
              <div className="h-4 bg-gray-200 rounded w-4/6"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900">Dossiers Judiciaires</h3>
            <Badge variant="outline" className="text-xs">
              {cases.length} dossiers
            </Badge>
          </div>
        </div>
        
        <div className="space-y-4 p-4">
          {cases.map((caseItem) => (
            <Card key={caseItem.id} className="hover:shadow-md transition-shadow cursor-pointer">
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1 space-y-3">
                    {/* Case Title and Number */}
                    <div>
                      <h4 className="text-lg font-semibold text-gray-900">{caseItem.title}</h4>
                      <p className="text-sm text-gray-600">Dossier #{caseItem.caseNumber}</p>
                    </div>

                    {/* Case Details */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <div className="flex items-center space-x-2 text-sm text-gray-600">
                          <Building2 className="w-4 h-4" />
                          <span>{caseItem.court}</span>
                        </div>
                        <div className="flex items-center space-x-2 text-sm text-gray-600">
                          <Calendar className="w-4 h-4" />
                          <span>{formatDate(new Date(caseItem.date), "d MMMM yyyy", { locale: fr })}</span>
                        </div>
                      </div>

                      <div className="space-y-2">
                        {/* Officer Info */}
                        <div className="text-sm">
                          <span className="text-gray-500">Agent: </span>
                          <button
                            onClick={() => onViewOfficer(caseItem.officer.id)}
                            className="text-blue-600 hover:text-blue-800 font-medium hover:underline"
                          >
                            {caseItem.officer.firstName} {caseItem.officer.lastName}
                          </button>
                          <span className="text-gray-500 ml-2">({caseItem.officer.matricule})</span>
                        </div>

                        {/* Lawyer Info */}
                        {(caseItem.assignedLawyer || caseItem.lawyerFirm) && (
                          <div className="flex items-center space-x-2 text-sm text-blue-700 bg-blue-50 px-3 py-1 rounded-md">
                            <User className="w-4 h-4" />
                            <span className="font-medium">
                              {caseItem.assignedLawyer && caseItem.lawyerFirm 
                                ? `${caseItem.assignedLawyer} - ${caseItem.lawyerFirm}`
                                : caseItem.assignedLawyer || caseItem.lawyerFirm
                              }
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Violations */}
                    {caseItem.allegedViolations && caseItem.allegedViolations.length > 0 && (
                      <div className="mt-3 p-3 bg-red-50 rounded border border-red-200">
                        <div className="text-sm font-medium text-red-800 mb-2">Violations alléguées:</div>
                        <div className="flex flex-wrap gap-2">
                          {caseItem.allegedViolations.slice(0, 3).map((violation, index) => (
                            <span key={index} className="inline-flex items-center px-3 py-1 rounded-full text-xs bg-red-100 text-red-800 border border-red-300 font-medium">
                              {violation}
                            </span>
                          ))}
                          {caseItem.allegedViolations.length > 3 && (
                            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs bg-gray-100 text-gray-600 border">
                              +{caseItem.allegedViolations.length - 3} autres
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Status and Actions */}
                  <div className="flex flex-col items-end space-y-3">
                    <Badge 
                      variant={
                        caseItem.status === 'En cours' ? 'default' :
                        caseItem.status === 'Fermé' || caseItem.status === 'Terminé' ? 'secondary' :
                        'outline'
                      }
                    >
                      {caseItem.status}
                    </Badge>

                    <div className="flex space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onViewCase(caseItem)}
                      >
                        <Eye className="w-4 h-4 mr-2" />
                        Détails
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
        
        {cases.length === 0 && (
          <div className="px-6 py-8 text-center">
            <p className="text-gray-500">Aucun dossier trouvé avec les critères de recherche actuels.</p>
          </div>
        )}
      </div>
    </div>
  );
}