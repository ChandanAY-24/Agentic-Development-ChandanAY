# Visual Design & UI System Contract

> **Document class:** Living feature/specification  
> **Framework:** Agentic-Development  
> **Guideline baseline:** 2.0.0  
> **Status:** Template; project-specific instantiation requires review

<!-- SDD-VIBE-3D-DIAGRAM -->
![Staged Web App Development Pipeline](diagrams/workflow-staged-web-dev.svg)

## Purpose

Design system standards, design tokens, responsive layout rules, component state coverage, and visual accessibility contracts.

## Agent read trigger

**MUST** read or consult this file: Before designing or modifying UI components, pages, layout systems, styles, or accessibility features.

---

## 1. Design Tokens Specification

### 1.1 Color Roles & Semantic Palette
| Token Name | Dark Mode | Light Mode | Semantic Purpose |
|---|---|---|---|
| `--bg-canvas` | `#070a11` | `#f8fafc` | Deep background canvas |
| `--bg-surface` | `rgba(15, 23, 42, 0.65)` | `rgba(255, 255, 255, 0.90)` | Glassmorphism cards / panels |
| `--border-subtle` | `rgba(255, 255, 255, 0.08)` | `rgba(0, 0, 0, 0.08)` | Subtle container dividers |
| `--primary-accent` | `#06b6d4` (Cyan) | `#0284c7` (Sky Blue) | Interactive actions, active states |
| `--success-state` | `#10b981` (Emerald) | `#059669` (Emerald) | Passing tests, success alerts |
| `--warning-state` | `#f59e0b` (Amber) | `#d97706` (Amber) | Pending actions, warnings |
| `--error-state` | `#ef4444` (Crimson) | `#dc2626` (Crimson) | Failing tests, error boundaries |
| `--text-main` | `#f8fafc` | `#0f172a` | High-contrast body typography |
| `--text-muted` | `#94a3b8` | `#64748b` | Secondary descriptions, captions |

### 1.2 Typography Hierarchy
| Role | Size | Weight | Line Height | Letter Spacing |
|---|---|---|---|---|
| **Display / Hero** | `2.25rem` (36px) | `700` (Bold) | `1.2` | `-0.02em` |
| **H1 Headline** | `1.50rem` (24px) | `600` (SemiBold) | `1.3` | `-0.01em` |
| **H2 Section** | `1.125rem` (18px) | `600` (SemiBold) | `1.4` | `0` |
| **Body (Main)** | `0.875rem` (14px) | `400` (Regular) | `1.5` | `0` |
| **Caption / Badge** | `0.75rem` (12px) | `500` (Medium) | `1.4` | `+0.02em` |
| **Code / Mono** | `0.8125rem` (13px)| `400` (Regular) | `1.5` | `0` (JetBrains Mono) |

### 1.3 Standardized Sizing & Spacing Scale (4px/8px Grid)
All UI components, padding, margins, card dimensions, and iconography MUST strictly adhere to the standardized 4px/8px modular scale:

| Token | Dimension | Rem Equiv. | Standardized UI Application |
|---|---|---|---|
| `--size-1` | `4px` | `0.25rem` | Micro-spacing, inline badges, tight borders |
| `--size-2` | `8px` | `0.50rem` | Icon gaps, compact chip padding, form field vertical gutters |
| `--size-3` | `12px` | `0.75rem` | Mobile card gutters, button horizontal padding (compact) |
| `--size-4` | `16px` | `1.00rem` | Standard component padding, base input height offsets |
| `--size-5` | `20px` | `1.25rem` | Section gutters, standard icon bounding boxes |
| `--size-6` | `24px` | `1.50rem` | Card padding, header heights, desktop grid gutters |
| `--size-8` | `32px` | `2.00rem` | Modal dialog gutters, container padding |
| `--size-11` | `44px` | `2.75rem` | **Minimum Touch Target** (WCAG 2.1 AA accessibility requirement) |
| `--size-12` | `48px` | `3.00rem` | Standard button and input field height |
| `--size-16` | `64px` | `4.00rem` | Navigation bar heights, major milestone spacing |

### 1.4 Standardized Image & Media Sizing Matrix
All imagery, illustrations, raster thumbnails, video embeds, and diagram wrappers MUST adhere strictly to the standardized aspect ratios, dimensions, and Cumulative Layout Shift (CLS) prevention rules:

| Media Category | Standard Aspect Ratio | Standard Dimensions (Width × Height) | Object Fit | Bounding Container / Usage |
|---|---|---|---|---|
| **Avatar (Small)** | `1:1` (Square) | `32px × 32px` | `cover` | Table rows, compact author chips, comment lists |
| **Avatar (Medium)** | `1:1` (Square) | `40px × 40px` | `cover` | Standard navigation bar, user dropdown menu, roster cards |
| **Avatar (Large)** | `1:1` (Square) | `64px × 64px` (or `80px × 80px`) | `cover` | Profile edit pages, user header cards |
| **Thumbnail (Square)** | `1:1` (Square) | `80px × 80px` | `cover` | Attachment previews, small list item thumbnails |
| **Thumbnail (Standard)**| `4:3` (Standard) | `120px × 90px` | `cover` | Course catalog previews, blog list item thumbnails |
| **Card Media / Feature** | `16:9` (Widescreen) | `320px × 180px` (or `400px × 225px`)| `cover` | Bento grid dashboard cards, feature showcase cards |
| **Hero / Banner (Desktop)**| `16:9` (Widescreen) | `1200px × 675px` (or `1920px × 1080px`)| `cover` | Hero section backgrounds, marketing landing banners |
| **Panoramic / Analytics**| `21:9` (Ultrawide) | `1440px × 617px` | `cover` | Ultrawide header banners, financial chart wrappers |
| **Diagram SVG Viewport** | `16:9` or `2:1` | Max `960px` fluid width (`auto` height) | `contain` | Documentation architecture cards, workflow swimlanes |

#### Cumulative Layout Shift (CLS) & Layout Rules:
1. **Explicit Dimensions:** All `<img>` tags and Next.js `<Image />` components MUST specify explicit `width` and `height` attributes (or `fill` with an aspect-ratio container) to reserve layout space prior to asset load.
2. **Skeleton Shimmer Loading:** Every dynamic image MUST render a background skeleton placeholder matching the exact aspect ratio during loading state to prevent jarring content reflow.
3. **Corner Radii Tokens:** Imagery inherits consistent border radii: `--radius-sm` (`4px` for avatars), `--radius-md` (`8px` for thumbnails/cards), and `--radius-lg` (`12px` for dialogs/hero media).

---

## 2. Dynamic Responsive Breakpoints Matrix

Layouts must be 100% fluid and auto-responsive. Fixed widths (e.g. `1440px`) are strictly prohibited.

```mermaid
%%{init: {'flowchart': {'curve': 'basis', 'padding': 16, 'nodeSpacing': 28, 'rankSpacing': 40}}}%%
flowchart LR
    classDef bp fill:#0f172a,stroke:#38bdf8,stroke-width:1.5px,color:#f8fafc;

    Mobile["`**📱 Mobile (< 640px)**
1-Column Stack • 12px Gutters`"]:::bp
    Tablet["`**📟 Tablet (640px–1024px)**
2-Column Bento • 16px Gutters`"]:::bp
    Desktop["`**💻 Desktop (1024px–1440px)**
3–4 Columns • 20px Gutters`"]:::bp
    Ultrawide["`**🖥️ Ultra-Wide (> 1440px)**
Fluid Auto-Grid • 24px Gutters`"]:::bp

    Mobile -->|"Fluid Expand"| Tablet
    Tablet -->|"Fluid Expand"| Desktop
    Desktop -->|"Fluid Expand"| Ultrawide
```

| Breakpoint Name | Viewport Width | Grid Behavior | Padding / Gutters |
|---|---|---|---|
| **Mobile (`sm`)** | `< 640px` | Single column stack; full-width cards | `12px` gutters |
| **Tablet (`md`)** | `640px – 1024px` | 2-column bento grid; collapsible sidebars | `16px` gutters |
| **Desktop (`lg`)** | `1024px – 1440px`| 3 to 4 columns (`minmax(300px, 1fr)`) | `20px` gutters |
| **Ultra-Wide (`xl/2k/4k`)** | `> 1440px` | 100% fluid auto-fill grid; no max-width clamping | `24px` gutters |

---

## 3. Comprehensive Component State Matrix

Every interactive component MUST explicitly define and test the following 8 states:

| State | Visual Treatment | Accessibility (A11y) Requirement |
|---|---|---|
| **Default** | Standard background, clear readable contrast ratio (> 4.5:1). | Semantic role, aria-label if icon-only. |
| **Hover** | Subtle scale (`scale(1.02)`), elevated brightness or glow. | Never hover-dependent for mobile touch. |
| **Active / Pressed** | Slight indentation (`scale(0.98)`), accent ring. | Visual feedback within 50ms. |
| **Focus Visible** | 2px high-contrast outline (`outline-offset: 2px`). | Complete keyboard tab-order navigation. |
| **Disabled** | `opacity: 0.5`, `cursor: not-allowed`. | `aria-disabled="true"`, excluded from tab order. |
| **Loading** | Animated skeleton pulse or spinner with layout stability. | `aria-busy="true"`, screen reader announcement. |
| **Empty State** | Clean illustrative placeholder + action prompt. | Clear descriptive text of missing data. |
| **Error State** | Red border/glow (`--error-state`), descriptive inline message. | `aria-invalid="true"`, `aria-describedby` error text. |

---

## 4. Visual Verification & Quality Gates

- **MUST** achieve WCAG 2.1 AA compliance across all components.
- **MUST** support dynamic light/dark theme switching without layout flashes (FOUC).
- **MUST** verify responsive scaling using dynamic viewport testing across ultra-wide, desktop, and mobile form factors.

---

## 5. Staged Web Application Lifecycle (Frontend-First Verification)

For websites and web applications, development MUST follow strict staged sequencing:
1. **Stage A (Frontend First & Interactive Demo):** Build UI components, responsive layouts, mock data state, and interactive controls first. Run `/run-ca-agent` and verify design aesthetics, user flows, and features interactively in the browser during a live demo.
2. **Stage B (Backend Integration):** Only after frontend design, layout, and feature workflows are completely approved by the developer during the demo run, proceed to backend API implementation and database persistence.
3. **Stage C (Security & Hardening):** Implement authentication, permissions, and security controls.
4. **Stage D (Production Readiness):** Run automated test suites and finalize deployment checklists.

## Evidence and change control

- **MUST** record owner, revision/date, relevant approval reference, and traceable evidence in the applicable project instantiation.
- **MUST** route changes to process rules through `docs/guideline-CHANGELOG.md` and formal baseline revision; route feature behavior through approved versioned specs and `docs/CHANGELOG.md`.
- **SHOULD** keep links to canonical artifacts instead of duplicating definitions.

## Agentic-Development enforcement

- **MUST** verify the latest approved feature spec version before changing implementation.
- **MUST** stop if this document conflicts with approved guidelines; pursue a guideline revision rather than an implicit exception.