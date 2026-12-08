# TaxonAudit v1.0.1 — Release Notes

**Release Version:** `TaxonAudit-v1.0.1`  
**Release Date:** 2026-12-08  
**Validation Status:** `6/6` Schema Invariants Passed · `0` Pending Human Reviews · Dataset Sign-Off Complete

### Patch Summary (`v1.0.0` → `v1.0.1`)
- **Clean-Environment Packaging Fix:** Removed the unused direct `"esbuild": "^0.25.0"` devDependency from `source/package.json` to resolve the npm `ERESOLVE` optional peer-dependency conflict with `vite@8.4.2` during clean-environment installation.
- **Release Metadata Corrections:** Updated `validation_summary.json` `release_version` from `TaxonAudit-v1.0.0` to `TaxonAudit-v1.0.1`, updated `source/package.json` `version` from `0.0.0` to `1.0.1`, and aligned `CHANGELOG.md` and `RELEASE_NOTES.md` references for `TaxonAudit-v1.0.1.zip`.
- **Unchanged Evaluation Data & Results:** The original 50 job descriptions, 54-skill taxonomy, ground-truth annotations (`annotations.json`), model predictions, human review decisions (`JD023`, `JD045`), dataset sign-off, 6/6 validation invariant outcomes, evaluation metrics, and `final_evaluation_report.md` have **not changed** (`annotations.json` and `final_evaluation_report.md` remain byte-for-byte identical to `v1.0.0`).

---

## Key Capabilities

- **Independent 50-JD Skill Extraction Audit:** Complete verbatim ground-truth evaluation of `JD001`–`JD050` against all 54 canonical skills from `skill-list.csv`, with inline required/optional evidence highlighting and zero inferred or fabricated labels.
- **Two-Step Human Review & Dataset Sign-Off Gate:** Record-level resolution of ambiguous predictions (`JD023`, `JD045`) plus explicit dataset-level attestation (`isMetricsGateUnlocked`) ensuring aggregate metrics and the Final Evaluation Report remain withheld until full validation and sign-off.
- **Reproducible Evaluation Report & Exports:** Schema-compliant 50-record `annotations.json`, structured `validation_summary.json`, and 7-section `final_evaluation_report.md` generated deterministically from the audited dataset.

---

## Verified Evaluation Results

| Metric | Verified Result | Exact Basis |
| :--- | ---: | :--- |
| True Positives (TP) | **151** | Required canonical matches |
| False Positives (FP) | **29** | `16` soft skills + `12` hallucinations + `1` ambiguous alias |
| False Negatives (FN) | **26** | `151 TP + 26 FN = 177` required ground truth |
| Optional Matches | **20** | Tracked separately (excluded from primary P/R/F1) |
| Normalized Predictions | **200** | `151 TP + 29 FP + 20 Optional = 200` |
| Micro Precision | **83.89%** | `151 / 180` |
| Micro Recall | **85.31%** | `151 / 177` |
| Micro F1 | **84.59%** | Harmonic mean of Micro Precision & Recall |
| Macro Precision | **86.27%** | Arithmetic mean across 50 JDs (`0` zero-denom cases) |
| Macro Recall | **84.63%** | Arithmetic mean across 50 JDs (`0` zero-denom cases) |
| Macro F1 | **83.30%** | Arithmetic mean of per-JD F1 across 50 JDs |
| Optional Capture Rate | **40.00%** | `20 / 50` optional ground-truth skills |

### Error Pattern Summary (All 29 False Positives)
- **Out-of-taxonomy generic soft skills:** `16` (`55.2%`) — `Leadership` (7), `Teamwork` (3), `Problem Solving` (3), `Communication` (2), `Time Management` (1).
- **In-taxonomy unsupported hallucinations:** `12` (`41.4%`) — `SAP` (4, Orbit Logistics), `Kubernetes` (3, Lumen Cloud Systems), `Blockchain` (3, Kosha Fintech), `Machine Learning` (2, Nimbus AI Labs).
- **Ambiguous alias handling:** `1` (`3.4%`) — `API` in `JD023`, retained unnormalized per Rule 4 following human review.

---

## Known Limitations

1. **Synthetic Corpus & Sample Size:** 50 templated internship JDs (5 per role, 15–22 required skills per role) provide diagnostic rather than statistically generalizable per-role estimates.
2. **Uniform Optional Structure:** Every JD contains exactly one optional skill sentence, simplifying optional-boundary separation relative to unstructured real-world postings.
3. **Alias Policy Sensitivity:** 17 alias predictions (`16` unconditional Rule 4 aliases + `1` contextual alias in `JD045`) were normalized prior to scoring; raw unnormalized evaluation would yield lower scores.
4. **Single-Reviewer Audit:** Ground-truth establishment and human sign-off reflect a single analyst workflow without multi-annotator inter-rater reliability (Cohen's kappa).
