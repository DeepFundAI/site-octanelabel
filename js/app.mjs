// Main Workbench Controller for OctaneLabel Local v1.0.1 (Zero Inline Styles, CSP connect-src 'none')
import { APP_VERSION, STATUTORY_COPY } from './cfr306-constants.mjs';
import { evaluateFuelLabel } from './cfr306-rules.mjs';
import { generateMultiUpSheetPdf, generateSingleLabelPdf } from './cmyk-pdf-writer.mjs';
import { generateLabelR12Dxf } from './dxf-writer.mjs';
import {
  downloadDxfFile, downloadJsonFile, downloadPdfBytes, downloadSvgFile, mountSvgSafely, sanitizeFilename, wireAboutModal
} from './export-utils.mjs';
import { clonePreset, createBlankState, parseImportedOctaneJson, PRESETS } from './presets.mjs';
import { renderLabelSvg } from './svg-renderer.mjs';

const state = clonePreset('e85_flex');
const $ = (id) => document.getElementById(id);

const FIELD_BINDINGS = [
  ['fuel-type', 'fuelType', 'select'],
  ['octane-rating', 'octaneRating', 'text'],
  ['ethanol-pct', 'ethanolPct', 'text'],
  ['ethanol-style', 'ethanolStyle', 'select'],
  ['biodiesel-pct', 'biodieselPct', 'text'],
  ['blend-header-style', 'blendHeaderStyle', 'select'],
  ['custom-fuel-name', 'customFuelName', 'text'],
  ['comp1-name', 'comp1Name', 'text'],
  ['comp1-pct', 'comp1Pct', 'text'],
  ['comp2-name', 'comp2Name', 'text'],
  ['comp2-pct', 'comp2Pct', 'text'],
  ['nonliquid-mode', 'nonliquidMode', 'select'],
  ['include-bleed', 'includeBleed', 'check'],
  ['include-cutline', 'includeCutline', 'check']
];

let lastEval = null;
let activePresetId = 'e85_flex';

function setStatus(msg) {
  const el = $('export-status');
  if (el) el.textContent = msg;
}

function buildPresetButtons() {
  const bar = $('preset-bar');
  if (!bar) return;
  if (bar.querySelectorAll('[data-preset]').length === 0) {
    bar.replaceChildren();
    for (const p of Object.values(PRESETS)) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-sm';
      btn.dataset.preset = p.id;
      btn.textContent = p.label;
      bar.appendChild(btn);
    }
  }
  bar.querySelectorAll('[data-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.preset;
      if (!PRESETS[id]) return;
      activePresetId = id;
      Object.assign(state, createBlankState(), clonePreset(id));
      hydrateFormFromState();
      renderAll();
      setStatus(`Loaded preset: ${PRESETS[id].label}`);
    });
  });
}

function syncSectionVisibility() {
  const ft = state.fuelType;
  document.querySelectorAll('[data-section]').forEach((el) => {
    const tokens = String(el.dataset.section || '').split(/[\s,]+/).filter(Boolean);
    let visible = tokens.includes(ft);
    if (visible && tokens.includes('alt_liquid_2') && !tokens.includes('alt_liquid_1') && ft === 'non_liquid') {
      visible = state.nonliquidMode === 'dual';
    }
    el.classList.toggle('hidden', !visible);
  });
  document.querySelectorAll('[data-preset]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.preset === activePresetId);
  });
  const styleSel = $('blend-header-style');
  if (styleSel && (ft === 'biodiesel' || ft === 'biomass_diesel')) {
    const pctNum = /^\d+$/.test(String(state.biodieselPct || '').trim()) ? Number(String(state.biodieselPct).trim()) : NaN;
    const isGt20 = Number.isFinite(pctNum) && pctNum > 20;
    const genOpt = styleSel.querySelector('option[value="generic"]');
    if (genOpt) genOpt.disabled = isGt20;
  }
}

function hydrateFormFromState() {
  for (const [id, key, kind] of FIELD_BINDINGS) {
    const el = $(id);
    if (!el) continue;
    if (kind === 'check') el.checked = Boolean(state[key]);
    else el.value = state[key] ?? '';
  }
  syncSectionVisibility();
}

function renderSpecSummary(ev) {
  const box = $('spec-summary');
  if (!box) return;
  box.replaceChildren();
  const items = [
    ['Governing Rule', ev.cfr || 'Invalid Modality'],
    ['Statutory Trim & Imposition', ev.trimSummary || 'Blocked'],
    ['CMYK Ink & Spot Reference', ev.pmsSummary || 'Blocked'],
    ['Zero-Extra-Marks Gate', '16 CFR §306.12(d) / §309.17(d) Clean']
  ];
  items.forEach(([label, val], idx) => {
    const div = document.createElement('div');
    div.className = 'spec-item';
    const strong = document.createElement('strong');
    strong.textContent = label;
    div.appendChild(strong);
    if (idx === 2 && ev.spec) {
      const sw = document.createElement('span');
      sw.className = `swatch swatch-${ev.spec.bgColor}`;
      div.appendChild(sw);
    }
    div.appendChild(document.createTextNode(val));
    box.appendChild(div);
  });
}

function renderValidationPanel(ev) {
  const panel = $('validation-panel');
  if (!panel) return;
  panel.replaceChildren();
  panel.className = `gate-box mb-10 ${ev.ok ? 'ok' : 'err'}`;
  const head = document.createElement('div');
  head.className = 'fw-700';
  head.textContent = ev.ok
    ? `COMPLIANT — ${ev.spec.label} passed fail-closed 16 CFR / 40 CFR checks (DeviceCMYK, 0 RGB, 100% Tz).`
    : `BLOCKED (${ev.errors.length} error${ev.errors.length > 1 ? 's' : ''}) — Fix flagged field(s) to unlock prepress export:`;
  panel.appendChild(head);

  if (ev.errors.length > 0) {
    const ul = document.createElement('ul');
    ul.className = 'gate-list';
    for (const e of ev.errors) {
      const li = document.createElement('li');
      li.textContent = `[${e.code}] ${e.message}`;
      ul.appendChild(li);
    }
    panel.appendChild(ul);
  }
  if (ev.advisories.length > 0) {
    const adv = document.createElement('div');
    adv.className = 'warn-box';
    adv.textContent = ev.advisories.map((a) => `[${a.code}] ${a.message}`).join(' | ');
    panel.appendChild(adv);
  }

  const badFields = new Set(ev.errors.map((e) => e.field));
  for (const [id, key] of FIELD_BINDINGS) {
    const el = $(id);
    if (el) el.classList.toggle('invalid', badFields.has(key));
  }
}

function renderAll() {
  syncSectionVisibility();
  const ev = evaluateFuelLabel(state);
  lastEval = ev;
  renderSpecSummary(ev);
  renderValidationPanel(ev);
  mountSvgSafely($('svg-preview'), renderLabelSvg(ev.layout));

  const disabled = !ev.ok;
  for (const id of ['btn-export-pdf-1up', 'btn-export-pdf-sheet', 'btn-export-svg', 'btn-export-dxf', 'btn-export-json']) {
    const btn = $(id);
    if (btn) btn.disabled = disabled;
  }
}

function fileSlug() {
  const ft = state.fuelType;
  const tag = ft === 'gasoline' ? `octane-${state.octaneRating}`
    : ft === 'ethanol_flex' ? `ethanol-${state.ethanolPct}`
    : ft === 'epa_e15' ? 'epa-e15'
    : (ft === 'biodiesel' || ft === 'biomass_diesel') ? `${ft}-${state.biodieselPct}`
    : `${ft}-${state.customFuelName || 'custom'}`;
  return sanitizeFilename(`octanelabel-${tag}`);
}

const MODE_DEFAULT_PRESET = {
  gasoline: 'octane_85_5',
  ethanol_flex: 'e85_flex',
  epa_e15: 'epa_e15',
  biodiesel: 'b20_biodiesel',
  biomass_diesel: 'r99_biomass',
  alt_liquid_1: 'm85_methanol',
  alt_liquid_2: 'alt_2comp_lpg',
  non_liquid: 'cng_309'
};

function wireEvents() {
  for (const [id, key, kind] of FIELD_BINDINGS) {
    const el = $(id);
    if (!el) continue;
    const evName = kind === 'text' ? 'input' : 'change';
    el.addEventListener(evName, () => {
      if (key === 'fuelType' && MODE_DEFAULT_PRESET[el.value]) {
        const keepBleed = state.includeBleed;
        const keepCut = state.includeCutline;
        activePresetId = MODE_DEFAULT_PRESET[el.value];
        Object.assign(state, createBlankState(), clonePreset(activePresetId));
        state.includeBleed = keepBleed;
        state.includeCutline = keepCut;
        hydrateFormFromState();
      } else {
        activePresetId = '';
        state[key] = kind === 'check' ? el.checked : el.value;
        if (key === 'biodieselPct' && (state.fuelType === 'biodiesel' || state.fuelType === 'biomass_diesel')) {
          const pctNum = /^\d+$/.test(String(state.biodieselPct || '').trim()) ? Number(String(state.biodieselPct).trim()) : NaN;
          if (Number.isFinite(pctNum) && pctNum > 20 && state.blendHeaderStyle === 'generic') {
            state.blendHeaderStyle = 'numbered';
            if ($('blend-header-style')) $('blend-header-style').value = 'numbered';
          }
        }
      }
      renderAll();
    });
  }

  const safeRun = (fn) => { try { fn(); } catch (err) { setStatus(`Export blocked: ${err.message}`); } };
  $('btn-export-pdf-1up')?.addEventListener('click', () => safeRun(() => {
    downloadPdfBytes(generateSingleLabelPdf(lastEval.layout), `${fileSlug()}-1to1-cmyk.pdf`);
    const bleedMsg = state.includeBleed ? '0.125" bleed + ISO TrimBox/BleedBox' : 'exact trim (TrimBox/BleedBox aligned)';
    setStatus(`Exported 1:1 DeviceCMYK PDF (${lastEval.spec.trim.wIn}" x ${lastEval.spec.trim.hIn}", ${bleedMsg}). ${STATUTORY_COPY.noExtraMarks}`);
  }));
  $('btn-export-pdf-sheet')?.addEventListener('click', () => safeRun(() => {
    downloadPdfBytes(generateMultiUpSheetPdf(lastEval.layout), `${fileSlug()}-${lastEval.spec.trim.multiUpCols * lastEval.spec.trim.multiUpRows}up-letter-cmyk.pdf`);
    const is8Up = lastEval.spec.trim.wPt <= 220;
    const sheetBleed = state.includeBleed
      ? (is8Up ? '1/16" (4.5 pt) safe press bleed for vertical gutter clearance' : '0.125" (9 pt) full bleed')
      : 'no bleed';
    setStatus(`Exported ${lastEval.spec.trim.multiUpLabel} DeviceCMYK Press Sheet PDF (${sheetBleed}, zero crop-mark overlap).`);
  }));
  $('btn-export-svg')?.addEventListener('click', () => safeRun(() => {
    downloadSvgFile(renderLabelSvg(lastEval.layout), `${fileSlug()}-cutline.svg`);
    setStatus('Exported 3-layer Vector SVG (bleed-layer / artwork-layer / cutline-layer).');
  }));
  $('btn-export-dxf')?.addEventListener('click', () => safeRun(() => {
    downloadDxfFile(generateLabelR12Dxf(lastEval.layout), `${fileSlug()}-r12-cutline.dxf`);
    setStatus('Exported AutoCAD R12 DXF (exact imperial inches, always emits CUTLINE + optional BLEED).');
  }));
  $('btn-export-json')?.addEventListener('click', () => safeRun(() => {
    downloadJsonFile({ format: 'octanelabel-local-v1', version: APP_VERSION, state }, `${fileSlug()}-state.json`);
    setStatus('Exported validated JSON state.');
  }));
  $('json-file-input')?.addEventListener('change', async (ev) => {
    const file = ev.target.files?.[0];
    ev.target.value = '';
    if (!file) return;
    try {
      const next = parseImportedOctaneJson(await file.text());
      activePresetId = '';
      Object.assign(state, createBlankState(), next);
      hydrateFormFromState();
      renderAll();
      setStatus(lastEval?.ok
        ? `Imported JSON state (${state.fuelType}) — passed compliance gates.`
        : `Imported JSON state (${state.fuelType}) — blocked by compliance errors; see audit panel.`);
    } catch (err) {
      setStatus(`Import JSON rejected: ${err.message}`);
    }
  });
  wireAboutModal();
}

buildPresetButtons();
hydrateFormFromState();
wireEvents();
renderAll();
