import React, { useMemo } from 'react';
import type { ChartConfiguration } from 'chart.js';
import {
  ArrowRight,
  BarChart3,
  FileText,
  FolderKanban,
  Landmark,
  LayoutDashboard,
  LayoutGrid,
  SlidersHorizontal,
  TrendingUp,
  Upload,
  Users,
} from 'lucide-react';
import {
  computeCustomerAnalytics,
  computeExecutiveSummary,
  computeForecast,
  formatCurrency,
  formatNumber,
  formatPercent,
} from '../engine/analytics';
import { Dataset, ModuleId } from '../types/bizmetrics';
import { CHART_COLORS, ChartCanvas } from '../components/ChartCanvas';

interface LandingPageModuleProps {
  dataset: Dataset;
  datasetCount: number;
  onNavigate: (mod: ModuleId) => void;
}

const MODULE_DIRECTORY: Array<{
  id: ModuleId;
  index: string;
  title: string;
  summary: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'executive',
    index: '01',
    title: 'Executive Dashboard',
    summary: 'Revenue, expenses, operating profit, YoY/MoM growth, and annual comparisons.',
    icon: LayoutDashboard,
  },
  {
    id: 'import',
    index: '02',
    title: 'Data Import',
    summary: 'Local CSV and JSON ingestion with validation, mapping, and duplicate checks.',
    icon: Upload,
  },
  {
    id: 'cleaning',
    index: '03',
    title: 'Data Cleaning Studio',
    summary: 'Deduplication, missing-value imputation, type casting, filters, and transforms.',
    icon: SlidersHorizontal,
  },
  {
    id: 'sales',
    index: '04',
    title: 'Sales Analytics',
    summary: 'Product matrices, category performance, regional splits, and account share.',
    icon: BarChart3,
  },
  {
    id: 'financial',
    index: '05',
    title: 'Financial Analytics',
    summary: 'Profit margins, cumulative cash flow, CVP break-even, and budget variance.',
    icon: Landmark,
  },
  {
    id: 'customers',
    index: '06',
    title: 'Customer Analytics',
    summary: 'RFM segmentation, purchase frequency, cohort retention, and CLV estimates.',
    icon: Users,
  },
  {
    id: 'forecasting',
    index: '07',
    title: 'Forecasting Lab',
    summary: 'Moving averages, Holt exponential smoothing, OLS regression, and scenarios.',
    icon: TrendingUp,
  },
  {
    id: 'builder',
    index: '08',
    title: 'Dashboard Builder',
    summary: 'Compose and arrange custom KPI tiles, charts, and tables across datasets.',
    icon: LayoutGrid,
  },
  {
    id: 'reports',
    index: '09',
    title: 'Report Studio',
    summary: 'Compile formatted executive briefings with live charts for PDF and CSV export.',
    icon: FileText,
  },
  {
    id: 'workspace',
    index: '10',
    title: 'Dataset Workspace',
    summary: 'Manage imported files, transformation audit logs, projects, and clean exports.',
    icon: FolderKanban,
  },
];

export const LandingPageModule: React.FC<LandingPageModuleProps> = ({
  dataset,
  datasetCount,
  onNavigate,
}) => {
  const exec = useMemo(() => computeExecutiveSummary(dataset), [dataset]);
  const cust = useMemo(() => computeCustomerAnalytics(dataset), [dataset]);
  const forecast = useMemo(() => computeForecast(exec.monthly, 'revenue', 6), [exec.monthly]);

  const heroChartConfig = useMemo<ChartConfiguration<'line'>>(
    () => ({
      type: 'line',
      data: {
        labels: exec.monthly.map((m) => m.label),
        datasets: [
          {
            label: 'Revenue',
            data: exec.monthly.map((m) => Math.round(m.revenue)),
            borderColor: CHART_COLORS.emerald,
            backgroundColor: CHART_COLORS.emeraldFill,
            fill: true,
            borderWidth: 2,
            tension: 0.28,
            pointRadius: 2,
          },
          {
            label: 'Net Profit',
            data: exec.monthly.map((m) => Math.round(m.profit)),
            borderColor: CHART_COLORS.purple,
            backgroundColor: 'transparent',
            borderWidth: 2,
            tension: 0.28,
            pointRadius: 2,
          },
        ],
      },
      options: {
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: CHART_COLORS.tick, maxRotation: 0, autoSkipPadding: 18 },
          },
          y: {
            grid: { color: CHART_COLORS.grid },
            ticks: { color: CHART_COLORS.tick, callback: (v) => formatCurrency(Number(v), true) },
          },
        },
      },
    }),
    [exec.monthly]
  );

  return (
    <div className="w-full min-h-screen bg-[#FAF8F3] text-[#1E2022] flex flex-col m-0 p-0">
      {/* Edge-to-Edge 3-Zone Top Bar */}
      <header className="w-full h-16 bg-white border-b border-[#DFD7C8] px-6 lg:px-10 flex items-center justify-between gap-8 sticky top-0 z-30">
        <button
          type="button"
          onClick={() => onNavigate('landing')}
          className="text-xl font-bold tracking-tight text-[#1E2022] whitespace-nowrap shrink-0 font-[var(--font-display)]"
        >
          BizMetrics
        </button>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4B4E52]" aria-label="Landing Navigation">
          <button
            type="button"
            onClick={() => onNavigate('executive')}
            className="hover:text-[#146C53] transition-colors whitespace-nowrap shrink-0"
          >
            Executive
          </button>
          <button
            type="button"
            onClick={() => onNavigate('sales')}
            className="hover:text-[#146C53] transition-colors whitespace-nowrap shrink-0"
          >
            Sales & Finance
          </button>
          <button
            type="button"
            onClick={() => onNavigate('cleaning')}
            className="hover:text-[#146C53] transition-colors whitespace-nowrap shrink-0"
          >
            Data Studio
          </button>
          <button
            type="button"
            onClick={() => onNavigate('forecasting')}
            className="hover:text-[#146C53] transition-colors whitespace-nowrap shrink-0"
          >
            Forecasting
          </button>
          <button
            type="button"
            onClick={() => onNavigate('reports')}
            className="hover:text-[#146C53] transition-colors whitespace-nowrap shrink-0"
          >
            Reports
          </button>
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('executive')}
            className="px-4 py-2 text-xs font-medium text-white bg-[#146C53] rounded-md hover:bg-[#105743] transition-colors whitespace-nowrap shrink-0"
          >
            Open Dashboard
          </button>
        </div>
      </header>

      {/* Full-Bleed Edge-to-Edge Hero Split (Zero Left/Right Gap) */}
      <section className="w-full grid grid-cols-1 lg:grid-cols-12 items-stretch border-b border-[#DFD7C8] bg-[#FAF8F3]">
        <div className="lg:col-span-6 px-6 lg:px-10 py-12 lg:py-16 flex flex-col justify-between gap-8 border-b lg:border-b-0 lg:border-r border-[#DFD7C8]">
          <div className="space-y-5">
            <div className="text-xs font-medium text-[#6B5B8C]">
              Local-First Business Intelligence · Browser Storage · Zero Cloud Dependencies
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-semibold tracking-tight text-[#1E2022] leading-[1.14]">
              Financial clarity and statistical forecasting directly from your local files.
            </h1>
            <p className="text-base text-[#4B4E52] leading-relaxed max-w-2xl">
              Import CSV or JSON ledgers, clean and standardize messy datasets, evaluate profitability and customer cohorts, build custom dashboards, and export executive PDF reports—all computed transparently inside your browser.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('executive')}
              className="px-5 py-2.5 text-sm font-medium text-white bg-[#146C53] rounded-md hover:bg-[#105743] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              Launch Executive Dashboard
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('import')}
              className="px-5 py-2.5 text-sm font-medium text-[#1E2022] bg-white border border-[#DFD7C8] rounded-md hover:bg-[#F1ECE1] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Upload className="w-4 h-4 text-[#6B5B8C]" />
              Import CSV / JSON
            </button>
          </div>
        </div>

        {/* Live Calculated Preview Panel */}
        <div className="lg:col-span-6 bg-white px-6 lg:px-10 py-10 flex flex-col justify-between gap-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#1E2022]">Live Active Ledger Snapshot</h2>
              <p className="text-xs text-[#72767A] mt-0.5">
                {dataset.name} · {dataset.rows.length.toLocaleString()} records · {datasetCount} local datasets ready
              </p>
            </div>
            <span className="text-xs font-mono font-medium text-[#146C53] tabular-nums">
              Margin {exec.profitMarginPct.toFixed(1)}%
            </span>
          </div>

          <ChartCanvas config={heroChartConfig} height={270} />

          <div className="pt-4 border-t border-[#EAE3D5] flex flex-wrap items-center justify-between gap-3 text-xs text-[#5F6368]">
            <span>All figures dynamically computed from loaded rows</span>
            <button
              type="button"
              onClick={() => onNavigate('forecasting')}
              className="font-medium text-[#6B5B8C] hover:underline inline-flex items-center gap-1"
            >
              Inspect 6-Month Statistical Forecast
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Full-Bleed 4-Column Live KPI Strip Below Hero */}
      <section className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-white border-b border-[#DFD7C8] divide-y sm:divide-y-0 sm:divide-x divide-[#DFD7C8]">
        <div className="px-6 lg:px-10 py-6 space-y-1.5">
          <div className="text-xs font-medium text-[#5F6368]">Observed Revenue</div>
          <div className="text-2xl font-mono font-semibold text-[#146C53] tabular-nums">
            {formatCurrency(exec.totalRevenue, true)}
          </div>
          <div className="text-xs text-[#72767A]">
            {formatNumber(exec.orderCount)} transactions · YoY {formatPercent(exec.yoyGrowthPct, true)}
          </div>
        </div>

        <div className="px-6 lg:px-10 py-6 space-y-1.5">
          <div className="text-xs font-medium text-[#5F6368]">Net Operating Profit</div>
          <div className="text-2xl font-mono font-semibold text-[#1E2022] tabular-nums">
            {formatCurrency(exec.totalProfit, true)}
          </div>
          <div className="text-xs text-[#72767A]">
            {exec.profitMarginPct.toFixed(1)}% margin after {formatCurrency(exec.totalExpenses, true)} expenses
          </div>
        </div>

        <div className="px-6 lg:px-10 py-6 space-y-1.5">
          <div className="text-xs font-medium text-[#5F6368]">Active Customer Accounts</div>
          <div className="text-2xl font-mono font-semibold text-[#6B5B8C] tabular-nums">
            {formatNumber(cust.totalCustomers)}
          </div>
          <div className="text-xs text-[#72767A]">
            {cust.repeatRatePct.toFixed(1)}% repeat rate · Est. CLV {formatCurrency(cust.avgClv, true)}
          </div>
        </div>

        <div className="px-6 lg:px-10 py-6 space-y-1.5">
          <div className="text-xs font-medium text-[#5F6368]">6-Month Revenue Estimate</div>
          <div className="text-2xl font-mono font-semibold text-[#1E2022] tabular-nums">
            {formatCurrency(forecast.projectedTotalBaseline, true)}
          </div>
          <div className="text-xs text-[#72767A]">
            Holt smoothing estimate · R² {(forecast.rSquared * 100).toFixed(1)}% (non-guaranteed)
          </div>
        </div>
      </section>

      {/* Full-Bleed 10-Module Platform Directory */}
      <section className="w-full flex-1 bg-[#FAF8F3]">
        <div className="w-full px-6 lg:px-10 py-6 border-b border-[#DFD7C8] flex flex-wrap items-end justify-between gap-4 bg-[#F1ECE1]/60">
          <div>
            <h2 className="text-lg font-semibold text-[#1E2022]">Complete Analytical Suite</h2>
            <p className="text-xs text-[#5F6368] mt-0.5">
              Select any module to open the full-width workspace directly on your active local dataset.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('workspace')}
            className="text-xs font-medium text-[#146C53] hover:underline whitespace-nowrap"
          >
            Manage Datasets & Projects
          </button>
        </div>

        <div className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 border-b border-[#DFD7C8]">
          {MODULE_DIRECTORY.map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => onNavigate(mod.id)}
                className="text-left p-6 bg-white hover:bg-[#FAF8F3] border-b sm:border-r border-[#DFD7C8] transition-colors flex flex-col justify-between gap-4 group"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-[#72767A]">
                    <span className="font-mono">{mod.index}</span>
                    <Icon className="w-4 h-4 text-[#146C53] group-hover:translate-x-0.5 transition-transform" />
                  </div>
                  <h3 className="text-sm font-semibold text-[#1E2022] group-hover:text-[#146C53] transition-colors">
                    {mod.title}
                  </h3>
                  <p className="text-xs text-[#5F6368] leading-relaxed">{mod.summary}</p>
                </div>
                <span className="text-xs font-medium text-[#6B5B8C] inline-flex items-center gap-1">
                  Open Module
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Edge-to-Edge Quiet Footer */}
      <footer className="w-full bg-[#F1ECE1] px-6 lg:px-10 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-[#5F6368]">
        <span>BizMetrics · Local-first business intelligence stored privately in your browser</span>
        <div className="flex items-center gap-5">
          <button type="button" onClick={() => onNavigate('import')} className="hover:text-[#1E2022]">
            Import Data
          </button>
          <button type="button" onClick={() => onNavigate('builder')} className="hover:text-[#1E2022]">
            Dashboard Builder
          </button>
          <button type="button" onClick={() => onNavigate('reports')} className="hover:text-[#1E2022]">
            Report Studio
          </button>
        </div>
      </footer>
    </div>
  );
};
