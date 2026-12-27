// US FTC 16 CFR §306.12 / §306.10 / §309.17 / §1.98 & EPA 40 CFR §1090.1510 Constants
export const APP_VERSION = '1.0.1';
export const BLEED_IN = 0.125;
export const BLEED_PT = 9.0; // 0.125"
export const STD_TRIM = { wIn: 3.0, hIn: 2.5, wPt: 216, hPt: 180, multiUpCols: 2, multiUpRows: 4, multiUpLabel: '8-Up US Letter' };
export const E15_TRIM = { wIn: 3.625, hIn: 3.125, wPt: 261, hPt: 225, multiUpCols: 2, multiUpRows: 3, multiUpLabel: '6-Up US Letter' };

export const CMYK_PALETTE = {
  black: { cmyk: '0 0 0 1', hex: '#000000', pms: 'Process Black', label: 'CMYK(0, 0, 0, 100)' },
  white: { cmyk: '0 0 0 0', hex: '#ffffff', pms: 'Paper White', label: 'CMYK(0, 0, 0, 0)' },
  yellow: { cmyk: '0 0 1 0', hex: '#ffed00', pms: 'Process Yellow', label: 'CMYK(0, 0, 100, 0)' },
  orange: { cmyk: '0 0.52 1 0', hex: '#ff7a00', pms: 'PMS 1495 Orange', label: 'CMYK(0, 52, 100, 0)' },
  blue: { cmyk: '0.28 0.07 0 0', hex: '#a8cceb', pms: 'PMS 277 Blue', label: 'CMYK(28, 7, 0, 0)' }
};

export const FUEL_TYPES = [
  'gasoline',
  'ethanol_flex',
  'epa_e15',
  'biodiesel',
  'biomass_diesel',
  'alt_liquid_1',
  'alt_liquid_2',
  'non_liquid'
];

export const ETHANOL_STYLES = ['exact', 'round10', 'range_51_83'];
export const BLEND_HEADER_STYLES = ['numbered', 'generic'];
export const NONLIQUID_MODES = ['single', 'dual'];

export const FIELD_LIMITS = {
  rowId: 40,
  fuelName: 28,
  componentName: 28,
  maxCopies: 24,
  minOctane: 60,
  maxOctane: 120
};

export const FUEL_SPECS = {
  gasoline: {
    id: 'gasoline',
    label: 'Gasoline Octane Rating',
    cfr: '16 CFR §306.12(a)(1), (b)(1), (c)(1) & §306.10(c)',
    trim: STD_TRIM,
    bgColor: 'yellow',
    accentColor: 'black'
  },
  ethanol_flex: {
    id: 'ethanol_flex',
    label: 'Ethanol Flex Fuel (E15–E83)',
    cfr: '16 CFR §306.12(a)(4), (c)(2) (81 FR 2063)',
    trim: STD_TRIM,
    bgColor: 'orange',
    accentColor: 'black'
  },
  epa_e15: {
    id: 'epa_e15',
    label: 'EPA E15 Dispenser Label',
    cfr: '40 CFR §1090.1510 (exempts duplicate FTC label under 16 CFR §306.10(a))',
    trim: E15_TRIM,
    bgColor: 'orange',
    accentColor: 'black'
  },
  biodiesel: {
    id: 'biodiesel',
    label: 'Biodiesel & Blends (B6–B100)',
    cfr: '16 CFR §306.12(a)(5), (a)(7), (a)(9), (c)(3)',
    trim: STD_TRIM,
    bgColor: 'blue',
    accentColor: 'black'
  },
  biomass_diesel: {
    id: 'biomass_diesel',
    label: 'Biomass-Based Diesel (6%–100%)',
    cfr: '16 CFR §306.12(a)(6), (a)(8), (a)(10), (c)(2)',
    trim: STD_TRIM,
    bgColor: 'orange',
    accentColor: 'black'
  },
  alt_liquid_1: {
    id: 'alt_liquid_1',
    label: 'Alternative Liquid Fuel (1-Component)',
    cfr: '16 CFR §306.12(a)(2), (b)(2), (c)(2)',
    trim: STD_TRIM,
    bgColor: 'orange',
    accentColor: 'black'
  },
  alt_liquid_2: {
    id: 'alt_liquid_2',
    label: 'Alternative Liquid Fuel (2-Components)',
    cfr: '16 CFR §306.12(a)(3), (b)(3), (c)(2)',
    trim: STD_TRIM,
    bgColor: 'orange',
    accentColor: 'black'
  },
  non_liquid: {
    id: 'non_liquid',
    label: 'Non-Liquid Alternative Fuel (CNG / Hydrogen)',
    cfr: '16 CFR §309.17(a)(1)-(2), (b), (c)',
    trim: STD_TRIM,
    bgColor: 'orange',
    accentColor: 'black'
  }
};

export const STATUTORY_COPY = {
  gasolineHeader1: 'MINIMUM OCTANE RATING',
  gasolineHeader2: '(R+M)/2 METHOD',
  ethanolFlexLine2: 'FLEX-FUEL VEHICLES',
  ethanolFlexLine3: 'MAY HARM OTHER ENGINES',
  epaE15Ribbon: 'ATTENTION',
  epaE15Title: 'E15',
  epaE15Sub: 'Up to 15% ethanol',
  epaE15UseOnly: 'Use only in',
  epaE15Bullet1: '\u2022 2001 and newer passenger vehicles',
  epaE15Bullet2: '\u2022 Flex-fuel vehicles',
  epaE15Prohibit: "Don't use in other vehicles, boats, or gasoline-powered equipment. It may cause damage and is prohibited by federal law.",
  dieselB6To20: 'CONTAINS BIOMASS-BASED DIESEL OR BIODIESEL IN QUANTITIES BETWEEN 5 PERCENT AND 20 PERCENT',
  dieselB21To99: 'contains more than 20 percent biomass-based diesel or biodiesel',
  biodieselB100: 'contains 100 percent biodiesel',
  biomassB100: 'contains 100 percent biomass-based diesel',
  penaltyNotice: '16 CFR §1.98(d) (90 FR 5581): Civil penalties up to $53,088 per violation under FTC Act §5(m)(1)(A).',
  noExtraMarks: '16 CFR §306.12(d) & §309.17(d): No marks or information other than that called for by this rule may appear on the labels.',
  weatherability: '16 CFR §306.12(e) & §309.17(e): Printed labels must withstand outdoor weather exposure for at least 1 year and resist fuel, oil, solvents, detergents, and water with non-fading inks.'
};
