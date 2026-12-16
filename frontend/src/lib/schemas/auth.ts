/**
 * Zod Validation Schemas and Department Constants for Authentication & Onboarding.
 *
 * Shared by React Hook Form forms on /login, /register, and /onboarding as well
 * as Vitest unit tests to guarantee consistent client-side input validation.
 */

import { z } from "zod";

// Canonical list of supported university departments
export const CAMPUS_DEPARTMENTS = [
  "CSE",
  "EEE",
  "BBA",
  "Civil",
  "Architecture",
  "English",
  "Law",
  "Pharmacy",
] as const;

// Validation schema for the /login email + password form
export const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid university email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
});

// Inferred TypeScript type for login form values
export type LoginFormValues = z.infer<typeof loginSchema>;

// Validation schema for the /register form (maps Department + Batch directly)
export const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, "Full name must be at least 2 characters.")
      .max(120, "Full name must be 120 characters or fewer."),
    email: z.string().trim().email("Please enter a valid university email address."),
    department: z.string().trim().min(2, "Please select your department.").max(80),
    batch: z
      .string()
      .trim()
      .max(30, "Batch must be 30 characters or fewer.")
      .optional()
      .or(z.literal("")),
    password: z.string().min(8, "Password must be at least 8 characters."),
    confirmPassword: z.string().min(1, "Please confirm your password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

// Inferred TypeScript type for register form values
export type RegisterFormValues = z.infer<typeof registerSchema>;

// Validation schema for the /onboarding student profile completion form
export const onboardingSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(120, "Full name must be 120 characters or fewer."),
  department: z.string().trim().min(2, "Department is required to continue.").max(80),
  batch: z
    .string()
    .trim()
    .max(30, "Batch must be 30 characters or fewer.")
    .optional()
    .or(z.literal("")),
  bio: z
    .string()
    .trim()
    .max(160, "Short bio must be 160 characters or fewer.")
    .optional()
    .or(z.literal("")),
});

// Inferred TypeScript type for onboarding form values
export type OnboardingFormValues = z.infer<typeof onboardingSchema>;
