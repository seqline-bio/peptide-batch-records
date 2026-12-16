import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { csv, parseRecord, recordUrls, reportTests, statusAt, testsCsv, validate } from '../scripts/coa-index.mjs';

const schema = JSON.parse(await readFile(new URL('../schema/batch-record.schema.json', import.meta.url), 'utf8'));
const url = 'https://seqline.bio/coa/example-10mg-lot1';
const date = '2026-11-16';
const fixture = (ms = '401.91 Da neutral; 402.92 m/z [M+H]+', label = 'Molecular-weight reference') => `
<script type="application/ld+json">${JSON.stringify({ '@graph': [{
  '@type': 'DigitalDocument', identifier: 'LOT1', url: 'https://seqline.bio/coa/files/LOT1.pdf?v=1', dateModified: '2026-11-01',
}] })}</script>
<table><tr><th>Product</th><td>Example &amp; test</td></tr>
<tr><th>Specification</th><td>10 mg</td></tr>
<tr><th>Lot reference</th><td><strong>LOT1</strong></td></tr>
<tr><th>Tested</th><td><time>2026-10-01</time></td></tr>
<tr><th>Retest date</th><td><time>2027-10-01</time></td></tr></table>
<article class="coaResult"><span>HPLC purity (this lot)</span><strong>99.3%</strong></article>
<article class="coaResult"><span>${label}</span><strong>${ms}</strong></article>`;

test('reference ions do not become observed measurements or vial content', () => {
  const r = parseRecord(fixture(), url, date);
  assert.equal(r.ms_reference_mass_da, 401.91);
  assert.equal(r.ms_observed_mz, null);
  assert.equal(r.net_content_mg, null);
  assert.equal(r.product_name, 'Example & test');
  assert.equal(r.test_date, '2026-10-01');
  assert.equal(r.source_type, 'manufacturer-published');
  validate([r], schema, date);
});

test('blend masses retain original text without choosing one component', () => {
  const r = parseRecord(fixture('1420.51 Da; 889.21 Da; 340.62 Da'), url, date);
  assert.equal(r.ms_reference_mass_da, null);
  assert.equal(r.ms_reported_text, '1420.51 Da; 889.21 Da; 340.62 Da');
});

test('an explicitly observed MS peak can be transcribed', () => {
  const r = parseRecord(fixture('402.92 m/z [M+H]+', 'MS observed m/z'), url, date);
  assert.equal(r.ms_observed_mz, 402.92);
  assert.equal(r.ms_reference_mass_da, null);
});

test('changed page structures, mismatched lots and non-mg units fail closed', () => {
  assert.throws(() => parseRecord(fixture().replace('HPLC purity', 'Unknown metric'), url, date));
  assert.throws(() => parseRecord(fixture().replace('<strong>LOT1</strong>', 'LOT2'), url, date));
  assert.throws(() => parseRecord(fixture().replace('10 mg', '10 ml'), url, date));
});

test('retest status handles the boundary and stale snapshots', () => {
  assert.equal(statusAt(date, date), 'within_reported_retest_period');
  assert.equal(statusAt('2026-11-15', date), 'retest_due');
  assert.equal(statusAt(null, date), 'not_reported');
  const r = parseRecord(fixture(), url, date);
  assert.throws(() => validate([r], schema, '2028-01-01'), /Stale status/);
});

test('validation rejects duplicate lots, invalid dates, fabricated source classes and bounds', () => {
  const r = parseRecord(fixture(), url, date);
  assert.throws(() => validate([r, r], schema, date), /Duplicate lot/);
  assert.throws(() => validate([{ ...r, test_date: '2026-02-30' }], schema, date), /invalid date/);
  assert.throws(() => validate([{ ...r, source_type: 'independent-lab' }], schema, date), /invalid enum/);
  assert.throws(() => validate([{ ...r, hplc_peak_area_pct: 101 }], schema, date), /above maximum/);
});

test('CSV preserves quoting and missing values', () => {
  assert.equal(csv([{ name: 'A, "B"', result: null }]), 'name,result\n"A, ""B""",\n');
});

test('library discovery rejects duplicate and off-domain records', () => {
  const library = (urls) => `<script type="application/ld+json">${JSON.stringify({ '@type': 'CollectionPage', hasPart: urls.map((url) => ({ url })) })}</script>`;
  assert.deepEqual(recordUrls(library([url])), [url]);
  assert.throws(() => recordUrls(library([url, url])), /Duplicate/);
  assert.throws(() => recordUrls(library(['https://example.com/coa/lot'])), /origin/);
  assert.throws(() => recordUrls(library([url + '?v=1'])), /canonical record URL/);
});

const currentFixture = () => fixture('4732.17Da', 'MS molecular weight (this lot)')
  .replace('identifier":"LOT1"', 'identifier":"REPORT1-R"')
  .replace('<tr><th>Lot reference</th>', '<tr><th>Report number</th><td>REPORT1-R</td></tr><tr><th>Lot reference</th>')
  .replaceAll('<td>', '<td translate="no">')
  .replaceAll('<strong>', '<strong translate="no">')
  .replace('Retest date', 'Expiry date')
  + '<table><tr><th>Test item</th><th>Acceptance criteria</th><th>Reported result</th></tr><tr><th>Actual content</th><td>9–11 mg</td><td translate="no">10.23mg</td></tr></table>';

test('current report format separates report ID, lot, actual content and expiry', () => {
  const r = parseRecord(currentFixture(), url, date);
  assert.equal(r.record_type, 'manufacturer-lot');
  assert.equal(r.lot_id, 'LOT1');
  assert.equal(r.archive_id, null);
  assert.equal(r.report_number, 'REPORT1-R');
  assert.equal(r.labeled_amount_mg, 10);
  assert.equal(r.net_content_mg, 10.23);
  assert.equal(r.ms_reference_mass_da, 4732.17);
  assert.equal(r.retest_date, null);
  assert.equal(r.expiry_date, '2027-10-01');
  assert.equal(r.status, 'within_reported_expiry_period');
  validate([r], schema, date);
  assert.throws(() => parseRecord(currentFixture().replace('identifier":"REPORT1-R"', 'identifier":"OTHER"'), url, date), /identifier mismatch/);
  assert.throws(() => parseRecord(currentFixture().replace('10.23mg', '101%'), url, date), /Unrecognized actual content/);
});

test('historical archives preserve their visible ID, test rows and versioned PDF link', () => {
  const historicalUrl = 'https://seqline.bio/coa/example-10mg-archive1';
  const html = fixture('4732.17Da', 'MS molecular weight (this lot)')
    .replaceAll('LOT1', 'ARCHIVE1')
    .replace('Lot reference</th><td>', 'SeqLine archive ID</th><td data-coa-archive-id>')
    .replace('ARCHIVE1.pdf?v=1', 'ARCHIVE1.pdf')
    + '<a href="/coa/files/ARCHIVE1.pdf?v=2">Open full COA PDF</a>'
    + '<table><tr><th>Test item</th><th>Acceptance criteria</th><th>Reported result</th></tr>'
    + '<tr><th>Content</th><td>90.0%–110.0%</td><td>99.1%</td></tr></table>';
  const r = parseRecord(html, historicalUrl, date);
  assert.equal(r.record_type, 'historical-archive');
  assert.equal(r.lot_id, null);
  assert.equal(r.archive_id, 'ARCHIVE1');
  assert.equal(r.report_number, null);
  assert.equal(r.net_content_mg, null);
  assert.equal(r.pdf_url, 'https://seqline.bio/coa/files/ARCHIVE1.pdf?v=2');
  assert.deepEqual(r.report_tests, [{ test_item: 'Content', acceptance_criteria: '90.0%–110.0%', reported_result: '99.1%' }]);
  const lot = parseRecord(currentFixture(), url, date);
  validate([lot, r], schema, date);
  assert(testsCsv([r]).includes('historical-archive,,ARCHIVE1,,Content,90.0%–110.0%,99.1%,,'));
  assert.throws(() => validate([{ ...r, lot_id: r.archive_id }], schema, date), /Invalid lot\/archive ID/);
  assert.throws(() => validate([r, r], schema, date), /Duplicate archive ID/);
  assert.throws(() => parseRecord(html.replace(' data-coa-archive-id', ''), historicalUrl, date), /lot\/archive facts/);
  assert.throws(() => parseRecord(html.replace('Acceptance criteria', 'Changed label'), historicalUrl, date), /Missing reported-results table/);
});

test('expiry and retest states remain distinct, including boundary and dual dates', () => {
  assert.equal(statusAt(null, date, date), 'within_reported_expiry_period');
  assert.equal(statusAt(null, date, '2026-11-15'), 'expired');
  assert.equal(statusAt('2027-10-01', date, '2026-11-15'), 'expired');
  assert.equal(statusAt('2026-11-15', date, '2027-10-01'), 'retest_due');
  const r = parseRecord(currentFixture(), url, date);
  assert.throws(() => validate([r], schema, '2028-01-01'), /Stale status/);
});

test('test table preserves exact criteria, units, entities and unprovided criteria', () => {
  const html = currentFixture().replace('</table>', '<tr><th>Standard</th><td>Corporate Standard</td></tr></table>')
    + '<table><tr><th>Unrelated</th><td>Not a test</td></tr></table>';
  const r = parseRecord(html, url, date);
  assert.deepEqual(r.report_tests, [{ test_item: 'Actual content', acceptance_criteria: '9–11 mg', reported_result: '10.23mg' }]);
  assert.equal(r.standard, 'Corporate Standard');
  assert(testsCsv([r]).includes('manufacturer-lot,LOT1,,REPORT1-R,Actual content,9–11 mg,10.23mg,Corporate Standard,'));
  assert(csv([r]).includes('""acceptance_criteria"":""9–11 mg""'));
  const table = '<table><tr><th>Test item</th><th>Acceptance criteria</th><th>Reported result</th></tr><tr><th>Total bacteria</th><td>&lt; 1 CFU/mg</td><td>Meets standards</td></tr><tr><th>Other</th><td>Not specified</td><td>ND</td></tr></table>';
  assert.equal(reportTests(table)[0].acceptance_criteria, '< 1 CFU/mg');
  assert.equal(reportTests(table)[1].acceptance_criteria, 'Not specified');
});

test('missing, malformed and duplicate test tables fail closed', () => {
  assert.throws(() => parseRecord(currentFixture().replace('Acceptance criteria', 'Unknown heading'), url, date), /Missing reported-results table/);
  assert.throws(() => reportTests('<table><tr><th>Test item</th><th>Acceptance criteria</th><th>Reported result</th></tr></table>'), /Empty/);
  const r = parseRecord(currentFixture(), url, date);
  assert.throws(() => validate([{...r, report_tests:[{...r.report_tests[0], acceptance_criteria:''}]}], schema, date), /empty or invalid/);
  assert.throws(() => validate([{...r, report_tests:[...r.report_tests,...r.report_tests]}], schema, date), /Duplicate test item/);
});

test('published COA and test totals match the data and the current release', async () => {
  const read = (path) => readFile(new URL('../' + path, import.meta.url), 'utf8');
  const records = JSON.parse(await read('data/coa-index.json'));
  const manifest = JSON.parse(await read('data/source-manifest.json'));
  const results = records.reduce((total, r) => total + r.report_tests.length, 0);
  assert.equal(manifest.record_count, records.length);
  assert.equal(manifest.test_row_count, results);
  const release = await read('CHANGELOG.md');
  assert.deepEqual(release.match(/^## COA snapshot .*$/gm), ['## COA snapshot ' + manifest.snapshot_updated]);
  for (const doc of [await read('README.md'), release]) {
    assert.ok(doc.includes('**' + records.length.toLocaleString('en-US') + ' certificates of analysis'));
    assert.ok(doc.includes('**' + results.toLocaleString('en-US') + ' test result rows**'));
  }
});
