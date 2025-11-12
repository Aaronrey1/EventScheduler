import type { Express} from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertTimeSlotSchema, insertBookingSchema, insertTrainerSettingsSchema, insertTrainerSchema } from "@shared/schema";
import { z } from "zod";
import passport from "passport";
import { requireAuth, requireAdmin } from "./auth";
import { generateSlotsForTrainer } from "./slotGenerator";
import { hashPassword } from "./passwordUtils";
import { calendarService } from "./calendarService";

const DEFAULT_TRAINER_ID = "default-trainer";

export async function registerRoutes(app: Express): Promise<Server> {
  // Helper function to sanitize trainer data (remove password)
  const sanitizeTrainer = (trainer: any) => {
    const { password, ...safe } = trainer;
    return safe;
  };

  // Authentication API
  app.post("/api/auth/login", passport.authenticate("local"), (req, res) => {
    res.json({ user: sanitizeTrainer(req.user) });
  });

  app.post("/api/auth/logout", (req, res) => {
    req.logout((err) => {
      if (err) {
        res.status(500).json({ error: "Logout failed" });
        return;
      }
      res.json({ success: true });
    });
  });

  app.get("/api/auth/me", (req, res) => {
    if (req.isAuthenticated()) {
      res.json({ user: sanitizeTrainer(req.user) });
    } else {
      res.status(401).json({ error: "Not authenticated" });
    }
  });

  // Time Slots API
  app.get("/api/slots", async (_req, res) => {
    try {
      const slots = await storage.getTimeSlots();
      res.json(slots);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch time slots" });
    }
  });

  app.post("/api/slots", requireAuth, async (req, res) => {
    try {
      const validatedData = insertTimeSlotSchema.parse(req.body);
      const slot = await storage.createTimeSlot(validatedData);
      res.json(slot);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors });
      } else {
        res.status(500).json({ error: "Failed to create time slot" });
      }
    }
  });

  app.delete("/api/slots/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const success = await storage.deleteTimeSlot(id);
      if (success) {
        res.json({ success: true });
      } else {
        res.status(404).json({ error: "Time slot not found" });
      }
    } catch (error) {
      res.status(500).json({ error: "Failed to delete time slot" });
    }
  });

  // Generate unified slots for a trainer
  app.post("/api/slots/generate/:trainerId", requireAuth, async (req: any, res) => {
    try {
      const { trainerId } = req.params;
      const { daysAhead = 30 } = req.body;

      // Get trainer settings
      const settings = await storage.getTrainerSettings(trainerId);
      if (!settings) {
        res.status(404).json({ error: "Trainer settings not found" });
        return;
      }

      // Get existing slots to avoid duplicates
      const existingSlots = await storage.getTimeSlots(trainerId);
      
      // Generate new unified slots
      const newSlots = generateSlotsForTrainer({
        trainerId,
        settings,
        daysAhead,
      });

      // Filter out duplicates (check if slot with same date and time already exists)
      const uniqueSlots = newSlots.filter(newSlot => {
        return !existingSlots.some(existing => 
          existing.date === newSlot.date && 
          existing.startTime === newSlot.startTime &&
          existing.endTime === newSlot.endTime
        );
      });

      // Save all unique slots to database
      const createdSlots = await Promise.all(
        uniqueSlots.map(slot => storage.createTimeSlot(slot))
      );

      res.json({ 
        count: createdSlots.length,
        slots: createdSlots,
        duplicatesSkipped: newSlots.length - uniqueSlots.length
      });
    } catch (error) {
      console.error("Failed to generate slots:", error);
      res.status(500).json({ error: "Failed to generate time slots" });
    }
  });

  // Bookings API
  app.get("/api/bookings", async (_req, res) => {
    try {
      const bookings = await storage.getBookings();
      res.json(bookings);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch bookings" });
    }
  });

  app.post("/api/bookings", async (req, res) => {
    try {
      const validatedData = insertBookingSchema.parse(req.body);
      
      console.log(`[BOOKING] Received booking request for slot ${validatedData.slotId}`);
      
      // Check slot availability
      const slot = await storage.getTimeSlot(validatedData.slotId);
      if (!slot) {
        console.log(`[BOOKING] Slot ${validatedData.slotId} not found - may have been split already`);
        res.status(404).json({ error: "Time slot not found or already booked. Please refresh and select an available slot." });
        return;
      }
      
      console.log(`[BOOKING] Found slot: ${slot.startTime}-${slot.endTime} on ${slot.date}`);

      const existingBookings = await storage.getBookingsBySlotId(validatedData.slotId);
      
      // Module-based training topics (30 minutes)
      const MODULE_BASED_TOPICS = [
        "Azuga UI - Account setup",
        "Azuga UI - Maintenance",
        "Azuga UI - Live maps",
        "Azuga UI - Reports",
        "Azuga UI - Rewards",
        "Azuga UI - Geofences",
        "Azuga UI - Alerts",
      ];
      
      // Check if this is a Module-based training (30-min) booking on a 60-min slot
      const isModuleBasedTraining = validatedData.trainingTopic && MODULE_BASED_TOPICS.includes(validatedData.trainingTopic);
      const [startHour, startMin] = slot.startTime.split(':').map(Number);
      const [endHour, endMin] = slot.endTime.split(':').map(Number);
      const slotDuration = (endHour * 60 + endMin) - (startHour * 60 + startMin);
      const needsSlotSplit = isModuleBasedTraining && slotDuration === 60;

      let actualSlotId = validatedData.slotId;

      // If Module-based training on 60-min slot, split it
      if (needsSlotSplit && existingBookings.length === 0) {
        console.log(`[SPLIT] Splitting 60-min slot ${slot.id} (${slot.startTime}-${slot.endTime}) for Module-based training`);
        
        // Calculate mid-point time
        const totalMinutes = startMin + 30;
        const midHour = totalMinutes >= 60 ? startHour + 1 : startHour;
        const midMin = totalMinutes >= 60 ? totalMinutes - 60 : totalMinutes;
        const midTime = `${String(midHour).padStart(2, '0')}:${String(midMin).padStart(2, '0')}`;
        
        console.log(`[SPLIT] Creating first half: ${slot.startTime}-${midTime}`);
        // Create first 30-min slot (this is where the booking will go)
        const firstHalfSlot = await storage.createTimeSlot({
          trainerId: slot.trainerId,
          date: slot.date,
          startTime: slot.startTime,
          endTime: midTime,
          maxCapacity: 1, // Module-based is always 1-to-1
        });
        
        console.log(`[SPLIT] Creating second half: ${midTime}-${slot.endTime}`);
        // Create second 30-min slot (remains available)
        const secondHalfSlot = await storage.createTimeSlot({
          trainerId: slot.trainerId,
          date: slot.date,
          startTime: midTime,
          endTime: slot.endTime,
          maxCapacity: 1,
        });
        
        console.log(`[SPLIT] Deleting original 60-min slot ${slot.id}`);
        // Delete original 60-min slot
        await storage.deleteTimeSlot(slot.id);
        
        // Use the first half slot for this booking
        actualSlotId = firstHalfSlot.id;
        
        console.log(`[SPLIT] Split complete. First: ${firstHalfSlot.id}, Second: ${secondHalfSlot.id}. Using ${firstHalfSlot.id} for booking`);
      }

      // Get the actual slot (either original or newly created first half)
      const bookingSlot = needsSlotSplit && existingBookings.length === 0 
        ? await storage.getTimeSlot(actualSlotId) 
        : slot;
      
      if (!bookingSlot) {
        res.status(500).json({ error: "Failed to create split slots" });
        return;
      }

      // Re-check bookings on the actual slot
      const actualSlotBookings = await storage.getBookingsBySlotId(actualSlotId);
      
      // New logic: sessionType is on the booking, not the slot
      // 1-to-1 booking: reject if ANY booking exists (it takes the entire slot)
      if (validatedData.sessionType === "one-to-one" && actualSlotBookings.length > 0) {
        res.status(400).json({ error: "This slot is already booked" });
        return;
      }

      // Group booking: reject if slot is at max capacity OR if there's a 1-to-1 booking
      if (validatedData.sessionType === "group") {
        // Check if there's a 1-to-1 booking (which takes the entire slot)
        const hasOneToOne = actualSlotBookings.some(b => b.sessionType === "one-to-one");
        if (hasOneToOne) {
          res.status(400).json({ error: "This slot is booked for a 1-to-1 session" });
          return;
        }

        // Check if at capacity
        if (actualSlotBookings.length >= bookingSlot.maxCapacity) {
          res.status(400).json({ error: "This slot is full" });
          return;
        }
      }

      // Create booking with actual slot ID (might be split slot)
      const bookingData = { ...validatedData, slotId: actualSlotId };
      const booking = await storage.createBooking(bookingData);
      
      // Return booking with slot details (including the actual slot used after potential split)
      res.json({
        ...booking,
        slotId: actualSlotId, // Return the actual slot ID (might be different if split occurred)
        actualSlot: bookingSlot, // Include slot details for reference
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors });
      } else {
        console.error("Booking creation error:", error);
        res.status(500).json({ error: "Failed to create booking" });
      }
    }
  });

  app.delete("/api/bookings/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const success = await storage.cancelBooking(id);
      if (success) {
        res.json({ success: true });
      } else {
        res.status(404).json({ error: "Booking not found" });
      }
    } catch (error) {
      res.status(500).json({ error: "Failed to cancel booking" });
    }
  });

  // Get slots with availability info (unified slots for both 1-to-1 and group)
  app.get("/api/slots/availability", async (_req, res) => {
    try {
      // Only show slots for the default trainer (not all trainers)
      const slots = await storage.getTimeSlots("default-trainer");
      
      // Get calendar events to check for conflicts
      const now = new Date();
      const futureDate = new Date();
      futureDate.setMonth(futureDate.getMonth() + 3); // Look 3 months ahead
      
      const calendarEvents = await calendarService.getCalendarEvents(
        DEFAULT_TRAINER_ID,
        now,
        futureDate
      );
      
      const slotsWithAvailability = await Promise.all(
        slots.map(async (slot) => {
          const bookings = await storage.getBookingsBySlotId(slot.id);
          const bookedCount = bookings.length;
          
          // Check if there's a 1-to-1 booking (which takes the entire slot)
          const hasOneToOne = bookings.some(b => b.sessionType === "one-to-one");
          
          // Check if slot conflicts with calendar events
          const isBlocked = calendarService.isSlotConflicting(
            slot.date,
            slot.startTime,
            slot.endTime,
            calendarEvents
          );
          
          // Calculate availability for each booking type
          // If calendar shows trainer is busy, slot is not available
          const availableForOneToOne = !isBlocked && bookedCount === 0; // 1-to-1 needs completely empty slot
          const availableForGroup = !isBlocked && !hasOneToOne && bookedCount < slot.maxCapacity; // Group needs no 1-to-1 and space
          
          // General availability (for backward compatibility)
          const available = availableForOneToOne || availableForGroup;
          const remainingSpots = hasOneToOne ? 0 : slot.maxCapacity - bookedCount;

          return {
            ...slot,
            bookedCount,
            available,
            availableForOneToOne,
            availableForGroup,
            remainingSpots,
            calendarBlocked: isBlocked,
          };
        })
      );
      res.json(slotsWithAvailability);
    } catch (error) {
      console.error("Failed to fetch slot availability:", error);
      res.status(500).json({ error: "Failed to fetch slot availability" });
    }
  });

  // Get bookings with slot details
  app.get("/api/bookings/details", async (_req, res) => {
    try {
      const bookings = await storage.getBookings();
      const bookingsWithDetails = await Promise.all(
        bookings.map(async (booking) => {
          const slot = await storage.getTimeSlot(booking.slotId);
          const allBookingsForSlot = await storage.getBookingsBySlotId(booking.slotId);
          
          return {
            ...booking,
            date: slot?.date,
            startTime: slot?.startTime,
            endTime: slot?.endTime,
            currentCapacity: allBookingsForSlot.length,
            maxCapacity: slot?.maxCapacity,
          };
        })
      );
      res.json(bookingsWithDetails);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch booking details" });
    }
  });

  // Trainers API
  app.get("/api/trainers", async (_req, res) => {
    try {
      const trainers = await storage.getTrainers();
      // Remove passwords from response
      const sanitizedTrainers = trainers.map(sanitizeTrainer);
      res.json(sanitizedTrainers);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch trainers" });
    }
  });

  app.get("/api/trainers/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const trainer = await storage.getTrainer(id);
      if (trainer) {
        // Remove password from response
        res.json(sanitizeTrainer(trainer));
      } else {
        res.status(404).json({ error: "Trainer not found" });
      }
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch trainer" });
    }
  });

  app.post("/api/trainers", requireAdmin, async (req, res) => {
    try {
      const validatedData = insertTrainerSchema.parse(req.body);
      
      // Hash password if provided
      if (validatedData.password) {
        validatedData.password = await hashPassword(validatedData.password);
      }
      
      const trainer = await storage.createTrainer(validatedData);
      // Remove password from response
      res.json(sanitizeTrainer(trainer));
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors });
      } else {
        res.status(500).json({ error: "Failed to create trainer" });
      }
    }
  });

  app.patch("/api/trainers/:id", requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const validatedData = insertTrainerSchema.partial().parse(req.body);
      
      // Hash password if being updated
      if (validatedData.password) {
        validatedData.password = await hashPassword(validatedData.password);
      }
      
      const trainer = await storage.updateTrainer(id, validatedData);
      if (trainer) {
        // Remove password from response
        res.json(sanitizeTrainer(trainer));
      } else {
        res.status(404).json({ error: "Trainer not found" });
      }
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors });
      } else {
        res.status(500).json({ error: "Failed to update trainer" });
      }
    }
  });

  // Password reset endpoint
  app.patch("/api/trainers/:id/password", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const { newPassword, currentPassword } = req.body;
      const currentUser = req.user as any;

      if (!newPassword || newPassword.length < 6) {
        return res.status(400).json({ error: "New password must be at least 6 characters" });
      }

      // If user is not admin and trying to change someone else's password
      if (currentUser.role !== "admin" && currentUser.id !== id) {
        return res.status(403).json({ error: "You can only change your own password" });
      }

      // If user is changing their own password (not admin), verify current password
      if (currentUser.id === id && currentUser.role !== "admin") {
        if (!currentPassword) {
          return res.status(400).json({ error: "Current password is required" });
        }
        const trainer = await storage.getTrainer(id);
        if (!trainer || !trainer.password) {
          return res.status(404).json({ error: "Trainer not found" });
        }
        const { comparePassword } = await import("./passwordUtils");
        const isValid = await comparePassword(currentPassword, trainer.password);
        if (!isValid) {
          return res.status(401).json({ error: "Current password is incorrect" });
        }
      }

      // Hash the new password
      const hashedPassword = await hashPassword(newPassword);
      const trainer = await storage.updateTrainer(id, { password: hashedPassword });
      
      if (trainer) {
        res.json({ success: true, message: "Password updated successfully" });
      } else {
        res.status(404).json({ error: "Trainer not found" });
      }
    } catch (error) {
      res.status(500).json({ error: "Failed to update password" });
    }
  });

  app.delete("/api/trainers/:id", requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      
      // Check if trainer has any time slots
      const slots = await storage.getTimeSlots(id);
      if (slots.length > 0) {
        return res.status(400).json({ 
          error: "Cannot delete trainer with existing time slots. Please delete all time slots first." 
        });
      }
      
      const success = await storage.deleteTrainer(id);
      if (success) {
        res.json({ success: true });
      } else {
        res.status(404).json({ error: "Trainer not found" });
      }
    } catch (error) {
      console.error("Failed to delete trainer:", error);
      res.status(500).json({ error: "Failed to delete trainer" });
    }
  });

  // Public Settings API (for booking page - no auth required)
  app.get("/api/public/settings", async (_req, res) => {
    try {
      const settings = await storage.getTrainerSettings(DEFAULT_TRAINER_ID);
      if (!settings) {
        return res.status(404).json({ error: "Settings not found" });
      }
      // Return only safe, display-oriented fields (no sensitive credentials)
      const publicSettings = {
        brandName: settings.brandName,
        brandDescription: settings.brandDescription,
        logoUrl: settings.logoUrl,
        heroImageUrl: settings.heroImageUrl,
        welcomeMessage: settings.welcomeMessage,
        timeZone: settings.timeZone,
        language: settings.language,
      };
      res.json(publicSettings);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch settings" });
    }
  });

  // Trainer Settings API
  app.get("/api/settings", requireAuth, async (_req, res) => {
    try {
      const settings = await storage.getTrainerSettings(DEFAULT_TRAINER_ID);
      res.json(settings);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch settings" });
    }
  });

  app.patch("/api/settings", requireAuth, async (req, res) => {
    try {
      const validatedData = insertTrainerSettingsSchema.partial().parse(req.body);
      const settings = await storage.updateTrainerSettings(DEFAULT_TRAINER_ID, validatedData);
      res.json(settings);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors });
      } else {
        res.status(500).json({ error: "Failed to update settings" });
      }
    }
  });

  // Dialer Integration API
  // Helper function to parse slot date/time in Pacific Time timezone
  const parseSlotDateTimeInPacific = (date: string, startTime: string): Date => {
    // Slots are stored as YYYY-MM-DD and HH:MM in Pacific Time
    // Parse the date/time as if it's in America/Los_Angeles timezone
    // and return as a proper UTC Date object
    
    const [year, month, day] = date.split('-').map(Number);
    const [hours, minutes] = startTime.split(':').map(Number);
    
    // Create a localized datetime string
    const localDateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}T${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:00`;
    
    // Parse this as a Pacific Time datetime
    // We'll create the date and check if it's in PDT or PST using toLocaleString
    const testDate = new Date(`${localDateStr}-08:00`); // Start with PST assumption
    const tzName = testDate.toLocaleString('en-US', { 
      timeZone: 'America/Los_Angeles', 
      timeZoneName: 'short' 
    });
    
    // Determine actual offset: PDT = UTC-7, PST = UTC-8
    const offset = tzName.includes('PDT') ? '-07:00' : '-08:00';
    
    // Create the final datetime with correct offset
    return new Date(`${localDateStr}${offset}`);
  };
  
  // Middleware to authenticate dialer requests using API key
  const requireDialerAuth = (req: any, res: any, next: any) => {
    const apiKey = req.headers['x-api-key'];
    const expectedApiKey = process.env.DIALER_API_KEY;
    
    if (!expectedApiKey) {
      console.error("DIALER_API_KEY not configured");
      res.status(500).json({ error: "API key not configured" });
      return;
    }
    
    if (!apiKey || apiKey !== expectedApiKey) {
      res.status(401).json({ error: "Unauthorized: Invalid API key" });
      return;
    }
    
    next();
  };

  // GET /api/dialer/bookings - Fetch all upcoming confirmed bookings with full details
  app.get("/api/dialer/bookings", requireDialerAuth, async (_req, res) => {
    try {
      const allBookings = await storage.getBookings();
      
      // Filter only confirmed bookings
      const confirmedBookings = allBookings.filter(b => b.status === "confirmed");
      
      // Get current date/time for filtering upcoming bookings
      const now = new Date();
      
      const bookingsWithDetails = await Promise.all(
        confirmedBookings.map(async (booking) => {
          const slot = await storage.getTimeSlot(booking.slotId);
          
          if (!slot) return null;
          
          // Parse slot date and time in Pacific Time timezone
          const slotDateTime = parseSlotDateTimeInPacific(slot.date, slot.startTime);
          
          // Only include upcoming bookings
          if (slotDateTime <= now) return null;
          
          return {
            bookingId: booking.id,
            customerName: booking.customerName,
            customerEmail: booking.customerEmail,
            customerPhone: booking.customerPhone,
            customerCompany: booking.customerCompany,
            sessionType: booking.sessionType,
            trainingTopic: booking.trainingTopic,
            date: slot.date,
            startTime: slot.startTime,
            endTime: slot.endTime,
            slotDateTime: slotDateTime.toISOString(),
            status: booking.status,
            createdAt: booking.createdAt,
          };
        })
      );
      
      // Filter out nulls and sort by datetime
      const upcomingBookings = bookingsWithDetails
        .filter(b => b !== null)
        .sort((a, b) => new Date(a!.slotDateTime).getTime() - new Date(b!.slotDateTime).getTime());
      
      res.json(upcomingBookings);
    } catch (error) {
      console.error("Dialer API error:", error);
      res.status(500).json({ error: "Failed to fetch bookings for dialer" });
    }
  });

  // GET /api/dialer/upcoming-reminders - Fetch bookings needing reminders (within next 1-2 hours)
  app.get("/api/dialer/upcoming-reminders", requireDialerAuth, async (req, res) => {
    try {
      const allBookings = await storage.getBookings();
      
      // Filter only confirmed bookings
      const confirmedBookings = allBookings.filter(b => b.status === "confirmed");
      
      // Get current time and time window for reminders
      const now = new Date();
      const oneHourFromNow = new Date(now.getTime() + 60 * 60 * 1000);
      const twoHoursFromNow = new Date(now.getTime() + 2 * 60 * 60 * 1000);
      
      const bookingsNeedingReminders = await Promise.all(
        confirmedBookings.map(async (booking) => {
          const slot = await storage.getTimeSlot(booking.slotId);
          
          if (!slot) return null;
          
          // Parse slot date and time in Pacific Time timezone
          const slotDateTime = parseSlotDateTimeInPacific(slot.date, slot.startTime);
          
          // Check if booking is within the reminder window (1-2 hours from now)
          if (slotDateTime <= oneHourFromNow || slotDateTime > twoHoursFromNow) {
            return null;
          }
          
          return {
            bookingId: booking.id,
            customerName: booking.customerName,
            customerEmail: booking.customerEmail,
            customerPhone: booking.customerPhone,
            customerCompany: booking.customerCompany,
            sessionType: booking.sessionType,
            trainingTopic: booking.trainingTopic,
            date: slot.date,
            startTime: slot.startTime,
            endTime: slot.endTime,
            slotDateTime: slotDateTime.toISOString(),
            minutesUntilSession: Math.floor((slotDateTime.getTime() - now.getTime()) / (60 * 1000)),
            status: booking.status,
          };
        })
      );
      
      // Filter out nulls and sort by datetime
      const reminders = bookingsNeedingReminders
        .filter(b => b !== null)
        .sort((a, b) => new Date(a!.slotDateTime).getTime() - new Date(b!.slotDateTime).getTime());
      
      res.json(reminders);
    } catch (error) {
      console.error("Dialer API error:", error);
      res.status(500).json({ error: "Failed to fetch reminder bookings" });
    }
  });

  // PATCH /api/dialer/confirmation - Update booking based on customer confirmation
  app.patch("/api/dialer/confirmation", requireDialerAuth, async (req, res) => {
    try {
      const { bookingId, confirmed, action } = req.body;
      
      if (!bookingId) {
        res.status(400).json({ error: "bookingId is required" });
        return;
      }
      
      const booking = await storage.getBooking(bookingId);
      if (!booking) {
        res.status(404).json({ error: "Booking not found" });
        return;
      }
      
      // Handle different actions based on customer IVR response
      // action can be: "confirmed", "postpone_requested", "no_answer", "cancelled"
      let newStatus = booking.status;
      
      if (action === "confirmed") {
        // Customer confirmed - keep status as confirmed
        newStatus = "confirmed";
      } else if (action === "postpone_requested") {
        // Customer wants to postpone - you can add custom logic here
        // For now, we'll keep it confirmed but you could add a flag
        newStatus = "confirmed"; // Or add a new status type
      } else if (action === "cancelled" || action === "no_answer") {
        // Customer cancelled or no answer - optionally cancel
        // You can customize this behavior
        newStatus = booking.status; // Keep current status
      }
      
      // Note: The current schema doesn't have a field for confirmation status
      // You might want to add a confirmationStatus field to the bookings table
      // For now, this endpoint acknowledges the dialer's webhook
      
      res.json({ 
        success: true,
        bookingId,
        action,
        currentStatus: booking.status,
        message: "Confirmation received from dialer"
      });
    } catch (error) {
      console.error("Dialer API error:", error);
      res.status(500).json({ error: "Failed to process confirmation" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
