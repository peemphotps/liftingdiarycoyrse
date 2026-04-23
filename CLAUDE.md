# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## IMPORTANT: Documentation First

**Before writing any code, always check the `/docs` directory for relevant documentation.** The `/docs` directory contains project-specific guides, API references, and conventions that take precedence over general knowledge. Read the applicable doc(s) before generating any code.

## Commands

```bash
npm run dev      # Start development server at http://localhost:3000
npm run build    # Production build
npm run start    # Start production server
npm run lint     # Run ESLint
```

No test suite is configured yet.

## Stack

- **Next.js 16.2.4** (App Router) with **React 19** and **TypeScript**
- **Tailwind CSS v4** — imported via `@import "tailwindcss"` in `globals.css`, configured through `postcss.config.mjs`. No `tailwind.config.*` file; v4 uses CSS-first configuration with `@theme` blocks.
- **Geist** font family loaded via `next/font/google` and exposed as CSS variables (`--font-geist-sans`, `--font-geist-mono`).

## Architecture

This is a fresh Next.js App Router project. All routes live under `app/`. The root layout (`app/layout.tsx`) wraps every page with font variables and a full-height flex column body. `app/globals.css` defines CSS custom properties for background/foreground colors with a dark-mode media query.

ESLint uses the flat config format (`eslint.config.mjs`) with `eslint-config-next` core-web-vitals and TypeScript presets.
