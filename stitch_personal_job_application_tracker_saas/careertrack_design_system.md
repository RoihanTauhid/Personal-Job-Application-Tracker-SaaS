---
name: "CareerTrack — Personal Job Application Tracker"
description: "Clean, structured, productivity-focused SaaS design system for managing personal job applications, CVs, and interview pipelines."
---

## Overview

CareerTrack is a personal B2C SaaS workspace designed for fresh graduates, active job seekers, final-year students, and career switchers to organize their job search from first bookmark to final offer. The interface balances **Linear-inspired operational speed** with **Stripe-level typographic clarity** and a structured **white-card-on-soft-blue** dashboard architecture.

The visual personality is calm, reliable, and productivity-first: crisp white surfaces (`#FFFFFF`) sit atop a soft cool-blue canvas (`#EFF3FB`), anchored by a decisive Indigo primary (`#3232C1`) for active navigation, primary actions, and key focal points, while Soft Blue (`#719FDB`) supports secondary accents and informational states.

## Colors

The color system preserves the exact product palette—Primary Indigo (`#3232C1`), Soft Blue Background (`#EFF3FB`), and Secondary Soft Blue (`#719FDB`)—paired with high-legibility slate neutrals and soft-tinted semantic status badges. Every foreground/background pair meets WCAG AA contrast.

- **Primary (`#3232C1`):** Used for primary CTAs, active sidebar navigation indicators, focus rings, and links.
- **Background (`#EFF3FB`):** Main application canvas behind white surface cards and tables.
- **Secondary (`#719FDB`):** Supporting accents, secondary indicators, and subtle informational highlights.
- **Neutrals & Borders:** `#FFFFFF` for elevated cards/sidebars, `#172033` for primary text, `#64748B` for secondary metadata, and `#E2E8F0` for 1px structural borders.
- **Semantic & 9-Status System:** Soft-tinted backgrounds with dark high-contrast text so status badges are scannable at a glance without visual noise.

```yaml
colors:
  primary: "#3232C1"
  on-primary: "#FFFFFF"
  primary-soft: "#E8E8FF"
  on-primary-soft: "#222296"
  primary-hover: "#26269E"
  secondary: "#719FDB"
  on-secondary: "#0F172A"
  secondary-soft: "#EAF1FF"
  on-secondary-soft: "#1E40AF"
  background: "#EFF3FB"
  on-background: "#172033"
  surface: "#FFFFFF"
  on-surface: "#172033"
  surface-subtle: "#F8FAFC"
  on-surface-subtle: "#475569"
  text-secondary: "#64748B"
  text-muted: "#94A3B8"
  border: "#E2E8F0"
  border-strong: "#CBD5E1"
  success: "#16A34A"
  on-success: "#272727"
  success-soft: "#DCFCE7"
  on-success-soft: "#15803D"
  warning: "#D97706"
  on-warning: "#2A2A2A"
  warning-soft: "#FEF3C7"
  on-warning-soft: "#B45309"
  danger: "#DC2626"
  on-danger: "#FFFFFF"
  danger-soft: "#FEE2E2"
  on-danger-soft: "#B91C1C"
  info-soft: "#E0F2FE"
  on-info-soft: "#0369A1"
  offering-soft: "#CCFBF1"
  on-offering-soft: "#0F766E"
  neutral-soft: "#F1F5F9"
  on-neutral-soft: "#475569"
```

## Typography

**Inter** is used across all headings, UI controls, tables, and body text for maximum legibility at dense SaaS information scales, paired with **JetBrains Mono** for file sizes, dates/timestamps, and tabular figures (`tabular-nums`).

Icons: Lucide

```yaml
typography:
  display-lg:
    fontFamily: "Inter"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.75px
  display-lg-mobile:
    fontFamily: "Inter"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Inter"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: -0.4px
  headline-md:
    fontFamily: "Inter"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.25px
  title-lg:
    fontFamily: "Inter"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: -0.2px
  title-md:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.1px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 19px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Inter"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.4px
  mono-sm:
    fontFamily: "JetBrains Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

The application uses a **Fluid Workspace Grid** built on an **8px base scale** with a **4px half-step** for compact table cells, badge padding, and icon gaps.

- **Desktop (>= 1024px):** Fixed-width left icon rail (`64px`) + white main sidebar (`220px`) + fluid main column with a `64px` top horizontal bar and `24px` content padding. Summary metric cards use a responsive multi-column grid (3x2 or 6-column proportional layout), and tables occupy full panel width.
- **Tablet (768px – 1023px):** Icon rail collapses into a compact `200px` sidebar or toggleable drawer; summary cards reflow to 2 or 3 columns; tables use controlled horizontal scroll inside their white card container.
- **Mobile (< 768px, 390px target):** Desktop sidebar is replaced by a compact top header bar (`56px`) and a fixed bottom navigation bar (`64px`, 4–5 primary destinations) with safe-area padding. Data tables transform into scannable stacked application cards with no horizontal overflow.

```yaml
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  2xl: 32px
  3xl: 48px
```

## Elevation & Depth

Hierarchy is established primarily through **surface contrast** (`#FFFFFF` cards on `#EFF3FB` canvas) and **crisp 1px `#E2E8F0` borders**, keeping shadows ultra-subtle and restrained.

- **Cards & Panels:** White `#FFFFFF` fill, `1px solid #E2E8F0` border, subtle shadow (`0 1px 2px rgba(23, 32, 51, 0.04)`).
- **Modals & Dropdowns:** White `#FFFFFF` fill, `1px solid #E2E8F0` border, medium elevation shadow (`0 10px 25px -5px rgba(23, 32, 51, 0.08)`). No glassmorphism or heavy drop shadows.

## Shapes

Moderate, business-grade corner radii keep the interface structured and approachable without looking overly rounded or playful.

```yaml
rounded:
  sm: 6px
  DEFAULT: 8px
  md: 10px
  lg: 12px
  xl: 16px
  full: 9999px
```

## Motion & Micro-interaction

Transitions are crisp and immediate, reinforcing productivity without decorative animation. Interactive states (button hover, nav item selection, row hover) transition color/background within `120ms`. Modals and confirmation dialogs enter over `200ms` with a gentle deceleration curve. Respect `prefers-reduced-motion`.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Clear, encouraging, practical, and concise. Speaks directly to the job seeker without corporate jargon or marketing fluff.
- **Capitalisation:** Sentence case for descriptions, empty state messages, and form labels; concise Title Case for navigation items, page titles, and button labels (`Add Application`, `Upload CV`, `Restore`, `Delete Permanently`).
- **Terminology:** Always use consistent MVP terms: *Applications* (not "Jobs" or "Deals"), *My CVs* (not "Resumes"), *Trash* (not "Archive"), *Status Timeline*, *Work Location* (On-site, Hybrid, Remote), *Employment Type* (Full-time, Part-time, Internship, Contract, Freelance).
- **Dates & Numbers:** Use clean, consistent formats (`12 Mar 2026`, `Rp 12.000.000` or `$85,000` as applicable) with `tabular-nums`.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
