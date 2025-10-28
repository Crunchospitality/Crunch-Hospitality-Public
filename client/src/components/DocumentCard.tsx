import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileText, Download, Eye } from "lucide-react";

interface DocumentCardProps {
  title: string;
  category: string;
  lastUpdated?: string;
  onView: () => void;
  onDownload?: () => void;
}

export default function DocumentCard({ 
  title, 
  category, 
  lastUpdated,
  onView,
  onDownload 
}: DocumentCardProps) {
  return (
    <Card className="p-4 hover-elevate active-elevate-2">
      <div className="flex items-start gap-3">
        <div className="h-12 w-12 rounded bg-primary/10 flex items-center justify-center flex-shrink-0">
          <FileText className="h-6 w-6 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-medium text-sm truncate" data-testid="text-document-title">{title}</h3>
          <p className="text-xs text-muted-foreground mt-0.5">{category}</p>
          {lastUpdated && (
            <p className="text-xs text-muted-foreground mt-1">Updated {lastUpdated}</p>
          )}
          <div className="flex gap-2 mt-3">
            <Button 
              size="sm" 
              variant="outline" 
              onClick={onView}
              data-testid="button-view-document"
            >
              <Eye className="h-3.5 w-3.5 mr-1.5" />
              View
            </Button>
            {onDownload && (
              <Button 
                size="sm" 
                variant="ghost"
                onClick={onDownload}
                data-testid="button-download-document"
              >
                <Download className="h-3.5 w-3.5 mr-1.5" />
                Download
              </Button>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}
