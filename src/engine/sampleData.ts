import { DataRow, Dataset } from '../types/bizmetrics';
import { buildDatasetFromRows } from './dataframe';

// Seeded PRNG so the bundled local sample datasets are 100% deterministic
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PRODUCTS: Array<{
  product: string;
  category: string;
  basePrice: number;
  costRatio: number;
}> = [
  { product: 'Core Ledger Suite', category: 'Cloud Subscriptions', basePrice: 1450, costRatio: 0.32 },
  { product: 'Treasury Analytics Pro', category: 'Cloud Subscriptions', basePrice: 2100, costRatio: 0.30 },
  { product: 'Supply Chain Pulse', category: 'Analytics Modules', basePrice: 1850, costRatio: 0.35 },
  { product: 'Demand Modeler', category: 'Analytics Modules', basePrice: 1620, costRatio: 0.34 },
  { product: 'Edge Telemetry Gateway', category: 'Enterprise Hardware', basePrice: 2950, costRatio: 0.62 },
  { product: 'Compact Floor Terminal', category: 'Enterprise Hardware', basePrice: 1280, costRatio: 0.59 },
  { product: 'Optical Inventory Hub', category: 'Enterprise Hardware', basePrice: 2340, costRatio: 0.61 },
  { product: 'Executive Strategy Audit', category: 'Advisory Services', basePrice: 3400, costRatio: 0.54 },
  { product: 'ERP Migration Advisory', category: 'Advisory Services', basePrice: 4200, costRatio: 0.56 },
  { product: 'Data Governance Workshop', category: 'Advisory Services', basePrice: 2200, costRatio: 0.50 },
  { product: 'Priority SLA Retainer', category: 'Support Contracts', basePrice: 980, costRatio: 0.28 },
  { product: 'Dedicated Account Desk', category: 'Support Contracts', basePrice: 1750, costRatio: 0.33 },
];

const REGIONS: Array<{ name: string; weight: number; priceFactor: number }> = [
  { name: 'North America', weight: 0.41, priceFactor: 1.06 },
  { name: 'Europe', weight: 0.31, priceFactor: 1.02 },
  { name: 'Asia Pacific', weight: 0.19, priceFactor: 0.96 },
  { name: 'Latin America', weight: 0.09, priceFactor: 0.88 },
];

const CHANNELS = ['Direct Enterprise', 'Partner Network', 'Self-Serve Web', 'Field Sales'];

const CUSTOMERS = [
  'Alder & Finch Manufacturing',
  'Bramwell Logistics Group',
  'Cairnfield BioLabs',
  'Dovetail Retail Holdings',
  'Eastgate Marine Supply',
  'Fairmont Industrial',
  'Garrison Energy Partners',
  'Hearthstone Foods Co.',
  'Ironwood Precision',
  'Kestrel Aviation Parts',
  'Lindenberg Textiles',
  'Marlow Medical Systems',
  'Northbridge Freight',
  'Oakhaven Packaging',
  'Penrose Instruments',
  'Quarryline Materials',
  'Redwood Freightways',
  'Solstice Agritech',
  'Thornhill Components',
  'Vanguard Cold Chain',
  'Westbrook Pharma',
  'Yarrow Electronics',
  'Ashford Rail Services',
  'Belmont Timber & Mill',
  'Calderon Beverages',
  'Dunmore Chemical Works',
  'Ellison Grid Systems',
  'Fletcher Commercial',
  'Granger Optics',
  'Halcyon Fleet Corp',
  'Inverness Packaging',
  'Juniper Apparel Group',
  'Kensington Diagnostics',
  'Langley Automation',
  'Meridian Warehouse Co.',
  'Nolan Builders Supply',
];

function pickWeightedRegion(rand: () => number) {
  const r = rand();
  let acc = 0;
  for (const reg of REGIONS) {
    acc += reg.weight;
    if (r <= acc) return reg;
  }
  return REGIONS[0];
}

export function createPrimarySampleDataset(): Dataset {
  const rand = mulberry32(20250117);
  const rows: DataRow[] = [];

  // Assign each customer a home region & cohort start month (0..18)
  const customerProfiles = CUSTOMERS.map((name, idx) => ({
    name,
    region: REGIONS[idx % REGIONS.length].name,
    cohortMonth: idx < 16 ? 0 : idx < 24 ? 4 : idx < 31 ? 10 : 15,
    loyalty: 0.35 + (idx % 5) * 0.14,
  }));

  // Generate 24 months: Jan 2025 to Dec 2026
  let txCounter = 1001;
  for (let m = 0; m < 24; m++) {
    const year = 2025 + Math.floor(m / 12);
    const month = (m % 12) + 1;
    // Organic YoY growth + realistic seasonality (Q4 peak, Q1 dip)
    const seasonality = [0.88, 0.91, 0.97, 1.0, 1.03, 1.08, 0.96, 0.98, 1.06, 1.12, 1.18, 1.26][month - 1];
    const growthMultiplier = 1 + m * 0.017;
    const txCount = Math.round(16 + m * 0.45 + (seasonality - 0.85) * 14);

    const eligibleCustomers = customerProfiles.filter((c) => c.cohortMonth <= m);

    for (let i = 0; i < txCount; i++) {
      const day = Math.min(28, Math.max(1, Math.floor(rand() * 28) + 1));
      const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const prod = PRODUCTS[Math.floor(rand() * PRODUCTS.length)];

      // Pick customer biased toward loyal accounts
      const cust = eligibleCustomers[Math.floor(rand() * eligibleCustomers.length)];
      const regObj = rand() < 0.78
        ? REGIONS.find((r) => r.name === cust.region) || REGIONS[0]
        : pickWeightedRegion(rand);

      const units = Math.max(1, Math.round((1 + rand() * 9) * seasonality));
      const unitPrice = prod.basePrice * regObj.priceFactor * (0.94 + rand() * 0.14);
      const revenue = Math.round(units * unitPrice * growthMultiplier * 100) / 100;

      // Operating & product expenses with realistic slight monthly variance
      const expenseRatio = prod.costRatio + 0.11 + (rand() - 0.5) * 0.09;
      const expense = Math.round(revenue * expenseRatio * 100) / 100;
      const profit = Math.round((revenue - expense) * 100) / 100;

      // Budget target slightly above or below actuals to create meaningful variance
      const budget = Math.round(revenue * (0.93 + rand() * 0.16) * 100) / 100;
      const channel = CHANNELS[Math.floor(rand() * CHANNELS.length)];

      rows.push({
        order_id: `ORD-${txCounter++}`,
        order_date: dateStr,
        customer_name: cust.name,
        region: regObj.name,
        category: prod.category,
        product: prod.product,
        channel,
        units_sold: units,
        revenue,
        expenses: expense,
        profit,
        budget_target: budget,
      });
    }
  }

  return buildDatasetFromRows(
    'Northstar Commerce FY25-FY26',
    rows,
    'sample',
    '24-month commercial ledger across 4 regions, 5 product categories, and 36 B2B accounts.'
  );
}

export function createMessySampleDataset(): Dataset {
  const base = createPrimarySampleDataset();
  const subset = base.rows.slice(0, 60).map((r) => ({ ...r }));

  // Introduce realistic data quality issues for Data Cleaning Studio demonstration
  if (subset.length >= 25) {
    subset[4].revenue = null;
    subset[9].region = null;
    subset[14].expenses = null;
    subset[18].category = '  cloud subscriptions  ';
    subset[21].customer_name = 'alder & finch manufacturing';
    // Inject exact duplicates
    subset.push({ ...subset[2] });
    subset.push({ ...subset[7] });
    subset.push({ ...subset[11] });
  }

  return buildDatasetFromRows(
    'Q1 Raw Ledger (Needs Cleaning)',
    subset,
    'sample',
    'Raw quarterly export containing missing fields, inconsistent casing, and 3 duplicate entries for testing the Data Cleaning Studio.'
  );
}
