import { IngredientCategory, MeasurementUnit } from '../types/kitchen';

/** Ordered list of all supported measurement units. */
export const ALL_UNITS: MeasurementUnit[] = [
  'g',
  'kg',
  'oz',
  'lb',
  'ml',
  'l',
  'tsp',
  'tbsp',
  'cup',
  'fl oz',
  'whole',
  'clove',
  'slice',
  'sprig',
  'can',
  'bunch',
  'pinch',
];

/** Ordered list of all supported grocery/pantry categories. */
export const INGREDIENT_CATEGORIES: IngredientCategory[] = [
  'Produce',
  'Dairy & Eggs',
  'Meat & Seafood',
  'Pantry & Grains',
  'Oils & Condiments',
  'Herbs & Spices',
  'Bakery',
  'Other',
];

const MASS_TO_GRAMS: Partial<Record<MeasurementUnit, number>> = {
  g: 1,
  kg: 1000,
  oz: 28.3495,
  lb: 453.592,
};

const VOLUME_TO_ML: Partial<Record<MeasurementUnit, number>> = {
  ml: 1,
  l: 1000,
  tsp: 4.92892,
  tbsp: 14.7868,
  'fl oz': 29.5735,
  cup: 236.588,
};

/** Dimension family used to determine unit conversion compatibility. */
export type UnitFamily = 'mass' | 'volume' | 'count';

/** Returns the unit family (mass, volume, or count) for a measurement unit. */
export function getUnitFamily(unit: MeasurementUnit): UnitFamily {
  if (unit in MASS_TO_GRAMS) return 'mass';
  if (unit in VOLUME_TO_ML) return 'volume';
  return 'count';
}

/** Returns all units compatible with the given unit for conversion. */
export function getCompatibleUnits(unit: MeasurementUnit): MeasurementUnit[] {
  const family = getUnitFamily(unit);
  if (family === 'mass') return ['g', 'kg', 'oz', 'lb'];
  if (family === 'volume') return ['ml', 'l', 'tsp', 'tbsp', 'fl oz', 'cup'];
  return [unit];
}

/** Converts a quantity between two compatible units, or returns null if incompatible. */
export function convertUnit(
  quantity: number,
  fromUnit: MeasurementUnit,
  toUnit: MeasurementUnit
): number | null {
  if (fromUnit === toUnit) return quantity;

  const fromFamily = getUnitFamily(fromUnit);
  const toFamily = getUnitFamily(toUnit);
  if (fromFamily !== toFamily) return null;

  if (fromFamily === 'mass') {
    const grams = quantity * (MASS_TO_GRAMS[fromUnit] ?? 1);
    return grams / (MASS_TO_GRAMS[toUnit] ?? 1);
  }

  if (fromFamily === 'volume') {
    const ml = quantity * (VOLUME_TO_ML[fromUnit] ?? 1);
    return ml / (VOLUME_TO_ML[toUnit] ?? 1);
  }

  return null;
}

/** Target unit system preference for recipe scaling and display. */
export type UnitSystem = 'original' | 'metric' | 'imperial';

/** Converts a quantity and unit to the preferred metric or imperial system. */
export function convertToSystemUnit(
  quantity: number,
  unit: MeasurementUnit,
  system: UnitSystem
): { quantity: number; unit: MeasurementUnit } {
  if (system === 'original') return { quantity, unit };

  const family = getUnitFamily(unit);
  if (family === 'count') return { quantity, unit };

  if (system === 'metric') {
    if (family === 'mass') {
      const grams = convertUnit(quantity, unit, 'g') ?? quantity;
      if (grams >= 1000) return { quantity: grams / 1000, unit: 'kg' };
      return { quantity: grams, unit: 'g' };
    }
    if (family === 'volume') {
      const ml = convertUnit(quantity, unit, 'ml') ?? quantity;
      if (ml >= 1000) return { quantity: ml / 1000, unit: 'l' };
      return { quantity: ml, unit: 'ml' };
    }
  }

  if (system === 'imperial') {
    if (family === 'mass') {
      const oz = convertUnit(quantity, unit, 'oz') ?? quantity;
      if (oz >= 16) return { quantity: oz / 16, unit: 'lb' };
      return { quantity: oz, unit: 'oz' };
    }
    if (family === 'volume') {
      const tsp = convertUnit(quantity, unit, 'tsp') ?? quantity;
      if (tsp < 3) return { quantity: tsp, unit: 'tsp' };
      const tbsp = tsp / 3;
      if (tbsp < 4) return { quantity: tbsp, unit: 'tbsp' };
      const cups = tbsp / 16;
      return { quantity: cups, unit: 'cup' };
    }
  }

  return { quantity, unit };
}

/**
 * Formats culinary quantities cleanly with common fractions for US/count units
 * and crisp decimal rounding for metric units.
 */
/** Formats numeric quantities cleanly, using kitchen fractions for imperial/count units. */
export function formatQuantity(value: number, unit?: MeasurementUnit): string {
  if (!Number.isFinite(value) || value <= 0) return '0';

  const isMetric = unit === 'g' || unit === 'kg' || unit === 'ml' || unit === 'l';
  if (isMetric) {
    if (value >= 100) return Math.round(value).toString();
    if (value >= 10) return (Math.round(value * 10) / 10).toString();
    return (Math.round(value * 100) / 100).toString();
  }

  const whole = Math.floor(value + 1e-6);
  const remainder = value - whole;

  const fractions: Array<[number, string]> = [
    [0.125, '1/8'],
    [0.25, '1/4'],
    [1 / 3, '1/3'],
    [0.375, '3/8'],
    [0.5, '1/2'],
    [0.625, '5/8'],
    [2 / 3, '2/3'],
    [0.75, '3/4'],
    [0.875, '7/8'],
  ];

  if (remainder < 0.06) {
    return whole === 0 ? (Math.round(value * 100) / 100).toString() : whole.toString();
  }
  if (remainder > 0.94) {
    return (whole + 1).toString();
  }

  for (const [target, label] of fractions) {
    if (Math.abs(remainder - target) < 0.045) {
      return whole > 0 ? `${whole} ${label}` : label;
    }
  }

  return (Math.round(value * 100) / 100).toString();
}

/** Normalizes an ingredient name into a canonical lookup key. */
export function normalizeIngredientKey(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/s$/, '');
}

/**
 * Combines two quantities of the same ingredient when units share a family.
 * Returns null if units belong to incompatible families (e.g. mass vs count).
 */
export function sumCompatibleQuantities(
  qtyA: number,
  unitA: MeasurementUnit,
  qtyB: number,
  unitB: MeasurementUnit
): { quantity: number; unit: MeasurementUnit } | null {
  if (unitA === unitB) {
    return { quantity: qtyA + qtyB, unit: unitA };
  }

  const familyA = getUnitFamily(unitA);
  const familyB = getUnitFamily(unitB);
  if (familyA !== familyB || familyA === 'count') {
    return null;
  }

  if (familyA === 'mass') {
    const totalG = (convertUnit(qtyA, unitA, 'g') ?? 0) + (convertUnit(qtyB, unitB, 'g') ?? 0);
    if (unitA === 'oz' || unitA === 'lb') {
      const totalOz = convertUnit(totalG, 'g', 'oz') ?? totalG;
      return totalOz >= 16
        ? { quantity: totalOz / 16, unit: 'lb' }
        : { quantity: totalOz, unit: 'oz' };
    }
    return totalG >= 1000
      ? { quantity: totalG / 1000, unit: 'kg' }
      : { quantity: totalG, unit: 'g' };
  }

  if (familyA === 'volume') {
    const totalMl = (convertUnit(qtyA, unitA, 'ml') ?? 0) + (convertUnit(qtyB, unitB, 'ml') ?? 0);
    if (unitA === 'ml' || unitA === 'l') {
      return totalMl >= 1000
        ? { quantity: totalMl / 1000, unit: 'l' }
        : { quantity: totalMl, unit: 'ml' };
    }
    const totalTbsp = convertUnit(totalMl, 'ml', 'tbsp') ?? 0;
    if (totalTbsp < 1) {
      return { quantity: convertUnit(totalMl, 'ml', 'tsp') ?? 0, unit: 'tsp' };
    }
    if (totalTbsp < 4) {
      return { quantity: totalTbsp, unit: 'tbsp' };
    }
    return { quantity: convertUnit(totalMl, 'ml', 'cup') ?? 0, unit: 'cup' };
  }

  return null;
}

/** Estimates weight in grams for an ingredient quantity using density and default unit weights. */
export function estimateGramsForIngredient(
  quantity: number,
  unit: MeasurementUnit,
  gramsPerDefaultUnit = 100,
  defaultUnit: MeasurementUnit = 'g',
  densityGPerMl = 1
): number {
  const family = getUnitFamily(unit);
  if (family === 'mass') {
    return convertUnit(quantity, unit, 'g') ?? quantity;
  }
  if (family === 'volume') {
    const ml = convertUnit(quantity, unit, 'ml') ?? quantity * 15;
    return ml * densityGPerMl;
  }
  // Count unit
  if (unit === defaultUnit) {
    return quantity * gramsPerDefaultUnit;
  }
  if (unit === 'clove') return quantity * 4;
  if (unit === 'slice') return quantity * 30;
  if (unit === 'sprig') return quantity * 2;
  if (unit === 'can') return quantity * 240;
  if (unit === 'bunch') return quantity * 60;
  if (unit === 'pinch') return quantity * 0.5;
  return quantity * gramsPerDefaultUnit;
}
