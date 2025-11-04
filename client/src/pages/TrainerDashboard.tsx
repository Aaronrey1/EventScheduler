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
import { Calendar, LayoutDashboard, Settings } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import BookingCard from "@/components/BookingCard";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Plus } from "lucide-react";

function AppSidebar() {
  const [activeView, setActiveView] = useState("dashboard");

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
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}

export default function TrainerDashboard() {
  // TODO: remove mock functionality
  const mockBookings = [
    {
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
    },
    {
      id: "2",
      date: "2025-11-12",
      startTime: "14:30",
      endTime: "15:30",
      sessionType: "one-to-one" as const,
      customerName: "Michael Chen",
      customerEmail: "m.chen@startup.io",
      customerCompany: "StartupIO",
    },
    {
      id: "3",
      date: "2025-11-15",
      startTime: "09:00",
      endTime: "10:00",
      sessionType: "group" as const,
      customerName: "Emma Davis",
      customerEmail: "emma@consulting.com",
      customerCompany: "Davis Consulting",
      currentCapacity: 8,
      maxCapacity: 10,
    },
  ];

  const handleCancelBooking = (bookingId: string) => {
    console.log("Cancel booking:", bookingId);
  };

  const style = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3rem",
  };

  return (
    <SidebarProvider style={style as React.CSSProperties}>
      <div className="flex h-screen w-full">
        <AppSidebar />
        <div className="flex flex-col flex-1">
          <header className="flex items-center justify-between p-4 border-b h-16">
            <SidebarTrigger data-testid="button-sidebar-toggle" />
            <ThemeToggle />
          </header>
          
          <main className="flex-1 overflow-auto p-6">
            <div className="max-w-6xl mx-auto space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-3xl font-semibold">Dashboard</h1>
                  <p className="text-muted-foreground mt-1">
                    Manage your training sessions and bookings
                  </p>
                </div>
                <Button data-testid="button-create-slot">
                  <Plus className="h-4 w-4 mr-2" />
                  Create Slot
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card className="p-6">
                  <div className="text-sm text-muted-foreground mb-1">Total Bookings</div>
                  <div className="text-2xl font-semibold">12</div>
                </Card>
                <Card className="p-6">
                  <div className="text-sm text-muted-foreground mb-1">This Week</div>
                  <div className="text-2xl font-semibold">5</div>
                </Card>
                <Card className="p-6">
                  <div className="text-sm text-muted-foreground mb-1">Available Slots</div>
                  <div className="text-2xl font-semibold">8</div>
                </Card>
              </div>

              <div>
                <h2 className="text-xl font-semibold mb-4">Upcoming Sessions</h2>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {mockBookings.map((booking) => (
                    <BookingCard
                      key={booking.id}
                      booking={booking}
                      onCancel={handleCancelBooking}
                    />
                  ))}
                </div>
              </div>
            </div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
