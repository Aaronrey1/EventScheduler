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
      
      // Check slot availability
      const slot = await storage.getTimeSlot(validatedData.slotId);
      if (!slot) {
        res.status(404).json({ error: "Time slot not found" });
        return;
      }

      const existingBookings = await storage.getBookingsBySlotId(validatedData.slotId);
      
      // New logic: sessionType is on the booking, not the slot
      // 1-to-1 booking: reject if ANY booking exists (it takes the entire slot)
      if (validatedData.sessionType === "one-to-one" && existingBookings.length > 0) {
        res.status(400).json({ error: "This slot is already booked" });
        return;
      }

      // Group booking: reject if slot is at max capacity OR if there's a 1-to-1 booking
      if (validatedData.sessionType === "group") {
        // Check if there's a 1-to-1 booking (which takes the entire slot)
        const hasOneToOne = existingBookings.some(b => b.sessionType === "one-to-one");
        if (hasOneToOne) {
          res.status(400).json({ error: "This slot is booked for a 1-to-1 session" });
          return;
        }

        // Check if at capacity
        if (existingBookings.length >= slot.maxCapacity) {
          res.status(400).json({ error: "This slot is full" });
          return;
        }
      }

      const booking = await storage.createBooking(validatedData);
      res.json(booking);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors });
      } else {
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

  const httpServer = createServer(app);

  return httpServer;
}
