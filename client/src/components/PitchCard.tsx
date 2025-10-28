import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Copy, ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";

interface PitchCardProps {
  productName: string;
  category: string;
  keyPoints: string[];
  pairingSuggestions: string[];
  insights?: string[];
}

export default function PitchCard({ 
  productName, 
  category, 
  keyPoints, 
  pairingSuggestions,
  insights = []
}: PitchCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const handleCopy = () => {
    const text = `${productName}\n\nKey Points:\n${keyPoints.map(p => `• ${p}`).join('\n')}\n\nPairing Suggestions:\n${pairingSuggestions.map(p => `• ${p}`).join('\n')}`;
    navigator.clipboard.writeText(text);
    console.log('Pitch copied to clipboard');
  };

  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-base" data-testid="text-product-name">{productName}</h3>
          <Badge variant="secondary" className="mt-1.5" data-testid="badge-category">{category}</Badge>
        </div>
        <Button
          size="icon"
          variant="ghost"
          onClick={handleCopy}
          data-testid="button-copy-pitch"
        >
          <Copy className="h-4 w-4" />
        </Button>
      </div>

      {insights.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-3">
          {insights.map((insight, idx) => (
            <Badge key={idx} variant="default" className="text-xs" data-testid={`badge-insight-${idx}`}>
              {insight}
            </Badge>
          ))}
        </div>
      )}

      <div className="space-y-3">
        <div>
          <h4 className="text-sm font-medium mb-2">Key Talking Points</h4>
          <ul className="list-disc pl-5 space-y-1">
            {keyPoints.map((point, idx) => (
              <li key={idx} className="text-sm text-foreground" data-testid={`text-keypoint-${idx}`}>
                {point}
              </li>
            ))}
          </ul>
        </div>

        {isExpanded && (
          <div>
            <h4 className="text-sm font-medium mb-2">Pairing Suggestions</h4>
            <ul className="list-disc pl-5 space-y-1">
              {pairingSuggestions.map((pairing, idx) => (
                <li key={idx} className="text-sm text-foreground" data-testid={`text-pairing-${idx}`}>
                  {pairing}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <Button
        variant="ghost"
        size="sm"
        className="w-full mt-3"
        onClick={() => setIsExpanded(!isExpanded)}
        data-testid="button-toggle-details"
      >
        {isExpanded ? (
          <>
            <ChevronUp className="h-4 w-4 mr-1" />
            Show Less
          </>
        ) : (
          <>
            <ChevronDown className="h-4 w-4 mr-1" />
            Show More Details
          </>
        )}
      </Button>
    </Card>
  );
}
