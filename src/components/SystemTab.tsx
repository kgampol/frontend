import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { CheckCircle2, XCircle, Clock, Search, RefreshCw, ArrowRight } from "lucide-react";
import { Task, TaskStatus, apiListTasks, apiGetTask, apiGetTaskLogs, apiRetryTask } from "@/App";
import { useToast } from "@/hooks/use-toast";

const getStatusIcon = (status: TaskStatus) => {
  switch (status) {
    case 'success': return <CheckCircle2 className="h-4 w-4 text-success" />;
    case 'error': return <XCircle className="h-4 w-4 text-error" />;
    case 'pending': return <Clock className="h-4 w-4 text-pending" />;
    default: return <Clock className="h-4 w-4 text-muted-foreground" />;
  }
};

const getStatusBadgeVariant = (status: TaskStatus) => {
  switch (status) {
    case 'success': return 'default';
    case 'error': return 'destructive';
    case 'pending': return 'secondary';
    default: return 'outline';
  }
};

const getStatusBadgeClass = (status: TaskStatus) => {
  switch (status) {
    case 'success': return 'bg-success text-success-foreground';
    case 'error': return 'bg-error text-error-foreground';
    case 'pending': return 'bg-pending text-pending-foreground';
    default: return '';
  }
};

export function SystemTab() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [filteredTasks, setFilteredTasks] = useState<Task[]>([]);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [taskLogs, setTaskLogs] = useState<string>('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    search: '',
    status: '' as TaskStatus | ''
  });
  const { toast } = useToast();

  const loadTasks = async () => {
    setLoading(true);
    try {
      const data = await apiListTasks(filters.search, filters.status || undefined);
      setTasks(data);
      setFilteredTasks(data);
    } catch (error) {
      toast({
        title: "Error loading tasks",
        description: "Failed to fetch task data",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  // Simulate realtime updates
  useEffect(() => {
    const interval = setInterval(() => {
      setTasks(prevTasks => {
        const updatedTasks = prevTasks.map(task => {
          if (task.status === 'pending' && Math.random() < 0.3) {
            const newStatus = Math.random() < 0.7 ? 'success' : 'error';
            const now = new Date().toISOString();
            const runtime = Math.floor(Math.random() * 30000) + 5000;
            
            return {
              ...task,
              status: newStatus as TaskStatus,
              finishedAt: now,
              runtimeMs: runtime,
              error: newStatus === 'error' ? 'Task failed due to timeout or resource constraint' : undefined
            };
          }
          return task;
        });
        
        setFilteredTasks(updatedTasks);
        return updatedTasks;
      });
    }, 2500);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    loadTasks();
  }, [filters]);

  const handleTaskClick = async (task: Task) => {
    try {
      const fullTask = await apiGetTask(task.id);
      const logs = await apiGetTaskLogs(task.id);
      setSelectedTask(fullTask);
      setTaskLogs(logs);
      setDrawerOpen(true);
    } catch (error) {
      toast({
        title: "Error loading task details",
        description: "Failed to fetch task details",
        variant: "destructive"
      });
    }
  };

  const handleRetryTask = async (id: string) => {
    try {
      await apiRetryTask(id);
      toast({
        title: "Task retry initiated",
        description: "The task has been queued for retry"
      });
      setDrawerOpen(false);
      loadTasks();
    } catch (error) {
      toast({
        title: "Error retrying task",
        description: "Failed to retry the task",
        variant: "destructive"
      });
    }
  };

  const formatRuntime = (runtimeMs?: number) => {
    if (!runtimeMs) return 'N/A';
    if (runtimeMs < 1000) return `${runtimeMs}ms`;
    if (runtimeMs < 60000) return `${(runtimeMs / 1000).toFixed(1)}s`;
    return `${(runtimeMs / 60000).toFixed(1)}m`;
  };

  const statusCounts = tasks.reduce((acc, task) => {
    acc[task.status] = (acc[task.status] || 0) + 1;
    return acc;
  }, {} as Record<TaskStatus, number>);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">System Monitoring</h2>
          <p className="text-muted-foreground">Real-time task execution status</p>
        </div>
        <Button 
          variant="outline" 
          onClick={loadTasks}
          disabled={loading}
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Status Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-full bg-success/10">
                <CheckCircle2 className="h-5 w-5 text-success" />
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Success</div>
                <div className="text-2xl font-bold">{statusCounts.success || 0}</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-full bg-pending/10">
                <Clock className="h-5 w-5 text-pending" />
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Pending</div>
                <div className="text-2xl font-bold">{statusCounts.pending || 0}</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-full bg-error/10">
                <XCircle className="h-5 w-5 text-error" />
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Error</div>
                <div className="text-2xl font-bold">{statusCounts.error || 0}</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Search className="h-5 w-5" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="search">Search</Label>
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="search"
                  placeholder="Search tasks..."
                  value={filters.search}
                  onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                  className="pl-10"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Status Filter</Label>
              <div className="flex gap-2">
                <Button
                  variant={filters.status === '' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setFilters(prev => ({ ...prev, status: '' }))}
                >
                  All
                </Button>
                <Button
                  variant={filters.status === 'success' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setFilters(prev => ({ ...prev, status: 'success' }))}
                >
                  Success
                </Button>
                <Button
                  variant={filters.status === 'pending' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setFilters(prev => ({ ...prev, status: 'pending' }))}
                >
                  Pending
                </Button>
                <Button
                  variant={filters.status === 'error' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setFilters(prev => ({ ...prev, status: 'error' }))}
                >
                  Error
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tasks List */}
      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle>Tasks ({filteredTasks.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : filteredTasks.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No tasks found matching the current filters
            </div>
          ) : (
            <div className="space-y-2">
              {filteredTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-center justify-between p-4 rounded-lg border hover:bg-accent/50 cursor-pointer transition-colors"
                  onClick={() => handleTaskClick(task)}
                >
                  <div className="flex items-center gap-4 flex-1">
                    <div className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusBadgeClass(task.status)}`}>
                      {task.status}
                    </div>
                    
                    <div className="flex-1">
                      <div className="font-medium">{task.name}</div>
                      <div className="text-sm text-muted-foreground">{task.id}</div>
                    </div>
                    
                    <div className="text-sm text-muted-foreground">
                      Runtime: {formatRuntime(task.runtimeMs)}
                    </div>
                    
                    {task.startedAt && (
                      <div className="text-sm text-muted-foreground">
                        {new Date(task.startedAt).toLocaleTimeString()}
                      </div>
                    )}
                    
                    {task.worker && (
                      <div className="text-sm text-muted-foreground font-mono">
                        {task.worker}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Task Details Drawer */}
      <Drawer open={drawerOpen} onOpenChange={setDrawerOpen}>
        <DrawerContent className="max-h-[90vh]">
          {selectedTask && (
            <div className="max-h-[90vh] overflow-y-auto">
              <DrawerHeader>
                <DrawerTitle className="flex items-center gap-2">
                  {getStatusIcon(selectedTask.status)}
                  {selectedTask.name}
                </DrawerTitle>
                <div className="text-sm text-muted-foreground">{selectedTask.id}</div>
              </DrawerHeader>

              <div className="p-6 space-y-6">
                {/* Task Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm font-medium">Status</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <Badge variant={getStatusBadgeVariant(selectedTask.status)}>
                        {selectedTask.status}
                      </Badge>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm font-medium">Runtime</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-lg font-medium">
                        {formatRuntime(selectedTask.runtimeMs)}
                      </div>
                    </CardContent>
                  </Card>

                  {selectedTask.startedAt && (
                    <Card>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm font-medium">Started At</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-sm">
                          {new Date(selectedTask.startedAt).toLocaleString()}
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {selectedTask.finishedAt && (
                    <Card>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm font-medium">Finished At</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-sm">
                          {new Date(selectedTask.finishedAt).toLocaleString()}
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {selectedTask.worker && (
                    <Card>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm font-medium">Worker</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="font-mono text-sm">
                          {selectedTask.worker}
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>

                {/* Error Details */}
                {selectedTask.error && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-error">
                        <XCircle className="h-5 w-5" />
                        Error Details
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="bg-error/10 border border-error/20 rounded-lg p-4">
                        <pre className="text-sm font-mono whitespace-pre-wrap text-error">
                          {selectedTask.error}
                        </pre>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Task Logs */}
                <Card>
                  <CardHeader>
                    <CardTitle>Task Logs</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="bg-code-bg border border-code-border rounded-lg p-4 max-h-64 overflow-y-auto">
                      <pre className="text-xs font-mono whitespace-pre-wrap">
                        {taskLogs}
                      </pre>
                    </div>
                  </CardContent>
                </Card>

                {/* Actions */}
                {(selectedTask.status === 'error' || selectedTask.status === 'pending') && (
                  <div className="flex gap-3 pt-4 border-t">
                    <Button 
                      onClick={() => handleRetryTask(selectedTask.id)}
                      variant="outline"
                    >
                      <ArrowRight className="h-4 w-4 mr-2" />
                      Retry Task
                    </Button>
                  </div>
                )}
              </div>
            </div>
          )}
        </DrawerContent>
      </Drawer>
    </div>
  );
}