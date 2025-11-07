import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import SessionTypeSelector from "@/components/SessionTypeSelector";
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

export default function BookingPage() {
  const { data: settings } = useQuery<TrainerSettings>({
    queryKey: ["/api/settings"],
  });

  const [bookingMethod, setBookingMethod] = useState<"custom" | "microsoft" | null>(null);
  const [step, setStep] = useState<"method" | "type" | "date" | "time" | "info" | "confirmed">("type");
  const [sessionType, setSessionType] = useState<"one-to-one" | "group" | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<SlotWithAvailability | null>(null);
  const [bookingData, setBookingData] = useState<any>(null);

  const { data: slotsWithAvailability = [], isLoading: isLoadingSlots } = useQuery<SlotWithAvailability[]>({
    queryKey: ["/api/slots/availability"],
  });

  // Update step when settings load - if Microsoft Bookings is enabled and user hasn't chosen a method yet
  useEffect(() => {
    if (settings && settings.microsoftBookingsEnabled && !bookingMethod && step === "type") {
      setStep("method");
    }
  }, [settings, bookingMethod, step]);

  const createBookingMutation = useMutation({
    mutationFn: async (data: { slotId: string; customerName: string; customerEmail: string; customerPhone: string; customerCompany?: string; sessionType: string }) => {
      return await apiRequest("POST", "/api/bookings", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/slots/availability"] });
      queryClient.invalidateQueries({ queryKey: ["/api/bookings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/bookings/details"] });
    },
  });

  // Filter slots based on selected session type
  const availableDates = Array.from(
    new Set(
      slotsWithAvailability
        .filter(slot => {
          // Filter by session type availability
          if (sessionType === "one-to-one") return slot.availableForOneToOne;
          if (sessionType === "group") return slot.availableForGroup;
          return slot.available;
        })
        .map(slot => slot.date)
    )
  );

  const availableSlots = selectedDate
    ? slotsWithAvailability
        .filter(slot => slot.date === format(selectedDate, "yyyy-MM-dd"))
        .filter(slot => {
          // Filter by session type availability
          if (sessionType === "one-to-one") return slot.availableForOneToOne;
          if (sessionType === "group") return slot.availableForGroup;
          return slot.available;
        })
        .sort((a, b) => a.startTime.localeCompare(b.startTime)) // Sort by time ascending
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

  const handleFormSubmit = async (data: { name: string; email: string; phone: string; company: string }) => {
    if (!selectedSlot || !sessionType) return;

    try {
      await createBookingMutation.mutateAsync({
        slotId: selectedSlot.id,
        customerName: data.name,
        customerEmail: data.email,
        customerPhone: data.phone,
        customerCompany: data.company || undefined,
        sessionType,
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
    setStep(settings?.microsoftBookingsEnabled ? "method" : "type");
    setBookingMethod(null);
    setSessionType(null);
    setSelectedDate(null);
    setSelectedSlot(null);
    setBookingData(null);
  };

  const handleMethodSelect = (method: "custom" | "microsoft") => {
    setBookingMethod(method);
    if (method === "custom") {
      setStep("type");
    } else {
      setStep("method"); // Stay on method step but show iframe
    }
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
      {(heroImageUrl || brandDescription) && (step === "type" || step === "method") && (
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
                {step === "method" 
                  ? "Choose your booking method" 
                  : "Choose your preferred session type, date, and time"}
              </p>
            </div>

            {step === "method" && settings?.microsoftBookingsEnabled && !bookingMethod && (
              <div>
                <h3 className="text-lg font-medium mb-4">Choose Booking Method</h3>
                <div className="grid gap-4">
                  <Card 
                    className="p-6 cursor-pointer hover-elevate active-elevate-2 border-2 transition-colors"
                    onClick={() => handleMethodSelect("custom")}
                    data-testid="button-booking-custom"
                  >
                    <div className="flex items-start gap-4">
                      <div className="flex-1">
                        <h4 className="font-semibold text-lg mb-2">Book Through Our System</h4>
                        <p className="text-sm text-muted-foreground">
                          Use our booking interface to select a session type, date, and time
                        </p>
                      </div>
                    </div>
                  </Card>
                  <Card 
                    className="p-6 cursor-pointer hover-elevate active-elevate-2 border-2 transition-colors"
                    onClick={() => handleMethodSelect("microsoft")}
                    data-testid="button-booking-microsoft"
                  >
                    <div className="flex items-start gap-4">
                      <div className="flex-1">
                        <h4 className="font-semibold text-lg mb-2">Book Through Microsoft Bookings</h4>
                        <p className="text-sm text-muted-foreground">
                          Use Microsoft Bookings for scheduling and calendar integration
                        </p>
                      </div>
                    </div>
                  </Card>
                </div>
              </div>
            )}

            {bookingMethod === "microsoft" && settings?.microsoftBookingsUrl && (
              <div>
                <Card className="p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <Button
                      variant="ghost"
                      onClick={() => setBookingMethod(null)}
                      data-testid="button-back-to-method"
                    >
                      ← Back
                    </Button>
                    <h3 className="text-lg font-medium flex-1">Microsoft Bookings</h3>
                  </div>
                  <div className="rounded-lg border overflow-hidden" style={{ height: "600px" }}>
                    <iframe
                      src={settings.microsoftBookingsUrl}
                      width="100%"
                      height="100%"
                      frameBorder="0"
                      style={{ border: "none" }}
                      title="Microsoft Bookings"
                    />
                  </div>
                </Card>
              </div>
            )}

            {((bookingMethod === "custom" || !settings?.microsoftBookingsEnabled) && step === "type") && (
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
                <div className="flex items-center gap-3 mb-4">
                  <Button
                    variant="ghost"
                    onClick={() => setStep("type")}
                    data-testid="button-back-to-type"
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
