# TaxonAudit — Final Skill Extraction Evaluation Report

- **Validation Status:** PASSED (6/6 schema invariants passed; 0 pending human reviews)
- **Dataset-Level Sign-Off:** Signed Off (2026-12-06T09:37:34.000Z)
- **Report Generated:** 2026-12-06T17:38:55.514Z
- **Corpus Scope:** 50 job descriptions (JD001–JD050) evaluated against 54 canonical taxonomy skills

---

## 1. Project Overview

TaxonAudit establishes an independent, rule-governed ground truth for 50 synthetic internship job descriptions (`JD001`–`JD050`) and audits an AI skill-tagging model against an approved 54-skill canonical taxonomy (`skill-list.csv`). All aggregate metrics in this report are calculated deterministically from the signed-off 50-record annotation dataset after resolving human-review escalations (`JD023` and `JD045`) and verifying 6/6 structural invariants.

## 2. Dataset and Annotation Methodology

- **Corpus Composition:** 50 job descriptions spanning 10 internship roles (5 descriptions per role), containing **177** required canonical skill mentions and **50** optional canonical skill mentions (1 optional skill per description).
- **Strict Required vs. Optional Separation (Rules 1–2):** Required skills are explicitly mandatory or daily-use skills. Optional skills ("Nice to have", "Bonus if you have used", "is a plus, not a must") are tracked in `optional_matches` and strictly excluded from primary TP, FP, and FN.
- **Closed Taxonomy & Non-Inference (Rules 3 & 5):** Ground-truth labels use only canonical names from the 54-skill taxonomy. No skills are inferred from role titles or generic responsibilities (e.g., JD013/JD033), and boilerplate soft-skill statements ("Good communication matters in this team.") are excluded.
- **Alias Normalization (Rule 4):** 16 unconditional approved alias normalizations were applied (Excel -> Microsoft Excel ×5; Node -> Node.js ×4; Financial Modeling -> Financial Modelling ×4; JS -> JavaScript ×1; Postgres -> PostgreSQL ×1; ML -> Machine Learning ×1), plus 1 signed-off contextual normalization (`Social Media` -> `Social Media Marketing` in `JD045`). In `JD023`, `API` was not auto-normalized to `REST APIs` and was retained as an unnormalized FP after human review.
- **Zero-Denominator Macro Policy:** Per-JD Precision (`TP / (TP + FP)`), Recall (`TP / (TP + FN)`), and F1 default to `0` if a denominator equals `0`. On this 50-record corpus, zero-denominator cases occurred `0` times.

## 3. Measured Evaluation Metrics

| Metric | Formula / Basis | Measured Value | Exact Count / Detail |
| :--- | :--- | ---: | :--- |
| True Positives (TP) | Matched required canonical skills | **151** | Out of 177 required ground-truth skills |
| False Positives (FP) | Unsupported / invalid predictions | **29** | Out of 180 non-optional predictions |
| False Negatives (FN) | Missed required canonical skills | **26** | Across 21 of 50 job descriptions |
| Optional Matches | Matched optional skills (excluded from P/R/F1) | **20** | Out of 50 optional ground-truth skills |
| Normalized Predictions | TP + FP + Optional Matches | **200** | Exact reconciliation: 151 + 29 + 20 = 200 |
| Exact-Match Records | JDs with 0 FP and 0 FN | **14 / 50** | 28.0% of corpus |
| **Micro Precision** | `TP / (TP + FP)` | **83.9%** | `151 / 180` (83.89%) |
| **Micro Recall** | `TP / (TP + FN)` | **85.3%** | `151 / 177` (85.31%) |
| **Micro F1** | Harmonic mean of Micro P & R | **84.6%** | 84.59% |
| **Macro Precision** | Mean of per-JD Precision (n=50) | **86.3%** | 86.27% |
| **Macro Recall** | Mean of per-JD Recall (n=50) | **84.6%** | 84.63% |
| **Macro F1** | Mean of per-JD F1 (n=50) | **83.3%** | 83.30% |
| **Optional Capture Rate** | `Optional Matches / Total Optional` | **40.0%** | `20 / 50` (tracked separately) |

## 4. Error Analysis (Measured Findings)

All **29 False Positives** fall into three mutually exclusive error patterns:

### 4.1 Out-of-Taxonomy Generic Soft Skills — 16 occurrences (55.2% of FPs)

- **Affected JDs (16):** JD001, JD003, JD008, JD011, JD013, JD015, JD019, JD023, JD025, JD026, JD027, JD030, JD031, JD039, JD040, JD046
- **Breakdown:** Leadership (7: JD003, JD011, JD015, JD025, JD026, JD030, JD040); Teamwork (3: JD001, JD019, JD039); Problem Solving (3: JD013, JD027, JD046); Communication (2: JD023, JD031); Time Management (1: JD008)
- **Evidence (JD001, Data Analyst Intern · Kite Learning):** Predicted `Teamwork` against description text: *"Good communication matters in this team."*
- **Evidence (JD003, Backend Developer Intern · Vayu Mobility):** Predicted `Leadership` against description text: *"You must be comfortable with Docker, REST APIs, PostgreSQL, Node.js and Git."*
- **Evidence (JD023, Backend Developer Intern · Pebble Health):** Predicted `Communication` against description text: *"Good communication matters in this team."*
- **Root Cause:** Open-vocabulary prediction without closed-taxonomy enforcement. Every job description includes the generic sentence "Good communication matters in this team," and the model emits unapproved soft-skill labels (Leadership, Teamwork, Problem Solving, Communication, Time Management) that are absent from skill-list.csv and excluded by Rule 5.
- **Recommended Improvement (Advisory):** Enforce closed-vocabulary decoding or a deterministic post-extraction filter against the 54 canonical skills in skill-list.csv, paired with boilerplate-sentence exclusion rules.

### 4.2 In-Taxonomy Unsupported Hallucinations (Company-Name Bias) — 12 occurrences (41.4% of FPs)

- **Affected JDs (12):** JD004, JD005, JD007, JD012, JD018, JD025, JD030, JD035, JD040, JD041, JD044, JD047
- **Breakdown:** SAP (4: JD004, JD040, JD044, JD047 — Orbit Logistics); Kubernetes (3: JD007, JD012, JD025 — Lumen Cloud Systems); Blockchain (3: JD018, JD030, JD035 — Kosha Fintech); Machine Learning (2: JD005, JD041 — Nimbus AI Labs)
- **Evidence (JD004, Content Writer Intern · Orbit Logistics):** Predicted `SAP` against description text: *"We need someone who knows Content Writing, Research and WordPress. Bonus if you have used SEO."*
- **Evidence (JD007, Finance Intern · Lumen Cloud Systems):** Predicted `Kubernetes` against description text: *"We need someone who knows Financial Modelling, Microsoft Excel, Accounting and GST. Bonus if you have used Tally."*
- **Evidence (JD030, HR Intern · Kosha Fintech):** Predicted `Blockchain` against description text: *"Required: Microsoft Excel, HR Operations and Recruiting. Interviewing is a plus, not a must."*
- **Evidence (JD005, Marketing Intern · Nimbus AI Labs):** Predicted `Machine Learning` against description text: *"We need someone who knows Canva, Email Marketing, Copywriting and Google Analytics. Bonus if you have used Social Media Marketing."*
- **Root Cause:** Entity-to-domain association bias: every single occurrence maps cleanly to a single company name ("Orbit Logistics" -> SAP, "Lumen Cloud Systems" -> Kubernetes, "Kosha Fintech" -> Blockchain, "Nimbus AI Labs" -> Machine Learning) despite zero textual mention of those skills in the role descriptions.
- **Recommended Improvement (Advisory):** Require extractive span grounding so each predicted taxonomy skill must link to an exact supporting substring in the requirements text, and mask or de-weight employer brand names prior to skill tagging.

### 4.3 Ambiguous Alias Handling — 1 occurrences (3.4% of FPs)

- **Affected JDs (1):** JD023
- **Breakdown:** API (1: JD023)
- **Evidence (JD023, Backend Developer Intern · Pebble Health):** Predicted `API` against description text: *"You will build and test the APIs behind the app. We need someone who knows Python, Docker, Node.js and REST APIs."*
- **Root Cause:** In JD023, the model predicted the overly broad tag "API" while the description explicitly required "REST APIs". Under Rule 4, "API" is not automatically equivalent to "REST APIs" and was retained as an unnormalized false positive (and "REST APIs" as a false negative) after explicit human review sign-off.
- **Recommended Improvement (Advisory):** Use taxonomy-aware entity linking that prioritizes longest exact canonical phrase matches ("REST APIs") over truncated umbrella tokens ("API"), while retaining human-review escalation for genuinely underspecified abbreviations.

### 4.4 Recall Gaps (False Negatives) — 26 missed required skills

26 required canonical skills were omitted across 21 JDs. Most frequently missed skills: Figma (2: JD016, JD046); Machine Learning (2: JD008, JD028); Microsoft Excel (2: JD009, JD049); PostgreSQL (2: JD013, JD043); REST APIs (2: JD023, JD043).

## 5. Per-Role Observations

| Role Title | JDs | TP | FP | FN | Opt | Precision | Recall | F1 |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Frontend Developer Intern | 5 | 17 | 1 | 2 | 1 | 94.4% | 89.5% | **91.9%** |
| Machine Learning Intern | 5 | 20 | 2 | 2 | 3 | 90.9% | 90.9% | **90.9%** |
| Data Analyst Intern | 5 | 18 | 4 | 1 | 1 | 81.8% | 94.7% | **87.8%** |
| Content Writer Intern | 5 | 13 | 2 | 2 | 3 | 86.7% | 86.7% | **86.7%** |
| Finance Intern | 5 | 16 | 3 | 2 | 1 | 84.2% | 88.9% | **86.5%** |
| UI/UX Design Intern | 5 | 14 | 2 | 3 | 1 | 87.5% | 82.4% | **84.8%** |
| Marketing Intern | 5 | 16 | 5 | 2 | 2 | 76.2% | 88.9% | **82.1%** |
| HR Intern | 5 | 13 | 4 | 2 | 2 | 76.5% | 86.7% | **81.3%** |
| Backend Developer Intern | 5 | 14 | 4 | 5 | 2 | 77.8% | 73.7% | **75.7%** |
| Customer Support Intern | 5 | 10 | 2 | 5 | 4 | 83.3% | 66.7% | **74.1%** |

- **Top Performing Roles:** **Frontend Developer Intern** (91.9% F1) and **Machine Learning Intern** (90.9% F1) achieved strong precision and recall.
- **Lowest Recall & F1:** **Customer Support Intern** recorded the lowest F1 (74.1%) and lowest recall (66.7%, 5 FN) while simultaneously capturing 4/5 optional skills (Customer Support Intern).
- **Lowest Precision:** **Marketing Intern** (76.2% precision, 5 FP) was heavily affected by company-name hallucinations and generic soft-skill tags.

## 6. Limitations

- **Synthetic Corpus & Sample Size:** The dataset contains 50 synthetic, structurally uniform internship descriptions (5 per role). Per-role metrics have small denominators (15–22 required skills per role) and should be treated as diagnostic rather than statistically generalizable.
- **Single Optional Skill Structure:** Every description includes exactly one optional skill sentence, simplifying optional-skill boundary detection compared to unstructured real-world postings.
- **Alias Policy Sensitivity:** 17 alias predictions (16 unconditional Rule 4 normalizations + 1 signed-off contextual mapping in JD045) were normalized prior to scoring; raw unnormalized evaluation would materially reduce measured precision and recall.
- **Single-Reviewer Sign-Off:** Ground-truth establishment and ambiguous-case sign-off reflect a single audit workflow without multi-annotator inter-rater agreement (e.g., Cohen’s kappa).

## 7. Recommendations & Conclusion

*(Note: The items below are evidence-based engineering recommendations derived from measured error patterns and are distinct from the measured evaluation metrics above.)*

1. **Enforce Closed-Taxonomy Output Constraints:** Restricting predictions to the 54-skill canonical vocabulary eliminates all 16 out-of-taxonomy soft-skill false positives (55.2% of total FPs) with zero recall loss.
2. **Require Verbatim Span Grounding & De-Bias Employer Names:** Requiring an exact supporting text span per predicted skill and masking company-name tokens addresses the 12 company-induced hallucinations (41.4% of total FPs: SAP, Kubernetes, Blockchain, Machine Learning).
3. **Add Taxonomy-Aware Alias Disambiguation:** Preferring full canonical phrase matches (`REST APIs`) over generic abbreviations (`API`) resolves the remaining ambiguous-alias error in `JD023` while preserving human-review escalation for truly ambiguous terms.
4. **Separate Required vs. Optional Qualifiers During Extraction:** Model predictions captured 40.0% of optional skills without distinguishing them from mandatory requirements; adding modality classification (required vs. optional) will prevent optional leakage in downstream candidate matching.

**Conclusion:** At **84.6% Micro F1** (83.9% Precision, 85.3% Recall; 83.3% Macro F1), the evaluated skill-extraction model captures most explicitly stated technical requirements but suffers concentrated precision losses from unconstrained soft-skill generation and company-name hallucinations. Eliminating those two systematic failure modes alone addresses **28 of 29 False Positives (96.6%)**.
