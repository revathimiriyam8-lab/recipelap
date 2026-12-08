import React, { useMemo, useState } from 'react';
import type { ChartConfiguration } from 'chart.js';
import {
  computeExecutiveSummary,
  formatCurrency,
  formatNumber,
  formatPercent,
  groupByField,
} from '../engine/analytics';
import { Dataset } from '../types/bizmetrics';
import { CHART_COLORS, ChartCanvas } from '../components/ChartCanvas';
import { KpiItem, MetricStrip } from '../components/MetricStrip';
import { DataTable, TableColumn } from '../components/DataTable';

interface SalesAnalyticsModuleProps {
  dataset: Dataset;
}

export const SalesAnalyticsModule: React.FC<SalesAnalyticsModuleProps> = ({ dataset }) => {
  const [regionFilter, setRegionFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');

  const regionCol = dataset.mappings.region;
  const categoryCol = dataset.mappings.category;
  const productCol = dataset.mappings.product;
  const customerCol = dataset.mappings.customer;

  const regionOptions = useMemo(() => {
    if (!regionCol) return [];
    const set = new Set<string>();
    dataset.rows.forEach((r) => {
      if (r[regionCol]) set.add(String(r[regionCol]).trim());
    });
    return Array.from(set).sort();
  }, [dataset.rows, regionCol]);

  const categoryOptions = useMemo(() => {
    if (!categoryCol) return [];
    const set = new Set<string>();
    dataset.rows.forEach((r) => {
      if (r[categoryCol]) set.add(String(r[categoryCol]).trim());
    });
    return Array.from(set).sort();
  }, [dataset.rows, categoryCol]);

  const filteredDataset = useMemo<Dataset>(() => {
    const rows = dataset.rows.filter((r) => {
      if (regionFilter !== 'ALL' && regionCol && String(r[regionCol] ?? '').trim() !== regionFilter) {
        return false;
      }
      if (categoryFilter !== 'ALL' && categoryCol && String(r[categoryCol] ?? '').trim() !== categoryFilter) {
        return false;
      }
      return true;
    });
    return { ...dataset, rows };
  }, [dataset, regionFilter, categoryFilter, regionCol, categoryCol]);

  const exec = useMemo(() => computeExecutiveSummary(filteredDataset), [filteredDataset]);
  const byCategory = useMemo(
    () => groupByField(filteredDataset.rows, filteredDataset, categoryCol),
    [filteredDataset, categoryCol]
  );
  const byRegion = useMemo(
    () => groupByField(filteredDataset.rows, filteredDataset, regionCol),
    [filteredDataset, regionCol]
  );
  const byProduct = useMemo(
    () => groupByField(filteredDataset.rows, filteredDataset, productCol),
    [filteredDataset, productCol]
  );
  const byCustomer = useMemo(
    () => groupByField(filteredDataset.rows, filteredDataset, customerCol).slice(0, 10),
    [filteredDataset, customerCol]
  );

  const halfComparison = useMemo(() => {
    if (exec.monthly.length < 2) return null;
    const mid = Math.floor(exec.monthly.length / 2);
    const first = exec.monthly.slice(0, mid);
    const second = exec.monthly.slice(mid);
    const rev1 = first.reduce((s, m) => s + m.revenue, 0);
    const rev2 = second.reduce((s, m) => s + m.revenue, 0);
    const units1 = first.reduce((s, m) => s + m.units, 0);
    const units2 = second.reduce((s, m) => s + m.units, 0);
    return {
      firstLabel: `${first[0].label} – ${first[first.length - 1].label}`,
      secondLabel: `${second[0].label} – ${second[second.length - 1].label}`,
      rev1,
      rev2,
      revGrowth: rev1 > 0 ? ((rev2 - rev1) / rev1) * 100 : null,
      unitsGrowth: units1 > 0 ? ((units2 - units1) / units1) * 100 : null,
    };
  }, [exec.monthly]);

  const kpis: KpiItem[] = [
    {
      label: 'Filtered Sales Revenue',
      value: formatCurrency(exec.totalRevenue, true),
      context: `${formatNumber(exec.orderCount)} orders`,
      delta: halfComparison?.revGrowth !== null && halfComparison ? formatPercent(halfComparison.revGrowth, true) : undefined,
      trend: halfComparison?.revGrowth && halfComparison.revGrowth >= 0 ? 'up' : 'down',
      tone: 'emerald',
    },
    {
      label: 'Units Sold',
      value: formatNumber(exec.totalVolume),
      context: `Avg ${(exec.totalVolume / Math.max(1, exec.orderCount)).toFixed(1)} units/order`,
      delta: halfComparison?.unitsGrowth !== null && halfComparison ? formatPercent(halfComparison.unitsGrowth, true) : undefined,
      trend: halfComparison?.unitsGrowth && halfComparison.unitsGrowth >= 0 ? 'up' : 'down',
      tone: 'purple',
    },
    {
      label: 'Average Order Value',
      value: formatCurrency(exec.avgOrderValue),
      context: `Margin ${exec.profitMarginPct.toFixed(1)}%`,
      tone: 'charcoal',
    },
    {
      label: 'Top Performing Line',
      value: byCategory[0]?.key || byProduct[0]?.key || '—',
      context: byCategory[0] ? `${byCategory[0].sharePct.toFixed(1)}% of sales` : 'All items',
      tone: 'charcoal',
    },
  ];

  const trendConfig = useMemo<ChartConfiguration<'line'>>(
    () => ({
      type: 'line',
      data: {
        labels: exec.monthly.map((m) => m.label),
        datasets: [
          {
            label: 'Monthly Sales Revenue',
            data: exec.monthly.map((m) => Math.round(m.revenue)),
            borderColor: CHART_COLORS.emerald,
            backgroundColor: CHART_COLORS.emeraldFill,
            fill: true,
            tension: 0.25,
            borderWidth: 2,
          },
        ],
      },
      options: {
        scales: {
          x: { grid: { display: false }, ticks: { color: CHART_COLORS.tick, maxRotation: 0 } },
          y: {
            grid: { color: CHART_COLORS.grid },
            ticks: { color: CHART_COLORS.tick, callback: (v) => formatCurrency(Number(v), true) },
          },
        },
      },
    }),
    [exec.monthly]
  );

  const categoryConfig = useMemo<ChartConfiguration<'bar'>>(
    () => ({
      type: 'bar',
      data: {
        labels: byCategory.map((c) => c.key),
        datasets: [
          {
            label: 'Revenue',
            data: byCategory.map((c) => Math.round(c.revenue)),
            backgroundColor: CHART_COLORS.emerald,
            borderRadius: 4,
          },
          {
            label: 'Profit',
            data: byCategory.map((c) => Math.round(c.profit)),
            backgroundColor: CHART_COLORS.purple,
            borderRadius: 4,
          },
        ],
      },
      options: {
        indexAxis: 'y',
        scales: {
          x: {
            grid: { color: CHART_COLORS.grid },
            ticks: { color: CHART_COLORS.tick, callback: (v) => formatCurrency(Number(v), true) },
          },
          y: { grid: { display: false }, ticks: { color: CHART_COLORS.tick } },
        },
      },
    }),
    [byCategory]
  );

  const regionConfig = useMemo<ChartConfiguration<'bar'>>(
    () => ({
      type: 'bar',
      data: {
        labels: byRegion.map((r) => r.key),
        datasets: [
          {
            label: 'Sales by Region',
            data: byRegion.map((r) => Math.round(r.revenue)),
            backgroundColor: CHART_COLORS.series,
            borderRadius: 4,
            maxBarThickness: 52,
          },
        ],
      },
      options: {
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false }, ticks: { color: CHART_COLORS.tick } },
          y: {
            grid: { color: CHART_COLORS.grid },
            ticks: { color: CHART_COLORS.tick, callback: (v) => formatCurrency(Number(v), true) },
          },
        },
      },
    }),
    [byRegion]
  );

  const customerConfig = useMemo<ChartConfiguration<'bar'>>(
    () => ({
      type: 'bar',
      data: {
        labels: byCustomer.map((c) => (c.key.length > 22 ? `${c.key.slice(0, 20)}…` : c.key)),
        datasets: [
          {
            label: 'Customer Revenue',
            data: byCustomer.map((c) => Math.round(c.revenue)),
            backgroundColor: CHART_COLORS.purple,
            borderRadius: 3,
          },
        ],
      },
      options: {
        indexAxis: 'y',
        plugins: { legend: { display: false } },
        scales: {
          x: {
            grid: { color: CHART_COLORS.grid },
            ticks: { color: CHART_COLORS.tick, callback: (v) => formatCurrency(Number(v), true) },
          },
          y: { grid: { display: false }, ticks: { color: CHART_COLORS.tick, font: { size: 11 } } },
        },
      },
    }),
    [byCustomer]
  );

  const productColumns: TableColumn<Record<string, unknown>>[] = [
    { key: 'key', label: 'Product' },
    { key: 'orders', label: 'Orders', numeric: true, render: (r) => formatNumber(Number(r.orders)) },
    { key: 'units', label: 'Units', numeric: true, render: (r) => formatNumber(Number(r.units)) },
    { key: 'revenue', label: 'Revenue', numeric: true, render: (r) => formatCurrency(Number(r.revenue)) },
    { key: 'profit', label: 'Profit', numeric: true, render: (r) => formatCurrency(Number(r.profit)) },
    { key: 'marginPct', label: 'Margin', numeric: true, render: (r) => `${Number(r.marginPct).toFixed(1)}%` },
    { key: 'sharePct', label: 'Share', numeric: true, render: (r) => `${Number(r.sharePct).toFixed(1)}%` },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#1E2022] tracking-tight">Sales Analytics</h1>
          <p className="text-sm text-[#5F6368] mt-1">
            Commercial performance across products, categories, geographic regions, and top accounts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {regionOptions.length > 0 && (
            <select
              value={regionFilter}
              onChange={(e) => setRegionFilter(e.target.value)}
              className="px-3 py-1.5 text-xs bg-white border border-[#DFD7C8] rounded-md text-[#1E2022] focus:outline-none focus:border-[#146C53]"
            >
              <option value="ALL">All Regions</option>
              {regionOptions.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          )}
          {categoryOptions.length > 0 && (
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-1.5 text-xs bg-white border border-[#DFD7C8] rounded-md text-[#1E2022] focus:outline-none focus:border-[#146C53]"
            >
              <option value="ALL">All Categories</option>
              {categoryOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          )}
          {(regionFilter !== 'ALL' || categoryFilter !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                setRegionFilter('ALL');
                setCategoryFilter('ALL');
              }}
              className="text-xs font-medium text-[#146C53] hover:underline"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      <MetricStrip items={kpis} columns={4} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-[#DFD7C8] rounded-lg p-5 space-y-3">
          <h2 className="text-base font-semibold text-[#1E2022]">Revenue Trend</h2>
          <ChartCanvas config={trendConfig} height={270} />
        </div>

        <div className="bg-white border border-[#DFD7C8] rounded-lg p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <h2 className="text-base font-semibold text-[#1E2022]">Period-over-Period Comparison</h2>
            {halfComparison ? (
              <div className="space-y-4 pt-1">
                <div className="space-y-1">
                  <div className="text-xs text-[#72767A]">Earlier Half ({halfComparison.firstLabel})</div>
                  <div className="text-lg font-mono font-semibold text-[#4B4E52] tabular-nums">
                    {formatCurrency(halfComparison.rev1)}
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="text-xs text-[#72767A]">Recent Half ({halfComparison.secondLabel})</div>
                  <div className="text-lg font-mono font-semibold text-[#146C53] tabular-nums">
                    {formatCurrency(halfComparison.rev2)}
                  </div>
                </div>
                <div className="pt-3 border-t border-[#EAE3D5] flex items-center justify-between text-xs">
                  <span className="text-[#5F6368]">Revenue Shift</span>
                  <span
                    className={`font-mono font-semibold tabular-nums ${
                      (halfComparison.revGrowth ?? 0) >= 0 ? 'text-[#146C53]' : 'text-[#B83838]'
                    }`}
                  >
                    {formatPercent(halfComparison.revGrowth, true)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#5F6368]">Volume Shift</span>
                  <span
                    className={`font-mono font-semibold tabular-nums ${
                      (halfComparison.unitsGrowth ?? 0) >= 0 ? 'text-[#146C53]' : 'text-[#B83838]'
                    }`}
                  >
                    {formatPercent(halfComparison.unitsGrowth, true)}
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#72767A]">At least 2 monthly periods are needed for period comparison.</p>
            )}
          </div>
          <p className="text-[11px] text-[#72767A] pt-3 border-t border-[#EAE3D5]">
            Comparisons recalculate dynamically as you apply region or category filters above.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#DFD7C8] rounded-lg p-5 space-y-3">
          <h2 className="text-sm font-semibold text-[#1E2022]">Sales & Profit by Category</h2>
          {byCategory.length > 0 ? (
            <ChartCanvas config={categoryConfig} height={260} />
          ) : (
            <div className="h-[260px] flex items-center justify-center text-xs text-[#72767A]">
              Map a category column to compare product lines.
            </div>
          )}
        </div>

        <div className="bg-white border border-[#DFD7C8] rounded-lg p-5 space-y-3">
          <h2 className="text-sm font-semibold text-[#1E2022]">Sales by Region</h2>
          {byRegion.length > 0 ? (
            <ChartCanvas config={regionConfig} height={260} />
          ) : (
            <div className="h-[260px] flex items-center justify-center text-xs text-[#72767A]">
              Map a region column to inspect geographic performance.
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white border border-[#DFD7C8] rounded-lg p-5 space-y-3">
          <h2 className="text-sm font-semibold text-[#1E2022]">Top 10 Customer Accounts</h2>
          {byCustomer.length > 0 ? (
            <ChartCanvas config={customerConfig} height={320} />
          ) : (
            <div className="h-[320px] flex items-center justify-center text-xs text-[#72767A]">
              Map a customer column to analyze account concentration.
            </div>
          )}
        </div>

        <div className="lg:col-span-2 space-y-3">
          <h2 className="text-base font-semibold text-[#1E2022]">Product Performance Matrix</h2>
          <DataTable
            columns={productColumns}
            rows={byProduct as unknown as Record<string, unknown>[]}
            pageSize={8}
            searchPlaceholder="Search products..."
            emptyMessage="No product column mapped in this dataset."
          />
        </div>
      </div>
    </div>
  );
};
