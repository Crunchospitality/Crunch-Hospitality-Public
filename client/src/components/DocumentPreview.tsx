import { useState, useEffect, useCallback } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { X, Download, ExternalLink, FileText, Maximize2, Loader2 } from "lucide-react";

interface DocumentPreviewProps {
  isOpen: boolean;
  onClose: () => void;
  document: {
    name: string;
    fileUrl: string | null;
    category?: string;
  } | null;
}

export default function DocumentPreview({ isOpen, onClose, document }: DocumentPreviewProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  // Handle browser back button - close dialog instead of navigating away
  useEffect(() => {
    if (isOpen) {
      // Push a state when dialog opens
      window.history.pushState({ documentPreview: true }, '');
      
      const handlePopState = (event: PopStateEvent) => {
        // Close the dialog when back is pressed
        onClose();
      };
      
      window.addEventListener('popstate', handlePopState);
      
      return () => {
        window.removeEventListener('popstate', handlePopState);
      };
    }
  }, [isOpen, onClose]);

  // Clean up history state when dialog closes via X button or other means
  const handleClose = useCallback(() => {
    // Go back in history to remove the state we pushed
    if (window.history.state?.documentPreview) {
      window.history.back();
    } else {
      onClose();
    }
  }, [onClose]);

  useEffect(() => {
    if (isOpen) {
      setIsLoading(true);
      setHasError(false);
    }
  }, [isOpen, document?.fileUrl]);

  if (!document || !document.fileUrl) return null;

  const fileUrl = document.fileUrl;
  const fileName = document.name.toLowerCase();
  const category = document.category?.toLowerCase() || '';
  
  // Check for image/video extensions first
  const isImage = /\.(jpg|jpeg|png|gif|webp|svg)$/i.test(fileName) || 
                  /\.(jpg|jpeg|png|gif|webp|svg)/i.test(fileUrl);
  const isVideo = /\.(mp4|webm|mov)$/i.test(fileName) || 
                  /\.(mp4|webm|mov)/i.test(fileUrl);
  
  // Detect PDF from name, URL, category, or default for non-image/video documents
  const isPdf = fileName.endsWith('.pdf') || 
                fileUrl.toLowerCase().includes('.pdf') ||
                category.includes('pdf') ||
                category.includes('catalog') ||
                category.includes('menu') ||
                category.includes('document') ||
                category.includes('price') ||
                category.includes('sell sheet') ||
                // Default to PDF for documents without clear image/video extension
                (!isImage && !isVideo);

  const canPreview = isPdf || isImage || isVideo;

  const getGoogleDocsViewerUrl = (url: string) => {
    return `https://docs.google.com/viewer?url=${encodeURIComponent(url)}&embedded=true`;
  };

  const getOfficeViewerUrl = (url: string) => {
    return `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(url)}`;
  };

  const handleOpenExternal = () => {
    window.open(fileUrl, '_blank', 'noopener,noreferrer');
  };

  const handleDownload = () => {
    window.open(fileUrl, '_blank', 'noopener,noreferrer');
  };

  const handleLoad = () => {
    setIsLoading(false);
    setHasError(false);
  };

  const handleError = () => {
    setIsLoading(false);
    setHasError(true);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="max-w-4xl w-[95vw] h-[90vh] p-0 bg-[#0a0a0a] border-[#2a2a2a] flex flex-col">
        <DialogHeader className="flex-shrink-0 px-4 py-3 border-b border-[#2a2a2a] flex flex-row items-center justify-between">
          <DialogTitle className="text-white text-lg truncate pr-4 flex-1">
            {document.name}
          </DialogTitle>
          <div className="flex items-center gap-2 flex-shrink-0">
            <Button
              variant="ghost"
              size="icon"
              onClick={handleOpenExternal}
              className="text-[#9CA3AF] hover:text-white"
              title="Open in new tab"
              data-testid="button-open-external"
            >
              <Maximize2 className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleDownload}
              className="text-[#9CA3AF] hover:text-white"
              title="Download"
              data-testid="button-download"
            >
              <Download className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleClose}
              className="text-[#9CA3AF] hover:text-white"
              data-testid="button-close-preview"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-hidden relative bg-[#1a1a1a]">
          {isLoading && canPreview && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0a0a0a] z-10">
              <Loader2 className="h-8 w-8 text-[#0EA5E9] animate-spin mb-3" />
              <div className="text-[#9CA3AF]">Loading preview...</div>
            </div>
          )}

          {hasError || !canPreview ? (
            <div className="flex flex-col items-center justify-center h-full p-8 text-center">
              <FileText className="h-16 w-16 text-[#6B7280] mb-4" />
              <h3 className="text-lg font-semibold text-white mb-2">
                Preview not available
              </h3>
              <p className="text-[#9CA3AF] mb-6 max-w-md">
                This file type cannot be previewed in the browser. You can open it in a new tab or download it.
              </p>
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  onClick={handleOpenExternal}
                  className="border-[#2a2a2a] text-white"
                  data-testid="button-open-new-tab"
                >
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Open in New Tab
                </Button>
                <Button
                  onClick={handleDownload}
                  className="bg-[#0EA5E9] hover:bg-[#0EA5E9]/80"
                  data-testid="button-download-file"
                >
                  <Download className="h-4 w-4 mr-2" />
                  Download
                </Button>
              </div>
            </div>
          ) : isPdf ? (
            <iframe
              src={getGoogleDocsViewerUrl(fileUrl)}
              className="w-full h-full border-0"
              title={document.name}
              onLoad={handleLoad}
              onError={handleError}
              allow="autoplay"
            />
          ) : isImage ? (
            <div className="w-full h-full flex items-center justify-center p-4 overflow-auto">
              <img
                src={fileUrl}
                alt={document.name}
                className="max-w-full max-h-full object-contain"
                onLoad={handleLoad}
                onError={handleError}
              />
            </div>
          ) : isVideo ? (
            <div className="w-full h-full flex items-center justify-center p-4">
              <video
                src={fileUrl}
                controls
                className="max-w-full max-h-full"
                onLoadedData={handleLoad}
                onError={handleError}
              >
                Your browser does not support the video tag.
              </video>
            </div>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
