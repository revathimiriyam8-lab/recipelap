import React, { useMemo, useState } from 'react';
import type { ChartConfiguration } from 'chart.js';
import {
  ArrowLeft,
  ArrowRight,
  Columns2,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import {
  aggregateColumn,
  formatCurrency,
  formatNumber,
  groupAggregate,
} from '../engine/analytics';
import {
  AggregationType,
  DashboardWidget,
  Dataset,
  SavedDashboard,
} from '../types/bizmetrics';
import { CHART_COLORS, ChartCanvas } from '../components/ChartCanvas';

interface CustomDashboardModuleProps {
  datasets: Dataset[];
  dashboards: SavedDashboard[];
  onSaveDashboards: (next: SavedDashboard[]) => void;
}

const COLOR_MAP = {
  emerald: { primary: CHART_COLORS.emerald, fill: CHART_COLORS.emeraldFill, text: 'text-[#146C53]' },
  purple: { primary: CHART_COLORS.purple, fill: CHART_COLORS.purpleFill, text: 'text-[#6B5B8C]' },
  charcoal: { primary: CHART_COLORS.charcoal, fill: CHART_COLORS.charcoalFill, text: 'text-[#1E2022]' },
};

const WidgetCard: React.FC<{
  widget: DashboardWidget;
  dataset: Dataset | undefined;
  index: number;
  total: number;
  onMove: (idx: number, dir: -1 | 1) => void;
  onToggleSpan: (id: string) => void;
  onRemove: (id: string) => void;
}> = ({ widget, dataset, index, total, onMove, onToggleSpan, onRemove }) => {
  const palette = COLOR_MAP[widget.colorScheme] || COLOR_MAP.emerald;

  const isMonetary = useMemo(() => {
    const f = widget.metricField.toLowerCase();
    return f.includes('rev') || f.includes('exp') || f.includes('profit') || f.includes('budget') || f.includes('sales') || f.includes('cost') || f.includes('amount');
  }, [widget.metricField]);

  const fmtVal = (v: number) => (isMonetary && widget.aggregation !== 'count' ? formatCurrency(v, true) : formatNumber(v, v % 1 !== 0 ? 1 : 0));

  const kpiValue = useMemo(() => {
    if (!dataset) return 0;
    return aggregateColumn(dataset.rows, widget.metricField, widget.aggregation);
  }, [dataset, widget.metricField, widget.aggregation]);

  const grouped = useMemo(() => {
    if (!dataset || widget.type === 'kpi' || !widget.dimensionField) return [];
    const dimCol = dataset.columns.find((c) => c.name === widget.dimensionField);
    return groupAggregate(
      dataset.rows,
      widget.dimensionField,
      widget.metricField,
      widget.aggregation,
      dimCol?.type === 'date'
    );
  }, [dataset, widget]);

  const chartConfig = useMemo<ChartConfiguration<'line' | 'bar' | 'doughnut'> | null>(() => {
    if (widget.type === 'kpi' || widget.type === 'table') return null;

    if (widget.type === 'doughnut') {
      return {
        type: 'doughnut',
        data: {
          labels: grouped.map((g) => g.label),
          datasets: [
            {
              data: grouped.map((g) => Math.round(g.value * 100) / 100),
              backgroundColor: CHART_COLORS.series,
              borderColor: '#FFFFFF',
              borderWidth: 2,
            },
          ],
        },
        options: {
          cutout: '62%',
          plugins: { legend: { position: 'right', align: 'center' } },
        },
      };
    }

    if (widget.type === 'line') {
      return {
        type: 'line',
        data: {
          labels: grouped.map((g) => g.label),
          datasets: [
            {
              label: `${widget.aggregation.toUpperCase()} (${widget.metricField})`,
              data: grouped.map((g) => Math.round(g.value * 100) / 100),
              borderColor: palette.primary,
              backgroundColor: palette.fill,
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
              ticks: { color: CHART_COLORS.tick, callback: (v) => fmtVal(Number(v)) },
            },
          },
        },
      };
    }

    return {
      type: 'bar',
      data: {
        labels: grouped.map((g) => g.label),
        datasets: [
          {
            label: `${widget.aggregation.toUpperCase()} (${widget.metricField})`,
            data: grouped.map((g) => Math.round(g.value * 100) / 100),
            backgroundColor: palette.primary,
            borderRadius: 4,
            maxBarThickness: 46,
          },
        ],
      },
      options: {
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false }, ticks: { color: CHART_COLORS.tick } },
          y: {
            grid: { color: CHART_COLORS.grid },
            ticks: { color: CHART_COLORS.tick, callback: (v) => fmtVal(Number(v)) },
          },
        },
      },
    };
  }, [widget, grouped, palette]);

  return (
    <div
      className={`bg-white border border-[#DFD7C8] rounded-lg p-5 flex flex-col justify-between gap-4 ${
        widget.span === 2 ? 'lg:col-span-2' : 'lg:col-span-1'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-[#1E2022] truncate">{widget.title}</h3>
          <p className="text-[11px] text-[#72767A] truncate mt-0.5">
            {dataset ? dataset.name : 'Dataset missing'} · {widget.aggregation.toUpperCase()}({widget.metricField})
            {widget.dimensionField ? ` by ${widget.dimensionField}` : ''}
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            disabled={index === 0}
            onClick={() => onMove(index, -1)}
            title="Move earlier"
            className="p-1 text-[#72767A] hover:text-[#1E2022] disabled:opacity-25"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={index === total - 1}
            onClick={() => onMove(index, 1)}
            title="Move later"
            className="p-1 text-[#72767A] hover:text-[#1E2022] disabled:opacity-25"
          >
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onToggleSpan(widget.id)}
            title="Toggle width (1 or 2 columns)"
            className="p-1 text-[#72767A] hover:text-[#146C53]"
          >
            <Columns2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onRemove(widget.id)}
            title="Remove widget"
            className="p-1 text-[#72767A] hover:text-[#B83838]"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {!dataset ? (
        <div className="py-8 text-center text-xs text-[#B83838]">
          The linked dataset was removed. Delete this widget or pick another dataset.
        </div>
      ) : widget.type === 'kpi' ? (
        <div className="py-4">
          <div className={`text-3xl font-mono font-semibold tabular-nums ${palette.text}`}>
            {fmtVal(kpiValue)}
          </div>
          <p className="text-xs text-[#72767A] mt-1">
            Computed across {dataset.rows.length.toLocaleString()} records
          </p>
        </div>
      ) : widget.type === 'table' ? (
        <div className="max-h-60 overflow-y-auto border border-[#EAE3D5] rounded">
          <table className="w-full text-xs">
            <thead className="bg-[#F6F2E9] border-b border-[#DFD7C8]">
              <tr>
                <th className="text-left px-3 py-2 font-semibold text-[#4B4E52]">{widget.dimensionField}</th>
                <th className="text-right px-3 py-2 font-semibold text-[#4B4E52]">
                  {widget.aggregation.toUpperCase()} ({widget.metricField})
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEAE0]">
              {grouped.map((g) => (
                <tr key={g.label} className="hover:bg-[#FAF8F3]">
                  <td className="px-3 py-2 text-[#1E2022]">{g.label}</td>
                  <td className="px-3 py-2 text-right font-mono tabular-nums text-[#1E2022]">{fmtVal(g.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : chartConfig ? (
        <ChartCanvas config={chartConfig} height={240} />
      ) : null}
    </div>
  );
};

export const CustomDashboardModule: React.FC<CustomDashboardModuleProps> = ({
  datasets,
  dashboards,
  onSaveDashboards,
}) => {
  const [selectedDashId, setSelectedDashId] = useState<string>(dashboards[0]?.id || '');
  const activeDash = dashboards.find((d) => d.id === selectedDashId) || dashboards[0];

  const [newDashName, setNewDashName] = useState('');
  const [savedToast, setSavedToast] = useState<string | null>(null);

  const [wTitle, setWTitle] = useState('Category Revenue Split');
  const [wType, setWType] = useState<DashboardWidget['type']>('bar');
  const [wDatasetId, setWDatasetId] = useState<string>(datasets[0]?.id || '');
  const selectedDs = datasets.find((d) => d.id === wDatasetId) || datasets[0];

  const numericCols = useMemo(
    () => (selectedDs ? selectedDs.columns.filter((c) => c.type === 'number').map((c) => c.name) : []),
    [selectedDs]
  );
  const allCols = useMemo(() => (selectedDs ? selectedDs.columns.map((c) => c.name) : []), [selectedDs]);

  const [wMetric, setWMetric] = useState<string>(numericCols[0] || allCols[0] || '');
  const [wDimension, setWDimension] = useState<string>(
    selectedDs?.mappings.category || selectedDs?.mappings.region || allCols[0] || ''
  );
  const [wAgg, setWAgg] = useState<AggregationType>('sum');
  const [wSpan, setWSpan] = useState<1 | 2>(1);
  const [wColor, setWColor] = useState<'emerald' | 'purple' | 'charcoal'>('emerald');

  const safeMetric = allCols.includes(wMetric) ? wMetric : numericCols[0] || allCols[0] || '';
  const safeDimension = allCols.includes(wDimension) ? wDimension : allCols[0] || '';

  const updateActiveDashboard = (updater: (dash: SavedDashboard) => SavedDashboard) => {
    if (!activeDash) return;
    const next = dashboards.map((d) =>
      d.id === activeDash.id ? { ...updater(d), updatedAt: new Date().toISOString() } : d
    );
    onSaveDashboards(next);
  };

  const handleCreateDashboard = () => {
    const title = newDashName.trim() || `Custom Board ${dashboards.length + 1}`;
    const created: SavedDashboard = {
      id: `dash_${Date.now()}`,
      name: title,
      description: 'Custom analyst dashboard layout saved to local browser storage.',
      updatedAt: new Date().toISOString(),
      widgets: [],
    };
    onSaveDashboards([...dashboards, created]);
    setSelectedDashId(created.id);
    setNewDashName('');
    setSavedToast(`Created dashboard "${title}".`);
  };

  const handleAddWidget = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDash || !selectedDs) return;
    const widget: DashboardWidget = {
      id: `w_${Date.now()}`,
      title: wTitle.trim() || `${wAgg.toUpperCase()} of ${safeMetric}`,
      type: wType,
      datasetId: selectedDs.id,
      metricField: safeMetric,
      dimensionField: wType === 'kpi' ? '' : safeDimension,
      aggregation: wAgg,
      span: wSpan,
      colorScheme: wColor,
    };
    updateActiveDashboard((d) => ({ ...d, widgets: [...d.widgets, widget] }));
    setSavedToast(`Added "${widget.title}" and saved layout.`);
  };

  const handleMoveWidget = (idx: number, dir: -1 | 1) => {
    updateActiveDashboard((d) => {
      const arr = [...d.widgets];
      const target = idx + dir;
      if (target < 0 || target >= arr.length) return d;
      [arr[idx], arr[target]] = [arr[target], arr[idx]];
      return { ...d, widgets: arr };
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#1E2022] tracking-tight">Custom Dashboard Builder</h1>
          <p className="text-sm text-[#5F6368] mt-1">
            Compose custom KPI tiles, interactive charts, and summary tables across any imported dataset and save layouts locally.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={activeDash?.id || ''}
            onChange={(e) => setSelectedDashId(e.target.value)}
            className="px-3 py-1.5 text-xs bg-white border border-[#DFD7C8] rounded-md text-[#1E2022]"
          >
            {dashboards.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} ({d.widgets.length} widgets)
              </option>
            ))}
          </select>
          <input
            type="text"
            value={newDashName}
            onChange={(e) => setNewDashName(e.target.value)}
            placeholder="New layout name..."
            className="px-3 py-1.5 text-xs bg-white border border-[#DFD7C8] rounded-md w-40 focus:outline-none focus:border-[#146C53]"
          />
          <button
            type="button"
            onClick={handleCreateDashboard}
            className="px-3 py-1.5 text-xs font-medium text-white bg-[#146C53] rounded-md hover:bg-[#105743] inline-flex items-center gap-1 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            New Layout
          </button>
          {dashboards.length > 1 && activeDash && (
            <button
              type="button"
              onClick={() => {
                const next = dashboards.filter((d) => d.id !== activeDash.id);
                onSaveDashboards(next);
                setSelectedDashId(next[0]?.id || '');
              }}
              className="p-1.5 text-[#72767A] hover:text-[#B83838]"
              title="Delete current dashboard"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {savedToast && (
        <div className="px-4 py-2.5 bg-[#E8F3EE] border border-[#BDDCCF] rounded-md flex items-center justify-between text-xs text-[#146C53]">
          <span className="inline-flex items-center gap-2 font-medium">
            <Save className="w-3.5 h-3.5" />
            {savedToast}
          </span>
          <button type="button" onClick={() => setSavedToast(null)} className="hover:underline">
            Dismiss
          </button>
        </div>
      )}

      <form
        onSubmit={handleAddWidget}
        className="bg-white border border-[#DFD7C8] rounded-lg p-5 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#1E2022]">Add Widget to "{activeDash?.name}"</h2>
          <span className="text-xs text-[#72767A]">Layouts auto-save to browser storage</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#4B4E52] mb-1">Widget Title</label>
            <input
              type="text"
              value={wTitle}
              onChange={(e) => setWTitle(e.target.value)}
              className="w-full px-3 py-1.5 text-xs bg-[#FAF8F3] border border-[#DFD7C8] rounded-md"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4B4E52] mb-1">Widget Type</label>
            <select
              value={wType}
              onChange={(e) => setWType(e.target.value as DashboardWidget['type'])}
              className="w-full px-3 py-1.5 text-xs bg-[#FAF8F3] border border-[#DFD7C8] rounded-md"
            >
              <option value="kpi">KPI Metric Tile</option>
              <option value="bar">Bar Chart</option>
              <option value="line">Line / Trend Chart</option>
              <option value="doughnut">Doughnut Mix Chart</option>
              <option value="table">Aggregated Table</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4B4E52] mb-1">Source Dataset</label>
            <select
              value={selectedDs?.id || ''}
              onChange={(e) => setWDatasetId(e.target.value)}
              className="w-full px-3 py-1.5 text-xs bg-[#FAF8F3] border border-[#DFD7C8] rounded-md"
            >
              {datasets.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4B4E52] mb-1">Aggregation</label>
            <select
              value={wAgg}
              onChange={(e) => setWAgg(e.target.value as AggregationType)}
              className="w-full px-3 py-1.5 text-xs bg-[#FAF8F3] border border-[#DFD7C8] rounded-md"
            >
              <option value="sum">Sum</option>
              <option value="avg">Average</option>
              <option value="count">Record Count</option>
              <option value="max">Maximum</option>
              <option value="min">Minimum</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4B4E52] mb-1">Metric Column</label>
            <select
              value={safeMetric}
              onChange={(e) => setWMetric(e.target.value)}
              className="w-full px-3 py-1.5 text-xs bg-[#FAF8F3] border border-[#DFD7C8] rounded-md"
            >
              {allCols.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {wType !== 'kpi' && (
            <div>
              <label className="block text-xs font-medium text-[#4B4E52] mb-1">Group By Dimension</label>
              <select
                value={safeDimension}
                onChange={(e) => setWDimension(e.target.value)}
                className="w-full px-3 py-1.5 text-xs bg-[#FAF8F3] border border-[#DFD7C8] rounded-md"
              >
                {allCols.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#4B4E52] mb-1">Layout Width & Accent</label>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={wSpan}
                onChange={(e) => setWSpan(Number(e.target.value) as 1 | 2)}
                className="px-2 py-1.5 text-xs bg-[#FAF8F3] border border-[#DFD7C8] rounded-md"
              >
                <option value={1}>Half Width</option>
                <option value={2}>Full Width</option>
              </select>
              <select
                value={wColor}
                onChange={(e) => setWColor(e.target.value as 'emerald' | 'purple' | 'charcoal')}
                className="px-2 py-1.5 text-xs bg-[#FAF8F3] border border-[#DFD7C8] rounded-md"
              >
                <option value="emerald">Emerald</option>
                <option value="purple">Purple</option>
                <option value="charcoal">Charcoal</option>
              </select>
            </div>
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              className="w-full px-4 py-1.5 text-xs font-medium text-white bg-[#146C53] rounded-md hover:bg-[#105743] transition-colors inline-flex items-center justify-center gap-1.5 h-[32px]"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Widget
            </button>
          </div>
        </div>
      </form>

      {activeDash && activeDash.widgets.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {activeDash.widgets.map((widget, idx) => (
            <WidgetCard
              key={widget.id}
              widget={widget}
              dataset={datasets.find((d) => d.id === widget.datasetId)}
              index={idx}
              total={activeDash.widgets.length}
              onMove={handleMoveWidget}
              onToggleSpan={(id) =>
                updateActiveDashboard((d) => ({
                  ...d,
                  widgets: d.widgets.map((w) => (w.id === id ? { ...w, span: w.span === 2 ? 1 : 2 } : w)),
                }))
              }
              onRemove={(id) =>
                updateActiveDashboard((d) => ({
                  ...d,
                  widgets: d.widgets.filter((w) => w.id !== id),
                }))
              }
            />
          ))}
        </div>
      ) : (
        <div className="bg-white border border-[#DFD7C8] rounded-lg p-12 text-center space-y-2">
          <h3 className="text-base font-semibold text-[#1E2022]">Empty Dashboard Canvas</h3>
          <p className="text-sm text-[#5F6368]">
            Use the configurator above to add KPI tiles, charts, or aggregated tables to this dashboard layout.
          </p>
        </div>
      )}
    </div>
  );
};
