import BookingCard from '../BookingCard';

export default function BookingCardExample() {
  const mockBooking = {
    id: "1",
    date: "2025-11-10",
    startTime: "10:00",
    endTime: "11:00",
    sessionType: "group" as const,
    customerName: "Sarah Johnson",
    customerEmail: "sarah.j@techcorp.com",
    customerCompany: "TechCorp Inc.",
    currentCapacity: 5,
    maxCapacity: 10,
  };
  
  return (
    <div className="p-6 max-w-md">
      <BookingCard
        booking={mockBooking}
        onCancel={(id) => console.log('Cancel booking:', id)}
      />
    </div>
  );
}
