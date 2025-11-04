import { useState } from "react";
import { Card } from "@/components/ui/card";
import SessionTypeSelector from "@/components/SessionTypeSelector";
import CalendarView from "@/components/CalendarView";
import TimeSlotPicker from "@/components/TimeSlotPicker";
import BookingForm from "@/components/BookingForm";
import BookingConfirmation from "@/components/BookingConfirmation";
import ThemeToggle from "@/components/ThemeToggle";
import { format, addDays } from "date-fns";

export default function BookingPage() {
  const [step, setStep] = useState<"type" | "date" | "time" | "info" | "confirmed">("type");
  const [sessionType, setSessionType] = useState<"one-to-one" | "group" | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [bookingData, setBookingData] = useState<any>(null);

  // TODO: remove mock functionality
  const mockAvailableDates = [
    format(addDays(new Date(), 2), "yyyy-MM-dd"),
    format(addDays(new Date(), 3), "yyyy-MM-dd"),
    format(addDays(new Date(), 5), "yyyy-MM-dd"),
    format(addDays(new Date(), 7), "yyyy-MM-dd"),
    format(addDays(new Date(), 9), "yyyy-MM-dd"),
    format(addDays(new Date(), 12), "yyyy-MM-dd"),
    format(addDays(new Date(), 14), "yyyy-MM-dd"),
  ];

  // TODO: remove mock functionality
  const mockTimeSlots = [
    { id: "1", startTime: "09:00", endTime: "10:00", available: true, remainingSpots: 3, maxCapacity: 10 },
    { id: "2", startTime: "10:30", endTime: "11:30", available: true, remainingSpots: 7, maxCapacity: 10 },
    { id: "3", startTime: "13:00", endTime: "14:00", available: false, remainingSpots: 0, maxCapacity: 10 },
    { id: "4", startTime: "14:30", endTime: "15:30", available: true, remainingSpots: 10, maxCapacity: 10 },
  ];

  const handleSessionTypeSelect = (type: "one-to-one" | "group") => {
    setSessionType(type);
    setStep("date");
  };

  const handleDateSelect = (date: Date) => {
    setSelectedDate(date);
    setStep("time");
  };

  const handleSlotSelect = (slotId: string) => {
    setSelectedSlot(slotId);
    setStep("info");
  };

  const handleFormSubmit = (data: { name: string; email: string; company: string }) => {
    const selectedSlotData = mockTimeSlots.find(s => s.id === selectedSlot);
    setBookingData({
      ...data,
      date: selectedDate ? format(selectedDate, "yyyy-MM-dd") : "",
      startTime: selectedSlotData?.startTime,
      endTime: selectedSlotData?.endTime,
      sessionType,
    });
    setStep("confirmed");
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
                <CalendarView
                  selectedDate={selectedDate}
                  onSelectDate={handleDateSelect}
                  availableDates={mockAvailableDates}
                />
              </Card>
            )}

            {step === "time" && (
              <Card className="p-6">
                <h3 className="text-lg font-medium mb-4">Select Time Slot</h3>
                <TimeSlotPicker
                  slots={mockTimeSlots}
                  selectedSlot={selectedSlot}
                  onSelectSlot={handleSlotSelect}
                  sessionType={sessionType || "one-to-one"}
                />
              </Card>
            )}

            {step === "info" && (
              <div>
                <h3 className="text-lg font-medium mb-4">Your Information</h3>
                <BookingForm onSubmit={handleFormSubmit} />
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
