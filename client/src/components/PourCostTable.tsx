import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, TrendingDown, AlertCircle } from "lucide-react";

interface PourCostItem {
  spiritName: string;
  wholesalePrice: number;
  cocktailName: string;
  cocktailPrice: number;
  pourSize: number;
  pourCost: number;
  pourCostPercentage: number;
  status: "optimal" | "high" | "low";
}

interface PourCostTableProps {
  items: PourCostItem[];
}

export default function PourCostTable({ items }: PourCostTableProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case "optimal":
        return "bg-green-500/10 text-green-700 dark:text-green-400";
      case "high":
        return "bg-red-500/10 text-red-700 dark:text-red-400";
      case "low":
        return "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400";
      default:
        return "";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "optimal":
        return <TrendingUp className="h-3 w-3" />;
      case "high":
        return <TrendingDown className="h-3 w-3" />;
      case "low":
        return <AlertCircle className="h-3 w-3" />;
      default:
        return null;
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "optimal":
        return "Optimal";
      case "high":
        return "High Cost";
      case "low":
        return "Underpriced";
      default:
        return "";
    }
  };

  return (
    <div className="space-y-3">
      {items.map((item, idx) => (
        <Card key={idx} className="p-4" data-testid={`card-pour-cost-${idx}`}>
          <div className="flex items-start justify-between gap-3 mb-3">
            <div className="flex-1 min-w-0">
              <h4 className="font-medium text-sm truncate" data-testid="text-spirit-name">
                {item.spiritName}
              </h4>
              <p className="text-xs text-muted-foreground mt-0.5">
                in {item.cocktailName}
              </p>
            </div>
            <Badge 
              variant="secondary" 
              className={`${getStatusColor(item.status)} flex items-center gap-1`}
              data-testid="badge-status"
            >
              {getStatusIcon(item.status)}
              {getStatusLabel(item.status)}
            </Badge>
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-xs text-muted-foreground mb-0.5">Cocktail Price</p>
              <p className="font-semibold" data-testid="text-cocktail-price">
                ${item.cocktailPrice.toFixed(2)}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-0.5">Pour Size</p>
              <p className="font-semibold" data-testid="text-pour-size">
                {item.pourSize} oz
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-0.5">Pour Cost</p>
              <p className="font-semibold" data-testid="text-pour-cost">
                ${item.pourCost.toFixed(2)}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-0.5">Cost %</p>
              <p className="font-semibold" data-testid="text-cost-percentage">
                {item.pourCostPercentage.toFixed(1)}%
              </p>
            </div>
          </div>

          <div className="mt-3 pt-3 border-t border-border">
            <p className="text-xs text-muted-foreground">
              {item.status === "optimal" && (
                <span className="text-green-700 dark:text-green-400">
                  ✓ Pour cost within optimal 18-22% range
                </span>
              )}
              {item.status === "high" && (
                <span className="text-red-700 dark:text-red-400">
                  ⚠ Pour cost exceeds recommended 20% (suggest higher cocktail price or different spirit)
                </span>
              )}
              {item.status === "low" && (
                <span className="text-yellow-700 dark:text-yellow-400">
                  ↑ Pour cost below 18% (opportunity for premium upgrade or larger pour)
                </span>
              )}
            </p>
          </div>
        </Card>
      ))}
    </div>
  );
}
