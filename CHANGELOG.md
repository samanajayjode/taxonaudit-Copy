# Changelog

All notable changes to TaxonAudit are documented in this file.

## [1.0.1] — 2026-12-08

### Packaging Fix (Clean-Environment `npm install`)
- Removed unused direct `"esbuild": "^0.25.0"` devDependency from `package.json`, resolving the npm `ERESOLVE` peer-dependency conflict with `vite@8.4.2` (`peerOptional esbuild@"^0.27.0 || ^0.28.0"`) during clean-environment installs without `--force` or `--legacy-peer-deps`.
- Packaged clean release archive `TaxonAudit-v1.0.1.zip` with verified SHA-256 checksum while preserving `TaxonAudit-v1.0.0` (`TaxonAudit-v1.0.0.zip` and checksum) as an immutable historical release.

### Release Metadata Corrections
- Updated `validation_summary.json` `release_version` from `TaxonAudit-v1.0.0` to `TaxonAudit-v1.0.1`, preserving every other validation field, invariant result, sign-off timestamp, count, and metric exactly.
- Updated `source/package.json` `version` from `0.0.0` to `1.0.1` without altering scripts or dependencies.
- Aligned `CHANGELOG.md` and `RELEASE_NOTES.md` metadata for `TaxonAudit-v1.0.1.zip`; verified `annotations.json` and `final_evaluation_report.md` remain byte-for-byte identical to `v1.0.0`.

## [1.0.0] — 2026-12-06

### Stage 0 — Core Evaluation Workbench & 50-Record Ground-Truth Audit
- Independently audited all 50 synthetic job descriptions (`JD001`–`JD050`) from `job-descriptions-tagged_7822ec51.csv` against the 54 canonical skills in `skill-list_9f78f182.csv` under Strict Annotation Rules 1–5.
- Built deterministic evaluation engine (`src/engine/evaluator.ts`) enforcing approved Rule 4 alias normalizations, strict required vs. optional separation, mutually exclusive TP/FP/FN/Optional classification, and 6 automated schema invariants.
- Built editorial-light React + TypeScript workbench featuring:
  - **Annotation Audit** master-detail view with search, segmented filters, keyboard navigation, inline verbatim evidence highlights, and per-record JSON inspection.
  - **Human Review Queue** for ambiguous alias resolution (`JD023`: `API` vs. `REST APIs`; `JD045`: contextual `Social Media` → `Social Media Marketing`) with `localStorage` persistence.
  - **Validation & JSON Output** with automated invariant checklist, alias/taxonomy error tables, and schema-compliant 50-record JSON export.
  - **Aggregate Metrics** locked behind reviewer sign-off.
  - **Approved Skill Taxonomy Drawer** displaying all 54 canonical skills with live Required/Optional/Predicted counts.

### Validation & Metrics-Gating Audit Fixes
- Implemented centralized single-source-of-truth gate predicates (`isReadyForDatasetSignOff`, `isMetricsGateUnlocked`) requiring 50 processed records, 0 pending human reviews, 6/6 passed invariants, and explicit dataset-level reviewer sign-off (`DatasetSignOff` with timestamp and attestation statement).
- Added explicit Dataset-Level Sign-Off attestation controls in both **Aggregate Metrics** and **Validation & JSON Output**, and updated sidebar status to clearly distinguish `Locked`, `Awaiting Sign-Off`, and `Unlocked`.
- Fixed stale/contradictory review explanations in `evaluateRecord` so signed-off `JD023` and `JD045` records accurately reflect confirmed reviewer decisions rather than lingering `"pending human sign-off"` phrasing, without modifying ground truth, predictions, or saved decisions.
- Standardized zero-denominator macro precision/recall fallback in `calculateAggregateMetrics` to `0`.

### Stage 1 — Metric Integrity Audit & Final Evaluation Report
- Independently verified all aggregate counts (`TP = 151`, `FP = 29`, `FN = 26`, `Optional Matches = 20`, `Required = 177`, `Optional = 50`, `Normalized Predictions = 200`), micro/macro Precision/Recall/F1, Optional Capture Rate, and 10-role breakdowns with zero discrepancies between UI, exported JSON, and independent calculation.
- Implemented reproducible report generation module (`src/engine/reportGenerator.ts`) and dedicated **Final Evaluation Report** view (`src/components/FinalReportView.tsx`) gated by dataset sign-off, featuring all 7 sections, clickable JD evidence links, validation status, sign-off timestamp, and Markdown export (`.md`).

### Stage 2 — Final Submission Packaging
- Added complete project documentation (`README.md`, `CHANGELOG.md`, `RELEASE_NOTES.md`).
- Generated verified release deliverables (`annotations.json`, `final_evaluation_report.md`, `validation_summary.json`, clean `source/` bundle) packaged as `TaxonAudit-v1.0.0.zip` with verified SHA-256 checksum.
