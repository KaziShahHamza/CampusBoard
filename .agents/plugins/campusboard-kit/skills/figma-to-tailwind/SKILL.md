---
name: figma-to-tailwind
description: >-
  Workflow for translating pasted Figma PNG designs into pixel-faithful Next.js
  (App Router) + Tailwind CSS + Lucide React components for CampusBoard while
  respecting the 350-line file limit and commenting standards.
---

# Figma PNG to Tailwind CSS Workflow

Use this skill whenever the user pastes a Figma PNG export for a CampusBoard page or modal.

## Steps
1. **Analyze Visual Spec from the PNG:**
   - Extract color palette (background, surface cards, primary accent, borders, badges, text hierarchy).
   - Map typography scale (headings, titles, body, meta timestamps) and spacing rhythm.
   - Identify recurring primitives (PostCard, FilterBar, GroupTabs, AvatarBadge, ModalShell).
2. **Enforce Stack Constraints:**
   - Use **pure Tailwind CSS** + **Lucide React** icons only. Do **not** install or use `shadcn/ui`.
   - Use **React Hook Form + Zod** for every form and modal input.
   - Use **TanStack Query** for all data fetching, pagination, and mutations.
3. **Respect the 350-Line Limit:**
   - Split complex pages into focused subcomponents (`PageHeader`, `FilterBar`, `CardItem`, `ModalForm`) before any file reaches 300 lines.
4. **Comment Standards:**
   - Add a multiline `/** ... */` header comment at the top of every `.ts`/`.tsx` file.
   - Add a single-line `// ...` comment before every exported component, hook, helper function, and key state variable.
5. **Accessibility & Responsiveness:**
   - Ensure semantic HTML (`<main>`, `<nav>`, `<article>`, `<button>`), ARIA labels on icon-only buttons, keyboard focus rings, and clean tablet/mobile collapse.
