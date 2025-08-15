import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, RefreshCw, GitBranch, FileSpreadsheet, Hash, Database } from "lucide-react";
import { ReviewItem, ReviewStatus, ChangeType, apiListReviewItems, apiGetReviewItem, apiApproveAndPR, apiRequestChanges, apiRegenerate } from "@/App";
import { ReviewItemDrawer } from "@/components/ReviewItemDrawer";
import { useToast } from "@/hooks/use-toast";

interface ReviewQueueProps {
  selectedRun: string | null;
  onSelectRun: (runId: string | null) => void;
}

const getStatusBadgeVariant = (status: ReviewStatus) => {
  switch (status) {
    case 'passed': return 'default';
    case 'failed_checks': return 'destructive';
    case 'needs_review': return 'secondary';
    case 'human_edited': return 'outline';
    default: return 'secondary';
  }
};

const getChangeTypeBadgeVariant = (changeType: ChangeType) => {
  switch (changeType) {
    case 'semantic': return 'default';
    case 'formatting': return 'secondary';
    case 'new': return 'outline';
    case 'deprecated': return 'destructive';
    default: return 'secondary';
  }
};

const getScoreBadgeColor = (score: number) => {
  if (score >= 90) return 'bg-success text-success-foreground';
  if (score >= 70) return 'bg-warning text-warning-foreground';
  return 'bg-error text-error-foreground';
};

export function ReviewQueue({ selectedRun, onSelectRun }: ReviewQueueProps) {
  const [items, setItems] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedItem, setSelectedItem] = useState<ReviewItem | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [filters, setFilters] = useState({
    status: 'all',
    changeType: 'all',
    scoreBand: 'all',
    runId: selectedRun || 'all',
    search: ''
  });
  const { toast } = useToast();

  const loadItems = async () => {
    setLoading(true);
    try {
      const filterParams = {
        status: filters.status && filters.status !== 'all' ? filters.status as ReviewStatus : undefined,
        change: filters.changeType && filters.changeType !== 'all' ? filters.changeType as ChangeType : undefined,
        scoreBand: filters.scoreBand && filters.scoreBand !== 'all' ? filters.scoreBand : undefined,
        runId: filters.runId && filters.runId !== 'all' ? filters.runId : undefined,
        search: filters.search || undefined
      };
      const data = await apiListReviewItems(filterParams);
      setItems(data);
    } catch (error) {
      toast({
        title: "Error loading review items",
        description: "Failed to fetch review queue data",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadItems();
  }, [filters]);

  useEffect(() => {
    if (selectedRun !== filters.runId) {
      setFilters(prev => ({ ...prev, runId: selectedRun || 'all' }));
    }
  }, [selectedRun]);

  const handleItemClick = async (item: ReviewItem) => {
    try {
      const fullItem = await apiGetReviewItem(item.id);
      setSelectedItem(fullItem);
      setDrawerOpen(true);
    } catch (error) {
      toast({
        title: "Error loading item details",
        description: "Failed to fetch review item details",
        variant: "destructive"
      });
    }
  };

  const handleApproveAndPR = async (id: string) => {
    try {
      const result = await apiApproveAndPR(id);
      toast({
        title: "Approved and PR created",
        description: `Pull request #${result.prNumber} has been created`
      });
      setDrawerOpen(false);
      loadItems();
    } catch (error) {
      toast({
        title: "Error creating PR",
        description: "Failed to approve and create pull request",
        variant: "destructive"
      });
    }
  };

  const handleRequestChanges = async (id: string) => {
    try {
      await apiRequestChanges(id);
      toast({
        title: "Changes requested",
        description: "Review item has been marked for changes"
      });
      setDrawerOpen(false);
      loadItems();
    } catch (error) {
      toast({
        title: "Error requesting changes",
        description: "Failed to request changes",
        variant: "destructive"
      });
    }
  };

  const handleRegenerate = async (id: string) => {
    try {
      await apiRegenerate(id);
      toast({
        title: "Regeneration started",
        description: "The requirement is being regenerated"
      });
      setDrawerOpen(false);
      loadItems();
    } catch (error) {
      toast({
        title: "Error regenerating",
        description: "Failed to start regeneration",
        variant: "destructive"
      });
    }
  };

  return (
    <div className="space-y-6">
      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Search className="h-5 w-5" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select value={filters.status} onValueChange={(value) => setFilters(prev => ({ ...prev, status: value }))}>
                <SelectTrigger>
                  <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  <SelectItem value="needs_review">Needs review</SelectItem>
                  <SelectItem value="failed_checks">Failed checks</SelectItem>
                  <SelectItem value="passed">Passed</SelectItem>
                  <SelectItem value="human_edited">Human edited</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="changeType">Change Type</Label>
              <Select value={filters.changeType} onValueChange={(value) => setFilters(prev => ({ ...prev, changeType: value }))}>
                <SelectTrigger>
                  <SelectValue placeholder="All types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All types</SelectItem>
                  <SelectItem value="semantic">Semantic</SelectItem>
                  <SelectItem value="formatting">Formatting</SelectItem>
                  <SelectItem value="new">New</SelectItem>
                  <SelectItem value="deprecated">Deprecated</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="scoreBand">Score Band</Label>
              <Select value={filters.scoreBand} onValueChange={(value) => setFilters(prev => ({ ...prev, scoreBand: value }))}>
                <SelectTrigger>
                  <SelectValue placeholder="All scores" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All scores</SelectItem>
                  <SelectItem value=">=90">≥90</SelectItem>
                  <SelectItem value="70-89">70–89</SelectItem>
                  <SelectItem value="<70">&lt;70</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="runId">Run</Label>
              <Select value={filters.runId} onValueChange={(value) => setFilters(prev => ({ ...prev, runId: value }))}>
                <SelectTrigger>
                  <SelectValue placeholder="All runs" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All runs</SelectItem>
                  <SelectItem value="run-2024-01-15">run-2024-01-15</SelectItem>
                  <SelectItem value="run-2024-01-14">run-2024-01-14</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2 lg:col-span-2">
              <Label htmlFor="search">Search</Label>
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="search"
                  placeholder="Search title or REQ ID..."
                  value={filters.search}
                  onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                  className="pl-10"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 mt-4">
            <Button 
              variant="outline" 
              size="sm"
              onClick={loadItems}
              disabled={loading}
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            {selectedRun && (
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => {
                  onSelectRun(null);
                  setFilters(prev => ({ ...prev, runId: 'all' }));
                }}
              >
                Clear Run Filter
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle>Review Items ({items.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : items.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No review items found matching the current filters
            </div>
          ) : (
            <div className="space-y-2">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between p-4 rounded-lg border hover:bg-accent/50 cursor-pointer transition-colors"
                  onClick={() => handleItemClick(item)}
                >
                  <div className="flex items-center gap-4 flex-1">
                    <Badge variant={getStatusBadgeVariant(item.status)}>
                      {item.status.replace('_', ' ')}
                    </Badge>
                    
                    <div className="flex-1">
                      <div className="font-medium">{item.title}</div>
                      <div className="text-sm text-muted-foreground">{item.requirementId}</div>
                    </div>
                    
                    <Badge variant={getChangeTypeBadgeVariant(item.changeType)}>
                      {item.changeType}
                    </Badge>
                    
                    <div className="text-sm text-muted-foreground">{item.trace.runId}</div>
                    
                    <div className="text-sm text-muted-foreground">
                      {new Date(item.updatedAt).toLocaleDateString()}
                    </div>
                    
                    <div className={`px-2 py-1 rounded-full text-xs font-medium ${getScoreBadgeColor(item.score)}`}>
                      {item.score}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Drawer open={drawerOpen} onOpenChange={setDrawerOpen}>
        <DrawerContent className="max-h-[90vh]">
          {selectedItem && (
            <ReviewItemDrawer
              item={selectedItem}
              onApproveAndPR={handleApproveAndPR}
              onRequestChanges={handleRequestChanges}
              onRegenerate={handleRegenerate}
            />
          )}
        </DrawerContent>
      </Drawer>
    </div>
  );
}