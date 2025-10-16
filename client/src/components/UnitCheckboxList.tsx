import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Bed, Bath, Maximize2, Star } from "lucide-react";
import type { UnitWithDetails } from "@shared/schema";

interface UnitCheckboxListProps {
  units: UnitWithDetails[];
  selectedUnitIds: string[];
  onUnitToggle: (unitId: string, isChecked: boolean) => void;
}

export function UnitCheckboxList({
  units,
  selectedUnitIds,
  onUnitToggle,
}: UnitCheckboxListProps) {
  const formatPrice = (price: string | number): string => {
    const numPrice = typeof price === "string" ? parseFloat(price) : price;
    if (isNaN(numPrice)) return "N/A";
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(numPrice);
  };

  return (
    <ScrollArea className="flex-1">
      <div className="p-4 space-y-2">
        {units.length > 0 ? (
          <>
            <div className="mb-3 px-2">
              <Badge variant="outline" className="bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/20">
                <Star className="h-3 w-3 mr-1" />
                {units.length} Matched Units
              </Badge>
            </div>
            {units.map((unit) => {
              const isChecked = selectedUnitIds.includes(unit.id);
              return (
                <div
                  key={unit.id}
                  className={`
                    p-3 rounded-lg border-2 transition-all cursor-pointer
                    ${isChecked
                      ? "bg-primary/10 border-primary shadow-md"
                      : "bg-card border-green-500/30 hover:bg-green-500/5 hover:border-green-500/50"
                    }
                  `}
                  onClick={() => onUnitToggle(unit.id, !isChecked)}
                >
                  <div className="flex items-start gap-3">
                    <Checkbox
                      checked={isChecked}
                      onCheckedChange={(checked) =>
                        onUnitToggle(unit.id, checked as boolean)
                      }
                      className="mt-1"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <p className="font-bold text-sm">Unit {unit.unitNumber}</p>
                        <p className="text-sm font-bold text-primary">
                          {formatPrice(unit.price)}
                        </p>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Bed className="h-3 w-3" />
                          {unit.bedrooms}
                        </span>
                        <span className="flex items-center gap-1">
                          <Bath className="h-3 w-3" />
                          {unit.bathrooms}
                        </span>
                        <span className="flex items-center gap-1">
                          <Maximize2 className="h-3 w-3" />
                          {unit.squareFeet} sqft
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        Floor {unit.floor}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </>
        ) : (
          <p className="text-sm text-muted-foreground text-center py-8">
            No matched units available for this client
          </p>
        )}
      </div>
    </ScrollArea>
  );
}