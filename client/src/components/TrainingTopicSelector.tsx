import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Check, Monitor, Camera, Smartphone, Truck, MapPin, Wrench, Map, FileText, Trophy, Shield, Bell, Settings } from "lucide-react";

interface TrainingTopicSelectorProps {
  selectedTopic: string | null;
  onSelect: (topic: string) => void;
}

interface TopicConfig {
  name: string;
  icon: typeof Monitor;
  color: string;
  bgColor: string;
  borderColor: string;
  textColor: string;
  iconBg: string;
  durationMinutes: number;
}

const COMPLETE_PRODUCT_TOPICS: TopicConfig[] = [
  {
    name: "Azuga UI (Portal for admin and fleet manager)",
    icon: Monitor,
    color: "blue",
    bgColor: "bg-blue-50 dark:bg-blue-950/30",
    borderColor: "border-blue-400 dark:border-blue-500",
    textColor: "text-blue-700 dark:text-blue-300",
    iconBg: "bg-blue-100 dark:bg-blue-900/50",
    durationMinutes: 60
  },
  {
    name: "Azuga Dashcam (Portal for admin and fleet manager)",
    icon: Camera,
    color: "cyan",
    bgColor: "bg-cyan-50 dark:bg-cyan-950/30",
    borderColor: "border-cyan-400 dark:border-cyan-500",
    textColor: "text-cyan-700 dark:text-cyan-300",
    iconBg: "bg-cyan-100 dark:bg-cyan-900/50",
    durationMinutes: 60
  },
  {
    name: "Azuga AFM (Azuga Fleet Mobile app)",
    icon: Smartphone,
    color: "indigo",
    bgColor: "bg-indigo-50 dark:bg-indigo-950/30",
    borderColor: "border-indigo-400 dark:border-indigo-500",
    textColor: "text-indigo-700 dark:text-indigo-300",
    iconBg: "bg-indigo-100 dark:bg-indigo-900/50",
    durationMinutes: 60
  },
  {
    name: "Azuga ELD",
    icon: Truck,
    color: "violet",
    bgColor: "bg-violet-50 dark:bg-violet-950/30",
    borderColor: "border-violet-400 dark:border-violet-500",
    textColor: "text-violet-700 dark:text-violet-300",
    iconBg: "bg-violet-100 dark:bg-violet-900/50",
    durationMinutes: 60
  },
  {
    name: "Azuga Routes",
    icon: MapPin,
    color: "purple",
    bgColor: "bg-purple-50 dark:bg-purple-950/30",
    borderColor: "border-purple-400 dark:border-purple-500",
    textColor: "text-purple-700 dark:text-purple-300",
    iconBg: "bg-purple-100 dark:bg-purple-900/50",
    durationMinutes: 60
  },
];

const MODULE_BASED_TOPICS: TopicConfig[] = [
  {
    name: "Azuga UI - Account setup",
    icon: Settings,
    color: "sky",
    bgColor: "bg-sky-50 dark:bg-sky-950/30",
    borderColor: "border-sky-400 dark:border-sky-500",
    textColor: "text-sky-700 dark:text-sky-300",
    iconBg: "bg-sky-100 dark:bg-sky-900/50",
    durationMinutes: 30
  },
  {
    name: "Azuga UI - Maintenance",
    icon: Wrench,
    color: "orange",
    bgColor: "bg-orange-50 dark:bg-orange-950/30",
    borderColor: "border-orange-400 dark:border-orange-500",
    textColor: "text-orange-700 dark:text-orange-300",
    iconBg: "bg-orange-100 dark:bg-orange-900/50",
    durationMinutes: 30
  },
  {
    name: "Azuga UI - Live maps",
    icon: Map,
    color: "emerald",
    bgColor: "bg-emerald-50 dark:bg-emerald-950/30",
    borderColor: "border-emerald-400 dark:border-emerald-500",
    textColor: "text-emerald-700 dark:text-emerald-300",
    iconBg: "bg-emerald-100 dark:bg-emerald-900/50",
    durationMinutes: 30
  },
  {
    name: "Azuga UI - Reports",
    icon: FileText,
    color: "teal",
    bgColor: "bg-teal-50 dark:bg-teal-950/30",
    borderColor: "border-teal-400 dark:border-teal-500",
    textColor: "text-teal-700 dark:text-teal-300",
    iconBg: "bg-teal-100 dark:bg-teal-900/50",
    durationMinutes: 30
  },
  {
    name: "Azuga UI - Rewards",
    icon: Trophy,
    color: "amber",
    bgColor: "bg-amber-50 dark:bg-amber-950/30",
    borderColor: "border-amber-400 dark:border-amber-500",
    textColor: "text-amber-700 dark:text-amber-300",
    iconBg: "bg-amber-100 dark:bg-amber-900/50",
    durationMinutes: 30
  },
  {
    name: "Azuga UI - Geofences",
    icon: Shield,
    color: "lime",
    bgColor: "bg-lime-50 dark:bg-lime-950/30",
    borderColor: "border-lime-400 dark:border-lime-500",
    textColor: "text-lime-700 dark:text-lime-300",
    iconBg: "bg-lime-100 dark:bg-lime-900/50",
    durationMinutes: 30
  },
  {
    name: "Azuga UI - Alerts",
    icon: Bell,
    color: "rose",
    bgColor: "bg-rose-50 dark:bg-rose-950/30",
    borderColor: "border-rose-400 dark:border-rose-500",
    textColor: "text-rose-700 dark:text-rose-300",
    iconBg: "bg-rose-100 dark:bg-rose-900/50",
    durationMinutes: 30
  },
];

export default function TrainingTopicSelector({
  selectedTopic,
  onSelect,
}: TrainingTopicSelectorProps) {
  return (
    <div className="space-y-8">
      <div>
        <div className="text-center mb-6">
          <h3 className="text-xl font-semibold mb-2">Choose Your Training Topic</h3>
          <p className="text-sm text-muted-foreground">Select the area where you need training</p>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div>
          <div className="mb-4 pb-2 border-b">
            <h4 className="text-lg font-semibold flex items-center gap-2">
              <div className="h-1 w-1 rounded-full bg-blue-500"></div>
              Complete Product Training
            </h4>
            <p className="text-xs text-muted-foreground ml-3">60-minute comprehensive sessions</p>
          </div>
          <div className="grid gap-3">
            {COMPLETE_PRODUCT_TOPICS.map((topic) => {
              const isSelected = selectedTopic === topic.name;
              const Icon = topic.icon;
              return (
                <Card
                  key={topic.name}
                  className={`relative overflow-hidden cursor-pointer transition-all hover-elevate active-elevate-2 ${
                    isSelected
                      ? `${topic.borderColor} ${topic.bgColor} border-2 shadow-md`
                      : "border-border hover:border-muted-foreground/30"
                  }`}
                  onClick={() => onSelect(topic.name)}
                  data-testid={`topic-${topic.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
                >
                  <div className="p-4 flex items-start gap-3">
                    <div className={`p-2.5 rounded-lg ${topic.iconBg} flex-shrink-0`}>
                      <Icon className={`h-5 w-5 ${topic.textColor}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`font-semibold text-sm leading-tight ${isSelected ? topic.textColor : ""}`}>
                        {topic.name}
                      </p>
                      <Badge 
                        variant="secondary" 
                        className="mt-1.5 text-xs"
                        data-testid={`badge-duration-${topic.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
                      >
                        {topic.durationMinutes} min session
                      </Badge>
                    </div>
                    {isSelected && (
                      <div className={`p-1.5 rounded-full ${topic.borderColor.replace('border-', 'bg-')}`}>
                        <Check className="h-4 w-4 text-white" data-testid="icon-selected" />
                      </div>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        </div>

        <div>
          <div className="mb-4 pb-2 border-b">
            <h4 className="text-lg font-semibold flex items-center gap-2">
              <div className="h-1 w-1 rounded-full bg-purple-500"></div>
              Module-based Training
            </h4>
            <p className="text-xs text-muted-foreground ml-3">30-minute focused sessions</p>
          </div>
          <div className="grid gap-3">
            {MODULE_BASED_TOPICS.map((topic) => {
              const isSelected = selectedTopic === topic.name;
              const Icon = topic.icon;
              return (
                <Card
                  key={topic.name}
                  className={`relative overflow-hidden cursor-pointer transition-all hover-elevate active-elevate-2 ${
                    isSelected
                      ? `${topic.borderColor} ${topic.bgColor} border-2 shadow-md`
                      : "border-border hover:border-muted-foreground/30"
                  }`}
                  onClick={() => onSelect(topic.name)}
                  data-testid={`topic-${topic.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
                >
                  <div className="p-4 flex items-start gap-3">
                    <div className={`p-2.5 rounded-lg ${topic.iconBg} flex-shrink-0`}>
                      <Icon className={`h-5 w-5 ${topic.textColor}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`font-semibold text-sm leading-tight ${isSelected ? topic.textColor : ""}`}>
                        {topic.name}
                      </p>
                      <Badge 
                        variant="secondary" 
                        className="mt-1.5 text-xs"
                        data-testid={`badge-duration-${topic.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
                      >
                        {topic.durationMinutes} min session
                      </Badge>
                    </div>
                    {isSelected && (
                      <div className={`p-1.5 rounded-full ${topic.borderColor.replace('border-', 'bg-')}`}>
                        <Check className="h-4 w-4 text-white" data-testid="icon-selected" />
                      </div>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex justify-center pt-4">
        <Button
          onClick={() => selectedTopic && onSelect(selectedTopic)}
          disabled={!selectedTopic}
          size="lg"
          className="min-w-64"
          data-testid="button-continue-to-date"
        >
          Continue to Date Selection
        </Button>
      </div>
    </div>
  );
}
