import { useState, useEffect, lazy, Suspense } from "react"; // MODIFIED: Added lazy and Suspense
import { useLocation, useRoute } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowLeft } from "lucide-react";
import { NBASuggestions } from "@/components/NBASuggestions";
import { LeftSidebar } from "@/components/LeftSidebar";
import { RightPanel } from "@/components/RightPanel";
import { EndSessionDialog } from "@/components/EndSessionDialog";
import { useToast } from "@/hooks/use-toast";
import { ThreeDViewerModal } from "@/components/3dViewerModal"; // MODIFIED: Imported the new component
import type {
  Lead,
  UnitWithDetails,
  ViewedUnit,
  ShowingSession,
} from "@shared/schema";

// --- THIS IS THE NEW, LIVE FUNCTION ---
const fetchNBASuggestions = async (
  sessionId: string,
  lead: Lead | null | undefined,
): Promise<string[]> => {
  if (!lead) return [];

  // 1. Construct a smart, contextual question for the RAG pipeline.
  let question = `What are the best available units for a client named ${lead.name}?`;
  if (lead.targetPriceMax) {
    question += ` Their budget is up to $${parseInt(lead.targetPriceMax, 10).toLocaleString()}.`;
  }
  if (lead.targetLocations && lead.targetLocations.length > 0) {
    question += ` They are interested in the ${lead.targetLocations.join(", ")} project(s).`;
  }

  console.log(`[NBA] Asking RAG pipeline: "${question}"`);

  try {
    // 2. Call your real, working API endpoint.
    const response = await fetch("/api/rag/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question }),
    });

    if (!response.ok) {
      throw new Error("The AI assistant failed to respond.");
    }

    const data = await response.json();

    // 3. Return the real answer from Gemini. We'll wrap it in an array.
    return [data.answer];
  } catch (error) {
    console.error("Error fetching from RAG endpoint:", error);
    // Return a user-friendly error message
    return [
      "There was an issue contacting the AI assistant. Please try again later.",
    ];
  }
};
// --- END OF NEW FUNCTION ---

export default function ClientContextPage() {
  const [location, setLocation] = useLocation();
  const [, params] = useRoute("/session/:sessionId");
  const sessionId = params?.sessionId || null;
  const queryClient = useQueryClient();

  const [nbaSuggestions, setNbaSuggestions] = useState<string[]>([]);
  const [isLoadingNBA, setIsLoadingNBA] = useState(false);
  const [selectedUnitIds, setSelectedUnitIds] = useState<string[]>([]);
  const [viewingUnits, setViewingUnits] = useState(false);
  const [showEndSessionDialog, setShowEndSessionDialog] = useState(false);
  const [show3DViewer, setShow3DViewer] = useState(false);
  const [activeModalUnit, setActiveModalUnit] =
    useState<UnitWithDetails | null>(null);
  const { toast } = useToast();

  // 1. Fetch the session status first. This query is always enabled if there's a sessionId.
  const { data: sessionStatus, isLoading: isSessionLoading } =
    useQuery<ShowingSession>({
      queryKey: ["/api/showing-sessions", sessionId],
      queryFn: async () => {
        if (!sessionId) return null;
        const res = await fetch(`/api/showing-sessions/${sessionId}`);
        if (!res.ok) throw new Error("Failed to fetch session status");
        return res.json();
      },
      enabled: !!sessionId,
    });

  useEffect(() => {
    if (sessionStatus) {
      console.log(
        "[ClientContextPage] ✅ Session status has loaded:",
        sessionStatus,
      );
    }
  }, [sessionStatus]);

  // 2. Fetch the lead details. This query is enabled ONLY after the session has loaded and provided a leadId.
  const leadId = sessionStatus?.leadId;
  const { data: lead } = useQuery<Lead>({
    queryKey: ["/api/leads", leadId],
    queryFn: async () => {
      if (!leadId) return null;
      const res = await fetch(`/api/leads/${leadId}`);
      if (!res.ok) throw new Error("Failed to fetch lead details");
      return res.json();
    },
    enabled: !!leadId,
  });

  // 3. Fetch matched units for the lead. This is enabled ONLY after the lead has loaded.
  const { data: availableUnits = [] } = useQuery<UnitWithDetails[]>({
    queryKey: ["/api/leads", leadId, "matched-units"],
    queryFn: async () => {
      if (!leadId) return [];
      const res = await fetch(`/api/leads/${leadId}/matched-units`);
      if (!res.ok) throw new Error("Failed to fetch matched units");
      return res.json();
    },
    enabled: !!leadId,
  });

  // 4. Fetch the units that have already been toured in this session.
  const { data: touredUnits = [] } = useQuery<ViewedUnit[]>({
    queryKey: ["/api/showing-sessions", sessionId, "toured-units"],
    queryFn: async () => {
      if (!sessionId) return [];
      const res = await fetch(
        `/api/showing-sessions/${sessionId}/toured-units`,
      );
      if (!res.ok) throw new Error("Failed to fetch toured units");
      return res.json();
    },
    enabled: !!sessionId,
  });

  // Initialize selectedUnitIds from already-toured units when they load
  useEffect(() => {
    if (touredUnits.length > 0 && selectedUnitIds.length === 0) {
      const touredUnitIds = touredUnits.map((tu) => tu.unitId);
      setSelectedUnitIds(touredUnitIds);
      setViewingUnits(true);
    }
  }, [touredUnits]);

  // MODIFIED: This mutation now logs a unit as toured via the API
  const logTouredUnitMutation = useMutation({
    mutationFn: async ({
      unitId,
      isToured,
    }: {
      unitId: string;
      isToured: boolean;
    }) => {
      if (!sessionId) throw new Error("No active session");

      if (isToured) {
        // Add the unit
        const response = await fetch(`/api/toured-units`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId, unitId }),
        });
        if (!response.ok) throw new Error("Failed to log unit view");
        return response.json();
      } else {
        // Remove the unit
        const response = await fetch(
          `/api/showing-sessions/${sessionId}/toured-units/${unitId}`,
          {
            method: "DELETE",
          },
        );
        if (!response.ok) throw new Error("Failed to remove unit view");
        return response.json();
      }
    },
    onSuccess: () => {
      // Automatically refetch the list of toured units after a change
      queryClient.invalidateQueries({
        queryKey: ["/api/showing-sessions", sessionId, "toured-units"],
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Could not update toured units: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  // Handler for "Save for Later" - no backend call needed since session is already in_progress
  const handleSaveForLater = () => {
    toast({
      title: "Session Saved",
      description: "Session saved successfully. You can resume it later.",
    });
    // Use a slight delay to ensure toast renders before navigation
    setTimeout(() => {
      setLocation("/");
    }, 100);
  };

  // Mutation to end session (mark as completed)
  const endSessionMutation = useMutation({
    mutationFn: async (sessionId: string) => {
      const response = await fetch(`/api/showing-sessions/${sessionId}/end`, {
        method: "POST",
      });
      if (!response.ok) throw new Error("Failed to end session");
      return response.json();
    },
  });

  // Mutation to send synopsis email
  const sendSynopsisMutation = useMutation({
    mutationFn: async (sessionId: string) => {
      const response = await fetch(
        `/api/showing-sessions/${sessionId}/send-summary`,
        {
          method: "POST",
        },
      );
      if (!response.ok) throw new Error("Failed to send synopsis");
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Synopsis Sent",
        description: `AI-generated summary sent to ${data.recipientName} (${data.recipientEmail})`,
      });
      setLocation("/");
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to send synopsis: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  // Mutation to create a follow-up task
  const createFollowupTaskMutation = useMutation({
    mutationFn: async (taskData: {
      sessionId: string;
      notes: string;
      dueDate: string;
    }) => {
      const response = await fetch("/api/tasks/follow-up", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(taskData),
      });
      if (!response.ok) throw new Error("Failed to create follow-up task");
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Follow-up Task Created",
        description: "A follow-up task has been scheduled.",
      });
      setShowEndSessionDialog(false); // Close the dialog after successful creation
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to create follow-up task: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  // Combined mutation for complete & send
  const completeSessionMutation = useMutation({
    mutationFn: async (sessionId: string) => {
      // First end the session
      await endSessionMutation.mutateAsync(sessionId);
      // Then send the synopsis
      return await sendSynopsisMutation.mutateAsync(sessionId);
    },
    onSuccess: () => {
      toast({
        title: "Session Complete",
        description: "Synopsis sent successfully",
      });
      setShowEndSessionDialog(false);
      // Redirect to session summary page
      setTimeout(() => {
        setLocation(`/session/${sessionId}/summary`);
      }, 100);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to complete session: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  // This useEffect is now the engine that powers the live AI.
  useEffect(() => {
    // We only fetch suggestions if we have a session AND the lead data has loaded.
    if (sessionStatus && sessionId && lead) {
      setIsLoadingNBA(true);
      fetchNBASuggestions(sessionId, lead)
        .then((suggestions) => {
          setNbaSuggestions(suggestions);
        })
        .catch((error) => {
          console.error("Failed to fetch NBA suggestions:", error);
          setNbaSuggestions(["Error loading suggestions."]);
        })
        .finally(() => {
          setIsLoadingNBA(false);
        });
    }
  }, [sessionStatus, sessionId, lead]); // Dependency on 'lead' is now critical
  // --- LOG #3: SEE WHAT DATA THE RENDER FUNCTION IS GETTING ---
  console.log("[ClientContextPage] Preparing to render with lead data:", lead);
  if (!sessionId) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="pt-6 text-center">
            <p className="text-muted-foreground">No session ID provided</p>
            <Button onClick={() => setLocation("/")} className="mt-4">
              Return to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // A single, clean loading state
  if (isSessionLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Loading session...</p>
      </div>
    );
  }

  const handleUnitToggle = (unitId: string, isChecked: boolean) => {
    if (isChecked) {
      // Use functional update with Set to prevent duplicates
      setSelectedUnitIds((prev) => {
        // Check if already in array
        if (prev.includes(unitId)) {
          console.log(`Unit ${unitId} already selected - preventing duplicate`);
          return prev;
        }

        return [...prev, unitId];
      });
    } else {
      // Remove from local state
      setSelectedUnitIds((prev) => prev.filter((id) => id !== unitId));

      // If unit is already toured, remove it from the database
      const touredUnit = touredUnits.find((tu) => tu.unitId === unitId);
      if (touredUnit) {
        logTouredUnitMutation.mutate(
          { unitId, isToured: false },
          {
            onError: (error) => {
              // Rollback on error
              setSelectedUnitIds((prev) => [...prev, unitId]);
              toast({
                title: "Error",
                description: `Failed to remove unit: ${error.message}`,
                variant: "destructive",
              });
            },
          },
        );
      }
    }
  };

  const handleUnitCardClick = (unitId: string) => {
    const unit = availableUnits.find((u) => u.id === unitId);
    if (unit) {
      setActiveModalUnit(unit);
      setShow3DViewer(true);
    }
  };

  const handleSwitchUnit = (direction: "prev" | "next") => {
    if (!activeModalUnit) return;

    const currentIndex = touredUnits.findIndex(
      (tu) => tu.unitId === activeModalUnit.id,
    );
    if (currentIndex === -1) return;

    const newIndex = direction === "next" ? currentIndex + 1 : currentIndex - 1;

    // Check bounds
    if (newIndex < 0 || newIndex >= touredUnits.length) return;

    const nextUnit = availableUnits.find(
      (u) => u.id === touredUnits[newIndex]?.unitId,
    );

    if (nextUnit) {
      // Close current modal, open new one with slight delay for smooth transition
      setShow3DViewer(false);
      setActiveModalUnit(null);
      setTimeout(() => {
        setActiveModalUnit(nextUnit);
        setShow3DViewer(true);
      }, 100);
    }
  };

  const handleViewUnits = async () => {
    if (selectedUnitIds.length === 0) return;

    // Use Set to remove any duplicates that might have snuck in
    const uniqueSelectedIds = Array.from(new Set(selectedUnitIds));

    // Create toured_units records for all selected units that aren't already toured
    const untouredUnitIds = uniqueSelectedIds.filter(
      (unitId) => !touredUnits.some((tu) => tu.unitId === unitId),
    );

    console.log(`Creating toured units for: ${untouredUnitIds.join(", ")}`);
    console.log(
      `Already toured (skipping): ${uniqueSelectedIds.filter((id) => !untouredUnitIds.includes(id)).join(", ")}`,
    );

    // Use a Set to track units being processed to prevent double mutations
    const processingUnits = new Set<string>();

    // Batch create toured units
    for (const unitId of untouredUnitIds) {
      // Skip if already processing this unit
      if (processingUnits.has(unitId)) {
        console.log(
          `Unit ${unitId} already being processed - skipping duplicate`,
        );
        continue;
      }

      processingUnits.add(unitId);

      logTouredUnitMutation.mutate(
        { unitId, isToured: true },
        {
          onError: (error) => {
            processingUnits.delete(unitId); // Remove from processing on error
            toast({
              title: "Error",
              description: `Failed to log unit ${unitId}: ${error.message}`,
              variant: "destructive",
            });
          },
          onSettled: () => {
            processingUnits.delete(unitId); // Clean up after completion
          },
        },
      );
    }

    // Show right panel immediately for better UX
    setViewingUnits(true);

    // Auto-scroll to top of page to show the right panel
    setTimeout(() => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }, 100);
  };

  const handleUnitDelete = (unitId: string) => {
    // Remove from selectedUnitIds to uncheck the checkbox
    setSelectedUnitIds((prev) => prev.filter((id) => id !== unitId));
  };

  const handleEndSession = () => {
    setShowEndSessionDialog(true);
  };

  const handleSaveAsActive = () => {
    setShowEndSessionDialog(false);
    handleSaveForLater();
  };

  const handleCompleteSession = () => {
    if (sessionId) {
      completeSessionMutation.mutate(sessionId);
      setShowEndSessionDialog(false);
    }
  };

  // Placeholder for session duration calculation - assuming sessionStatus?.startedAt exists
  const sessionDuration = sessionStatus?.startedAt
    ? new Date().getTime() - new Date(sessionStatus.startedAt).getTime()
    : 0;

  // Helper function to format duration (e.g., "1h 30m")
  const formatDuration = (ms: number) => {
    if (ms < 0) return "0m";
    const hours = Math.floor(ms / (1000 * 60 * 60));
    const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <div className="border-b-4 border-primary bg-gradient-to-br from-card via-card to-primary/10 shadow-xl">
        <div className="px-6 py-6">
          <Button
            variant="ghost"
            onClick={() => setLocation("/")}
            className="mb-2"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Dashboard
          </Button>
          <h1 className="text-3xl md:text-4xl font-black uppercase tracking-tight">
            Client Context
          </h1>
        </div>
      </div>

      {/* NBA Suggestions (if any) */}
      {!isLoadingNBA && nbaSuggestions.length > 0 && (
        <div className="px-6 pt-4">
          <NBASuggestions suggestions={nbaSuggestions} sessionId={sessionId} />
        </div>
      )}

      {/* Two-Column Layout */}
      <div className="flex-1 flex overflow-hidden">
        <LeftSidebar
          lead={lead || null}
          availableUnits={availableUnits}
          touredUnits={touredUnits.map((tu) => tu.unitId)}
          selectedUnitIds={selectedUnitIds}
          onToggleUnit={handleUnitToggle}
          onViewUnits={handleViewUnits}
        />
        <RightPanel
          sessionId={sessionId}
          viewingUnits={viewingUnits}
          touredUnits={touredUnits}
          availableUnits={availableUnits}
          onEndSession={handleEndSession}
          onUnitClick={handleUnitCardClick}
          onUnitDelete={handleUnitDelete}
        />
      </div>

      {/* --- THIS IS THE SECOND PART OF THE FIX --- */}
      {/* Wrap the lazily-loaded component in a Suspense boundary */}
      <Suspense
        fallback={
          <div className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center">
            <p className="text-white">Loading 3D Viewer...</p>
          </div>
        }
      >
        {activeModalUnit && (
          <ThreeDViewerModal
            isOpen={show3DViewer}
            onClose={() => {
              setShow3DViewer(false);
              setActiveModalUnit(null);
            }}
            projectId={sessionStatus?.projectId || ""}
            unitNumber={activeModalUnit.unitNumber}
            // NEW: Pass the image data from your unit/project objects
            buildingImageUrl={
              activeModalUnit?.project?.imageUrl || "/gowanusExt.jpg"
            }
            floorPlanImageUrl={activeModalUnit.floorPlan?.imgUrl}
            galleryImageUrls={[
              // Add any other interior shots you might have for the unit here
              "/interior-livingroom.png",
              "/interior-kitchen.png",
              "/interior-bathroom.png",
              "/interior-bedroom.png",
            ]}
            onSwitchUnit={touredUnits.length > 1 ? handleSwitchUnit : undefined}
            currentUnitIndex={touredUnits.findIndex(
              (tu) => tu.unitId === activeModalUnit.id,
            )}
            totalUnits={touredUnits.length}
          />
        )}
      </Suspense>

      {/* End Session Dialog - Now using the updated component */}
      <EndSessionDialog
        isOpen={showEndSessionDialog}
        onClose={() => setShowEndSessionDialog(false)}
        onConfirm={handleCompleteSession}
        sessionData={{
          clientName: lead?.name || "Unknown",
          projectName: (sessionStatus as any)?.projectName || "Unknown Project",
          touredUnitsCount: touredUnits.length,
          elapsedTime: formatDuration(sessionDuration),
          startTime: sessionStatus?.startedAt?.toString() || "",
        }}
        isEnding={completeSessionMutation.isPending}
        sessionId={sessionId}
        leadId={sessionStatus?.leadId || ""}
        agentId={sessionStatus?.agentId || "agent-001"}
      />
    </div>
  );
}
