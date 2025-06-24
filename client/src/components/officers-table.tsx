import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Eye, FileText, ArrowUpDown, List, Grid } from "lucide-react";
import { OfficerWithStats } from "@/lib/types";
import { formatDate } from "date-fns";
import { fr } from "date-fns/locale";
import { EditOfficerModal } from "./edit-officer-modal";

interface OfficersTableProps {
  officers: OfficerWithStats[];
  onViewOfficer: (officer: OfficerWithStats) => void;
  onViewDocuments: (officer: OfficerWithStats) => void;
  isLoading: boolean;
}

export function OfficersTable({ officers, onViewOfficer, onViewDocuments, isLoading }: OfficersTableProps) {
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
            <h3 className="text-lg font-semibold text-gray-900">Profils d'Agents</h3>
            <div className="flex items-center space-x-2">
              <Button variant="ghost" size="sm" className="text-legal-secondary hover:text-gray-900">
                <List className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="sm" className="text-legal-primary">
                <Grid className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100">
                  <div className="flex items-center">
                    Nom complet
                    <ArrowUpDown className="ml-1 w-3 h-3" />
                  </div>
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100">
                  <div className="flex items-center">
                    Matricule
                    <ArrowUpDown className="ml-1 w-3 h-3" />
                  </div>
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100">
                  <div className="flex items-center">
                    Corps de police
                    <ArrowUpDown className="ml-1 w-3 h-3" />
                  </div>
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  TQE
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100">
                  <div className="flex items-center">
                    Dossiers
                    <ArrowUpDown className="ml-1 w-3 h-3" />
                  </div>
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100">
                  <div className="flex items-center">
                    Commentaires
                    <ArrowUpDown className="ml-1 w-3 h-3" />
                  </div>
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Dernière activité
                </th>
                <th className="relative px-6 py-3">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {officers.map((officer) => (
                <tr 
                  key={officer.id}
                  className="hover:bg-gray-50 cursor-pointer" 
                  onClick={() => onViewOfficer(officer)}
                >
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">
                      {officer.lastName}, {officer.firstName}
                    </div>
                    <div className="text-sm text-gray-500">{officer.rank || "Agent"}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-sm font-mono text-gray-900">{officer.matricule}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-sm text-gray-900">{officer.department}</span>
                    {officer.division && (
                      <div className="text-xs text-gray-500">{officer.division}</div>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <Badge 
                      variant={officer.tqeCertified ? "default" : "secondary"}
                      className={`text-xs ${officer.tqeCertified ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-600"}`}
                    >
                      {officer.tqeCertified ? "Oui" : "Non"}
                    </Badge>
                    {officer.tqeCertified && officer.tqeExpiryDate && (
                      <div className="text-xs text-gray-500 mt-1">
                        Exp: {new Date(officer.tqeExpiryDate).toLocaleDateString('fr-CA')}
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <span className="text-sm font-medium text-gray-900">{officer.totalCases}</span>
                      <span className="text-xs text-gray-500 ml-1">dossiers</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <span className={`text-sm font-medium ${officer.totalComments > 5 ? 'text-legal-accent' : 'text-gray-900'}`}>
                        {officer.totalComments}
                      </span>
                      <span className="text-xs text-gray-500 ml-1">notes</span>
                      {officer.totalComments > 5 && (
                        <Badge variant="destructive" className="ml-2 text-xs">
                          Signalé
                        </Badge>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {officer.lastActivity 
                      ? formatDate(new Date(officer.lastActivity), 'd MMM yyyy', { locale: fr })
                      : 'N/A'
                    }
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={(e) => {
                        e.stopPropagation();
                        onViewOfficer(officer);
                      }}
                      className="text-legal-primary hover:text-blue-700 mr-3"
                    >
                      <Eye className="w-4 h-4" />
                    </Button>
                    <EditOfficerModal 
                      officer={officer}
                      trigger={
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          onClick={(e) => e.stopPropagation()}
                          className="text-blue-600 hover:text-blue-700 mr-2"
                        >
                          Modifier
                        </Button>
                      }
                    />
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        onViewDocuments(officer);
                      }}
                      className="text-legal-secondary hover:text-gray-700"
                    >
                      <FileText className="w-4 h-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        {officers.length === 0 && (
          <div className="px-6 py-8 text-center">
            <p className="text-gray-500">Aucun agent trouvé avec les critères de recherche actuels.</p>
          </div>
        )}
      </div>
    </div>
  );
}
