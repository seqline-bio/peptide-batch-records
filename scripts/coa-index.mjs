import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { isDeepStrictEqual } from 'node:util';

const root = new URL('../', import.meta.url);
const origin = 'https://seqline.bio';
const libraryUrl = `${origin}/coa`;
const day = () => new Date().toISOString().slice(0, 10);
const read = (path) => readFile(new URL(path, root), 'utf8');
const save = (path, value) => writeFile(new URL(path, root), value);
const json = (value) => JSON.stringify(value, null, 2) + '\n';
const decode = (value) => value.replace(/&amp;/g, '&').replace(/&quot;/g, '"')
  .replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));
const plain = (value) => decode(value.replace(/<[^>]+>/g, '')).trim();

export function reportTests(html) {
  const tables = [...html.matchAll(/<table\b[^>]*>([\s\S]*?)<\/table>/gi)]
    .map((match) => tableRows(match[1]));
  const table = tables.find((rows) => JSON.stringify(rows[0]) === JSON.stringify(['Test item', 'Acceptance criteria', 'Reported result']));
  if (!table) return [];
  assert(table.length > 1, 'Empty reported-results table');
  const items = new Set();
  return table.slice(1).map((row) => {
    assert(row.length === 3 && row.every(Boolean), 'Incomplete reported-results row');
    assert(!items.has(row[0]), `Duplicate test item: ${row[0]}`);
    items.add(row[0]);
    return { test_item: row[0], acceptance_criteria: row[1], reported_result: row[2] };
  });
}

export function documents(html) {
  return [...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)]
    .flatMap((match) => {
      const value = JSON.parse(match[1]);
      return Array.isArray(value) ? value : value['@graph'] || [value];
    });
}

export function recordUrls(html) {
  const collection = documents(html).find((v) => v['@type'] === 'CollectionPage');
  assert(Array.isArray(collection?.hasPart) && collection.hasPart.length, 'Missing library hasPart records');
  const urls = collection.hasPart.map((v) => v.url);
  assert.equal(new Set(urls).size, urls.length, 'Duplicate library URLs');
  urls.forEach(checkRecordUrl);
  return urls.sort();
}

function checkRecordUrl(value) {
  const url = new URL(value);
  assert.equal(url.origin, origin, 'Unexpected record origin');
  assert(/^\/coa\/[a-z0-9-]+$/.test(url.pathname), 'Unexpected record path');
  assert(!url.search && !url.hash, 'Expected canonical record URL');
}

function checkPdfUrl(value) {
  const url = new URL(value);
  assert(url.origin === origin && /^\/coa\/files\/[^/]+\.pdf$/.test(url.pathname) && !url.hash, 'Unexpected PDF URL');
  return url;
}

export function statusAt(retest, date, expiry = null) {
  if (expiry && expiry < date) return 'expired';
  if (retest && retest < date) return 'retest_due';
  if (expiry) return 'within_reported_expiry_period';
  return !retest ? 'not_reported' : retest < date ? 'retest_due' : 'within_reported_retest_period';
}

function tableRows(html) {
  return [...html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map((row) =>
    [...row[1].matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((cell) => plain(cell[1])));
}

export function parseRecord(html, url, date = day()) {
  checkRecordUrl(url);
  const graph = documents(html);
  const doc = graph.find((v) => v['@type'] === 'DigitalDocument');
  assert(doc?.identifier && doc.url, `Missing document metadata: ${url}`);
  const factsTable = html.match(/<table\b[^>]*class="[^"]*\bcoaFacts\b[^"]*"[^>]*>([\s\S]*?)<\/table>/i)
    || html.match(/<table\b[^>]*>([\s\S]*?)<\/table>/i);
  assert(factsTable, `Missing lot facts table: ${url}`);
  const facts = Object.fromEntries(tableRows(factsTable[1]).filter((row) => row.length === 2));
  const results = [...html.matchAll(/<article class="coaResult">\s*<span[^>]*>([\s\S]*?)<\/span>\s*<strong[^>]*>([\s\S]*?)<\/strong>/g)]
    .map((m) => [plain(m[1]), plain(m[2])]);
  const purity = results.find(([key]) => /HPLC purity/.test(key))?.[1];
  const ms = results.find(([key]) => /molecular.weight|\bMS\b/i.test(key));
  const lotId = facts['Lot reference'] || null;
  const archiveId = facts['SeqLine archive ID'] || null;
  const archiveMarker = /<td\b[^>]*\bdata-coa-archive-id(?=[\s=>])/i.test(factsTable[1]);
  assert(facts.Product && facts.Specification && Boolean(lotId) !== Boolean(archiveId) &&
    archiveMarker === Boolean(archiveId), `Missing or conflicting lot/archive facts: ${url}`);
  assert.equal(facts['Report number'] || lotId || archiveId, doc.identifier, `Lot/archive/report identifier mismatch: ${url}`);
  assert(/^\d+(?:\.\d+)?%$/.test(purity), `Unrecognized HPLC value: ${url}`);
  assert(ms, `Missing MS result: ${url}`);
  const amount = /^(\d+(?:\.\d+)?) mg$/.exec(facts.Specification);
  assert(amount, `Unsupported specification (do not infer mg from mL): ${url}`);
  const masses = [...ms[1].matchAll(/(?:^|\s)(\d+(?:\.\d+)?)\s*Da\b/g)];
  const mass = masses.length === 1 ? masses[0] : null;
  // A value labelled as a reference, including a reference ion, is never an observed peak.
  const observed = /observed/i.test(ms[0]) && !/reference/i.test(ms[0])
    ? /(?:^|\s)(\d+(?:\.\d+)?)\s*m\/z\b/.exec(ms[1]) : null;
  const canonicalPdf = checkPdfUrl(new URL(doc.url, url).href);
  const downloadPdf = [...html.matchAll(/<a\b[^>]*\bhref=["']([^"']+)["'][^>]*>/gi)]
    .map((match) => new URL(decode(match[1]), url))
    .find((link) => link.origin === canonicalPdf.origin && link.pathname === canonicalPdf.pathname && !link.hash);
  const contentRow = tableRows(html).find((row) => row[0] === 'Actual content');
  const contentText = contentRow?.at(-1);
  const content = contentText == null ? null : /^(\d+(?:\.\d+)?)\s*mg$/.exec(contentText);
  assert(contentText == null || content, `Unrecognized actual content: ${url}`);
  const tests = reportTests(html);
  assert(!(facts['Report number'] || archiveId) || tests.length, `Missing reported-results table: ${url}`);
  return {
    product_name: facts.Product,
    record_type: archiveId ? 'historical-archive' : 'manufacturer-lot',
    lot_id: lotId,
    archive_id: archiveId,
    report_number: facts['Report number'] || null,
    manufacturer_product_name: facts['Manufacturer product name'] || null,
    cas_or_composition: facts['CAS / composition'] || facts.CAS || null,
    packaging: facts.Packaging || null,
    standard: facts.Standard || null,
    presentation_revision: facts['Presentation revision'] || null,
    report_tests: tests,
    labeled_amount_mg: Number(amount[1]),
    net_content_mg: content ? Number(content[1]) : null,
    hplc_peak_area_pct: Number(purity.slice(0, -1)),
    ms_reference_mass_da: mass ? Number(mass[1]) : null,
    ms_observed_mz: observed ? Number(observed[1]) : null,
    ms_reported_label: ms[0],
    ms_reported_text: ms[1],
    manufacture_date: facts.Manufactured || null,
    test_date: facts.Tested || null,
    retest_date: facts['Retest date'] || null,
    expiry_date: facts['Expiry date'] || null,
    report_source: 'SeqLine Bio',
    source_type: 'manufacturer-published',
    official_record_url: url,
    pdf_url: (downloadPdf || canonicalPdf).href,
    source_updated_at: doc.dateModified || null,
    updated_at: date,
    status: statusAt(facts['Retest date'], date, facts['Expiry date']),
  };
}

export function csv(records) {
  const fields = Object.keys(records[0]);
  const cell = (v) => {
    if (v == null) return '';
    const value = typeof v === 'object' ? JSON.stringify(v) : String(v);
    return /[",\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
  };
  return [fields.join(','), ...records.map((r) => fields.map((f) => cell(r[f])).join(','))].join('\n') + '\n';
}

export function testsCsv(records) {
  return csv(records.flatMap((record) => record.report_tests.map((test) => ({
    record_type: record.record_type, lot_id: record.lot_id, archive_id: record.archive_id, report_number: record.report_number,
    ...test, standard: record.standard, official_record_url: record.official_record_url,
    pdf_url: record.pdf_url, updated_at: record.updated_at,
  }))));
}

async function get(url, pdf = false) {
  const response = await fetch(url, { signal: AbortSignal.timeout(45000), headers: { 'User-Agent': 'SeqLine-Public-COA-Index/1.0' } });
  assert.equal(response.status, 200, `${url}: HTTP ${response.status}`);
  assert.equal(new URL(response.url).origin, origin, `Unexpected redirect: ${url}`);
  if (pdf) {
    const reader = response.body.getReader();
    const { value } = await reader.read();
    await reader.cancel();
    assert(value && new TextDecoder().decode(value.slice(0, 5)) === '%PDF-', `Not a PDF: ${url}`);
    return;
  }
  assert(/text\/html/.test(response.headers.get('content-type') || ''), `Not HTML: ${url}`);
  return response.text();
}

async function liveRecords(date) {
  const urls = recordUrls(await get(libraryUrl));
  const records = [];
  // Four concurrent requests maximum; fail closed on missing or changed page structures.
  for (let offset = 0; offset < urls.length; offset += 4) {
    records.push(...await Promise.all(urls.slice(offset, offset + 4).map(async (url) => {
      const record = parseRecord(await get(url), url, date);
      await get(record.pdf_url, true);
      return record;
    })));
  }
  return records.sort((a, b) => a.official_record_url.localeCompare(b.official_record_url, 'en'));
}

export function validate(records, schema, date = day()) {
  assert(Array.isArray(records) && records.length, 'Empty index');
  const lots = new Set();
  const archives = new Set();
  const urls = new Set();
  for (const r of records) {
    assert.deepEqual(Object.keys(r).sort(), Object.keys(schema.properties).sort(), 'Unknown or missing fields');
    for (const [field, rule] of Object.entries(schema.properties)) {
      const value = r[field];
      const type = value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value;
      assert([rule.type].flat().includes(type), `${field}: invalid type`);
      if (value === null) continue;
      if (rule.enum) assert(rule.enum.includes(value), `${field}: invalid enum`);
      if (rule.minimum != null) assert(value >= rule.minimum, `${field}: below minimum`);
      if (rule.maximum != null) assert(value <= rule.maximum, `${field}: above maximum`);
      if (rule.minLength) assert(value.length >= rule.minLength, `${field}: empty`);
      if (rule.format === 'date') {
        assert(/^\d{4}-\d{2}-\d{2}$/.test(value) && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value, `${field}: invalid date`);
      }
      if (rule.format === 'uri') assert.equal(new URL(value).protocol, 'https:', `${field}: invalid HTTPS URL`);
      if (rule.type === 'array') {
        const items = new Set();
        for (const item of value) {
          assert.deepEqual(Object.keys(item).sort(), rule.items.required.slice().sort(), `${field}: invalid item fields`);
          for (const key of rule.items.required) assert(typeof item[key] === 'string' && item[key].trim(), `${field}.${key}: empty or invalid`);
          assert(!items.has(item.test_item), `Duplicate test item: ${item.test_item}`);
          items.add(item.test_item);
        }
      }
    }
    checkRecordUrl(r.official_record_url);
    checkPdfUrl(r.pdf_url);
    const historical = r.record_type === 'historical-archive';
    assert(historical ? r.lot_id === null && r.archive_id : r.archive_id === null && r.lot_id,
      `Invalid lot/archive ID for ${r.record_type}: ${r.official_record_url}`);
    const id = historical ? r.archive_id : r.lot_id;
    const identifiers = historical ? archives : lots;
    assert(!identifiers.has(id), `Duplicate ${historical ? 'archive ID' : 'lot'}: ${id}`);
    identifiers.add(id);
    assert(!urls.has(r.official_record_url), `Duplicate record URL: ${r.official_record_url}`);
    urls.add(r.official_record_url);
    assert(!(r.report_number || historical) || r.report_tests.length, `Missing report tests: ${id}`);
    assert.equal(r.status, statusAt(r.retest_date, date, r.expiry_date), `Stale status: ${id}; run npm run update`);
  }
}

function snapshotCounts(records) {
  return {
    record_count: records.length,
    manufacturer_lot_count: records.filter((record) => record.record_type === 'manufacturer-lot').length,
    historical_archive_count: records.filter((record) => record.record_type === 'historical-archive').length,
    test_row_count: records.reduce((count, record) => count + record.report_tests.length, 0),
  };
}

function currentRelease(manifest) {
  const count = manifest.record_count.toLocaleString('en-US');
  const rows = manifest.test_row_count.toLocaleString('en-US');
  const date = new Date(manifest.snapshot_updated).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  });
  const totals = `**${count} certificates of analysis (COAs) from the manufacturer** · **${rows} test result rows**`;
  const links = `[Search the official COA library](${libraryUrl}) · [Snapshot dated ${date}](data/source-manifest.json) · [Latest release](CHANGELOG.md)`;
  return {
    summary: `${totals}\n\n${links}`,
    changelog: `# Latest release

## COA snapshot ${manifest.snapshot_updated}

${totals}

[COA index (CSV)](data/coa-index.csv) · [Test results (CSV)](data/coa-tests.csv) · [Complete index (JSON)](data/coa-index.json)

See the [source manifest](data/source-manifest.json) for the export date and scope. Each report applies only to its named lot and listed tests.
`,
  };
}

function refreshOverview(readme, summary) {
  const section = /^(# [^\n]+\n\n)[\s\S]*?(?=\n\n\| File \|)/;
  assert(section.test(readme), 'Cannot locate the README snapshot summary');
  return readme.replace(section, (_, title) => title + summary);
}

async function main() {
  const mode = process.argv[2];
  assert(['update', 'check', 'live'].includes(mode), 'Use update, check, or live');
  const date = day();
  const schema = JSON.parse(await read('schema/batch-record.schema.json'));
  let old = [];
  try { old = JSON.parse(await read('data/coa-index.json')); } catch (error) { if (error.code !== 'ENOENT') throw error; }
  if (mode === 'check') {
    validate(old, schema, date);
    assert.equal(await read('data/coa-index.csv'), csv(old), 'CSV/JSON mismatch');
    assert.equal(await read('data/coa-tests.csv'), testsCsv(old), 'Test CSV/JSON mismatch');
    const manifest = JSON.parse(await read('data/source-manifest.json'));
    for (const [key, count] of Object.entries(snapshotCounts(old))) {
      assert.equal(manifest[key], count, `Manifest ${key} mismatch`);
    }
    const release = currentRelease(manifest);
    const readme = await read('README.md');
    assert.equal(readme, refreshOverview(readme, release.summary), 'Stale README snapshot');
    assert.equal(await read('CHANGELOG.md'), release.changelog, 'Expected only the current release');
    for (const file of ['README.md', 'docs/coa-field-dictionary.md', 'docs/how-to-read-hplc-ms.md']) {
      assert.doesNotMatch(await read(file), /<details\b|<summary\b|\barchive_id\b|historical-archive/i, file);
    }
    console.log(`Validated ${old.length} records, schema constraints, unique identifiers, status, CSV parity and changelog.`);
    return;
  }
  const records = await liveRecords(date);
  const previousByUrl = new Map(old.map((record) => [record.official_record_url, record]));
  for (const record of records) {
    const previous = previousByUrl.get(record.official_record_url);
    if (previous && isDeepStrictEqual({ record_type: 'manufacturer-lot', archive_id: null, ...previous, updated_at: date }, record)) {
      record.updated_at = previous.updated_at;
    }
  }
  validate(records, schema, date);
  if (mode === 'live') {
    assert.deepEqual(records, old, 'Website/index drift: review and run npm run update');
    console.log(`Matched ${records.length} live records; all record and PDF URLs returned HTTP 200.`);
    return;
  }
  if (JSON.stringify(old) === JSON.stringify(records)) { console.log('No data changes.'); return; }
  const manifest = {
    library_url: libraryUrl,
    snapshot_updated: date,
    ...snapshotCounts(records),
    scope: 'Public manufacturer COAs indexed by lot. A published record does not confirm stock or allocate a shipment lot. See the written order terms for the applicable lot and COA timing.',
  };
  const release = currentRelease(manifest);
  const readme = refreshOverview(await read('README.md'), release.summary);
  // The public release page describes only the exported dataset.
  await save('README.md', readme);
  await save('CHANGELOG.md', release.changelog);
  await save('data/coa-index.json', json(records));
  await save('data/coa-index.csv', csv(records));
  await save('data/coa-tests.csv', testsCsv(records));
  await save('data/source-manifest.json', json(manifest));
  console.log(`Updated ${records.length} records and CHANGELOG.md.`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  main().catch((error) => { console.error(error.message); process.exitCode = 1; });
}
