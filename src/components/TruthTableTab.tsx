import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Database } from "lucide-react";

export function TruthTableTab() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Truth Table</h2>
        <p className="text-muted-foreground">Reference data and validation rules</p>
      </div>

      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            Coming Soon
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-12">
            <div className="mb-4">
              <Database className="h-16 w-16 mx-auto text-muted-foreground/50" />
            </div>
            <h3 className="text-lg font-medium mb-2">Truth Table Integration</h3>
            <p className="text-muted-foreground max-w-md mx-auto">
              This section will contain reference data, validation rules, and truth tables 
              for requirement verification. We'll wire this up in a future iteration.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}