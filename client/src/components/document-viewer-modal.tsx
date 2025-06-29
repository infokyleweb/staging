import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Download, ZoomIn, ZoomOut, FileText } from "lucide-react";

interface DocumentViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  documentTitle?: string;
  documentId?: number;
}

export function DocumentViewerModal({ isOpen, onClose, documentTitle, documentId }: DocumentViewerModalProps) {
  const handleDownload = () => {
    if (documentId) {
      window.open(`/api/documents/${documentId}`, '_blank');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl h-[90vh] flex flex-col">
        <DialogHeader className="flex-shrink-0 pr-8">
          <div className="space-y-3">
            <div>
              <DialogTitle>Document judiciaire</DialogTitle>
              <p className="text-sm text-gray-600 mt-1">
                {documentTitle || "R. c. Martin, Pierre-Alexandre - Témoignage Agent"}
              </p>
            </div>
            <div className="flex items-center">
              <Button 
                variant="outline" 
                size="sm"
                onClick={handleDownload}
                className="text-blue-600 hover:text-blue-700 border-blue-200 hover:bg-blue-50"
              >
                <Download className="w-4 h-4 mr-2" />
                Télécharger PDF
              </Button>
            </div>
          </div>
        </DialogHeader>
        
        <div className="flex-1 bg-gray-100 rounded-lg flex items-center justify-center">
          <div className="text-center text-gray-500">
            <FileText className="w-16 h-16 mb-4 mx-auto" />
            <p className="text-lg font-medium">Visualiseur PDF</p>
            <p className="text-sm mb-4">Le document sera affiché ici avec PDF.js</p>
            <div className="space-x-2">
              <Button variant="outline" className="bg-legal-primary hover:bg-blue-700 text-white">
                <ZoomIn className="w-4 h-4 mr-1" />
                Zoom +
              </Button>
              <Button variant="outline" className="bg-gray-600 hover:bg-gray-700 text-white">
                <ZoomOut className="w-4 h-4 mr-1" />
                Zoom -
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
