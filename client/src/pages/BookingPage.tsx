import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import SessionTypeSelector from "@/components/SessionTypeSelector";
import TrainingTopicSelector from "@/components/TrainingTopicSelector";
import CalendarView from "@/components/CalendarView";
import TimeSlotPicker from "@/components/TimeSlotPicker";
import BookingForm from "@/components/BookingForm";
import BookingConfirmation from "@/components/BookingConfirmation";
import ThemeToggle from "@/components/ThemeToggle";
import { format } from "date-fns";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { TimeSlot, TrainerSettings } from "@shared/schema";

type SlotWithAvailability = TimeSlot & {
  bookedCount: number;
  available: boolean;
  availableForOneToOne: boolean;
  availableForGroup: boolean;
  remainingSpots: number;
};

// Module-based training topics (30 minutes)
const MODULE_BASED_TOPICS = [
  "Azuga UI - Account setup",
  "Azuga UI - Maintenance",
  "Azuga UI - Live maps",
  "Azuga UI - Reports",
  "Azuga UI - Rewards",
  "Azuga UI - Geofences",
  "Azuga UI - Alerts",
];

// Helper function to calculate slot duration in minutes
const getSlotDuration = (startTime: string, endTime: string): number => {
  const [startHour, startMin] = startTime.split(':').map(Number);
  const [endHour, endMin] = endTime.split(':').map(Number);
  const startMinutes = startHour * 60 + startMin;
  const endMinutes = endHour * 60 + endMin;
  return endMinutes - startMinutes;
};

// Helper function to get required duration based on training topic
const getRequiredDuration = (topic: string | null): number => {
  if (!topic) return 60; // Default to 60 minutes
  return MODULE_BASED_TOPICS.includes(topic) ? 30 : 60;
};

export default function BookingPage() {
  const { data: settings } = useQuery<Partial<TrainerSettings>>({
    queryKey: ["/api/public/settings"],
  });

  const [step, setStep] = useState<"type" | "topic" | "date" | "time" | "info" | "confirmed">("type");
  const [sessionType, setSessionType] = useState<"one-to-one" | "group" | null>(null);
  const [trainingTopic, setTrainingTopic] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<SlotWithAvailability | null>(null);
  const [bookingData, setBookingData] = useState<any>(null);

  const { data: slotsWithAvailability = [], isLoading: isLoadingSlots } = useQuery<SlotWithAvailability[]>({
    queryKey: ["/api/slots/availability"],
  });

  const createBookingMutation = useMutation({
    mutationFn: async (data: { slotId: string; customerName: string; customerEmail: string; customerPhone: string; customerCompany?: string; sessionType: string; trainingTopic?: string }) => {
      return await apiRequest("POST", "/api/bookings", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/slots/availability"] });
      queryClient.invalidateQueries({ queryKey: ["/api/bookings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/bookings/details"] });
    },
  });

  // Determine required duration based on training topic (for display purposes)
  const requiredDuration = sessionType === "one-to-one" ? getRequiredDuration(trainingTopic) : 60;

  // Filter slots based on selected session type (no duration filtering)
  // Module-based training (30-min) can use 60-min slots - system will allocate time appropriately
  const availableDates = Array.from(
    new Set(
      slotsWithAvailability
        .filter(slot => {
          // Filter by session type availability only
          const typeMatch = sessionType === "one-to-one" ? slot.availableForOneToOne : 
                           sessionType === "group" ? slot.availableForGroup : 
                           slot.available;
          
          return typeMatch;
        })
        .map(slot => slot.date)
    )
  );

  // Helper to split 60-min slots into 30-min options for Module-based training
  const splitSlotIntoHalves = (slot: SlotWithAvailability) => {
    const [startHour, startMin] = slot.startTime.split(':').map(Number);
    const [endHour, endMin] = slot.endTime.split(':').map(Number);
    const duration = getSlotDuration(slot.startTime, slot.endTime);
    
    if (duration !== 60) return [slot]; // Only split 60-min slots
    
    // Calculate midpoint
    const totalMinutes = startMin + 30;
    const midHour = totalMinutes >= 60 ? startHour + 1 : startHour;
    const midMin = totalMinutes >= 60 ? totalMinutes - 60 : totalMinutes;
    const midTime = `${String(midHour).padStart(2, '0')}:${String(midMin).padStart(2, '0')}`;
    
    // Return two 30-min virtual slots with unique IDs for React keys
    return [
      {
        ...slot,
        id: `${slot.id}-first`, // Unique ID for first half
        originalSlotId: slot.id, // Keep original ID for booking
        endTime: midTime,
        displayLabel: `${slot.startTime} - ${midTime}`,
      },
      {
        ...slot,
        id: `${slot.id}-second`, // Unique ID for second half
        originalSlotId: slot.id, // Keep original ID for booking
        startTime: midTime,
        displayLabel: `${midTime} - ${slot.endTime}`,
      }
    ];
  };

  const availableSlots = selectedDate
    ? slotsWithAvailability
        .filter(slot => slot.date === format(selectedDate, "yyyy-MM-dd"))
        .filter(slot => {
          // Filter by session type availability only
          const typeMatch = sessionType === "one-to-one" ? slot.availableForOneToOne : 
                           sessionType === "group" ? slot.availableForGroup : 
                           slot.available;
          
          return typeMatch;
        })
        .flatMap(slot => {
          // For Module-based training (30 min), split 60-min slots into two 30-min options
          const isModuleBased = trainingTopic && MODULE_BASED_TOPICS.includes(trainingTopic);
          if (isModuleBased && sessionType === "one-to-one") {
            return splitSlotIntoHalves(slot);
          }
          return [slot];
        })
        .sort((a, b) => a.startTime.localeCompare(b.startTime)) // Sort by time ascending
        .map(slot => ({
          id: slot.id,
          originalSlotId: (slot as any).originalSlotId, // Preserve for virtual split slots
          startTime: slot.startTime,
          endTime: slot.endTime,
          available: slot.available,
          remainingSpots: slot.remainingSpots,
          maxCapacity: slot.maxCapacity,
          date: slot.date,
        }))
    : [];

  const handleSessionTypeSelect = (type: "one-to-one" | "group") => {
    setSessionType(type);
    setTrainingTopic(null);
    setSelectedDate(null);
    setSelectedSlot(null);
    // Only show topic selection for 1-to-1 sessions
    setStep(type === "one-to-one" ? "topic" : "date");
  };

  const handleTopicSelect = (topic: string) => {
    setTrainingTopic(topic);
    setSelectedDate(null);
    setSelectedSlot(null);
    setStep("date");
  };

  const handleDateSelect = (date: Date) => {
    setSelectedDate(date);
    setSelectedSlot(null);
    setStep("time");
  };

  const handleSlotSelect = (slotId: string) => {
    // Find the virtual slot from availableSlots (which may have split 30-min slots)
    const virtualSlot = availableSlots.find(s => s.id === slotId);
    if (!virtualSlot) return;
    
    // Get the original slot ID (for virtual split slots, this is the 60-min slot ID)
    const originalId = virtualSlot.originalSlotId || virtualSlot.id;
    
    // Find the original slot from slotsWithAvailability
    const originalSlot = slotsWithAvailability.find(s => s.id === originalId);
    if (!originalSlot) return;
    
    // Create a combined slot object with virtual slot times but original slot ID for booking
    setSelectedSlot({
      ...originalSlot,
      id: originalId, // Use original ID for booking
      startTime: virtualSlot.startTime, // Use virtual slot times for display
      endTime: virtualSlot.endTime,
    } as any);
    setStep("info");
  };

  const handleFormSubmit = async (data: { name: string; email: string; phone: string; company: string }) => {
    if (!selectedSlot || !sessionType) return;
    // For 1-to-1 sessions, training topic is required
    if (sessionType === "one-to-one" && !trainingTopic) return;

    try {
      const bookingPayload: any = {
        slotId: selectedSlot.id,
        customerName: data.name,
        customerEmail: data.email,
        customerPhone: data.phone,
        customerCompany: data.company || undefined,
        sessionType,
      };
      
      // Only include trainingTopic for 1-to-1 sessions
      if (trainingTopic) {
        bookingPayload.trainingTopic = trainingTopic;
      }

      await createBookingMutation.mutateAsync(bookingPayload);

      setBookingData({
        customerName: data.name,
        customerEmail: data.email,
        date: selectedSlot.date,
        startTime: selectedSlot.startTime,
        endTime: selectedSlot.endTime,
        sessionType,
        trainingTopic: trainingTopic || undefined,
      });
      setStep("confirmed");
    } catch (error: any) {
      console.error("Failed to create booking:", error);
      alert(error?.message || "Failed to create booking. This slot may no longer be available.");
    }
  };

  const resetBooking = () => {
    setStep("type");
    setSessionType(null);
    setTrainingTopic(null);
    setSelectedDate(null);
    setSelectedSlot(null);
    setBookingData(null);
  };

  const brandName = settings?.brandName || "TrainBook";
  const brandDescription = settings?.brandDescription;
  const heroImageUrl = settings?.heroImageUrl;
  const logoUrl = settings?.logoUrl;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b sticky top-0 bg-background z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {logoUrl && (
              <img src={logoUrl} alt={brandName} className="h-8 w-8 object-contain" />
            )}
            <h1 className="text-xl font-semibold">{brandName}</h1>
          </div>
          <ThemeToggle />
        </div>
      </header>

      {/* Hero Section */}
      {(heroImageUrl || brandDescription) && step === "type" && (
        <div className="relative bg-muted">
          {heroImageUrl && (
            <div className="absolute inset-0 overflow-hidden">
              <img 
                src={heroImageUrl} 
                alt={brandName}
                className="w-full h-full object-cover opacity-20"
              />
            </div>
          )}
          <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
            <h2 className="text-3xl font-bold mb-4">{brandName}</h2>
            {brandDescription && (
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">{brandDescription}</p>
            )}
          </div>
        </div>
      )}

      <main className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {step === "confirmed" && bookingData ? (
          <BookingConfirmation booking={bookingData} onBookAnother={resetBooking} />
        ) : (
          <div className="space-y-8">
            <div className="text-center">
              <h2 className="text-3xl font-semibold mb-2">Book Your Training Session</h2>
              <p className="text-muted-foreground">
                Choose your preferred session type, date, and time
              </p>
            </div>

            {step === "type" && (
              <div>
                <h3 className="text-lg font-medium mb-4">Select Session Type</h3>
                <SessionTypeSelector
                  selectedType={sessionType}
                  onSelect={handleSessionTypeSelect}
                />
              </div>
            )}

            {step === "topic" && (
              <Card className="p-6">
                <div className="flex items-center gap-3 mb-4">
                  <Button
                    variant="ghost"
                    onClick={() => setStep("type")}
                    data-testid="button-back-to-type"
                  >
                    ← Back
                  </Button>
                  <h3 className="text-lg font-medium flex-1">Select Training Topic</h3>
                </div>
                <TrainingTopicSelector
                  selectedTopic={trainingTopic}
                  onSelect={handleTopicSelect}
                />
              </Card>
            )}

            {step === "date" && (
              <Card className="p-6">
                <div className="flex items-center gap-3 mb-4">
                  <Button
                    variant="ghost"
                    onClick={() => setStep(sessionType === "one-to-one" ? "topic" : "type")}
                    data-testid={sessionType === "one-to-one" ? "button-back-to-topic" : "button-back-to-type"}
                  >
                    ← Back
                  </Button>
                  <h3 className="text-lg font-medium flex-1">Choose a Date</h3>
                </div>
                {isLoadingSlots ? (
                  <div className="text-center py-12 text-muted-foreground">
                    Loading available dates...
                  </div>
                ) : (
                  <CalendarView
                    selectedDate={selectedDate}
                    onSelectDate={handleDateSelect}
                    availableDates={availableDates}
                  />
                )}
              </Card>
            )}

            {step === "time" && (
              <Card className="p-6">
                <div className="flex items-center gap-3 mb-4">
                  <Button
                    variant="ghost"
                    onClick={() => setStep("date")}
                    data-testid="button-back-to-date"
                  >
                    ← Back
                  </Button>
                  <h3 className="text-lg font-medium flex-1">Select Time Slot</h3>
                </div>
                {isLoadingSlots ? (
                  <div className="text-center py-12 text-muted-foreground">
                    Loading available slots...
                  </div>
                ) : (
                  <TimeSlotPicker
                    slots={availableSlots}
                    selectedSlot={selectedSlot?.id || null}
                    onSelectSlot={handleSlotSelect}
                    sessionType={sessionType || "one-to-one"}
                  />
                )}
              </Card>
            )}

            {step === "info" && (
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <Button
                    variant="ghost"
                    onClick={() => setStep("time")}
                    data-testid="button-back-to-time"
                  >
                    ← Back
                  </Button>
                  <h3 className="text-lg font-medium flex-1">Your Information</h3>
                </div>
                <BookingForm 
                  onSubmit={handleFormSubmit} 
                  isSubmitting={createBookingMutation.isPending}
                />
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
