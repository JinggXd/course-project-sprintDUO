# Part D: Three-Sprint Plan & Remaining-Work Schedule

- **Project Name:** SprintDUO — Course Project Management System (Theme 6)
- **Team Members:** `67070501084` (`JinggXd`) & `67070501036` (`yuminnini`)
- **Last Updated:** 9 December 2026 (`v3.0.0` Final Delivery Release Preparation)

---

## 1. Three-Sprint Schedule and Checkpoint Status

| Sprint | Checkpoint | Sprint Goal | Included Feature IDs | Dependencies | Target & Actual Outcome |
| :---: | :--- | :--- | :--- | :--- | :--- |
| **Sprint 1** | **Deliverable 1 & Labs 5–7**<br>(8 / 15 / 22 / 29 Nov 2026) | Deliver working vertical slice (auth, milestones, submissions, feedback, isolation), deploy via CI/CD to GCP (Lab 5), complete independent UAT (Lab 6), and maintain `BR-03` 24h grace window (Lab 7). | `F-01`, `F-02` | None | **COMPLETED:** `v1.0.0` (`d71971d`) → Lab 6 accepted (`91db0b1`) → Lab 7 `v1.1.0` (`88ac148`). |
| **Sprint 2** | **Deliverable 2**<br>(29 Nov 2026) | Complete `FR-05` & `BR-04`: supervisor milestone editing/extension/locking, status filtering, multi-revision submission history, close Lab 6 `#33` & Lab 7 `TD-01`/`TD-02`. | `F-03a`, `F-03b` | `F-01`, `F-02` | **COMPLETED:** Reviewed PRs `#40`–`#42`, tagged **`v2.0.0`** (`914936d`), Issues `#7` & `#33` closed, deployed to Cloud Run (`Deploy #45936491901`). |
| **Sprint 3** | **Deliverable 2 RC (29 Nov) & Final Delivery (13 Dec 2026)** | Specify `F-04a` & `F-04b`, deliver tested `F-04a` Team Progress Board in Deliverable 2 RC (`v2.1.0-rc1`), then finish bounded `F-04b` Supervisor Summary Report, final regression/UAT, and ≤ 4-min demo video for `v3.0.0`. | `F-04a` (D2 RC), `F-04b` (Final) | `F-01`–`F-03b` | **FEATURE COMPLETE (Ready for Release):** `F-04a` released in `v2.1.0-rc1`; `F-04b` implemented & verified on `feat/sprint3-f04b-supervisor-summary` for `v3.0.0`. |

---

## 2. Final Delivery Release Checklist (Due 13 Dec 2026)

| Item ID | Feature / Defect | Current Status (`v3.0.0`) | Remaining Action & Dependencies | Owner & Target Date |
| :--- | :--- | :--- | :--- | :--- |
| **`F-04b`** (Issue `#8`) | Supervisor Course-Wide Summary Report (`FR-06`, `AC-14`, `AC-15`) | **Implemented & Tested (`TEST-15`–`TEST-16`)** with `Co-authored-by: @yuminnini`; PR open into `staging` | Teammate `@yuminnini` reviews & merges PR into `staging`, then Release PR `staging` → `main` closes Issue `#8`. | `@yuminnini` (review/co-author) & `@JinggXd`; **9–13 Dec 2026** |
| **`FIN-01`** | Full Integrated Regression & Final Live Verification | All Sprints 1–3 suites (`TEST-01`–`TEST-16`) implemented | Promote Release PR to `main`, tag **`v3.0.0`**, deploy to Cloud Run, and execute post-deploy smoke/UAT/durability checks. | Both (`@JinggXd` & `@yuminnini`); **Before 13 Dec 2026** |
| **`FIN-02`** | Final Delivery Report PDF & ≤ 4-Min Joint YouTube Demo Video | Planned (depends on deployed `v3.0.0`) | Record ≤ 4-minute demo video with **both students presenting together** covering `F-01`–`F-04b` live on Cloud Run, finalize Final Delivery PDF, and submit via LEB2. | Both (`@JinggXd` & `@yuminnini`); **13 Dec 2026 (before 23:59)** |
