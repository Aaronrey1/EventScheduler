import { type User, type InsertUser, type Trainer, type InsertTrainer, type TimeSlot, type InsertTimeSlot, type Booking, type InsertBooking, type TrainerSettings, type InsertTrainerSettings } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  createTrainer(trainer: InsertTrainer): Promise<Trainer>;
  getTrainers(): Promise<Trainer[]>;
  getTrainer(id: string): Promise<Trainer | undefined>;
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
      sessionType: insertSlot.sessionType,
      maxCapacity: insertSlot.maxCapacity ?? 1,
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

export const storage = new MemStorage();
