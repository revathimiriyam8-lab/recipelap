import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Upload,
} from 'lucide-react';
import {
  buildDatasetFromRows,
  computeColumnsMeta,
  downloadTextFile,
  parseCsvText,
  parseJsonText,
} from '../engine/dataframe';
import { DataRow, Dataset, RoleMapping, ValidationReport } from '../types/bizmetrics';
import { DataTable, TableColumn } from '../components/DataTable';

interface DataImportModuleProps {
  onImportDataset: (dataset: Dataset, goToCleaning?: boolean) => void;
}

const ROLE_LABELS: Array<{ key: keyof RoleMapping; label: string; hint: string }> = [
  { key: 'date', label: 'Transaction Date', hint: 'Required for trends & forecasting' },
  { key: 'revenue', label: 'Revenue / Sales', hint: 'Primary monetary metric' },
  { key: 'expense', label: 'Expenses / Cost', hint: 'Used for profit & margin' },
  { key: 'profit', label: 'Profit (Optional)', hint: 'Calculated if omitted' },
  { key: 'quantity', label: 'Units / Volume', hint: 'Order quantities' },
  { key: 'product', label: 'Product / SKU', hint: 'Product performance breakdown' },
  { key: 'category', label: 'Category / Line', hint: 'Category mix analysis' },
  { key: 'region', label: 'Region / Territory', hint: 'Geographic breakdown' },
  { key: 'customer', label: 'Customer / Account', hint: 'RFM, CLV & retention' },
  { key: 'budget', label: 'Budget / Target', hint: 'Variance analysis' },
  { key: 'channel', label: 'Sales Channel', hint: 'Optional channel attribute' },
];

const SAMPLE_CSV_TEMPLATE = `order_date,customer_name,region,category,product,units_sold,revenue,expenses,budget_target
2026-01-12,Meridian Supply Co.,North America,Cloud Subscriptions,Core Ledger Suite,4,5800,2100,5500
2026-01-19,Lindenberg Textiles,Europe,Analytics Modules,Demand Modeler,3,4950,1890,5200
2026-02-08,Cairnfield BioLabs,North America,Advisory Services,Executive Strategy Audit,2,6800,3400,6500
2026-02-22,Eastgate Marine,Asia Pacific,Enterprise Hardware,Edge Telemetry Gateway,2,5900,3540,6000
2026-03-14,Meridian Supply Co.,North America,Cloud Subscriptions,Treasury Analytics Pro,5,10500,3360,9800
2026-03-27,Lindenberg Textiles,Europe,Support Contracts,Priority SLA Retainer,6,5880,1850,5600`;

export const DataImportModule: React.FC<DataImportModuleProps> = ({ onImportDataset }) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [inputMode, setInputMode] = useState<'file' | 'paste'>('file');
  const [pasteFormat, setPasteFormat] = useState<'csv' | 'json'>('csv');
  const [pasteContent, setPasteContent] = useState('');
  const [datasetName, setDatasetName] = useState('');
  const [sourceType, setSourceType] = useState<'csv' | 'json'>('csv');
  const [parsedRows, setParsedRows] = useState<DataRow[] | null>(null);
  const [report, setReport] = useState<ValidationReport | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [mappings, setMappings] = useState<RoleMapping | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const processRawText = (text: string, format: 'csv' | 'json', defaultName: string) => {
    setParseError(null);
    const result = format === 'csv' ? parseCsvText(text) : parseJsonText(text);
    setSourceType(format);
    setReport(result.report);

    if (result.parseError || !result.report.valid) {
      setParseError(result.parseError || result.report.issues[0]?.message || 'Unable to validate dataset.');
      setParsedRows(null);
      setMappings(null);
      return;
    }

    const { mappings: detected } = computeColumnsMeta(result.rows);
    setParsedRows(result.rows);
    setMappings(detected);
    setDatasetName(defaultName);
  };

  const handleFileSelected = (file: File) => {
    const ext = file.name.toLowerCase().split('.').pop();
    if (ext !== 'csv' && ext !== 'json') {
      setParseError(`Unsupported file type ".${ext || 'unknown'}". Please upload a valid .csv or .json file.`);
      setParsedRows(null);
      setReport(null);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const cleanName = file.name.replace(/\.(csv|json)$/i, '');
      processRawText(content, ext as 'csv' | 'json', cleanName);
    };
    reader.onerror = () => {
      setParseError('Failed to read local file. Check file permissions and try again.');
    };
    reader.readAsText(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFileSelected(file);
  };

  const columnNames = useMemo(() => {
    if (!parsedRows || parsedRows.length === 0) return [];
    return Object.keys(parsedRows[0]);
  }, [parsedRows]);

  const previewColumns: TableColumn<DataRow>[] = useMemo(() => {
    return columnNames.map((name) => ({
      key: name,
      label: name,
      render: (row) => {
        const val = row[name];
        if (val === null || val === undefined || val === '') {
          return <span className="text-[#B83838] text-xs font-mono">Missing</span>;
        }
        return String(val);
      },
    }));
  }, [columnNames]);

  const handleSave = (goToCleaning: boolean) => {
    if (!parsedRows || !mappings) return;
    const finalName = datasetName.trim() || `Imported ${sourceType.toUpperCase()} Dataset`;
    const ds = buildDatasetFromRows(
      finalName,
      parsedRows,
      sourceType,
      `Imported locally (${parsedRows.length.toLocaleString()} rows, ${columnNames.length} columns).`,
      mappings
    );
    onImportDataset(ds, goToCleaning);
  };

  return (
    <div className="space-y-6">
      {/* Header row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#1E2022] tracking-tight">Data Import & Validation</h1>
          <p className="text-sm text-[#5F6368] mt-1">
            Ingest local CSV or JSON ledgers, inspect data quality diagnostics, and map columns to analytical roles.
          </p>
        </div>
        <button
          type="button"
          onClick={() => downloadTextFile(SAMPLE_CSV_TEMPLATE, 'bizmetrics_template.csv', 'text/csv;charset=utf-8;')}
          className="px-3.5 py-2 text-xs font-medium text-[#1E2022] bg-white border border-[#DFD7C8] rounded-md hover:bg-[#F1ECE1] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5 text-[#146C53]" />
          Download CSV Template
        </button>
      </div>

      {/* Mode Selector + Upload Surface */}
      <div className="bg-white border border-[#DFD7C8] rounded-lg p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 p-1 bg-[#F1ECE1] rounded-md">
            <button
              type="button"
              onClick={() => setInputMode('file')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                inputMode === 'file' ? 'bg-white text-[#1E2022] shadow-xs' : 'text-[#5F6368] hover:text-[#1E2022]'
              }`}
            >
              Upload Local File
            </button>
            <button
              type="button"
              onClick={() => setInputMode('paste')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                inputMode === 'paste' ? 'bg-white text-[#1E2022] shadow-xs' : 'text-[#5F6368] hover:text-[#1E2022]'
              }`}
            >
              Paste Raw CSV / JSON
            </button>
          </div>
          <span className="text-xs text-[#72767A]">
            Processed 100% in your browser · No external upload
          </span>
        </div>

        {inputMode === 'file' ? (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
            }}
            className={`border border-dashed rounded-lg p-10 text-center cursor-pointer transition-colors ${
              isDragging
                ? 'border-[#146C53] bg-[#E8F3EE]/50'
                : 'border-[#CFC6B4] bg-[#FAF8F3]/70 hover:border-[#146C53] hover:bg-[#FAF8F3]'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.json,text/csv,application/json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFileSelected(f);
                e.target.value = '';
              }}
            />
            <div className="w-11 h-11 rounded-lg bg-[#F1ECE1] text-[#146C53] mx-auto flex items-center justify-center mb-3">
              <Upload className="w-5 h-5" />
            </div>
            <p className="text-sm font-medium text-[#1E2022]">
              Drop a CSV or JSON file here, or click to browse local storage
            </p>
            <p className="text-xs text-[#72767A] mt-1">
              Supports RFC-4180 CSV with headers or JSON arrays of transaction records
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="inline-flex items-center gap-1 p-1 bg-[#F1ECE1] rounded-md">
                <button
                  type="button"
                  onClick={() => setPasteFormat('csv')}
                  className={`px-3 py-1 text-xs font-medium rounded ${
                    pasteFormat === 'csv' ? 'bg-white text-[#1E2022]' : 'text-[#5F6368]'
                  }`}
                >
                  CSV Format
                </button>
                <button
                  type="button"
                  onClick={() => setPasteFormat('json')}
                  className={`px-3 py-1 text-xs font-medium rounded ${
                    pasteFormat === 'json' ? 'bg-white text-[#1E2022]' : 'text-[#5F6368]'
                  }`}
                >
                  JSON Format
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPasteFormat('csv');
                  setPasteContent(SAMPLE_CSV_TEMPLATE);
                }}
                className="text-xs font-medium text-[#146C53] hover:underline"
              >
                Load sample snippet
              </button>
            </div>
            <textarea
              rows={7}
              value={pasteContent}
              onChange={(e) => setPasteContent(e.target.value)}
              placeholder={
                pasteFormat === 'csv'
                  ? 'order_date,customer_name,region,revenue,expenses\n2026-01-10,Acme Corp,North America,12400,5100'
                  : '[{"order_date": "2026-01-10", "customer_name": "Acme Corp", "revenue": 12400, "expenses": 5100}]'
              }
              className="w-full p-3 font-mono text-xs bg-[#FAF8F3] border border-[#DFD7C8] rounded-md text-[#1E2022] focus:outline-none focus:border-[#146C53]"
            />
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => processRawText(pasteContent, pasteFormat, `Pasted ${pasteFormat.toUpperCase()} Dataset`)}
                className="px-4 py-2 text-xs font-medium bg-[#146C53] text-white rounded-md hover:bg-[#105743] transition-colors"
              >
                Validate & Preview Data
              </button>
            </div>
          </div>
        )}

        {/* Parse Error Banner */}
        {parseError && (
          <div className="p-4 bg-[#FDF2F2] border border-[#EBC7C7] rounded-md flex items-start gap-3">
            <AlertCircle className="w-4 h-4 text-[#B83838] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-[#8E2424]">Dataset Validation Failed</p>
              <p className="text-xs text-[#8E2424]/90 mt-0.5">{parseError}</p>
            </div>
          </div>
        )}
      </div>

      {/* Validation Diagnostics + Mapping + Preview */}
      {parsedRows && report && mappings && (
        <>
          {/* Validation Summary */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-white border border-[#DFD7C8] rounded-lg p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-[#1E2022]">Validation Diagnostics</h2>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#146C53]">
                  <CheckCircle2 className="w-4 h-4" />
                  Parsed
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="p-3 bg-[#FAF8F3] rounded-md border border-[#EAE3D5]">
                  <div className="text-xs text-[#72767A]">Total Rows</div>
                  <div className="text-lg font-mono font-semibold text-[#1E2022] tabular-nums mt-0.5">
                    {report.rowCount.toLocaleString()}
                  </div>
                </div>
                <div className="p-3 bg-[#FAF8F3] rounded-md border border-[#EAE3D5]">
                  <div className="text-xs text-[#72767A]">Columns</div>
                  <div className="text-lg font-mono font-semibold text-[#1E2022] tabular-nums mt-0.5">
                    {report.columnCount}
                  </div>
                </div>
                <div className="p-3 bg-[#FAF8F3] rounded-md border border-[#EAE3D5]">
                  <div className="text-xs text-[#72767A]">Missing Cells</div>
                  <div
                    className={`text-lg font-mono font-semibold tabular-nums mt-0.5 ${
                      report.totalMissingCells > 0 ? 'text-[#B4691E]' : 'text-[#146C53]'
                    }`}
                  >
                    {report.totalMissingCells.toLocaleString()}
                  </div>
                </div>
                <div className="p-3 bg-[#FAF8F3] rounded-md border border-[#EAE3D5]">
                  <div className="text-xs text-[#72767A]">Duplicate Rows</div>
                  <div
                    className={`text-lg font-mono font-semibold tabular-nums mt-0.5 ${
                      report.duplicateRowIndices.length > 0 ? 'text-[#B4691E]' : 'text-[#146C53]'
                    }`}
                  >
                    {report.duplicateRowIndices.length.toLocaleString()}
                  </div>
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-[#EAE3D5]">
                <h3 className="text-xs font-semibold text-[#4B4E52]">Quality Findings</h3>
                {report.issues.length === 0 ? (
                  <p className="text-xs text-[#146C53]">
                    No missing values, structural warnings, or duplicate rows detected.
                  </p>
                ) : (
                  <ul className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {report.issues.map((issue, i) => (
                      <li key={i} className="text-xs flex items-start gap-2 text-[#4B4E52]">
                        {issue.severity === 'error' ? (
                          <AlertCircle className="w-3.5 h-3.5 text-[#B83838] shrink-0 mt-0.5" />
                        ) : issue.severity === 'warning' ? (
                          <AlertTriangle className="w-3.5 h-3.5 text-[#B4691E] shrink-0 mt-0.5" />
                        ) : (
                          <FileText className="w-3.5 h-3.5 text-[#6B5B8C] shrink-0 mt-0.5" />
                        )}
                        <span>{issue.message}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {/* Column Mapping */}
            <div className="lg:col-span-2 bg-white border border-[#DFD7C8] rounded-lg p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-[#1E2022]">Column Mapping</h2>
                  <p className="text-xs text-[#72767A] mt-0.5">
                    Verify how source columns map to BizMetrics financial, sales, and customer analytics roles.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <label htmlFor="dataset-name-input" className="text-xs font-medium text-[#4B4E52]">
                    Dataset Name
                  </label>
                  <input
                    id="dataset-name-input"
                    type="text"
                    value={datasetName}
                    onChange={(e) => setDatasetName(e.target.value)}
                    className="px-3 py-1.5 text-xs bg-[#FAF8F3] border border-[#DFD7C8] rounded-md text-[#1E2022] focus:outline-none focus:border-[#146C53] w-56"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {ROLE_LABELS.map((item) => (
                  <div
                    key={item.key}
                    className="flex items-center justify-between gap-3 px-3 py-2 bg-[#FAF8F3] border border-[#EAE3D5] rounded-md"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[#1E2022]">{item.label}</div>
                      <div className="text-[11px] text-[#72767A] truncate">{item.hint}</div>
                    </div>
                    <select
                      value={mappings[item.key] || ''}
                      onChange={(e) =>
                        setMappings((prev) => (prev ? { ...prev, [item.key]: e.target.value || null } : prev))
                      }
                      className="text-xs bg-white border border-[#DFD7C8] rounded px-2 py-1.5 text-[#1E2022] max-w-[160px] focus:outline-none focus:border-[#146C53]"
                    >
                      <option value="">Unmapped</option>
                      {columnNames.map((col) => (
                        <option key={col} value={col}>
                          {col}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-[#EAE3D5] flex flex-wrap items-center justify-end gap-3">
                {(report.totalMissingCells > 0 || report.duplicateRowIndices.length > 0) && (
                  <button
                    type="button"
                    onClick={() => handleSave(true)}
                    className="px-4 py-2 text-xs font-medium text-[#6B5B8C] bg-[#F1EEF6] border border-[#D9D1E6] rounded-md hover:bg-[#E5DFF0] transition-colors whitespace-nowrap"
                  >
                    Import & Open Cleaning Studio
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleSave(false)}
                  className="px-4 py-2 text-xs font-medium text-white bg-[#146C53] rounded-md hover:bg-[#105743] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  Save to Workspace & Analyze
                </button>
              </div>
            </div>
          </div>

          {/* Data Preview */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#1E2022]">Data Preview</h2>
              <span className="text-xs text-[#72767A]">
                Inspecting {parsedRows.length.toLocaleString()} parsed records
              </span>
            </div>
            <DataTable
              columns={previewColumns}
              rows={parsedRows}
              pageSize={8}
              searchPlaceholder="Search preview rows..."
            />
          </div>
        </>
      )}
    </div>
  );
};
