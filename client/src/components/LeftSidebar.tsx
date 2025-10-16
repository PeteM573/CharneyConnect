
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { User, CheckSquare, Eye } from "lucide-react";
import { UnitCheckboxList } from "@/components/UnitCheckboxList";
import { TouredUnitChip } from "@/components/TouredUnitChip";
import type { Lead, UnitWithDetails } from "@shared/schema";

interface LeftSidebarProps {
  lead: Lead | null;
  availableUnits: UnitWithDetails[];
  touredUnits: any[];
  selectedUnitIds: string[];
  onToggleUnit: (unitId: string, isChecked: boolean) => void;
  onViewUnits: () => void;
}

export function LeftSidebar({
  lead,
  availableUnits,
  touredUnits,
  selectedUnitIds,
  onToggleUnit,
  onViewUnits,
}: LeftSidebarProps) {
  // Filter selected units for the toured section (chips)
  const selectedUnits = availableUnits.filter(unit => 
    selectedUnitIds.includes(unit.id)
  );
  
  const handleRemoveUnit = (unitId: string) => {
    // This will uncheck the checkbox and remove from toured units
    onToggleUnit(unitId, false);
  };
  return (
    <aside className="w-80 h-full bg-card border-r border-border shadow-lg flex flex-col">
      {/* Client Info Card */}
      <div className="p-6 border-b border-border bg-muted/30">
        <div className="flex items-center gap-2 mb-4">
          <User className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-black uppercase tracking-tight">
            Client Info
          </h3>
        </div>
        {lead ? (
          <div className="space-y-3">
            <div>
              <p className="font-bold text-lg">
                {lead.name}
              </p>
            </div>
            {lead.email && (
              <div>
                <p className="text-xs text-muted-foreground uppercase">Email</p>
                <p className="text-sm font-medium">{lead.email}</p>
              </div>
            )}
            {lead.phone && (
              <div>
                <p className="text-xs text-muted-foreground uppercase">Phone</p>
                <p className="text-sm font-medium">{lead.phone}</p>
              </div>
            )}
            {(lead.targetPriceMin || lead.targetPriceMax) && (
              <div>
                <p className="text-xs text-muted-foreground uppercase">Budget</p>
                <p className="text-sm font-bold text-primary">
                  ${parseInt(lead.targetPriceMin || "0").toLocaleString()} - ${parseInt(lead.targetPriceMax || "0").toLocaleString()}
                </p>
              </div>
            )}
            {lead.targetLocations && lead.targetLocations.length > 0 && (
              <div>
                <p className="text-xs text-muted-foreground uppercase">Location</p>
                <p className="text-sm font-medium">{lead.targetLocations.join(", ")}</p>
              </div>
            )}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Loading client info...</p>
        )}
      </div>

      {/* Unit Checkbox List - Compact with scroll */}
      <div className="flex flex-col border-b border-border">
        <div className="p-4 border-b border-border">
          <div className="flex items-center gap-2">
            <CheckSquare className="h-5 w-5 text-primary" />
            <h3 className="text-lg font-black uppercase tracking-tight">
              Available Units
            </h3>
          </div>
        </div>
        <div className="max-h-[300px] overflow-y-auto">
          <UnitCheckboxList
            units={availableUnits}
            selectedUnitIds={selectedUnitIds}
            onUnitToggle={onToggleUnit}
          />
        </div>
      </div>

      {/* Toured Units Section - Takes remaining space */}
      <div className="flex-1 flex flex-col min-h-0 border-b border-border overflow-hidden">
        <div className="p-4 border-b border-border flex-shrink-0">
          <div className="flex items-center gap-2">
            <Eye className="h-5 w-5 text-primary" />
            <h3 className="text-lg font-black uppercase tracking-tight">
              Selected for Tour
            </h3>
          </div>
        </div>
        <ScrollArea className="flex-1">
          <div className="p-4 space-y-2">
            {selectedUnits.length > 0 ? (
              selectedUnits.map((unit) => (
                <TouredUnitChip
                  key={unit.id}
                  unit={unit}
                  onRemove={handleRemoveUnit}
                />
              ))
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4">
                No units selected yet
              </p>
            )}
          </div>
        </ScrollArea>
      </div>

      {/* View Units Button - Only show when units are selected */}
      {selectedUnitIds.length > 0 && (
        <div className="p-4 border-t border-border bg-primary/5">
          <Button
            onClick={() => {
              onViewUnits();
              // Scroll to top of page to show the right panel
              // Use requestAnimationFrame to ensure DOM updates are complete
              requestAnimationFrame(() => {
                setTimeout(() => {
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }, 50);
              });
            }}
            className="w-full font-black uppercase bg-primary hover:bg-primary/90"
            size="lg"
          >
            <Eye className="h-4 w-4 mr-2" />
            View {selectedUnitIds.length} {selectedUnitIds.length === 1 ? 'Unit' : 'Units'}
          </Button>
        </div>
      )}
    </aside>
  );
}
