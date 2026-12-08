import { AggregationType, DataRow, Dataset } from '../types/bizmetrics';
import { isMissing, parseNumeric, toYearMonth } from './dataframe';

export interface MonthlyBucket {
  period: string; // YYYY-MM
  label: string; // e.g., Jan 2025
  revenue: number;
  expenses: number;
  profit: number;
  budget: number;
  units: number;
  orders: number;
  marginPct: number;
}

export interface AnnualBucket {
  year: string;
  revenue: number;
  expenses: number;
  profit: number;
  budget: number;
  units: number;
  orders: number;
  marginPct: number;
  yoyGrowthPct: number | null;
}

export interface ExecutiveSummary {
  totalRevenue: number;
  totalExpenses: number;
  totalProfit: number;
  profitMarginPct: number;
  totalVolume: number;
  orderCount: number;
  avgOrderValue: number;
  momGrowthPct: number | null;
  yoyGrowthPct: number | null;
  budgetAttainmentPct: number | null;
  monthly: MonthlyBucket[];
  annual: AnnualBucket[];
  hasDate: boolean;
  hasExpenses: boolean;
  hasBudget: boolean;
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatPeriodLabel(ym: string): string {
  const [y, m] = ym.split('-');
  const idx = Number(m) - 1;
  if (idx >= 0 && idx < 12) return `${MONTH_NAMES[idx]} ${y}`;
  return ym;
}

export function getRowMetrics(row: DataRow, dataset: Dataset) {
  const map = dataset.mappings;
  const revenue = map.revenue ? parseNumeric(row[map.revenue]) ?? 0 : 0;
  let expenses = map.expense ? parseNumeric(row[map.expense]) ?? 0 : 0;
  let profit = map.profit ? parseNumeric(row[map.profit]) : null;

  if (profit === null) {
    profit = map.expense ? revenue - expenses : revenue;
  } else if (!map.expense && revenue !== 0) {
    expenses = revenue - profit;
  }

  const units = map.quantity ? parseNumeric(row[map.quantity]) ?? 1 : 1;
  const budget = map.budget ? parseNumeric(row[map.budget]) ?? 0 : 0;
  const ym = map.date ? toYearMonth(row[map.date]) : null;

  return { revenue, expenses, profit, units, budget, ym };
}

export function computeExecutiveSummary(dataset: Dataset): ExecutiveSummary {
  const monthlyMap = new Map<string, MonthlyBucket>();
  let totalRevenue = 0;
  let totalExpenses = 0;
  let totalProfit = 0;
  let totalVolume = 0;
  let totalBudget = 0;
  let orderCount = dataset.rows.length;

  const hasDate = Boolean(dataset.mappings.date);
  const hasExpenses = Boolean(dataset.mappings.expense || dataset.mappings.profit);
  const hasBudget = Boolean(dataset.mappings.budget);

  for (const row of dataset.rows) {
    const m = getRowMetrics(row, dataset);
    totalRevenue += m.revenue;
    totalExpenses += m.expenses;
    totalProfit += m.profit;
    totalVolume += m.units;
    totalBudget += m.budget;

    if (m.ym) {
      let bucket = monthlyMap.get(m.ym);
      if (!bucket) {
        bucket = {
          period: m.ym,
          label: formatPeriodLabel(m.ym),
          revenue: 0,
          expenses: 0,
          profit: 0,
          budget: 0,
          units: 0,
          orders: 0,
          marginPct: 0,
        };
        monthlyMap.set(m.ym, bucket);
      }
      bucket.revenue += m.revenue;
      bucket.expenses += m.expenses;
      bucket.profit += m.profit;
      bucket.budget += m.budget;
      bucket.units += m.units;
      bucket.orders += 1;
    }
  }

  const monthly = Array.from(monthlyMap.values())
    .sort((a, b) => a.period.localeCompare(b.period))
    .map((b) => ({
      ...b,
      marginPct: b.revenue > 0 ? (b.profit / b.revenue) * 100 : 0,
    }));

  // Annual aggregation
  const annualMap = new Map<string, AnnualBucket>();
  for (const b of monthly) {
    const year = b.period.slice(0, 4);
    let ann = annualMap.get(year);
    if (!ann) {
      ann = {
        year,
        revenue: 0,
        expenses: 0,
        profit: 0,
        budget: 0,
        units: 0,
        orders: 0,
        marginPct: 0,
        yoyGrowthPct: null,
      };
      annualMap.set(year, ann);
    }
    ann.revenue += b.revenue;
    ann.expenses += b.expenses;
    ann.profit += b.profit;
    ann.budget += b.budget;
    ann.units += b.units;
    ann.orders += b.orders;
  }

  const annual = Array.from(annualMap.values())
    .sort((a, b) => a.year.localeCompare(b.year))
    .map((a, idx, arr) => {
      const prev = idx > 0 ? arr[idx - 1] : null;
      return {
        ...a,
        marginPct: a.revenue > 0 ? (a.profit / a.revenue) * 100 : 0,
        yoyGrowthPct: prev && prev.revenue > 0 ? ((a.revenue - prev.revenue) / prev.revenue) * 100 : null,
      };
    });

  let momGrowthPct: number | null = null;
  if (monthly.length >= 2) {
    const last = monthly[monthly.length - 1];
    const prev = monthly[monthly.length - 2];
    if (prev.revenue > 0) {
      momGrowthPct = ((last.revenue - prev.revenue) / prev.revenue) * 100;
    }
  }

  let yoyGrowthPct: number | null = null;
  if (annual.length >= 2) {
    yoyGrowthPct = annual[annual.length - 1].yoyGrowthPct;
  } else if (monthly.length >= 4) {
    // Compare second half vs first half when single year
    const half = Math.floor(monthly.length / 2);
    const firstHalf = monthly.slice(0, half).reduce((s, x) => s + x.revenue, 0);
    const secondHalf = monthly.slice(half).reduce((s, x) => s + x.revenue, 0);
    if (firstHalf > 0) yoyGrowthPct = ((secondHalf - firstHalf) / firstHalf) * 100;
  }

  return {
    totalRevenue,
    totalExpenses,
    totalProfit,
    profitMarginPct: totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0,
    totalVolume,
    orderCount,
    avgOrderValue: orderCount > 0 ? totalRevenue / orderCount : 0,
    momGrowthPct,
    yoyGrowthPct,
    budgetAttainmentPct: hasBudget && totalBudget > 0 ? (totalRevenue / totalBudget) * 100 : null,
    monthly,
    annual,
    hasDate,
    hasExpenses,
    hasBudget,
  };
}

export interface GroupBreakdown {
  key: string;
  revenue: number;
  expenses: number;
  profit: number;
  units: number;
  orders: number;
  marginPct: number;
  sharePct: number;
}

export function groupByField(rows: DataRow[], dataset: Dataset, fieldName: string | null): GroupBreakdown[] {
  if (!fieldName) return [];
  const map = new Map<string, GroupBreakdown>();
  let totalRev = 0;

  for (const row of rows) {
    const rawKey = row[fieldName];
    const key = isMissing(rawKey) ? 'Unspecified' : String(rawKey).trim();
    const m = getRowMetrics(row, dataset);
    totalRev += m.revenue;

    let entry = map.get(key);
    if (!entry) {
      entry = {
        key,
        revenue: 0,
        expenses: 0,
        profit: 0,
        units: 0,
        orders: 0,
        marginPct: 0,
        sharePct: 0,
      };
      map.set(key, entry);
    }
    entry.revenue += m.revenue;
    entry.expenses += m.expenses;
    entry.profit += m.profit;
    entry.units += m.units;
    entry.orders += 1;
  }

  return Array.from(map.values())
    .map((e) => ({
      ...e,
      marginPct: e.revenue > 0 ? (e.profit / e.revenue) * 100 : 0,
      sharePct: totalRev > 0 ? (e.revenue / totalRev) * 100 : 0,
    }))
    .sort((a, b) => b.revenue - a.revenue);
}

// ==========================================
// Financial Analytics (Break-even, Cash Flow, Budget)
// ==========================================

export interface FinancialAnalysis {
  totalRevenue: number;
  totalExpenses: number;
  netProfit: number;
  profitMarginPct: number;
  fixedCosts: number;
  variableCosts: number;
  variableCostRatio: number;
  contributionMarginRatio: number;
  breakEvenRevenue: number | null;
  breakEvenUnits: number | null;
  marginOfSafetyPct: number | null;
  avgPricePerUnit: number;
  totalBudget: number;
  budgetVariance: number;
  budgetVariancePct: number | null;
  cashFlowMonthly: Array<{
    period: string;
    label: string;
    inflow: number;
    outflow: number;
    netCashFlow: number;
    cumulativeCashFlow: number;
    budget: number;
    variance: number;
  }>;
}

export function computeFinancialAnalysis(dataset: Dataset, fixedCostShare = 0.35): FinancialAnalysis {
  const exec = computeExecutiveSummary(dataset);
  const fixedCosts = exec.totalExpenses * fixedCostShare;
  const variableCosts = exec.totalExpenses * (1 - fixedCostShare);
  const variableCostRatio = exec.totalRevenue > 0 ? variableCosts / exec.totalRevenue : 0;
  const contributionMarginRatio = 1 - variableCostRatio;
  const breakEvenRevenue = contributionMarginRatio > 0.01 ? fixedCosts / contributionMarginRatio : null;
  const avgPricePerUnit = exec.totalVolume > 0 ? exec.totalRevenue / exec.totalVolume : 0;
  const breakEvenUnits = breakEvenRevenue !== null && avgPricePerUnit > 0 ? breakEvenRevenue / avgPricePerUnit : null;
  const marginOfSafetyPct =
    breakEvenRevenue !== null && exec.totalRevenue > 0
      ? ((exec.totalRevenue - breakEvenRevenue) / exec.totalRevenue) * 100
      : null;

  let cumulative = 0;
  const cashFlowMonthly = exec.monthly.map((m) => {
    const net = m.revenue - m.expenses;
    cumulative += net;
    return {
      period: m.period,
      label: m.label,
      inflow: m.revenue,
      outflow: m.expenses,
      netCashFlow: net,
      cumulativeCashFlow: cumulative,
      budget: m.budget,
      variance: m.revenue - m.budget,
    };
  });

  const totalBudget = exec.monthly.reduce((s, m) => s + m.budget, 0);
  const budgetVariance = exec.totalRevenue - totalBudget;
  const budgetVariancePct = totalBudget > 0 ? (budgetVariance / totalBudget) * 100 : null;

  return {
    totalRevenue: exec.totalRevenue,
    totalExpenses: exec.totalExpenses,
    netProfit: exec.totalProfit,
    profitMarginPct: exec.profitMarginPct,
    fixedCosts,
    variableCosts,
    variableCostRatio,
    contributionMarginRatio,
    breakEvenRevenue,
    breakEvenUnits,
    marginOfSafetyPct,
    avgPricePerUnit,
    totalBudget,
    budgetVariance,
    budgetVariancePct,
    cashFlowMonthly,
  };
}

// ==========================================
// Customer Analytics (RFM, CLV, Cohort Retention)
// ==========================================

export type CustomerSegmentName = 'Champions' | 'Loyal Accounts' | 'Growth Potential' | 'At Risk' | 'Dormant';

export interface CustomerRecord {
  customer: string;
  orders: number;
  totalRevenue: number;
  totalProfit: number;
  avgOrderValue: number;
  firstPeriod: string;
  lastPeriod: string;
  activeMonths: number;
  recencyMonths: number;
  estimatedClv: number;
  segment: CustomerSegmentName;
}

export interface CustomerAnalyticsResult {
  hasCustomerColumn: boolean;
  totalCustomers: number;
  repeatCustomers: number;
  repeatRatePct: number;
  avgFrequency: number;
  avgClv: number;
  topCustomers: CustomerRecord[];
  segments: Array<{
    segment: CustomerSegmentName;
    count: number;
    revenue: number;
    avgClv: number;
    sharePct: number;
  }>;
  frequencyBuckets: Array<{ label: string; count: number }>;
  monthlyTrends: Array<{ period: string; label: string; newCustomers: number; returningCustomers: number }>;
  retentionCurve: Array<{ monthsSinceFirst: number; activePct: number; retainedCount: number }>;
}

function periodDiffMonths(a: string, b: string): number {
  const [ya, ma] = a.split('-').map(Number);
  const [yb, mb] = b.split('-').map(Number);
  return (yb - ya) * 12 + (mb - ma);
}

export function computeCustomerAnalytics(dataset: Dataset): CustomerAnalyticsResult {
  const custCol = dataset.mappings.customer;
  if (!custCol) {
    return {
      hasCustomerColumn: false,
      totalCustomers: 0,
      repeatCustomers: 0,
      repeatRatePct: 0,
      avgFrequency: 0,
      avgClv: 0,
      topCustomers: [],
      segments: [],
      frequencyBuckets: [],
      monthlyTrends: [],
      retentionCurve: [],
    };
  }

  interface Acc {
    orders: number;
    revenue: number;
    profit: number;
    periods: Set<string>;
  }

  const accMap = new Map<string, Acc>();
  const allPeriods = new Set<string>();

  for (const row of dataset.rows) {
    const rawName = row[custCol];
    if (isMissing(rawName)) continue;
    const name = String(rawName).trim();
    const m = getRowMetrics(row, dataset);
    if (m.ym) allPeriods.add(m.ym);

    let entry = accMap.get(name);
    if (!entry) {
      entry = { orders: 0, revenue: 0, profit: 0, periods: new Set() };
      accMap.set(name, entry);
    }
    entry.orders += 1;
    entry.revenue += m.revenue;
    entry.profit += m.profit;
    if (m.ym) entry.periods.add(m.ym);
  }

  const sortedPeriods = Array.from(allPeriods).sort();
  const latestPeriod = sortedPeriods[sortedPeriods.length - 1] || '2026-12';
  const spanMonths =
    sortedPeriods.length >= 2
      ? Math.max(1, periodDiffMonths(sortedPeriods[0], latestPeriod) + 1)
      : 12;

  const customers: CustomerRecord[] = [];
  const revenues: number[] = [];
  const frequencies: number[] = [];

  accMap.forEach((acc) => {
    revenues.push(acc.revenue);
    frequencies.push(acc.orders);
  });

  revenues.sort((a, b) => a - b);
  frequencies.sort((a, b) => a - b);
  const rev75 = revenues[Math.floor(revenues.length * 0.75)] || 0;
  const rev40 = revenues[Math.floor(revenues.length * 0.4)] || 0;
  const freq65 = frequencies[Math.floor(frequencies.length * 0.65)] || 2;

  accMap.forEach((acc, name) => {
    const periods = Array.from(acc.periods).sort();
    const firstPeriod = periods[0] || latestPeriod;
    const lastPeriod = periods[periods.length - 1] || latestPeriod;
    const recencyMonths = sortedPeriods.length > 0 ? Math.max(0, periodDiffMonths(lastPeriod, latestPeriod)) : 0;
    const aov = acc.orders > 0 ? acc.revenue / acc.orders : 0;

    // Empirical 3-year horizon CLV estimate = Annualized Revenue * Margin Quality * Retention Decay Factor
    const annualizedOrders = (acc.orders / spanMonths) * 12;
    const retentionFactor = recencyMonths <= 2 ? 2.6 : recencyMonths <= 5 ? 1.8 : 0.9;
    const estimatedClv = aov * annualizedOrders * retentionFactor;

    let segment: CustomerSegmentName = 'Growth Potential';
    if (recencyMonths <= 2 && acc.revenue >= rev75 && acc.orders >= freq65) {
      segment = 'Champions';
    } else if (recencyMonths <= 3 && acc.orders >= freq65) {
      segment = 'Loyal Accounts';
    } else if (recencyMonths > 6) {
      segment = 'Dormant';
    } else if (recencyMonths > 3 && acc.revenue >= rev40) {
      segment = 'At Risk';
    }

    customers.push({
      customer: name,
      orders: acc.orders,
      totalRevenue: acc.revenue,
      totalProfit: acc.profit,
      avgOrderValue: aov,
      firstPeriod,
      lastPeriod,
      activeMonths: periods.length,
      recencyMonths,
      estimatedClv,
      segment,
    });
  });

  customers.sort((a, b) => b.totalRevenue - a.totalRevenue);

  const totalCustomers = customers.length;
  const repeatCustomers = customers.filter((c) => c.orders >= 2).length;
  const totalOrders = customers.reduce((s, c) => s + c.orders, 0);
  const totalRev = customers.reduce((s, c) => s + c.totalRevenue, 0);

  const segmentOrder: CustomerSegmentName[] = ['Champions', 'Loyal Accounts', 'Growth Potential', 'At Risk', 'Dormant'];
  const segments = segmentOrder.map((seg) => {
    const list = customers.filter((c) => c.segment === seg);
    const rev = list.reduce((s, c) => s + c.totalRevenue, 0);
    const clvAvg = list.length > 0 ? list.reduce((s, c) => s + c.estimatedClv, 0) / list.length : 0;
    return {
      segment: seg,
      count: list.length,
      revenue: rev,
      avgClv: clvAvg,
      sharePct: totalRev > 0 ? (rev / totalRev) * 100 : 0,
    };
  });

  const frequencyBuckets = [
    { label: '1 order', count: customers.filter((c) => c.orders === 1).length },
    { label: '2-4 orders', count: customers.filter((c) => c.orders >= 2 && c.orders <= 4).length },
    { label: '5-9 orders', count: customers.filter((c) => c.orders >= 5 && c.orders <= 9).length },
    { label: '10-14 orders', count: customers.filter((c) => c.orders >= 10 && c.orders <= 14).length },
    { label: '15+ orders', count: customers.filter((c) => c.orders >= 15).length },
  ];

  // Monthly new vs returning
  const firstSeen = new Map<string, string>();
  customers.forEach((c) => firstSeen.set(c.customer, c.firstPeriod));

  const monthlyTrends = sortedPeriods.map((period) => {
    let newCount = 0;
    let returningCount = 0;
    accMap.forEach((acc, name) => {
      if (acc.periods.has(period)) {
        if (firstSeen.get(name) === period) newCount++;
        else returningCount++;
      }
    });
    return {
      period,
      label: formatPeriodLabel(period),
      newCustomers: newCount,
      returningCustomers: returningCount,
    };
  });

  // Retention curve across offset months 0..12
  const maxOffset = Math.min(12, Math.max(0, sortedPeriods.length - 1));
  const retentionCurve: Array<{ monthsSinceFirst: number; activePct: number; retainedCount: number }> = [];
  for (let offset = 0; offset <= maxOffset; offset++) {
    let eligible = 0;
    let active = 0;
    accMap.forEach((acc, name) => {
      const fp = firstSeen.get(name);
      if (!fp) return;
      const maxAvailable = periodDiffMonths(fp, latestPeriod);
      if (maxAvailable >= offset) {
        eligible++;
        // Check if active at offset (or within +/-0 month exact cohort retention)
        const [y, m] = fp.split('-').map(Number);
        const targetDate = new Date(Date.UTC(y, m - 1 + offset, 1));
        const targetYm = `${targetDate.getUTCFullYear()}-${String(targetDate.getUTCMonth() + 1).padStart(2, '0')}`;
        if (acc.periods.has(targetYm)) active++;
      }
    });
    retentionCurve.push({
      monthsSinceFirst: offset,
      activePct: eligible > 0 ? (active / eligible) * 100 : 0,
      retainedCount: active,
    });
  }

  return {
    hasCustomerColumn: true,
    totalCustomers,
    repeatCustomers,
    repeatRatePct: totalCustomers > 0 ? (repeatCustomers / totalCustomers) * 100 : 0,
    avgFrequency: totalCustomers > 0 ? totalOrders / totalCustomers : 0,
    avgClv: totalCustomers > 0 ? customers.reduce((s, c) => s + c.estimatedClv, 0) / totalCustomers : 0,
    topCustomers: customers,
    segments,
    frequencyBuckets,
    monthlyTrends,
    retentionCurve,
  };
}

// ==========================================
// Statistical Forecasting Lab (NumPy-style math)
// ==========================================

export interface ForecastPoint {
  period: string;
  label: string;
  actual: number | null;
  movingAvg: number | null;
  expSmoothing: number | null;
  linearReg: number | null;
  lowerBound: number | null;
  upperBound: number | null;
  conservative: number | null;
  optimistic: number | null;
  isForecast: boolean;
}

export interface ForecastResult {
  points: ForecastPoint[];
  horizonMonths: number;
  slopePerMonth: number;
  intercept: number;
  rSquared: number;
  rmseLinear: number;
  rmseExpSmooth: number;
  rmseMovingAvg: number;
  mapeLinear: number;
  projectedTotalBaseline: number;
  projectedTotalConservative: number;
  projectedTotalOptimistic: number;
  sampleSize: number;
  assumptions: string[];
}

function addMonthsToYm(ym: string, offset: number): string {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + offset, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function computeForecast(
  monthly: MonthlyBucket[],
  metric: 'revenue' | 'profit' | 'units',
  horizonMonths = 6,
  maWindow = 3,
  alpha = 0.35,
  beta = 0.15,
  conservativeFactor = 0.88,
  optimisticFactor = 1.12
): ForecastResult {
  const values = monthly.map((m) => (metric === 'revenue' ? m.revenue : metric === 'profit' ? m.profit : m.units));
  const n = values.length;

  if (n < 3) {
    return {
      points: [],
      horizonMonths,
      slopePerMonth: 0,
      intercept: 0,
      rSquared: 0,
      rmseLinear: 0,
      rmseExpSmooth: 0,
      rmseMovingAvg: 0,
      mapeLinear: 0,
      projectedTotalBaseline: 0,
      projectedTotalConservative: 0,
      projectedTotalOptimistic: 0,
      sampleSize: n,
      assumptions: ['At least 3 historical monthly periods are required to compute statistical forecasts.'],
    };
  }

  // 1. Ordinary Least Squares (OLS) Linear Regression
  const xs = values.map((_, i) => i);
  const meanX = xs.reduce((a, b) => a + b, 0) / n;
  const meanY = values.reduce((a, b) => a + b, 0) / n;

  let sxx = 0;
  let sxy = 0;
  for (let i = 0; i < n; i++) {
    sxx += (xs[i] - meanX) ** 2;
    sxy += (xs[i] - meanX) * (values[i] - meanY);
  }
  const slope = sxx > 0 ? sxy / sxx : 0;
  const intercept = meanY - slope * meanX;

  let ssRes = 0;
  let ssTot = 0;
  let apeSum = 0;
  let apeCount = 0;

  const linFitted: number[] = [];
  for (let i = 0; i < n; i++) {
    const pred = intercept + slope * i;
    linFitted.push(pred);
    ssRes += (values[i] - pred) ** 2;
    ssTot += (values[i] - meanY) ** 2;
    if (Math.abs(values[i]) > 1e-6) {
      apeSum += Math.abs((values[i] - pred) / values[i]);
      apeCount++;
    }
  }

  const rSquared = ssTot > 0 ? Math.max(0, 1 - ssRes / ssTot) : 0;
  const rmseLinear = Math.sqrt(ssRes / n);
  const stdErr = n > 2 ? Math.sqrt(ssRes / (n - 2)) : rmseLinear;
  const mapeLinear = apeCount > 0 ? (apeSum / apeCount) * 100 : 0;

  // 2. Simple Moving Average (SMA)
  const k = Math.max(2, Math.min(maWindow, n));
  const maFitted: Array<number | null> = [];
  let maSqErr = 0;
  let maErrCount = 0;
  for (let i = 0; i < n; i++) {
    if (i < k - 1) {
      maFitted.push(null);
    } else {
      let sum = 0;
      for (let j = i - k + 1; j <= i; j++) sum += values[j];
      const avg = sum / k;
      maFitted.push(avg);
      if (i > k - 1) {
        // 1-step-ahead error from previous window
        const prevAvg = maFitted[i - 1] ?? avg;
        maSqErr += (values[i] - prevAvg) ** 2;
        maErrCount++;
      }
    }
  }
  const rmseMovingAvg = maErrCount > 0 ? Math.sqrt(maSqErr / maErrCount) : 0;

  // 3. Holt's Double Exponential Smoothing (level + trend)
  let level = values[0];
  let trend = values[1] - values[0];
  const esFitted: number[] = [values[0]];
  let esSqErr = 0;

  for (let i = 1; i < n; i++) {
    const forecast1 = level + trend;
    esFitted.push(forecast1);
    esSqErr += (values[i] - forecast1) ** 2;
    const prevLevel = level;
    level = alpha * values[i] + (1 - alpha) * (level + trend);
    trend = beta * (level - prevLevel) + (1 - beta) * trend;
  }
  const rmseExpSmooth = Math.sqrt(esSqErr / Math.max(1, n - 1));

  // Assemble historical points
  const points: ForecastPoint[] = monthly.map((m, i) => ({
    period: m.period,
    label: m.label,
    actual: values[i],
    movingAvg: maFitted[i],
    expSmoothing: esFitted[i],
    linearReg: linFitted[i],
    lowerBound: null,
    upperBound: null,
    conservative: null,
    optimistic: null,
    isForecast: false,
  }));

  // Rolling MA projection buffer
  const maBuffer = values.slice(-k);
  const lastPeriod = monthly[n - 1].period;
  const z90 = 1.645; // Approximate 90% prediction interval multiplier

  let projectedTotalBaseline = 0;
  let projectedTotalConservative = 0;
  let projectedTotalOptimistic = 0;

  for (let h = 1; h <= horizonMonths; h++) {
    const xIdx = n - 1 + h;
    const period = addMonthsToYm(lastPeriod, h);
    const linVal = Math.max(0, intercept + slope * xIdx);
    const esVal = Math.max(0, level + h * trend);

    const maNext = Math.max(0, maBuffer.reduce((a, b) => a + b, 0) / k);
    maBuffer.shift();
    maBuffer.push(maNext);

    const leverage = sxx > 0 ? (xIdx - meanX) ** 2 / sxx : 0;
    const predInterval = z90 * stdErr * Math.sqrt(1 + 1 / n + leverage);

    const baseline = esVal;
    const conservative = Math.max(0, baseline * conservativeFactor);
    const optimistic = Math.max(0, baseline * optimisticFactor);

    projectedTotalBaseline += baseline;
    projectedTotalConservative += conservative;
    projectedTotalOptimistic += optimistic;

    points.push({
      period,
      label: formatPeriodLabel(period),
      actual: null,
      movingAvg: maNext,
      expSmoothing: esVal,
      linearReg: linVal,
      lowerBound: Math.max(0, linVal - predInterval),
      upperBound: linVal + predInterval,
      conservative,
      optimistic,
      isForecast: true,
    });
  }

  const assumptions = [
    `Models are estimated strictly from ${n} observed monthly periods (${monthly[0].label} to ${monthly[n - 1].label}); no external macroeconomic indicators are included.`,
    `Linear regression R² is ${(rSquared * 100).toFixed(1)}% with MAPE of ${mapeLinear.toFixed(1)}%. ${
      rSquared < 0.5
        ? 'Moderate-to-high historical variance indicates non-linear or seasonal fluctuations that linear trends alone do not capture.'
        : 'Historical observations follow a consistent directional trend, though future regime shifts cannot be predicted from past data alone.'
    }`,
    `Holt exponential smoothing (α=${alpha.toFixed(2)}, β=${beta.toFixed(2)}) weights recent periods more heavily and extrapolates the latest local trend linearly.`,
    `Scenario ranges (${Math.round(conservativeFactor * 100)}% conservative to ${Math.round(optimisticFactor * 100)}% optimistic) and 90% intervals represent statistical uncertainty bounds—not guaranteed business outcomes.`,
  ];

  return {
    points,
    horizonMonths,
    slopePerMonth: slope,
    intercept,
    rSquared,
    rmseLinear,
    rmseExpSmooth,
    rmseMovingAvg,
    mapeLinear,
    projectedTotalBaseline,
    projectedTotalConservative,
    projectedTotalOptimistic,
    sampleSize: n,
    assumptions,
  };
}

// ==========================================
// Custom Dashboard Builder Generic Aggregator
// ==========================================

export function aggregateColumn(
  rows: DataRow[],
  metricField: string,
  aggregation: AggregationType
): number {
  if (aggregation === 'count') return rows.length;
  const nums = rows
    .map((r) => parseNumeric(r[metricField]))
    .filter((v): v is number => v !== null);
  if (nums.length === 0) return 0;

  switch (aggregation) {
    case 'sum':
      return nums.reduce((a, b) => a + b, 0);
    case 'avg':
      return nums.reduce((a, b) => a + b, 0) / nums.length;
    case 'min':
      return Math.min(...nums);
    case 'max':
      return Math.max(...nums);
    default:
      return 0;
  }
}

export function groupAggregate(
  rows: DataRow[],
  dimensionField: string,
  metricField: string,
  aggregation: AggregationType,
  isDateDimension = false
): Array<{ label: string; value: number }> {
  const buckets = new Map<string, DataRow[]>();

  for (const row of rows) {
    let key: string;
    if (isDateDimension) {
      key = toYearMonth(row[dimensionField]) || 'Unknown';
    } else {
      key = isMissing(row[dimensionField]) ? 'Unspecified' : String(row[dimensionField]).trim();
    }
    const list = buckets.get(key);
    if (list) list.push(row);
    else buckets.set(key, [row]);
  }

  const res = Array.from(buckets.entries()).map(([label, groupRows]) => ({
    label,
    value: aggregateColumn(groupRows, metricField, aggregation),
  }));

  if (isDateDimension) {
    res.sort((a, b) => a.label.localeCompare(b.label));
    return res.map((item) => ({ ...item, label: formatPeriodLabel(item.label) }));
  }

  return res.sort((a, b) => b.value - a.value).slice(0, 12);
}

// Formatting helpers
export function formatCurrency(value: number, compact = false): string {
  if (!Number.isFinite(value)) return '$0';
  if (compact) {
    const abs = Math.abs(value);
    if (abs >= 1_000_000) return `${value < 0 ? '-' : ''}$${(abs / 1_000_000).toFixed(2)}M`;
    if (abs >= 1_000) return `${value < 0 ? '-' : ''}$${(abs / 1_000).toFixed(1)}K`;
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: Math.abs(value) >= 1000 ? 0 : 2,
  }).format(value);
}

export function formatNumber(value: number, decimals = 0): string {
  if (!Number.isFinite(value)) return '0';
  return new Intl.NumberFormat('en-US', {
    maximumFractionDigits: decimals,
    minimumFractionDigits: decimals,
  }).format(value);
}

export function formatPercent(value: number | null, showSign = false): string {
  if (value === null || !Number.isFinite(value)) return '—';
  const sign = showSign && value > 0 ? '+' : '';
  return `${sign}${value.toFixed(1)}%`;
}
