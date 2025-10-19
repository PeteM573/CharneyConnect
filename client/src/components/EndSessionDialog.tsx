import React, { useState } from 'react';
import { useLocation } from 'wouter';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, Clock, Calendar, Copy, ExternalLink, Save, Send, FileText } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { ScheduleFollowupModal } from './ScheduleFollowupModal';

interface EndSessionDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  sessionData: {
    clientName: string;
    projectName: string;
    touredUnitsCount: number;
    elapsedTime: string;
    startTime: string;
  };
  isEnding: boolean;
  portalUrl?: string;
  sessionId: string;
  leadId: string;
  agentId: string;
}

export function EndSessionDialog({
  isOpen,
  onClose,
  onConfirm,
  sessionData,
  isEnding,
  portalUrl,
  sessionId,
  leadId,
  agentId,
}: EndSessionDialogProps) {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [showScheduleModal, setShowScheduleModal] = useState(false);

  const handleCopyPortalUrl = () => {
    if (portalUrl) {
      navigator.clipboard.writeText(portalUrl);
      toast({
        title: "Portal URL Copied",
        description: "The portal link has been copied to your clipboard.",
        duration: 3000,
      });
    }
  };

  const handleSaveForLater = () => {
    toast({
      title: "Session Saved",
      description: "Session saved successfully. You can resume it later.",
      duration: 3000,
    });
    onClose();
    // Redirect to dashboard
    setTimeout(() => {
      setLocation('/');
    }, 100);
  };

  const handleLogAndEditSynopsis = async () => {
    try {
      // Only PATCH if session is still in_progress
      // If already completed, just navigate to summary
      const sessionStatusResponse = await apiRequest(
        'GET',
        `/api/showing-sessions/${sessionId}`,
        undefined
      );
      const sessionData = await sessionStatusResponse.json();

      if (sessionData.status === 'in_progress') {
        // PATCH session to 'completed'
        await apiRequest(
          'PATCH',
          `/api/showing-sessions/${sessionId}/status`,
          { status: 'completed' }
        );

        toast({
          title: "Session Completed",
          description: "Review and edit the AI synopsis before sending",
          duration: 3000,
        });
      } else if (sessionData.status === 'completed') {
        // Already completed, just navigate
        toast({
          title: "Opening Synopsis",
          description: "Navigating to session summary",
          duration: 2000,
        });
      }

      onClose();

      // Navigate to summary page
      setTimeout(() => {
        setLocation(`/session/${sessionId}/summary`);
      }, 100);
    } catch (error) {
      console.error('Failed to complete session:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to process session",
        variant: "destructive",
      });
    }
  };

  const handleScheduleFollowup = async (taskData: { dueDate: Date; priority: string; notes: string }) => {
    try {
      const response = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: `Follow-up with ${sessionData.clientName}`,
          description: taskData.notes || `Follow-up task for showing session`,
          taskType: 'follow_up',
          priority: taskData.priority,
          status: 'pending',
          assignedAgentId: agentId, // Use agentId from props
          leadId: leadId, // Use leadId from props
          dueDate: taskData.dueDate.toISOString(),
        }),
      });

      if (!response.ok) throw new Error('Failed to create task');

      toast({
        title: "Follow-up Scheduled",
        description: `A follow-up task has been scheduled for ${sessionData.clientName}.`,
        duration: 3000,
      });

      setShowScheduleModal(false);
      onClose();

      // Redirect to agent dashboard
      setTimeout(() => {
        setLocation('/');
      }, 100);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to schedule follow-up task",
        variant: "destructive",
      });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md" data-testid="dialog-end-session">
        <DialogHeader>
          <DialogTitle className="text-3xl font-black uppercase tracking-tight">
            End Showing Session
          </DialogTitle>
          <DialogDescription className="text-base">
            Review session summary and generate client portal
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="bg-gradient-to-br from-muted/50 to-muted/30 rounded-xl p-8 space-y-4 border-2 border-border/50 shadow-sm">
            <h4 className="font-black uppercase text-xs tracking-wider text-muted-foreground flex items-center gap-2">
              <span className="h-1 w-8 bg-primary rounded-full"></span>
              Session Summary
            </h4>

            <div className="space-y-3">
              <div className="flex justify-between items-center py-2">
                <span className="text-sm text-muted-foreground font-medium">Client:</span>
                <span className="font-bold text-base">{sessionData.clientName}</span>
              </div>

              <div className="flex justify-between items-center py-2 border-t border-border/30">
                <span className="text-sm text-muted-foreground font-medium">Project:</span>
                <span className="font-bold text-base">{sessionData.projectName}</span>
              </div>

              <div className="flex justify-between items-center py-2 border-t border-border/30">
                <span className="text-sm text-muted-foreground flex items-center gap-2 font-medium">
                  <Clock className="h-4 w-4" />
                  Duration:
                </span>
                <span className="font-mono font-black text-lg text-primary tabular-nums">
                  {(() => {
                    const parts = sessionData.elapsedTime.split(':');
                    const hours = parseInt(parts[0] || '0');
                    const minutes = parseInt(parts[1] || '0');
                    const seconds = parseInt(parts[2] || '0');
                    
                    const totalMinutes = hours * 60 + minutes;
                    const days = Math.floor(totalMinutes / 1440);
                    const remainingMinutes = totalMinutes % 1440;
                    const displayHours = Math.floor(remainingMinutes / 60);
                    const displayMinutes = remainingMinutes % 60;
                    
                    const parts_display = [];
                    if (days > 0) parts_display.push(`${days}d`);
                    if (displayHours > 0) parts_display.push(`${displayHours}h`);
                    if (displayMinutes > 0 || parts_display.length === 0) parts_display.push(`${displayMinutes}m`);
                    
                    return parts_display.join(' ');
                  })()}
                </span>
              </div>

              <div className="flex justify-between items-center py-2 border-t border-border/30">
                <span className="text-sm text-muted-foreground flex items-center gap-2 font-medium">
                  <CheckCircle className="h-4 w-4" />
                  Units Toured:
                </span>
                <Badge variant="outline" className="bg-amber-500/10 text-primary border-amber-500/20 font-black text-base px-4 py-1">
                  {sessionData.touredUnitsCount}
                </Badge>
              </div>

              <div className="flex justify-between items-center py-2 border-t border-border/30">
                <span className="text-sm text-muted-foreground flex items-center gap-2 font-medium">
                  <Calendar className="h-4 w-4" />
                  Started:
                </span>
                <span className="text-sm font-bold">
                  {new Date(sessionData.startTime).toLocaleString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </span>
              </div>
            </div>
          </div>

          {portalUrl && (
            <div className="bg-green-50 border-2 border-green-300 rounded-lg p-4 space-y-2">
              <div className="flex items-center gap-2 text-green-700">
                <CheckCircle className="h-5 w-5 fill-green-700" />
                <span className="font-bold uppercase text-sm">Portal Generated</span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={portalUrl}
                  readOnly
                  className="flex-1 text-xs bg-white border border-green-300 rounded px-2 py-1 font-mono"
                />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleCopyPortalUrl}
                  className="min-h-[32px]"
                >
                  <Copy className="h-3 w-3" />
                </Button>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-3 pb-4">
          <div className="grid grid-cols-1 gap-3">
            {/* Pause Session */}
            <Button
              onClick={handleSaveForLater}
              disabled={isEnding}
              variant="outline"
              className="w-full h-auto py-4 flex-col items-start gap-1"
            >
              <div className="flex items-center gap-2 font-black uppercase text-base">
                <Save className="h-5 w-5" />
                Return To Agent Dashboard
              </div>
              <span className="text-xs font-normal text-muted-foreground">
                Pause session and resume showing later
              </span>
            </Button>

            {/* Pause & Schedule Follow-up */}
            <Button
              onClick={() => setShowScheduleModal(true)}
              disabled={isEnding}
              className="w-full h-auto py-4 flex-col items-start gap-1 bg-amber-500/10 hover:bg-amber-500/20 text-black border-2 border-amber-500/20"
            >
              <div className="flex items-center gap-2 font-black uppercase text-base text-black">
                <Calendar className="h-5 w-5" />
                Pause & Schedule Follow Up
              </div>
              <span className="text-xs font-normal text-black/80">
                Pause session and create a follow-up task with custom date
              </span>
            </Button>

            {/* Log & Summarize */}
            <Button
              onClick={handleLogAndEditSynopsis}
              disabled={isEnding}
              className="w-full h-auto py-4 flex-col items-start gap-1 bg-primary/10 hover:bg-primary/20 text-black border-2 border-primary/30"
            >
              <div className="flex items-center gap-2 font-black uppercase text-base text-black">
                <FileText className="h-5 w-5" />
                LOG & SUMMARIZE
              </div>
              <span className="text-xs font-normal text-black/80">
                End session and review AI-generated synopsis before sending
              </span>
            </Button>
          </div>
        </div>

        <ScheduleFollowupModal
          isOpen={showScheduleModal}
          onClose={() => setShowScheduleModal(false)}
          onSchedule={handleScheduleFollowup}
          clientName={sessionData.clientName}
          isScheduling={isEnding}
        />
      </DialogContent>
    </Dialog>
  );
}