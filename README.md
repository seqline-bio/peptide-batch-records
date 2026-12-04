# SeqLine Bio — Public COA Field Guide and Selected Batch Records

This repository provides selected manufacturer-published COA references,
field definitions, and B2B procurement checklists from SeqLine Bio.

These records are published by the manufacturer. They are not independent
laboratory endorsements, live inventory listings, or a substitute for the
current official COA record.

## Start here

- [COA field dictionary](docs/coa-field-dictionary.md): HPLC peak area, labeled amount, net content, molecular mass and m/z.
- [How to read HPLC and MS](docs/how-to-read-hplc-ms.md): evidence and limitations.
- [Peptide supplier verification checklist](checklists/peptide-supplier-verification.md): B2B checks before payment.
- Public batch metadata: [CSV](data/coa-index.csv), [JSON](data/coa-index.json), [record schema](schema/batch-record.schema.json) and [snapshot provenance](data/source-manifest.json).
- [Complete COA tests and acceptance criteria (CSV)](data/coa-tests.csv): one row per lot and test, including the published standard and result.

## Selected COA examples

Snapshot updated: 2026-12-04. These three examples illustrate the fields; the downloadable index contains 61 record pages linked in the public library at export time, with 18 test items per record (1,098 test rows).

| Product | Lot / official record | Labeled amount | HPLC peak area | Website mass / reference | Source |
| --- | --- | --- | --- | --- | --- |
| Retatrutide | [RT10-SLB261021A](https://seqline.bio/coa/retatrutide-10mg-rt10-slb261021a) | 10 mg | 99.27% | 4731.33 Da | Manufacturer-published record |
| Tirzepatide | [TR10-SLB261023A](https://seqline.bio/coa/tirzepatide-10mg-tr10-slb261023a) | 10 mg | 99.52% | 4813.45 Da | Manufacturer-published record |
| GHK-Cu | [CU50-SLB261018A](https://seqline.bio/coa/ghk-cu-50mg-cu50-slb261018a) | 50 mg | 99.49% | 401.92 Da | Manufacturer-published record |

Public COA available for each linked record. HPLC peak area percentage is **not net peptide content per vial**. Matching molecular mass alone does **not establish complete structure**. The labeled amount is a specification, not an independently verified fill measurement. Read the linked record and PDF for analytical context.

The current reports present manufacturer-confirmed data. The source states that no chromatogram, spectrum or laboratory signature is supplied with this data. Published actual-content values are transcribed as manufacturer claims, without independent verification of the assay or reporting basis. The website's molecular-weight values are retained as reported; observed m/z is not inferred.

The full test table preserves each published acceptance criterion and lot-specific result, including content limits, residual solvents, heavy metals, microbial limits, endotoxins, pH and identification. Criteria follow the shared manufacturer specification; results are specific to each lot. Values such as ND, Not applicable, Not specified and Meets standards remain verbatim. No additional pass/fail determination is made; ask the manufacturer for its disposition before relying on results outside listed limits.

## Data scope and maintenance

The index is a dated snapshot of publicly linked COA pages, not a guarantee of all historical batches, available stock, or current shipment allocation. Refer to [source-manifest.json](data/source-manifest.json) for the actual count and snapshot date. Missing measurements are null in JSON and blank in CSV; they are never inferred from lot numbers or nominal specifications.

All exported records use source_type = manufacturer-published. Independent-lab or customer-commissioned classifications require supporting evidence and a reviewed schema change.

Requires Node.js 22 or newer; no package installation is needed.

- npm test — parser and validation regression checks.
- npm run check — local constraints, CSV parity, dates and changelog.
- npm run check:live — compare website data and check record/PDF HTTP 200.
- npm run update — fetch public library and regenerate data plus changelog.

The exporter uses the public library and visible record fields/JSON-LD, without accessing private lab records. It validates the full collection before export. Review data and changelog changes together before committing. Scheduled GitHub Actions checks report drift and failures; they do not automatically publish updates. Report numbers and lot IDs are separate fields. Expiry dates are kept separately from retest dates: expired means the published expiry date has passed, while retest_due means the stated retest date has passed. Neither status is an independent quality assessment.

## Official sources

- [SeqLine Bio COA Library](https://seqline.bio/coa)
- [Official supplier verification and buyer checklist](https://seqline.bio/supplier-verification)
- [Official HPLC/MS explanation](https://seqline.bio/peptide-coa-hplc-ms-explained)
- [Independent testing arrangements](https://seqline.bio/independent-peptide-testing)
- [Quality policy](https://seqline.bio/quality)
- [Official website](https://seqline.bio/) · contact@seqline.bio · Guangzhou, China

For research use only. Not for human or veterinary use. Buyers are responsible for destination-market rules and qualified research procurement.

## Reuse and corrections

Original repository text, code and metadata are provided under [CC0 1.0](LICENSE). Linked COA PDFs, logos and external content are excluded. Cite the official URL, source and snapshot date when reusing metadata. Report discrepancies with the lot ID and source URL; do not include private customer, payment or shipment information in public issues.
