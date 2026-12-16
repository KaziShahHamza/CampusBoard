/**
 * Unit Tests for Auth Zod Schemas, Avatar Validation, and Route Guards.
 *
 * Verifies login, registration (with batch mapping), onboarding validation
 * rules, avatar MIME/size checks, and public/protected route classification.
 */

import { describe, expect, it } from "vitest";
import { validateAvatarFile } from "@/lib/api-client";
import { loginSchema, onboardingSchema, registerSchema } from "@/lib/schemas/auth";
import { isPublicAuthRoute } from "@/lib/supabase/middleware";

describe("Auth Zod Schemas", () => {
  // Verify loginSchema accepts valid credentials and rejects malformed inputs
  it("validates login credentials properly", () => {
    const valid = loginSchema.safeParse({
      email: "student.cse@university.edu",
      password: "password123",
    });
    expect(valid.success).toBe(true);

    const badEmail = loginSchema.safeParse({ email: "not-an-email", password: "password123" });
    expect(badEmail.success).toBe(false);

    const shortPass = loginSchema.safeParse({ email: "a@campus.edu", password: "short" });
    expect(shortPass.success).toBe(false);
  });

  // Verify registerSchema maps department + batch and enforces password matching
  it("validates register payload and password confirmation", () => {
    const valid = registerSchema.safeParse({
      fullName: "Tanvir Ahmed",
      email: "tanvir.cse@university.edu",
      department: "CSE",
      batch: "Batch 2024",
      password: "securePassword1",
      confirmPassword: "securePassword1",
    });
    expect(valid.success).toBe(true);

    const mismatch = registerSchema.safeParse({
      fullName: "Tanvir Ahmed",
      email: "tanvir.cse@university.edu",
      department: "CSE",
      batch: "Batch 2024",
      password: "securePassword1",
      confirmPassword: "differentPassword",
    });
    expect(mismatch.success).toBe(false);
    if (!mismatch.success) {
      expect(mismatch.error.issues[0].path).toContain("confirmPassword");
    }
  });

  // Verify onboardingSchema enforces required name/department and 160-char bio cap
  it("validates onboarding profile fields and bio length", () => {
    const valid = onboardingSchema.safeParse({
      fullName: "Nafisa Rahman",
      department: "EEE",
      batch: "Batch 2023",
      bio: "EEE 3rd year · Robotics Club member",
    });
    expect(valid.success).toBe(true);

    const tooLongBio = onboardingSchema.safeParse({
      fullName: "Nafisa Rahman",
      department: "EEE",
      bio: "x".repeat(161),
    });
    expect(tooLongBio.success).toBe(false);
  });
});

describe("Avatar Validation & Route Guards", () => {
  // Verify validateAvatarFile enforces MIME type and 2 MB limit
  it("enforces allowed avatar MIME types and 2 MB max size", () => {
    const validPng = new File(["avatar"], "me.png", { type: "image/png" });
    expect(validateAvatarFile(validPng)).toBeNull();

    const badMime = new File(["doc"], "resume.pdf", { type: "application/pdf" });
    expect(validateAvatarFile(badMime)).toMatch(/JPG, PNG, or WEBP/i);

    const oversized = new File([new Uint8Array(2 * 1024 * 1024 + 1)], "huge.jpg", {
      type: "image/jpeg",
    });
    expect(validateAvatarFile(oversized)).toMatch(/2 MB/i);
  });

  // Verify public auth routes vs protected campus routes
  it("classifies public auth routes accurately", () => {
    expect(isPublicAuthRoute("/login")).toBe(true);
    expect(isPublicAuthRoute("/register")).toBe(true);
    expect(isPublicAuthRoute("/auth/callback")).toBe(true);
    expect(isPublicAuthRoute("/")).toBe(false);
    expect(isPublicAuthRoute("/onboarding")).toBe(false);
    expect(isPublicAuthRoute("/complaints")).toBe(false);
  });
});
