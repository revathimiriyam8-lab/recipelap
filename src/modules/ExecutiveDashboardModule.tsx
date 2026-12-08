import React, { useMemo, useState } from 'react';
import type { ChartConfiguration } from 'chart.js';
import {
  computeExecutiveSummary,
  formatCurrency,
  formatNumber,
  formatPercent,
  groupByField,
} from '../engine/analytics';
import { Dataset, ModuleId } from '../types/bizmetrics';
import { CHART_COLORS, ChartCanvas } from '../components/ChartCanvas';
import { KpiItem, MetricStrip } from '../components/MetricStrip';
import { DataTable, TableColumn } from '../components/DataTable';

interface ExecutiveDashboardModuleProps {
  dataset: Dataset;
  onNavigate: (mod: ModuleId) => void;
}

export const ExecutiveDashboardModule: React.FC<ExecutiveDashboardModuleProps> = ({
  dataset,
  onNavigate,
}) => {
  const [comparisonMode, setComparisonMode] = useState<'monthly' | 'annual'>('monthly');

  const summary = useMemo(() => computeExecutiveSummary(dataset), [dataset]);
  const topRegions = useMemo(
    () => groupByField(dataset.rows, dataset, dataset.mappings.region).slice(0, 6),
    [dataset]
  );

  const kpis: KpiItem[] = useMemo(() => {
    const revDelta = summary.yoyGrowthPct !== null ? formatPercent(summary.yoyGrowthPct, true) : undefined;
    const revTrend =
      summary.yoyGrowthPct !== null
        ? summary.yoyGrowthPct >= 0
          ? 'up'
          : 'down'
        : 'neutral';

    const momDelta = summary.momGrowthPct !== null ? formatPercent(summary.momGrowthPct, true) : undefined;
    const momTrend =
      summary.momGrowthPct !== null
        ? summary.momGrowthPct >= 0
          ? 'up'
          : 'down'
        : 'neutral';

    return [
      {
        label: 'Total Revenue',
        value: formatCurrency(summary.totalRevenue, true),
        context: `${formatNumber(summary.orderCount)} transactions`,
        delta: revDelta,
        trend: revTrend,
        tone: 'emerald',
      },
      {
        label: 'Total Expenses',
        value: formatCurrency(summary.totalExpenses, true),
        context: summary.totalRevenue > 0 ? `${((summary.totalExpenses / summary.totalRevenue) * 100).toFixed(1)}% of revenue` : 'No expenses mapped',
        tone: 'charcoal',
      },
      {
        label: 'Net Profit',
        value: formatCurrency(summary.totalProfit, true),
        context: `Operating margin ${summary.profitMarginPct.toFixed(1)}%`,
        tone: summary.totalProfit >= 0 ? 'emerald' : 'crimson',
      },
      {
        label: 'Growth Rate',
        value: summary.yoyGrowthPct !== null ? formatPercent(summary.yoyGrowthPct, true) : '—',
        context: summary.annual.length >= 2 ? 'Year-over-year revenue' : 'Second-half vs first-half',
        delta: momDelta ? `${momDelta} MoM` : undefined,
        trend: momTrend,
        tone: 'purple',
      },
      {
        label: 'Sales Volume',
        value: formatNumber(summary.totalVolume),
        context: `Avg order ${formatCurrency(summary.avgOrderValue)}`,
        tone: 'charcoal',
      },
    ];
  }, [summary]);

  const primaryChartConfig = useMemo<ChartConfiguration<'bar' | 'line'>>(() => {
    if (comparisonMode === 'annual' && summary.annual.length > 0) {
      return {
        type: 'bar',
        data: {
          labels: summary.annual.map((a) => `FY ${a.year}`),
          datasets: [
            {
              label: 'Revenue',
              data: summary.annual.map((a) => Math.round(a.revenue)),
              backgroundColor: CHART_COLORS.emerald,
              borderRadius: 4,
              maxBarThickness: 48,
            },
            {
              label: 'Expenses',
              data: summary.annual.map((a) => Math.round(a.expenses)),
              backgroundColor: CHART_COLORS.purple,
              borderRadius: 4,
              maxBarThickness: 48,
            },
            {
              label: 'Net Profit',
              data: summary.annual.map((a) => Math.round(a.profit)),
              backgroundColor: CHART_COLORS.charcoal,
              borderRadius: 4,
              maxBarThickness: 48,
            },
          ],
        },
        options: {
          scales: {
            x: { grid: { display: false }, ticks: { color: CHART_COLORS.tick } },
            y: {
              grid: { color: CHART_COLORS.grid },
              ticks: {
                color: CHART_COLORS.tick,
                callback: (v) => formatCurrency(Number(v), true),
              },
            },
          },
        },
      };
    }

    return {
      type: 'line',
      data: {
        labels: summary.monthly.map((m) => m.label),
        datasets: [
          {
            label: 'Revenue',
            data: summary.monthly.map((m) => Math.round(m.revenue)),
            borderColor: CHART_COLORS.emerald,
            backgroundColor: CHART_COLORS.emeraldFill,
            fill: true,
            tension: 0.28,
            borderWidth: 2,
            pointRadius: 2.5,
            pointHoverRadius: 5,
          },
          {
            label: 'Expenses',
            data: summary.monthly.map((m) => Math.round(m.expenses)),
            borderColor: CHART_COLORS.purple,
            backgroundColor: 'transparent',
            borderDash: [5, 4],
            tension: 0.28,
            borderWidth: 2,
            pointRadius: 2,
          },
          {
            label: 'Net Profit',
            data: summary.monthly.map((m) => Math.round(m.profit)),
            borderColor: CHART_COLORS.charcoal,
            backgroundColor: 'transparent',
            tension: 0.28,
            borderWidth: 1.75,
            pointRadius: 2,
          },
        ],
      },
      options: {
        scales: {
          x: { grid: { display: false }, ticks: { color: CHART_COLORS.tick, maxRotation: 0, autoSkipPadding: 14 } },
          y: {
            grid: { color: CHART_COLORS.grid },
            ticks: {
              color: CHART_COLORS.tick,
              callback: (v) => formatCurrency(Number(v), true),
            },
          },
        },
      },
    };
  }, [summary, comparisonMode]);

  const volumeChartConfig = useMemo<ChartConfiguration<'bar'>>(() => {
    return {
      type: 'bar',
      data: {
        labels: summary.monthly.map((m) => m.label),
        datasets: [
          {
            label: 'Units Sold',
            data: summary.monthly.map((m) => m.units),
            backgroundColor: CHART_COLORS.purpleLight,
            borderRadius: 3,
          },
        ],
      },
      options: {
        scales: {
          x: { grid: { display: false }, ticks: { color: CHART_COLORS.tick, maxRotation: 0, autoSkipPadding: 18 } },
          y: {
            grid: { color: CHART_COLORS.grid },
            ticks: { color: CHART_COLORS.tick },
          },
        },
      },
    };
  }, [summary.monthly]);

  const regionChartConfig = useMemo<ChartConfiguration<'doughnut'>>(() => {
    return {
      type: 'doughnut',
      data: {
        labels: topRegions.map((r) => r.key),
        datasets: [
          {
            data: topRegions.map((r) => Math.round(r.revenue)),
            backgroundColor: CHART_COLORS.series,
            borderWidth: 2,
            borderColor: '#FFFFFF',
          },
        ],
      },
      options: {
        cutout: '64%',
        plugins: {
          legend: { position: 'right', align: 'center' },
        },
      },
    };
  }, [topRegions]);

  const periodColumns: TableColumn<Record<string, unknown>>[] = [
    { key: 'label', label: comparisonMode === 'annual' ? 'Fiscal Year' : 'Period' },
    {
      key: 'revenue',
      label: 'Revenue',
      numeric: true,
      render: (r) => formatCurrency(Number(r.revenue)),
    },
    {
      key: 'expenses',
      label: 'Expenses',
      numeric: true,
      render: (r) => formatCurrency(Number(r.expenses)),
    },
    {
      key: 'profit',
      label: 'Net Profit',
      numeric: true,
      render: (r) => (
        <span className={Number(r.profit) >= 0 ? 'text-[#146C53] font-medium' : 'text-[#B83838] font-medium'}>
          {formatCurrency(Number(r.profit))}
        </span>
      ),
    },
    {
      key: 'marginPct',
      label: 'Margin',
      numeric: true,
      render: (r) => `${Number(r.marginPct).toFixed(1)}%`,
    },
    {
      key: 'units',
      label: 'Volume',
      numeric: true,
      render: (r) => formatNumber(Number(r.units)),
    },
    {
      key: 'orders',
      label: 'Transactions',
      numeric: true,
      render: (r) => formatNumber(Number(r.orders)),
    },
  ];

  const periodRows = useMemo(() => {
    if (comparisonMode === 'annual') {
      return summary.annual.map((a) => ({
        label: `FY ${a.year}`,
        revenue: a.revenue,
        expenses: a.expenses,
        profit: a.profit,
        marginPct: a.marginPct,
        units: a.units,
        orders: a.orders,
      }));
    }
    return [...summary.monthly].reverse().map((m) => ({
      label: m.label,
      revenue: m.revenue,
      expenses: m.expenses,
      profit: m.profit,
      marginPct: m.marginPct,
      units: m.units,
      orders: m.orders,
    }));
  }, [summary, comparisonMode]);

  if (!dataset.mappings.revenue) {
    return (
      <div className="bg-white border border-[#DFD7C8] rounded-lg p-10 text-center space-y-3">
        <h2 className="text-lg font-semibold text-[#1E2022]">Revenue Column Not Mapped</h2>
        <p className="text-sm text-[#5F6368] max-w-md mx-auto">
          The active dataset ({dataset.name}) does not have a mapped numeric revenue column yet. Import a dataset with financial fields or map columns in Data Import.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('import')}
          className="px-4 py-2 text-xs font-medium text-white bg-[#146C53] rounded-md hover:bg-[#105743]"
        >
          Go to Data Import
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#1E2022] tracking-tight">Executive Dashboard</h1>
          <p className="text-sm text-[#5F6368] mt-1">
            {dataset.name} · {summary.monthly.length > 0 ? `${summary.monthly[0].label} to ${summary.monthly[summary.monthly.length - 1].label}` : 'All records'}
            {summary.budgetAttainmentPct !== null ? ` · Budget attainment ${summary.budgetAttainmentPct.toFixed(1)}%` : ''}
          </p>
        </div>

        {/* Comparison Cadence Segmented Control */}
        <div className="inline-flex items-center gap-1 p-1 bg-[#F1ECE1] rounded-md">
          <button
            type="button"
            onClick={() => setComparisonMode('monthly')}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
              comparisonMode === 'monthly'
                ? 'bg-white text-[#1E2022] shadow-xs'
                : 'text-[#5F6368] hover:text-[#1E2022]'
            }`}
          >
            Monthly Series
          </button>
          <button
            type="button"
            onClick={() => setComparisonMode('annual')}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
              comparisonMode === 'annual'
                ? 'bg-white text-[#1E2022] shadow-xs'
                : 'text-[#5F6368] hover:text-[#1E2022]'
            }`}
          >
            Annual Comparison
          </button>
        </div>
      </div>

      {/* Primary KPI Strip */}
      <MetricStrip items={kpis} columns={5} />

      {/* Dominant Focal Anchor Chart */}
      <div className="bg-white border border-[#DFD7C8] rounded-lg p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#1E2022]">
              {comparisonMode === 'annual'
                ? 'Annual Revenue, Expense & Profit Comparison'
                : 'Monthly Revenue, Expense & Net Profit Trajectory'}
            </h2>
            <p className="text-xs text-[#72767A] mt-0.5">
              Calculated directly from {dataset.rows.length.toLocaleString()} ledger records
            </p>
          </div>
          {summary.annual.length >= 2 && (
            <span className="text-xs font-mono text-[#146C53] tabular-nums">
              FY {summary.annual[summary.annual.length - 1].year} vs FY {summary.annual[summary.annual.length - 2].year}:{' '}
              {formatPercent(summary.annual[summary.annual.length - 1].yoyGrowthPct, true)}
            </span>
          )}
        </div>
        {summary.hasDate && summary.monthly.length > 0 ? (
          <ChartCanvas config={primaryChartConfig} height={320} />
        ) : (
          <div className="py-12 text-center text-sm text-[#72767A]">
            Map a valid date column to render monthly and annual time-series comparisons.
          </div>
        )}
      </div>

      {/* Secondary Row: Volume + Regional Share */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-[#DFD7C8] rounded-lg p-5 space-y-3">
          <div>
            <h2 className="text-sm font-semibold text-[#1E2022]">Sales Volume Velocity</h2>
            <p className="text-xs text-[#72767A]">Monthly unit volume across all active channels</p>
          </div>
          <ChartCanvas config={volumeChartConfig} height={240} />
        </div>

        <div className="bg-white border border-[#DFD7C8] rounded-lg p-5 space-y-3">
          <div>
            <h2 className="text-sm font-semibold text-[#1E2022]">Regional Revenue Mix</h2>
            <p className="text-xs text-[#72767A]">Share of total top-line revenue</p>
          </div>
          {topRegions.length > 0 ? (
            <ChartCanvas config={regionChartConfig} height={240} />
          ) : (
            <div className="h-[240px] flex items-center justify-center text-xs text-[#72767A]">
              No region column mapped in this dataset.
            </div>
          )}
        </div>
      </div>

      {/* Period Comparison Ledger */}
      <div className="space-y-3">
        <h2 className="text-base font-semibold text-[#1E2022]">
          {comparisonMode === 'annual' ? 'Annual Summary Ledger' : 'Monthly Performance Breakdown'}
        </h2>
        <DataTable
          columns={periodColumns}
          rows={periodRows}
          pageSize={12}
          searchable={false}
          emptyMessage="No dated financial periods available."
        />
      </div>
    </div>
  );
};
