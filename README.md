# SeqLine Bio Peptide COA Index

**61 certificates of analysis (COAs) from the manufacturer** · **1,098 test result rows**

[Search the official COA library](https://seqline.bio/coa) · [Snapshot dated 15 December 2026](data/source-manifest.json) · [Latest release](CHANGELOG.md)

| File | What it contains |
| --- | --- |
| [COA index (CSV)](data/coa-index.csv) | One row per report, with the product, specification, manufacturer lot number and links to the official record and PDF. |
| [Test results (CSV)](data/coa-tests.csv) | One row per reported test, including the acceptance criterion and result as published. |
| [Complete index (JSON)](data/coa-index.json) | Each report and its test results together. See the [field dictionary](docs/coa-field-dictionary.md) and [record schema](schema/batch-record.schema.json). |

These reports contain manufacturer-published data. The index provides no independent laboratory verification. HPLC peak area alone cannot establish the amount per vial. [How to read HPLC and MS results](docs/how-to-read-hplc-ms.md)

## Match a COA to an order

- **Existing lot** — Before payment, match the proposed shipment lot and specification to its COA.
- **Made-to-order production, including OEM** — Agree in writing on release criteria and COA timing before payment. The manufacturer issues the COA after testing and provides it before dispatch.
- **On receipt** — Match the label to the shipment documents. Check each new lot against its own COA.

A public listing does not confirm stock. [Buyer checklist](checklists/peptide-supplier-verification.md) · [Order documentation guide](https://seqline.bio/current-batch-coa-before-payment) · [Quality policy](https://seqline.bio/quality)

## Check the data

Each report covers only the named lot and the tests listed. The published summaries omit chromatograms, spectra and laboratory signatures. [Independent testing guide](https://seqline.bio/independent-peptide-testing)

With Node.js 22 or newer, run `npm test` and `npm run check` to validate the exports. Use `npm run check:live` to compare them with the official library. After running `npm run update`, review the refreshed files before publishing.

## Reuse and corrections

[CC0 1.0](LICENSE) covers original repository text, code and metadata. Linked PDFs, logos and external content are excluded. Please cite the official record URL and snapshot date. To report a discrepancy, include the lot number and source URL. Send private details only through an [official contact](https://seqline.bio/about).

For research use only. Not for human or veterinary use.
