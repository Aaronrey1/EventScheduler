import { type User, type InsertUser, type Trainer, type InsertTrainer, type TimeSlot, type InsertTimeSlot, type Booking, type InsertBooking, type TrainerSettings, type InsertTrainerSettings } from "@shared/schema";
import { users, trainers, timeSlots, bookings, trainerSettings } from "@shared/schema";
import { randomUUID } from "crypto";
import { db } from "./db";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  createTrainer(trainer: InsertTrainer): Promise<Trainer>;
  getTrainers(): Promise<Trainer[]>;
  getTrainer(id: string): Promise<Trainer | undefined>;
  getTrainerByUsername(username: string): Promise<Trainer | undefined>;
  updateTrainer(id: string, updates: Partial<InsertTrainer>): Promise<Trainer | undefined>;
  deleteTrainer(id: string): Promise<boolean>;
  
  createTimeSlot(slot: InsertTimeSlot): Promise<TimeSlot>;
  getTimeSlots(trainerId?: string): Promise<TimeSlot[]>;
  getTimeSlot(id: string): Promise<TimeSlot | undefined>;
  deleteTimeSlot(id: string): Promise<boolean>;
  
  createBooking(booking: InsertBooking): Promise<Booking>;
  getBookings(): Promise<Booking[]>;
  getBookingsBySlotId(slotId: string): Promise<Booking[]>;
  getBooking(id: string): Promise<Booking | undefined>;
  cancelBooking(id: string): Promise<boolean>;
  
  getTrainerSettings(trainerId: string): Promise<TrainerSettings | undefined>;
  updateTrainerSettings(trainerId: string, settings: Partial<InsertTrainerSettings>): Promise<TrainerSettings>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private trainers: Map<string, Trainer>;
  private timeSlots: Map<string, TimeSlot>;
  private bookings: Map<string, Booking>;
  private settings: Map<string, TrainerSettings>;

  constructor() {
    this.users = new Map();
    this.trainers = new Map();
    this.timeSlots = new Map();
    this.bookings = new Map();
    this.settings = new Map();
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async createTrainer(insertTrainer: InsertTrainer): Promise<Trainer> {
    const id = randomUUID();
    const trainer: Trainer = {
      id,
      name: insertTrainer.name,
      email: insertTrainer.email,
      username: insertTrainer.username ?? null,
      password: insertTrainer.password ?? null,
      bio: insertTrainer.bio ?? null,
      isActive: insertTrainer.isActive ?? true,
      createdAt: new Date(),
    };
    this.trainers.set(id, trainer);
    return trainer;
  }

  async getTrainers(): Promise<Trainer[]> {
    return Array.from(this.trainers.values());
  }

  async getTrainer(id: string): Promise<Trainer | undefined> {
    return this.trainers.get(id);
  }

  async getTrainerByUsername(username: string): Promise<Trainer | undefined> {
    return Array.from(this.trainers.values()).find(
      (trainer) => trainer.username === username,
    );
  }

  async updateTrainer(id: string, updates: Partial<InsertTrainer>): Promise<Trainer | undefined> {
    const trainer = this.trainers.get(id);
    if (!trainer) return undefined;
    
    const updated: Trainer = { ...trainer, ...updates };
    this.trainers.set(id, updated);
    return updated;
  }

  async deleteTrainer(id: string): Promise<boolean> {
    return this.trainers.delete(id);
  }

  async createTimeSlot(insertSlot: InsertTimeSlot): Promise<TimeSlot> {
    const id = randomUUID();
    const slot: TimeSlot = {
      id,
      trainerId: insertSlot.trainerId ?? null,
      date: insertSlot.date,
      startTime: insertSlot.startTime,
      endTime: insertSlot.endTime,
      maxCapacity: insertSlot.maxCapacity ?? 10,
      isRecurring: insertSlot.isRecurring ?? false,
      recurringPattern: insertSlot.recurringPattern ?? null,
      createdAt: new Date(),
    };
    this.timeSlots.set(id, slot);
    return slot;
  }

  async getTimeSlots(trainerId?: string): Promise<TimeSlot[]> {
    const slots = Array.from(this.timeSlots.values());
    if (trainerId) {
      return slots.filter(slot => slot.trainerId === trainerId);
    }
    return slots;
  }

  async getTimeSlot(id: string): Promise<TimeSlot | undefined> {
    return this.timeSlots.get(id);
  }

  async deleteTimeSlot(id: string): Promise<boolean> {
    return this.timeSlots.delete(id);
  }

  async createBooking(insertBooking: InsertBooking): Promise<Booking> {
    const id = randomUUID();
    const booking: Booking = {
      id,
      slotId: insertBooking.slotId,
      customerName: insertBooking.customerName,
      customerEmail: insertBooking.customerEmail,
      customerCompany: insertBooking.customerCompany ?? null,
      sessionType: insertBooking.sessionType,
      status: "confirmed",
      createdAt: new Date(),
    };
    this.bookings.set(id, booking);
    return booking;
  }

  async getBookings(): Promise<Booking[]> {
    return Array.from(this.bookings.values()).filter(b => b.status === "confirmed");
  }

  async getBookingsBySlotId(slotId: string): Promise<Booking[]> {
    return Array.from(this.bookings.values()).filter(
      (b) => b.slotId === slotId && b.status === "confirmed"
    );
  }

  async getBooking(id: string): Promise<Booking | undefined> {
    return this.bookings.get(id);
  }

  async cancelBooking(id: string): Promise<boolean> {
    const booking = this.bookings.get(id);
    if (booking) {
      booking.status = "cancelled";
      return true;
    }
    return false;
  }

  async getTrainerSettings(trainerId: string): Promise<TrainerSettings | undefined> {
    let settings = this.settings.get(trainerId);
    if (!settings) {
      // Return default settings
      const id = randomUUID();
      settings = {
        id,
        trainerId,
        welcomeMessage: null,
        timeZone: "America/New_York",
        language: "en",
        workingHoursStart: "09:00",
        workingHoursEnd: "17:00",
        workingDays: "1,2,3,4,5",
        bufferBefore: 0,
        bufferAfter: 0,
        slotIncrement: 30,
        minNoticeHours: 24,
        maxBookingDays: 60,
        maxDailyBookings: null,
        maxWeeklyBookings: null,
        defaultSessionDuration: 60,
        defaultGroupCapacity: 10,
        dateFormat: "MM/DD/YYYY",
        timeFormat: "12h",
        calendarProvider: null,
        calendarConnected: false,
        emailProvider: null,
        emailConnected: false,
        emailNotificationsEnabled: false,
        updatedAt: new Date(),
      };
      this.settings.set(trainerId, settings);
    }
    return settings;
  }

  async updateTrainerSettings(trainerId: string, updates: Partial<InsertTrainerSettings>): Promise<TrainerSettings> {
    const current = await this.getTrainerSettings(trainerId);
    if (!current) throw new Error("Settings not initialized");
    
    const updated = {
      ...current,
      ...updates,
      updatedAt: new Date(),
    };
    this.settings.set(trainerId, updated);
    return updated;
  }
}

import { eq, and } from "drizzle-orm";

export type Storage = IStorage;

export class DbStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.id, id));
    return result[0];
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.username, username));
    return result[0];
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const result = await db.insert(users).values(insertUser).returning();
    return result[0];
  }

  async createTrainer(insertTrainer: InsertTrainer): Promise<Trainer> {
    const result = await db.insert(trainers).values(insertTrainer).returning();
    return result[0];
  }

  async getTrainers(): Promise<Trainer[]> {
    return await db.select().from(trainers);
  }

  async getTrainer(id: string): Promise<Trainer | undefined> {
    const result = await db.select().from(trainers).where(eq(trainers.id, id));
    return result[0];
  }

  async getTrainerByUsername(username: string): Promise<Trainer | undefined> {
    const result = await db.select().from(trainers).where(eq(trainers.username, username));
    return result[0];
  }

  async updateTrainer(id: string, updates: Partial<InsertTrainer>): Promise<Trainer | undefined> {
    const result = await db.update(trainers)
      .set(updates)
      .where(eq(trainers.id, id))
      .returning();
    return result[0];
  }

  async deleteTrainer(id: string): Promise<boolean> {
    const result = await db.delete(trainers).where(eq(trainers.id, id)).returning();
    return result.length > 0;
  }

  async createTimeSlot(insertSlot: InsertTimeSlot): Promise<TimeSlot> {
    const result = await db.insert(timeSlots).values(insertSlot).returning();
    return result[0];
  }

  async getTimeSlots(trainerId?: string): Promise<TimeSlot[]> {
    if (trainerId) {
      return await db.select().from(timeSlots).where(eq(timeSlots.trainerId, trainerId));
    }
    return await db.select().from(timeSlots);
  }

  async getTimeSlot(id: string): Promise<TimeSlot | undefined> {
    const result = await db.select().from(timeSlots).where(eq(timeSlots.id, id));
    return result[0];
  }

  async deleteTimeSlot(id: string): Promise<boolean> {
    const result = await db.delete(timeSlots).where(eq(timeSlots.id, id)).returning();
    return result.length > 0;
  }

  async createBooking(insertBooking: InsertBooking): Promise<Booking> {
    const result = await db.insert(bookings).values(insertBooking).returning();
    return result[0];
  }

  async getBookings(): Promise<Booking[]> {
    return await db.select().from(bookings).where(eq(bookings.status, "confirmed"));
  }

  async getBookingsBySlotId(slotId: string): Promise<Booking[]> {
    return await db.select().from(bookings).where(
      and(eq(bookings.slotId, slotId), eq(bookings.status, "confirmed"))
    );
  }

  async getBooking(id: string): Promise<Booking | undefined> {
    const result = await db.select().from(bookings).where(eq(bookings.id, id));
    return result[0];
  }

  async cancelBooking(id: string): Promise<boolean> {
    const result = await db.update(bookings)
      .set({ status: "cancelled" })
      .where(eq(bookings.id, id))
      .returning();
    return result.length > 0;
  }

  async getTrainerSettings(trainerId: string): Promise<TrainerSettings | undefined> {
    let result = await db.select().from(trainerSettings).where(eq(trainerSettings.trainerId, trainerId));
    if (result.length === 0) {
      // Create default settings
      const defaultSettings = {
        trainerId,
        welcomeMessage: null,
        timeZone: "America/New_York",
        language: "en",
        workingHoursStart: "09:00",
        workingHoursEnd: "17:00",
        workingDays: "1,2,3,4,5",
        bufferBefore: 0,
        bufferAfter: 0,
        slotIncrement: 30,
        minNoticeHours: 24,
        maxBookingDays: 60,
        maxDailyBookings: null,
        maxWeeklyBookings: null,
        defaultSessionDuration: 60,
        defaultGroupCapacity: 10,
        dateFormat: "MM/DD/YYYY",
        timeFormat: "12h",
        calendarProvider: null,
        calendarConnected: false,
        emailProvider: null,
        emailConnected: false,
        emailNotificationsEnabled: false,
      };
      result = await db.insert(trainerSettings).values(defaultSettings).returning();
    }
    return result[0];
  }

  async updateTrainerSettings(trainerId: string, updates: Partial<InsertTrainerSettings>): Promise<TrainerSettings> {
    await this.getTrainerSettings(trainerId); // Ensure settings exist
    const result = await db.update(trainerSettings)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(trainerSettings.trainerId, trainerId))
      .returning();
    return result[0];
  }
}

export const storage = new DbStorage();
