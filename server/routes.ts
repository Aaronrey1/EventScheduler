import type { Express} from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertTimeSlotSchema, insertBookingSchema, insertTrainerSettingsSchema, insertTrainerSchema } from "@shared/schema";
import { z } from "zod";
import passport from "passport";
import { requireAuth, requireAdmin } from "./auth";
import { generateSlotsForTrainer } from "./slotGenerator";
import { hashPassword } from "./passwordUtils";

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

  app.post("/api/slots", async (req, res) => {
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

  app.delete("/api/slots/:id", async (req, res) => {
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

  // Generate slots for a trainer
  app.post("/api/slots/generate/:trainerId", async (req: any, res) => {
    try {
      const { trainerId } = req.params;
      const { daysAhead = 30, sessionType = "one-to-one" } = req.body;

      // For now, allow default trainer to generate slots without auth
      // TODO: Re-add authentication when trainer login is fully implemented
      // Authorization: trainers can only generate slots for themselves
      // if (req.user && req.user.id !== trainerId) {
      //   res.status(403).json({ error: "Forbidden: cannot generate slots for another trainer" });
      //   return;
      // }

      // Get trainer settings
      const settings = await storage.getTrainerSettings(trainerId);
      if (!settings) {
        res.status(404).json({ error: "Trainer settings not found" });
        return;
      }

      // Get existing slots to avoid duplicates
      const existingSlots = await storage.getTimeSlots(trainerId);
      
      // Generate new slots
      const newSlots = generateSlotsForTrainer({
        trainerId,
        settings,
        daysAhead,
        sessionType,
      });

      // Filter out duplicates (check if slot with same date, time, and session type already exists)
      const uniqueSlots = newSlots.filter(newSlot => {
        return !existingSlots.some(existing => 
          existing.date === newSlot.date && 
          existing.startTime === newSlot.startTime &&
          existing.endTime === newSlot.endTime &&
          existing.sessionType === newSlot.sessionType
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
      
      if (slot.sessionType === "one-to-one" && existingBookings.length > 0) {
        res.status(400).json({ error: "This slot is already booked" });
        return;
      }

      if (slot.sessionType === "group" && existingBookings.length >= slot.maxCapacity) {
        res.status(400).json({ error: "This slot is full" });
        return;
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

  // Get slots with availability info
  app.get("/api/slots/availability", async (_req, res) => {
    try {
      // Only show slots for the default trainer (not all trainers)
      const slots = await storage.getTimeSlots("default-trainer");
      const slotsWithAvailability = await Promise.all(
        slots.map(async (slot) => {
          const bookings = await storage.getBookingsBySlotId(slot.id);
          const bookedCount = bookings.length;
          const available = slot.sessionType === "one-to-one" 
            ? bookedCount === 0 
            : bookedCount < slot.maxCapacity;
          const remainingSpots = slot.sessionType === "group" 
            ? slot.maxCapacity - bookedCount 
            : (available ? 1 : 0);

          return {
            ...slot,
            bookedCount,
            available,
            remainingSpots,
          };
        })
      );
      res.json(slotsWithAvailability);
    } catch (error) {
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
            sessionType: slot?.sessionType,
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
      const success = await storage.deleteTrainer(id);
      if (success) {
        res.json({ success: true });
      } else {
        res.status(404).json({ error: "Trainer not found" });
      }
    } catch (error) {
      res.status(500).json({ error: "Failed to delete trainer" });
    }
  });

  // Trainer Settings API
  app.get("/api/settings", async (_req, res) => {
    try {
      const settings = await storage.getTrainerSettings(DEFAULT_TRAINER_ID);
      res.json(settings);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch settings" });
    }
  });

  app.patch("/api/settings", async (req, res) => {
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
