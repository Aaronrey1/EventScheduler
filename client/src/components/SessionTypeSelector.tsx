import { Card } from "@/components/ui/card";
import { User, Users } from "lucide-react";

interface SessionTypeSelectorProps {
  selectedType: "one-to-one" | "group" | null;
  onSelect: (type: "one-to-one" | "group") => void;
}

export default function SessionTypeSelector({ selectedType, onSelect }: SessionTypeSelectorProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <Card
        className={`p-6 cursor-pointer transition-all hover-elevate ${
          selectedType === "one-to-one" ? "border-2 border-primary" : ""
        }`}
        onClick={() => onSelect("one-to-one")}
        data-testid="card-session-one-to-one"
      >
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
            <User className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h3 className="font-semibold text-lg">1-to-1 Training</h3>
            <p className="text-sm text-muted-foreground mt-1">
              A personalized session tailored specifically for your company
            </p>
          </div>
        </div>
      </Card>

      <Card
        className={`p-6 cursor-pointer transition-all hover-elevate ${
          selectedType === "group" ? "border-2 border-primary" : ""
        }`}
        onClick={() => onSelect("group")}
        data-testid="card-session-group"
      >
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
            <Users className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h3 className="font-semibold text-lg">Group Training</h3>
            <p className="text-sm text-muted-foreground mt-1">
              A shared session where participants from multiple companies join together to learn and exchange insights
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
