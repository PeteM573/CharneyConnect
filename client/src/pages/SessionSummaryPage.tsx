
import { useState, useEffect } from "react";
import { useLocation, useRoute } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Send, Edit, Clock, Calendar, User, Mail, Phone, Loader2 } from "lucide-react";
import type { ShowingSession, Lead } from "@shared/schema";

export default function SessionSummaryPage() {
  const [, params] = useRoute("/session/:sessionId/summary");
  const sessionId = params?.sessionId || null;
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [editedSynopsis, setEditedSynopsis] = useState("");
  const [isGeneratingSynopsis, setIsGeneratingSynopsis] = useState(false);

  // Fetch session details
  const { data: session } = useQuery<ShowingSession>({
    queryKey: ["/api/showing-sessions", sessionId],
    queryFn: async () => {
      if (!sessionId) return null;
      const res = await fetch(`/api/showing-sessions/${sessionId}`);
      if (!res.ok) throw new Error("Failed to fetch session");
      return res.json();
    },
    enabled: !!sessionId,
  });

  // Fetch lead details
  const { data: lead } = useQuery<Lead>({
    queryKey: ["/api/leads", session?.leadId],
    queryFn: async () => {
      if (!session?.leadId) return null;
      const res = await fetch(`/api/leads/${session.leadId}`);
      if (!res.ok) throw new Error("Failed to fetch lead");
      return res.json();
    },
    enabled: !!session?.leadId,
  });

  // Fetch toured units
  const { data: touredUnits = [] } = useQuery<any[]>({
    queryKey: ["/api/showing-sessions", sessionId, "toured-units"],
    queryFn: async () => {
      if (!sessionId) return [];
      const res = await fetch(`/api/showing-sessions/${sessionId}/toured-units`);
      if (!res.ok) throw new Error("Failed to fetch toured units");
      return res.json();
    },
    enabled: !!sessionId,
  });

  // Generate AI synopsis draft on mount
  useEffect(() => {
    if (sessionId && !editedSynopsis && !isGeneratingSynopsis) {
      setIsGeneratingSynopsis(true);
      fetch(`/api/showing-sessions/${sessionId}/send-summary`, {
        method: "POST",
      })
        .then((res) => res.json())
        .then((data) => {
          setEditedSynopsis(data.synopsis || "");
        })
        .catch((error) => {
          console.error("Failed to generate synopsis:", error);
          toast({
            title: "Error",
            description: "Failed to generate AI synopsis",
            variant: "destructive",
          });
        })
        .finally(() => {
          setIsGeneratingSynopsis(false);
        });
    }
  }, [sessionId, editedSynopsis, isGeneratingSynopsis, toast]);

  // Mutation to send final synopsis
  const sendSynopsisMutation = useMutation({
    mutationFn: async () => {
      if (!sessionId) throw new Error("No session ID");
      
      // Send the edited synopsis
      const response = await fetch(`/api/showing-sessions/${sessionId}/send-summary`, {
        method: "POST",
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ synopsisText: editedSynopsis }),
      });
      
      if (!response.ok) throw new Error("Failed to send synopsis");
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Synopsis Sent Successfully",
        description: `Email sent to ${data.recipientName} (${data.recipientEmail})`,
      });
      
      // Navigate to agent dashboard
      setTimeout(() => {
        setLocation("/");
      }, 1500);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to send synopsis: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  const handleSendSynopsis = () => {
    if (!editedSynopsis.trim()) {
      toast({
        title: "Synopsis Required",
        description: "Please add or edit the synopsis before sending",
        variant: "destructive",
      });
      return;
    }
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

  if (!session || !lead) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-pulse text-muted-foreground">Loading session summary...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4 max-w-6xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={handleBackToSession}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Session
          </Button>
          <div>
            <h1 className="text-3xl font-black uppercase tracking-tight">Session Summary</h1>
            <p className="text-muted-foreground">Review and send AI-generated synopsis</p>
          </div>
        </div>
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
                  <Badge variant="outline" className="bg-green-50 border-green-300">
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
                <Edit className="h-5 w-5" />
                AI-Generated Synopsis
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isGeneratingSynopsis ? (
                <div className="flex items-center justify-center py-12">
                  <div className="flex flex-col items-center gap-2">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    <p className="text-muted-foreground">Generating AI synopsis...</p>
                  </div>
                </div>
              ) : (
                <Textarea
                  value={editedSynopsis}
                  onChange={(e) => setEditedSynopsis(e.target.value)}
                  className="min-h-[400px] font-sans text-base leading-relaxed"
                  placeholder="AI synopsis will appear here..."
                />
              )}

              <div className="mt-4 flex justify-end">
                <Button
                  onClick={handleSendSynopsis}
                  disabled={sendSynopsisMutation.isPending || !editedSynopsis || isGeneratingSynopsis}
                  className="bg-green-600 hover:bg-green-700"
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
              {touredUnits.map((unit) => (
                <Card key={unit.id} className="border-2">
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h4 className="font-black text-lg">Unit {unit.unitNumber}</h4>
                        <p className="text-sm text-muted-foreground">
                          {unit.bedrooms}BR / {unit.bathrooms}BA • {unit.price ? `$${parseFloat(unit.price).toLocaleString()}` : "N/A"}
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
              ))}

              {touredUnits.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No units toured in this session
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
