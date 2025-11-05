# Training Booking Platform

## Overview
This platform is a full-stack web application designed for managing and booking customer training sessions. It allows trainers to set their availability for both 1-to-1 and group sessions, and customers to book these sessions with real-time capacity tracking. The project aims to provide an intuitive booking experience, similar to modern platforms like Calendly, with a React frontend and an Express.js backend. Its core capabilities include availability management, customer booking workflows, and a trainer dashboard for managing sessions and settings.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
The frontend is built with React 18 and TypeScript, using Vite for fast development. UI components are developed with `shadcn/ui` (based on Radix UI) and styled with Tailwind CSS, adhering to Material Design principles. State management is handled by TanStack Query for server state and React hooks for local UI state, ensuring real-time updates through cache invalidation. The application features a multi-step booking flow and a comprehensive trainer dashboard with settings for profile, availability, booking rules, event defaults, integrations, and display. Key libraries include Wouter for routing, Inter font for typography, and `date-fns` for date handling.

### Backend Architecture
The backend is an Express.js application written in TypeScript, providing a RESTful API. It uses Zod for validation and a middleware-based architecture. Key features include automatic capacity checking, support for both one-to-one and group sessions, and booking cancellation functionality. The architecture employs an abstract storage interface to allow for flexible data storage implementations. Authentication is handled with Passport.js, supporting trainer login, session management, and role-based access control for 'admin' and 'trainer' roles.

### Data Storage
The application uses a PostgreSQL database, accessed via Neon's serverless driver, and managed with Drizzle ORM for type-safe queries. Drizzle-kit handles schema migrations, and Drizzle-Zod provides runtime validation.

**Data Models include:**
- **Users**: For trainer authentication (username, password, role).
- **Time Slots**: Stores unified session details (date, time, capacity) - no session type stored on slots.
- **Bookings**: Records customer reservations (customer info, slot link, sessionType, status).
- **Trainer Settings**: Configurable trainer preferences (profile, availability, booking rules, event defaults, display).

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

## Integrations

**Current Status: Demo Mode (November 2025)**

The application has integration UI for calendar and email services, currently operating in **demo mode**:

- **Calendar Integrations**: Google Calendar, Outlook Calendar
- **Email Integrations**: SendGrid, Resend, Gmail, Outlook Mail

**Demo Mode Behavior:**
- Connect/disconnect buttons in Settings → Integrations tab save provider choices to the database
- No actual OAuth flows or API connections are performed
- UI shows "Demo Mode" badge and explanatory text
- Toast notifications confirm connection status changes
- State persists across sessions via PostgreSQL database
- Email notifications toggle is available when email provider is connected

**Future Implementation:**
To enable real integrations, replace the demo handlers in `SettingsPage.tsx` with Replit's native connector OAuth flows:
- `connector:ccfg_google-calendar_DDDBAC03DE404369B74F32E78D` for Google Calendar
- `connector:ccfg_outlook_01K4BBCKRJKP82N3PYQPZQ6DAK` for Outlook (calendar + email)
- `connector:ccfg_sendgrid_01K69QKAPBPJ4SWD8GQHGY03D5` for SendGrid
- `connector:ccfg_resend_01K69QKYK789WN202XSE3QS17V` for Resend
- `connector:ccfg_google-mail_B959E7249792448ABBA58D46AF` for Gmail