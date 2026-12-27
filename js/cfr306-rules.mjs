// Strict Fail-Closed Compliance Engine for US FTC 16 CFR §306.12 / §306.10 / §309.17 & EPA 40 CFR §1090.1510
// Zero bare-truthy fallbacks: every missing, malformed, out-of-range, or exempt input hard-blocks export
import {
  BLEND_HEADER_STYLES, CMYK_PALETTE, ETHANOL_STYLES, FIELD_LIMITS, FUEL_SPECS, FUEL_TYPES, NONLIQUID_MODES
} from './cfr306-constants.mjs';
import {
  buildAltFuelLayout, buildDieselBlendLayout, buildEpaE15Layout, buildEthanolFlexLayout, buildGasolineLayout
} from './label-layout.mjs';
import { findControlChars, findNonWinAnsiChars } from './winansi.mjs';

function parseStrictInt(raw, field, label) {
  if (typeof raw === 'boolean' || raw === null || raw === undefined || typeof raw === 'object') {
    return { ok: false, error: { code: 'INVALID_NUMBER', field, message: `${label} must be a whole-number string.` } };
  }
  const rawStr = String(raw);
  const ctrl = findControlChars(rawStr);
  if (ctrl.length > 0) {
    return { ok: false, error: { code: 'CONTROL_CHAR_NOT_ALLOWED', field, message: `${label} cannot contain control/newline characters (${ctrl.join(', ')}).` } };
  }
  const s = rawStr.trim();
  if (!s) return { ok: false, error: { code: 'MISSING_REQUIRED_FIELD', field, message: `${label} is required.` } };
  if (!/^\d+$/.test(s)) {
    return { ok: false, error: { code: 'INVALID_INTEGER', field, message: `${label} must be a strict whole integer (got "${s}").` } };
  }
  const n = Number(s);
  if (!Number.isSafeInteger(n)) return { ok: false, error: { code: 'INVALID_INTEGER', field, message: `${label} is out of safe range.` } };
  return { ok: true, value: n };
}

function parseStrictOctane(raw) {
  if (typeof raw === 'boolean' || raw === null || raw === undefined || typeof raw === 'object') {
    return { ok: false, error: { code: 'INVALID_NUMBER', field: 'octaneRating', message: 'Octane rating must be a numeric string.' } };
  }
  const rawStr = String(raw);
  const ctrl = findControlChars(rawStr);
  if (ctrl.length > 0) {
    return { ok: false, error: { code: 'CONTROL_CHAR_NOT_ALLOWED', field: 'octaneRating', message: `Octane rating cannot contain control/newline characters (${ctrl.join(', ')}).` } };
  }
  const s = rawStr.trim();
  if (!s) return { ok: false, error: { code: 'MISSING_REQUIRED_FIELD', field: 'octaneRating', message: 'Octane rating is required.' } };
  if (!/^\d+(?:\.\d+)?$/.test(s)) {
    return { ok: false, error: { code: 'INVALID_NUMBER', field: 'octaneRating', message: `Octane rating must be a positive decimal without scientific notation (got "${s}").` } };
  }
  if (!/^\d+(?:\.[05])?$/.test(s)) {
    return { ok: false, error: { code: 'INVALID_OCTANE_INCREMENT', field: 'octaneRating', message: `16 CFR §306.10(c) requires whole or .5 half-integer octane ratings (got "${s}").` } };
  }
  const v = Number(s);
  if (!Number.isFinite(v) || v < FIELD_LIMITS.minOctane || v > FIELD_LIMITS.maxOctane) {
    return { ok: false, error: { code: 'OCTANE_OUT_OF_RANGE', field: 'octaneRating', message: `Octane rating must be between ${FIELD_LIMITS.minOctane} and ${FIELD_LIMITS.maxOctane} (got "${s}").` } };
  }
  const normalized = Number.isInteger(v) ? String(v) : v.toFixed(1);
  return { ok: true, value: v, text: normalized };
}

function validateTextField(raw, field, label, maxLen, { toUpper = true } = {}) {
  if (typeof raw !== 'string') {
    return { ok: false, error: { code: 'MISSING_REQUIRED_FIELD', field, message: `${label} is required.` } };
  }
  const ctrl = findControlChars(raw);
  if (ctrl.length > 0) {
    return { ok: false, error: { code: 'CONTROL_CHAR_NOT_ALLOWED', field, message: `${label} must be a single line without control characters (${ctrl.join(', ')}).` } };
  }
  const trimmed = raw.trim();
  if (!trimmed) return { ok: false, error: { code: 'MISSING_REQUIRED_FIELD', field, message: `${label} is required.` } };
  // Validate against actual rendered uppercase form to prevent µ->Μ (non-WinAnsi) or ß->SS length expansion bypasses
  const rendered = toUpper ? trimmed.toUpperCase() : trimmed;
  if (rendered.length > maxLen) {
    return { ok: false, error: { code: 'FIELD_TOO_LONG', field, message: `${label} exceeds maximum rendered length of ${maxLen} characters (${rendered.length} after uppercase normalization).` } };
  }
  const bad = findNonWinAnsiChars(rendered);
  if (bad.length > 0) {
    return { ok: false, error: { code: 'NON_WINANSI_CHAR', field, message: `${label} contains non-WinAnsi characters in rendered uppercase form (${bad.join(' ')}).` } };
  }
  return { ok: true, value: rendered };
}

export function evaluateFuelLabel(rawState) {
  const st = rawState && typeof rawState === 'object' ? rawState : {};
  const fuelType = typeof st.fuelType === 'string' ? st.fuelType.trim() : '';
  if (!FUEL_TYPES.includes(fuelType)) {
    return {
      ok: false, fuelType, cfr: 'N/A', spec: null, layout: null,
      errors: [{ code: 'INVALID_FUEL_TYPE', field: 'fuelType', message: `Unsupported fuelType "${fuelType}". Must be one of: ${FUEL_TYPES.join(', ')}.` }],
      advisories: []
    };
  }
  const spec = FUEL_SPECS[fuelType];
  const errors = [];
  const advisories = [];
  let layout = null;

  if (fuelType === 'gasoline') {
    const oct = parseStrictOctane(st.octaneRating);
    if (!oct.ok) errors.push(oct.error);
    else layout = buildGasolineLayout(oct.text);
  } else if (fuelType === 'ethanol_flex') {
    const pct = parseStrictInt(st.ethanolPct, 'ethanolPct', 'Ethanol percentage');
    const style = typeof st.ethanolStyle === 'string' ? st.ethanolStyle.trim() : '';
    if (!ETHANOL_STYLES.includes(style)) {
      errors.push({ code: 'INVALID_ETHANOL_STYLE', field: 'ethanolStyle', message: `Invalid ethanolStyle "${style}". Expected: ${ETHANOL_STYLES.join(', ')}.` });
    }
    if (!pct.ok) errors.push(pct.error);
    else {
      if (pct.value <= 10) errors.push({ code: 'ETHANOL_BELOW_11_USE_GASOLINE', field: 'ethanolPct', message: 'Ethanol <=10% (E10) is regulated as gasoline under 16 CFR §306.12(a)(1). Switch to Gasoline Octane mode.' });
      else if (pct.value > 83) errors.push({ code: 'ETHANOL_ABOVE_83_USE_ALT_LIQUID', field: 'ethanolPct', message: 'Ethanol >83% exceeds Ethanol Flex Fuel scope (16 CFR §306.12(a)(4)). Switch to Alternative Liquid Fuel (1-Component).' });
      else if (style === 'range_51_83' && pct.value <= 50) {
        errors.push({ code: 'ETHANOL_RANGE_REQUIRES_GT_50', field: 'ethanolStyle', message: 'The "51%-83% ETHANOL" range header is only permitted when ethanol content exceeds 50% (16 CFR §306.12(a)(4)(ii)).' });
      } else if (style === 'round10' && Math.round(pct.value / 10) * 10 <= 10) {
        errors.push({ code: 'ETHANOL_ROUND10_BELOW_11', field: 'ethanolStyle', message: `Rounding ${pct.value}% ethanol to the nearest 10% would illegally print "10% ETHANOL" on an Ethanol Flex Fuel label (16 CFR §306.12(a)(4)). Switch to "exact" percentage or use the EPA E15 modality.` });
      }
      if (pct.value > 10 && pct.value <= 15) {
        advisories.push({ code: 'E15_EPA_EXEMPTION_ADVISORY', message: 'Per 16 CFR §306.10(a), dispensers bearing the EPA 40 CFR §1090.1510 E15 label are exempt from duplicate FTC Ethanol Flex labeling.' });
      }
    }
    if (errors.length === 0) layout = buildEthanolFlexLayout(pct.value, style);
  } else if (fuelType === 'epa_e15') {
    layout = buildEpaE15Layout();
    advisories.push({ code: 'EPA_E15_FTC_EXEMPTION', message: 'EPA 40 CFR §1090.1510 label (3.625" x 3.125") satisfies E15 labeling and exempts duplicate FTC label under 16 CFR §306.10(a).' });
  } else if (fuelType === 'biodiesel' || fuelType === 'biomass_diesel') {
    const pct = parseStrictInt(st.biodieselPct, 'biodieselPct', fuelType === 'biodiesel' ? 'Biodiesel percentage' : 'Biomass-based diesel percentage');
    const hStyle = typeof st.blendHeaderStyle === 'string' ? st.blendHeaderStyle.trim() : '';
    if (!BLEND_HEADER_STYLES.includes(hStyle)) {
      errors.push({ code: 'INVALID_BLEND_HEADER_STYLE', field: 'blendHeaderStyle', message: `Invalid blendHeaderStyle "${hStyle}". Expected: ${BLEND_HEADER_STYLES.join(', ')}.` });
    }
    if (!pct.ok) errors.push(pct.error);
    else if (pct.value <= 5) {
      errors.push({ code: 'EXEMPT_BELOW_5_PERCENT', field: 'biodieselPct', message: `Blends <=5% (B${pct.value}) are exempt from FTC 16 CFR §306.12 pump labeling.` });
    } else if (pct.value > 100) {
      errors.push({ code: 'PCT_OUT_OF_RANGE', field: 'biodieselPct', message: `Blend percentage cannot exceed 100% (got ${pct.value}%).` });
    } else {
      if (pct.value > 20 && hStyle === 'generic') {
        errors.push({ code: 'GENERIC_HEADER_ONLY_6_TO_20', field: 'blendHeaderStyle', message: `Generic blend header is only permitted for 6%-20% blends (16 CFR §306.12(a)(5)-(6)). Blends above 20% (${pct.value}%) require the "numbered" exact-percentage header.` });
      }
    }
    if (errors.length === 0) layout = buildDieselBlendLayout(fuelType, pct.value, hStyle);
  } else {
    const isNonLiq = fuelType === 'non_liquid';
    const nlMode = isNonLiq ? (typeof st.nonliquidMode === 'string' ? st.nonliquidMode.trim() : '') : '';
    if (isNonLiq && !NONLIQUID_MODES.includes(nlMode)) {
      errors.push({ code: 'INVALID_NONLIQUID_MODE', field: 'nonliquidMode', message: `Invalid nonliquidMode "${nlMode}". Expected: single or dual.` });
    }
    const isDual = fuelType === 'alt_liquid_2' || (isNonLiq && nlMode === 'dual');
    const fName = validateTextField(st.customFuelName, 'customFuelName', 'Fuel name', FIELD_LIMITS.fuelName);
    const c1Name = validateTextField(st.comp1Name, 'comp1Name', 'Primary component name', FIELD_LIMITS.componentName);
    const c1Pct = parseStrictInt(st.comp1Pct, 'comp1Pct', 'Primary component %');
    if (!fName.ok) errors.push(fName.error);
    if (!c1Name.ok) errors.push(c1Name.error);
    if (!c1Pct.ok) errors.push(c1Pct.error);
    else if (c1Pct.value < 1 || c1Pct.value > 100) {
      errors.push({ code: 'PCT_OUT_OF_RANGE', field: 'comp1Pct', message: `Primary component % must be 1..100 (got ${c1Pct.value}).` });
    }
    let c2Name = { ok: true, value: '' };
    let c2Pct = { ok: true, value: 0 };
    if (isDual) {
      c2Name = validateTextField(st.comp2Name, 'comp2Name', 'Secondary component name', FIELD_LIMITS.componentName);
      c2Pct = parseStrictInt(st.comp2Pct, 'comp2Pct', 'Secondary component %');
      if (!c2Name.ok) errors.push(c2Name.error);
      if (!c2Pct.ok) errors.push(c2Pct.error);
      else if (c2Pct.value < 1 || c2Pct.value > 99) {
        errors.push({ code: 'PCT_OUT_OF_RANGE', field: 'comp2Pct', message: `Secondary component % must be 1..99 (got ${c2Pct.value}).` });
      }
      if (c1Name.ok && c2Name.ok && c1Name.value === c2Name.value) {
        errors.push({ code: 'DUPLICATE_COMPONENT_NAME', field: 'comp2Name', message: `Primary and secondary component names cannot be identical ("${c2Name.value}"). Specify two distinct principal components.` });
      }
      if (c1Pct.ok && c2Pct.ok && c1Pct.value + c2Pct.value > 100) {
        errors.push({ code: 'COMPONENT_SUM_EXCEEDS_100', field: 'comp2Pct', message: `Combined component percentages (${c1Pct.value}% + ${c2Pct.value}% = ${c1Pct.value + c2Pct.value}%) exceed 100%.` });
      }
    }
    if (errors.length === 0) {
      layout = buildAltFuelLayout(fuelType, isDual, fName.value, c1Name.value, c1Pct.value, c2Name.value, c2Pct.value);
    }
  }

  if (layout) {
    errors.push(...layout.errors);
    advisories.push(...layout.advisories);
    layout.includeBleed = Boolean(st.includeBleed);
    layout.includeCutline = Boolean(st.includeCutline);
  }
  const ok = errors.length === 0 && layout !== null;
  const bgInfo = CMYK_PALETTE[spec.bgColor];
  return {
    ok,
    fuelType,
    cfr: spec.cfr,
    spec,
    pmsSummary: `${bgInfo.pms} (${bgInfo.label}) + Process Black`,
    trimSummary: `${spec.trim.wIn}" x ${spec.trim.hIn}" (${spec.trim.wPt} x ${spec.trim.hPt} pt · ${spec.trim.multiUpLabel})`,
    layout: ok ? layout : null,
    errors,
    advisories
  };
}
