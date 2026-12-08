import React, { useMemo, useState } from 'react';
import type { ChartConfiguration } from 'chart.js';
import { AlertTriangle } from 'lucide-react';
import {
  computeExecutiveSummary,
  computeForecast,
  formatCurrency,
  formatNumber,
} from '../engine/analytics';
import { Dataset } from '../types/bizmetrics';
import { CHART_COLORS, ChartCanvas } from '../components/ChartCanvas';
import { KpiItem, MetricStrip } from '../components/MetricStrip';
import { DataTable, TableColumn } from '../components/DataTable';

interface ForecastingLabModuleProps {
  dataset: Dataset;
}

export const ForecastingLabModule: React.FC<ForecastingLabModuleProps> = ({ dataset }) => {
  const [metric, setMetric] = useState<'revenue' | 'profit' | 'units'>('revenue');
  const [horizon, setHorizon] = useState<number>(6);
  const [maWindow, setMaWindow] = useState<number>(3);
  const [alpha, setAlpha] = useState<number>(0.35);
  const [beta, setBeta] = useState<number>(0.15);
  const [conservativePct, setConservativePct] = useState<number>(88);
  const [optimisticPct, setOptimisticPct] = useState<number>(112);

  const [showMA, setShowMA] = useState(true);
  const [showExp, setShowExp] = useState(true);
  const [showReg, setShowReg] = useState(true);
  const [showBounds, setShowBounds] = useState(true);

  const exec = useMemo(() => computeExecutiveSummary(dataset), [dataset]);

  const forecast = useMemo(
    () =>
      computeForecast(
        exec.monthly,
        metric,
        horizon,
        maWindow,
        alpha,
        beta,
        conservativePct / 100,
        optimisticPct / 100
      ),
    [exec.monthly, metric, horizon, maWindow, alpha, beta, conservativePct, optimisticPct]
  );

  const isCurrency = metric !== 'units';
  const fmt = (v: number) => (isCurrency ? formatCurrency(v, true) : formatNumber(Math.round(v)));
  const fmtFull = (v: number) => (isCurrency ? formatCurrency(v) : formatNumber(Math.round(v)));

  const kpis: KpiItem[] = [
    {
      label: `${horizon}-Mo Baseline Estimate`,
      value: fmt(forecast.projectedTotalBaseline),
      context: 'Holt double exponential smoothing',
      tone: 'emerald',
    },
    {
      label: 'Conservative Scenario',
      value: fmt(forecast.projectedTotalConservative),
      context: `${conservativePct}% sensitivity band`,
      tone: 'charcoal',
    },
    {
      label: 'Optimistic Scenario',
      value: fmt(forecast.projectedTotalOptimistic),
      context: `${optimisticPct}% sensitivity band`,
      tone: 'purple',
    },
    {
      label: 'Linear Fit (R² / MAPE)',
      value: `${(forecast.rSquared * 100).toFixed(1)}%`,
      context: `MAPE ${forecast.mapeLinear.toFixed(1)}% · Slope ${forecast.slopePerMonth >= 0 ? '+' : ''}${fmt(forecast.slopePerMonth)}/mo`,
      tone: 'charcoal',
    },
  ];

  const mainForecastConfig = useMemo<ChartConfiguration<'line'>>(() => {
    const datasets: ChartConfiguration<'line'>['data']['datasets'] = [
      {
        label: 'Observed Historical',
        data: forecast.points.map((p) => (p.actual !== null ? Math.round(p.actual) : null)),
        borderColor: CHART_COLORS.charcoal,
        backgroundColor: 'transparent',
        borderWidth: 2.25,
        pointRadius: 2.5,
        tension: 0.2,
      },
    ];

    if (showExp) {
      datasets.push({
        label: 'Exponential Smoothing (Baseline)',
        data: forecast.points.map((p) => (p.expSmoothing !== null ? Math.round(p.expSmoothing) : null)),
        borderColor: CHART_COLORS.emerald,
        backgroundColor: 'transparent',
        borderWidth: 2,
        borderDash: [4, 3],
        pointRadius: 2,
        tension: 0.2,
      });
    }

    if (showReg) {
      datasets.push({
        label: 'OLS Linear Regression',
        data: forecast.points.map((p) => (p.linearReg !== null ? Math.round(p.linearReg) : null)),
        borderColor: CHART_COLORS.purple,
        backgroundColor: 'transparent',
        borderWidth: 1.75,
        pointRadius: 0,
        tension: 0,
      });
    }

    if (showMA) {
      datasets.push({
        label: `${maWindow}-Mo Moving Average`,
        data: forecast.points.map((p) => (p.movingAvg !== null ? Math.round(p.movingAvg) : null)),
        borderColor: CHART_COLORS.amber,
        backgroundColor: 'transparent',
        borderWidth: 1.5,
        borderDash: [2, 3],
        pointRadius: 0,
        tension: 0.2,
      });
    }

    if (showBounds) {
      datasets.push({
        label: '90% Upper Interval',
        data: forecast.points.map((p) => (p.upperBound !== null ? Math.round(p.upperBound) : null)),
        borderColor: 'rgba(107, 91, 140, 0.35)',
        backgroundColor: 'rgba(107, 91, 140, 0.08)',
        borderWidth: 1,
        borderDash: [3, 3],
        pointRadius: 0,
        fill: '+1',
      });
      datasets.push({
        label: '90% Lower Interval',
        data: forecast.points.map((p) => (p.lowerBound !== null ? Math.round(p.lowerBound) : null)),
        borderColor: 'rgba(107, 91, 140, 0.35)',
        backgroundColor: 'transparent',
        borderWidth: 1,
        borderDash: [3, 3],
        pointRadius: 0,
      });
    }

    return {
      type: 'line',
      data: {
        labels: forecast.points.map((p) => (p.isForecast ? `${p.label} (Est.)` : p.label)),
        datasets,
      },
      options: {
        scales: {
          x: { grid: { display: false }, ticks: { color: CHART_COLORS.tick, maxRotation: 0, autoSkipPadding: 14 } },
          y: {
            grid: { color: CHART_COLORS.grid },
            ticks: {
              color: CHART_COLORS.tick,
              callback: (v) => (isCurrency ? formatCurrency(Number(v), true) : formatNumber(Number(v))),
            },
          },
        },
      },
    };
  }, [forecast.points, showMA, showExp, showReg, showBounds, maWindow, isCurrency]);

  const scenarioPoints = useMemo(() => forecast.points.filter((p) => p.isForecast), [forecast.points]);

  const scenarioConfig = useMemo<ChartConfiguration<'bar'>>(
    () => ({
      type: 'bar',
      data: {
        labels: scenarioPoints.map((p) => p.label),
        datasets: [
          {
            label: `Conservative (${conservativePct}%)`,
            data: scenarioPoints.map((p) => Math.round(p.conservative ?? 0)),
            backgroundColor: '#C9C0AE',
            borderRadius: 3,
          },
          {
            label: 'Baseline Estimate',
            data: scenarioPoints.map((p) => Math.round(p.expSmoothing ?? 0)),
            backgroundColor: CHART_COLORS.emerald,
            borderRadius: 3,
          },
          {
            label: `Optimistic (${optimisticPct}%)`,
            data: scenarioPoints.map((p) => Math.round(p.optimistic ?? 0)),
            backgroundColor: CHART_COLORS.purple,
            borderRadius: 3,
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
              callback: (v) => (isCurrency ? formatCurrency(Number(v), true) : formatNumber(Number(v))),
            },
          },
        },
      },
    }),
    [scenarioPoints, conservativePct, optimisticPct, isCurrency]
  );

  const forecastTableCols: TableColumn<Record<string, unknown>>[] = [
    { key: 'label', label: 'Projected Period' },
    { key: 'movingAvg', label: `${maWindow}-Mo MA`, numeric: true, render: (r) => fmtFull(Number(r.movingAvg ?? 0)) },
    { key: 'expSmoothing', label: 'Exp. Smoothing', numeric: true, render: (r) => fmtFull(Number(r.expSmoothing ?? 0)) },
    { key: 'linearReg', label: 'Linear Reg.', numeric: true, render: (r) => fmtFull(Number(r.linearReg ?? 0)) },
    { key: 'conservative', label: 'Conservative', numeric: true, render: (r) => fmtFull(Number(r.conservative ?? 0)) },
    { key: 'optimistic', label: 'Optimistic', numeric: true, render: (r) => fmtFull(Number(r.optimistic ?? 0)) },
  ];

  if (exec.monthly.length < 3) {
    return (
      <div className="bg-white border border-[#DFD7C8] rounded-lg p-10 text-center space-y-2">
        <h2 className="text-lg font-semibold text-[#1E2022]">Insufficient Historical Series</h2>
        <p className="text-sm text-[#5F6368] max-w-md mx-auto">
          Statistical forecasting requires at least 3 historical monthly periods. Ensure your active dataset has a valid mapped date column spanning multiple months.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#1E2022] tracking-tight">Forecasting Lab</h1>
          <p className="text-sm text-[#5F6368] mt-1">
            Statistical trend modeling using Moving Averages, Holt Exponential Smoothing, OLS Regression, and Scenario Ranges.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-[#F1ECE1] rounded-md">
          {(['revenue', 'profit', 'units'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMetric(m)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors capitalize whitespace-nowrap ${
                metric === m ? 'bg-white text-[#1E2022] shadow-xs' : 'text-[#5F6368] hover:text-[#1E2022]'
              }`}
            >
              {m === 'units' ? 'Sales Volume' : m}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-[#FAF5EB] border border-[#E5D7BC] rounded-lg p-4 flex items-start gap-3">
        <AlertTriangle className="w-4 h-4 text-[#B4691E] shrink-0 mt-0.5" />
        <div className="text-xs text-[#59462A] space-y-1">
          <p className="font-semibold text-[#3F301B]">Statistical Estimates Only — Not Guaranteed Outcomes</p>
          <p>
            All projections below are mathematical extrapolations of {forecast.sampleSize} historical months in the active dataset. Future demand, pricing changes, seasonality shifts, and macroeconomic events can diverge substantially from historical trend models.
          </p>
        </div>
      </div>

      <MetricStrip items={kpis} columns={4} />

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="bg-white border border-[#DFD7C8] rounded-lg p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[#1E2022]">Model Parameters</h2>

          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-[#4B4E52]">Forecast Horizon</span>
                <span className="font-mono font-semibold tabular-nums">{horizon} months</span>
              </div>
              <input
                type="range"
                min={3}
                max={12}
                value={horizon}
                onChange={(e) => setHorizon(Number(e.target.value))}
                className="w-full accent-[#146C53]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-[#4B4E52]">Moving Average Window (k)</span>
                <span className="font-mono font-semibold tabular-nums">{maWindow} mo</span>
              </div>
              <input
                type="range"
                min={2}
                max={6}
                value={maWindow}
                onChange={(e) => setMaWindow(Number(e.target.value))}
                className="w-full accent-[#146C53]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-[#4B4E52]">Smoothing Level (α)</span>
                <span className="font-mono font-semibold tabular-nums">{alpha.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.1}
                max={0.85}
                step={0.05}
                value={alpha}
                onChange={(e) => setAlpha(Number(e.target.value))}
                className="w-full accent-[#146C53]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-[#4B4E52]">Trend Weight (β)</span>
                <span className="font-mono font-semibold tabular-nums">{beta.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.05}
                max={0.6}
                step={0.05}
                value={beta}
                onChange={(e) => setBeta(Number(e.target.value))}
                className="w-full accent-[#6B5B8C]"
              />
            </div>

            <div className="pt-2 border-t border-[#EAE3D5] grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] text-[#5F6368] mb-1">Conservative (%)</label>
                <input
                  type="number"
                  min={50}
                  max={99}
                  value={conservativePct}
                  onChange={(e) => setConservativePct(Math.max(50, Math.min(99, Number(e.target.value))))}
                  className="w-full px-2 py-1 text-xs font-mono bg-[#FAF8F3] border border-[#DFD7C8] rounded"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#5F6368] mb-1">Optimistic (%)</label>
                <input
                  type="number"
                  min={101}
                  max={160}
                  value={optimisticPct}
                  onChange={(e) => setOptimisticPct(Math.max(101, Math.min(160, Number(e.target.value))))}
                  className="w-full px-2 py-1 text-xs font-mono bg-[#FAF8F3] border border-[#DFD7C8] rounded"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-[#EAE3D5] space-y-1.5">
              <div className="text-xs font-medium text-[#4B4E52]">Visible Series</div>
              <label className="flex items-center gap-2 text-xs text-[#4B4E52] cursor-pointer">
                <input type="checkbox" checked={showExp} onChange={(e) => setShowExp(e.target.checked)} className="accent-[#146C53]" />
                Exponential Smoothing
              </label>
              <label className="flex items-center gap-2 text-xs text-[#4B4E52] cursor-pointer">
                <input type="checkbox" checked={showReg} onChange={(e) => setShowReg(e.target.checked)} className="accent-[#6B5B8C]" />
                Linear Regression
              </label>
              <label className="flex items-center gap-2 text-xs text-[#4B4E52] cursor-pointer">
                <input type="checkbox" checked={showMA} onChange={(e) => setShowMA(e.target.checked)} className="accent-[#B4691E]" />
                Moving Average
              </label>
              <label className="flex items-center gap-2 text-xs text-[#4B4E52] cursor-pointer">
                <input type="checkbox" checked={showBounds} onChange={(e) => setShowBounds(e.target.checked)} className="accent-[#6B5B8C]" />
                90% Prediction Band
              </label>
            </div>
          </div>
        </div>

        <div className="lg:col-span-3 bg-white border border-[#DFD7C8] rounded-lg p-5 space-y-3">
          <div>
            <h2 className="text-base font-semibold text-[#1E2022]">Historical Fit & Trend Projections</h2>
            <p className="text-xs text-[#72767A]">
              Comparing Moving Average, Double Exponential Smoothing, and OLS Linear Regression
            </p>
          </div>
          <ChartCanvas config={mainForecastConfig} height={340} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#DFD7C8] rounded-lg p-5 space-y-3">
          <div>
            <h2 className="text-base font-semibold text-[#1E2022]">Scenario Comparison ({horizon}-Month Horizon)</h2>
            <p className="text-xs text-[#72767A]">Sensitivity bands applied to baseline exponential smoothing projections</p>
          </div>
          <ChartCanvas config={scenarioConfig} height={250} />
        </div>

        <div className="bg-white border border-[#DFD7C8] rounded-lg p-5 space-y-4">
          <h2 className="text-base font-semibold text-[#1E2022]">Model Error Diagnostics & Limitations</h2>
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 bg-[#FAF8F3] border border-[#EAE3D5] rounded-md">
              <div className="text-[11px] text-[#72767A]">OLS Reg RMSE</div>
              <div className="text-sm font-mono font-semibold text-[#1E2022] tabular-nums mt-0.5">
                {fmt(forecast.rmseLinear)}
              </div>
            </div>
            <div className="p-3 bg-[#FAF8F3] border border-[#EAE3D5] rounded-md">
              <div className="text-[11px] text-[#72767A]">Exp Smooth RMSE</div>
              <div className="text-sm font-mono font-semibold text-[#1E2022] tabular-nums mt-0.5">
                {fmt(forecast.rmseExpSmooth)}
              </div>
            </div>
            <div className="p-3 bg-[#FAF8F3] border border-[#EAE3D5] rounded-md">
              <div className="text-[11px] text-[#72767A]">Moving Avg RMSE</div>
              <div className="text-sm font-mono font-semibold text-[#1E2022] tabular-nums mt-0.5">
                {fmt(forecast.rmseMovingAvg)}
              </div>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-[#EAE3D5]">
            <h3 className="text-xs font-semibold text-[#4B4E52]">Key Assumptions & Limitations</h3>
            <ul className="space-y-1.5 text-xs text-[#5F6368] list-disc pl-4">
              {forecast.assumptions.map((note, idx) => (
                <li key={idx}>{note}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-base font-semibold text-[#1E2022]">Projected Period Schedule (Estimates)</h2>
        <DataTable
          columns={forecastTableCols}
          rows={scenarioPoints as unknown as Record<string, unknown>[]}
          pageSize={12}
          searchable={false}
        />
      </div>
    </div>
  );
};
