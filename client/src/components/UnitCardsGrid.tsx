import { TouredUnitCard } from "@/components/TouredUnitCard";
import type { TouredUnit, UnitWithDetails } from "@shared/schema";

interface UnitCardsGridProps {
  touredUnits: TouredUnit[];
  availableUnits: UnitWithDetails[];
  sessionId: string;
}

interface UnitCardsGridProps {
  touredUnits: TouredUnit[];
  availableUnits: UnitWithDetails[];
  sessionId: string;
  onUnitClick?: (unitId: string) => void;
}

export function UnitCardsGrid({ touredUnits, availableUnits, sessionId, onUnitClick }: UnitCardsGridProps) {
  // Map toured units to their full unit details
  const unitsWithDetails = touredUnits.map(touredUnit => {
    const unitDetails = availableUnits.find(u => u.id === touredUnit.unitId);
    return {
      touredUnit,
      unitDetails,
    };
  }).filter(item => item.unitDetails); // Only show units with complete details

  if (unitsWithDetails.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center space-y-4 p-8 max-w-md">
          <div className="w-24 h-24 mx-auto bg-muted rounded-lg flex items-center justify-center">
            <div className="text-4xl font-black text-muted-foreground">📦</div>
          </div>
          <h3 className="text-2xl font-black uppercase text-muted-foreground">
            No Units Selected
          </h3>
          <p className="text-sm text-muted-foreground">
            Check units from the left sidebar to add them to the tour
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-black uppercase tracking-tight">
          Touring Units ({unitsWithDetails.length})
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          Click any card to view in 3D or add notes
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {unitsWithDetails.map(({ touredUnit, unitDetails }) => (
          <TouredUnitCard
            key={touredUnit.id}
            unit={unitDetails!}
            touredUnit={touredUnit}
            sessionId={sessionId}
            onCardClick={onUnitClick}
          />
        ))}
      </div>
    </div>
  );
}