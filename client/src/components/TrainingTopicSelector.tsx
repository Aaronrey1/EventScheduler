import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Check } from "lucide-react";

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
      <div>
        <h4 className="text-base font-semibold mb-3">Complete Product Training</h4>
        <p className="text-sm text-muted-foreground mb-4">
          Comprehensive training covering the entire product
        </p>
        <div className="grid gap-3">
          {COMPLETE_PRODUCT_TOPICS.map((topic) => (
            <Card
              key={topic}
              className={`p-4 cursor-pointer transition-all hover-elevate active-elevate-2 ${
                selectedTopic === topic
                  ? "border-primary bg-primary/5"
                  : "border-border"
              }`}
              onClick={() => onSelect(topic)}
              data-testid={`topic-${topic.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{topic}</p>
                </div>
                {selectedTopic === topic && (
                  <Check className="h-5 w-5 text-primary" data-testid="icon-selected" />
                )}
              </div>
            </Card>
          ))}
        </div>
      </div>

      <div>
        <h4 className="text-base font-semibold mb-3">Module-based Training</h4>
        <p className="text-sm text-muted-foreground mb-4">
          Focused training on specific Azuga UI modules
        </p>
        <div className="grid gap-3">
          {MODULE_BASED_TOPICS.map((topic) => (
            <Card
              key={topic}
              className={`p-4 cursor-pointer transition-all hover-elevate active-elevate-2 ${
                selectedTopic === topic
                  ? "border-primary bg-primary/5"
                  : "border-border"
              }`}
              onClick={() => onSelect(topic)}
              data-testid={`topic-${topic.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{topic}</p>
                </div>
                {selectedTopic === topic && (
                  <Check className="h-5 w-5 text-primary" data-testid="icon-selected" />
                )}
              </div>
            </Card>
          ))}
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
