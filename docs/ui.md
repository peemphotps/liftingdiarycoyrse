# UI Coding Standards

## Component Library

**Use shadcn/ui exclusively.** Do not create custom UI components. Every interactive element, layout primitive, and display component must come from the shadcn/ui registry.

- Install components via `npx shadcn@latest add <component>`
- Components live in `src/components/ui/`
- Do not modify generated shadcn components — compose them instead

If a UI need cannot be met by an existing shadcn component, check the full component list at https://ui.shadcn.com/docs/components before concluding one is missing.

## Date Formatting

Use `date-fns` for all date formatting. Do not use `Date.toLocaleDateString`, `Intl.DateTimeFormat`, or any other date library.

### Required Format

Dates must display with an ordinal day, abbreviated month, and full year:

```
1st Sep 2025
2nd Aug 2025
3rd Jan 2026
4th Jun 2024
```

### Implementation

```ts
import { format } from "date-fns";

function formatDate(date: Date): string {
  const day = date.getDate();
  const suffix =
    day % 10 === 1 && day !== 11 ? "st"
    : day % 10 === 2 && day !== 12 ? "nd"
    : day % 10 === 3 && day !== 13 ? "rd"
    : "th";
  return `${day}${suffix} ${format(date, "MMM yyyy")}`;
}
```

Use this helper (or import it from a shared util) wherever a date is rendered in the UI.
