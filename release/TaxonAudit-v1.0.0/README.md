# TaxonAudit — Skill Extraction Evaluation Workbench

**Version:** `v1.0.0`  
**Scope:** Multi-label skill extraction evaluation, human-in-the-loop review, validation auditing, and reproducible reporting across 50 job descriptions (`JD001`–`JD050`) and 54 canonical skills.

---

## 1. Project Overview

TaxonAudit is an editorial-light NLP data quality evaluation and human-review workbench built to establish independent, rule-governed ground truth for 50 synthetic internship job descriptions and audit AI-generated skill predictions against an approved skill taxonomy (`skill-list.csv`).

Rather than reporting unverified headline metrics, TaxonAudit enforces strict separation between required and optional skills, documents every alias normalization, isolates ambiguous cases for human sign-off, verifies 6 structural invariants, and gates aggregate Precision, Recall, F1, and the Final Evaluation Report behind explicit dataset-level reviewer attestation.

---

## 2. Key Features

- **50-Record Annotation Audit Workbench:** Master-detail inspection of `JD001`–`JD050` with search, segmented filters (`All 50`, `Needs Review`, `Has Alias`, `Has Errors`, `Optional Match`, `Zero Error`), keyboard navigation (`↑` / `↓`), inline highlighted verbatim evidence quotations, raw vs. normalized model tags, mutually exclusive TP/FP/FN/Optional breakdowns, and per-record JSON preview.
- **Human Review Queue:** Dedicated resolution workflow for flagged ambiguous records (`JD023` for `API` vs. `REST APIs`; `JD045` for contextual `Social Media` → `Social Media Marketing`; plus any manually flagged record) with live classification impact previews, reviewer notes, and persistent `localStorage` sign-off states.
- **Validation Summary & Schema-Compliant JSON Export:** Automated 6-point invariant verification, approved and ambiguous alias ledgers, out-of-taxonomy vs. unsupported taxonomy hallucination tables, explicit Dataset-Level Sign-Off panel, and one-click Copy / Download of `annotations.json`.
- **Review-Gated Aggregate Metrics:** Micro and Macro Precision, Recall, F1, Optional Capture Rate, False Positive root-cause breakdown, and 10-role performance matrix — strictly withheld until all 50 records pass 6/6 invariants, 0 pending reviews remain, and an explicit dataset-level sign-off is recorded.
- **Reproducible Final Evaluation Report:** One-page editorial report computed directly from the audited annotation state, featuring all 7 sections, clickable JD evidence links, validation status, dataset sign-off timestamp, and working Markdown export (`.md`).
- **Approved Taxonomy Reference Drawer:** Searchable 54-skill canonical reference with live Ground-Truth Required, Optional, and Model-Predicted counts.

---

## 3. Technology Stack

- **UI Framework:** React 19 (`react`, `react-dom`)
- **Language:** TypeScript (strict type checking via `tsc --noEmit`)
- **Build & Dev Server:** Vite 8 (`vite`, `@vitejs/plugin-react`)
- **Styling:** Tailwind CSS 4 (`tailwindcss`, `@tailwindcss/vite`)
- **Icons:** Lucide React (`lucide-react`)
- **Typography:** `Plus Jakarta Sans` (display/headings), `Public Sans` (body prose), `IBM Plex Mono` (tabular numerals, IDs, JSON)
- **CLI Verification Runtime:** `tsx`

---

## 4. Architecture

```text
┌────────────────────────────────────────────────────────────────────────────┐
│                            TaxonAudit App Shell                            │
│  Sidebar Navigation · Contextual Header (Export JSON) · Taxonomy Drawer    │
├────────────────────────────────────────────────────────────────────────────┤
│  Views                                                                     │
│  ├─ AuditWorkbench        (Master-detail 50-JD audit & inline evidence)    │
│  ├─ HumanReviewQueue      (Ambiguous alias resolution & record sign-off)   │
│  ├─ ValidationJsonView    (6 invariants, taxonomy audit, JSON & sign-off)  │
│  ├─ MetricsView           (Review-gated Micro/Macro P/R/F1 & role table)   │
│  └─ FinalReportView       (Reproducible 7-section report & .md download)   │
├────────────────────────────────────────────────────────────────────────────┤
│  Deterministic Core Engine (Zero LLM nondeterminism)                       │
│  ├─ src/data/taxonomy.ts         (54 canonical skills + Rule 4/5 maps)     │
│  ├─ src/data/dataset.ts          (50 verbatim JDs + audited ground truth)  │
│  ├─ src/engine/evaluator.ts      (Normalizer, TP/FP/FN/Opt, invariants)    │
│  └─ src/engine/reportGenerator.ts (Reproducible report data & Markdown)    │
└────────────────────────────────────────────────────────────────────────────┘
```

Reviewer decisions, alias overrides, notes, and dataset-level sign-off timestamps persist in browser `localStorage` under `taxonaudit_review_state_v1`.

---

## 5. Installation and Execution Instructions

### Prerequisites

- Node.js `>= 18.x` (Node 20+ recommended)
- npm `>= 9.x`

### Run Locally (From Project Root or `source/`)

```bash
# 1. Install dependencies
npm install

# 2. Start the development server on http://localhost:3000
npm run dev
```

### Type-Check, Production Build, and Preview

```bash
# Run TypeScript type checks
npm run lint

# Build production bundle to dist/
npm run build

# Preview production build locally
npm run preview
```

No external API keys or backend services are required to run TaxonAudit.

---

## 6. Dataset Description

Source CSV files are stored in `public/assets/aistudio/`:

- `job-descriptions-tagged_7822ec51.csv`: 50 synthetic internship job descriptions (`JD001`–`JD050`) across 10 roles (5 descriptions per role), with company name, description text, and semicolon-separated `model_tags`.
- `skill-list_9f78f182.csv`: 54 approved canonical skill names.

Ground-truth totals:
- **50** job descriptions
- **177** required canonical skill mentions
- **50** optional canonical skill mentions (1 per job description)
- **200** normalized model predictions

---

## 7. Evaluation Methodology

1. **Required vs. Optional Separation (Rules 1–2):** Explicitly mandatory or daily-use skills form `required_skills`. Skills introduced by optional qualifiers (*"Nice to have"*, *"Bonus if you have used"*, *"is a plus, not a must"*) form `optional_skills`. Correctly predicted optional skills are tracked in `optional_matches` and excluded from primary TP, FP, and FN.
2. **Closed Canonical Taxonomy & Non-Inference (Rules 3 & 5):** Only canonical labels from `skill-list.csv` are valid ground-truth skills. Skills are not inferred from job titles or generic responsibility statements (e.g., `JD013`, `JD033`), and boilerplate soft-skill sentences (*"Good communication matters in this team."*) are excluded.
3. **Alias Normalization (Rule 4):**
   - Unconditional approved normalizations: `Node → Node.js`, `Postgres → PostgreSQL`, `Excel → Microsoft Excel`, `JS → JavaScript`, `ML → Machine Learning`, `Financial Modeling → Financial Modelling`.
   - Context-conditional normalization: `Social Media → Social Media Marketing` (`JD045`, confirmed via human review based on explicit marketing campaign context).
   - Non-equivalent tag: `API` in `JD023` is **not** automatically normalized to `REST APIs`; retained as an unnormalized FP (`REST APIs` as FN) after human review.
4. **Metrics & Zero-Denominator Policy:**
   - `Micro Precision = TP / (TP + FP)`
   - `Micro Recall = TP / (TP + FN)`
   - `Micro F1 = 2 * Micro Precision * Micro Recall / (Micro Precision + Micro Recall)`
   - `Macro Precision / Recall / F1` = arithmetic mean of per-JD metrics across all 50 records (`0` fallback if any denominator is `0`; `0` zero-denominator occurrences in this dataset).
   - `Optional Capture Rate = Optional Matches / Total Optional Ground Truth`.
5. **Two-Step Review & Sign-Off Gate:** Aggregate metrics and the Final Evaluation Report remain locked until all three conditions hold simultaneously: `50/50` records processed, `0` pending human reviews, `6/6` invariants passed, and explicit dataset-level reviewer attestation.

---

## 8. How to Use the Workbench

1. **Annotation Audit:** Browse all 50 JDs, filter by review status/aliases/errors, inspect verbatim evidence highlights, and flag additional records if needed.
2. **Human Review Queue:** Inspect flagged ambiguous cases (`JD023`, `JD045`), review Rule 4 policy citations, confirm or override alias mappings, add optional reviewer notes, and click **Confirm & Mark Reviewed**.
3. **Validation & JSON Output:** Review all 6 automated invariants, alias ledgers, and taxonomy error catalogs. Once 0 pending reviews remain, check the dataset attestation box and click **Sign Off Dataset & Unlock Metrics** (or complete sign-off inside **Aggregate Metrics**).
4. **Aggregate Metrics:** Inspect verified Micro/Macro Precision, Recall, F1, Optional Capture Rate, FP root-cause breakdown, and the 10-role performance table.
5. **Final Report:** Review the complete 7-section evaluation report with clickable JD evidence links and download `taxonaudit-final-evaluation-report.md`.

---

## 9. How to Reproduce Metrics Programmatically

From the project root (or `source/` after `npm install`), run:

```bash
npx tsx -e "
import { evaluateAllRecords, buildValidationSummary, calculateAggregateMetrics } from './src/engine/evaluator.ts';
const decisions = {
  JD023: { resolved: true, manualFlag: false, aliasOverrides: {}, reviewerNote: '' },
  JD045: { resolved: true, manualFlag: false, aliasOverrides: {}, reviewerNote: '' },
};
const records = evaluateAllRecords(decisions);
const summary = buildValidationSummary(records);
const metrics = calculateAggregateMetrics(records);
console.log({
  invariantsPassed: summary.invariants.filter(i => i.passed).length + '/' + summary.invariants.length,
  TP: metrics.totalTP,
  FP: metrics.totalFP,
  FN: metrics.totalFN,
  optionalMatches: metrics.totalOptionalMatches,
  microPrecision: (metrics.microPrecision * 100).toFixed(2) + '%',
  microRecall: (metrics.microRecall * 100).toFixed(2) + '%',
  microF1: (metrics.microF1 * 100).toFixed(2) + '%',
  macroPrecision: (metrics.macroPrecision * 100).toFixed(2) + '%',
  macroRecall: (metrics.macroRecall * 100).toFixed(2) + '%',
  macroF1: (metrics.macroF1 * 100).toFixed(2) + '%',
  optionalCaptureRate: (metrics.optionalCaptureRate * 100).toFixed(2) + '%',
});
"
```

---

## 10. Export Instructions

- **50-Record JSON Annotations:** Click **Export JSON** in the top header bar or **Download annotations.json** / **Copy JSON** in **Validation & JSON Output** to export the schema-compliant `{ "annotations": [...] }` file reflecting the latest signed-off decisions.
- **Final Evaluation Report (Markdown):** After completing dataset-level sign-off, open **Final Report** and click **Download Report (.md)** or **Copy Markdown** to export `taxonaudit-final-evaluation-report.md`.
