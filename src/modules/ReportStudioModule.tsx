import React, { useMemo, useRef, useState } from 'react';
import type { ChartConfiguration } from 'chart.js';
import { CheckCircle2, Download, FileSpreadsheet, FileText, Save, Trash2 } from 'lucide-react';
import {
  computeCustomerAnalytics,
  computeExecutiveSummary,
  computeFinancialAnalysis,
  computeForecast,
  formatCurrency,
  formatNumber,
  formatPercent,
  groupByField,
} from '../engine/analytics';
import { downloadTextFile } from '../engine/dataframe';
import { Dataset, SavedReport } from '../types/bizmetrics';
import { CHART_COLORS, ChartCanvas } from '../components/ChartCanvas';

interface ReportStudioModuleProps {
  dataset: Dataset;
  reports: SavedReport[];
  onSaveReports: (next: SavedReport[]) => void;
}

const METRIC_OPTIONS = [
  { id: 'revenue', label: 'Total Revenue' },
  { id: 'expenses', label: 'Total Expenses' },
  { id: 'profit', label: 'Net Profit & Margin' },
  { id: 'growth', label: 'Period / YoY Growth' },
  { id: 'volume', label: 'Sales Volume & AOV' },
  { id: 'breakeven', label: 'Break-Even & Safety Margin' },
  { id: 'customer', label: 'Repeat Rate & Est. CLV' },
];

const CHART_OPTIONS = [
  { id: 'trajectory', label: 'Revenue & Profit Trajectory' },
  { id: 'category', label: 'Sales by Category' },
  { id: 'region', label: 'Regional Mix' },
  { id: 'forecast', label: '6-Month Statistical Forecast' },
];

export const ReportStudioModule: React.FC<ReportStudioModuleProps> = ({
  dataset,
  reports,
  onSaveReports,
}) => {
  const [title, setTitle] = useState(`${dataset.name} — Executive Performance Report`);
  const [subtitle, setSubtitle] = useState('Local Business Intelligence Briefing');
  const [author, setAuthor] = useState('Finance & Commercial Analytics');
  const [selectedMetrics, setSelectedMetrics] = useState<string[]>([
    'revenue',
    'expenses',
    'profit',
    'growth',
    'volume',
    'breakeven',
  ]);
  const [selectedCharts, setSelectedCharts] = useState<string[]>(['trajectory', 'category', 'forecast']);
  const [executiveSummary, setExecutiveSummary] = useState(
    'This briefing summarizes observed commercial performance, operating profitability, and statistical demand projections compiled directly from the local dataset.'
  );
  const [assumptions, setAssumptions] = useState(
    'Financial break-even assumes a 35% fixed overhead allocation. Statistical projections are historical trend estimates and do not guarantee future performance.'
  );
  const [toast, setToast] = useState<string | null>(null);

  const canvasRefs = useRef<Record<string, HTMLCanvasElement | null>>({});

  const exec = useMemo(() => computeExecutiveSummary(dataset), [dataset]);
  const fin = useMemo(() => computeFinancialAnalysis(dataset, 0.35), [dataset]);
  const cust = useMemo(() => computeCustomerAnalytics(dataset), [dataset]);
  const forecast = useMemo(() => computeForecast(exec.monthly, 'revenue', 6), [exec.monthly]);
  const byCategory = useMemo(
    () => groupByField(dataset.rows, dataset, dataset.mappings.category),
    [dataset]
  );
  const byRegion = useMemo(
    () => groupByField(dataset.rows, dataset, dataset.mappings.region),
    [dataset]
  );

  const metricRows = useMemo(() => {
    const all: Record<string, { label: string; value: string; detail: string }> = {
      revenue: {
        label: 'Total Revenue',
        value: formatCurrency(exec.totalRevenue),
        detail: `${formatNumber(exec.orderCount)} transactions`,
      },
      expenses: {
        label: 'Total Expenses',
        value: formatCurrency(exec.totalExpenses),
        detail:
          exec.totalRevenue > 0
            ? `${((exec.totalExpenses / exec.totalRevenue) * 100).toFixed(1)}% of revenue`
            : '—',
      },
      profit: {
        label: 'Net Profit',
        value: formatCurrency(exec.totalProfit),
        detail: `${exec.profitMarginPct.toFixed(1)}% operating margin`,
      },
      growth: {
        label: 'Revenue Growth',
        value: formatPercent(exec.yoyGrowthPct, true),
        detail: `MoM latest: ${formatPercent(exec.momGrowthPct, true)}`,
      },
      volume: {
        label: 'Sales Volume',
        value: formatNumber(exec.totalVolume),
        detail: `Average order value ${formatCurrency(exec.avgOrderValue)}`,
      },
      breakeven: {
        label: 'Break-Even Revenue',
        value: fin.breakEvenRevenue !== null ? formatCurrency(fin.breakEvenRevenue) : '—',
        detail:
          fin.marginOfSafetyPct !== null
            ? `Margin of safety ${fin.marginOfSafetyPct.toFixed(1)}%`
            : 'Requires expense mapping',
      },
      customer: {
        label: 'Customer Retention & CLV',
        value: cust.hasCustomerColumn ? `${cust.repeatRatePct.toFixed(1)}% repeat` : '—',
        detail: cust.hasCustomerColumn
          ? `Avg Est. 3-Yr CLV ${formatCurrency(cust.avgClv)}`
          : 'No customer column mapped',
      },
    };
    return selectedMetrics.map((id) => all[id]).filter(Boolean);
  }, [selectedMetrics, exec, fin, cust]);

  const trajectoryConfig = useMemo<ChartConfiguration<'line'>>(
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
            tension: 0.25,
          },
          {
            label: 'Net Profit',
            data: exec.monthly.map((m) => Math.round(m.profit)),
            borderColor: CHART_COLORS.purple,
            borderWidth: 2,
            tension: 0.25,
          },
        ],
      },
      options: {
        animation: false,
        scales: {
          x: { grid: { display: false }, ticks: { color: CHART_COLORS.tick } },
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
        ],
      },
      options: {
        animation: false,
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
    [byCategory]
  );

  const regionConfig = useMemo<ChartConfiguration<'bar'>>(
    () => ({
      type: 'bar',
      data: {
        labels: byRegion.map((r) => r.key),
        datasets: [
          {
            label: 'Regional Revenue',
            data: byRegion.map((r) => Math.round(r.revenue)),
            backgroundColor: CHART_COLORS.purple,
            borderRadius: 4,
          },
        ],
      },
      options: {
        animation: false,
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

  const forecastConfig = useMemo<ChartConfiguration<'line'>>(
    () => ({
      type: 'line',
      data: {
        labels: forecast.points.map((p) => (p.isForecast ? `${p.label} (Est.)` : p.label)),
        datasets: [
          {
            label: 'Observed Revenue',
            data: forecast.points.map((p) => (p.actual !== null ? Math.round(p.actual) : null)),
            borderColor: CHART_COLORS.charcoal,
            borderWidth: 2,
          },
          {
            label: 'Baseline Forecast (Est.)',
            data: forecast.points.map((p) => (p.expSmoothing !== null ? Math.round(p.expSmoothing) : null)),
            borderColor: CHART_COLORS.emerald,
            borderDash: [4, 3],
            borderWidth: 2,
          },
        ],
      },
      options: {
        animation: false,
        scales: {
          x: { grid: { display: false }, ticks: { color: CHART_COLORS.tick } },
          y: {
            grid: { color: CHART_COLORS.grid },
            ticks: { color: CHART_COLORS.tick, callback: (v) => formatCurrency(Number(v), true) },
          },
        },
      },
    }),
    [forecast.points]
  );

  const toggleItem = (list: string[], id: string, setter: (v: string[]) => void) => {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const handleSaveReport = () => {
    const rep: SavedReport = {
      id: `rep_${Date.now()}`,
      title: title.trim() || 'Untitled Business Report',
      subtitle: subtitle.trim(),
      author: author.trim(),
      datasetId: dataset.id,
      createdAt: new Date().toISOString(),
      selectedMetrics,
      selectedCharts,
      executiveSummary,
      assumptions,
    };
    onSaveReports([rep, ...reports]);
    setToast(`Saved "${rep.title}" to local Report Studio archive.`);
  };

  const handleExportCsv = () => {
    const lines: string[] = [];
    lines.push(`"Report Title","${title.replace(/"/g, '""')}"`);
    lines.push(`"Dataset","${dataset.name.replace(/"/g, '""')}"`);
    lines.push(`"Generated","${new Date().toISOString()}"`);
    lines.push('');
    lines.push('"Metric","Value","Context"');
    metricRows.forEach((m) => {
      lines.push(`"${m.label}","${m.value}","${m.detail}"`);
    });
    lines.push('');
    lines.push('"Period","Revenue","Expenses","Net Profit","Margin %"');
    exec.monthly.forEach((m) => {
      lines.push(`"${m.label}",${m.revenue.toFixed(2)},${m.expenses.toFixed(2)},${m.profit.toFixed(2)},${m.marginPct.toFixed(2)}`);
    });

    downloadTextFile(
      lines.join('\n'),
      `${title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.csv`,
      'text/csv;charset=utf-8;'
    );
    setToast('Exported CSV report summary.');
  };

  const handleExportPdf = async () => {
    const [{ jsPDF }, { default: autoTable }] = await Promise.all([
      import('jspdf'),
      import('jspdf-autotable'),
    ]);
    const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    let y = 48;

    doc.setFillColor(241, 236, 225);
    doc.rect(0, 0, pageWidth, 88, 'F');
    doc.setTextColor(30, 32, 34);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.text(title || 'BizMetrics Executive Report', 40, 42);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(95, 99, 104);
    doc.text(
      `${subtitle}  |  Prepared by: ${author}  |  Date: ${new Date().toLocaleDateString()}`,
      40,
      64
    );

    y = 112;

    doc.setTextColor(30, 32, 34);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('Executive Summary', 40, y);
    y += 16;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(75, 78, 82);
    const summaryLines = doc.splitTextToSize(executiveSummary, pageWidth - 80);
    doc.text(summaryLines, 40, y);
    y += summaryLines.length * 14 + 16;

    if (metricRows.length > 0) {
      doc.setTextColor(30, 32, 34);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.text('Key Performance Indicators', 40, y);
      y += 8;

      autoTable(doc, {
        startY: y,
        head: [['Metric', 'Observed Value', 'Analytical Context']],
        body: metricRows.map((m) => [m.label, m.value, m.detail]),
        theme: 'grid',
        headStyles: { fillColor: [20, 108, 83], textColor: 255, fontSize: 9 },
        styles: { fontSize: 9, cellPadding: 6, textColor: [30, 32, 34] },
        margin: { left: 40, right: 40 },
      });
      y = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 120;
      y += 22;
    }

    for (const chartId of selectedCharts) {
      const canvas = canvasRefs.current[chartId];
      const meta = CHART_OPTIONS.find((c) => c.id === chartId);
      if (!canvas || !meta) continue;

      if (y > 600) {
        doc.addPage();
        y = 48;
      }

      doc.setTextColor(30, 32, 34);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text(meta.label, 40, y);
      y += 10;

      const imgData = canvas.toDataURL('image/png', 1.0);
      doc.addImage(imgData, 'PNG', 40, y, pageWidth - 80, 175);
      y += 195;
    }

    if (y > 700) {
      doc.addPage();
      y = 48;
    }
    doc.setDrawColor(223, 215, 200);
    doc.line(40, y, pageWidth - 40, y);
    y += 16;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(107, 91, 140);
    doc.text('Assumptions & Statistical Limitations', 40, y);
    y += 12;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(95, 99, 104);
    const assumptionLines = doc.splitTextToSize(assumptions, pageWidth - 80);
    doc.text(assumptionLines, 40, y);

    doc.save(`${title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.pdf`);
    setToast('Exported formatted PDF report with embedded charts and KPI tables.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#1E2022] tracking-tight">Report Studio</h1>
          <p className="text-sm text-[#5F6368] mt-1">
            Assemble curated business briefings with live KPIs, embedded charts, and commentary for PDF or CSV export.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSaveReport}
            className="px-3.5 py-2 text-xs font-medium text-[#1E2022] bg-white border border-[#DFD7C8] rounded-md hover:bg-[#F1ECE1] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5 text-[#6B5B8C]" />
            Save Draft
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="px-3.5 py-2 text-xs font-medium text-[#1E2022] bg-white border border-[#DFD7C8] rounded-md hover:bg-[#F1ECE1] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-[#146C53]" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            className="px-4 py-2 text-xs font-medium text-white bg-[#146C53] rounded-md hover:bg-[#105743] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export PDF Report
          </button>
        </div>
      </div>

      {toast && (
        <div className="px-4 py-2.5 bg-[#E8F3EE] border border-[#BDDCCF] rounded-md flex items-center justify-between text-xs text-[#146C53]">
          <span className="inline-flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4" />
            {toast}
          </span>
          <button type="button" onClick={() => setToast(null)} className="hover:underline">
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="space-y-6">
          <div className="bg-white border border-[#DFD7C8] rounded-lg p-5 space-y-4">
            <h2 className="text-sm font-semibold text-[#1E2022]">Report Configuration</h2>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[#4B4E52] mb-1">Report Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs bg-[#FAF8F3] border border-[#DFD7C8] rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4B4E52] mb-1">Subtitle</label>
                <input
                  type="text"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs bg-[#FAF8F3] border border-[#DFD7C8] rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4B4E52] mb-1">Prepared By</label>
                <input
                  type="text"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs bg-[#FAF8F3] border border-[#DFD7C8] rounded-md"
                />
              </div>

              <div className="pt-2 border-t border-[#EAE3D5]">
                <span className="block text-xs font-semibold text-[#4B4E52] mb-2">Included KPI Metrics</span>
                <div className="space-y-1.5">
                  {METRIC_OPTIONS.map((opt) => (
                    <label key={opt.id} className="flex items-center gap-2 text-xs text-[#4B4E52] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedMetrics.includes(opt.id)}
                        onChange={() => toggleItem(selectedMetrics, opt.id, setSelectedMetrics)}
                        className="accent-[#146C53]"
                      />
                      {opt.label}
                    </label>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-[#EAE3D5]">
                <span className="block text-xs font-semibold text-[#4B4E52] mb-2">Embedded Charts</span>
                <div className="space-y-1.5">
                  {CHART_OPTIONS.map((opt) => (
                    <label key={opt.id} className="flex items-center gap-2 text-xs text-[#4B4E52] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedCharts.includes(opt.id)}
                        onChange={() => toggleItem(selectedCharts, opt.id, setSelectedCharts)}
                        className="accent-[#6B5B8C]"
                      />
                      {opt.label}
                    </label>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-[#EAE3D5]">
                <label className="block text-xs font-medium text-[#4B4E52] mb-1">Executive Narrative</label>
                <textarea
                  rows={4}
                  value={executiveSummary}
                  onChange={(e) => setExecutiveSummary(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-[#FAF8F3] border border-[#DFD7C8] rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4B4E52] mb-1">Assumptions & Caveats</label>
                <textarea
                  rows={3}
                  value={assumptions}
                  onChange={(e) => setAssumptions(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-[#FAF8F3] border border-[#DFD7C8] rounded-md"
                />
              </div>
            </div>
          </div>

          <div className="bg-white border border-[#DFD7C8] rounded-lg p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#1E2022]">Saved Reports ({reports.length})</h2>
            {reports.length === 0 ? (
              <p className="text-xs text-[#72767A]">No saved drafts yet. Click "Save Draft" above to store a snapshot.</p>
            ) : (
              <ul className="divide-y divide-[#EAE3D5]">
                {reports.map((r) => (
                  <li key={r.id} className="py-2.5 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setTitle(r.title);
                        setSubtitle(r.subtitle);
                        setAuthor(r.author);
                        setSelectedMetrics(r.selectedMetrics);
                        setSelectedCharts(r.selectedCharts);
                        setExecutiveSummary(r.executiveSummary);
                        setAssumptions(r.assumptions);
                      }}
                      className="text-left min-w-0 flex-1"
                    >
                      <div className="text-xs font-medium text-[#1E2022] truncate hover:text-[#146C53]">
                        {r.title}
                      </div>
                      <div className="text-[11px] text-[#72767A]">
                        {new Date(r.createdAt).toLocaleDateString()} · {r.selectedMetrics.length} metrics · {r.selectedCharts.length} charts
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSaveReports(reports.filter((x) => x.id !== r.id))}
                      className="p-1 text-[#72767A] hover:text-[#B83838]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="lg:col-span-2 bg-white border border-[#DFD7C8] rounded-lg overflow-hidden">
          <div className="px-8 py-6 bg-[#F1ECE1] border-b border-[#DFD7C8]">
            <div className="flex items-center justify-between text-xs text-[#5F6368] mb-2">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#146C53]">
                <FileText className="w-3.5 h-3.5" />
                Live Report Preview
              </span>
              <span className="font-mono">{new Date().toLocaleDateString()}</span>
            </div>
            <h2 className="text-xl font-semibold text-[#1E2022]">{title}</h2>
            <p className="text-xs text-[#5F6368] mt-1">
              {subtitle} · Prepared by {author} · Source: {dataset.name}
            </p>
          </div>

          <div className="p-8 space-y-6">
            <div className="space-y-1.5">
              <h3 className="text-sm font-semibold text-[#1E2022]">Executive Summary</h3>
              <p className="text-sm text-[#4B4E52] leading-relaxed">{executiveSummary}</p>
            </div>

            {metricRows.length > 0 && (
              <div className="space-y-2.5">
                <h3 className="text-sm font-semibold text-[#1E2022]">Selected Key Performance Indicators</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {metricRows.map((m) => (
                    <div key={m.label} className="p-3.5 bg-[#FAF8F3] border border-[#EAE3D5] rounded-md">
                      <div className="text-xs text-[#5F6368]">{m.label}</div>
                      <div className="text-lg font-mono font-semibold text-[#1E2022] tabular-nums mt-0.5">
                        {m.value}
                      </div>
                      <div className="text-[11px] text-[#72767A] mt-0.5">{m.detail}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {selectedCharts.includes('trajectory') && exec.monthly.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-[#EAE3D5]">
                <h3 className="text-sm font-semibold text-[#1E2022]">Revenue & Profit Trajectory</h3>
                <ChartCanvas
                  config={trajectoryConfig}
                  height={230}
                  onCanvasReady={(c) => {
                    canvasRefs.current.trajectory = c;
                  }}
                />
              </div>
            )}

            {selectedCharts.includes('category') && byCategory.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-[#EAE3D5]">
                <h3 className="text-sm font-semibold text-[#1E2022]">Sales by Category</h3>
                <ChartCanvas
                  config={categoryConfig}
                  height={210}
                  onCanvasReady={(c) => {
                    canvasRefs.current.category = c;
                  }}
                />
              </div>
            )}

            {selectedCharts.includes('region') && byRegion.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-[#EAE3D5]">
                <h3 className="text-sm font-semibold text-[#1E2022]">Regional Revenue Breakdown</h3>
                <ChartCanvas
                  config={regionConfig}
                  height={210}
                  onCanvasReady={(c) => {
                    canvasRefs.current.region = c;
                  }}
                />
              </div>
            )}

            {selectedCharts.includes('forecast') && forecast.points.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-[#EAE3D5]">
                <h3 className="text-sm font-semibold text-[#1E2022]">6-Month Statistical Forecast (Estimates)</h3>
                <ChartCanvas
                  config={forecastConfig}
                  height={220}
                  onCanvasReady={(c) => {
                    canvasRefs.current.forecast = c;
                  }}
                />
              </div>
            )}

            <div className="pt-4 border-t border-[#DFD7C8] text-xs text-[#72767A] space-y-1">
              <div className="font-semibold text-[#6B5B8C]">Assumptions & Methodology Note</div>
              <p>{assumptions}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
