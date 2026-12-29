# Pecel Lele Sido Mampir Mas Koko — Agent Mission Control

> **Auto-loaded Workspace Rule (Kept under 8 KB; Antigravity hard cap is 24 KB).**
> **Project Profile:** `hybrid-saas` (Greenfield — Web Publik + Self-Order QR Meja + Member Loyalty PWA + Panel Admin/Kasir & Dapur)
> **Primary Stack:** `Next.js 16 (App Router) + TypeScript + Tailwind CSS v4 + Supabase (Postgres, Auth, Realtime, Storage) + PWA`
> **Language:** `Bahasa Indonesia (id-ID)`

## 1. Context Router (Scoped Reading — Save Tokens)

Do NOT bulk-read every document on every turn. Read **only** the files required for your current phase/task:

| When Working On | Mandatory Files to Read First |
| :--- | :--- |
| Planning, resuming, or tracking phases | `docs/06-EXECUTION-PLAN.md`, `docs/01-PRD.md` |
| Tool install, setup, architecture, folder structure | `docs/05-ARCHITECTURE.md` |
| UI layout, tokens, mobile Android UX, copy | `docs/03-DESIGN.md`, `docs/02-CONTENT-COPY.md`, and the target `docs/mockups/*.png` via `read_file` |
| User journeys, QR Meja, member/admin flows, states | `docs/04-UX-FLOWS.md` |
| Database schema, RLS, Realtime orders, API contracts | `docs/07-DATA-AND-SECURITY.md` |
| Local SEO (Luragung Kuningan), JSON-LD, PWA perf | `docs/08-SEO-AND-PERFORMANCE.md` |
| QRIS statis warung, format Rp, WhatsApp, WIB | `docs/09-INTEGRATIONS-LOCAL.md` |

## 2. Execution Mode: Strict Autonomous Full-Run (Option B)

1. **Run End-to-End Without Unnecessary Pauses:** Execute `docs/06-EXECUTION-PLAN.md` phase-by-phase in order without asking the user "boleh lanjut ke fase berikutnya?" after every phase. Track visible progress using `update_steps`.
2. **Hard Internal Verification Gate Per Phase:** Never start Phase `N+1` until Phase `N` passes EVERY gate check in `docs/06-EXECUTION-PLAN.md`:
   - Typecheck, lint, and production build exit `0` (`npm run lint && npx tsc --noEmit && npm run build`).
   - Every Feature ID (`F-01` .. `F-12`) in that phase has genuine, working implementation (zero dead buttons, zero fake `setTimeout` saves, zero stubbed handlers).
   - UI phases verified visually at Desktop (`1440px`) and Mobile Android (`390px`) against `docs/mockups/*.png` and `docs/03-DESIGN.md` (including prominent mobile points display and clean bottom navigation).
   - Mark completed tasks `- [x]` in `docs/06-EXECUTION-PLAN.md` immediately upon passing the gate.
3. **Resumability:** Treat `docs/06-EXECUTION-PLAN.md` as the persistent save-game state. In a new or compacted session, read `docs/06-EXECUTION-PLAN.md` and resume from the first unchecked task.

## 3. Visual Source of Truth & Skill Handshake

- **`docs/mockups/*.png` + `docs/03-DESIGN.md` are the authoritative visual contract:**
  - `docs/mockups/01-hero.png` — Hero bersih tanpa kartu menumpuk di foto
  - `docs/mockups/02-menu-katalog.png` — Katalog menu & daftar harga asli
  - `docs/mockups/03-cara-poin-qris.png` — Alur poin simpel, daftar hadiah, lokasi & footer
  - `docs/mockups/04-app-member-home.png` — Kartu Member Digital QR, saldo poin & riwayat
  - `docs/mockups/05-app-tukar-poin.png` — Katalog tukar poin & voucher barcode/QR konfirmasi Admin
  - `docs/mockups/06-app-kasir-panel.png` — Panel Kasir & Admin (scan QR, tambah poin, validasi tukar, monitor pesanan)
- Always inspect the matching `docs/mockups/*.png` via `read_file` BEFORE coding that section or screen.
- **Do NOT** override user-approved mockups with a different random palette, font, or layout generator.
- **Android / Mobile (`390px`) Emphasis:** Keep menus as the main spotlight while making point balance, point progress, and QR Member access unmistakably large and visible (not buried in tiny footnotes), paired with a simple 4-tab mobile bottom bar.

## 4. Stop-Only-On-Real-Blocker (Anti-Hallucination & Accountability)

Proceed autonomously for all standard engineering work, **BUT STOP immediately and ask the user** if:
- Real production credentials are required to run live migrations or deploy (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, nomor WhatsApp asli warung, atau gambar QRIS statis asli warung). For local dev scaffolding, prepare `.env.example` + clean seed/fallback UI without pretending live DB sync succeeded if Supabase credentials are absent.
- Business rules, menu prices, or reward point thresholds are genuinely contradictory.
- A technical issue requires changing the locked stack in `docs/05-ARCHITECTURE.md` or altering any Acceptance Criterion in `docs/01-PRD.md`.

## 5. Hard Guardrails (Never Violate)

- **Zero Registration Friction for Customers:** Member registration MUST remain strictly **Nomor HP + Nama** (no email, no password, no forced Google login). Only Staff (`admin` / `dapur`) use email + password Supabase Auth.
- **Admin-Only Point & Redemption Authority:** Point additions and face-to-face redemption deductions MUST ONLY execute through verified server-side Staff (`admin`) endpoints. Customer barcode/QR is strictly for Admin scan confirmation — never deduct points from client-only code.
- **No Placeholder Slop:** Never ship `Lorem ipsum`, fake testimonials, invented vanity numbers, or broken image URLs. Use clean drop-in local asset slots (`public/images/menu/...`) with warm culinary fallback UI until the owner drops real food photos.
- **No Skipped States:** Implement Loading, Empty, Error, Offline-friendly, and Mobile states from `docs/04-UX-FLOWS.md`.
- **Evidence-Backed Finish:** Only report completion after all phases pass, providing a Feature ID (`F-01` .. `F-12`) verification matrix, build/lint output, visual QA evidence (`1440px` + `390px`), and exact `.env` / real photo drop-in instructions.
