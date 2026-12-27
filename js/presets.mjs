// Presets & Strict Blank State / JSON Importer for OctaneLabel Local v1.0.1
import { BLEND_HEADER_STYLES, ETHANOL_STYLES, FUEL_TYPES, NONLIQUID_MODES } from './cfr306-constants.mjs';

export function createBlankState() {
  return {
    fuelType: 'ethanol_flex',
    octaneRating: '',
    ethanolPct: '',
    ethanolStyle: 'range_51_83',
    biodieselPct: '',
    blendHeaderStyle: 'numbered',
    customFuelName: '',
    comp1Name: '',
    comp1Pct: '',
    comp2Name: '',
    comp2Pct: '',
    nonliquidMode: 'single',
    includeBleed: true,
    includeCutline: true
  };
}

export const PRESETS = {
  e85_flex: {
    id: 'e85_flex',
    label: 'E85 Flex (51%-83%)',
    state: {
      fuelType: 'ethanol_flex',
      ethanolPct: '83',
      ethanolStyle: 'range_51_83',
      includeBleed: true,
      includeCutline: true
    }
  },
  epa_e15: {
    id: 'epa_e15',
    label: 'EPA E15 (3.625"x3.125")',
    state: {
      fuelType: 'epa_e15',
      includeBleed: true,
      includeCutline: true
    }
  },
  b20_biodiesel: {
    id: 'b20_biodiesel',
    label: 'B20 Biodiesel (Blue)',
    state: {
      fuelType: 'biodiesel',
      biodieselPct: '20',
      blendHeaderStyle: 'numbered',
      includeBleed: true,
      includeCutline: true
    }
  },
  b100_biodiesel: {
    id: 'b100_biodiesel',
    label: 'B-100 Biodiesel',
    state: {
      fuelType: 'biodiesel',
      biodieselPct: '100',
      blendHeaderStyle: 'numbered',
      includeBleed: true,
      includeCutline: true
    }
  },
  r99_biomass: {
    id: 'r99_biomass',
    label: 'R99 Biomass Diesel',
    state: {
      fuelType: 'biomass_diesel',
      biodieselPct: '99',
      blendHeaderStyle: 'numbered',
      includeBleed: true,
      includeCutline: true
    }
  },
  octane_85_5: {
    id: 'octane_85_5',
    label: 'Octane 85.5 (Mid-Grade)',
    state: {
      fuelType: 'gasoline',
      octaneRating: '85.5',
      includeBleed: true,
      includeCutline: true
    }
  },
  octane_100: {
    id: 'octane_100',
    label: 'Octane 100 (Race)',
    state: {
      fuelType: 'gasoline',
      octaneRating: '100',
      includeBleed: true,
      includeCutline: true
    }
  },
  m85_methanol: {
    id: 'm85_methanol',
    label: 'M-85 Methanol (1-Comp)',
    state: {
      fuelType: 'alt_liquid_1',
      customFuelName: 'M-85',
      comp1Name: 'METHANOL',
      comp1Pct: '85',
      includeBleed: true,
      includeCutline: true
    }
  },
  alt_2comp_lpg: {
    id: 'alt_2comp_lpg',
    label: 'LPG Blend (2-Comp)',
    state: {
      fuelType: 'alt_liquid_2',
      customFuelName: 'LPG',
      comp1Name: 'PROPANE',
      comp1Pct: '90',
      comp2Name: 'BUTANE',
      comp2Pct: '5',
      includeBleed: true,
      includeCutline: true
    }
  },
  cng_309: {
    id: 'cng_309',
    label: 'CNG (§309.17)',
    state: {
      fuelType: 'non_liquid',
      nonliquidMode: 'single',
      customFuelName: 'CNG',
      comp1Name: 'METHANE',
      comp1Pct: '95',
      includeBleed: true,
      includeCutline: true
    }
  },
  hydrogen_309: {
    id: 'hydrogen_309',
    label: 'Hydrogen (§309.17)',
    state: {
      fuelType: 'non_liquid',
      nonliquidMode: 'single',
      customFuelName: 'HYDROGEN',
      comp1Name: 'HYDROGEN',
      comp1Pct: '99',
      includeBleed: true,
      includeCutline: true
    }
  }
};

export function clonePreset(id) {
  const entry = PRESETS[id];
  if (!entry) throw new Error(`Unknown preset "${id}".`);
  return Object.assign(createBlankState(), structuredClone(entry.state));
}

const ALLOWED_KEYS = new Set(Object.keys(createBlankState()));

export function parseImportedOctaneJson(rawText) {
  let obj;
  try { obj = JSON.parse(String(rawText ?? '')); } catch { throw new Error('Invalid JSON syntax.'); }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) throw new Error('JSON root must be an object.');
  let payload = obj;
  if (Object.prototype.hasOwnProperty.call(obj, 'state')) {
    if (!obj.state || typeof obj.state !== 'object' || Array.isArray(obj.state)) {
      throw new Error('JSON "state" property must be a plain object.');
    }
    payload = obj.state;
  }
  const keys = Object.keys(payload);
  if (keys.length === 0) throw new Error('Imported JSON state cannot be an empty object {}.');
  for (const k of keys) {
    if (!ALLOWED_KEYS.has(k)) throw new Error(`Unknown state property "${k}".`);
  }
  const next = createBlankState();
  for (const k of keys) {
    const v = payload[k];
    if (k === 'includeBleed' || k === 'includeCutline') {
      if (typeof v !== 'boolean') throw new Error(`Property "${k}" must be boolean.`);
      next[k] = v;
    } else {
      if (typeof v !== 'string') throw new Error(`Property "${k}" must be a string.`);
      next[k] = v;
    }
  }
  if (!FUEL_TYPES.includes(next.fuelType)) throw new Error(`Invalid fuelType "${next.fuelType}".`);
  if (!ETHANOL_STYLES.includes(next.ethanolStyle)) throw new Error(`Invalid ethanolStyle "${next.ethanolStyle}".`);
  if (!BLEND_HEADER_STYLES.includes(next.blendHeaderStyle)) throw new Error(`Invalid blendHeaderStyle "${next.blendHeaderStyle}".`);
  if (!NONLIQUID_MODES.includes(next.nonliquidMode)) throw new Error(`Invalid nonliquidMode "${next.nonliquidMode}".`);
  return next;
}
