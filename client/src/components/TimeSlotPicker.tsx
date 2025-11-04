import { Button } from "@/components/ui/button";
import { Clock } from "lucide-react";

interface TimeSlot {
  id: string;
  startTime: string;
  endTime: string;
  available: boolean;
  remainingSpots?: number;
  maxCapacity?: number;
}

interface TimeSlotPickerProps {
  slots: TimeSlot[];
  selectedSlot: string | null;
  onSelectSlot: (slotId: string) => void;
  sessionType: "one-to-one" | "group";
}

export default function TimeSlotPicker({ slots, selectedSlot, onSelectSlot, sessionType }: TimeSlotPickerProps) {
  if (slots.length === 0) {
    return (
      <div className="text-center py-12">
        <Clock className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
        <p className="text-muted-foreground">No available time slots for this date</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
      {slots.map((slot) => {
        const isSelected = selectedSlot === slot.id;
        const showCapacity = sessionType === "group" && slot.remainingSpots !== undefined;
        
        return (
          <Button
            key={slot.id}
            variant={isSelected ? "default" : "outline"}
            onClick={() => slot.available && onSelectSlot(slot.id)}
            disabled={!slot.available}
            data-testid={`button-timeslot-${slot.startTime}`}
            className="h-auto flex-col gap-1 py-3"
          >
            <span className="font-semibold">
              {slot.startTime} - {slot.endTime}
            </span>
            {showCapacity && slot.available && (
              <span className="text-xs opacity-80">
                {slot.remainingSpots} of {slot.maxCapacity} spots left
              </span>
            )}
            {!slot.available && (
              <span className="text-xs">Full</span>
            )}
          </Button>
        );
      })}
    </div>
  );
}
