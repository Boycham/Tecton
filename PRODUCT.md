# Product

<!-- impeccable:product-schema 1 -->

_Authoritative website brief supplied by the user (from the Figma Make file, 2026-12-03)._

## Platform

web

## Stack

Static HTML/CSS/JS in one `index.html`, no build step (existing codebase). Fonts from Google Fonts.

## Users

- Urban search-and-rescue teams (fire departments, national task forces) who might trial the seeds.
- Mentors, supporters and possible partners judging whether a student team's idea is worth backing.

## Company and Product Purpose

TecTon is an early-stage student startup with team members at UCLA and UC Irvine. It is designing small sensor seeds that can be dropped from a drone or placed by hand. The seeds push into or sit against the ground, silently listen for vibrations from people trapped beneath collapsed ground or buildings, and help rescuers decide where to dig.

## The two seeds

**Cicada.** A slim, tube-shaped aluminium seed with a bottom spike, four tail fins and a short wire antenna. It is for soil, sand and trench edges. In Trench Watch, a line of Cicadas along a trench lip or a ridge above a slide warns before a wall collapses.

**Onyx.** A flat, round, two-faced puck with spiked points. It is for earthquake rubble and collapsed buildings.

## Authoritative Visual References

The user-supplied CAD overview PNGs are the visual source of truth for future product renders. They live in the Figma Make file (not in this repo):

- `cicada-cad-overview.png`: Cicada side profile, pointed nose, body, foot and four-fin tail assembly.
- `onyx-exterior-section.png`: Onyx rounded orange exterior, contact points and side section.
- `onyx-internal-halves.png`: Onyx circular plan views.
- `onyx-cad-overview.png`: combined Onyx exterior, section and plan overview.
- `tecton-logo.png`: official TecTon brand sheet (fault-split tectonic hexagon mark in dark and light colorways, extended `TECTON` wordmark lockup, and small-scale icon reference).

Use these references for silhouette and visible exterior geometry only. Do not expose their dimensions, component labels or internal specifications on the public website.

## Website Rules

- Keep the product story at overview level.
- Do not publish numbers, specifications, accuracy figures, simulation results, prices, or progress/status.
- There is no app. Never show app screens.
- Present TecTon only in civilian rescue and safety contexts; never suggest military use.
- Contact: the team email and phone number, shown only in the contact section and footer. Never write them as plain text in the HTML or the repo; `site.js` assembles them for real visitors (see README).
- Explain the workflow simply: drop the seeds, listen for survivor vibrations, then locate the spot to dig first.

## Product Principles

- Rescue-focused, plain language that a coordinator can scan quickly.
- Calm, consistent typography.
- Anduril-style dark bands and bold product tiles, balanced with a soft dawn-sky hero and serif headlines.

## Accessibility & Inclusion

No product-specific requirement established; WCAG AA as the floor.
