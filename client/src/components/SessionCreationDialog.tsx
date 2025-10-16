import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";
import type { Lead } from "@shared/schema";
import { LeadSearchAutocomplete } from "./LeadSearchAutocomplete";
import { CreateNewLeadForm } from "./CreateNewLeadForm";

interface SessionCreationDialogProps {
  isOpen: boolean;
  onClose: () => void;
  agentId: string;
  onSessionStart: (
    sessionId: string,
    leadId: string,
    projectId: string,
  ) => void;
}

export function SessionCreationDialog({
  isOpen,
  onClose,
  agentId,
  onSessionStart,
}: SessionCreationDialogProps) {
  const [activeTab, setActiveTab] = useState<"search" | "create">("search");
  const { toast } = useToast();

  const defaultProjectId = "2320eeb4-596b-437d-b4cb-830bdb3c3b01";

  // --- HOOKS MUST BE AT THE TOP LEVEL OF THE COMPONENT ---
  const createSessionMutation = useMutation({
    mutationFn: async (leadId: string) => {
      const response = await fetch("/api/showing-sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          agentId,
          contactId: leadId, // ✅ FIXED - use contactId instead of leadId
          projectId: defaultProjectId,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to create session");
      }
      return response.json();
    },
    onSuccess: (data, variables) => {
      const leadId = variables;
      const sessionId = data.id || data.sessionId;

      toast({
        title: "Session Started",
        description: "Your new showing session is active.",
      });
      onSessionStart(sessionId, leadId, defaultProjectId);
      handleClose();
    },
    onError: (error) => {
      toast({
        title: "Error Creating Session",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // --- HANDLER FUNCTIONS ---

  // There should only be ONE handleLeadSelect function
  const handleLeadSelect = (lead: Lead) => {
    // This function's only job is to trigger the mutation.
    createSessionMutation.mutate(lead.id);
  };

  const handleLeadCreate = (newLead: Lead) => {
    // When a new lead is created, we immediately trigger the session for them.
    handleLeadSelect(newLead);
  };

  const handleClose = () => {
    setActiveTab("search");
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent
        className="max-w-2xl max-h-[80vh] overflow-y-auto"
        data-testid="dialog-session-creation"
      >
        <DialogHeader>
          <DialogTitle className="text-2xl font-black uppercase tracking-tight">
            Start New Showing Session
          </DialogTitle>
          <DialogDescription>
            Search for an existing lead or create a new one to begin tracking
            the showing.
          </DialogDescription>
        </DialogHeader>

        {createSessionMutation.isPending ? (
          <div className="flex flex-col items-center justify-center gap-4 py-12">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
            <p className="text-muted-foreground">Creating session...</p>
          </div>
        ) : (
          <Tabs
            value={activeTab}
            onValueChange={(value) =>
              setActiveTab(value as "search" | "create")
            }
          >
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="search" className="uppercase font-bold">
                Search Existing Lead
              </TabsTrigger>
              <TabsTrigger value="create" className="uppercase font-bold">
                Create New Lead
              </TabsTrigger>
            </TabsList>

            <TabsContent value="search" className="space-y-4">
              <LeadSearchAutocomplete
                agentId={agentId}
                onLeadSelect={handleLeadSelect}
              />
            </TabsContent>

            <TabsContent value="create" className="space-y-4">
              <CreateNewLeadForm
                agentId={agentId}
                onLeadCreated={handleLeadCreate}
                onCancel={() => setActiveTab("search")}
              />
            </TabsContent>
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  );
}
