import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Save, X, CheckSquare } from "lucide-react";
import { UnitCardsGrid } from "@/components/UnitCardsGrid";
import type { TouredUnit, UnitWithDetails } from "@shared/schema";

interface RightPanelProps {
  sessionId: string;
  viewingUnits: boolean;  // Required to control display state
  touredUnits?: TouredUnit[];
  availableUnits?: UnitWithDetails[];
  onEndSession?: () => void;
  onSaveDraft?: () => void;
  onUnitClick?: (unitId: string) => void;
  children?: React.ReactNode;
}

export function RightPanel({
  sessionId,
  viewingUnits,
  touredUnits = [],
  availableUnits = [],
  onEndSession,
  onSaveDraft,
  onUnitClick,
  children,
}: RightPanelProps) {
  return (
    <div className="flex-1 flex flex-col h-full bg-background">
      {/* Session Controls Header */}
      <div className="border-b border-border bg-card shadow-sm">
        <div className="px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h2 className="text-xl font-black uppercase tracking-tight">
              Session View
            </h2>
            <Badge variant="outline" className="text-xs">
              {sessionId.slice(0, 8)}...
            </Badge>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={onSaveDraft}
              className="font-bold uppercase"
              disabled={touredUnits.length === 0}
            >
              <Save className="h-4 w-4 mr-2" />
              Save Draft
            </Button>
            <Button
              variant="destructive"
              onClick={onEndSession}
              className="font-bold uppercase"
            >
              <X className="h-4 w-4 mr-2" />
              End Session
            </Button>
          </div>
        </div>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-auto">
        {!viewingUnits ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center space-y-4 p-8 max-w-md">
              <div className="w-24 h-24 mx-auto bg-muted rounded-lg flex items-center justify-center">
                <CheckSquare className="h-12 w-12 text-muted-foreground" />
              </div>
              <h3 className="text-2xl font-black uppercase text-muted-foreground">
                Ready to Tour
              </h3>
              <p className="text-sm text-muted-foreground">
                Select units from the left sidebar and click "View Units" to begin
              </p>
            </div>
          </div>
        ) : touredUnits.length > 0 ? (
          <UnitCardsGrid 
            touredUnits={touredUnits} 
            availableUnits={availableUnits} 
            sessionId={sessionId}
            onUnitClick={onUnitClick}
          />
        ) : (
          <div className="flex items-center justify-center h-full">
            <div className="text-center space-y-4 p-8 max-w-md">
              <div className="w-24 h-24 mx-auto bg-muted rounded-lg flex items-center justify-center">
                <CheckSquare className="h-12 w-12 text-muted-foreground" />
              </div>
              <h3 className="text-2xl font-black uppercase text-muted-foreground">
                No Units Touring
              </h3>
              <p className="text-sm text-muted-foreground">
                Check units from the left sidebar to add them to the tour
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}