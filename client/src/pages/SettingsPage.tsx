import { useState, useEffect } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { TrainerSettings } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

export default function SettingsPage() {
  const { toast } = useToast();
  const { data: settings, isLoading } = useQuery<TrainerSettings>({
    queryKey: ["/api/settings"],
  });

  const updateSettingsMutation = useMutation({
    mutationFn: async (updates: Partial<TrainerSettings>) => {
      return await apiRequest("PATCH", "/api/settings", updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/settings"] });
      toast({
        title: "Settings saved",
        description: "Your preferences have been updated successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to save settings. Please try again.",
        variant: "destructive",
      });
    },
  });

  const [profileData, setProfileData] = useState({
    welcomeMessage: "",
    timeZone: "America/New_York",
    language: "en",
  });

  const [availabilityData, setAvailabilityData] = useState({
    workingHoursStart: "09:00",
    workingHoursEnd: "17:00",
    workingDays: "1,2,3,4,5",
    bufferBefore: 0,
    bufferAfter: 0,
    slotIncrement: 30,
  });

  const [bookingData, setBookingData] = useState({
    minNoticeHours: 24,
    maxBookingDays: 60,
    maxDailyBookings: null as number | null,
    maxWeeklyBookings: null as number | null,
  });

  const [defaultsData, setDefaultsData] = useState({
    defaultSessionDuration: 60,
    defaultGroupCapacity: 10,
  });

  const [displayData, setDisplayData] = useState({
    dateFormat: "MM/DD/YYYY",
    timeFormat: "12h",
  });

  const [integrationsData, setIntegrationsData] = useState({
    calendarProvider: null as string | null,
    calendarConnected: false,
    calendarApiKey: "",
    calendarClientId: "",
    calendarClientSecret: "",
    calendarRefreshToken: "",
    emailProvider: null as string | null,
    emailConnected: false,
    emailApiKey: "",
    emailClientId: "",
    emailClientSecret: "",
    emailRefreshToken: "",
    emailNotificationsEnabled: false,
    microsoftBookingsUrl: "",
    microsoftBookingsEnabled: false,
  });

  const [showCalendarCredentials, setShowCalendarCredentials] = useState(false);
  const [showEmailCredentials, setShowEmailCredentials] = useState(false);

  const [brandingData, setBrandingData] = useState({
    brandName: "TrainBook",
    brandDescription: "",
    logoUrl: "",
    heroImageUrl: "",
  });

  // Initialize form data when settings load
  useEffect(() => {
    if (settings) {
      setProfileData({
        welcomeMessage: settings.welcomeMessage || "",
        timeZone: settings.timeZone || "America/New_York",
        language: settings.language || "en",
      });
      setAvailabilityData({
        workingHoursStart: settings.workingHoursStart || "09:00",
        workingHoursEnd: settings.workingHoursEnd || "17:00",
        workingDays: settings.workingDays || "1,2,3,4,5",
        bufferBefore: settings.bufferBefore || 0,
        bufferAfter: settings.bufferAfter || 0,
        slotIncrement: settings.slotIncrement || 30,
      });
      setBookingData({
        minNoticeHours: settings.minNoticeHours || 24,
        maxBookingDays: settings.maxBookingDays || 60,
        maxDailyBookings: settings.maxDailyBookings,
        maxWeeklyBookings: settings.maxWeeklyBookings,
      });
      setDefaultsData({
        defaultSessionDuration: settings.defaultSessionDuration || 60,
        defaultGroupCapacity: settings.defaultGroupCapacity || 10,
      });
      setDisplayData({
        dateFormat: settings.dateFormat || "MM/DD/YYYY",
        timeFormat: settings.timeFormat || "12h",
      });
      setIntegrationsData({
        calendarProvider: settings.calendarProvider,
        calendarConnected: settings.calendarConnected || false,
        calendarApiKey: settings.calendarApiKey || "",
        calendarClientId: settings.calendarClientId || "",
        calendarClientSecret: settings.calendarClientSecret || "",
        calendarRefreshToken: settings.calendarRefreshToken || "",
        emailProvider: settings.emailProvider,
        emailConnected: settings.emailConnected || false,
        emailApiKey: settings.emailApiKey || "",
        emailClientId: settings.emailClientId || "",
        emailClientSecret: settings.emailClientSecret || "",
        emailRefreshToken: settings.emailRefreshToken || "",
        emailNotificationsEnabled: settings.emailNotificationsEnabled || false,
        microsoftBookingsUrl: settings.microsoftBookingsUrl || "",
        microsoftBookingsEnabled: settings.microsoftBookingsEnabled || false,
      });
      setBrandingData({
        brandName: settings.brandName || "TrainBook",
        brandDescription: settings.brandDescription || "",
        logoUrl: settings.logoUrl || "",
        heroImageUrl: settings.heroImageUrl || "",
      });
    }
  }, [settings]);

  const handleSaveProfile = () => {
    updateSettingsMutation.mutate(profileData);
  };

  const handleSaveAvailability = () => {
    updateSettingsMutation.mutate(availabilityData);
  };

  const handleSaveBooking = () => {
    updateSettingsMutation.mutate(bookingData);
  };

  const handleSaveDefaults = () => {
    updateSettingsMutation.mutate(defaultsData);
  };

  const handleSaveDisplay = () => {
    updateSettingsMutation.mutate(displayData);
  };

  const handleSaveBranding = () => {
    updateSettingsMutation.mutate(brandingData);
  };

  const handleConnectCalendar = (provider: string) => {
    setIntegrationsData({
      ...integrationsData,
      calendarProvider: provider,
      calendarConnected: false,
      calendarApiKey: "",
      calendarClientId: "",
      calendarClientSecret: "",
      calendarRefreshToken: "",
    });
    setShowCalendarCredentials(true);
  };

  const handleDisconnectCalendar = () => {
    setIntegrationsData({
      ...integrationsData,
      calendarProvider: null,
      calendarConnected: false,
      calendarApiKey: "",
      calendarClientId: "",
      calendarClientSecret: "",
      calendarRefreshToken: "",
    });
    updateSettingsMutation.mutate({
      calendarProvider: null,
      calendarConnected: false,
      calendarApiKey: null,
      calendarClientId: null,
      calendarClientSecret: null,
      calendarRefreshToken: null,
    });
    toast({
      title: "Calendar Disconnected",
      description: "Calendar integration and credentials have been removed",
    });
  };

  const handleConnectEmail = (provider: string) => {
    setIntegrationsData({
      ...integrationsData,
      emailProvider: provider,
      emailConnected: false,
      emailApiKey: "",
      emailClientId: "",
      emailClientSecret: "",
      emailRefreshToken: "",
    });
    setShowEmailCredentials(true);
  };

  const handleSaveCalendarCredentials = () => {
    const hasApiKey = integrationsData.calendarApiKey.trim().length > 0;
    const hasOAuth = integrationsData.calendarClientId.trim().length > 0 && 
                     integrationsData.calendarClientSecret.trim().length > 0;
    
    if (!hasApiKey && !hasOAuth) {
      toast({
        title: "Missing Credentials",
        description: "Please provide either an API key or OAuth credentials (Client ID + Secret)",
        variant: "destructive",
      });
      return;
    }

    updateSettingsMutation.mutate({
      calendarProvider: integrationsData.calendarProvider,
      calendarConnected: true,
      calendarApiKey: integrationsData.calendarApiKey.trim() || null,
      calendarClientId: integrationsData.calendarClientId.trim() || null,
      calendarClientSecret: integrationsData.calendarClientSecret.trim() || null,
      calendarRefreshToken: integrationsData.calendarRefreshToken.trim() || null,
    });
    setShowCalendarCredentials(false);
    toast({
      title: "Calendar Connected",
      description: `${integrationsData.calendarProvider === 'google' ? 'Google' : 'Outlook'} Calendar connected successfully`,
    });
  };

  const handleSaveEmailCredentials = () => {
    const hasApiKey = integrationsData.emailApiKey.trim().length > 0;
    const hasOAuth = integrationsData.emailClientId.trim().length > 0 && 
                     integrationsData.emailClientSecret.trim().length > 0;
    
    if (!hasApiKey && !hasOAuth) {
      toast({
        title: "Missing Credentials",
        description: "Please provide either an API key or OAuth credentials (Client ID + Secret)",
        variant: "destructive",
      });
      return;
    }

    updateSettingsMutation.mutate({
      emailProvider: integrationsData.emailProvider,
      emailConnected: true,
      emailApiKey: integrationsData.emailApiKey.trim() || null,
      emailClientId: integrationsData.emailClientId.trim() || null,
      emailClientSecret: integrationsData.emailClientSecret.trim() || null,
      emailRefreshToken: integrationsData.emailRefreshToken.trim() || null,
      emailNotificationsEnabled: true,
    });
    setShowEmailCredentials(false);
    toast({
      title: "Email Service Connected",
      description: `${integrationsData.emailProvider?.charAt(0).toUpperCase()}${integrationsData.emailProvider?.slice(1)} connected successfully`,
    });
  };

  const handleDisconnectEmail = () => {
    setIntegrationsData({
      ...integrationsData,
      emailProvider: null,
      emailConnected: false,
      emailApiKey: "",
      emailClientId: "",
      emailClientSecret: "",
      emailRefreshToken: "",
      emailNotificationsEnabled: false,
    });
    updateSettingsMutation.mutate({
      emailProvider: null,
      emailConnected: false,
      emailApiKey: null,
      emailClientId: null,
      emailClientSecret: null,
      emailRefreshToken: null,
      emailNotificationsEnabled: false,
    });
    toast({
      title: "Email Service Disconnected",
      description: "Email integration and credentials have been removed",
    });
  };

  const weekDays = [
    { value: "0", label: "Sunday" },
    { value: "1", label: "Monday" },
    { value: "2", label: "Tuesday" },
    { value: "3", label: "Wednesday" },
    { value: "4", label: "Thursday" },
    { value: "5", label: "Friday" },
    { value: "6", label: "Saturday" },
  ];

  const toggleWorkingDay = (day: string) => {
    const days = availabilityData.workingDays.split(",");
    const index = days.indexOf(day);
    if (index > -1) {
      days.splice(index, 1);
    } else {
      days.push(day);
      days.sort();
    }
    setAvailabilityData({ ...availabilityData, workingDays: days.join(",") });
  };

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="text-center py-12 text-muted-foreground">Loading settings...</div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-semibold">Settings</h1>
        <p className="text-muted-foreground mt-1">
          Manage your profile, availability, and booking preferences
        </p>
      </div>

      <Tabs defaultValue="profile" className="space-y-6">
        <TabsList className="grid w-full grid-cols-7">
          <TabsTrigger value="profile" data-testid="tab-profile">Profile</TabsTrigger>
          <TabsTrigger value="availability" data-testid="tab-availability">Availability</TabsTrigger>
          <TabsTrigger value="booking" data-testid="tab-booking">Booking Rules</TabsTrigger>
          <TabsTrigger value="defaults" data-testid="tab-defaults">Defaults</TabsTrigger>
          <TabsTrigger value="branding" data-testid="tab-branding">Branding</TabsTrigger>
          <TabsTrigger value="integrations" data-testid="tab-integrations">Integrations</TabsTrigger>
          <TabsTrigger value="display" data-testid="tab-display">Display</TabsTrigger>
        </TabsList>

        {/* Profile Settings */}
        <TabsContent value="profile" className="space-y-4">
          <Card className="p-6 space-y-4">
            <div>
              <h3 className="text-lg font-semibold mb-4">Profile Settings</h3>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="welcomeMessage">Welcome Message</Label>
                  <Textarea
                    id="welcomeMessage"
                    placeholder="Welcome! Book your training session..."
                    value={profileData.welcomeMessage}
                    onChange={(e) => setProfileData({ ...profileData, welcomeMessage: e.target.value })}
                    rows={3}
                    data-testid="input-welcome-message"
                  />
                  <p className="text-xs text-muted-foreground">
                    This message appears at the top of your booking page
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="timeZone">Time Zone</Label>
                    <Select
                      value={profileData.timeZone}
                      onValueChange={(value) => setProfileData({ ...profileData, timeZone: value })}
                    >
                      <SelectTrigger data-testid="select-timezone">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="America/New_York">Eastern Time</SelectItem>
                        <SelectItem value="America/Chicago">Central Time</SelectItem>
                        <SelectItem value="America/Denver">Mountain Time</SelectItem>
                        <SelectItem value="America/Los_Angeles">Pacific Time</SelectItem>
                        <SelectItem value="Europe/London">London</SelectItem>
                        <SelectItem value="Europe/Paris">Paris</SelectItem>
                        <SelectItem value="Asia/Tokyo">Tokyo</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="language">Language</Label>
                    <Select
                      value={profileData.language}
                      onValueChange={(value) => setProfileData({ ...profileData, language: value })}
                    >
                      <SelectTrigger data-testid="select-language">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="en">English</SelectItem>
                        <SelectItem value="es">Spanish</SelectItem>
                        <SelectItem value="fr">French</SelectItem>
                        <SelectItem value="de">German</SelectItem>
                        <SelectItem value="pt">Portuguese</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            </div>

            <Button
              onClick={handleSaveProfile}
              disabled={updateSettingsMutation.isPending}
              data-testid="button-save-profile"
            >
              {updateSettingsMutation.isPending ? "Saving..." : "Save Profile"}
            </Button>
          </Card>
        </TabsContent>

        {/* Availability Settings */}
        <TabsContent value="availability" className="space-y-4">
          <Card className="p-6 space-y-4">
            <div>
              <h3 className="text-lg font-semibold mb-4">Working Hours</h3>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="workingHoursStart">Start Time</Label>
                    <Input
                      id="workingHoursStart"
                      type="time"
                      value={availabilityData.workingHoursStart}
                      onChange={(e) => setAvailabilityData({ ...availabilityData, workingHoursStart: e.target.value })}
                      data-testid="input-working-hours-start"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="workingHoursEnd">End Time</Label>
                    <Input
                      id="workingHoursEnd"
                      type="time"
                      value={availabilityData.workingHoursEnd}
                      onChange={(e) => setAvailabilityData({ ...availabilityData, workingHoursEnd: e.target.value })}
                      data-testid="input-working-hours-end"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Working Days</Label>
                  <div className="grid grid-cols-4 gap-3">
                    {weekDays.map((day) => (
                      <div key={day.value} className="flex items-center space-x-2">
                        <Switch
                          checked={availabilityData.workingDays.split(",").includes(day.value)}
                          onCheckedChange={() => toggleWorkingDay(day.value)}
                          data-testid={`switch-day-${day.value}`}
                        />
                        <Label className="cursor-pointer">{day.label}</Label>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-semibold mb-4">Buffer Times</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="bufferBefore">Before Meeting (minutes)</Label>
                  <Input
                    id="bufferBefore"
                    type="number"
                    min="0"
                    max="120"
                    value={availabilityData.bufferBefore}
                    onChange={(e) => setAvailabilityData({ ...availabilityData, bufferBefore: parseInt(e.target.value) || 0 })}
                    data-testid="input-buffer-before"
                  />
                  <p className="text-xs text-muted-foreground">
                    Time blocked before each session
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="bufferAfter">After Meeting (minutes)</Label>
                  <Input
                    id="bufferAfter"
                    type="number"
                    min="0"
                    max="120"
                    value={availabilityData.bufferAfter}
                    onChange={(e) => setAvailabilityData({ ...availabilityData, bufferAfter: parseInt(e.target.value) || 0 })}
                    data-testid="input-buffer-after"
                  />
                  <p className="text-xs text-muted-foreground">
                    Time blocked after each session
                  </p>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-semibold mb-4">Time Slot Settings</h3>
              <div className="space-y-2">
                <Label htmlFor="slotIncrement">Slot Increment (minutes)</Label>
                <Select
                  value={availabilityData.slotIncrement.toString()}
                  onValueChange={(value) => setAvailabilityData({ ...availabilityData, slotIncrement: parseInt(value) })}
                >
                  <SelectTrigger data-testid="select-slot-increment">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="15">15 minutes</SelectItem>
                    <SelectItem value="30">30 minutes</SelectItem>
                    <SelectItem value="60">60 minutes</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  How often time slots should start (e.g., 9:00, 9:30, 10:00)
                </p>
              </div>
            </div>

            <Button
              onClick={handleSaveAvailability}
              disabled={updateSettingsMutation.isPending}
              data-testid="button-save-availability"
            >
              {updateSettingsMutation.isPending ? "Saving..." : "Save Availability"}
            </Button>
          </Card>
        </TabsContent>

        {/* Booking Rules */}
        <TabsContent value="booking" className="space-y-4">
          <Card className="p-6 space-y-4">
            <div>
              <h3 className="text-lg font-semibold mb-4">Booking Window</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="minNoticeHours">Minimum Notice (hours)</Label>
                  <Input
                    id="minNoticeHours"
                    type="number"
                    min="0"
                    value={bookingData.minNoticeHours}
                    onChange={(e) => setBookingData({ ...bookingData, minNoticeHours: parseInt(e.target.value) || 0 })}
                    data-testid="input-min-notice"
                  />
                  <p className="text-xs text-muted-foreground">
                    Require bookings at least this many hours in advance
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="maxBookingDays">Max Booking Window (days)</Label>
                  <Input
                    id="maxBookingDays"
                    type="number"
                    min="1"
                    value={bookingData.maxBookingDays}
                    onChange={(e) => setBookingData({ ...bookingData, maxBookingDays: parseInt(e.target.value) || 1 })}
                    data-testid="input-max-booking-days"
                  />
                  <p className="text-xs text-muted-foreground">
                    Allow bookings up to this many days in the future
                  </p>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-semibold mb-4">Booking Limits</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="maxDailyBookings">Max Daily Bookings</Label>
                  <Input
                    id="maxDailyBookings"
                    type="number"
                    min="1"
                    placeholder="Unlimited"
                    value={bookingData.maxDailyBookings || ""}
                    onChange={(e) => setBookingData({ ...bookingData, maxDailyBookings: e.target.value ? parseInt(e.target.value) : null })}
                    data-testid="input-max-daily"
                  />
                  <p className="text-xs text-muted-foreground">
                    Leave empty for unlimited
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="maxWeeklyBookings">Max Weekly Bookings</Label>
                  <Input
                    id="maxWeeklyBookings"
                    type="number"
                    min="1"
                    placeholder="Unlimited"
                    value={bookingData.maxWeeklyBookings || ""}
                    onChange={(e) => setBookingData({ ...bookingData, maxWeeklyBookings: e.target.value ? parseInt(e.target.value) : null })}
                    data-testid="input-max-weekly"
                  />
                  <p className="text-xs text-muted-foreground">
                    Leave empty for unlimited
                  </p>
                </div>
              </div>
            </div>

            <Button
              onClick={handleSaveBooking}
              disabled={updateSettingsMutation.isPending}
              data-testid="button-save-booking"
            >
              {updateSettingsMutation.isPending ? "Saving..." : "Save Booking Rules"}
            </Button>
          </Card>
        </TabsContent>

        {/* Event Defaults */}
        <TabsContent value="defaults" className="space-y-4">
          <Card className="p-6 space-y-4">
            <div>
              <h3 className="text-lg font-semibold mb-4">Default Session Settings</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="defaultSessionDuration">Default Duration (minutes)</Label>
                  <Select
                    value={defaultsData.defaultSessionDuration.toString()}
                    onValueChange={(value) => setDefaultsData({ ...defaultsData, defaultSessionDuration: parseInt(value) })}
                  >
                    <SelectTrigger data-testid="select-default-duration">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="30">30 minutes</SelectItem>
                      <SelectItem value="45">45 minutes</SelectItem>
                      <SelectItem value="60">1 hour</SelectItem>
                      <SelectItem value="90">1.5 hours</SelectItem>
                      <SelectItem value="120">2 hours</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    Default length for new time slots
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="defaultGroupCapacity">Default Group Capacity</Label>
                  <Input
                    id="defaultGroupCapacity"
                    type="number"
                    min="2"
                    max="100"
                    value={defaultsData.defaultGroupCapacity}
                    onChange={(e) => setDefaultsData({ ...defaultsData, defaultGroupCapacity: parseInt(e.target.value) || 2 })}
                    data-testid="input-default-capacity"
                  />
                  <p className="text-xs text-muted-foreground">
                    Default maximum attendees for group sessions
                  </p>
                </div>
              </div>
            </div>

            <Button
              onClick={handleSaveDefaults}
              disabled={updateSettingsMutation.isPending}
              data-testid="button-save-defaults"
            >
              {updateSettingsMutation.isPending ? "Saving..." : "Save Defaults"}
            </Button>
          </Card>
        </TabsContent>

        {/* Integrations */}
        <TabsContent value="integrations" className="space-y-4">
          <Card className="p-6 space-y-6">
            <div>
              <h3 className="text-lg font-semibold mb-4">Calendar Integration</h3>
              {integrationsData.calendarConnected ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <p className="font-medium capitalize">{integrationsData.calendarProvider} Calendar</p>
                      <p className="text-sm text-muted-foreground">Connected and syncing</p>
                    </div>
                    <Button
                      variant="outline"
                      onClick={handleDisconnectCalendar}
                      data-testid="button-disconnect-calendar"
                    >
                      Disconnect
                    </Button>
                  </div>
                </div>
              ) : showCalendarCredentials ? (
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    Enter your {integrationsData.calendarProvider === 'google' ? 'Google' : 'Outlook'} Calendar API credentials
                  </p>
                  <div className="space-y-3">
                    <div className="space-y-2">
                      <Label htmlFor="calendarApiKey">API Key (optional if using OAuth)</Label>
                      <Input
                        id="calendarApiKey"
                        type="password"
                        placeholder="Enter your API key"
                        value={integrationsData.calendarApiKey}
                        onChange={(e) => setIntegrationsData({ ...integrationsData, calendarApiKey: e.target.value })}
                        data-testid="input-calendar-api-key"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="calendarClientId">OAuth Client ID (optional if using API key)</Label>
                      <Input
                        id="calendarClientId"
                        type="text"
                        placeholder="Enter your OAuth Client ID"
                        value={integrationsData.calendarClientId}
                        onChange={(e) => setIntegrationsData({ ...integrationsData, calendarClientId: e.target.value })}
                        data-testid="input-calendar-client-id"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="calendarClientSecret">OAuth Client Secret</Label>
                      <Input
                        id="calendarClientSecret"
                        type="password"
                        placeholder="Enter your OAuth Client Secret"
                        value={integrationsData.calendarClientSecret}
                        onChange={(e) => setIntegrationsData({ ...integrationsData, calendarClientSecret: e.target.value })}
                        data-testid="input-calendar-client-secret"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="calendarRefreshToken">OAuth Refresh Token (optional)</Label>
                      <Input
                        id="calendarRefreshToken"
                        type="password"
                        placeholder="Enter your OAuth Refresh Token"
                        value={integrationsData.calendarRefreshToken}
                        onChange={(e) => setIntegrationsData({ ...integrationsData, calendarRefreshToken: e.target.value })}
                        data-testid="input-calendar-refresh-token"
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button
                        onClick={handleSaveCalendarCredentials}
                        disabled={updateSettingsMutation.isPending}
                        data-testid="button-save-calendar-credentials"
                      >
                        {updateSettingsMutation.isPending ? "Connecting..." : "Connect"}
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => {
                          setShowCalendarCredentials(false);
                          setIntegrationsData({
                            ...integrationsData,
                            calendarProvider: null,
                            calendarApiKey: "",
                            calendarClientId: "",
                            calendarClientSecret: "",
                            calendarRefreshToken: "",
                          });
                        }}
                        data-testid="button-cancel-calendar"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-sm text-muted-foreground mb-4">
                    Connect your calendar to automatically sync your training sessions
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <Button
                      variant="outline"
                      onClick={() => handleConnectCalendar("google")}
                      data-testid="button-connect-google-calendar"
                    >
                      Connect Google Calendar
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => handleConnectCalendar("outlook")}
                      data-testid="button-connect-outlook"
                    >
                      Connect Outlook
                    </Button>
                  </div>
                </div>
              )}
            </div>

            <div>
              <h3 className="text-lg font-semibold mb-4">Email Integration</h3>
              {integrationsData.emailConnected ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <p className="font-medium capitalize">{integrationsData.emailProvider}</p>
                      <p className="text-sm text-muted-foreground">Connected and ready to send</p>
                    </div>
                    <Button
                      variant="outline"
                      onClick={handleDisconnectEmail}
                      data-testid="button-disconnect-email"
                    >
                      Disconnect
                    </Button>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Switch
                      checked={integrationsData.emailNotificationsEnabled}
                      onCheckedChange={(checked) => {
                        setIntegrationsData({ ...integrationsData, emailNotificationsEnabled: checked });
                        updateSettingsMutation.mutate({ emailNotificationsEnabled: checked });
                      }}
                      data-testid="switch-email-notifications"
                    />
                    <Label>Enable email notifications for new bookings</Label>
                  </div>
                </div>
              ) : showEmailCredentials ? (
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    Enter your {integrationsData.emailProvider?.charAt(0).toUpperCase()}{integrationsData.emailProvider?.slice(1)} API credentials
                  </p>
                  <div className="space-y-3">
                    <div className="space-y-2">
                      <Label htmlFor="emailApiKey">API Key (optional if using OAuth)</Label>
                      <Input
                        id="emailApiKey"
                        type="password"
                        placeholder="Enter your API key"
                        value={integrationsData.emailApiKey}
                        onChange={(e) => setIntegrationsData({ ...integrationsData, emailApiKey: e.target.value })}
                        data-testid="input-email-api-key"
                      />
                      <p className="text-xs text-muted-foreground">
                        {integrationsData.emailProvider === 'sendgrid' && 'Get your API key from SendGrid Dashboard → Settings → API Keys'}
                        {integrationsData.emailProvider === 'resend' && 'Get your API key from Resend Dashboard → API Keys'}
                        {(integrationsData.emailProvider === 'gmail' || integrationsData.emailProvider === 'outlook') && 'Or use OAuth credentials below for Gmail/Outlook'}
                      </p>
                    </div>
                    {(integrationsData.emailProvider === 'gmail' || integrationsData.emailProvider === 'outlook') && (
                      <>
                        <div className="space-y-2">
                          <Label htmlFor="emailClientId">OAuth Client ID (optional if using API key)</Label>
                          <Input
                            id="emailClientId"
                            type="text"
                            placeholder="Enter your OAuth Client ID"
                            value={integrationsData.emailClientId}
                            onChange={(e) => setIntegrationsData({ ...integrationsData, emailClientId: e.target.value })}
                            data-testid="input-email-client-id"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="emailClientSecret">OAuth Client Secret</Label>
                          <Input
                            id="emailClientSecret"
                            type="password"
                            placeholder="Enter your OAuth Client Secret"
                            value={integrationsData.emailClientSecret}
                            onChange={(e) => setIntegrationsData({ ...integrationsData, emailClientSecret: e.target.value })}
                            data-testid="input-email-client-secret"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="emailRefreshToken">OAuth Refresh Token (optional)</Label>
                          <Input
                            id="emailRefreshToken"
                            type="password"
                            placeholder="Enter your OAuth Refresh Token"
                            value={integrationsData.emailRefreshToken}
                            onChange={(e) => setIntegrationsData({ ...integrationsData, emailRefreshToken: e.target.value })}
                            data-testid="input-email-refresh-token"
                          />
                        </div>
                      </>
                    )}
                    <div className="flex gap-2">
                      <Button
                        onClick={handleSaveEmailCredentials}
                        disabled={updateSettingsMutation.isPending}
                        data-testid="button-save-email-credentials"
                      >
                        {updateSettingsMutation.isPending ? "Connecting..." : "Connect"}
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => {
                          setShowEmailCredentials(false);
                          setIntegrationsData({
                            ...integrationsData,
                            emailProvider: null,
                            emailApiKey: "",
                            emailClientId: "",
                            emailClientSecret: "",
                            emailRefreshToken: "",
                          });
                        }}
                        data-testid="button-cancel-email"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-sm text-muted-foreground mb-4">
                    Connect an email service to send booking confirmations and reminders
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <Button
                      variant="outline"
                      onClick={() => handleConnectEmail("sendgrid")}
                      data-testid="button-connect-sendgrid"
                    >
                      Connect SendGrid
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => handleConnectEmail("resend")}
                      data-testid="button-connect-resend"
                    >
                      Connect Resend
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => handleConnectEmail("gmail")}
                      data-testid="button-connect-gmail"
                    >
                      Connect Gmail
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => handleConnectEmail("outlook")}
                      data-testid="button-connect-outlook-email"
                    >
                      Connect Outlook
                    </Button>
                  </div>
                </div>
              )}
            </div>

            <div>
              <h3 className="text-lg font-semibold mb-4">Microsoft Bookings</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Embed your Microsoft Bookings page as an alternative booking option
              </p>
              {integrationsData.microsoftBookingsEnabled ? (
                <div className="space-y-4">
                  <div className="p-4 border rounded-lg">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <p className="font-medium">Microsoft Bookings Connected</p>
                        <p className="text-sm text-muted-foreground">Customers can book through Microsoft Bookings</p>
                      </div>
                      <Switch
                        checked={integrationsData.microsoftBookingsEnabled}
                        onCheckedChange={(checked) => {
                          setIntegrationsData({ ...integrationsData, microsoftBookingsEnabled: checked });
                          updateSettingsMutation.mutate({ microsoftBookingsEnabled: checked });
                        }}
                        data-testid="switch-microsoft-bookings"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="microsoftBookingsUrl">Booking Page URL</Label>
                      <Input
                        id="microsoftBookingsUrl"
                        type="url"
                        placeholder="https://outlook.office365.com/book/..."
                        value={integrationsData.microsoftBookingsUrl}
                        onChange={(e) => setIntegrationsData({ ...integrationsData, microsoftBookingsUrl: e.target.value })}
                        data-testid="input-microsoft-bookings-url"
                      />
                      <p className="text-xs text-muted-foreground">
                        Get this URL from your Microsoft Bookings page settings
                      </p>
                    </div>
                    <Button
                      onClick={() => {
                        updateSettingsMutation.mutate({
                          microsoftBookingsUrl: integrationsData.microsoftBookingsUrl,
                        });
                      }}
                      disabled={updateSettingsMutation.isPending}
                      className="mt-3"
                      data-testid="button-save-microsoft-bookings"
                    >
                      {updateSettingsMutation.isPending ? "Saving..." : "Save URL"}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="microsoftBookingsUrl">Microsoft Bookings Page URL</Label>
                    <Input
                      id="microsoftBookingsUrl"
                      type="url"
                      placeholder="https://outlook.office365.com/book/..."
                      value={integrationsData.microsoftBookingsUrl}
                      onChange={(e) => setIntegrationsData({ ...integrationsData, microsoftBookingsUrl: e.target.value })}
                      data-testid="input-microsoft-bookings-url"
                    />
                    <p className="text-xs text-muted-foreground">
                      Find your booking page URL in Microsoft Bookings → Settings → Booking page
                    </p>
                  </div>
                  <Button
                    onClick={() => {
                      if (!integrationsData.microsoftBookingsUrl.trim()) {
                        toast({
                          title: "URL Required",
                          description: "Please enter your Microsoft Bookings URL",
                          variant: "destructive",
                        });
                        return;
                      }
                      updateSettingsMutation.mutate({
                        microsoftBookingsUrl: integrationsData.microsoftBookingsUrl,
                        microsoftBookingsEnabled: true,
                      });
                    }}
                    disabled={updateSettingsMutation.isPending}
                    data-testid="button-enable-microsoft-bookings"
                  >
                    {updateSettingsMutation.isPending ? "Enabling..." : "Enable Microsoft Bookings"}
                  </Button>
                </div>
              )}
            </div>
          </Card>
        </TabsContent>

        {/* Display Settings */}
        <TabsContent value="display" className="space-y-4">
          <Card className="p-6 space-y-4">
            <div>
              <h3 className="text-lg font-semibold mb-4">Format Preferences</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="dateFormat">Date Format</Label>
                  <Select
                    value={displayData.dateFormat}
                    onValueChange={(value) => setDisplayData({ ...displayData, dateFormat: value })}
                  >
                    <SelectTrigger data-testid="select-date-format">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="MM/DD/YYYY">MM/DD/YYYY (12/31/2025)</SelectItem>
                      <SelectItem value="DD/MM/YYYY">DD/MM/YYYY (31/12/2025)</SelectItem>
                      <SelectItem value="YYYY-MM-DD">YYYY-MM-DD (2025-12-31)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="timeFormat">Time Format</Label>
                  <Select
                    value={displayData.timeFormat}
                    onValueChange={(value) => setDisplayData({ ...displayData, timeFormat: value })}
                  >
                    <SelectTrigger data-testid="select-time-format">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="12h">12-hour (2:30 PM)</SelectItem>
                      <SelectItem value="24h">24-hour (14:30)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            <Button
              onClick={handleSaveDisplay}
              disabled={updateSettingsMutation.isPending}
              data-testid="button-save-display"
            >
              {updateSettingsMutation.isPending ? "Saving..." : "Save Display Settings"}
            </Button>
          </Card>
        </TabsContent>

        {/* Branding Settings */}
        <TabsContent value="branding" className="space-y-4">
          <Card className="p-6 space-y-4">
            <div>
              <h3 className="text-lg font-semibold mb-4">Landing Page Branding</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Customize how your booking page appears to customers
              </p>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="brandName">Brand Name</Label>
                  <Input
                    id="brandName"
                    placeholder="TrainBook"
                    value={brandingData.brandName}
                    onChange={(e) => setBrandingData({ ...brandingData, brandName: e.target.value })}
                    data-testid="input-brand-name"
                  />
                  <p className="text-xs text-muted-foreground">
                    This appears in the header and as the main heading
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="brandDescription">Brand Description</Label>
                  <Textarea
                    id="brandDescription"
                    placeholder="Book your training session with our expert trainers..."
                    value={brandingData.brandDescription}
                    onChange={(e) => setBrandingData({ ...brandingData, brandDescription: e.target.value })}
                    rows={3}
                    data-testid="input-brand-description"
                  />
                  <p className="text-xs text-muted-foreground">
                    Displayed below the heading on your booking page
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="logoUrl">Logo URL</Label>
                  <Input
                    id="logoUrl"
                    type="url"
                    placeholder="https://example.com/logo.png"
                    value={brandingData.logoUrl}
                    onChange={(e) => setBrandingData({ ...brandingData, logoUrl: e.target.value })}
                    data-testid="input-logo-url"
                  />
                  <p className="text-xs text-muted-foreground">
                    Small logo displayed in the header (recommended: 32x32px or similar)
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="heroImageUrl">Hero Image URL</Label>
                  <Input
                    id="heroImageUrl"
                    type="url"
                    placeholder="https://example.com/hero.jpg"
                    value={brandingData.heroImageUrl}
                    onChange={(e) => setBrandingData({ ...brandingData, heroImageUrl: e.target.value })}
                    data-testid="input-hero-url"
                  />
                  <p className="text-xs text-muted-foreground">
                    Background image for the hero section (recommended: wide format, 1200x400px or similar)
                  </p>
                </div>
              </div>
            </div>

            <Button
              onClick={handleSaveBranding}
              disabled={updateSettingsMutation.isPending}
              data-testid="button-save-branding"
            >
              {updateSettingsMutation.isPending ? "Saving..." : "Save Branding Settings"}
            </Button>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
