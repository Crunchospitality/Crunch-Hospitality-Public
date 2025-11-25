import { Button } from "@/components/ui/button";
import { LucideIcon } from "lucide-react";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export default function EmptyState({ 
  icon: Icon, 
  title, 
  description, 
  actionLabel, 
  onAction 
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center p-8 text-center">
      <div className="h-16 w-16 rounded-full bg-[#1a1a1a] flex items-center justify-center mb-4">
        <Icon className="h-8 w-8 text-[#6B7280]" />
      </div>
      <h3 className="font-semibold text-base text-white mb-2" data-testid="text-empty-title">{title}</h3>
      <p className="text-sm text-[#9CA3AF] max-w-sm mb-6">{description}</p>
      {actionLabel && onAction && (
        <Button 
          onClick={onAction} 
          className="bg-[#0EA5E9] hover:bg-[#0EA5E9]/90 text-white"
          data-testid="button-empty-action"
        >
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
