/**
 * Client-Side Application Providers for CampusBoard.
 *
 * Wraps the Next.js App Router tree with a memoized TanStack QueryClientProvider
 * and Sonner toast notifications for form, auth, and moderation feedback.
 */

"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { Toaster } from "sonner";
import { ThemeProvider, useTheme } from "@/components/providers/ThemeProvider";

// Props accepted by the root client provider wrapper
interface AppProvidersProps {
  children: ReactNode;
}

// Theme-aware Sonner Toaster synced with the active Light/Dark scheme
function ThemedToaster() {
  const { resolvedTheme } = useTheme();
  return <Toaster position="top-right" theme={resolvedTheme} richColors closeButton />;
}

// Root client provider initializing ThemeProvider, TanStack Query, and Sonner Toaster
export function AppProviders({ children }: AppProvidersProps) {
  // Lazily instantiate one QueryClient per browser session
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        {children}
        <ThemedToaster />
      </QueryClientProvider>
    </ThemeProvider>
  );
}
