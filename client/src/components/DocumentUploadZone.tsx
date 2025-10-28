import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Upload, FileText, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface DocumentUploadZoneProps {
  title: string;
  description: string;
  acceptedFormats?: string;
  onUpload: (files: FileList) => void;
}

export default function DocumentUploadZone({ 
  title, 
  description, 
  acceptedFormats = "PDF, JPG, PNG",
  onUpload 
}: DocumentUploadZoneProps) {
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setUploadedFile(e.target.files[0]);
      onUpload(e.target.files);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      setUploadedFile(e.dataTransfer.files[0]);
      onUpload(e.dataTransfer.files);
    }
  };

  const handleRemove = () => {
    setUploadedFile(null);
  };

  return (
    <Card className="p-6">
      <div className="mb-3">
        <h3 className="font-semibold text-base" data-testid="text-upload-title">{title}</h3>
        <p className="text-sm text-muted-foreground mt-1">{description}</p>
      </div>

      {!uploadedFile ? (
        <label
          className={`border-2 border-dashed rounded-md p-8 flex flex-col items-center justify-center cursor-pointer hover-elevate active-elevate-2 transition-colors ${
            isDragging ? "border-primary bg-primary/5" : "border-border"
          }`}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          data-testid="dropzone-upload"
        >
          <Upload className="h-12 w-12 text-muted-foreground mb-3" />
          <p className="text-sm font-medium mb-1">Tap to upload or drag and drop</p>
          <p className="text-xs text-muted-foreground">{acceptedFormats} accepted</p>
          <input
            type="file"
            className="hidden"
            accept=".pdf,.jpg,.jpeg,.png"
            onChange={handleFileChange}
            data-testid="input-file-upload"
          />
        </label>
      ) : (
        <div className="border border-border rounded-md p-4 flex items-center gap-3" data-testid="container-uploaded-file">
          <div className="h-12 w-12 rounded bg-primary/10 flex items-center justify-center flex-shrink-0">
            <FileText className="h-6 w-6 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-medium text-sm truncate" data-testid="text-file-name">{uploadedFile.name}</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {(uploadedFile.size / 1024).toFixed(1)} KB
            </p>
          </div>
          <Button
            size="icon"
            variant="ghost"
            onClick={handleRemove}
            data-testid="button-remove-file"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      )}
    </Card>
  );
}
