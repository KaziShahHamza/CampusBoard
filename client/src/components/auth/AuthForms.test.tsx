/**
 * Component Tests for LoginForm, RegisterForm, and OnboardingForm.
 *
 * Verifies form rendering, inline Zod error messages, password visibility
 * toggle, Supabase Auth calls, and profile onboarding submission.
 */

import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LoginForm } from "@/components/auth/LoginForm";
import { OnboardingForm } from "@/components/auth/OnboardingForm";
import { RegisterForm } from "@/components/auth/RegisterForm";

// Shared mock functions for navigation, Supabase Auth, and profile API calls
const mockPush = vi.fn();
const mockReplace = vi.fn();
const mockRefresh = vi.fn();
const mockSignInWithPassword = vi.fn();
const mockSignUp = vi.fn();
const mockGetUser = vi.fn();
const mockGetMyProfile = vi.fn();
const mockUpdateMyProfile = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
    refresh: mockRefresh,
  }),
}));

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    auth: {
      signInWithPassword: mockSignInWithPassword,
      signUp: mockSignUp,
      signInWithOAuth: vi.fn().mockResolvedValue({ error: null }),
      getUser: mockGetUser,
    },
  }),
}));

vi.mock("@/lib/api-client", () => ({
  getMyProfile: (...args: unknown[]) => mockGetMyProfile(...args),
  updateMyProfile: (...args: unknown[]) => mockUpdateMyProfile(...args),
  uploadAvatarFile: vi.fn(),
  validateAvatarFile: vi.fn().mockReturnValue(null),
}));

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe("CampusBoard Auth Forms", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // Verify LoginForm displays Zod errors and redirects incomplete profiles to /onboarding
  it("validates and submits LoginForm with onboarding redirect", async () => {
    const user = userEvent.setup();
    mockSignInWithPassword.mockResolvedValue({ error: null });
    mockGetMyProfile.mockResolvedValue({ id: "u1", onboarding_completed: false });

    render(<LoginForm />);

    // Submitting empty form surfaces inline Zod errors
    await user.click(screen.getByRole("button", { name: /sign in/i }));
    expect(await screen.findByText(/valid university email/i)).toBeInTheDocument();

    // Toggle password visibility button works
    const passwordInput = screen.getByLabelText("Password");
    expect(passwordInput).toHaveAttribute("type", "password");
    await user.click(screen.getByRole("button", { name: /show password/i }));
    expect(passwordInput).toHaveAttribute("type", "text");

    // Valid submit authenticates and routes to /onboarding
    await user.type(screen.getByLabelText("Email"), "student.cse@university.edu");
    await user.type(passwordInput, "password123");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => {
      expect(mockSignInWithPassword).toHaveBeenCalledWith({
        email: "student.cse@university.edu",
        password: "password123",
      });
      expect(mockPush).toHaveBeenCalledWith("/onboarding");
    });
  });

  // Verify 1-click Demo Login buttons render all 4 demo accounts and sign in directly
  it("signs in via 1-click Demo Login button and routes to feed", async () => {
    const user = userEvent.setup();
    mockSignInWithPassword.mockResolvedValue({ error: null });
    mockGetMyProfile.mockResolvedValue({ id: "demo-cse", onboarding_completed: true });

    render(<LoginForm />);

    expect(screen.getByText("Quick Demo Login")).toBeInTheDocument();
    const cseBtn = screen.getByRole("button", { name: /demo login as cse student/i });
    await user.click(cseBtn);

    await waitFor(() => {
      expect(mockSignInWithPassword).toHaveBeenCalledWith({
        email: "rafi.cse@campusboard.edu",
        password: "CampusBoard@2026",
      });
      expect(mockPush).toHaveBeenCalledWith("/");
    });
  });

  // Verify RegisterForm maps Department + Batch and rejects mismatched passwords
  it("validates password confirmation and submits RegisterForm with batch metadata", async () => {
    const user = userEvent.setup();
    mockSignUp.mockResolvedValue({ data: { session: { access_token: "tok" } }, error: null });

    render(<RegisterForm />);

    await user.type(screen.getByLabelText("Full Name"), "Tanvir Ahmed");
    await user.type(screen.getByLabelText("University Email"), "tanvir.cse@university.edu");
    await user.selectOptions(screen.getByLabelText("Department"), "EEE");
    await user.type(screen.getByLabelText("Batch / Year"), "Batch 2024");
    await user.type(screen.getByLabelText("Password"), "secretPass1");
    await user.type(screen.getByLabelText("Confirm Password"), "wrongPass1");

    await user.click(screen.getByRole("button", { name: /create account/i }));
    expect(await screen.findByText(/passwords do not match/i)).toBeInTheDocument();

    // Fix confirm password and resubmit
    const confirmInput = screen.getByLabelText("Confirm Password");
    await user.clear(confirmInput);
    await user.type(confirmInput, "secretPass1");
    await user.click(screen.getByRole("button", { name: /create account/i }));

    await waitFor(() => {
      expect(mockSignUp).toHaveBeenCalledWith(
        expect.objectContaining({
          email: "tanvir.cse@university.edu",
          password: "secretPass1",
          options: expect.objectContaining({
            data: {
              full_name: "Tanvir Ahmed",
              department: "EEE",
              batch: "Batch 2024",
            },
          }),
        })
      );
      expect(mockPush).toHaveBeenCalledWith("/onboarding");
    });
  });

  // Verify OnboardingForm prefills user metadata and saves completed profile
  it("prefills and submits OnboardingForm via updateMyProfile", async () => {
    const user = userEvent.setup();
    mockGetUser.mockResolvedValue({
      data: {
        user: {
          id: "user-123",
          user_metadata: { full_name: "Nafisa Rahman", department: "CSE", batch: "Batch 2024" },
        },
      },
    });
    mockGetMyProfile.mockResolvedValue({
      id: "user-123",
      full_name: "Nafisa Rahman",
      department: null,
      batch: null,
      bio: null,
      avatar_url: null,
      onboarding_completed: false,
    });
    mockUpdateMyProfile.mockResolvedValue({ id: "user-123", onboarding_completed: true });

    render(<OnboardingForm />);

    // Wait for prefill effect to finish and unlock form fields
    const nameInput = await screen.findByDisplayValue("Nafisa Rahman");
    expect(nameInput).toBeInTheDocument();
    const bioInput = screen.getByLabelText(/short bio/i);
    await waitFor(() => expect(bioInput).toBeEnabled());

    await user.type(bioInput, "CSE 3rd year student");
    expect(screen.getByText("20 / 160")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /enter campusboard/i }));

    await waitFor(() => {
      expect(mockUpdateMyProfile).toHaveBeenCalledWith({
        full_name: "Nafisa Rahman",
        department: "CSE",
        batch: "Batch 2024",
        bio: "CSE 3rd year student",
        onboarding_completed: true,
      });
      expect(mockPush).toHaveBeenCalledWith("/");
    });
  });
});
