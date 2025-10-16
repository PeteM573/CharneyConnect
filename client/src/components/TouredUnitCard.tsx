import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Bed, Bath, Square, Trash2 } from "lucide-react";
import { useUpdateTouredUnit, useRemoveTouredUnit } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { debounce } from "@/lib/debounce";
import type { UnitWithDetails, TouredUnit } from "@shared/schema";

interface TouredUnitCardProps {
  unit: UnitWithDetails;
  touredUnit: TouredUnit;
  sessionId: string;
  onCardClick?: (unitId: string) => void;
}

export function TouredUnitCard({ unit, touredUnit, sessionId, onCardClick }: TouredUnitCardProps) {
  const [notes, setNotes] = useState(touredUnit.agentNotes || "");
  const updateMutation = useUpdateTouredUnit(sessionId);
  const removeMutation = useRemoveTouredUnit(sessionId);
  const { toast } = useToast();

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

  // Auto-save function
  const handleNotesChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newNotes = e.target.value;
    setNotes(newNotes);
    debouncedSave(newNotes);
  };

  // Debounced save function (500ms for faster auto-save)
  const debouncedSave = useRef(
    debounce((notesText: string) => {
      updateMutation.mutate({
        touredUnitId: touredUnit.id,
        data: { agentNotes: notesText },
      });
    }, 500)
  ).current;

  const [lastSaved, setLastSaved] = useState<Date | null>(null);

  useEffect(() => {
    if (updateMutation.isSuccess) {
      setLastSaved(new Date());
    }
    if (updateMutation.isError) {
      toast({
        title: "Error",
        description: "Failed to save notes. Please try again.",
        variant: "destructive",
      });
    }
  }, [updateMutation.isSuccess, updateMutation.isError, toast]);

  const handleDelete = () => {
    removeMutation.mutate(
      { touredUnitId: touredUnit.id },
      {
        onSuccess: () => {
          toast({
            title: "Unit Removed",
            description: `Unit ${unit.unitNumber} removed from tour list.`,
          });
        },
        onError: () => {
          toast({
            title: "Error",
            description: "Failed to remove unit. Please try again.",
            variant: "destructive",
          });
        },
      }
    );
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "available":
        return "bg-status-available text-black";
      case "on_hold":
        return "bg-status-on-hold text-black";
      case "contract":
        return "bg-status-contract text-white";
      case "sold":
        return "bg-status-sold text-white";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  const handleCardClick = () => {
    if (onCardClick) {
      onCardClick(unit.id);
    }
  };

  return (
    <Card
      className="hover:shadow-lg transition-all duration-200 cursor-pointer overflow-hidden"
      onClick={handleCardClick}
    >
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <CardTitle className="text-xl font-black uppercase tracking-tight">
              Unit {unit.unitNumber}
            </CardTitle>
            <p className="text-2xl font-black text-primary mt-1">
              {formatPrice(unit.price)}
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={(e) => {
              e.stopPropagation();
              handleDelete();
            }}
            className="text-destructive hover:text-destructive hover:bg-destructive/10"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {/* Unit Details */}
        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-1.5">
            <Bed className="h-4 w-4 text-muted-foreground" />
            <span className="font-medium">{unit.bedrooms} BD</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Bath className="h-4 w-4 text-muted-foreground" />
            <span className="font-medium">{unit.bathrooms} BA</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Square className="h-4 w-4 text-muted-foreground" />
            <span className="font-medium">{unit.squareFeet?.toLocaleString()} SF</span>
          </div>
        </div>

        {/* Agent Notes with Auto-Save */}
        <div className="pt-3 border-t">
          <label className="text-sm font-medium text-muted-foreground mb-2 block">
            Client Notes
          </label>
          <Textarea
            value={notes}
            onChange={handleNotesChange}
            placeholder="Add notes about this unit..."
            className="min-h-[60px] resize-none text-sm"
            onClick={(e) => e.stopPropagation()}
          />
          <p className="text-xs text-muted-foreground mt-1">
            {updateMutation.isPending ? (
              <span className="text-yellow-600">⏳ Saving...</span>
            ) : lastSaved ? (
              <span className="text-green-600">✓ Saved</span>
            ) : (
              <span>Auto-save enabled</span>
            )}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}