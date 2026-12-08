import React, { useMemo, useState } from 'react';
import type { ChartConfiguration } from 'chart.js';
import {
  computeFinancialAnalysis,
  formatCurrency,
  formatNumber,
  formatPercent,
} from '../engine/analytics';
import { Dataset } from '../types/bizmetrics';
import { CHART_COLORS, ChartCanvas } from '../components/ChartCanvas';
import { KpiItem, MetricStrip } from '../components/MetricStrip';
import { DataTable, TableColumn } from '../components/DataTable';

interface FinancialAnalyticsModuleProps {
  dataset: Dataset;
}

export const FinancialAnalyticsModule: React.FC<FinancialAnalyticsModuleProps> = ({ dataset }) => {
  const [fixedCostSharePct, setFixedCostSharePct] = useState<number>(35);

  const fin = useMemo(
    () => computeFinancialAnalysis(dataset, fixedCostSharePct / 100),
    [dataset, fixedCostSharePct]
  );

  const kpis: KpiItem[] = [
    {
      label: 'Net Profit Margin',
      value: `${fin.profitMarginPct.toFixed(1)}%`,
      context: `Net profit ${formatCurrency(fin.netProfit, true)}`,
      tone: fin.profitMarginPct >= 20 ? 'emerald' : 'charcoal',
    },
    {
      label: 'Contribution Margin',
      value: `${(fin.contributionMarginRatio * 100).toFixed(1)}%`,
      context: `Variable cost ratio ${(fin.variableCostRatio * 100).toFixed(1)}%`,
      tone: 'purple',
    },
    {
      label: 'Break-Even Revenue',
      value: fin.breakEvenRevenue !== null ? formatCurrency(fin.breakEvenRevenue, true) : '—',
      context:
        fin.breakEvenUnits !== null
          ? `~${formatNumber(Math.ceil(fin.breakEvenUnits))} units required`
          : 'Requires positive margin',
      tone: 'charcoal',
    },
    {
      label: 'Margin of Safety',
      value: fin.marginOfSafetyPct !== null ? `${fin.marginOfSafetyPct.toFixed(1)}%` : '—',
      context:
        fin.budgetVariancePct !== null
          ? `Budget var ${formatPercent(fin.budgetVariancePct, true)}`
          : 'Above break-even threshold',
      tone: (fin.marginOfSafetyPct ?? 0) >= 25 ? 'emerald' : 'amber',
    },
  ];

  const cashFlowConfig = useMemo<ChartConfiguration<'bar' | 'line'>>(
    () => ({
      type: 'bar',
      data: {
        labels: fin.cashFlowMonthly.map((c) => c.label),
        datasets: [
          {
            type: 'bar',
            label: 'Monthly Net Cash Flow',
            data: fin.cashFlowMonthly.map((c) => Math.round(c.netCashFlow)),
            backgroundColor: fin.cashFlowMonthly.map((c) =>
              c.netCashFlow >= 0 ? CHART_COLORS.emerald : CHART_COLORS.crimson
            ),
            borderRadius: 3,
            yAxisID: 'y',
          },
          {
            type: 'line',
            label: 'Cumulative Cash Flow',
            data: fin.cashFlowMonthly.map((c) => Math.round(c.cumulativeCashFlow)),
            borderColor: CHART_COLORS.purple,
            backgroundColor: 'transparent',
            borderWidth: 2.25,
            tension: 0.25,
            pointRadius: 2,
            yAxisID: 'y1',
          },
        ],
      },
      options: {
        scales: {
          x: { grid: { display: false }, ticks: { color: CHART_COLORS.tick, maxRotation: 0 } },
          y: {
            position: 'left',
            grid: { color: CHART_COLORS.grid },
            ticks: { color: CHART_COLORS.tick, callback: (v) => formatCurrency(Number(v), true) },
          },
          y1: {
            position: 'right',
            grid: { drawOnChartArea: false },
            ticks: { color: CHART_COLORS.purple, callback: (v) => formatCurrency(Number(v), true) },
          },
        },
      },
    }),
    [fin.cashFlowMonthly]
  );

  const cvpConfig = useMemo<ChartConfiguration<'line'>>(() => {
    const maxRev = Math.max(fin.totalRevenue * 1.25, (fin.breakEvenRevenue ?? 0) * 1.4, 10000);
    const steps = 8;
    const labels: string[] = [];
    const revLine: number[] = [];
    const totalCostLine: number[] = [];
    const fixedLine: number[] = [];

    for (let i = 0; i <= steps; i++) {
      const revPoint = (maxRev / steps) * i;
      labels.push(formatCurrency(revPoint, true));
      revLine.push(Math.round(revPoint));
      totalCostLine.push(Math.round(fin.fixedCosts + revPoint * fin.variableCostRatio));
      fixedLine.push(Math.round(fin.fixedCosts));
    }

    return {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Total Revenue',
            data: revLine,
            borderColor: CHART_COLORS.emerald,
            borderWidth: 2.2,
            pointRadius: 2.5,
            tension: 0,
          },
          {
            label: 'Total Cost (Fixed + Variable)',
            data: totalCostLine,
            borderColor: CHART_COLORS.purple,
            borderWidth: 2.2,
            pointRadius: 2.5,
            tension: 0,
          },
          {
            label: 'Fixed Overhead Baseline',
            data: fixedLine,
            borderColor: CHART_COLORS.slateWarm,
            borderDash: [6, 4],
            borderWidth: 1.5,
            pointRadius: 0,
          },
        ],
      },
      options: {
        scales: {
          x: {
            title: { display: true, text: 'Revenue Scale', color: CHART_COLORS.tick, font: { size: 11 } },
            grid: { display: false },
            ticks: { color: CHART_COLORS.tick },
          },
          y: {
            grid: { color: CHART_COLORS.grid },
            ticks: { color: CHART_COLORS.tick, callback: (v) => formatCurrency(Number(v), true) },
          },
        },
      },
    };
  }, [fin]);

  const budgetConfig = useMemo<ChartConfiguration<'bar'>>(
    () => ({
      type: 'bar',
      data: {
        labels: fin.cashFlowMonthly.map((c) => c.label),
        datasets: [
          {
            label: 'Actual Revenue',
            data: fin.cashFlowMonthly.map((c) => Math.round(c.inflow)),
            backgroundColor: CHART_COLORS.emerald,
            borderRadius: 3,
          },
          {
            label: 'Budget Target',
            data: fin.cashFlowMonthly.map((c) => Math.round(c.budget)),
            backgroundColor: '#C9C0AE',
            borderRadius: 3,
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
    [fin.cashFlowMonthly]
  );

  const ledgerColumns: TableColumn<Record<string, unknown>>[] = [
    { key: 'label', label: 'Period' },
    { key: 'inflow', label: 'Inflow (Rev)', numeric: true, render: (r) => formatCurrency(Number(r.inflow)) },
    { key: 'outflow', label: 'Outflow (Exp)', numeric: true, render: (r) => formatCurrency(Number(r.outflow)) },
    {
      key: 'netCashFlow',
      label: 'Net Cash Flow',
      numeric: true,
      render: (r) => (
        <span className={Number(r.netCashFlow) >= 0 ? 'text-[#146C53] font-medium' : 'text-[#B83838] font-medium'}>
          {formatCurrency(Number(r.netCashFlow))}
        </span>
      ),
    },
    {
      key: 'cumulativeCashFlow',
      label: 'Cumulative Cash',
      numeric: true,
      render: (r) => formatCurrency(Number(r.cumulativeCashFlow)),
    },
    { key: 'budget', label: 'Budget Target', numeric: true, render: (r) => formatCurrency(Number(r.budget)) },
    {
      key: 'variance',
      label: 'Budget Variance',
      numeric: true,
      render: (r) => {
        const v = Number(r.variance);
        return (
          <span className={v >= 0 ? 'text-[#146C53]' : 'text-[#B83838]'}>
            {v >= 0 ? '+' : ''}
            {formatCurrency(v)}
          </span>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#1E2022] tracking-tight">Financial Analytics</h1>
          <p className="text-sm text-[#5F6368] mt-1">
            Operating profitability, cash flow generation, cost-volume-profit break-even model, and budget variance.
          </p>
        </div>

        <div className="flex items-center gap-3 bg-white border border-[#DFD7C8] rounded-md px-3.5 py-2">
          <label htmlFor="fixed-cost-slider" className="text-xs font-medium text-[#4B4E52] whitespace-nowrap">
            Fixed Cost Allocation
          </label>
          <input
            id="fixed-cost-slider"
            type="range"
            min={15}
            max={70}
            step={5}
            value={fixedCostSharePct}
            onChange={(e) => setFixedCostSharePct(Number(e.target.value))}
            className="w-24 accent-[#146C53]"
          />
          <span className="text-xs font-mono font-semibold text-[#1E2022] tabular-nums w-9 text-right">
            {fixedCostSharePct}%
          </span>
        </div>
      </div>

      <MetricStrip items={kpis} columns={4} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#DFD7C8] rounded-lg p-5 space-y-3">
          <div>
            <h2 className="text-base font-semibold text-[#1E2022]">Operating & Cumulative Cash Flow</h2>
            <p className="text-xs text-[#72767A]">Monthly net surplus against running cumulative cash balance</p>
          </div>
          <ChartCanvas config={cashFlowConfig} height={280} />
        </div>

        <div className="bg-white border border-[#DFD7C8] rounded-lg p-5 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#1E2022]">Break-Even Analysis (CVP)</h2>
              <p className="text-xs text-[#72767A]">
                Fixed overhead {formatCurrency(fin.fixedCosts, true)} · Variable ratio {(fin.variableCostRatio * 100).toFixed(1)}%
              </p>
            </div>
            {fin.breakEvenRevenue !== null && (
              <span className="text-xs font-mono font-medium text-[#6B5B8C] tabular-nums shrink-0">
                BEP: {formatCurrency(fin.breakEvenRevenue, true)}
              </span>
            )}
          </div>
          <ChartCanvas config={cvpConfig} height={280} />
        </div>
      </div>

      <div className="bg-white border border-[#DFD7C8] rounded-lg p-5 space-y-3">
        <div>
          <h2 className="text-base font-semibold text-[#1E2022]">Budget vs. Actual Revenue Comparison</h2>
          <p className="text-xs text-[#72767A]">
            {fin.totalBudget > 0
              ? `Total Budget ${formatCurrency(fin.totalBudget)} · Variance ${fin.budgetVariance >= 0 ? '+' : ''}${formatCurrency(fin.budgetVariance)} (${formatPercent(fin.budgetVariancePct, true)})`
              : 'No budget target column mapped in this dataset.'}
          </p>
        </div>
        {fin.totalBudget > 0 ? (
          <ChartCanvas config={budgetConfig} height={250} />
        ) : (
          <div className="py-10 text-center text-xs text-[#72767A]">
            Map a budget or target column during import to populate budget-to-actual variance charts.
          </div>
        )}
      </div>

      <div className="space-y-3">
        <h2 className="text-base font-semibold text-[#1E2022]">Monthly Financial & Cash Flow Statement</h2>
        <DataTable
          columns={ledgerColumns}
          rows={[...fin.cashFlowMonthly].reverse() as unknown as Record<string, unknown>[]}
          pageSize={12}
          searchable={false}
        />
      </div>
    </div>
  );
};
