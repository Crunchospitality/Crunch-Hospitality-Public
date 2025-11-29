import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Building2, Calendar, ChevronRight, Clock, CheckCircle2 } from "lucide-react";

interface AccountCardProps {
  accountName: string;
  accountType: string;
  createdAt?: string;
  updatedAt?: string;
  completedVisitsCount?: number;
  onClick: () => void;
}

export default function AccountCard({ accountName, accountType, createdAt, updatedAt, completedVisitsCount, onClick }: AccountCardProps) {
  return (
    <Card 
      className="p-4 bg-[#1a1a1a] border-[#2a2a2a] hover:bg-[#222222] cursor-pointer rounded-xl transition-colors" 
      onClick={onClick}
      data-testid={`card-account-${accountName.toLowerCase().replace(/\s+/g, '-')}`}
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#0EA5E9]/10">
            <Building2 className="h-5 w-5 text-[#0EA5E9]" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-white text-base truncate" data-testid="text-account-name">
              {accountName}
            </h3>
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              <Badge className="bg-[#0EA5E9]/20 text-[#0EA5E9] text-xs border-0 hover:bg-[#0EA5E9]/30" data-testid="badge-account-type">
                {accountType}
              </Badge>
              {completedVisitsCount !== undefined && completedVisitsCount > 0 && (
                <Badge className="bg-[#22C55E]/20 text-[#22C55E] text-xs border-0 hover:bg-[#22C55E]/30" data-testid="badge-completed-visits">
                  <CheckCircle2 className="h-3 w-3 mr-1" />
                  {completedVisitsCount} completed
                </Badge>
              )}
              {createdAt && (
                <span className="text-xs text-[#9CA3AF] flex items-center gap-1" data-testid="text-created-date">
                  <Calendar className="h-3 w-3" />
                  Created {createdAt}
                </span>
              )}
              {updatedAt && (
                <span className="text-xs text-[#6B7280] flex items-center gap-1" data-testid="text-updated-date">
                  <Clock className="h-3 w-3" />
                  Updated {updatedAt}
                </span>
              )}
            </div>
          </div>
        </div>
        <ChevronRight className="h-5 w-5 text-[#0EA5E9] flex-shrink-0" />
      </div>
    </Card>
  );
}
