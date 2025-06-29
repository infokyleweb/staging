import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Download, FileText, ExternalLink, Eye } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import type { Document } from "@shared/schema";

interface DocumentViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  documentTitle?: string;
  documentId?: number;
  caseId?: number;
}

export function DocumentViewerModal({ isOpen, onClose, documentTitle, documentId, caseId }: DocumentViewerModalProps) {
  const [selectedDocId, setSelectedDocId] = useState<number | undefined>(documentId);

  // Fetch all documents for the case
  const { data: documents = [], isLoading } = useQuery<Document[]>({
    queryKey: ['/api/cases', caseId, 'documents'],
    enabled: !!caseId && isOpen,
  });

  // Debug logging
  console.log('DocumentViewerModal Debug:', {
    isOpen,
    caseId,
    isLoading,
    documents,
    documentsLength: documents?.length,
    documentsType: typeof documents
  });

  useEffect(() => {
    if (documentId) {
      setSelectedDocId(documentId);
    }
  }, [documentId]);

  const handleDownload = (docId: number) => {
    window.open(`/api/documents/${docId}/download`, '_blank');
  };

  const handleViewInNewTab = (docId: number) => {
    window.open(`/api/documents/${docId}/download`, '_blank');
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Documents du dossier</DialogTitle>
          <p className="text-sm text-gray-600 mt-1">
            {documentTitle ? documentTitle.split(' - ')[0] : "Documents juridiques"}
          </p>
        </DialogHeader>
        
        <div className="space-y-4">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="text-center text-gray-500">
                <FileText className="w-8 h-8 mb-2 mx-auto animate-pulse" />
                <p>Chargement des documents...</p>
              </div>
            </div>
          ) : Array.isArray(documents) && documents.length > 0 ? (
            <div className="space-y-3">
              <div className="text-sm text-gray-600 mb-4">
                {documents.length} document{documents.length > 1 ? 's' : ''} disponible{documents.length > 1 ? 's' : ''}
              </div>
              
              {documents.map((doc: any) => (
                <div key={doc.id} className="border border-gray-200 rounded-lg p-4 bg-white shadow-sm">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start space-x-3">
                      <div className="p-2 bg-red-50 rounded-lg">
                        <FileText className="w-5 h-5 text-red-600" />
                      </div>
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-900">{doc.originalName}</h4>
                        <div className="text-sm text-gray-500 mt-1">
                          <span>PDF • {(doc.size / 1024).toFixed(1)} KB</span>
                          {doc.createdAt && (
                            <span className="ml-2">
                              • Ajouté le {new Date(doc.createdAt).toLocaleDateString('fr-CA')}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => handleViewInNewTab(doc.id)}
                        className="text-blue-600 hover:text-blue-700 border-blue-200 hover:bg-blue-50"
                      >
                        <Eye className="w-4 h-4 mr-1" />
                        Visualiser
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => handleDownload(doc.id)}
                        className="text-gray-600 hover:text-gray-700 border-gray-200 hover:bg-gray-50"
                      >
                        <Download className="w-4 h-4 mr-1" />
                        Télécharger
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center justify-center py-8">
              <div className="text-center text-gray-500">
                <FileText className="w-16 h-16 mb-4 mx-auto" />
                <p className="text-lg font-medium">Aucun document</p>
                <p className="text-sm">Ce dossier ne contient aucun document PDF.</p>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
