import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card, CardHeader, CardContent, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeft,
  Clock,
  CheckCircle2,
  AlertCircle,
  Calendar,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Task } from "@shared/schema";

const AGENT_ID = "agent-001"; // Hardcoded for Demo Day

export default function TasksPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const { data: tasks = [], isLoading } = useQuery<Task[]>({
    queryKey: ["/api/agents", AGENT_ID, "tasks"],
  });

  const completeTaskMutation = useMutation({
    mutationFn: async (taskId: string) => {
      return await apiRequest("PUT", `/api/tasks/${taskId}`, {
        status: "completed",
        completedAt: new Date().toISOString(),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["/api/agents", AGENT_ID, "tasks"],
      });
      toast({
        title: "Task Completed",
        description: "Task marked as complete successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to complete task",
        variant: "destructive",
      });
    },
  });

  const getPriorityColor = (priority: string): string => {
    switch (priority?.toLowerCase()) {
      case "urgent":
        return "text-destructive-foreground";
      case "high":
        return "text-primary-foreground";
      case "medium":
        return "text-primary-foreground";
      case "low":
        return "text-primary-foreground";
      default:
        return "text-primary-foreground";
    }
  };

  const getPriorityBadgeVariant = (
    priority: string,
  ): "default" | "secondary" | "destructive" | "outline" => {
    switch (priority?.toLowerCase()) {
      case "urgent":
        return "destructive";
      case "high":
        return "default";
      case "medium":
        return "secondary";
      case "low":
        return "outline";
      default:
        return "outline";
    }
  };

  const handleCompleteTask = (taskId: string, currentStatus: string) => {
    if (currentStatus !== "completed") {
      completeTaskMutation.mutate(taskId);
    }
  };

  const pendingTasks = tasks.filter((t) => t.status !== "completed");
  const completedTasks = tasks.filter((t) => t.status === "completed");

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b-4 border-primary bg-gradient-to-br from-card via-card to-primary/10 shadow-2xl">
        <div className="px-6 py-6">
          <div className="max-w-3xl mx-auto">
            <Button
              variant="ghost"
              onClick={() => setLocation("/")}
              className="mb-4"
              data-testid="button-back-dashboard"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              BACK TO DASHBOARD
            </Button>

            <h1 className="text-4xl md:text-5xl font-bold uppercase tracking-tight mb-4 leading-none">
              <span className="text-foreground">Follow-up </span>
              <span className="text-primary">Tasks</span>
            </h1>
            <p
              className="text-sm text-muted-foreground uppercase tracking-widest font-bold flex items-center gap-2"
              data-testid="text-role"
            >
              <span className="h-2 w-2 rounded-full bg-primary animate-pulse"></span>
              Manage your follow-up checklist
            </p>
          </div>
        </div>
      </div>

      <div className="p-6">
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Loading State */}
          {isLoading && (
            <div className="space-y-3">
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
          )}

          {/* Empty State */}
          {!isLoading && tasks.length === 0 && (
            <Card className="p-12 text-center">
              <CheckCircle2 className="h-16 w-16 mx-auto mb-4 text-muted-foreground opacity-50" />
              <h3 className="text-xl font-black uppercase mb-2">
                No Tasks Found
              </h3>
              <p className="text-muted-foreground mb-6">
                All caught up! Tasks will appear here when created by
                automation.
              </p>
              <Button
                onClick={() => setLocation("/")}
                data-testid="button-return-dashboard"
              >
                Return to Dashboard
              </Button>
            </Card>
          )}

          {/* Pending Tasks */}
          {!isLoading && pendingTasks.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-black uppercase tracking-tight flex items-center gap-2">
                  <Clock className="h-6 w-6 text-primary" />
                  Pending Tasks ({pendingTasks.length})
                </h2>
              </div>

              <div className="space-y-3">
                {pendingTasks.map((task) => (
                  <Card
                    key={task.id}
                    className="p-5 space-y-3 hover-elevate transition-all"
                    data-testid={`card-task-${task.id}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-4 flex-1">
                        <Checkbox
                          checked={false}
                          onCheckedChange={() =>
                            handleCompleteTask(task.id, task.status)
                          }
                          disabled={completeTaskMutation.isPending}
                          className="mt-1"
                          data-testid={`checkbox-task-${task.id}`}
                        />
                        <div className="flex-1">
                          <h4
                            className="font-black uppercase tracking-tight text-base mb-1"
                            data-testid={`text-task-title-${task.id}`}
                          >
                            {task.title}
                          </h4>
                          {task.description && (
                            <p
                              className="text-sm text-muted-foreground"
                              data-testid={`text-task-description-${task.id}`}
                            >
                              {task.description}
                            </p>
                          )}
                        </div>
                      </div>
                      <Badge
                        variant={getPriorityBadgeVariant(task.priority)}
                        className={getPriorityColor(task.priority)}
                        data-testid={`badge-priority-${task.id}`}
                      >
                        {task.priority}
                      </Badge>
                    </div>

                    <div className="flex items-center gap-4 text-xs text-muted-foreground ml-9">
                      {task.dueDate && (
                        <span
                          className="flex items-center gap-1"
                          data-testid={`text-due-date-${task.id}`}
                        >
                          <Calendar className="h-3 w-3" />
                          Due{" "}
                          {formatDistanceToNow(new Date(task.dueDate), {
                            addSuffix: true,
                          })}
                        </span>
                      )}
                      {task.automationSource && (
                        <span className="flex items-center gap-1">
                          <AlertCircle className="h-3 w-3" />
                          Auto-created
                        </span>
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* Completed Tasks */}
          {!isLoading && completedTasks.length > 0 && (
            <div className="space-y-4">
              <h2 className="text-xl font-black uppercase tracking-tight flex items-center gap-2 text-muted-foreground">
                <CheckCircle2 className="h-5 w-5" />
                Completed ({completedTasks.length})
              </h2>

              <div className="space-y-3">
                {completedTasks.map((task) => (
                  <Card
                    key={task.id}
                    className="p-5 space-y-3 opacity-60"
                    data-testid={`card-task-${task.id}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-4 flex-1">
                        <Checkbox
                          checked={true}
                          disabled
                          className="mt-1"
                          data-testid={`checkbox-task-${task.id}`}
                        />
                        <div className="flex-1">
                          <h4
                            className="font-black uppercase tracking-tight text-base line-through"
                            data-testid={`text-task-title-${task.id}`}
                          >
                            {task.title}
                          </h4>
                          {task.description && (
                            <p
                              className="text-sm text-muted-foreground"
                              data-testid={`text-task-description-${task.id}`}
                            >
                              {task.description}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    {task.completedAt && (
                      <div className="text-xs text-muted-foreground ml-9">
                        Completed{" "}
                        {formatDistanceToNow(new Date(task.completedAt), {
                          addSuffix: true,
                        })}
                      </div>
                    )}
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
