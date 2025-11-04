# Design Guidelines: Training Booking Platform

## Design Approach

**Reference-Based System Approach**: Drawing inspiration from Calendly, Cal.com, and Linear for their clean, functional booking interfaces combined with Material Design principles for interaction patterns.

**Core Philosophy**: Prioritize clarity, efficiency, and trust. The interface should make booking training sessions feel effortless while providing trainers with powerful management capabilities.

## Typography System

**Font Stack**: Inter (Primary), System UI (Fallback)
- Load via Google Fonts: Inter weights 400, 500, 600, 700

**Hierarchy**:
- Page Titles: text-3xl (36px), font-semibold, leading-tight
- Section Headers: text-2xl (24px), font-semibold
- Card/Component Titles: text-xl (20px), font-medium
- Body Text: text-base (16px), font-normal, leading-relaxed
- Labels/Meta: text-sm (14px), font-medium
- Captions/Helper: text-xs (12px), font-normal

## Layout & Spacing System

**Container Strategy**:
- Max-width: max-w-7xl for dashboard layouts
- Max-width: max-w-2xl for booking forms and focused content
- Padding: px-4 on mobile, px-6 on tablet, px-8 on desktop

**Spacing Units** (Tailwind):
- Micro spacing: 2, 3 (gaps between related elements)
- Component spacing: 4, 6 (internal component padding)
- Section spacing: 8, 12, 16 (between major sections)
- Use py-16 to py-24 for page section vertical rhythm

**Grid Systems**:
- Dashboard: 12-column grid (grid-cols-12) for complex layouts
- Booking cards: 3-column grid on desktop (lg:grid-cols-3), 2 on tablet (md:grid-cols-2), 1 on mobile
- Gap spacing: gap-4 for tight grids, gap-6 for comfortable spacing

## Component Library

### Navigation Header
- Sticky top navigation (sticky top-0)
- Height: h-16
- Logo on left, navigation items center, user profile/actions right
- Clean horizontal layout with subtle bottom border

### Calendar View (Customer Booking)
- Full calendar month view showing available slots
- Week view toggle option for granular selection
- Day cells: Minimum touch target 44x44px (h-11 w-11)
- Available slots highlighted with subtle visual treatment
- Selected date: prominent border treatment
- Unavailable dates: reduced opacity (opacity-40)

### Session Type Selector
- Large card-based selection: 1-to-1 vs Group Training
- Cards: min-h-32, rounded-lg, with icon, title, and brief description
- Hover state: subtle elevation (shadow-md)
- Selected state: distinct border treatment (border-2)

### Booking Form
- Single column layout, max-w-lg
- Form sections grouped with spacing (space-y-6)
- Input fields: h-11, rounded-md, with clear labels above
- Required field indicators: small asterisk, accessible labels
- Submit button: Prominent, full-width on mobile, min-w-48 on desktop

### Trainer Dashboard

**Layout**: Sidebar navigation (w-64) + main content area
- Sidebar: Fixed position, full height, navigation links with icons
- Main content: Flexible width, scrollable

**Booking Cards**: Display upcoming sessions
- Card structure: rounded-lg, p-6, shadow-sm
- Content hierarchy: Date/time (prominent), session type badge, customer info, capacity indicator (for group)
- Actions: Cancel/Reschedule buttons as secondary actions (text-sm)

**Availability Management**:
- Time slot grid: Visual blocks representing availability
- Recurring schedule interface: Weekly template view with time picker
- Add slot button: Prominent, fixed position or floating action

### Slot Availability Display
- Real-time capacity counter for group sessions: "3 of 10 spots remaining"
- Progress bar: h-2, rounded-full, showing capacity visually
- 1-to-1 sessions: Simple "Available" or "Booked" status

### Confirmation Screen
- Center-aligned, max-w-md
- Success icon (checkmark): Large (w-16 h-16), centered
- Booking details card: All relevant information clearly formatted
- Download/Add to calendar option (even without integration): Downloadable .ics file
- Return to dashboard/book another session CTAs

### Empty States
- Centered layout with illustration placeholder (w-48 h-48)
- Helpful message: text-lg
- Primary action button to resolve empty state

## Interaction Patterns

**Date Selection**:
- Click date in calendar → Show available time slots for that day
- Time slots displayed as button grid (grid-cols-2 md:grid-cols-3)
- Selected time: Filled state, others outlined

**Form Validation**:
- Inline validation on blur
- Error messages: text-sm, positioned directly below field
- Success indicators: Subtle checkmark icon in field

**Loading States**:
- Skeleton screens for calendar and booking lists
- Spinner for form submissions: Centered, h-6 w-6
- Optimistic UI updates where possible

**Modals & Overlays**:
- Cancellation confirmation: Small modal (max-w-md), centered
- Rescheduling: Full-screen overlay on mobile, modal on desktop
- Close button: Absolute positioned top-right

## Accessibility & Responsiveness

**Mobile-First Breakpoints**:
- Mobile: Stack all multi-column layouts to single column
- Tablet (md): 2-column grids, maintain sidebar navigation
- Desktop (lg): Full 3-column grids, expanded sidebar

**Touch Targets**:
- Minimum 44x44px for all interactive elements
- Adequate spacing between adjacent buttons (gap-3 minimum)

**Focus States**:
- Visible focus rings on all interactive elements (ring-2 ring-offset-2)
- Keyboard navigation fully supported

## Images

**No hero image required** - this is a functional application, not a marketing site.

**Avatar/Profile Images**:
- Trainer profile: Circular, w-10 h-10 in header, w-24 h-24 in profile settings
- Customer avatars in booking list: w-8 h-8, circular

**Icon Usage**:
- Heroicons via CDN (outline style for navigation, solid for filled states)
- Calendar icon, clock icon, users icon (group), user icon (1-to-1)
- Consistent 20px (w-5 h-5) for inline icons, 24px (w-6 h-6) for prominent icons

## Animation Guidelines

**Minimal, Purposeful Animation**:
- Modal/drawer entrance: Slide-in from bottom (mobile) or fade-in (desktop), 200ms
- Form submission: Button loading spinner only
- Calendar transitions: Subtle fade between months, 150ms
- No scroll-triggered animations
- No unnecessary hover animations beyond standard button states

This design creates a trustworthy, efficient booking experience that prioritizes user tasks while maintaining visual polish.