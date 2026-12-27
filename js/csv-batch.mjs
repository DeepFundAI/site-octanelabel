// Strict Zero-Dependency RFC-4180 Sign-Shop Batch CSV Parser & 13-Column Validator (<= 100 Rows)
import { FIELD_LIMITS } from './cfr306-constants.mjs';
import { evaluateFuelLabel } from './cfr306-rules.mjs';
import { createBlankState } from './presets.mjs';
import { findControlChars, findNonWinAnsiChars } from './winansi.mjs';

export const MAX_BATCH_ROWS = 100;

export const BATCH_CSV_HEADERS = [
  'row_id', 'fuel_type', 'octane_rating', 'ethanol_pct', 'ethanol_style',
  'biodiesel_pct', 'blend_header_style', 'fuel_name',
  'comp1_name', 'comp1_pct', 'comp2_name', 'comp2_pct', 'copies'
];
const ALLOWED_HEADERS = new Set(BATCH_CSV_HEADERS);

export function parseRfc4180Strict(csvText) {
  const clean = String(csvText ?? '').replace(/^\uFEFF/, '');
  if (!clean.trim()) return { ok: false, error: 'CSV input is empty.', rows: [] };
  const rows = [];
  let row = [], field = '', inQuotes = false, i = 0;

  while (i < clean.length) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') { field += '"'; i += 2; continue; }
        inQuotes = false;
        const next = clean[i + 1];
        if (next !== undefined && next !== ',' && next !== '\r' && next !== '\n') {
          return { ok: false, error: `Invalid character "${next}" immediately after closing quote on row ${rows.length + 1}.`, rows: [] };
        }
        i += 1; continue;
      }
      field += ch; i += 1; continue;
    }
    if (ch === '"') {
      if (field.length > 0) return { ok: false, error: `Unexpected quote inside unquoted field on row ${rows.length + 1}.`, rows: [] };
      inQuotes = true; i += 1; continue;
    }
    if (ch === ',') { row.push(field); field = ''; i += 1; continue; }
    if (ch === '\r' || ch === '\n') {
      row.push(field); field = '';
      if (row.some((c) => c.trim() !== '')) rows.push(row);
      row = [];
      if (ch === '\r' && clean[i + 1] === '\n') i += 2;
      else i += 1;
      continue;
    }
    field += ch; i += 1;
  }
  if (inQuotes) return { ok: false, error: 'Unclosed double-quoted CSV field.', rows: [] };
  row.push(field);
  if (row.some((c) => c.trim() !== '')) rows.push(row);
  return { ok: true, error: '', rows };
}

function checkUnexpected(rec, fields, fuelType, extraErrors) {
  for (const col of fields) {
    if (rec[col] !== '') {
      extraErrors.push({ code: 'UNEXPECTED_FIELD_FOR_MODE', field: col, message: `Column "${col}" must be blank for fuel_type "${fuelType}" (got "${rec[col]}").` });
    }
  }
}

export function evaluateBatchCsv(csvText) {
  const parsed = parseRfc4180Strict(csvText);
  if (!parsed.ok) return { ok: false, fatalError: parsed.error, results: [], totalCopies: 0 };
  if (parsed.rows.length < 2) return { ok: false, fatalError: 'CSV must contain a header row and at least 1 data row.', results: [], totalCopies: 0 };

  const headers = parsed.rows[0].map((h) => h.trim().toLowerCase());
  const seenHdr = new Set();
  const unknownHdrs = [];
  for (const h of headers) {
    if (!h) return { ok: false, fatalError: 'CSV contains an empty column header.', results: [], totalCopies: 0 };
    if (seenHdr.has(h)) return { ok: false, fatalError: `Duplicate CSV header "${h}" is prohibited.`, results: [], totalCopies: 0 };
    seenHdr.add(h);
    if (!ALLOWED_HEADERS.has(h)) unknownHdrs.push(h);
  }
  if (unknownHdrs.length > 0) {
    return { ok: false, fatalError: `Unknown CSV column header(s): ${unknownHdrs.join(', ')}. Expected exact 13-column template.`, results: [], totalCopies: 0 };
  }
  const missing = BATCH_CSV_HEADERS.filter((h) => !seenHdr.has(h));
  if (missing.length > 0) {
    return { ok: false, fatalError: `Missing required CSV header(s): ${missing.join(', ')}.`, results: [], totalCopies: 0 };
  }

  const dataRows = parsed.rows.slice(1);
  if (dataRows.length > MAX_BATCH_ROWS) {
    return { ok: false, fatalError: `Batch exceeds maximum limit (${dataRows.length} > ${MAX_BATCH_ROWS} rows). Split into chunks of <= 100 rows.`, results: [], totalCopies: 0 };
  }

  const results = [];
  const seenRowIds = new Map();
  let totalCopies = 0;

  for (let idx = 0; idx < dataRows.length; idx += 1) {
    const cells = dataRows[idx];
    const rowNum = idx + 2;
    if (cells.length !== headers.length) {
      results.push({
        rowNum, rowId: cells[0] || `Row-${rowNum}`, fuelType: '', copies: 0, ok: false,
        errors: [{ code: 'COLUMN_COUNT_MISMATCH', field: 'csv', message: `Row ${rowNum} has ${cells.length} columns; expected ${headers.length}.` }],
        advisories: [], evalResult: null, layout: null
      });
      continue;
    }

    const rawRec = {};
    const rec = {};
    for (let c = 0; c < headers.length; c += 1) {
      rawRec[headers[c]] = cells[c];
      rec[headers[c]] = cells[c].trim();
    }
    const extraErrors = [];

    const rowIdCtrl = findControlChars(rawRec.row_id);
    if (rowIdCtrl.length > 0) {
      extraErrors.push({ code: 'CONTROL_CHAR_NOT_ALLOWED', field: 'row_id', message: `row_id cannot contain control/newline characters (${rowIdCtrl.join(', ')}).` });
    }
    if (!rec.row_id) extraErrors.push({ code: 'MISSING_REQUIRED_FIELD', field: 'row_id', message: 'row_id is required.' });
    else {
      if (rec.row_id.length > FIELD_LIMITS.rowId) extraErrors.push({ code: 'FIELD_TOO_LONG', field: 'row_id', message: `row_id exceeds ${FIELD_LIMITS.rowId} chars.` });
      const badId = findNonWinAnsiChars(rec.row_id);
      if (badId.length > 0) extraErrors.push({ code: 'NON_WINANSI_CHAR', field: 'row_id', message: `row_id has non-WinAnsi chars (${badId.join(' ')}).` });
      const normRowId = rec.row_id.toLowerCase();
      if (seenRowIds.has(normRowId)) {
        extraErrors.push({ code: 'DUPLICATE_ROW_ID', field: 'row_id', message: `Duplicate row_id "${rec.row_id}" (case-insensitive match with row ${seenRowIds.get(normRowId)}). Every batch row must have a unique row_id.` });
      } else {
        seenRowIds.set(normRowId, rowNum);
      }
    }

    for (const metaCol of ['fuel_type', 'ethanol_style', 'blend_header_style', 'copies']) {
      const mc = findControlChars(rawRec[metaCol]);
      if (mc.length > 0) {
        extraErrors.push({ code: 'CONTROL_CHAR_NOT_ALLOWED', field: metaCol, message: `Column "${metaCol}" cannot contain control/newline characters (${mc.join(', ')}).` });
      }
    }

    let copies = 0;
    if (!/^\d+$/.test(rec.copies)) {
      extraErrors.push({ code: 'INVALID_COPIES', field: 'copies', message: `copies must be a whole integer 1..${FIELD_LIMITS.maxCopies} (got "${rec.copies}").` });
    } else {
      copies = Number(rec.copies);
      if (copies < 1 || copies > FIELD_LIMITS.maxCopies) {
        extraErrors.push({ code: 'INVALID_COPIES', field: 'copies', message: `copies must be between 1 and ${FIELD_LIMITS.maxCopies} (got ${copies}).` });
      }
    }

    const ft = rec.fuel_type;
    const st = createBlankState();
    st.fuelType = ft;
    st.octaneRating = rawRec.octane_rating;
    st.ethanolPct = rawRec.ethanol_pct;
    st.ethanolStyle = rec.ethanol_style;
    st.biodieselPct = rawRec.biodiesel_pct;
    st.blendHeaderStyle = rec.blend_header_style;
    st.customFuelName = rawRec.fuel_name;
    st.comp1Name = rawRec.comp1_name;
    st.comp1Pct = rawRec.comp1_pct;
    st.comp2Name = rawRec.comp2_name;
    st.comp2Pct = rawRec.comp2_pct;

    if (ft === 'gasoline') checkUnexpected(rec, ['ethanol_pct', 'ethanol_style', 'biodiesel_pct', 'blend_header_style', 'fuel_name', 'comp1_name', 'comp1_pct', 'comp2_name', 'comp2_pct'], ft, extraErrors);
    else if (ft === 'ethanol_flex') checkUnexpected(rec, ['octane_rating', 'biodiesel_pct', 'blend_header_style', 'fuel_name', 'comp1_name', 'comp1_pct', 'comp2_name', 'comp2_pct'], ft, extraErrors);
    else if (ft === 'epa_e15') {
      if (rec.ethanol_pct !== '' && rec.ethanol_pct !== '15') {
        extraErrors.push({ code: 'EPA_E15_PCT_MISMATCH', field: 'ethanol_pct', message: `epa_e15 ethanol_pct must be blank or "15" (got "${rec.ethanol_pct}").` });
      }
      checkUnexpected(rec, ['octane_rating', 'ethanol_style', 'biodiesel_pct', 'blend_header_style', 'fuel_name', 'comp1_name', 'comp1_pct', 'comp2_name', 'comp2_pct'], ft, extraErrors);
    } else if (ft === 'biodiesel' || ft === 'biomass_diesel') {
      checkUnexpected(rec, ['octane_rating', 'ethanol_pct', 'ethanol_style', 'fuel_name', 'comp1_name', 'comp1_pct', 'comp2_name', 'comp2_pct'], ft, extraErrors);
    } else if (ft === 'alt_liquid_1') {
      checkUnexpected(rec, ['octane_rating', 'ethanol_pct', 'ethanol_style', 'biodiesel_pct', 'blend_header_style', 'comp2_name', 'comp2_pct'], ft, extraErrors);
    } else if (ft === 'alt_liquid_2') {
      checkUnexpected(rec, ['octane_rating', 'ethanol_pct', 'ethanol_style', 'biodiesel_pct', 'blend_header_style'], ft, extraErrors);
    } else if (ft === 'non_liquid') {
      checkUnexpected(rec, ['octane_rating', 'ethanol_pct', 'ethanol_style', 'biodiesel_pct', 'blend_header_style'], ft, extraErrors);
      st.nonliquidMode = (rec.comp2_name !== '' || rec.comp2_pct !== '') ? 'dual' : 'single';
    }

    const ev = evaluateFuelLabel(st);
    const allErrors = [...extraErrors, ...ev.errors];
    const ok = allErrors.length === 0 && ev.ok;
    if (ok) totalCopies += copies;
    results.push({
      rowNum, rowId: rec.row_id || `Row-${rowNum}`, fuelType: ft, copies, ok,
      errors: allErrors, advisories: ev.advisories, evalResult: ev, layout: ok ? ev.layout : null
    });
  }

  return { ok: results.every((r) => r.ok), fatalError: '', results, totalCopies };
}

export function getSampleBatchCsv() {
  return [
    BATCH_CSV_HEADERS.join(','),
    'PUMP-01,ethanol_flex,,83,range_51_83,,,,,,,,4',
    'PUMP-02,epa_e15,,15,,,,,,,,,3',
    'PUMP-03,biodiesel,,,,20,numbered,,,,,,2',
    'PUMP-04,biomass_diesel,,,,99,numbered,,,,,,2',
    'PUMP-05,gasoline,85.5,,,,,,,,,,2',
    'PUMP-06,alt_liquid_1,,,,,,M-85,METHANOL,85,,,2',
    'PUMP-07,alt_liquid_2,,,,,,LPG,PROPANE,90,BUTANE,5,2',
    'PUMP-08,non_liquid,,,,,,CNG,METHANE,95,,,2'
  ].join('\n');
}
