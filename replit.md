# Training Booking Platform

## Overview
This platform is a full-stack web application designed for managing and booking customer training sessions. It allows trainers to set their availability for both 1-to-1 and group sessions, and customers to book these sessions with real-time capacity tracking and training topic selection. The project aims to provide an intuitive booking experience, similar to modern platforms like Calendly, with a React frontend and an Express.js backend. Its core capabilities include availability management, customer booking workflows with training topic categorization, and a trainer dashboard for managing sessions and settings.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
The frontend is built with React 18 and TypeScript, using Vite for fast development. UI components are developed with `shadcn/ui` (based on Radix UI) and styled with Tailwind CSS, adhering to Material Design principles. State management is handled by TanStack Query for server state and React hooks for local UI state, ensuring real-time updates through cache invalidation. The application features a multi-step booking flow and a comprehensive trainer dashboard with settings for profile, availability, booking rules, event defaults, integrations, and display. Key libraries include Wouter for routing, Inter font for typography, and `date-fns` for date handling.

### Backend Architecture
The backend is an Express.js application written in TypeScript, providing a RESTful API. It uses Zod for validation and a middleware-based architecture. Key features include automatic capacity checking, support for both one-to-one and group sessions, booking cancellation functionality, and calendar-based slot blocking. The architecture employs an abstract storage interface to allow for flexible data storage implementations. 

**Authentication & Authorization:**
- Passport.js with local strategy for trainer login
- Session-based authentication with express-session
- Protected routes using `requireAuth` middleware:
  - Dashboard and Settings pages (frontend)
  - Slot management endpoints (POST/DELETE /api/slots)
  - Settings endpoints (GET/PATCH /api/settings)
  - Slot generation endpoint (POST /api/slots/generate/:trainerId)
- Role-based access control for 'admin' and 'trainer' roles
- Unauthenticated users redirected to login page

**Production Session Configuration (November 2025):**
- Express configured with `trust proxy: 1` to work behind Replit's reverse proxy
- Session middleware configured with `proxy: true` in production
- Secure cookies enabled for HTTPS connections (required for production)
- Cookie settings: httpOnly, secure (production), sameSite: "lax", maxAge: 24 hours
- This configuration ensures session cookies persist correctly when app is deployed on Replit's infrastructure

**Calendar Integration:**
- CalendarService integrates with Google Calendar and Outlook Calendar APIs
- Supports both API key authentication (Google only) and OAuth 2.0 flows
- Automatically fetches trainer's calendar events when checking availability
- Blocks time slots that conflict with existing calendar events
- Graceful degradation if calendar API fails or is not connected
- Calendar-blocked slots marked as unavailable in availability API response

### Data Storage
The application uses a PostgreSQL database, accessed via Neon's serverless driver, and managed with Drizzle ORM for type-safe queries. Drizzle-kit handles schema migrations, and Drizzle-Zod provides runtime validation.

**Data Models include:**
- **Users**: For trainer authentication (username, password, role).
- **Time Slots**: Stores unified session details (date, time, capacity) - no session type stored on slots.
- **Bookings**: Records customer reservations (customer info, slot link, sessionType, trainingTopic, status).
- **Trainer Settings**: Configurable trainer preferences (profile, availability, booking rules, event defaults, display).

**Training Topic Selection (November 2025):**
Training topic selection is available **ONLY for 1-to-1 sessions**. Group sessions skip this step entirely.

**Training Topics (1-to-1 Only):**
- **Complete Product Training** (60-minute sessions): Comprehensive training covering entire Azuga products
  - Azuga UI (Portal for admin and fleet manager)
  - Azuga Dashcam (Portal for admin and fleet manager)
  - Azuga AFM (Azuga Fleet Mobile app)
  - Azuga ELD
  - Azuga Routes
- **Module-based Training** (30-minute sessions): Focused training on specific Azuga UI modules
  - Azuga UI - Account setup
  - Azuga UI - Maintenance
  - Azuga UI - Live maps
  - Azuga UI - Reports
  - Azuga UI - Rewards
  - Azuga UI - Geofences
  - Azuga UI - Alerts

**Session Durations:**
- Complete Product Training: 60 minutes
- Module-based Training: 30 minutes
- Group sessions: 60 minutes (default)
- Frontend filters available time slots based on selected topic's required duration

**Booking Flows:**
- **1-to-1**: Session Type → Training Topic → Date → Time → Customer Info → Confirmation
- **Group**: Session Type → Date → Time → Customer Info → Confirmation (no topic selection)

**Data Storage:**
- Field `trainingTopic` in bookings table is nullable (no default value)
- 1-to-1 bookings: trainingTopic contains the selected topic
- Group bookings: trainingTopic is NULL
- Training topic is displayed in dashboard cards and notifications only when present

**Automatic Slot Splitting (November 2025):**
Module-based training (30-min) bookings automatically split 60-minute slots:
- When a Module-based topic is booked on a 60-min slot, the system splits it into two 30-min slots
- Uses atomic PostgreSQL transaction with SELECT FOR UPDATE row-level locking to prevent race conditions
- Implementation: `splitSlotAndBook()` method in storage layer performs split+book atomically
- Process:
  1. Lock the original 60-min slot (prevents concurrent access)
  2. Create first 30-min slot (start time to midpoint) - assigned to the booking
  3. Create second 30-min slot (midpoint to end time) - remains available
  4. Delete original 60-min slot
  5. Create booking on first 30-min slot
- If another request already split/booked the slot, returns 409 "slot no longer available"
- Unique constraint on (trainer_id, date, start_time, end_time) prevents duplicate slots
- Both DbStorage (production) and MemStorage (dev/test) implement the atomic operation for parity

**Unified Slot Architecture (November 2025):**
The system uses a unified slot model where:
- Time slots are created without a session type - they can be booked as either 1-to-1 or group sessions
- `sessionType` field moved from `time_slots` to `bookings` table
- Each booking tracks whether it's a "one-to-one" or "group" booking
- Booking validation rules:
  - **1-to-1 bookings**: Require a completely empty slot (no existing bookings)
  - **Group bookings**: Require no existing 1-to-1 booking and remaining capacity (bookedCount < maxCapacity)
- Availability API returns session-type-specific flags:
  - `availableForOneToOne`: true if slot has zero bookings
  - `availableForGroup`: true if no 1-to-1 bookings exist and capacity remains
  - `available`: general flag (true if either type can book)
- Frontend filters available dates and times based on selected session type to prevent unreachable bookings

### System Design Choices
- **Storage Abstraction**: An interface-based storage layer (`IStorage`) allows for swappable implementations (e.g., in-memory for development, PostgreSQL for production) without altering business logic.
- **ORM Choice**: Drizzle ORM was selected over Prisma for its lightweight nature and strong PostgreSQL support.
- **Framework Separation**: Express.js was chosen for the backend to maintain a clear separation from the React frontend, avoiding a monolithic framework like Next.js for the entire application.
- **Unified Slot Model**: Slots are session-type agnostic; bookings determine the session type. This provides linked availability where booking one type affects the other type's availability naturally.

## External Dependencies

- **UI Component Libraries**: Radix UI, shadcn/ui, Lucide React, class-variance-authority, clsx, tailwind-merge.
- **Form Management**: React Hook Form, @hookform/resolvers (with Zod).
- **Date/Time Handling**: date-fns.
- **Development Tools**: tsx, esbuild, Vite plugins.
- **Database & ORM**: @neondatabase/serverless, drizzle-orm, drizzle-zod, connect-pg-simple.
- **Query & Async State**: @tanstack/react-query.
- **Authentication**: Passport.js, bcrypt, express-session.

## Dialer Integration (November 2025)

The platform provides API endpoints for integration with external Twilio-based automatic dialer systems for automated reminder calls.

**API Endpoints:**
- `GET /api/dialer/bookings` - Fetch all upcoming confirmed bookings with full customer details
- `GET /api/dialer/upcoming-reminders` - Fetch bookings needing reminders (1-2 hours before session)
- `PATCH /api/dialer/confirmation` - Receive confirmation status from IVR (confirmed/postpone/cancel)

**Authentication:**
- All dialer endpoints require API key authentication via `X-API-Key` header
- API key stored in `DIALER_API_KEY` environment variable
- Unauthorized requests receive 401 responses

**Timezone Handling:**
- Slot times stored in Pacific Time (America/Los_Angeles)
- API automatically detects DST (PDT vs PST) and converts to UTC
- `slotDateTime` returned in ISO 8601 format with proper UTC offset
- Reminder window (1-2 hours) calculated correctly across timezone boundaries

**Use Case:**
1. Dialer polls `/api/dialer/upcoming-reminders` every 15-30 minutes
2. For each booking, dialer initiates Twilio IVR call to customer
3. Customer responds via phone keypad (1=confirm, 2=postpone, etc.)
4. Dialer sends confirmation back via `/api/dialer/confirmation` endpoint
5. Platform tracks customer responses for trainer visibility

**Documentation:**
- Full API documentation: `DIALER_API_INTEGRATION.md`
- Unpublished project integration guide: `UNPUBLISHED_DIALER_INTEGRATION.md`

## Integrations

**Current Status: Real Credential Management (November 2025)**

The application supports real API key and OAuth credential management for calendar and email services:

- **Calendar Integrations**: Google Calendar, Outlook Calendar
- **Email Integrations**: SendGrid, Resend, Gmail, Outlook Mail

**Credential Storage:**
- Users can paste their own API keys and/or OAuth credentials directly into Settings → Integrations
- Credentials are securely stored in PostgreSQL in the `trainer_settings` table
- Fields: `calendar_api_key`, `calendar_client_id`, `calendar_client_secret`, `calendar_refresh_token`
- Fields: `email_api_key`, `email_client_id`, `email_client_secret`, `email_refresh_token`
- All credential fields are nullable TEXT columns

**Integration Flow:**
1. **Connect**: User clicks provider button → Credential form appears → User enters API key OR OAuth credentials → Validation ensures at least one method provided → Credentials saved to database → Connected state shown
2. **Disconnect**: Sends explicit NULL values for all credential fields → Database purges secrets → Local state cleared → UI returns to provider selection
3. **Reconnect**: Fresh empty form with no stale credentials → New credentials required

**Provider-Specific Requirements:**
- **SendGrid/Resend**: API key only
- **Gmail/Outlook Email**: API key OR OAuth credentials (Client ID + Secret + optional Refresh Token)
- **Google/Outlook Calendar**: API key OR OAuth credentials (Client ID + Secret + optional Refresh Token)

**Security Features:**
- Password-masked input fields for all credentials
- Disconnect handler sends explicit NULLs to purge secrets from database
- Connect handler resets all fields to prevent credential leakage between providers
- Save handlers only send relevant fields (no cross-contamination)
- Empty strings converted to NULL (prevents database pollution)
- No code path can accidentally re-send or leak credentials

**Calendar Blocking Behavior (November 2025):**
- When calendar is connected and has valid credentials:
  - System fetches events from trainer's calendar (next 3 months)
  - Checks each time slot for conflicts with calendar events
  - Slots with time overlaps are marked as `calendarBlocked: true`
  - Blocked slots show as unavailable in booking interface
  - Prevents double-booking trainer's time
- When calendar is NOT connected:
  - All slots show `calendarBlocked: false`
  - No calendar-based filtering occurs
  - Only booking capacity rules apply

**Authentication Note:**
- Google Calendar: Supports both API keys (query parameter) and OAuth (bearer token)
- Outlook Calendar: OAuth only (Microsoft Graph API requirement)
- API key authentication is simpler but may have limitations (e.g., requires public calendars)
- OAuth provides full access with proper scopes

**Future Enhancement:**
For automatic OAuth flows without manual credential entry, Replit's native connectors can be integrated:
- `connector:ccfg_google-calendar_DDDBAC03DE404369B74F32E78D` for Google Calendar
- `connector:ccfg_outlook_01K4BBCKRJKP82N3PYQPZQ6DAK` for Outlook (calendar + email)
- `connector:ccfg_sendgrid_01K69QKAPBPJ4SWD8GQHGY03D5` for SendGrid
- `connector:ccfg_resend_01K69QKYK789WN202XSE3QS17V` for Resend
- `connector:ccfg_google-mail_B959E7249792448ABBA58D46AF` for Gmail