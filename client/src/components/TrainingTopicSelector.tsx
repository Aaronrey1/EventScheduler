import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Check, Package, Puzzle } from "lucide-react";

interface TrainingTopicSelectorProps {
  selectedTopic: string | null;
  onSelect: (topic: string) => void;
}

const COMPLETE_PRODUCT_TOPICS = [
  "Azuga UI (Portal for admin and fleet manager)",
  "Azuga Dashcam (Portal for admin and fleet manager)",
  "Azuga AFM (Azuga Fleet Mobile app)",
  "Azuga ELD",
  "Azuga Routes",
];

const MODULE_BASED_TOPICS = [
  "Azuga UI - Maintenance",
  "Azuga UI - Live maps",
  "Azuga UI - Reports",
  "Azuga UI - Rewards",
  "Azuga UI - Geofences",
  "Azuga UI - Alerts",
  "Azuga UI - Account setup",
];

export default function TrainingTopicSelector({
  selectedTopic,
  onSelect,
}: TrainingTopicSelectorProps) {
  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-2 gap-6">
        <div className="space-y-3">
          <div className="flex items-center gap-2 mb-3">
            <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900/30">
              <Package className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <h4 className="text-base font-semibold">Complete Product Training</h4>
              <p className="text-xs text-muted-foreground">
                Full product coverage
              </p>
            </div>
          </div>
          <div className="grid gap-2">
            {COMPLETE_PRODUCT_TOPICS.map((topic) => {
              const isSelected = selectedTopic === topic;
              return (
                <Card
                  key={topic}
                  className={`p-3 cursor-pointer transition-all hover-elevate active-elevate-2 ${
                    isSelected
                      ? "border-blue-500 bg-blue-50 dark:bg-blue-950/50 shadow-sm"
                      : "border-border"
                  }`}
                  onClick={() => onSelect(topic)}
                  data-testid={`topic-${topic.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className={`font-medium text-sm ${isSelected ? "text-blue-700 dark:text-blue-300" : ""}`}>
                      {topic}
                    </p>
                    {isSelected && (
                      <div className="p-1 rounded-full bg-blue-600 dark:bg-blue-500">
                        <Check className="h-3 w-3 text-white" data-testid="icon-selected" />
                      </div>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center gap-2 mb-3">
            <div className="p-2 rounded-lg bg-purple-100 dark:bg-purple-900/30">
              <Puzzle className="h-5 w-5 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <h4 className="text-base font-semibold">Module-based Training</h4>
              <p className="text-xs text-muted-foreground">
                Specific UI modules
              </p>
            </div>
          </div>
          <div className="grid gap-2">
            {MODULE_BASED_TOPICS.map((topic) => {
              const isSelected = selectedTopic === topic;
              return (
                <Card
                  key={topic}
                  className={`p-3 cursor-pointer transition-all hover-elevate active-elevate-2 ${
                    isSelected
                      ? "border-purple-500 bg-purple-50 dark:bg-purple-950/50 shadow-sm"
                      : "border-border"
                  }`}
                  onClick={() => onSelect(topic)}
                  data-testid={`topic-${topic.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className={`font-medium text-sm ${isSelected ? "text-purple-700 dark:text-purple-300" : ""}`}>
                      {topic}
                    </p>
                    {isSelected && (
                      <div className="p-1 rounded-full bg-purple-600 dark:bg-purple-500">
                        <Check className="h-3 w-3 text-white" data-testid="icon-selected" />
                      </div>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex justify-end pt-4">
        <Button
          onClick={() => selectedTopic && onSelect(selectedTopic)}
          disabled={!selectedTopic}
          size="lg"
          data-testid="button-continue-to-date"
        >
          Continue to Date Selection
        </Button>
      </div>
    </div>
  );
}
