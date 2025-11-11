import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CheckCircle, Calendar, Clock, User, Info, BookOpen } from "lucide-react";
import { format, parse } from "date-fns";

interface BookingConfirmationProps {
  booking: {
    date: string;
    startTime: string;
    endTime: string;
    sessionType: "one-to-one" | "group";
    trainingTopic?: string;
    customerName: string;
    customerEmail: string;
  };
  onBookAnother: () => void;
}

export default function BookingConfirmation({ booking, onBookAnother }: BookingConfirmationProps) {
  return (
    <div className="max-w-md mx-auto text-center space-y-6">
      <div className="flex justify-center">
        <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
          <CheckCircle className="h-10 w-10 text-primary" />
        </div>
      </div>

      <div>
        <h2 className="text-2xl font-semibold mb-2">Booking Confirmed!</h2>
        <p className="text-muted-foreground">
          Your training session has been successfully scheduled
        </p>
      </div>

      <Card className="p-6 text-left space-y-3">
        <div className="flex items-center gap-3">
          <Calendar className="h-5 w-5 text-muted-foreground" />
          <div>
            <p className="text-sm text-muted-foreground">Date</p>
            <p className="font-medium">{format(parse(booking.date, "yyyy-MM-dd", new Date()), "MMMM d, yyyy")}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Clock className="h-5 w-5 text-muted-foreground" />
          <div>
            <p className="text-sm text-muted-foreground">Time</p>
            <p className="font-medium">{booking.startTime} - {booking.endTime}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <User className="h-5 w-5 text-muted-foreground" />
          <div>
            <p className="text-sm text-muted-foreground">Session Type</p>
            <p className="font-medium capitalize">{booking.sessionType.replace("-", " ")}</p>
          </div>
        </div>

        {booking.trainingTopic && (
          <div className="flex items-center gap-3">
            <BookOpen className="h-5 w-5 text-muted-foreground" />
            <div>
              <p className="text-sm text-muted-foreground">Training Topic</p>
              <p className="font-medium">{booking.trainingTopic}</p>
            </div>
          </div>
        )}
      </Card>

      <Alert className="bg-primary/10 border-primary" data-testid="alert-meeting-link">
        <Info className="h-4 w-4 text-primary" />
        <AlertDescription className="text-sm">
          Your trainer will reach out to you with the meeting link shortly.
        </AlertDescription>
      </Alert>

      <div className="space-y-3">
        <Button
          onClick={onBookAnother}
          className="w-full"
          data-testid="button-book-another"
        >
          Book Another Session
        </Button>
      </div>
    </div>
  );
}
