import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { RefreshCw, Clock, CheckCircle2, XCircle, FileSpreadsheet, ArrowRight } from "lucide-react";
import { RunSummary, apiListRuns, apiGetRun } from "@/App";
import { useToast } from "@/hooks/use-toast";

interface RunsTabProps {
  onOpenInReview: (runId: string) => void;
}

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'complete': return <CheckCircle2 className="h-4 w-4 text-success" />;
    case 'failed': return <XCircle className="h-4 w-4 text-error" />;
    case 'running': return <Clock className="h-4 w-4 text-warning" />;
    default: return <Clock className="h-4 w-4 text-muted-foreground" />;
  }
};

const getStatusBadgeVariant = (status: string) => {
  switch (status) {
    case 'complete': return 'default';
    case 'failed': return 'destructive';
    case 'running': return 'secondary';
    default: return 'outline';
  }
};

export function RunsTab({ onOpenInReview }: RunsTabProps) {
  const [runs, setRuns] = useState<RunSummary[]>([]);
  const [selectedRun, setSelectedRun] = useState<RunSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const loadRuns = async () => {
    setLoading(true);
    try {
      const data = await apiListRuns();
      setRuns(data);
    } catch (error) {
      toast({
        title: "Error loading runs",
        description: "Failed to fetch run data",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRuns();
  }, []);

  const handleRunClick = async (run: RunSummary) => {
    try {
      const fullRun = await apiGetRun(run.id);
      setSelectedRun(fullRun);
    } catch (error) {
      toast({
        title: "Error loading run details",
        description: "Failed to fetch run details",
        variant: "destructive"
      });
    }
  };

  const formatDuration = (startedAt: string, finishedAt: string) => {
    const start = new Date(startedAt);
    const end = new Date(finishedAt);
    const durationMs = end.getTime() - start.getTime();
    const minutes = Math.floor(durationMs / 60000);
    const seconds = Math.floor((durationMs % 60000) / 1000);
    return `${minutes}m ${seconds}s`;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Nightly Runs</h2>
          <p className="text-muted-foreground">Automated requirement processing summaries</p>
        </div>
        <Button 
          variant="outline" 
          onClick={loadRuns}
          disabled={loading}
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Runs List */}
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle>Recent Runs</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <div className="space-y-3">
                {runs.map((run) => (
                  <div
                    key={run.id}
                    className={`p-4 rounded-lg border cursor-pointer transition-colors hover:bg-accent/50 ${
                      selectedRun?.id === run.id ? 'ring-2 ring-primary' : ''
                    }`}
                    onClick={() => handleRunClick(run)}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        {getStatusIcon(run.status)}
                        <span className="font-medium">{run.id}</span>
                      </div>
                      <Badge variant={getStatusBadgeVariant(run.status)}>
                        {run.status}
                      </Badge>
                    </div>
                    
                    <div className="text-sm text-muted-foreground mb-3">
                      {new Date(run.startedAt).toLocaleDateString()} • {formatDuration(run.startedAt, run.finishedAt)}
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <div className="text-muted-foreground">Changed/Total</div>
                        <div className="font-medium">{run.counts.changed}/{run.counts.total}</div>
                      </div>
                      
                      <div>
                        <div className="text-muted-foreground">Pass Rate</div>
                        <div className="font-medium">{run.passRate.toFixed(1)}%</div>
                      </div>
                    </div>
                    
                    <div className="flex gap-2 mt-3">
                      <Badge variant="outline" className="text-xs">
                        S: {run.counts.semantic}
                      </Badge>
                      <Badge variant="outline" className="text-xs">
                        F: {run.counts.formatting}
                      </Badge>
                      <Badge variant="outline" className="text-xs">
                        N: {run.counts.new}
                      </Badge>
                      <Badge variant="outline" className="text-xs">
                        D: {run.counts.deprecated}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Run Details Panel */}
        {selectedRun && (
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                {getStatusIcon(selectedRun.status)}
                Run Details: {selectedRun.id}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Source */}
              <div>
                <div className="text-sm font-medium text-muted-foreground mb-2">Source CSV</div>
                <div className="flex items-center gap-2 text-sm">
                  <FileSpreadsheet className="h-4 w-4" />
                  <span className="font-mono break-all">{selectedRun.sourceUri}</span>
                </div>
              </div>

              {/* Metrics Grid */}
              <div>
                <div className="text-sm font-medium text-muted-foreground mb-3">Metrics</div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-sm">Total</span>
                      <span className="font-medium">{selectedRun.counts.total}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm">Changed</span>
                      <span className="font-medium">{selectedRun.counts.changed}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm">Semantic</span>
                      <span className="font-medium">{selectedRun.counts.semantic}</span>
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-sm">Formatting</span>
                      <span className="font-medium">{selectedRun.counts.formatting}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm">New</span>
                      <span className="font-medium">{selectedRun.counts.new}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm">Deprecated</span>
                      <span className="font-medium">{selectedRun.counts.deprecated}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Pass Rate */}
              <div>
                <div className="text-sm font-medium text-muted-foreground mb-2">Pass Rate</div>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm">Pass Rate</span>
                    <span className="font-medium">{selectedRun.passRate.toFixed(1)}%</span>
                  </div>
                  <Progress value={selectedRun.passRate} className="h-2" />
                </div>
              </div>

              {/* Average Score */}
              <div>
                <div className="text-sm font-medium text-muted-foreground mb-2">Average Score</div>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm">Score</span>
                    <span className="font-medium">{selectedRun.avgScore.toFixed(1)}</span>
                  </div>
                  <Progress value={selectedRun.avgScore} className="h-2" />
                </div>
              </div>

              {/* Review Status */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-sm font-medium text-muted-foreground mb-1">Auto-approved</div>
                  <div className="text-lg font-bold text-success">{selectedRun.autoApproved}</div>
                </div>
                <div>
                  <div className="text-sm font-medium text-muted-foreground mb-1">Needs Review</div>
                  <div className="text-lg font-bold text-warning">{selectedRun.needsReview}</div>
                </div>
              </div>

              {/* Top Failing Checks */}
              <div>
                <div className="text-sm font-medium text-muted-foreground mb-3">Top Failing Checks</div>
                <div className="space-y-2">
                  {selectedRun.topFailingChecks.map((check, index) => (
                    <div key={index} className="flex justify-between items-center p-2 rounded bg-accent/30">
                      <span className="text-sm">{check.name}</span>
                      <Badge variant="destructive" className="text-xs">
                        {check.failCount} fails
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>

              {/* Actions */}
              <div className="pt-4 border-t">
                <Button 
                  onClick={() => onOpenInReview(selectedRun.id)}
                  className="w-full"
                >
                  <ArrowRight className="h-4 w-4 mr-2" />
                  Open in Review
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}