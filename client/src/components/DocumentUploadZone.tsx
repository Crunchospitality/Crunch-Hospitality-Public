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
    <Card className="p-6 bg-[#1a1a1a] border-[#2a2a2a] rounded-xl">
      <div className="mb-3">
        <h3 className="font-semibold text-base text-white" data-testid="text-upload-title">{title}</h3>
        <p className="text-sm text-[#9CA3AF] mt-1">{description}</p>
      </div>

      {!uploadedFile ? (
        <label
          className={`border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center cursor-pointer transition-colors ${
            isDragging ? "border-[#0EA5E9] bg-[#0EA5E9]/5" : "border-[#3a3a3a] hover:border-[#0EA5E9]/50"
          }`}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          data-testid="dropzone-upload"
        >
          <Upload className="h-12 w-12 text-[#6B7280] mb-3" />
          <p className="text-sm font-medium text-white mb-1">Tap to upload or drag and drop</p>
          <p className="text-xs text-[#6B7280]">{acceptedFormats} accepted</p>
          <input
            type="file"
            className="hidden"
            accept=".pdf,.jpg,.jpeg,.png"
            onChange={handleFileChange}
            data-testid="input-file-upload"
          />
        </label>
      ) : (
        <div className="border border-[#2a2a2a] rounded-xl p-4 flex items-center gap-3 bg-[#0a0a0a]" data-testid="container-uploaded-file">
          <div className="h-12 w-12 rounded-lg bg-[#0EA5E9]/10 flex items-center justify-center flex-shrink-0">
            <FileText className="h-6 w-6 text-[#0EA5E9]" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-medium text-sm text-white truncate" data-testid="text-file-name">{uploadedFile.name}</p>
            <p className="text-xs text-[#22C55E] mt-0.5">
              {(uploadedFile.size / 1024).toFixed(1)} KB
            </p>
          </div>
          <Button
            size="icon"
            variant="ghost"
            className="text-[#6B7280] hover:text-white hover:bg-white/10"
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
