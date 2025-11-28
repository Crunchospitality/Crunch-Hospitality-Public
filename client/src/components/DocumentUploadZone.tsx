import { useState, useRef } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Upload, FileText, X, Plus, Image } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface DocumentUploadZoneProps {
  title: string;
  description: string;
  acceptedFormats?: string;
  files: File[];
  onFilesChange: (files: File[]) => void;
}

export default function DocumentUploadZone({ 
  title, 
  description, 
  acceptedFormats = "PDF, JPG, PNG",
  files,
  onFilesChange
}: DocumentUploadZoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const addMoreInputRef = useRef<HTMLInputElement>(null);

  const addFiles = (newFiles: FileList | null) => {
    if (!newFiles || newFiles.length === 0) return;
    
    const filesArray = Array.from(newFiles);
    const updatedFiles = [...files, ...filesArray];
    onFilesChange(updatedFiles);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    addFiles(e.target.files);
    if (e.target) {
      e.target.value = '';
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    addFiles(e.dataTransfer.files);
  };

  const handleRemove = (index: number) => {
    const updatedFiles = files.filter((_, i) => i !== index);
    onFilesChange(updatedFiles);
  };

  const handleRemoveAll = () => {
    onFilesChange([]);
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const isImageFile = (file: File) => {
    return file.type.startsWith('image/');
  };

  return (
    <Card className="p-6 bg-[#1a1a1a] border-[#2a2a2a] rounded-xl">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-base text-white" data-testid="text-upload-title">{title}</h3>
          <p className="text-sm text-[#9CA3AF] mt-1">{description}</p>
        </div>
        {files.length > 0 && (
          <Badge variant="secondary" className="bg-[#0EA5E9]/20 text-[#0EA5E9] border-0">
            {files.length} {files.length === 1 ? 'page' : 'pages'}
          </Badge>
        )}
      </div>

      {files.length === 0 ? (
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
          <p className="text-sm font-medium text-white mb-1">Tap to upload or take photo</p>
          <p className="text-xs text-[#6B7280] mb-2">{acceptedFormats} accepted</p>
          <p className="text-xs text-[#0EA5E9]">Multiple pages supported</p>
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            accept=".pdf,.jpg,.jpeg,.png,image/*"
            capture="environment"
            onChange={handleFileChange}
            data-testid="input-file-upload"
          />
        </label>
      ) : (
        <div className="space-y-3">
          {files.map((file, index) => (
            <div 
              key={`${file.name}-${file.size}-${index}`}
              className="border border-[#2a2a2a] rounded-xl p-3 flex items-center gap-3 bg-[#0a0a0a]" 
              data-testid={`container-uploaded-file-${index}`}
            >
              <div className="h-10 w-10 rounded-lg bg-[#0EA5E9]/10 flex items-center justify-center flex-shrink-0">
                {isImageFile(file) ? (
                  <Image className="h-5 w-5 text-[#0EA5E9]" />
                ) : (
                  <FileText className="h-5 w-5 text-[#0EA5E9]" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm text-white truncate" data-testid={`text-file-name-${index}`}>
                  {file.name.length > 25 ? `Page ${index + 1} - ${file.name.slice(-15)}` : file.name}
                </p>
                <p className="text-xs text-[#22C55E] mt-0.5">
                  {formatFileSize(file.size)}
                </p>
              </div>
              <Button
                size="icon"
                variant="ghost"
                className="text-[#6B7280] hover:text-white hover:bg-white/10 h-8 w-8"
                onClick={() => handleRemove(index)}
                data-testid={`button-remove-file-${index}`}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          ))}

          <div className="flex gap-2 pt-2">
            <label className="flex-1">
              <div 
                className="border-2 border-dashed border-[#3a3a3a] rounded-xl p-4 flex items-center justify-center gap-2 cursor-pointer hover:border-[#0EA5E9]/50 transition-colors"
                data-testid="button-add-more-files"
              >
                <Plus className="h-5 w-5 text-[#0EA5E9]" />
                <span className="text-sm font-medium text-[#0EA5E9]">Add more pages</span>
              </div>
              <input
                ref={addMoreInputRef}
                type="file"
                className="hidden"
                accept=".pdf,.jpg,.jpeg,.png,image/*"
                capture="environment"
                onChange={handleFileChange}
                data-testid="input-add-more-files"
              />
            </label>
            
            {files.length > 1 && (
              <Button
                variant="ghost"
                size="sm"
                className="text-[#6B7280] hover:text-red-400 hover:bg-red-400/10"
                onClick={handleRemoveAll}
                data-testid="button-remove-all-files"
              >
                Clear all
              </Button>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}
