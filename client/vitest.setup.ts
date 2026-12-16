/**
 * Vitest Global Test Setup for CampusBoard Frontend.
 *
 * Extends Vitest's expect with @testing-library/jest-dom DOM assertions and
 * cleans up rendered components automatically after each test case.
 */

import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Unmount rendered React trees after each test for deterministic isolation
afterEach(() => {
  cleanup();
});
