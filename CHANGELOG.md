# Changelog

## COA snapshot 2026-12-04

- Exported 61 manufacturer-published records from https://seqline.bio/coa.
- 0 added; 61 refreshed; 0 removed.
- Added all 18 website test items per record: 1,098 rows preserving acceptance criteria and lot-specific results in JSON and data/coa-tests.csv.
- Added execution standard, manufacturer product name, CAS/composition, packaging and presentation revision.
- Synced revised molecular-weight values, PDF URLs and source dates; updated README examples and field definitions.
- Extended offline validation and live drift checks to cover the full test tables and both CSV exports.
- Checked record/PDF HTTP 200 responses; missing measurements remain null.

## COA snapshot 2026-11-27

- Exported 61 manufacturer-published records from https://seqline.bio/coa.
- 61 added; 0 refreshed; 53 removed.
- Replaced the previous lot snapshot with the current public library.
- Added separate report numbers and expiry dates; transcribed explicit manufacturer-reported actual content without inferring it from purity or label amounts.
- Updated the parser for attributed table cells and result values, retained legacy-format support, and added expiry/report-number regression tests.
- Updated README examples and field definitions to match the new reports and their stated evidence limitations.
- Checked record/PDF HTTP 200 responses; missing measurements remain null.

## COA snapshot 2026-11-16

- Added 53 manufacturer-published records from https://seqline.bio/coa.
- Confirmed all 53 official record URLs and 53 PDF URLs returned HTTP 200; PDF responses began with the PDF signature.
- Preserved website MS labels/results; left observed m/z and net content null when not explicitly available.
- Left the single reference-mass field null for blends listing multiple masses.
- Added CSV/JSON parity, schema constraints, duplicate-lot, retest-status and source-drift checks.

## 2026-11-16 — Documentation and index tooling

- Replaced completeness and endorsement language with manufacturer-published provenance.
- Added COA field definitions, HPLC/MS limitations and B2B verification checklist.
- Added a public website exporter, offline validation and scheduled drift checks.
