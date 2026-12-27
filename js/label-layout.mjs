// Pure Statutory Layout Geometry Builders for All 8 Fuel Modalities (OctaneLabel Local v1.0.1)
// Coordinates are local to trim box (0..trimW, 0..trimH), top-down in PostScript points (72 pt = 1 in)
import { FUEL_SPECS, STATUTORY_COPY } from './cfr306-constants.mjs';
import { fitFontSizeSingleLine, HELVETICA_CAP_RATIO, measureTextPt, wrapTextStrict } from './text-metrics.mjs';

function makeBase(fuelType) {
  const spec = FUEL_SPECS[fuelType];
  const { wPt, hPt } = spec.trim;
  return {
    fuelType,
    cfr: spec.cfr,
    trimW: wPt,
    trimH: hPt,
    trimWIn: spec.trim.wIn,
    trimHIn: spec.trim.hIn,
    bgColor: spec.bgColor,
    rects: [],
    polygons: [],
    lines: [],
    texts: [],
    rotatedTexts: [],
    errors: [],
    advisories: []
  };
}

function addOuterBorder(lay) {
  lay.rects.push({ x: 1.8, y: 1.8, w: lay.trimW - 3.6, h: lay.trimH - 3.6, fill: '', stroke: 'black', sw: 3.6 });
}

function addTopBand(lay, bandH = 72) {
  lay.rects.push({ x: 1.8, y: 1.8, w: lay.trimW - 3.6, h: bandH - 1.8, fill: 'black', stroke: '', sw: 0 });
}

export function buildGasolineLayout(numText) {
  const lay = makeBase('gasoline');
  addOuterBorder(lay);
  lay.texts.push({ x: 108, y: 26, text: STATUTORY_COPY.gasolineHeader1, fs: 12, bold: true, color: 'black', align: 'center' });
  lay.texts.push({ x: 108, y: 43, text: STATUTORY_COPY.gasolineHeader2, fs: 10, bold: true, color: 'black', align: 'center' });
  lay.lines.push({ x1: 18, y1: 52, x2: 198, y2: 52, sw: 1.5, color: 'black' });
  const fit = fitFontSizeSingleLine(numText, 198, 96, 72, true);
  if (!fit.ok) {
    lay.errors.push({ code: 'TEXT_OVERFLOW', field: 'octaneRating', message: `Octane numeral "${numText}" overflows 3" label width at 100% Tz.` });
    return lay;
  }
  if (fit.fitted) {
    lay.advisories.push({ code: 'OCTANE_NUMERAL_AUTOFIT', message: `5-char half-integer octane "${numText}" auto-fitted to ${fit.fs} pt at 100% Tz to stay inside 3" trim.` });
  }
  const baseline = fit.fs >= 90 ? 148 : 140;
  lay.texts.push({ x: 108, y: baseline, text: numText, fs: fit.fs, bold: true, color: 'black', align: 'center' });
  return lay;
}

export function buildEthanolFlexLayout(pct, style) {
  const lay = makeBase('ethanol_flex');
  addTopBand(lay, 72);
  addOuterBorder(lay);
  if (style === 'range_51_83') {
    lay.texts.push({ x: 108, y: 29, text: '51%-83%', fs: 18, bold: true, color: 'orange', align: 'center' });
    lay.texts.push({ x: 108, y: 60, text: 'ETHANOL', fs: 24, bold: true, color: 'orange', align: 'center' });
  } else {
    const shownPct = style === 'round10' ? Math.round(pct / 10) * 10 : pct;
    if (style === 'round10' && shownPct <= 10) {
      lay.errors.push({ code: 'ETHANOL_ROUND10_BELOW_11', field: 'ethanolStyle', message: `Rounding ${pct}% ethanol to nearest 10% yields illegal "${shownPct}% ETHANOL". Use "exact" or EPA E15.` });
      return lay;
    }
    lay.texts.push({ x: 108, y: 46, text: `${shownPct}% ETHANOL`, fs: 24, bold: true, color: 'orange', align: 'center' });
  }
  const w1 = measureTextPt('USE ', 16, true);
  const w2 = measureTextPt('ONLY', 26, true);
  const w3 = measureTextPt(' IN', 16, true);
  const pad = 1.8;
  const totalW = w1 + w2 + w3 + pad * 2;
  const x0 = 108 - totalW / 2;
  const xOnly = x0 + w1 + pad;
  const xIn = xOnly + w2 + pad;
  lay.texts.push({ x: x0, y: 107, text: 'USE ', fs: 16, bold: true, color: 'black', align: 'left' });
  lay.texts.push({ x: xOnly, y: 107, text: 'ONLY', fs: 26, bold: true, color: 'black', align: 'left' });
  lay.texts.push({ x: xIn, y: 107, text: ' IN', fs: 16, bold: true, color: 'black', align: 'left' });
  lay.lines.push({ x1: xOnly, y1: 112.5, x2: xOnly + w2, y2: 112.5, sw: 2.4, color: 'black' });
  lay.texts.push({ x: 108, y: 138, text: STATUTORY_COPY.ethanolFlexLine2, fs: 16, bold: true, color: 'black', align: 'center' });
  lay.texts.push({ x: 108, y: 162, text: STATUTORY_COPY.ethanolFlexLine3, fs: 10, bold: true, color: 'black', align: 'center' });
  return lay;
}

export function buildEpaE15Layout() {
  const lay = makeBase('epa_e15');
  addTopBand(lay, 100);
  lay.polygons.push({ pts: [[1.8, 52], [52, 1.8], [82, 1.8], [1.8, 82]], fill: 'orange', stroke: '' });
  addOuterBorder(lay);
  const ribFs = 9.5;
  const ribW = measureTextPt(STATUTORY_COPY.epaE15Ribbon, ribFs, true);
  const ribCap = ribFs * HELVETICA_CAP_RATIO;
  const bx = 34.4 - (ribW / 2) * 0.7071 + (ribCap / 2) * 0.7071;
  const by = 34.4 + (ribW / 2) * 0.7071 + (ribCap / 2) * 0.7071;
  lay.rotatedTexts.push({ x: bx, y: by, angleDeg: 45, text: STATUTORY_COPY.epaE15Ribbon, fs: ribFs, bold: true, color: 'black' });
  lay.texts.push({ x: 173, y: 59, text: STATUTORY_COPY.epaE15Title, fs: 50, bold: true, color: 'orange', align: 'center' });
  lay.texts.push({ x: 173, y: 91, text: STATUTORY_COPY.epaE15Sub, fs: 14, bold: true, color: 'orange', align: 'center' });
  lay.texts.push({ x: 14, y: 118, text: STATUTORY_COPY.epaE15UseOnly, fs: 12, bold: true, color: 'black', align: 'left' });
  lay.texts.push({ x: 20, y: 136, text: STATUTORY_COPY.epaE15Bullet1, fs: 10.5, bold: true, color: 'black', align: 'left' });
  lay.texts.push({ x: 20, y: 152, text: STATUTORY_COPY.epaE15Bullet2, fs: 10.5, bold: true, color: 'black', align: 'left' });
  const wrapped = wrapTextStrict(STATUTORY_COPY.epaE15Prohibit, 233, 9.5, true);
  wrapped.lines.forEach((ln, i) => {
    lay.texts.push({ x: 14, y: 173 + i * 14, text: ln, fs: 9.5, bold: true, color: 'black', align: 'left' });
  });
  return lay;
}

export function buildDieselBlendLayout(fuelType, pct, headerStyle) {
  const lay = makeBase(fuelType);
  const isBio = fuelType === 'biodiesel';
  const hdrColor = isBio ? 'blue' : 'orange';
  addTopBand(lay, 72);
  addOuterBorder(lay);
  let h1, h1Fs, h2, h2Fs, body, bodyFs, bodyLineH;
  if (isBio) {
    if (pct === 100) {
      h1 = 'B-100'; h1Fs = 24; h2 = 'BIODIESEL'; h2Fs = 22;
      body = STATUTORY_COPY.biodieselB100; bodyFs = 15; bodyLineH = 24;
    } else if (pct >= 21) {
      h1 = `B-${pct}`; h1Fs = 22; h2 = 'BIODIESEL BLEND'; h2Fs = 18;
      body = STATUTORY_COPY.dieselB21To99; bodyFs = 13; bodyLineH = 20;
    } else {
      h1 = headerStyle === 'generic' ? 'BIODIESEL' : `B${pct}`;
      h1Fs = 22;
      h2 = headerStyle === 'generic' ? 'BLEND' : 'BIODIESEL BLEND';
      h2Fs = headerStyle === 'generic' ? 22 : 18;
      body = STATUTORY_COPY.dieselB6To20; bodyFs = 11; bodyLineH = 17;
    }
  } else {
    if (pct === 100) {
      h1 = '100% BIOMASS-BASED'; h1Fs = 14.5; h2 = 'DIESEL'; h2Fs = 22;
      body = STATUTORY_COPY.biomassB100; bodyFs = 14; bodyLineH = 22;
    } else if (pct >= 21) {
      h1 = `${pct}% BIOMASS-BASED`; h1Fs = 15; h2 = 'DIESEL BLEND'; h2Fs = 18;
      body = STATUTORY_COPY.dieselB21To99; bodyFs = 13; bodyLineH = 20;
    } else {
      h1 = headerStyle === 'generic' ? 'BIOMASS-BASED' : `${pct}% BIOMASS-BASED`;
      h1Fs = headerStyle === 'generic' ? 17 : 15;
      h2 = 'DIESEL BLEND'; h2Fs = 18;
      body = STATUTORY_COPY.dieselB6To20; bodyFs = 11; bodyLineH = 17;
    }
  }
  lay.texts.push({ x: 108, y: 30, text: h1, fs: h1Fs, bold: true, color: hdrColor, align: 'center' });
  lay.texts.push({ x: 108, y: 57, text: h2, fs: h2Fs, bold: true, color: hdrColor, align: 'center' });
  const wrapped = wrapTextStrict(body, 192, bodyFs, true);
  const blockH = wrapped.lines.length * bodyLineH;
  const startY = Math.round(72 + (104 - blockH) / 2 + bodyFs * 0.9);
  wrapped.lines.forEach((ln, i) => {
    lay.texts.push({ x: 108, y: startY + i * bodyLineH, text: ln, fs: bodyFs, bold: true, color: 'black', align: 'center' });
  });
  return lay;
}

export function buildAltFuelLayout(fuelType, isDual, fuelName, comp1Name, comp1Pct, comp2Name, comp2Pct) {
  const lay = makeBase(fuelType);
  addTopBand(lay, 72);
  addOuterBorder(lay);
  const hdrText = fuelName.toUpperCase();
  const hFit = fitFontSizeSingleLine(hdrText, 192, 50, 16, true);
  if (!hFit.ok) {
    lay.errors.push({ code: 'TEXT_OVERFLOW', field: 'customFuelName', message: `Fuel name "${hdrText}" exceeds 3" header width even at 16 pt (100% Tz).` });
    return lay;
  }
  if (hFit.fitted) {
    lay.advisories.push({ code: 'HEADER_FONT_AUTOFIT', message: `Fuel name "${hdrText}" auto-fitted from 50 pt to ${hFit.fs} pt at 100% Tz to prevent clipping.` });
  }
  const hBase = Math.round(37 + hFit.fs * 0.36);
  lay.texts.push({ x: 108, y: hBase, text: hdrText, fs: hFit.fs, bold: true, color: 'orange', align: 'center' });

  if (!isDual) {
    const c1 = comp1Name.toUpperCase();
    const cFit = fitFontSizeSingleLine(c1, 192, 24, 14, true);
    if (!cFit.ok) {
      lay.errors.push({ code: 'TEXT_OVERFLOW', field: 'comp1Name', message: `Component "${c1}" exceeds 3" label width even at 14 pt (100% Tz).` });
      return lay;
    }
    lay.texts.push({ x: 108, y: 96, text: 'MINIMUM', fs: 24, bold: true, color: 'black', align: 'center' });
    lay.texts.push({ x: 108, y: 134, text: `${comp1Pct}%`, fs: 36, bold: true, color: 'black', align: 'center' });
    lay.texts.push({ x: 108, y: 165, text: c1, fs: cFit.fs, bold: true, color: 'black', align: 'center' });
  } else {
    const line2 = `${comp1Pct}% ${comp1Name.toUpperCase()}`;
    const line3 = `AND ${comp2Pct}% ${comp2Name.toUpperCase()}`;
    const f2 = fitFontSizeSingleLine(line2, 192, 24, 12, true);
    const f3 = fitFontSizeSingleLine(line3, 192, 24, 12, true);
    if (!f2.ok) lay.errors.push({ code: 'TEXT_OVERFLOW', field: 'comp1Name', message: `Line "${line2}" overflows 3" width even at 12 pt (100% Tz).` });
    if (!f3.ok) lay.errors.push({ code: 'TEXT_OVERFLOW', field: 'comp2Name', message: `Line "${line3}" overflows 3" width even at 12 pt (100% Tz).` });
    if (lay.errors.length > 0) return lay;
    lay.texts.push({ x: 108, y: 99, text: 'MINIMUM', fs: 24, bold: true, color: 'black', align: 'center' });
    lay.texts.push({ x: 108, y: 132, text: line2, fs: f2.fs, bold: true, color: 'black', align: 'center' });
    lay.texts.push({ x: 108, y: 164, text: line3, fs: f3.fs, bold: true, color: 'black', align: 'center' });
  }
  return lay;
}
