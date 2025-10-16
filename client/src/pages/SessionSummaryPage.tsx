import { useState, useEffect } from "react";
import { useLocation, useRoute } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Send, FileEdit, Clock, Calendar, User, Mail, Phone, Loader2 } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import type { ShowingSession } from "@shared/schema";

interface Lead {
  id: string;
  name: string;
  email: string;
  phone?: string;
}

interface TouredUnit {
  id: string;
  unitId: string;
  unitNumber: string;
  viewedAt: string;
  agentNotes?: string;
  clientInterestLevel?: string;
  bedrooms: number;
  bathrooms: number;
  price: string;
  floor: number;
  floorPlanImageUrl?: string;
}

export default function SessionSummaryPage() {
  const [match, params] = useRoute("/session/:sessionId/summary");
  const sessionId = params?.sessionId;
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [editedSynopsis, setEditedSynopsis] = useState("");
  const [isGeneratingSynopsis, setIsGeneratingSynopsis] = useState(false);

  // Fetch session details
  const { data: session, isLoading: sessionLoading } = useQuery<ShowingSession>({
    queryKey: ["/api/showing-sessions", sessionId],
    enabled: !!sessionId,
  });

  // Fetch lead details
  const { data: lead } = useQuery<Lead>({
    queryKey: ["/api/leads", session?.leadId],
    enabled: !!session?.leadId,
  });

  // Fetch toured units
  const { data: touredUnits = [] } = useQuery<TouredUnit[]>({
    queryKey: ["/api/showing-sessions", sessionId, "toured-units"],
    enabled: !!sessionId,
  });

  // Generate AI synopsis draft on mount (don't send email, just get synopsis)
  useEffect(() => {
    if (sessionId && !editedSynopsis && !isGeneratingSynopsis && touredUnits.length > 0) {
      setIsGeneratingSynopsis(true);
      // Call backend to generate synopsis WITHOUT sending email
      fetch(`/api/showing-sessions/${sessionId}/generate-synopsis`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      })
        .then((res) => {
          if (!res.ok) throw new Error("Failed to generate synopsis");
          return res.json();
        })
        .then((data) => {
          setEditedSynopsis(data.synopsis || "");
        })
        .catch((error) => {
          console.error("Failed to generate synopsis:", error);
          toast({
            title: "Error",
            description: "Failed to generate AI synopsis. Please try again.",
            variant: "destructive",
          });
        })
        .finally(() => {
          setIsGeneratingSynopsis(false);
        });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId, editedSynopsis, isGeneratingSynopsis, touredUnits.length]);

  // Mutation to send final synopsis with edited text
  const sendSynopsisMutation = useMutation({
    mutationFn: async () => {
      if (!sessionId) throw new Error("No session ID");

      const response = await apiRequest(
        "POST",
        `/api/showing-sessions/${sessionId}/send-summary`,
        { synopsisText: editedSynopsis }
      );

      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Synopsis Sent Successfully",
        description: `Email sent to ${data.recipientName} (${data.recipientEmail})`,
      });

      setTimeout(() => {
        if (session?.agentId) {
          setLocation(`/agent/${session.agentId}`);
        } else {
          setLocation("/");
        }
      }, 1500);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: `Failed to send synopsis: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  const handleSendSynopsis = () => {
    sendSynopsisMutation.mutate();
  };

  const handleBackToSession = () => {
    setLocation(`/session/${sessionId}`);
  };

  const formatDuration = (minutes: number) => {
    if (minutes < 60) return `${minutes} minutes`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  };

  if (sessionLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
          Loading session summary...
        </div>
      </div>
    );
  }

  if (!session || !sessionId) {
    setTimeout(() => setLocation("/"), 100);
    return null;
  }

  if (!lead) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
          Loading client details...
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4 max-w-6xl">
      {/* Header with Red Accent Bar */}
      <div className="mb-6">
        <div className="flex items-center gap-4 mb-3">
          <Button variant="ghost" size="sm" onClick={handleBackToSession}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Session
          </Button>
        </div>
        <h1 className="text-3xl font-black uppercase tracking-tight" style={{ fontFamily: 'Franklin Gothic, sans-serif' }}>
          Session Summary
        </h1>
        <div className="h-1 w-24 bg-red-600 mt-2 mb-3"></div>
        <p className="text-muted-foreground">Review and send AI-generated synopsis</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Session Info & Synopsis Editor */}
        <div className="lg:col-span-2 space-y-6">
          {/* Session Overview */}
          <Card>
            <CardHeader>
              <CardTitle className="text-xl font-black uppercase">Session Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Client</p>
                    <p className="font-bold">{lead.name}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Date</p>
                    <p className="font-bold">
                      {session.startedAt ? new Date(session.startedAt).toLocaleDateString() : "N/A"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Duration</p>
                    <p className="font-bold">{formatDuration(session.duration || 0)}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="bg-green-50 border-green-300 text-green-700">
                    {touredUnits.length} Units Toured
                  </Badge>
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">{lead.email}</span>
                </div>
                {lead.phone && (
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">{lead.phone}</span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* AI Synopsis Editor */}
          <Card>
            <CardHeader>
              <CardTitle className="text-xl font-black uppercase flex items-center gap-2">
                <FileEdit className="h-5 w-5" />
                AI-Generated Synopsis
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isGeneratingSynopsis ? (
                <div className="flex items-center justify-center py-12">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Generating AI synopsis...
                  </div>
                </div>
              ) : touredUnits.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <p>No units toured in this session</p>
                  <Button
                    variant="outline"
                    className="mt-4"
                    onClick={handleBackToSession}
                  >
                    Add Toured Units
                  </Button>
                </div>
              ) : (
                <>
                  <Textarea
                    value={editedSynopsis}
                    onChange={(e) => setEditedSynopsis(e.target.value)}
                    className="min-h-[400px] font-sans text-base leading-relaxed"
                    placeholder="AI synopsis will appear here..."
                  />

                  <div className="mt-4 flex justify-end gap-3">
                    <Button
                      variant="outline"
                      onClick={handleBackToSession}
                    >
                      Edit Unit Tour
                    </Button>
                    <Button
                      onClick={handleSendSynopsis}
                      disabled={sendSynopsisMutation.isPending || !editedSynopsis}
                      className="bg-green-600 hover:bg-green-700 min-h-11 px-6"
                      size="lg"
                    >
                      {sendSynopsisMutation.isPending ? (
                        <>
                          <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                          Sending...
                        </>
                      ) : (
                        <>
                          <Send className="h-5 w-5 mr-2" />
                          Generate & Send PDF
                        </>
                      )}
                    </Button>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Toured Units */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-xl font-black uppercase">Toured Units</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {touredUnits.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No units toured in this session
                </p>
              ) : (
                touredUnits.map((unit) => (
                  <Card key={unit.id} className="border-2">
                    <CardContent className="p-4">
                      {unit.floorPlanImageUrl && (
                        <img 
                          src={unit.floorPlanImageUrl} 
                          alt={`Unit ${unit.unitNumber} floor plan`}
                          className="w-full h-32 object-cover rounded mb-3"
                        />
                      )}
                      
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <h4 className="font-black text-lg">Unit {unit.unitNumber}</h4>
                          <p className="text-sm text-muted-foreground">
                            {unit.bedrooms}BR / {unit.bathrooms}BA • ${parseFloat(unit.price).toLocaleString()}
                          </p>
                        </div>
                        {unit.clientInterestLevel && (
                          <Badge variant="outline" className="capitalize">
                            {unit.clientInterestLevel.replace("_", " ")}
                          </Badge>
                        )}
                      </div>

                      {unit.agentNotes && (
                        <div className="mt-2 p-2 bg-muted/50 rounded text-sm">
                          <p className="font-semibold text-xs text-muted-foreground mb-1">Agent Notes:</p>
                          <p>{unit.agentNotes}</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}