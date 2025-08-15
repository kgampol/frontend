import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { CheckCircle2, XCircle, Clock, GitBranch, FileSpreadsheet, Hash, Database, ArrowRight, ListChecks } from "lucide-react";
import { ReviewItem } from "@/App";

interface ReviewItemDrawerProps {
  item: ReviewItem;
  onApproveAndPR: (id: string) => void;
  onRequestChanges: (id: string) => void;
  onRegenerate: (id: string) => void;
}

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'passed': return <CheckCircle2 className="h-4 w-4 text-success" />;
    case 'failed_checks': return <XCircle className="h-4 w-4 text-error" />;
    case 'needs_review': return <Clock className="h-4 w-4 text-warning" />;
    case 'human_edited': return <ListChecks className="h-4 w-4 text-primary" />;
    default: return <Clock className="h-4 w-4 text-muted-foreground" />;
  }
};

const getScoreColor = (score: number) => {
  if (score >= 90) return 'text-success';
  if (score >= 70) return 'text-warning';
  return 'text-error';
};

export function ReviewItemDrawer({ item, onApproveAndPR, onRequestChanges, onRegenerate }: ReviewItemDrawerProps) {
  return (
    <div className="max-h-[90vh] overflow-y-auto">
      <DrawerHeader>
        <DrawerTitle className="flex items-center gap-2">
          {getStatusIcon(item.status)}
          {item.title}
        </DrawerTitle>
        <div className="text-sm text-muted-foreground">{item.requirementId}</div>
      </DrawerHeader>

      <div className="p-6 space-y-6">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Status</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                {getStatusIcon(item.status)}
                <span className="capitalize">{item.status.replace('_', ' ')}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Change Type</CardTitle>
            </CardHeader>
            <CardContent>
              <Badge variant="outline" className="capitalize">
                {item.changeType}
              </Badge>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Score</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className={`text-2xl font-bold ${getScoreColor(item.score)}`}>
                  {item.score}
                </div>
                <Progress value={item.score} className="h-2" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Requirement Change Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ArrowRight className="h-5 w-5" />
              Requirement Change
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-2">
                <div className="text-sm font-medium text-muted-foreground">Previous</div>
                <div className="p-4 rounded-lg bg-diff-removed border border-error/20">
                  {item.oldText || <span className="italic text-muted-foreground">No previous version</span>}
                </div>
              </div>
              <div className="space-y-2">
                <div className="text-sm font-medium text-muted-foreground">Current</div>
                <div className="p-4 rounded-lg bg-diff-added border border-success/20">
                  {item.newText}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Generated Pseudo-C */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-5 w-5" />
              Generated Pseudo-C
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="bg-code-bg border border-code-border rounded-lg p-4 overflow-x-auto">
              <pre className="text-sm font-mono whitespace-pre-wrap">{item.pseudoCode}</pre>
            </div>
          </CardContent>
        </Card>

        {/* Deterministic Checks */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ListChecks className="h-5 w-5" />
              Deterministic Checks
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {item.checks.map((check, index) => (
                <div key={index} className="flex items-start justify-between p-3 rounded-lg border">
                  <div className="flex items-start gap-3 flex-1">
                    {check.pass ? (
                      <CheckCircle2 className="h-5 w-5 text-success mt-0.5" />
                    ) : (
                      <XCircle className="h-5 w-5 text-error mt-0.5" />
                    )}
                    <div className="flex-1">
                      <div className="font-medium">{check.name}</div>
                      {check.reason && (
                        <div className="text-sm text-muted-foreground mt-1">{check.reason}</div>
                      )}
                    </div>
                  </div>
                  {check.weight && (
                    <Badge variant="outline" className="text-xs">
                      Weight: {check.weight}
                    </Badge>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Traceability & Reproducibility */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <GitBranch className="h-5 w-5" />
              Traceability & Reproducibility
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div className="space-y-3">
                <div>
                  <div className="font-medium text-muted-foreground">Source CSV URI</div>
                  <div className="flex items-center gap-2">
                    <FileSpreadsheet className="h-4 w-4" />
                    <span className="font-mono text-xs break-all">{item.trace.sourceUri}</span>
                  </div>
                </div>
                
                <div>
                  <div className="font-medium text-muted-foreground">Run ID</div>
                  <div>{item.trace.runId}</div>
                </div>
                
                <div>
                  <div className="font-medium text-muted-foreground">Requirement Version</div>
                  <div>{item.trace.requirementVersion}</div>
                </div>
                
                <div>
                  <div className="font-medium text-muted-foreground">Model</div>
                  <div>{item.trace.model}</div>
                </div>
                
                <div>
                  <div className="font-medium text-muted-foreground">Prompt Template ID</div>
                  <div className="font-mono text-xs">{item.trace.promptTemplateId}</div>
                </div>
              </div>
              
              <div className="space-y-3">
                <div>
                  <div className="font-medium text-muted-foreground">Input Hash</div>
                  <div className="flex items-center gap-2">
                    <Hash className="h-4 w-4" />
                    <span className="font-mono text-xs break-all">{item.trace.inputHash}</span>
                  </div>
                </div>
                
                <div>
                  <div className="font-medium text-muted-foreground">Output Hash</div>
                  <div className="flex items-center gap-2">
                    <Hash className="h-4 w-4" />
                    <span className="font-mono text-xs break-all">{item.trace.outputHash}</span>
                  </div>
                </div>
                
                <div>
                  <div className="font-medium text-muted-foreground">Pseudo Code ID</div>
                  <div className="font-mono text-xs">{item.trace.pseudoCodeId}</div>
                </div>
                
                <div>
                  <div className="font-medium text-muted-foreground">Scorecard ID</div>
                  <div className="font-mono text-xs">{item.trace.scorecardId}</div>
                </div>
                
                {item.trace.prNumber && (
                  <div>
                    <div className="font-medium text-muted-foreground">PR Number</div>
                    <div className="flex items-center gap-2">
                      <GitBranch className="h-4 w-4" />
                      <span>#{item.trace.prNumber}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex flex-wrap gap-3 pt-4 border-t">
          <Button 
            onClick={() => onApproveAndPR(item.id)}
            className="bg-success hover:bg-success/90 text-success-foreground"
          >
            <CheckCircle2 className="h-4 w-4 mr-2" />
            Approve & Create PR
          </Button>
          
          <Button 
            variant="outline"
            onClick={() => onRequestChanges(item.id)}
          >
            <XCircle className="h-4 w-4 mr-2" />
            Request Changes
          </Button>
          
          <Button 
            variant="outline"
            onClick={() => onRegenerate(item.id)}
          >
            <ArrowRight className="h-4 w-4 mr-2" />
            Regenerate
          </Button>
        </div>
      </div>
    </div>
  );
}