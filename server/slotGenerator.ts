import { type TrainerSettings, type InsertTimeSlot } from "@shared/schema";
import { format, addDays, parse, addMinutes, isBefore, isAfter, setHours, setMinutes } from "date-fns";

export interface SlotGenerationOptions {
  trainerId: string;
  settings: TrainerSettings;
  daysAhead?: number; // Number of days to generate slots for (default: 30)
}

/**
 * Generates unified time slots for a trainer based on their settings.
 * These slots can be booked as either 1-to-1 or group sessions.
 */
export function generateSlotsForTrainer(options: SlotGenerationOptions): InsertTimeSlot[] {
  const { trainerId, settings, daysAhead = 30 } = options;
  const slots: InsertTimeSlot[] = [];

  // Parse working days (e.g., "1,2,3,4,5" = Mon-Fri), default to Mon-Fri
  const workingDaysStr = settings.workingDays || "1,2,3,4,5";
  const workingDays = workingDaysStr.split(',').map(d => parseInt(d.trim()));
  
  // Parse working hours with defaults
  const workStartStr = settings.workingHoursStart || "09:00";
  const workEndStr = settings.workingHoursEnd || "17:00";
  const workStart = parse(workStartStr, "HH:mm", new Date());
  const workEnd = parse(workEndStr, "HH:mm", new Date());

  // Get slot duration from default session duration (default: 60 minutes)
  const slotDuration = settings.defaultSessionDuration || 60;
  
  // Get buffer times
  const bufferBefore = settings.bufferBefore ?? 0;
  const bufferAfter = settings.bufferAfter ?? 0;

  // Get max capacity (default to group capacity since slots can be booked as either type)
  const maxCapacity = settings.defaultGroupCapacity || 10;

  // Generate slots for the next X days
  const today = new Date();
  today.setHours(0, 0, 0, 0); // Reset to start of day

  for (let dayOffset = 0; dayOffset < daysAhead; dayOffset++) {
    const currentDate = addDays(today, dayOffset);
    const dayOfWeek = currentDate.getDay(); // 0 = Sunday, 6 = Saturday

    // Skip if not a working day
    if (!workingDays.includes(dayOfWeek)) {
      continue;
    }

    // Set the start and end times for this day
    let slotStart = setHours(setMinutes(currentDate, workStart.getMinutes()), workStart.getHours());
    const dayEnd = setHours(setMinutes(currentDate, workEnd.getMinutes()), workEnd.getHours());

    // Generate slots for this day
    while (isBefore(slotStart, dayEnd)) {
      const slotEnd = addMinutes(slotStart, slotDuration);

      // Check if slot end time doesn't exceed working hours
      if (isAfter(slotEnd, dayEnd)) {
        break;
      }

      // Create unified slot (can be booked as 1-to-1 or group)
      slots.push({
        trainerId,
        date: format(currentDate, "yyyy-MM-dd"),
        startTime: format(slotStart, "HH:mm"),
        endTime: format(slotEnd, "HH:mm"),
        maxCapacity,
        isRecurring: false,
        recurringPattern: null,
      });

      // Move to next slot (duration + buffer)
      slotStart = addMinutes(slotEnd, bufferBefore + bufferAfter);
    }
  }

  return slots;
}

/**
 * Check if slots exist for a trainer and date range
 */
export function needsSlotGeneration(existingSlots: any[], minSlotsNeeded: number = 5): boolean {
  return existingSlots.length < minSlotsNeeded;
}
