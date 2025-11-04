# Training Booking Platform

## Overview

This is a fully functional customer training scheduling platform that enables trainers to manage availability and customers to book training sessions. The application supports both 1-to-1 and group training sessions with real-time capacity tracking and availability management. Built as a full-stack web application with a React frontend and Express backend, it provides a clean, intuitive interface inspired by modern booking platforms like Calendly and Cal.com.

## Current Status

**Completed MVP Features:**
- ✅ Create and manage availability slots with configurable capacity
- ✅ Customer booking interface with calendar view to select available time slots
- ✅ Dual booking options: 1-to-1 sessions and group training sessions with capacity limits
- ✅ Booking confirmation display with booking details after successful reservation
- ✅ Trainer dashboard showing all upcoming bookings and slot utilization
- ✅ Customer information collection during booking (name, email, company)
- ✅ Booking cancellation functionality
- ✅ Real-time slot availability updates showing remaining capacity for group sessions
- ✅ Comprehensive settings page with 6 tabs: Profile, Availability, Booking Rules, Event Defaults, Integrations, and Display
- ✅ Optional calendar integration UI (Google Calendar, Outlook) - ready for OAuth setup
- ✅ Optional email integration UI (SendGrid, Resend, Gmail, Outlook) - ready for API configuration
- ✅ Multi-trainer management (add, edit, delete trainers)
- ✅ PostgreSQL database for persistent data storage
- ✅ Clean, professional interface optimized for both trainers and customers

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework & Build System**
- React 18 with TypeScript for type-safe component development
- Vite as the build tool and development server for fast hot module replacement
- Wouter for lightweight client-side routing (replaces React Router)

**UI Component Strategy**
- shadcn/ui component library built on Radix UI primitives for accessible, customizable components
- Tailwind CSS for utility-first styling with custom design tokens
- Design system follows Material Design principles with influences from Calendly/Cal.com for booking flows
- Inter font family loaded via Google Fonts for consistent typography

**State Management**
- TanStack Query (React Query) for server state management, caching, and API synchronization
- Local component state using React hooks for UI-specific state
- Real-time cache invalidation ensures trainer dashboard updates immediately when bookings are created

**Key Frontend Patterns**
- Multi-step booking flow: Session Type → Date Selection → Time Slot → Customer Info → Confirmation
- Optimistic updates with query invalidation for responsive UI
- Loading states for all data fetching operations
- Error handling with user-friendly feedback
- Custom hooks for reusable logic (mobile detection, toast notifications)
- Separation of concerns: pages for routes, components for reusable UI, hooks for logic

**Pages**
- `/` - Customer booking page with multi-step flow
- `/dashboard` - Trainer dashboard with booking management and slot creation
  - Dashboard view: Statistics and upcoming bookings list
  - Availability view: Placeholder for advanced availability management
  - Settings view: Comprehensive trainer configuration interface
- `/trainers` - Trainer management page with CRUD operations for managing multiple trainers

### Backend Architecture

**Server Framework**
- Express.js with TypeScript for type-safe API development
- RESTful API design with proper HTTP status codes
- Middleware-based architecture for request processing

**API Design**
- RESTful endpoints following resource-based routing
- Validation using Zod schemas derived from Drizzle ORM models
- Consistent error handling with appropriate HTTP status codes
- Request/response logging middleware for debugging

**API Endpoints**
- `POST /api/slots` - Create new time slot
- `GET /api/slots` - List all time slots
- `GET /api/slots/availability` - Get slots with availability information (booked count, remaining spots)
- `DELETE /api/slots/:id` - Delete time slot
- `POST /api/bookings` - Create booking (with capacity validation)
- `GET /api/bookings` - List confirmed bookings
- `GET /api/bookings/details` - Get bookings with slot details included
- `DELETE /api/bookings/:id` - Cancel booking
- `GET /api/trainers` - List all trainers
- `GET /api/trainers/:id` - Get trainer by ID
- `POST /api/trainers` - Create new trainer
- `PATCH /api/trainers/:id` - Update trainer information
- `DELETE /api/trainers/:id` - Delete trainer
- `GET /api/settings` - Get trainer settings (returns defaults if none exist)
- `PATCH /api/settings` - Update trainer settings (partial updates supported)

**Storage Layer**
- Abstract storage interface (`IStorage`) for flexibility
- In-memory implementation (`MemStorage`) for current deployment
- Ready for database implementation without changing business logic
- UUID-based identifiers for all entities

**Key Features**
- Automatic capacity checking prevents overbooking
- One-to-one sessions limited to 1 booking per slot
- Group sessions support configurable capacity (default 10)
- Cancelled bookings are marked as status "cancelled" but preserved

**Architectural Decision: Storage Abstraction**
- Problem: Need to support both development (in-memory) and production (database) environments
- Solution: Interface-based storage layer with swappable implementations
- Benefit: Can develop and test without database dependency, easy to migrate to persistent storage

### Data Storage

**Current Implementation**
- PostgreSQL database via Neon's serverless driver
- Persistent storage - data survives server restarts
- Drizzle ORM for type-safe database queries
- Connection pooling for efficient database connections
- WebSocket support for Neon's serverless architecture

**ORM & Schema Management**
- Drizzle ORM for type-safe database queries
- Schema-first approach with automatic TypeScript type inference
- Zod integration for runtime validation matching database schema
- Migration support via drizzle-kit

**Data Models**
- **Users**: Trainer authentication (username/password) - not yet implemented
- **Time Slots**: Available training sessions with capacity and recurrence support
  - id (UUID), date, startTime, endTime, sessionType, maxCapacity, isRecurring, recurringPattern
- **Bookings**: Customer reservations linked to time slots with status tracking
  - id (UUID), slotId, customerName, customerEmail, customerCompany, status, createdAt
- **Trainer Settings**: Comprehensive configuration for trainer preferences
  - Profile: trainerName, bio, welcomeMessage, timeZone, language
  - Availability: workingHoursStart, workingHoursEnd, workingDays, bufferBefore, bufferAfter, slotIncrement
  - Booking Rules: minNoticeHours, maxBookingDays, maxDailyBookings, maxWeeklyBookings
  - Event Defaults: defaultSessionDuration, defaultGroupCapacity
  - Display: dateFormat, timeFormat

**Schema Design Decisions**
- Separate time slots from bookings to support group sessions (many bookings per slot)
- Session type stored at slot level (one-to-one vs group)
- Capacity tracking for group sessions
- Status field on bookings for cancellation support
- Recurring pattern support for regular training schedules (not yet implemented in UI)

### External Dependencies

**UI Component Libraries**
- Radix UI: Unstyled, accessible component primitives (dialogs, dropdowns, navigation, etc.)
- shadcn/ui: Pre-styled component collection built on Radix UI
- Lucide React: Icon library for consistent iconography
- class-variance-authority & clsx: Dynamic className composition for variants
- tailwind-merge: Intelligent Tailwind class merging

**Form Management**
- React Hook Form: Performant form state management
- @hookform/resolvers: Zod schema integration for validation

**Date/Time Handling**
- date-fns: Lightweight date manipulation and formatting library
- Chosen over moment.js for smaller bundle size and immutability

**Development Tools**
- tsx: TypeScript execution for development server
- esbuild: Fast bundler for production server build
- Vite plugins for Replit integration (error overlay, cartographer, dev banner)

**Database & ORM**
- @neondatabase/serverless: PostgreSQL connection via Neon's edge network
- drizzle-orm: Type-safe ORM
- drizzle-zod: Schema to Zod validation converter
- connect-pg-simple: PostgreSQL session store (prepared for authentication)

**Query & Async State**
- @tanstack/react-query: Server state management with caching and synchronization

**Build & Tooling Decisions**
- Vite over Create React App for faster development experience and better production builds
- Express over Next.js to maintain clear separation between frontend and backend
- Drizzle over Prisma for lighter weight and better PostgreSQL support
- shadcn/ui over Material-UI for greater customization while maintaining accessibility

## Future Enhancements

**Planned Features (Not Yet Implemented)**
- Database persistence (migration from in-memory to PostgreSQL)
- User authentication for trainers
- Recurring slot creation with weekly/biweekly patterns
- Email notifications for booking confirmations and reminders
- Microsoft Calendar integration (OAuth connector available)
- Booking search and filtering in trainer dashboard
- Export bookings to CSV
- Customer booking history portal
- Analytics dashboard with booking trends
- Custom booking form fields
- Time zone support for international customers

## Recent Changes

**November 4, 2025 - Trainer Authentication & Automatic Slot Generation**
- Implemented secure trainer authentication system with Passport.js and bcrypt password hashing
- Added login page with username/password authentication and session management
- Created automatic slot generation service that generates slots based on trainer work hours, working days, and slot increments
- Added database columns: username (unique) and password to trainers table
- All passwords are hashed with bcrypt (salt rounds: 10) before storage
- API responses sanitized to never expose password hashes
- Protected slot generation endpoint with requireAuth middleware and trainer-specific authorization
- Implemented duplicate slot prevention to avoid overlapping time slots
- Added production-ready session configuration with secure settings
- Created /login route for trainer authentication
- Session management with express-session and connect-pg-simple for PostgreSQL session storage

**November 4, 2025 - Multi-Trainer Management**
- Created comprehensive trainer management page at /trainers
- Implemented full CRUD operations for trainers (create, read, update, delete)
- Added API endpoints for trainer management
- Integrated react-hook-form with zodResolver for proper form validation
- Used shadcn Form components following architecture guidelines
- Added navigation link in dashboard sidebar
- Successfully tested end-to-end with validation and data persistence
- Trainers can now manage multiple trainers with individual profiles (name, email, bio, status)

**November 4, 2025 - Database Migration & Integrations**
- Migrated from in-memory storage to PostgreSQL for data persistence
- Created DbStorage class implementing IStorage interface with Drizzle ORM
- Added Integrations tab to settings page with calendar and email integration UI
- Integration options include: Google Calendar, Outlook, SendGrid, Resend, Gmail
- Database tables created: users, trainers, time_slots, bookings, trainer_settings
- Test slots created in database (Nov 10-12, 2025)
- Data now persists across server restarts

**November 4, 2025 - Initial MVP Release**
- Implemented complete booking flow from session type selection to confirmation
- Built trainer dashboard with slot creation and booking management
- Created API layer with capacity validation and availability tracking
- Added real-time cache invalidation for immediate UI updates
- Implemented loading states and error handling throughout the application
- Successfully tested end-to-end booking workflow

**November 4, 2025 - Settings Implementation**
- Added comprehensive settings page inspired by Calendly's configuration options
- Implemented 5 settings categories: Profile, Availability, Booking Rules, Event Defaults, Display
- Created trainerSettings data model with 18 configurable fields
- Built tabbed UI with individual save buttons for each category
- Settings persist in memory storage with automatic default initialization
- Profile settings: trainer name, bio, welcome message, timezone selection, language preference
- Availability settings: working hours, working days (with toggle switches), buffer times, slot increments
- Booking rules: minimum notice period, maximum booking window, daily/weekly limits
- Event defaults: default session duration, default group capacity for new slots
- Display preferences: date format (MM/DD/YYYY, DD/MM/YYYY, YYYY-MM-DD), time format (12h/24h)
- All settings save independently with toast notifications
- Settings values persist when navigating between dashboard views
- Fixed critical bug: replaced useState with useEffect for proper settings data hydration
