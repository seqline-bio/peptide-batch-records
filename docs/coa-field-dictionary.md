# COA field dictionary

A certificate of analysis (COA) is a report about an identified sample or batch. Review its issuer, methods, sample chain of custody and scope before relying on it. This index transcribes manufacturer-published web records; it does not certify analytical results.

| Field | Meaning and interpretation |
| --- | --- |
| `product_name` | Product name as published. Blends may contain multiple components; a name alone does not define composition. |
| `lot_id` | Manufacturer's batch identifier. Match it to quotation, PI, vial/carton labels, COA and delivery documents. It is not a test date. |
| `report_number` | Published report identifier, when available. New record JSON-LD uses this as the DigitalDocument identifier; it is distinct from the lot ID. Null for older pages without a separate report number. |
| `manufacturer_product_name` | Manufacturer's product name as shown in Lot facts, distinct from the public product name where applicable. |
| `cas_or_composition` | Published CAS or composition text. Preserved as text, including multiple blend components. |
| `packaging` | Published packaging description, not inferred from the nominal specification. |
| `standard` | Published execution standard, such as Corporate Standard. This is not a certification claim. |
| `presentation_revision` | Published presentation revision as text, or null when absent. Not inferred from the PDF filename. |
| `report_tests` | Ordered array of the full website test table. Each item contains `test_item`, `acceptance_criteria` and `reported_result` as published text. Units, ranges, comparator symbols, ND and qualitative results are preserved. No standards or pass/fail outcomes are invented. Older pages without this table use an empty array; current report-number pages must have a valid table. |
| `labeled_amount_mg` | Published nominal specification, such as 10 mg. Not an actual fill or peptide-content measurement. Do not convert mL to mg without evidence. |
| `net_content_mg` | Manufacturer-reported actual content in mg, transcribed only from an explicit Actual content result on the public page. Not calculated from HPLC purity, label amount or content percentage. The assay, sample basis and accuracy are not independently verified; request the method and reporting basis. Null when not published. |
| `hplc_peak_area_pct` | Reported HPLC peak area purity under the specified method. Detector response and integrated peaks define this result. Not mass fraction, net content, sterility, endotoxin clearance or biological potency. |
| `ms_reference_mass_da` | Da value shown in the website's molecular-weight field. The website does not consistently distinguish calculated/reference mass from deconvoluted measured mass, so this is a reference for comparison, not a newly verified mass measurement. Consult the report for mass convention and method. Null if no unambiguous single Da value is shown. |
| `ms_observed_mz` | Observed mass-to-charge ratio only when explicitly labeled observed. Never copy a theoretical/reference ion here or infer m/z from Da. Reference ions, where published, remain in the source text. Ion/adduct and charge state are needed to interpret m/z. |
| `ms_reported_label`, `ms_reported_text` | Original visible label and result text, preserving ambiguities, ion notation and blend-specific descriptions. These take precedence over assumptions about the numeric field. |
| `manufacture_date` | Published manufacturing date, if provided. Not a substitute for test date. |
| `test_date` | Published test date. Not inferred from lot ID or document creation timestamp. |
| `retest_date` | Published retest date. Passing it triggers review/retesting; do not automatically equate it with expiry. |
| `expiry_date` | Explicit published expiry date, kept separate from retest date. Null if the page only gives a retest date. No shelf life is inferred from manufacture or test dates. |
| `report_source` | Named report publisher: SeqLine Bio in this dataset. Not an independent reviewer. |
| `source_type` | `manufacturer-published` for these records. `independent-lab` or `customer-commissioned` requires supporting provenance, lab identity and commissioning/sample evidence, plus a reviewed schema change. A public PDF link alone is insufficient. |
| `official_record_url` | Specific official batch record page, not merely the library homepage. |
| `pdf_url` | Official report PDF URL, including any published version query. An external document, not licensed by this repository. |
| `source_updated_at` | Publisher's DigitalDocument `dateModified` in JSON-LD, if present. A source claim, not proof of a new test. |
| `updated_at` | UTC date this row was added or its exported fields changed. Unchanged rows retain their date after refresh. Not the COA issue date or live availability check. |
| `status` | Derived from published dates and current UTC date: `expired` if expiry has passed; otherwise `retest_due` if retest has passed; otherwise `within_reported_expiry_period` if expiry is given, `within_reported_retest_period` if only retest is given, or `not_reported`. A date equal to today has not yet passed. No independent quality acceptance or stock status is implied. |

## Representation and missing values

JSON is an array of records conforming individually to [the record schema](../schema/batch-record.schema.json). The index CSV uses identical fields and record order, with empty cells for missing values; `report_tests` is serialized as JSON in a quoted CSV cell. The separate [coa-tests.csv](../data/coa-tests.csv) expands each test into one row, with lot ID, report number, criterion, result, execution standard, source URLs and update date. Offline checks enforce parity between both CSV exports and JSON. Dates use `YYYY-MM-DD`. Mass is in daltons (Da), amounts in milligrams (mg), purity in percent from 0 to 100, and m/z is a mass-to-charge ratio, not Da.

Acceptance criteria follow the shared manufacturer specification; reported results are lot-specific. A published Not specified criterion means no criterion was supplied, and Not applicable remains distinct. Neither is converted to a numeric limit. Ask for the manufacturer's disposition before relying on a result outside the listed limits; this export makes no independent acceptance decision.

[Snapshot provenance](../data/source-manifest.json) gives the library URL, snapshot date and count. That date describes the export, not each laboratory measurement. An old snapshot can have stale expiry/retest status: run the local check and refresh before relying on it.

## Evidence boundaries

- HPLC peak area percentage does not establish the net amount in a vial. Water, salts, counterions, unobserved impurities and response differences can affect interpretation.
- Matching MS mass supports one aspect of identity. It cannot alone distinguish all sequence isomers, stereochemistry, modifications or mixtures, or establish full structure.
- A manufacturer-published COA is not an independent laboratory report. Buyer-commissioned testing needs documented sample identity, custody, methods and acceptance criteria.
- The web export does not extract every analytical result from the PDF. Review the complete report and request clarification when the summary is insufficient.
- Current manufacturer-confirmed presentations state that no chromatogram, spectrum or laboratory signature is supplied with the data. Publishing these values does not independently validate their assay methods or establish third-party laboratory testing.
