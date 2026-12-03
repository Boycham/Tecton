# Product

<!-- impeccable:product-schema 1 -->

_Facts from the project's Obsidian vault (Overview, Prototype design, Shallow seed study, CO2 Footed Slim, Quake seed (Rubble Puck), Simulator results, Trench wall watch, Decisions) and the user's corrections of 2026-12-03._

## Platform

web

## Stack

Static HTML/CSS/JS in one `index.html`, no build step (existing codebase). Fonts from Google Fonts.

## Users

- Urban search-and-rescue teams (fire departments, national task forces) who might trial the seeds.
- Mentors, supporters and possible partners judging whether a student team's idea is worth backing.

## Product Purpose

TecTon is a student team designing drone-placed sensor seeds that listen for people trapped underground and help rescuers decide where to dig. A drone places many listening points in minutes, so the team can listen to a whole site from a safe distance instead of carrying a few sensors onto an unstable pile.

## The two seeds

**Cicada** (CAD name: Footed Slim). For soil, sand and loose fill; it does not work on concrete slabs.
- Aluminium tube body with a finned tail cap, 70 mm foot plate that stops it at the surface, 50 mm steel spike that couples it to the ground, steel weight low down.
- SM-24 geophone (needs to stand within about 10° of upright), tilt sensor, LoRa radio, 18650 cell.
- CAD: 202 mm long, about 261 g. Released from a 5 m hover, about 12 J at impact (under the FAA Category 2 limit of 14.9 J).
- CO₂ version: no geophone; a hollow 100 mm spike sniffs soil gas for breath (SCD-41), about 195 g, 252 mm.
- Trench Watch: Cicadas hand-placed on the lip of a trench track wall tilt to warn crews before a wall comes down (simulation only).

**Onyx** (CAD name: Rubble Puck). For collapsed buildings: slabs, wood, steel, brick and concrete piles.
- Two-faced orange puck, 100 × 46 mm, about 418 g; works either face down.
- Steel core plate; three hardened points on each face sit firm like a tripod; magnet rings grip steel.
- Omnidirectional geophone (any angle), piezo contact mic, air mic, a solenoid knocker that taps three times so every puck can listen for the answer, two 18650 cells, antenna in the rim seam, LED on each face.
- Released from a 1–2 m hover (about 4–8 J). Concept CAD only.

## Capabilities and Constraints

- Status: software only. Browser simulator (v10), CAD for both seeds, priced parts list. No hardware built, no flights. Next: build the first five Cicada seeds (four listening, one CO₂) and bench-test them.
- **There is no app.** The simulator is the only software with a screen. Never show an app UI as if it exists.
- Civilian rescue and safety only on the website; military use is left out (ITAR, dual use, a minor on the team).
- Placeholder contact: hello@tecton.example. Social links are placeholders. No domain yet.

## Evidence on Hand

All results are from an uncalibrated simulator: directions, not promises. Label every figure as simulated.
- Hand-planted demo in a sand plot, 4 seeds 3 m apart: 88% within 0.5 m (soft soil 62%).
- Nine collapsed 3-storey houses, 144 seeds: right house 76% (Cicada) and 84% (Onyx, idealised); within 2 m only 12% and 21%. Good at picking the building, weak at pinpointing.
- Footsteps heard about 13 m away in rubble, 19 m in sand, 30 m in wet soil on a quiet site.
- Trench Watch: 30 s+ warning in 32% of simulated collapses with the current tilt chip, 60% with a quieter ADXL355.
- No photos, demo videos, field tests, customers, partners, testimonials or press exist. Never invent them.

## Product Principles

- Say only what has been done: designed and simulated, not built or field-proven.
- Rescuer safety is as important as speed.
- Plain language a rescue coordinator can scan quickly.

## Accessibility & Inclusion

No product-specific requirement established; WCAG AA as the floor.
