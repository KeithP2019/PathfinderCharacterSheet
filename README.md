# Pathfinder Character Sheet

HeroLab-inspired character tracker for Pathfinder (1e-style core stats). React + Tailwind frontend with a mocked API layer ready to swap for AWS.

## Features (v1)

- Character roster with create / delete
- Overview: name, race, class, alignment, XP, notes
- Ability scores with auto-calculated modifiers
- Combat: HP, AC breakdown, BAB, CMB/CMD, initiative, saves
- Equipment list with weight and equipped state
- Feats list with compendium details and type-filtered picker
- Skills list with rank tracking, calculated ability bonuses, and core rules details
- Spell slots + spell list with daily reset
- Class/level spell selection from the local Pathfinder Compendium API
- Status & Effects tab for conditions / circumstances and future adjustments
- Level-up flow (HP, BAB, saves, spell slot table)
- Class catalog from the Classes API with derived BAB/saves, skill budgets, feat entitlements, and per-class detail tabs (Fighter choices interactive)

## Stack

- Vite + React 19 + TypeScript
- Tailwind CSS v4
- React Router
- LocalStorage-backed mock API (`src/api/characters.ts`)

## Develop

```bash
npm install
npm run dev
```

Spell selection expects the compendium service at `http://127.0.0.1:3001`.
Start it from the sibling `pathfinder-compendium-api` project with
`cargo run -p spells-lambda`. Set `VITE_COMPENDIUM_API_URL` to use a different
service URL.

Equipment selection expects its compendium service at `http://127.0.0.1:3002`.
Start it with `cargo run -p equipment-lambda`. Set
`VITE_EQUIPMENT_API_URL` to use a different service URL.

Feat selection expects its compendium service at `http://127.0.0.1:3003`.
Start it with `cargo run -p feats-lambda`. Set `VITE_FEATS_API_URL` to use a
different service URL.

Class selection and progression expect its compendium service at
`http://127.0.0.1:3004`. Start it from the sibling `pathfinder-compendium-api`
project with `cargo run -p classes-lambda` (after `cargo run -p build-classes-db`
if needed). Set `VITE_CLASSES_API_URL` to use a different service URL.

When the classes API is unavailable, the sheet still loads saved characters and
shows a clear error on class pickers rather than crashing. Derived progression
(BAB, save bases, skill budgets, feat entitlements, spell slots) uses class
definitions when present.

Trained class-skill +3 is applied on the Skills tab when ranks > 0 for a class
skill from the character’s taken classes.

## Project layout

- `src/types` — character data model
- `src/types/compendium` — mirrored Classes API types
- `src/lib/pathfinder.ts` — modifiers, AC, XP, spell slots, level-up
- `src/lib/classRules.ts` — derived class progression / entitlements
- `src/api/characters.ts` — async mock API (replace with AWS later)
- `src/api/classesCompendium.ts` — Classes API client
- `src/components/sheet` — sheet tabs
- `src/pages` — roster + character sheet
