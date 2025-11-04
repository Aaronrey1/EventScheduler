import { useState } from 'react';
import CalendarView from '../CalendarView';
import { format, addDays } from 'date-fns';

export default function CalendarViewExample() {
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  
  // Mock available dates (next 30 days, some days)
  const availableDates = [
    format(addDays(new Date(), 2), "yyyy-MM-dd"),
    format(addDays(new Date(), 3), "yyyy-MM-dd"),
    format(addDays(new Date(), 5), "yyyy-MM-dd"),
    format(addDays(new Date(), 7), "yyyy-MM-dd"),
    format(addDays(new Date(), 9), "yyyy-MM-dd"),
    format(addDays(new Date(), 12), "yyyy-MM-dd"),
    format(addDays(new Date(), 14), "yyyy-MM-dd"),
    format(addDays(new Date(), 16), "yyyy-MM-dd"),
    format(addDays(new Date(), 19), "yyyy-MM-dd"),
    format(addDays(new Date(), 21), "yyyy-MM-dd"),
  ];
  
  return (
    <div className="p-6 max-w-lg">
      <CalendarView 
        selectedDate={selectedDate}
        onSelectDate={(date) => {
          setSelectedDate(date);
          console.log('Selected date:', format(date, "yyyy-MM-dd"));
        }}
        availableDates={availableDates}
      />
    </div>
  );
}
