# COA field dictionary

A certificate of analysis (COA) is a report about an identified sample or batch. Review its issuer, methods, sample chain of custody and scope before relying on it. This index transcribes manufacturer-published web records; it does not certify analytical results.

| Field | Meaning and interpretation |
| --- | --- |
| `product_name` | Product name as published. Blends may contain multiple components; a name alone does not define composition. |
| `record_type` | `manufacturer-lot` identifies a report for a manufacturer lot. |
| `lot_id` | Manufacturer lot number. Match it to the COA, shipment documents and vial or carton label. |
| `report_number` | Separate report identifier when displayed by the publisher. Null when the record gives no separate report number. |
| `manufacturer_product_name` | Manufacturer's product name as shown in Lot facts, distinct from the public product name where applicable. |
| `cas_or_composition` | Published CAS or composition text. Preserved as text, including multiple blend components. |
| `packaging` | Published packaging description, not inferred from the nominal specification. |
| `standard` | Published execution standard, such as Corporate Standard. This is not a certification claim. |
| `presentation_revision` | Published presentation revision as text, or null when absent. Not inferred from the PDF filename. |
| `report_tests` | Ordered array of the full website test table. Each item contains `test_item`, `acceptance_criteria` and `reported_result` as published text. Units, ranges, comparator symbols, ND and qualitative results are preserved. No standards or pass/fail outcomes are invented. |
| `labeled_amount_mg` | Published nominal specification, such as 10 mg. Not an actual fill or peptide-content measurement. Do not convert mL to mg without evidence. |
| `net_content_mg` | Manufacturer-reported actual content in mg, transcribed only from an explicit Actual content result on the public page. Not calculated from HPLC purity, label amount or content percentage. The assay, sample basis and accuracy are not independently verified; request the method and reporting basis. Null when not published. |
| `hplc_peak_area_pct` | Reported HPLC peak area purity under the specified method. Detector response and integrated peaks define this result. Not mass fraction, net content, sterility, endotoxin clearance or biological potency. |
| `ms_reference_mass_da` | Da value shown in the website's molecular-weight field. The website does not consistently distinguish calculated/reference mass from deconvoluted measured mass, so this is a reference for comparison, not a newly verified mass measurement. Consult the report for mass convention and method. Null if no unambiguous single Da value is shown. |
| `ms_observed_mz` | Observed mass-to-charge ratio only when explicitly labeled observed. Never copy a theoretical/reference ion here or infer m/z from Da. Reference ions, where published, remain in the source text. Ion/adduct and charge state are needed to interpret m/z. |
| `ms_reported_label`, `ms_reported_text` | Original visible label and result text, preserving ambiguities, ion notation and blend-specific descriptions. These take precedence over assumptions about the numeric field. |
| `manufacture_date` | Published manufacturing date, if provided. Not a substitute for test date. |
| `test_date` | Test date stated on the public record. |
| `retest_date` | Published retest date. Passing it triggers review/retesting; do not automatically equate it with expiry. |
| `expiry_date` | Explicit published expiry date, kept separate from retest date. Null if the page only gives a retest date. No shelf life is inferred from manufacture or test dates. |
| `report_source` | Named report publisher: SeqLine Bio in this dataset. Not an independent reviewer. |
| `source_type` | `manufacturer-published` identifies the source of the report. Independent testing requires separate documentation of the laboratory, commissioning party and sample custody. |
| `official_record_url` | Specific official batch record page, not merely the library homepage. |
| `pdf_url` | Official report PDF URL, including any published version query. An external document, not licensed by this repository. |
| `source_updated_at` | Publisher's DigitalDocument `dateModified` in JSON-LD, if present. A source claim, not proof of a new test. |
| `updated_at` | UTC date this row was added or its exported fields changed. Unchanged rows retain their date after refresh. Not the COA issue date or live availability check. |
| `status` | Derived from published dates and current UTC date: `expired` if expiry has passed; otherwise `retest_due` if retest has passed; otherwise `within_reported_expiry_period` if expiry is given, `within_reported_retest_period` if only retest is given, or `not_reported`. A date equal to today has not yet passed. No independent quality acceptance or stock status is implied. |

## Representation and missing values

Use `lot_id` to look up a manufacturer lot. The CSV index follows the same field and record order as the JSON export. Missing values appear as `null` in JSON and blank cells in CSV. The `report_tests` array is serialized as JSON in a quoted CSV cell. [Record schema](../schema/batch-record.schema.json)

The test CSV expands each test into one row with the record identifiers, report number, criterion, result, execution standard, source URLs and update date. Offline checks enforce parity between both CSV exports and JSON. [COA tests CSV](../data/coa-tests.csv)

Dates use `YYYY-MM-DD`. Mass is in daltons (Da), amounts in milligrams (mg), and purity in percent from 0 to 100. The m/z field is a mass-to-charge ratio.

Read the criteria and reported results on the corresponding record. The export preserves `Not specified`, `Not applicable` and other qualitative entries verbatim. Ask the manufacturer for its disposition before relying on a result outside the listed limits.

[Snapshot provenance](../data/source-manifest.json) gives the library URL, snapshot date and count. That date describes the export, not each laboratory measurement. Run the local check and refresh before relying on expiry or retest status. For existing lots, check the proposed lot and COA before payment. For made-to-order production, agree in writing on release criteria and COA timing before payment. Obtain the COA after testing and before dispatch. [Current-batch COA guide](https://seqline.bio/current-batch-coa-before-payment)

## Evidence boundaries

- HPLC peak area percentage does not establish the net amount in a vial. Water, salts, counterions, unobserved impurities and response differences can affect interpretation.
- Matching MS mass supports one aspect of identity. It cannot alone distinguish all sequence isomers, stereochemistry, modifications or mixtures, or establish full structure.
- A manufacturer-published COA is not an independent laboratory report. Buyer-commissioned testing needs documented sample identity, custody, methods and acceptance criteria.
- The web export does not extract every analytical result from the PDF. Review the complete report and request clarification when the summary is insufficient.
- Current manufacturer-confirmed presentations state that no chromatogram, spectrum or laboratory signature is supplied with the data. Publishing these values does not independently validate their assay methods or establish third-party laboratory testing.
