import { useState } from "react";
import { Card } from "@/components/ui/card";
import SessionTypeSelector from "@/components/SessionTypeSelector";
import CalendarView from "@/components/CalendarView";
import TimeSlotPicker from "@/components/TimeSlotPicker";
import BookingForm from "@/components/BookingForm";
import BookingConfirmation from "@/components/BookingConfirmation";
import ThemeToggle from "@/components/ThemeToggle";
import { format } from "date-fns";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { TimeSlot } from "@shared/schema";

type SlotWithAvailability = TimeSlot & {
  bookedCount: number;
  available: boolean;
  remainingSpots: number;
};

export default function BookingPage() {
  const [step, setStep] = useState<"type" | "date" | "time" | "info" | "confirmed">("type");
  const [sessionType, setSessionType] = useState<"one-to-one" | "group" | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<SlotWithAvailability | null>(null);
  const [bookingData, setBookingData] = useState<any>(null);

  const { data: slotsWithAvailability = [], isLoading: isLoadingSlots } = useQuery<SlotWithAvailability[]>({
    queryKey: ["/api/slots/availability"],
  });

  const createBookingMutation = useMutation({
    mutationFn: async (data: { slotId: string; customerName: string; customerEmail: string; customerCompany?: string }) => {
      return await apiRequest("POST", "/api/bookings", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/slots/availability"] });
      queryClient.invalidateQueries({ queryKey: ["/api/bookings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/bookings/details"] });
    },
  });

  const availableDates = Array.from(
    new Set(
      slotsWithAvailability
        .filter(slot => sessionType ? slot.sessionType === sessionType : true)
        .filter(slot => slot.available)
        .map(slot => slot.date)
    )
  );

  const availableSlots = selectedDate
    ? slotsWithAvailability
        .filter(slot => slot.date === format(selectedDate, "yyyy-MM-dd"))
        .filter(slot => sessionType ? slot.sessionType === sessionType : true)
        .map(slot => ({
          id: slot.id,
          startTime: slot.startTime,
          endTime: slot.endTime,
          available: slot.available,
          remainingSpots: slot.remainingSpots,
          maxCapacity: slot.maxCapacity,
        }))
    : [];

  const handleSessionTypeSelect = (type: "one-to-one" | "group") => {
    setSessionType(type);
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
    const slot = slotsWithAvailability.find(s => s.id === slotId);
    if (slot) {
      setSelectedSlot(slot);
      setStep("info");
    }
  };

  const handleFormSubmit = async (data: { name: string; email: string; company: string }) => {
    if (!selectedSlot) return;

    try {
      await createBookingMutation.mutateAsync({
        slotId: selectedSlot.id,
        customerName: data.name,
        customerEmail: data.email,
        customerCompany: data.company || undefined,
      });

      setBookingData({
        customerName: data.name,
        customerEmail: data.email,
        date: selectedSlot.date,
        startTime: selectedSlot.startTime,
        endTime: selectedSlot.endTime,
        sessionType,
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
    setSelectedDate(null);
    setSelectedSlot(null);
    setBookingData(null);
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b sticky top-0 bg-background z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <h1 className="text-xl font-semibold">TrainBook</h1>
          <ThemeToggle />
        </div>
      </header>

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

            {step === "date" && (
              <Card className="p-6">
                <h3 className="text-lg font-medium mb-4">Choose a Date</h3>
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
                <h3 className="text-lg font-medium mb-4">Select Time Slot</h3>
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
                <h3 className="text-lg font-medium mb-4">Your Information</h3>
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
