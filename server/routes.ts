import type { Express} from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertTimeSlotSchema, insertBookingSchema, insertTrainerSettingsSchema, insertTrainerSchema } from "@shared/schema";
import { z } from "zod";

const DEFAULT_TRAINER_ID = "default-trainer";

export async function registerRoutes(app: Express): Promise<Server> {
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
      const slots = await storage.getTimeSlots();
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
      res.json(trainers);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch trainers" });
    }
  });

  app.get("/api/trainers/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const trainer = await storage.getTrainer(id);
      if (trainer) {
        res.json(trainer);
      } else {
        res.status(404).json({ error: "Trainer not found" });
      }
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch trainer" });
    }
  });

  app.post("/api/trainers", async (req, res) => {
    try {
      const validatedData = insertTrainerSchema.parse(req.body);
      const trainer = await storage.createTrainer(validatedData);
      res.json(trainer);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors });
      } else {
        res.status(500).json({ error: "Failed to create trainer" });
      }
    }
  });

  app.patch("/api/trainers/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const validatedData = insertTrainerSchema.partial().parse(req.body);
      const trainer = await storage.updateTrainer(id, validatedData);
      if (trainer) {
        res.json(trainer);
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

  app.delete("/api/trainers/:id", async (req, res) => {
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
