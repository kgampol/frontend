import { useState, useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ReviewQueue } from "@/components/ReviewQueue";
import { RunsTab } from "@/components/RunsTab";
import { SystemTab } from "@/components/SystemTab";
import { TruthTableTab } from "@/components/TruthTableTab";

// Type definitions
export type ReviewStatus = 'needs_review' | 'passed' | 'failed_checks' | 'human_edited';
export type ChangeType = 'semantic' | 'formatting' | 'new' | 'deprecated';
export type TaskStatus = 'success' | 'pending' | 'error';

export type DeterministicCheck = {
  name: string;
  pass: boolean;
  weight?: number;
  reason?: string;
};

export type ReviewTrace = {
  runId: string;
  sourceUri: string;
  requirementVersion: number;
  model: string;
  promptTemplateId: string;
  inputHash: string;
  outputHash: string;
  pseudoCodeId: string;
  scorecardId: string;
  prNumber?: number | null;
};

export type ReviewItem = {
  id: string;
  requirementId: string;
  title: string;
  changeType: ChangeType;
  status: ReviewStatus;
  score: number;
  oldText: string;
  newText: string;
  pseudoCode: string;
  checks: DeterministicCheck[];
  trace: ReviewTrace;
  createdAt: string;
  updatedAt: string;
};

export type RunSummary = {
  id: string;
  sourceUri: string;
  startedAt: string;
  finishedAt: string;
  status: 'complete' | 'running' | 'failed';
  counts: {
    total: number;
    changed: number;
    semantic: number;
    formatting: number;
    new: number;
    deprecated: number;
  };
  passRate: number;
  avgScore: number;
  autoApproved: number;
  needsReview: number;
  topFailingChecks: Array<{ name: string; failCount: number }>;
};

export type Task = {
  id: string;
  name: string;
  status: TaskStatus;
  runtimeMs?: number;
  startedAt?: string;
  finishedAt?: string;
  worker?: string;
  error?: string;
};

// Mock data
const mockReviewItems: ReviewItem[] = [
  {
    id: "rev-001",
    requirementId: "REQ-2024-001",
    title: "Authentication module must implement OAuth 2.0",
    changeType: "semantic",
    status: "needs_review",
    score: 85,
    oldText: "The system shall provide user authentication.",
    newText: "The authentication module must implement OAuth 2.0 standard with PKCE extension for secure user authentication and authorization.",
    pseudoCode: `function authenticate(credentials) {
  if (!validateOAuth2Format(credentials)) {
    throw new Error("Invalid OAuth 2.0 format");
  }
  
  const token = generatePKCEToken(credentials);
  return verifyTokenWithProvider(token);
}`,
    checks: [
      { name: "Security standard compliance", pass: true, weight: 10, reason: "OAuth 2.0 is industry standard" },
      { name: "PKCE implementation", pass: true, weight: 8, reason: "PKCE extension properly specified" },
      { name: "Error handling coverage", pass: false, weight: 5, reason: "Missing edge case handling" }
    ],
    trace: {
      runId: "run-2024-01-15",
      sourceUri: "s3://requirements-bucket/specs-v2.4.csv",
      requirementVersion: 3,
      model: "gpt-4-turbo",
      promptTemplateId: "security-review-v1.2",
      inputHash: "sha256:a1b2c3d4e5f6",
      outputHash: "sha256:f6e5d4c3b2a1",
      pseudoCodeId: "pc-001-v3",
      scorecardId: "sc-001-v3",
      prNumber: null
    },
    createdAt: "2024-01-15T10:30:00Z",
    updatedAt: "2024-01-15T14:22:00Z"
  },
  {
    id: "rev-002",
    requirementId: "REQ-2024-002",
    title: "Database connection pool size configuration",
    changeType: "formatting",
    status: "passed",
    score: 92,
    oldText: "Database pool should be configurable",
    newText: "The database connection pool size must be configurable via environment variable DB_POOL_SIZE with a default value of 10 connections.",
    pseudoCode: `const dbPoolSize = parseInt(process.env.DB_POOL_SIZE) || 10;
const pool = new ConnectionPool({
  size: dbPoolSize,
  timeout: 30000
});`,
    checks: [
      { name: "Configuration clarity", pass: true, weight: 7, reason: "Environment variable clearly specified" },
      { name: "Default value provided", pass: true, weight: 6, reason: "Sensible default of 10 connections" },
      { name: "Type safety", pass: true, weight: 4, reason: "parseInt with fallback" }
    ],
    trace: {
      runId: "run-2024-01-15",
      sourceUri: "s3://requirements-bucket/specs-v2.4.csv",
      requirementVersion: 2,
      model: "gpt-4-turbo",
      promptTemplateId: "config-review-v1.1",
      inputHash: "sha256:b2c3d4e5f6g7",
      outputHash: "sha256:g7f6e5d4c3b2",
      pseudoCodeId: "pc-002-v2",
      scorecardId: "sc-002-v2",
      prNumber: 1247
    },
    createdAt: "2024-01-15T10:31:00Z",
    updatedAt: "2024-01-15T11:15:00Z"
  },
  {
    id: "rev-003",
    requirementId: "REQ-2024-003",
    title: "API rate limiting implementation",
    changeType: "new",
    status: "failed_checks",
    score: 65,
    oldText: "",
    newText: "All public API endpoints must implement rate limiting with a maximum of 1000 requests per hour per API key.",
    pseudoCode: `class RateLimiter {
  constructor(maxRequests = 1000, windowMs = 3600000) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
    this.requests = new Map();
  }
  
  isAllowed(apiKey) {
    const now = Date.now();
    const requests = this.requests.get(apiKey) || [];
    const validRequests = requests.filter(time => now - time < this.windowMs);
    
    if (validRequests.length >= this.maxRequests) {
      return false;
    }
    
    validRequests.push(now);
    this.requests.set(apiKey, validRequests);
    return true;
  }
}`,
    checks: [
      { name: "Rate limit specification", pass: true, weight: 8, reason: "Clear limit of 1000/hour specified" },
      { name: "Implementation completeness", pass: false, weight: 9, reason: "Missing cleanup mechanism for old entries" },
      { name: "Error response handling", pass: false, weight: 6, reason: "No specification for rate limit exceeded response" }
    ],
    trace: {
      runId: "run-2024-01-15",
      sourceUri: "s3://requirements-bucket/specs-v2.4.csv",
      requirementVersion: 1,
      model: "gpt-4-turbo",
      promptTemplateId: "api-security-v1.0",
      inputHash: "sha256:c3d4e5f6g7h8",
      outputHash: "sha256:h8g7f6e5d4c3",
      pseudoCodeId: "pc-003-v1",
      scorecardId: "sc-003-v1",
      prNumber: null
    },
    createdAt: "2024-01-15T10:32:00Z",
    updatedAt: "2024-01-15T13:45:00Z"
  }
];

const mockRunSummaries: RunSummary[] = [
  {
    id: "run-2024-01-15",
    sourceUri: "s3://requirements-bucket/specs-v2.4.csv",
    startedAt: "2024-01-15T09:00:00Z",
    finishedAt: "2024-01-15T09:47:23Z",
    status: "complete",
    counts: {
      total: 156,
      changed: 23,
      semantic: 8,
      formatting: 12,
      new: 2,
      deprecated: 1
    },
    passRate: 87.2,
    avgScore: 83.4,
    autoApproved: 20,
    needsReview: 3,
    topFailingChecks: [
      { name: "Error response handling", failCount: 5 },
      { name: "Implementation completeness", failCount: 3 },
      { name: "Edge case coverage", failCount: 2 }
    ]
  },
  {
    id: "run-2024-01-14",
    sourceUri: "s3://requirements-bucket/specs-v2.3.csv",
    startedAt: "2024-01-14T09:00:00Z",
    finishedAt: "2024-01-14T09:52:16Z",
    status: "complete",
    counts: {
      total: 153,
      changed: 18,
      semantic: 6,
      formatting: 9,
      new: 3,
      deprecated: 0
    },
    passRate: 91.5,
    avgScore: 86.1,
    autoApproved: 17,
    needsReview: 1,
    topFailingChecks: [
      { name: "Type safety", failCount: 3 },
      { name: "Configuration clarity", failCount: 2 }
    ]
  }
];

const mockTasks: Task[] = [
  {
    id: "task-001",
    name: "Process requirements CSV upload",
    status: "success",
    runtimeMs: 47230,
    startedAt: "2024-01-15T09:00:00Z",
    finishedAt: "2024-01-15T09:00:47Z",
    worker: "worker-node-3"
  },
  {
    id: "task-002", 
    name: "Generate pseudo-code for REQ-2024-003",
    status: "pending",
    startedAt: "2024-01-15T14:30:00Z",
    worker: "worker-node-1"
  },
  {
    id: "task-003",
    name: "Run deterministic checks batch",
    status: "error",
    runtimeMs: 12450,
    startedAt: "2024-01-15T14:25:00Z",
    finishedAt: "2024-01-15T14:25:12Z",
    worker: "worker-node-2",
    error: "Failed to connect to scoring service: Connection timeout after 10s"
  }
];

// Mock API functions
export const apiListReviewItems = async (filters?: {
  status?: ReviewStatus;
  change?: ChangeType;
  scoreBand?: string;
  runId?: string;
  search?: string;
}): Promise<ReviewItem[]> => {
  await new Promise(resolve => setTimeout(resolve, 300));
  
  let filtered = [...mockReviewItems];
  
  if (filters?.status) {
    filtered = filtered.filter(item => item.status === filters.status);
  }
  if (filters?.change) {
    filtered = filtered.filter(item => item.changeType === filters.change);
  }
  if (filters?.scoreBand) {
    filtered = filtered.filter(item => {
      if (filters.scoreBand === '>=90') return item.score >= 90;
      if (filters.scoreBand === '70-89') return item.score >= 70 && item.score < 90;
      if (filters.scoreBand === '<70') return item.score < 70;
      return true;
    });
  }
  if (filters?.runId) {
    filtered = filtered.filter(item => item.trace.runId === filters.runId);
  }
  if (filters?.search) {
    const search = filters.search.toLowerCase();
    filtered = filtered.filter(item => 
      item.title.toLowerCase().includes(search) || 
      item.requirementId.toLowerCase().includes(search)
    );
  }
  
  return filtered;
};

export const apiGetReviewItem = async (id: string): Promise<ReviewItem> => {
  await new Promise(resolve => setTimeout(resolve, 200));
  const item = mockReviewItems.find(item => item.id === id);
  if (!item) throw new Error('Review item not found');
  return item;
};

export const apiApproveAndPR = async (id: string): Promise<{ prNumber: number }> => {
  await new Promise(resolve => setTimeout(resolve, 1000));
  return { prNumber: Math.floor(Math.random() * 1000) + 1000 };
};

export const apiRequestChanges = async (id: string): Promise<{ ok: true }> => {
  await new Promise(resolve => setTimeout(resolve, 500));
  return { ok: true };
};

export const apiRegenerate = async (id: string): Promise<{ ok: true }> => {
  await new Promise(resolve => setTimeout(resolve, 1500));
  return { ok: true };
};

export const apiListRuns = async (): Promise<RunSummary[]> => {
  await new Promise(resolve => setTimeout(resolve, 400));
  return mockRunSummaries;
};

export const apiGetRun = async (id: string): Promise<RunSummary> => {
  await new Promise(resolve => setTimeout(resolve, 200));
  const run = mockRunSummaries.find(run => run.id === id);
  if (!run) throw new Error('Run not found');
  return run;
};

export const apiListTasks = async (search?: string, status?: TaskStatus): Promise<Task[]> => {
  await new Promise(resolve => setTimeout(resolve, 250));
  
  let filtered = [...mockTasks];
  
  if (status) {
    filtered = filtered.filter(task => task.status === status);
  }
  if (search) {
    const searchLower = search.toLowerCase();
    filtered = filtered.filter(task => 
      task.name.toLowerCase().includes(searchLower) ||
      task.id.toLowerCase().includes(searchLower)
    );
  }
  
  return filtered;
};

export const apiGetTask = async (id: string): Promise<Task> => {
  await new Promise(resolve => setTimeout(resolve, 200));
  const task = mockTasks.find(task => task.id === id);
  if (!task) throw new Error('Task not found');
  return task;
};

export const apiGetTaskLogs = async (id: string): Promise<string> => {
  await new Promise(resolve => setTimeout(resolve, 300));
  return `[2024-01-15T14:30:15.234Z] INFO: Starting task ${id}
[2024-01-15T14:30:15.245Z] DEBUG: Initializing worker connection
[2024-01-15T14:30:15.267Z] INFO: Connected to worker-node-1
[2024-01-15T14:30:16.123Z] DEBUG: Processing requirement REQ-2024-003
[2024-01-15T14:30:18.456Z] INFO: Generated initial pseudo-code draft
[2024-01-15T14:30:20.789Z] DEBUG: Running optimization passes
[2024-01-15T14:30:22.345Z] WARNING: Optimization pass 3 took longer than expected
[2024-01-15T14:30:25.678Z] INFO: Pseudo-code generation completed
[2024-01-15T14:30:25.890Z] DEBUG: Cleaning up temporary resources`;
};

export const apiRetryTask = async (id: string): Promise<{ ok: true }> => {
  await new Promise(resolve => setTimeout(resolve, 500));
  return { ok: true };
};

const App = () => {
  const [activeTab, setActiveTab] = useState("review");
  const [selectedRun, setSelectedRun] = useState<string | null>(null);

  return (
    <TooltipProvider>
      <div className="min-h-screen bg-gradient-to-br from-background to-accent/30">
        <div className="container mx-auto py-6">
          <div className="mb-8">
            <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent">
              Requirements Review System
            </h1>
            <p className="text-muted-foreground mt-2">
              Manage requirement changes, review processes, and system monitoring
            </p>
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-4 bg-card shadow-sm">
              <TabsTrigger value="review">Review Queue</TabsTrigger>
              <TabsTrigger value="runs">Runs</TabsTrigger>
              <TabsTrigger value="system">System</TabsTrigger>
              <TabsTrigger value="truth-table">Truth Table</TabsTrigger>
            </TabsList>

            <TabsContent value="review" className="mt-6">
              <ReviewQueue 
                selectedRun={selectedRun}
                onSelectRun={setSelectedRun}
              />
            </TabsContent>

            <TabsContent value="runs" className="mt-6">
              <RunsTab 
                onOpenInReview={(runId) => {
                  setSelectedRun(runId);
                  setActiveTab("review");
                }}
              />
            </TabsContent>

            <TabsContent value="system" className="mt-6">
              <SystemTab />
            </TabsContent>

            <TabsContent value="truth-table" className="mt-6">
              <TruthTableTab />
            </TabsContent>
          </Tabs>
        </div>
      </div>
      
      <Toaster />
      <Sonner />
    </TooltipProvider>
  );
};

export default App;