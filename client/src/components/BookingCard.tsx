import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar, Clock, User, Users, Mail, Building2, X, Phone, BookOpen } from "lucide-react";
import { format, parse } from "date-fns";

interface BookingCardProps {
  booking: {
    id: string;
    date: string;
    startTime: string;
    endTime: string;
    sessionType: "one-to-one" | "group";
    trainingTopic?: string;
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    customerCompany?: string;
    currentCapacity?: number;
    maxCapacity?: number;
  };
  onCancel?: (bookingId: string) => void;
}

export default function BookingCard({ booking, onCancel }: BookingCardProps) {
  return (
    <Card className="p-6" data-testid={`card-booking-${booking.id}`}>
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <Badge variant={booking.sessionType === "one-to-one" ? "default" : "secondary"}>
                {booking.sessionType === "one-to-one" ? (
                  <>
                    <User className="h-3 w-3 mr-1" />
                    1-to-1
                  </>
                ) : (
                  <>
                    <Users className="h-3 w-3 mr-1" />
                    Group
                  </>
                )}
              </Badge>
              {booking.sessionType === "group" && booking.currentCapacity && booking.maxCapacity && (
                <span className="text-sm text-muted-foreground">
                  {booking.currentCapacity}/{booking.maxCapacity} booked
                </span>
              )}
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span className="font-medium">{format(parse(booking.date, "yyyy-MM-dd", new Date()), "MMMM d, yyyy")}</span>
              </div>
              
              <div className="flex items-center gap-2 text-sm">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <span>{booking.startTime} - {booking.endTime}</span>
              </div>
              
              {booking.trainingTopic && (
                <div className="flex items-center gap-2 text-sm">
                  <BookOpen className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium text-primary">{booking.trainingTopic}</span>
                </div>
              )}
            </div>
          </div>

          {onCancel && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onCancel(booking.id)}
              data-testid={`button-cancel-${booking.id}`}
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>

        <div className="border-t pt-4 space-y-2">
          <div className="flex items-center gap-2 text-sm">
            <User className="h-4 w-4 text-muted-foreground" />
            <span className="font-medium">{booking.customerName}</span>
          </div>
          
          <div className="flex items-center gap-2 text-sm">
            <Mail className="h-4 w-4 text-muted-foreground" />
            <span className="text-muted-foreground">{booking.customerEmail}</span>
          </div>
          
          <div className="flex items-center gap-2 text-sm">
            <Phone className="h-4 w-4 text-muted-foreground" />
            <span className="text-muted-foreground">{booking.customerPhone}</span>
          </div>
          
          {booking.customerCompany && (
            <div className="flex items-center gap-2 text-sm">
              <Building2 className="h-4 w-4 text-muted-foreground" />
              <span className="text-muted-foreground">{booking.customerCompany}</span>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
