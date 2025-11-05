import { storage } from "./storage";

interface CalendarEvent {
  start: string; // ISO datetime
  end: string; // ISO datetime
  summary?: string;
}

interface TrainerSettings {
  calendarProvider: string | null;
  calendarConnected: boolean | null;
  calendarApiKey: string | null;
  calendarClientId: string | null;
  calendarClientSecret: string | null;
  calendarRefreshToken: string | null;
}

export class CalendarService {
  async getCalendarEvents(
    trainerId: string,
    startDate: Date,
    endDate: Date
  ): Promise<CalendarEvent[]> {
    const settings = await storage.getTrainerSettings(trainerId);
    
    if (!settings?.calendarConnected || !settings.calendarProvider) {
      return [];
    }

    if (settings.calendarProvider === 'google') {
      return this.getGoogleCalendarEvents(settings, startDate, endDate);
    } else if (settings.calendarProvider === 'outlook') {
      return this.getOutlookCalendarEvents(settings, startDate, endDate);
    }

    return [];
  }

  private async getGoogleCalendarEvents(
    settings: TrainerSettings,
    startDate: Date,
    endDate: Date
  ): Promise<CalendarEvent[]> {
    try {
      const timeMin = startDate.toISOString();
      const timeMax = endDate.toISOString();
      
      let url = `https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${encodeURIComponent(timeMin)}&timeMax=${encodeURIComponent(timeMax)}&singleEvents=true&orderBy=startTime`;
      const headers: Record<string, string> = {};

      // API Key authentication (query parameter)
      if (settings.calendarApiKey) {
        url += `&key=${encodeURIComponent(settings.calendarApiKey)}`;
      }
      // OAuth authentication (bearer token)
      else {
        const accessToken = await this.getGoogleAccessToken(settings);
        if (!accessToken) {
          console.error('No access token available for Google Calendar');
          return [];
        }
        headers['Authorization'] = `Bearer ${accessToken}`;
      }

      const response = await fetch(url, { headers });

      if (!response.ok) {
        console.error('Google Calendar API error:', response.status, await response.text());
        return [];
      }

      const data = await response.json();
      
      return (data.items || []).map((event: any) => ({
        start: event.start.dateTime || event.start.date,
        end: event.end.dateTime || event.end.date,
        summary: event.summary,
      }));
    } catch (error) {
      console.error('Error fetching Google Calendar events:', error);
      return [];
    }
  }

  private async getOutlookCalendarEvents(
    settings: TrainerSettings,
    startDate: Date,
    endDate: Date
  ): Promise<CalendarEvent[]> {
    try {
      // Outlook/Microsoft Graph API requires OAuth - no API key support
      const accessToken = await this.getOutlookAccessToken(settings);
      if (!accessToken) {
        console.error('No access token available for Outlook Calendar');
        return [];
      }

      const startDateTime = startDate.toISOString();
      const endDateTime = endDate.toISOString();

      const response = await fetch(
        `https://graph.microsoft.com/v1.0/me/calendarview?startDateTime=${encodeURIComponent(startDateTime)}&endDateTime=${encodeURIComponent(endDateTime)}`,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
          },
        }
      );

      if (!response.ok) {
        console.error('Outlook Calendar API error:', response.status, await response.text());
        return [];
      }

      const data = await response.json();
      
      return (data.value || []).map((event: any) => ({
        start: event.start.dateTime,
        end: event.end.dateTime,
        summary: event.subject,
      }));
    } catch (error) {
      console.error('Error fetching Outlook Calendar events:', error);
      return [];
    }
  }

  private async getGoogleAccessToken(settings: TrainerSettings): Promise<string | null> {
    // Only OAuth flow needs access token - API keys are handled separately
    if (settings.calendarRefreshToken && settings.calendarClientId && settings.calendarClientSecret) {
      try {
        const response = await fetch('https://oauth2.googleapis.com/token', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: new URLSearchParams({
            client_id: settings.calendarClientId,
            client_secret: settings.calendarClientSecret,
            refresh_token: settings.calendarRefreshToken,
            grant_type: 'refresh_token',
          }),
        });

        if (!response.ok) {
          console.error('Failed to refresh Google access token:', response.status);
          return null;
        }

        const data = await response.json();
        return data.access_token;
      } catch (error) {
        console.error('Error refreshing Google access token:', error);
        return null;
      }
    }

    return null;
  }

  private async getOutlookAccessToken(settings: TrainerSettings): Promise<string | null> {
    // Outlook doesn't support API key authentication - OAuth only
    if (settings.calendarRefreshToken && settings.calendarClientId && settings.calendarClientSecret) {
      try {
        const response = await fetch('https://login.microsoftonline.com/common/oauth2/v2.0/token', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: new URLSearchParams({
            client_id: settings.calendarClientId,
            client_secret: settings.calendarClientSecret,
            refresh_token: settings.calendarRefreshToken,
            grant_type: 'refresh_token',
            scope: 'https://graph.microsoft.com/Calendars.Read',
          }),
        });

        if (!response.ok) {
          console.error('Failed to refresh Outlook access token:', response.status);
          return null;
        }

        const data = await response.json();
        return data.access_token;
      } catch (error) {
        console.error('Error refreshing Outlook access token:', error);
        return null;
      }
    }

    return null;
  }

  isSlotConflicting(
    slotDate: string,
    slotStartTime: string,
    slotEndTime: string,
    events: CalendarEvent[]
  ): boolean {
    const slotStart = new Date(`${slotDate}T${slotStartTime}`);
    const slotEnd = new Date(`${slotDate}T${slotEndTime}`);

    return events.some(event => {
      const eventStart = new Date(event.start);
      const eventEnd = new Date(event.end);

      return (
        (slotStart >= eventStart && slotStart < eventEnd) ||
        (slotEnd > eventStart && slotEnd <= eventEnd) ||
        (slotStart <= eventStart && slotEnd >= eventEnd)
      );
    });
  }
}

export const calendarService = new CalendarService();
