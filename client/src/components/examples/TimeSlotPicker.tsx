import { useState } from 'react';
import TimeSlotPicker from '../TimeSlotPicker';

export default function TimeSlotPickerExample() {
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  
  const mockSlots = [
    { id: "1", startTime: "09:00", endTime: "10:00", available: true, remainingSpots: 3, maxCapacity: 10 },
    { id: "2", startTime: "10:30", endTime: "11:30", available: true, remainingSpots: 7, maxCapacity: 10 },
    { id: "3", startTime: "13:00", endTime: "14:00", available: false, remainingSpots: 0, maxCapacity: 10 },
    { id: "4", startTime: "14:30", endTime: "15:30", available: true, remainingSpots: 10, maxCapacity: 10 },
    { id: "5", startTime: "16:00", endTime: "17:00", available: true, remainingSpots: 5, maxCapacity: 10 },
  ];
  
  return (
    <div className="p-6 max-w-2xl">
      <TimeSlotPicker
        slots={mockSlots}
        selectedSlot={selectedSlot}
        onSelectSlot={(slotId) => {
          setSelectedSlot(slotId);
          console.log('Selected slot:', slotId);
        }}
        sessionType="group"
      />
    </div>
  );
}
