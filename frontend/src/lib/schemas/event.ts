/**
 * Zod Validation Schema for Admin Create / Edit Event Modal.
 *
 * Validates event title, date, start/end time ordering, location, organizer,
 * and description before sending ISO-8601 UTC payloads to /api/v1/events.
 */

import { z } from "zod";

// Validation schema for Admin event creation and editing
export const eventFormSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, "Event title must be at least 3 characters.")
      .max(200, "Event title must be 200 characters or fewer."),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Please choose a valid event date."),
    startTime: z.string().regex(/^\d{2}:\d{2}$/, "Please choose a valid start time."),
    endTime: z
      .string()
      .regex(/^\d{2}:\d{2}$/, "Please choose a valid end time.")
      .optional()
      .or(z.literal("")),
    location: z
      .string()
      .trim()
      .min(2, "Campus location is required.")
      .max(200, "Location must be 200 characters or fewer."),
    organizer: z
      .string()
      .trim()
      .min(2, "Organizer / host club is required.")
      .max(120, "Organizer must be 120 characters or fewer."),
    description: z
      .string()
      .trim()
      .min(5, "Please provide a short event description.")
      .max(4000, "Description must be 4000 characters or fewer."),
  })
  .refine((data) => !data.endTime || data.endTime > data.startTime, {
    message: "End time must be after start time.",
    path: ["endTime"],
  });

// Inferred TypeScript type for event modal form values
export type EventFormValues = z.infer<typeof eventFormSchema>;
