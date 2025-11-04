import BookingConfirmation from '../BookingConfirmation';

export default function BookingConfirmationExample() {
  const mockBooking = {
    date: "2025-11-15",
    startTime: "14:00",
    endTime: "15:00",
    sessionType: "one-to-one" as const,
    customerName: "Alex Chen",
    customerEmail: "alex@example.com",
  };
  
  return (
    <div className="p-6">
      <BookingConfirmation
        booking={mockBooking}
        onBookAnother={() => console.log('Book another clicked')}
      />
    </div>
  );
}
