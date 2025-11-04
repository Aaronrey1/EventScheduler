import { useState } from "react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Calendar, LayoutDashboard, Settings, Users } from "lucide-react";
import { Link } from "wouter";
import ThemeToggle from "@/components/ThemeToggle";
import BookingCard from "@/components/BookingCard";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Plus } from "lucide-react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { TrainerSettings } from "@shared/schema";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import SettingsPage from "./SettingsPage";

type BookingWithDetails = {
  id: string;
  slotId: string;
  customerName: string;
  customerEmail: string;
  customerCompany: string | null;
  status: string;
  date: string;
  startTime: string;
  endTime: string;
  sessionType: "one-to-one" | "group";
  currentCapacity: number;
  maxCapacity: number;
};

function AppSidebar({ activeView, setActiveView }: { activeView: string; setActiveView: (view: string) => void }) {
  const menuItems = [
    { title: "Dashboard", icon: LayoutDashboard, view: "dashboard" },
    { title: "Availability", icon: Calendar, view: "availability" },
    { title: "Settings", icon: Settings, view: "settings" },
  ];

  return (
    <Sidebar>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>TrainBook</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    onClick={() => setActiveView(item.view)}
                    isActive={activeView === item.view}
                    data-testid={`button-nav-${item.view}`}
                  >
                    <item.icon className="h-4 w-4" />
                    <span>{item.title}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
              <SidebarMenuItem>
                <SidebarMenuButton asChild data-testid="button-nav-trainers">
                  <Link href="/trainers">
                    <Users className="h-4 w-4" />
                    <span>Trainers</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}

function CreateSlotModal() {
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({
    date: "",
    startTime: "",
    endTime: "",
    sessionType: "one-to-one" as "one-to-one" | "group",
    maxCapacity: 1,
  });

  const createSlotMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      return await apiRequest("POST", "/api/slots", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/slots/availability"] });
      setOpen(false);
      setFormData({
        date: "",
        startTime: "",
        endTime: "",
        sessionType: "one-to-one",
        maxCapacity: 1,
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createSlotMutation.mutate(formData);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button data-testid="button-create-slot">
          <Plus className="h-4 w-4 mr-2" />
          Create Slot
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create Time Slot</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="date">Date</Label>
            <Input
              id="date"
              type="date"
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              required
              data-testid="input-slot-date"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="startTime">Start Time</Label>
              <Input
                id="startTime"
                type="time"
                value={formData.startTime}
                onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                required
                data-testid="input-slot-start-time"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="endTime">End Time</Label>
              <Input
                id="endTime"
                type="time"
                value={formData.endTime}
                onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                required
                data-testid="input-slot-end-time"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="sessionType">Session Type</Label>
            <Select
              value={formData.sessionType}
              onValueChange={(value: "one-to-one" | "group") => {
                setFormData({ 
                  ...formData, 
                  sessionType: value,
                  maxCapacity: value === "one-to-one" ? 1 : 10
                });
              }}
            >
              <SelectTrigger data-testid="select-session-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="one-to-one">1-to-1 Training</SelectItem>
                <SelectItem value="group">Group Training</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {formData.sessionType === "group" && (
            <div className="space-y-2">
              <Label htmlFor="maxCapacity">Max Capacity</Label>
              <Input
                id="maxCapacity"
                type="number"
                min="2"
                max="50"
                value={formData.maxCapacity}
                onChange={(e) => setFormData({ ...formData, maxCapacity: parseInt(e.target.value) })}
                required
                data-testid="input-max-capacity"
              />
            </div>
          )}

          <Button
            type="submit"
            className="w-full"
            disabled={createSlotMutation.isPending}
            data-testid="button-submit-slot"
          >
            {createSlotMutation.isPending ? "Creating..." : "Create Slot"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function AvailabilityView() {
  const [sessionType, setSessionType] = useState<"one-to-one" | "group">("one-to-one");
  const [daysAhead, setDaysAhead] = useState(30);

  const { data: settings } = useQuery<TrainerSettings>({
    queryKey: ["/api/settings"],
  });

  const generateSlotsMutation = useMutation({
    mutationFn: async (params: { trainerId: string; sessionType: string; daysAhead: number }) => {
      const response = await apiRequest("POST", `/api/slots/generate/${params.trainerId}`, {
        sessionType: params.sessionType,
        daysAhead: params.daysAhead,
      });
      return await response.json();
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/slots/availability"] });
      alert(`Successfully generated ${data.count} new time slots! (${data.duplicatesSkipped} duplicates were skipped)`);
    },
    onError: () => {
      alert("Failed to generate slots. Please try again.");
    },
  });

  const handleGenerate = () => {
    if (!settings?.trainerId) {
      alert("Trainer settings not found");
      return;
    }
    generateSlotsMutation.mutate({
      trainerId: settings.trainerId,
      sessionType,
      daysAhead,
    });
  };

  return (
    <div className="p-6">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-semibold mb-2">Availability</h1>
        <p className="text-muted-foreground mb-6">
          Automatically generate time slots based on your working hours
        </p>

        <Card className="p-6 space-y-6">
          <div>
            <h3 className="text-lg font-semibold mb-4">Auto-Generate Time Slots</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Generate slots automatically based on your working hours (configured in Settings). 
              Your current settings: {settings?.workingHoursStart || "9:00"} - {settings?.workingHoursEnd || "17:00"}, 
              {settings?.workingDays === "1,2,3,4,5" ? " Monday-Friday" : " Custom days"}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <div className="space-y-2">
                <Label>Session Type</Label>
                <Select value={sessionType} onValueChange={(value: any) => setSessionType(value)}>
                  <SelectTrigger data-testid="select-generate-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="one-to-one">1-to-1 Sessions</SelectItem>
                    <SelectItem value="group">Group Sessions</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Days Ahead</Label>
                <Select value={daysAhead.toString()} onValueChange={(value) => setDaysAhead(parseInt(value))}>
                  <SelectTrigger data-testid="select-days-ahead">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="7">1 Week (7 days)</SelectItem>
                    <SelectItem value="14">2 Weeks (14 days)</SelectItem>
                    <SelectItem value="30">1 Month (30 days)</SelectItem>
                    <SelectItem value="60">2 Months (60 days)</SelectItem>
                    <SelectItem value="90">3 Months (90 days)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Button
              onClick={handleGenerate}
              disabled={generateSlotsMutation.isPending}
              className="w-full"
              data-testid="button-generate-slots"
            >
              {generateSlotsMutation.isPending ? "Generating..." : `Generate ${sessionType === "one-to-one" ? "1-to-1" : "Group"} Slots`}
            </Button>
          </div>

          <div className="border-t pt-6">
            <h3 className="text-lg font-semibold mb-2">How It Works</h3>
            <ul className="text-sm text-muted-foreground space-y-2">
              <li>• Slots are created based on your working hours in Settings</li>
              <li>• Each slot duration matches your default session duration ({settings?.defaultSessionDuration || 60} minutes)</li>
              <li>• Buffer times are automatically applied between sessions</li>
              <li>• Duplicate slots are automatically skipped</li>
              <li>• You can run this multiple times to extend your availability</li>
            </ul>
          </div>
        </Card>
      </div>
    </div>
  );
}

export default function TrainerDashboard() {
  const [activeView, setActiveView] = useState("dashboard");
  const { data: bookingsWithDetails = [], isLoading } = useQuery<BookingWithDetails[]>({
    queryKey: ["/api/bookings/details"],
  });

  const cancelBookingMutation = useMutation({
    mutationFn: async (bookingId: string) => {
      return await apiRequest("DELETE", `/api/bookings/${bookingId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/bookings/details"] });
      queryClient.invalidateQueries({ queryKey: ["/api/slots/availability"] });
    },
  });

  const handleCancelBooking = (bookingId: string) => {
    if (confirm("Are you sure you want to cancel this booking?")) {
      cancelBookingMutation.mutate(bookingId);
    }
  };

  const totalBookings = bookingsWithDetails.length;
  const thisWeek = bookingsWithDetails.filter(b => {
    const bookingDate = new Date(b.date);
    const now = new Date();
    const weekFromNow = new Date(now);
    weekFromNow.setDate(now.getDate() + 7);
    return bookingDate >= now && bookingDate <= weekFromNow;
  }).length;

  const style = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3rem",
  };

  return (
    <SidebarProvider style={style as React.CSSProperties}>
      <div className="flex h-screen w-full">
        <AppSidebar activeView={activeView} setActiveView={setActiveView} />
        <div className="flex flex-col flex-1">
          <header className="flex items-center justify-between p-4 border-b h-16">
            <SidebarTrigger data-testid="button-sidebar-toggle" />
            <ThemeToggle />
          </header>
          
          <main className="flex-1 overflow-auto">
            {activeView === "settings" ? (
              <SettingsPage />
            ) : activeView === "availability" ? (
              <AvailabilityView />
            ) : (
              <div className="p-6">
                <div className="max-w-6xl mx-auto space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h1 className="text-3xl font-semibold">Dashboard</h1>
                      <p className="text-muted-foreground mt-1">
                        Manage your training sessions and bookings
                      </p>
                    </div>
                    <CreateSlotModal />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Card className="p-6">
                      <div className="text-sm text-muted-foreground mb-1">Total Bookings</div>
                      <div className="text-2xl font-semibold">{totalBookings}</div>
                    </Card>
                    <Card className="p-6">
                      <div className="text-sm text-muted-foreground mb-1">This Week</div>
                      <div className="text-2xl font-semibold">{thisWeek}</div>
                    </Card>
                    <Card className="p-6">
                      <div className="text-sm text-muted-foreground mb-1">Active Sessions</div>
                      <div className="text-2xl font-semibold">{totalBookings}</div>
                    </Card>
                  </div>

                  <div>
                    <h2 className="text-xl font-semibold mb-4">Upcoming Sessions</h2>
                    {isLoading ? (
                      <div className="text-center py-12 text-muted-foreground">Loading...</div>
                    ) : bookingsWithDetails.length === 0 ? (
                      <Card className="p-12 text-center">
                        <Calendar className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
                        <p className="text-muted-foreground">No bookings yet</p>
                        <p className="text-sm text-muted-foreground mt-1">Create time slots to get started</p>
                      </Card>
                    ) : (
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {bookingsWithDetails.map((booking) => (
                          <BookingCard
                            key={booking.id}
                            booking={{
                              ...booking,
                              customerCompany: booking.customerCompany || undefined,
                            }}
                            onCancel={handleCancelBooking}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
