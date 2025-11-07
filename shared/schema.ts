import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const trainers = pgTable("trainers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  username: text("username").unique(),
  password: text("password"),
  bio: text("bio"),
  role: text("role").notNull().default("trainer"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const timeSlots = pgTable("time_slots", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  trainerId: varchar("trainer_id").references(() => trainers.id),
  date: text("date").notNull(),
  startTime: text("start_time").notNull(),
  endTime: text("end_time").notNull(),
  maxCapacity: integer("max_capacity").notNull().default(10), // Default to group capacity
  isRecurring: boolean("is_recurring").notNull().default(false),
  recurringPattern: text("recurring_pattern"), // e.g., "weekly", "biweekly"
  createdAt: timestamp("created_at").defaultNow(),
});

export const bookings = pgTable("bookings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  slotId: varchar("slot_id").notNull().references(() => timeSlots.id),
  customerName: text("customer_name").notNull(),
  customerEmail: text("customer_email").notNull(),
  customerPhone: text("customer_phone").notNull(),
  customerCompany: text("customer_company"),
  sessionType: text("session_type").notNull(), // "one-to-one" or "group"
  status: text("status").notNull().default("confirmed"), // "confirmed", "cancelled"
  createdAt: timestamp("created_at").defaultNow(),
});

export const trainerSettings = pgTable("trainer_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  trainerId: varchar("trainer_id").notNull().references(() => trainers.id),
  // Profile Settings
  welcomeMessage: text("welcome_message"),
  timeZone: text("time_zone").default("America/New_York"),
  language: text("language").default("en"),
  // Availability Settings
  workingHoursStart: text("working_hours_start").default("09:00"),
  workingHoursEnd: text("working_hours_end").default("17:00"),
  workingDays: text("working_days").default("1,2,3,4,5"), // comma-separated: 0=Sun, 6=Sat
  bufferBefore: integer("buffer_before").default(0), // minutes
  bufferAfter: integer("buffer_after").default(0), // minutes
  slotIncrement: integer("slot_increment").default(30), // minutes
  // Booking Rules
  minNoticeHours: integer("min_notice_hours").default(24),
  maxBookingDays: integer("max_booking_days").default(60),
  maxDailyBookings: integer("max_daily_bookings"),
  maxWeeklyBookings: integer("max_weekly_bookings"),
  // Event Defaults
  defaultSessionDuration: integer("default_session_duration").default(60), // minutes
  defaultGroupCapacity: integer("default_group_capacity").default(10),
  // Display Settings
  dateFormat: text("date_format").default("MM/DD/YYYY"),
  timeFormat: text("time_format").default("12h"), // "12h" or "24h"
  // Landing Page Customization
  brandName: text("brand_name").default("TrainBook"),
  brandDescription: text("brand_description"),
  logoUrl: text("logo_url"),
  heroImageUrl: text("hero_image_url"),
  // Integration Settings
  calendarProvider: text("calendar_provider"), // "google", "outlook", null
  calendarConnected: boolean("calendar_connected").default(false),
  calendarApiKey: text("calendar_api_key"), // API key for calendar integration
  calendarClientId: text("calendar_client_id"), // OAuth client ID
  calendarClientSecret: text("calendar_client_secret"), // OAuth client secret
  calendarRefreshToken: text("calendar_refresh_token"), // OAuth refresh token
  emailProvider: text("email_provider"), // "sendgrid", "resend", "gmail", "outlook", null
  emailConnected: boolean("email_connected").default(false),
  emailApiKey: text("email_api_key"), // API key for email service
  emailClientId: text("email_client_id"), // OAuth client ID (for Gmail/Outlook)
  emailClientSecret: text("email_client_secret"), // OAuth client secret
  emailRefreshToken: text("email_refresh_token"), // OAuth refresh token
  emailNotificationsEnabled: boolean("email_notifications_enabled").default(false),
  microsoftBookingsUrl: text("microsoft_bookings_url"), // Microsoft Bookings embed URL (deprecated - for iframe)
  microsoftBookingsEnabled: boolean("microsoft_bookings_enabled").default(false), // Deprecated - for iframe
  // Microsoft Graph API Integration (for fetching slots)
  microsoftTenantId: text("microsoft_tenant_id"), // Microsoft Entra (Azure AD) Tenant ID
  microsoftClientId: text("microsoft_client_id"), // App Registration Client ID
  microsoftClientSecret: text("microsoft_client_secret"), // App Registration Client Secret
  microsoftBookingsBusinessId: text("microsoft_bookings_business_id"), // Bookings Business ID
  microsoftBookingsServiceId: text("microsoft_bookings_service_id"), // Service ID for appointments
  microsoftBookingsIntegrationEnabled: boolean("microsoft_bookings_integration_enabled").default(false),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
});

export const insertTrainerSchema = createInsertSchema(trainers).omit({
  id: true,
  createdAt: true,
});

export const insertTimeSlotSchema = createInsertSchema(timeSlots).omit({
  id: true,
  createdAt: true,
});

export const insertBookingSchema = createInsertSchema(bookings).omit({
  id: true,
  createdAt: true,
  status: true,
}).extend({
  sessionType: z.enum(["one-to-one", "group"]),
});

export const insertTrainerSettingsSchema = createInsertSchema(trainerSettings).omit({
  id: true,
  updatedAt: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type Trainer = typeof trainers.$inferSelect;
export type InsertTrainer = z.infer<typeof insertTrainerSchema>;
export type TimeSlot = typeof timeSlots.$inferSelect;
export type InsertTimeSlot = z.infer<typeof insertTimeSlotSchema>;
export type Booking = typeof bookings.$inferSelect;
export type InsertBooking = z.infer<typeof insertBookingSchema>;
export type TrainerSettings = typeof trainerSettings.$inferSelect;
export type InsertTrainerSettings = z.infer<typeof insertTrainerSettingsSchema>;
