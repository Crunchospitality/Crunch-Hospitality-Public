import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Building2, Calendar, ChevronRight } from "lucide-react";

interface AccountCardProps {
  accountName: string;
  accountType: string;
  lastVisit: string;
  onClick: () => void;
}

export default function AccountCard({ accountName, accountType, lastVisit, onClick }: AccountCardProps) {
  return (
    <Card 
      className="p-4 hover-elevate active-elevate-2 cursor-pointer" 
      onClick={onClick}
      data-testid={`card-account-${accountName.toLowerCase().replace(/\s+/g, '-')}`}
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary/10">
            <Building2 className="h-5 w-5 text-primary" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-base truncate" data-testid="text-account-name">
              {accountName}
            </h3>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant="secondary" className="text-xs" data-testid="badge-account-type">
                {accountType}
              </Badge>
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                {lastVisit}
              </span>
            </div>
          </div>
        </div>
        <ChevronRight className="h-5 w-5 text-muted-foreground flex-shrink-0" />
      </div>
    </Card>
  );
}
