/**
 * Zod Validation Schemas for Post Creation and Comment Forms.
 *
 * Enforces text-only title/body bounds, valid board types and categories,
 * complaint-only anonymity, and comment length limits before API submission.
 */

import { z } from "zod";

// Validation schema for CreatePostModal
export const createPostSchema = z
  .object({
    boardType: z.enum(["discussion", "complaint"]),
    title: z
      .string()
      .trim()
      .min(3, "Title must be at least 3 characters.")
      .max(200, "Title must be 200 characters or fewer."),
    body: z
      .string()
      .trim()
      .min(5, "Post body must be at least 5 characters.")
      .max(5000, "Post body must be 5000 characters or fewer."),
    department: z.string().trim().min(2, "Please select a department.").max(80),
    category: z.enum(["academic", "hostel", "transport", "it", "campus_life", "general"]),
    isAnonymous: z.boolean(),
  })
  .refine((data) => !(data.isAnonymous && data.boardType !== "complaint"), {
    message: "Anonymous posting is only allowed on the Complain Board.",
    path: ["isAnonymous"],
  });

// Inferred TypeScript type for CreatePostModal form values
export type CreatePostFormValues = z.infer<typeof createPostSchema>;

// Validation schema for top-level comments and 1-level replies
export const createCommentSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, "Please write a comment before posting.")
    .max(2000, "Comment must be 2000 characters or fewer."),
});

// Inferred TypeScript type for comment composer values
export type CreateCommentFormValues = z.infer<typeof createCommentSchema>;
