import { FileText, FolderOpen, ExternalLink, Video, BookOpen, Presentation, DollarSign, FileImage, Sparkles, Clock, ChevronDown, ChevronUp, Gift, TrendingUp, Zap, ChevronRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import type { BrandDocument, Incentive, BrandPriority } from "@shared/schema";

interface WorkflowDocumentsResponse {
  preMeetingDocuments: BrandDocument[];
  pitchDocuments: BrandDocument[];
  followUpDocuments: BrandDocument[];
  brandPriorities?: BrandPriority[];
  incentivesPreMeeting?: Incentive[];
  incentivesMeeting?: Incentive[];
  incentivesPostMeeting?: Incentive[];
}

const categoryIcons: Record<string, typeof FileText> = {
  "Sell Sheet": FileText,
  "Pricing Sheet": DollarSign,
  "Brand Presentation": Presentation,
  "Recipe / Cocktail Menu": BookOpen,
  "Training Video": Video,
  "Training PDF": BookOpen,
  "Incentive Flyer": Sparkles,
  "POS Material": FileImage,
  "Brand Playbook": FolderOpen,
  "Seasonal Push": Clock,
  "Other": FileText,
};

const categoryColors: Record<string, string> = {
  "Sell Sheet": "bg-[#0EA5E9]/20 text-[#0EA5E9]",
  "Pricing Sheet": "bg-[#10B981]/20 text-[#10B981]",
  "Brand Presentation": "bg-[#8B5CF6]/20 text-[#8B5CF6]",
  "Recipe / Cocktail Menu": "bg-[#F59E0B]/20 text-[#F59E0B]",
  "Training Video": "bg-[#EC4899]/20 text-[#EC4899]",
  "Training PDF": "bg-[#6366F1]/20 text-[#6366F1]",
  "Incentive Flyer": "bg-[#F59E0B]/20 text-[#F59E0B]",
  "POS Material": "bg-[#14B8A6]/20 text-[#14B8A6]",
  "Brand Playbook": "bg-[#8B5CF6]/20 text-[#8B5CF6]",
  "Seasonal Push": "bg-[#F97316]/20 text-[#F97316]",
  "Other": "bg-[#6B7280]/20 text-[#6B7280]",
};

interface DocumentCardProps {
  doc: BrandDocument;
  compact?: boolean;
}

function DocumentCard({ doc, compact = false }: DocumentCardProps) {
  const CategoryIcon = categoryIcons[doc.category] || FileText;
  const colorClass = categoryColors[doc.category] || categoryColors["Other"];
  
  const documentUrl = doc.fileUrl || (doc as any).documentUrl;

  const handleClick = () => {
    if (documentUrl) {
      window.open(documentUrl, '_blank', 'noopener,noreferrer');
    }
  };

  if (compact) {
    return (
      <div
        onClick={handleClick}
        className="flex items-center gap-2 p-2 bg-[#0f0f0f] rounded-lg cursor-pointer hover:bg-[#1a1a1a] transition-colors group"
        data-testid={`doc-compact-${doc.id}`}
      >
        <div className={`h-7 w-7 rounded flex items-center justify-center flex-shrink-0 ${colorClass.split(' ')[0]}`}>
          <CategoryIcon className={`h-3.5 w-3.5 ${colorClass.split(' ')[1]}`} />
        </div>
        <p className="text-xs font-medium text-white truncate flex-1" data-testid="text-doc-name">
          {doc.name}
        </p>
        <ExternalLink className="h-3 w-3 text-[#6B7280] opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
      </div>
    );
  }

  return (
    <div
      onClick={handleClick}
      className="flex items-center gap-3 p-3 bg-[#0f0f0f] rounded-lg cursor-pointer hover:bg-[#1a1a1a] transition-colors group"
      data-testid={`doc-${doc.id}`}
    >
      <div className={`h-9 w-9 rounded-lg flex items-center justify-center flex-shrink-0 ${colorClass.split(' ')[0]}`}>
        <CategoryIcon className={`h-4 w-4 ${colorClass.split(' ')[1]}`} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-white truncate" data-testid="text-doc-name">
          {doc.name}
        </p>
        <div className="flex items-center gap-2 mt-1">
          <Badge variant="secondary" className={`text-[10px] px-2 py-0 h-5 ${colorClass}`}>
            {doc.category}
          </Badge>
          {doc.brandName && (
            <span className="text-[10px] text-[#6B7280]">{doc.brandName}</span>
          )}
        </div>
      </div>
      <ExternalLink className="h-4 w-4 text-[#6B7280] opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
    </div>
  );
}

interface DocumentSectionProps {
  title: string;
  subtitle?: string;
  documents: BrandDocument[];
  icon: typeof FileText;
  iconColorClass?: string;
  defaultOpen?: boolean;
  compact?: boolean;
  maxInitial?: number;
}

export function DocumentSection({ 
  title, 
  subtitle,
  documents, 
  icon: Icon, 
  iconColorClass = "text-[#0EA5E9]",
  defaultOpen = false,
  compact = false,
  maxInitial = 4,
}: DocumentSectionProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [showAll, setShowAll] = useState(false);

  if (documents.length === 0) return null;

  const displayDocs = showAll ? documents : documents.slice(0, maxInitial);
  const hasMore = documents.length > maxInitial;

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <Card className="bg-[#1a1a1a] border-[#2a2a2a] rounded-xl overflow-hidden">
        <CollapsibleTrigger asChild>
          <div className="flex items-center gap-3 p-4 cursor-pointer hover:bg-[#2a2a2a]/50 transition-colors">
            <div className="h-10 w-10 rounded-lg bg-[#0EA5E9]/10 flex items-center justify-center flex-shrink-0">
              <Icon className={`h-5 w-5 ${iconColorClass}`} />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-white text-sm">{title}</h3>
              {subtitle && <p className="text-xs text-[#6B7280]">{subtitle}</p>}
            </div>
            <Badge variant="secondary" className="bg-[#0EA5E9]/20 text-[#0EA5E9] text-xs">
              {documents.length}
            </Badge>
            {isOpen ? (
              <ChevronUp className="h-4 w-4 text-[#6B7280]" />
            ) : (
              <ChevronDown className="h-4 w-4 text-[#6B7280]" />
            )}
          </div>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <div className="px-4 pb-4 space-y-2">
            {displayDocs.map((doc) => (
              <DocumentCard key={doc.id} doc={doc} compact={compact} />
            ))}
            {hasMore && !showAll && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowAll(true)}
                className="w-full text-[#0EA5E9] hover:text-[#0EA5E9] hover:bg-[#0EA5E9]/10 text-xs"
              >
                Show {documents.length - maxInitial} more
              </Button>
            )}
          </div>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  );
}

interface PreMeetingDocumentsProps {
  visitId: string;
}

export function PreMeetingDocuments({ visitId }: PreMeetingDocumentsProps) {
  const { data, isLoading, isError } = useQuery<WorkflowDocumentsResponse>({
    queryKey: ['/api/visits', visitId, 'documents'],
    queryFn: async () => {
      const response = await fetch(`/api/visits/${visitId}/documents`, {
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to fetch documents");
      return response.json();
    },
    enabled: !!visitId,
    retry: 1,
    staleTime: 5 * 60 * 1000,
  });

  if (isLoading) {
    return (
      <Card className="bg-[#1a1a1a] border-[#2a2a2a] rounded-xl p-4">
        <div className="animate-pulse space-y-3">
          <div className="h-4 bg-[#2a2a2a] rounded w-1/3"></div>
          <div className="h-10 bg-[#2a2a2a] rounded"></div>
          <div className="h-10 bg-[#2a2a2a] rounded"></div>
        </div>
      </Card>
    );
  }

  if (isError) return null;

  const preMeetingDocs = data?.preMeetingDocuments || [];

  if (preMeetingDocs.length === 0) return null;

  return (
    <DocumentSection
      title="Pre-Meeting Prep"
      subtitle="Review before your meeting"
      documents={preMeetingDocs}
      icon={BookOpen}
      iconColorClass="text-[#8B5CF6]"
      defaultOpen={false}
      compact={false}
      maxInitial={4}
    />
  );
}

interface PitchDocumentsProps {
  visitId: string;
}

export function PitchDocuments({ visitId }: PitchDocumentsProps) {
  const { data, isLoading, isError } = useQuery<WorkflowDocumentsResponse>({
    queryKey: ['/api/visits', visitId, 'documents'],
    queryFn: async () => {
      const response = await fetch(`/api/visits/${visitId}/documents`, {
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to fetch documents");
      return response.json();
    },
    enabled: !!visitId,
    retry: 1,
    staleTime: 5 * 60 * 1000,
  });

  if (isLoading) {
    return (
      <Card className="bg-[#1a1a1a] border-[#2a2a2a] rounded-xl p-4">
        <div className="animate-pulse space-y-2">
          <div className="h-4 bg-[#2a2a2a] rounded w-1/3"></div>
          <div className="h-8 bg-[#2a2a2a] rounded"></div>
        </div>
      </Card>
    );
  }

  if (isError) return null;

  const pitchDocs = data?.pitchDocuments || [];

  if (pitchDocs.length === 0) return null;

  return (
    <DocumentSection
      title="Pitch Materials"
      subtitle="Quick access during your meeting"
      documents={pitchDocs}
      icon={Presentation}
      iconColorClass="text-[#0EA5E9]"
      defaultOpen={true}
      compact={true}
      maxInitial={6}
    />
  );
}

interface FollowUpDocumentsProps {
  visitId: string;
}

export function FollowUpDocuments({ visitId }: FollowUpDocumentsProps) {
  const { data, isLoading, isError } = useQuery<WorkflowDocumentsResponse>({
    queryKey: ['/api/visits', visitId, 'documents'],
    queryFn: async () => {
      const response = await fetch(`/api/visits/${visitId}/documents`, {
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to fetch documents");
      return response.json();
    },
    enabled: !!visitId,
    retry: 1,
    staleTime: 5 * 60 * 1000,
  });

  if (isLoading) {
    return (
      <Card className="bg-[#1a1a1a] border-[#2a2a2a] rounded-xl p-4">
        <div className="animate-pulse space-y-2">
          <div className="h-4 bg-[#2a2a2a] rounded w-1/3"></div>
          <div className="h-8 bg-[#2a2a2a] rounded"></div>
        </div>
      </Card>
    );
  }

  if (isError) return null;

  const followUpDocs = data?.followUpDocuments || [];

  if (followUpDocs.length === 0) return null;

  return (
    <DocumentSection
      title="Follow-Up Materials"
      subtitle="Suggested for buyer follow-up"
      documents={followUpDocs}
      icon={FileText}
      iconColorClass="text-[#10B981]"
      defaultOpen={false}
      compact={false}
      maxInitial={4}
    />
  );
}

interface IncentiveCardProps {
  incentive: Incentive;
}

function IncentiveCard({ incentive }: IncentiveCardProps) {
  const [, setLocation] = useLocation();

  const handleClick = () => {
    setLocation(`/incentive/${incentive.id}`);
  };

  return (
    <div
      onClick={handleClick}
      className="flex items-center gap-3 p-3 bg-gradient-to-r from-[#F59E0B]/10 to-[#F59E0B]/5 rounded-lg border border-[#F59E0B]/20 cursor-pointer hover:from-[#F59E0B]/20 hover:to-[#F59E0B]/10 transition-colors group"
      data-testid={`incentive-${incentive.id}`}
    >
      <div className="h-9 w-9 rounded-lg bg-[#F59E0B]/20 flex items-center justify-center flex-shrink-0">
        <Gift className="h-4 w-4 text-[#F59E0B]" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium text-white truncate" data-testid="text-incentive-name">
            {incentive.name}
          </p>
          {incentive.requiredPriorityBoost && (
            <Badge variant="secondary" className="bg-[#10B981]/20 text-[#10B981] text-[10px] px-1.5 py-0 h-4">
              <Zap className="h-2.5 w-2.5 mr-0.5" />
              Priority
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-2 mt-1">
          {incentive.brandName && (
            <Badge variant="secondary" className="bg-[#8B5CF6]/20 text-[#8B5CF6] text-[10px] px-2 py-0 h-5">
              {incentive.brandName}
            </Badge>
          )}
          {incentive.description && (
            <span className="text-[10px] text-[#6B7280] truncate">{incentive.description}</span>
          )}
        </div>
      </div>
      <ChevronRight className="h-4 w-4 text-[#6B7280] opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
    </div>
  );
}

interface IncentiveSectionProps {
  title: string;
  subtitle?: string;
  incentives: Incentive[];
  defaultOpen?: boolean;
}

export function IncentiveSection({ 
  title, 
  subtitle,
  incentives, 
  defaultOpen = false,
}: IncentiveSectionProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  if (incentives.length === 0) return null;

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <Card className="bg-[#1a1a1a] border-[#F59E0B]/30 rounded-xl overflow-hidden">
        <CollapsibleTrigger asChild>
          <div className="flex items-center gap-3 p-4 cursor-pointer hover:bg-[#2a2a2a]/50 transition-colors">
            <div className="h-10 w-10 rounded-lg bg-[#F59E0B]/10 flex items-center justify-center flex-shrink-0">
              <Gift className="h-5 w-5 text-[#F59E0B]" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-white text-sm">{title}</h3>
              {subtitle && <p className="text-xs text-[#6B7280]">{subtitle}</p>}
            </div>
            <Badge variant="secondary" className="bg-[#F59E0B]/20 text-[#F59E0B] text-xs">
              {incentives.length}
            </Badge>
            {isOpen ? (
              <ChevronUp className="h-4 w-4 text-[#6B7280]" />
            ) : (
              <ChevronDown className="h-4 w-4 text-[#6B7280]" />
            )}
          </div>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <div className="px-4 pb-4 space-y-2">
            {incentives.map((incentive) => (
              <IncentiveCard key={incentive.id} incentive={incentive} />
            ))}
          </div>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  );
}

interface BrandPriorityBadgesProps {
  priorities: BrandPriority[];
  maxDisplay?: number;
}

export function BrandPriorityBadges({ priorities, maxDisplay = 5 }: BrandPriorityBadgesProps) {
  if (priorities.length === 0) return null;

  const displayPriorities = priorities.slice(0, maxDisplay);

  return (
    <div className="flex flex-wrap gap-2">
      {displayPriorities.map((priority, index) => (
        <Badge 
          key={priority.brandId}
          variant="secondary" 
          className={`text-xs ${priority.incentiveBoost > 0 
            ? 'bg-[#F59E0B]/20 text-[#F59E0B] border border-[#F59E0B]/30' 
            : priority.totalScore >= 4 
              ? 'bg-[#10B981]/20 text-[#10B981]' 
              : priority.totalScore >= 3 
                ? 'bg-[#0EA5E9]/20 text-[#0EA5E9]' 
                : 'bg-[#6B7280]/20 text-[#6B7280]'
          }`}
          data-testid={`brand-priority-${priority.brandId}`}
        >
          <span className="mr-1 font-bold">#{index + 1}</span>
          {priority.brandName}
          {priority.incentiveBoost > 0 && (
            <TrendingUp className="h-3 w-3 ml-1" />
          )}
        </Badge>
      ))}
    </div>
  );
}
