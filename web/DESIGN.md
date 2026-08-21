---
name: Kinetic Ledger
colors:
  surface: '#fdf8f8'
  surface-dim: '#ddd9d8'
  surface-bright: '#fdf8f8'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f7f3f2'
  surface-container: '#f1edec'
  surface-container-high: '#ebe7e6'
  surface-container-highest: '#e5e2e1'
  on-surface: '#1c1b1b'
  on-surface-variant: '#444748'
  inverse-surface: '#313030'
  inverse-on-surface: '#f4f0ef'
  outline: '#747878'
  outline-variant: '#c4c7c7'
  surface-tint: '#5f5e5e'
  primary: '#000000'
  on-primary: '#ffffff'
  primary-container: '#1c1b1b'
  on-primary-container: '#858383'
  inverse-primary: '#c9c6c5'
  secondary: '#466800'
  on-secondary: '#ffffff'
  secondary-container: '#b7f64f'
  on-secondary-container: '#4b6f00'
  tertiary: '#000000'
  on-tertiary: '#ffffff'
  tertiary-container: '#1d1b1a'
  on-tertiary-container: '#868381'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#e5e2e1'
  primary-fixed-dim: '#c9c6c5'
  on-primary-fixed: '#1c1b1b'
  on-primary-fixed-variant: '#474646'
  secondary-fixed: '#b7f64f'
  secondary-fixed-dim: '#9cd834'
  on-secondary-fixed: '#121f00'
  on-secondary-fixed-variant: '#344e00'
  tertiary-fixed: '#e6e1df'
  tertiary-fixed-dim: '#cac6c3'
  on-tertiary-fixed: '#1d1b1a'
  on-tertiary-fixed-variant: '#484645'
  background: '#fdf8f8'
  on-background: '#1c1b1b'
  surface-variant: '#e5e2e1'
typography:
  display-kpi:
    fontFamily: Hanken Grotesk
    fontSize: 48px
    fontWeight: '300'
    lineHeight: 56px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Hanken Grotesk
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 40px
    letterSpacing: -0.01em
  headline-lg-mobile:
    fontFamily: Hanken Grotesk
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  label-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
    letterSpacing: 0.01em
  label-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  container-padding: 2rem
  card-gap: 1.5rem
  section-margin: 3rem
  gutter-base: 1rem
---

## Brand & Style

The design system is engineered for a high-performance SaaS environment, blending **Corporate Modern** reliability with a **High-Contrast** fintech edge. It targets placement officers and administrators who require precision, speed, and clarity. 

The aesthetic is defined by "technical airiness"—generous whitespace and soft background gradients juxtaposed against razor-sharp, pitch-black interface chrome. The emotional response is one of organized energy; it feels like a premium productivity tool where data is not just displayed, but empowered. Visual interest is maintained through hyper-rounded containers and vivid lime accents that signify growth and active status.

## Colors

The palette uses a high-contrast foundation to drive focus. 

- **Foundation:** The canvas is a soft off-white (#F6F7F3). Subtle radial gradients using pale lime (#E9F5D8) should be applied to the background of large dashboard views to prevent visual fatigue and add depth.
- **Chrome & Primary Action:** Pure black (#0E0E0E) is reserved for the most stable UI elements—sidebars, top navigation bars, and primary CTAs.
- **Vivid Accent:** Lime Green (#B4F24C) is the signature "action" color. It is used for positive trends, active navigation states, and success indicators.
- **Functional States:** Standardized semantic colors (Amber, Red, Gray) handle status communication, ensuring the platform remains intuitive for data-heavy workflows.

## Typography

This design system utilizes a dual-sans approach. **Hanken Grotesk** is used for headlines and high-impact numerals to provide a custom, modern tech feel. **Inter** handles all functional body text and UI labels for maximum legibility.

- **KPI Display:** Use light-weight (300) large numerals for primary dashboard metrics.
- **Labels:** Use medium-weight (500-600) for all form labels and small UI metadata to ensure they remain distinct against white card backgrounds.
- **Scaling:** Headlines shift significantly for mobile (e.g., 32px to 24px) to maintain a clean single-column hierarchy.

## Layout & Spacing

The layout follows a **Fixed Grid** philosophy for the main content area (max-width: 1440px) to maintain the "dashboard" feel across ultra-wide monitors.

- **Sidebar:** A narrow, black, vertical strip (80px width) docked to the left. Icons only, no text labels, to maximize horizontal workspace.
- **Top Bar:** Floating pill-shaped container that houses segmented navigation. It does not span the full width; it sits centered or right-aligned within the main content safe area.
- **Grid:** 12-column layout with 24px gutters.
- **Responsive Behavior:** On mobile, the sidebar moves to a bottom-docked navigation bar, and all cards reflow to a single-column stack with 16px horizontal margins.

## Elevation & Depth

Hierarchy is established through **Tonal Layers** combined with **Ambient Shadows**.

1.  **Level 0 (Background):** The soft off-white canvas with pale lime gradients.
2.  **Level 1 (Cards):** Pure white surfaces. These use a very soft, highly diffused shadow (0px 10px 30px rgba(0,0,0, 0.04)) to appear "lifted" from the tinted background without feeling heavy.
3.  **Level 2 (Interactive/Overlays):** Modals and tooltips use a slightly crisper shadow and 1px light gray borders (#E5E7EB) to define boundaries against the white cards.

Avoid heavy black shadows or glows. The depth should feel like physical paper on a desk.

## Shapes

The shape language is "Hyper-Rounded." 

- **Cards & Containers:** Use a radius between **20px and 28px**. This softens the data-heavy nature of the platform.
- **Interactive Elements:** Buttons, search bars, and navigation pills must be **Full-Pill** (rounded-full).
- **Icons:** Use a consistent 2px stroke weight with rounded terminals to match the container language.

## Components

- **Buttons:** Primary buttons are pure black with white text. Secondary/Success CTAs are Vivid Lime (#B4F24C) with black text. All buttons use the full-pill shape.
- **Cards:** White background, 24px internal padding, 24px corner radius. No borders, only soft ambient shadows.
- **Badges/Status:** Pill-shaped with a subtle 10% opacity background of their respective status color and 100% opacity text of the same color.
- **Nav Pills:** Active states in the top bar use a vivid lime background with a "squeeze" animation on hover.
- **Charts:** 
    - **Sparklines:** Clean 2px lime green strokes.
    - **Bar Charts:** Use a neutral gray for historical data, with a lime green highlight for the "Current Month" or "Selected Item."
- **Input Fields:** Soft gray backgrounds (#F3F4F6) with 12px padding and 12px corner radius. Focus state utilizes a 2px lime green ring.
- **Sidebar Icons:** White icons on the black sidebar. Active state features a lime green vertical indicator bar on the far left edge.