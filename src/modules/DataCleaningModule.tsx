import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Filter,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  cleanChangeType,
  cleanFilterRows,
  cleanHandleMissing,
  cleanRemoveDuplicates,
  cleanRenameColumn,
  cleanSortRows,
  cleanTransformColumn,
  computeColumnsMeta,
  detectDuplicates,
  downloadTextFile,
  exportDatasetToCsv,
  FilterOperator,
  MissingStrategy,
  ValueTransform,
} from '../engine/dataframe';
import { ColumnType, DataRow, Dataset, RoleMapping, TransformationLog } from '../types/bizmetrics';
import { DataTable, TableColumn } from '../components/DataTable';

interface DataCleaningModuleProps {
  dataset: Dataset;
  onUpdateDataset: (updated: Dataset) => void;
}

type CleaningTab =
  | 'duplicates'
  | 'missing'
  | 'rename'
  | 'types'
  | 'filter'
  | 'sort'
  | 'transform';

export const DataCleaningModule: React.FC<DataCleaningModuleProps> = ({
  dataset,
  onUpdateDataset,
}) => {
  const [activeTab, setActiveTab] = useState<CleaningTab>('duplicates');
  const [undoStack, setUndoStack] = useState<Dataset[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Operation state
  const [dupSubset, setDupSubset] = useState<string[]>([]);
  const [missingCol, setMissingCol] = useState<string>(dataset.columns[0]?.name || '');
  const [missingStrategy, setMissingStrategy] = useState<MissingStrategy>('median');
  const [missingCustomVal, setMissingCustomVal] = useState('');

  const [renameCol, setRenameCol] = useState<string>(dataset.columns[0]?.name || '');
  const [renameNewName, setRenameNewName] = useState('');

  const [typeCol, setTypeCol] = useState<string>(dataset.columns[0]?.name || '');
  const [targetType, setTargetType] = useState<ColumnType>('number');

  const [filterCol, setFilterCol] = useState<string>(dataset.columns[0]?.name || '');
  const [filterOp, setFilterOp] = useState<FilterOperator>('not_empty');
  const [filterVal, setFilterVal] = useState('');

  const [sortCol, setSortCol] = useState<string>(dataset.columns[0]?.name || '');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const [transformCol, setTransformCol] = useState<string>(dataset.columns[0]?.name || '');
  const [transformOp, setTransformOp] = useState<ValueTransform>('trim');
  const [transformParam, setTransformParam] = useState<number>(1);

  const dupCount = useMemo(
    () => detectDuplicates(dataset.rows, dupSubset.length > 0 ? dupSubset : undefined).length,
    [dataset.rows, dupSubset]
  );

  const totalMissing = useMemo(
    () => dataset.columns.reduce((acc, c) => acc + c.missingCount, 0),
    [dataset.columns]
  );

  const commitChange = (
    nextRows: DataRow[],
    operation: string,
    details: string,
    rowsAffected: number,
    renamed?: { oldName: string; newName: string }
  ) => {
    setUndoStack((prev) => [...prev.slice(-9), dataset]);

    const nextMappings: RoleMapping = { ...dataset.mappings };
    if (renamed) {
      (Object.keys(nextMappings) as Array<keyof RoleMapping>).forEach((role) => {
        if (nextMappings[role] === renamed.oldName) {
          nextMappings[role] = renamed.newName;
        }
      });
    }

    const { columns, mappings } = computeColumnsMeta(nextRows, nextMappings);
    const logEntry: TransformationLog = {
      id: `tx_${Date.now()}`,
      timestamp: new Date().toISOString(),
      operation,
      details,
      rowsAffected,
    };

    const updated: Dataset = {
      ...dataset,
      rows: nextRows,
      columns,
      mappings,
      updatedAt: new Date().toISOString(),
      transformations: [logEntry, ...dataset.transformations],
    };

    onUpdateDataset(updated);
    setFeedback(details);
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    onUpdateDataset(previous);
    setFeedback('Reverted last transformation step.');
  };

  const tableColumns: TableColumn<DataRow>[] = useMemo(() => {
    return dataset.columns.map((c) => ({
      key: c.name,
      label: `${c.name} (${c.type})`,
      numeric: c.type === 'number',
      render: (row) => {
        const v = row[c.name];
        if (v === null || v === undefined || v === '') {
          return <span className="text-[#B83838] text-xs font-mono">NULL</span>;
        }
        return String(v);
      },
    }));
  }, [dataset.columns]);

  const TABS: Array<{ id: CleaningTab; label: string }> = [
    { id: 'duplicates', label: 'Duplicates' },
    { id: 'missing', label: 'Missing Values' },
    { id: 'rename', label: 'Rename Column' },
    { id: 'types', label: 'Data Types' },
    { id: 'filter', label: 'Filter Records' },
    { id: 'sort', label: 'Sort Dataset' },
    { id: 'transform', label: 'Transform Values' },
  ];

  const safeCol = (val: string) =>
    dataset.columns.some((c) => c.name === val) ? val : dataset.columns[0]?.name || '';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#1E2022] tracking-tight">Data Cleaning Studio</h1>
          <p className="text-sm text-[#5F6368] mt-1">
            {dataset.name} · {dataset.rows.length.toLocaleString()} rows · {dataset.columns.length} columns · {totalMissing} missing cells · {dupCount} duplicates
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            className="px-3.5 py-2 text-xs font-medium text-[#1E2022] bg-white border border-[#DFD7C8] rounded-md hover:bg-[#F1ECE1] disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Undo ({undoStack.length})
          </button>
          <button
            type="button"
            onClick={() =>
              downloadTextFile(
                exportDatasetToCsv(dataset),
                `${dataset.name.toLowerCase().replace(/\s+/g, '_')}_cleaned.csv`,
                'text/csv;charset=utf-8;'
              )
            }
            className="px-3.5 py-2 text-xs font-medium text-white bg-[#146C53] rounded-md hover:bg-[#105743] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export Cleaned CSV
          </button>
        </div>
      </div>

      {feedback && (
        <div className="px-4 py-3 bg-[#E8F3EE] border border-[#BDDCCF] rounded-md flex items-center justify-between text-xs text-[#146C53]">
          <span className="inline-flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {feedback}
          </span>
          <button type="button" onClick={() => setFeedback(null)} className="text-[#146C53] hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Operation Workbench + Audit Log */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-[#DFD7C8] rounded-lg p-5 space-y-5">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F1ECE1] rounded-md">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  activeTab === t.id
                    ? 'bg-white text-[#1E2022] shadow-xs'
                    : 'text-[#5F6368] hover:text-[#1E2022]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {activeTab === 'duplicates' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-[#1E2022]">Duplicate Record Removal</h2>
                  <p className="text-xs text-[#72767A] mt-0.5">
                    Detect exact duplicates across all columns or choose specific key columns.
                  </p>
                </div>
                <span className="font-mono text-sm font-semibold text-[#B4691E] tabular-nums">
                  {dupCount} duplicate{dupCount === 1 ? '' : 's'} found
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {dataset.columns.map((col) => {
                  const selected = dupSubset.includes(col.name);
                  return (
                    <button
                      key={col.name}
                      type="button"
                      onClick={() =>
                        setDupSubset((prev) =>
                          prev.includes(col.name) ? prev.filter((c) => c !== col.name) : [...prev, col.name]
                        )
                      }
                      className={`px-2.5 py-1 text-xs rounded border transition-colors ${
                        selected
                          ? 'bg-[#146C53] text-white border-[#146C53]'
                          : 'bg-[#FAF8F3] text-[#4B4E52] border-[#DFD7C8] hover:border-[#146C53]'
                      }`}
                    >
                      {col.name}
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-[#72767A]">
                {dupSubset.length === 0
                  ? 'Evaluating full-row exact duplicates.'
                  : `Evaluating duplicates on key subset: ${dupSubset.join(', ')}.`}
              </p>
              <button
                type="button"
                disabled={dupCount === 0}
                onClick={() => {
                  const res = cleanRemoveDuplicates(dataset.rows, dupSubset.length > 0 ? dupSubset : undefined);
                  commitChange(res.rows, 'Remove Duplicates', res.details, res.rowsAffected);
                }}
                className="px-4 py-2 text-xs font-medium text-white bg-[#146C53] rounded-md hover:bg-[#105743] disabled:opacity-40 inline-flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Remove {dupCount} Duplicate{dupCount === 1 ? '' : 's'}
              </button>
            </div>
          )}

          {activeTab === 'missing' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-sm font-semibold text-[#1E2022]">Missing Value Remediation</h2>
                <p className="text-xs text-[#72767A] mt-0.5">
                  Impute null cells with statistical estimators (mean, median, mode) or remove incomplete rows.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#4B4E52] mb-1">Target Column</label>
                  <select
                    value={safeCol(missingCol)}
                    onChange={(e) => setMissingCol(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-[#FAF8F3] border border-[#DFD7C8] rounded-md"
                  >
                    {dataset.columns.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name} ({c.missingCount} missing)
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4B4E52] mb-1">Strategy</label>
                  <select
                    value={missingStrategy}
                    onChange={(e) => setMissingStrategy(e.target.value as MissingStrategy)}
                    className="w-full px-3 py-2 text-xs bg-[#FAF8F3] border border-[#DFD7C8] rounded-md"
                  >
                    <option value="median">Impute Median (numeric)</option>
                    <option value="mean">Impute Mean (numeric)</option>
                    <option value="mode">Impute Mode (most frequent)</option>
                    <option value="zero">Fill with Zero (0)</option>
                    <option value="custom">Fill with Custom Value</option>
                    <option value="drop">Drop Rows with Missing Value</option>
                  </select>
                </div>
                {missingStrategy === 'custom' && (
                  <div>
                    <label className="block text-xs font-medium text-[#4B4E52] mb-1">Replacement Value</label>
                    <input
                      type="text"
                      value={missingCustomVal}
                      onChange={(e) => setMissingCustomVal(e.target.value)}
                      placeholder="e.g. Unknown"
                      className="w-full px-3 py-2 text-xs bg-[#FAF8F3] border border-[#DFD7C8] rounded-md"
                    />
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  const col = safeCol(missingCol);
                  const res = cleanHandleMissing(dataset.rows, col, missingStrategy, missingCustomVal);
                  commitChange(res.rows, 'Handle Missing Values', res.details, res.rowsAffected);
                }}
                className="px-4 py-2 text-xs font-medium text-white bg-[#146C53] rounded-md hover:bg-[#105743]"
              >
                Apply Remediation
              </button>
            </div>
          )}

          {activeTab === 'rename' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-sm font-semibold text-[#1E2022]">Rename Column</h2>
                <p className="text-xs text-[#72767A] mt-0.5">
                  Updates column headers and preserves semantic analytical role mappings.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#4B4E52] mb-1">Existing Column</label>
                  <select
                    value={safeCol(renameCol)}
                    onChange={(e) => setRenameCol(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-[#FAF8F3] border border-[#DFD7C8] rounded-md"
                  >
                    {dataset.columns.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4B4E52] mb-1">New Column Name</label>
                  <input
                    type="text"
                    value={renameNewName}
                    onChange={(e) => setRenameNewName(e.target.value)}
                    placeholder="e.g. gross_revenue"
                    className="w-full px-3 py-2 text-xs bg-[#FAF8F3] border border-[#DFD7C8] rounded-md"
                  />
                </div>
              </div>
              <button
                type="button"
                disabled={!renameNewName.trim()}
                onClick={() => {
                  const oldName = safeCol(renameCol);
                  const nextName = renameNewName.trim();
                  const res = cleanRenameColumn(dataset.rows, oldName, nextName);
                  commitChange(res.rows, 'Rename Column', res.details, res.rowsAffected, {
                    oldName,
                    newName: nextName,
                  });
                  setRenameCol(nextName);
                  setRenameNewName('');
                }}
                className="px-4 py-2 text-xs font-medium text-white bg-[#146C53] rounded-md hover:bg-[#105743] disabled:opacity-40"
              >
                Rename Column
              </button>
            </div>
          )}

          {activeTab === 'types' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-sm font-semibold text-[#1E2022]">Change Column Data Type</h2>
                <p className="text-xs text-[#72767A] mt-0.5">
                  Cast values to numeric, ISO date, boolean, or string formats.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#4B4E52] mb-1">Column</label>
                  <select
                    value={safeCol(typeCol)}
                    onChange={(e) => setTypeCol(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-[#FAF8F3] border border-[#DFD7C8] rounded-md"
                  >
                    {dataset.columns.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name} (currently {c.type})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4B4E52] mb-1">Target Data Type</label>
                  <select
                    value={targetType}
                    onChange={(e) => setTargetType(e.target.value as ColumnType)}
                    className="w-full px-3 py-2 text-xs bg-[#FAF8F3] border border-[#DFD7C8] rounded-md"
                  >
                    <option value="number">Number (Float / Currency)</option>
                    <option value="date">Date (YYYY-MM-DD)</option>
                    <option value="string">String (Text)</option>
                    <option value="boolean">Boolean (True / False)</option>
                  </select>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  const col = safeCol(typeCol);
                  const res = cleanChangeType(dataset.rows, col, targetType);
                  commitChange(res.rows, 'Change Data Type', res.details, res.rowsAffected);
                }}
                className="px-4 py-2 text-xs font-medium text-white bg-[#146C53] rounded-md hover:bg-[#105743]"
              >
                Cast Data Type
              </button>
            </div>
          )}

          {activeTab === 'filter' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-sm font-semibold text-[#1E2022]">Filter Dataset Records</h2>
                <p className="text-xs text-[#72767A] mt-0.5">
                  Retain only records matching your condition. Use Undo to revert if needed.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#4B4E52] mb-1">Column</label>
                  <select
                    value={safeCol(filterCol)}
                    onChange={(e) => setFilterCol(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-[#FAF8F3] border border-[#DFD7C8] rounded-md"
                  >
                    {dataset.columns.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4B4E52] mb-1">Condition</label>
                  <select
                    value={filterOp}
                    onChange={(e) => setFilterOp(e.target.value as FilterOperator)}
                    className="w-full px-3 py-2 text-xs bg-[#FAF8F3] border border-[#DFD7C8] rounded-md"
                  >
                    <option value="not_empty">Is Not Empty</option>
                    <option value="equals">Equals</option>
                    <option value="not_equals">Does Not Equal</option>
                    <option value="contains">Contains Text</option>
                    <option value="gt">Greater Than (&gt;)</option>
                    <option value="gte">Greater or Equal (&gt;=)</option>
                    <option value="lt">Less Than (&lt;)</option>
                    <option value="lte">Less or Equal (&lt;=)</option>
                  </select>
                </div>
                {filterOp !== 'not_empty' && (
                  <div>
                    <label className="block text-xs font-medium text-[#4B4E52] mb-1">Value</label>
                    <input
                      type="text"
                      value={filterVal}
                      onChange={(e) => setFilterVal(e.target.value)}
                      placeholder="Comparison value"
                      className="w-full px-3 py-2 text-xs bg-[#FAF8F3] border border-[#DFD7C8] rounded-md"
                    />
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  const col = safeCol(filterCol);
                  const res = cleanFilterRows(dataset.rows, col, filterOp, filterVal);
                  commitChange(res.rows, 'Filter Records', res.details, res.rowsAffected);
                }}
                className="px-4 py-2 text-xs font-medium text-white bg-[#146C53] rounded-md hover:bg-[#105743] inline-flex items-center gap-1.5"
              >
                <Filter className="w-3.5 h-3.5" />
                Apply Record Filter
              </button>
            </div>
          )}

          {activeTab === 'sort' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-sm font-semibold text-[#1E2022]">Sort Dataset</h2>
                <p className="text-xs text-[#72767A] mt-0.5">
                  Persist a canonical sort order on the active dataset.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#4B4E52] mb-1">Sort By Column</label>
                  <select
                    value={safeCol(sortCol)}
                    onChange={(e) => setSortCol(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-[#FAF8F3] border border-[#DFD7C8] rounded-md"
                  >
                    {dataset.columns.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4B4E52] mb-1">Direction</label>
                  <select
                    value={sortDir}
                    onChange={(e) => setSortDir(e.target.value as 'asc' | 'desc')}
                    className="w-full px-3 py-2 text-xs bg-[#FAF8F3] border border-[#DFD7C8] rounded-md"
                  >
                    <option value="desc">Descending (Z–A / High–Low)</option>
                    <option value="asc">Ascending (A–Z / Low–High)</option>
                  </select>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  const col = safeCol(sortCol);
                  const res = cleanSortRows(dataset.rows, col, sortDir);
                  commitChange(res.rows, 'Sort Dataset', res.details, res.rowsAffected);
                }}
                className="px-4 py-2 text-xs font-medium text-white bg-[#146C53] rounded-md hover:bg-[#105743]"
              >
                Apply Sort Order
              </button>
            </div>
          )}

          {activeTab === 'transform' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-sm font-semibold text-[#1E2022]">Transform Column Values</h2>
                <p className="text-xs text-[#72767A] mt-0.5">
                  Standardize text casing, trim extraneous whitespace, or apply arithmetic scaling.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#4B4E52] mb-1">Column</label>
                  <select
                    value={safeCol(transformCol)}
                    onChange={(e) => setTransformCol(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-[#FAF8F3] border border-[#DFD7C8] rounded-md"
                  >
                    {dataset.columns.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name} ({c.type})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4B4E52] mb-1">Transformation</label>
                  <select
                    value={transformOp}
                    onChange={(e) => setTransformOp(e.target.value as ValueTransform)}
                    className="w-full px-3 py-2 text-xs bg-[#FAF8F3] border border-[#DFD7C8] rounded-md"
                  >
                    <option value="trim">Trim Whitespace</option>
                    <option value="titlecase">Title Case</option>
                    <option value="uppercase">UPPERCASE</option>
                    <option value="lowercase">lowercase</option>
                    <option value="round2">Round to 2 Decimals</option>
                    <option value="abs">Absolute Value</option>
                    <option value="multiply">Multiply by Factor</option>
                    <option value="add">Add Constant Offset</option>
                  </select>
                </div>
                {(transformOp === 'multiply' || transformOp === 'add') && (
                  <div>
                    <label className="block text-xs font-medium text-[#4B4E52] mb-1">Factor / Offset</label>
                    <input
                      type="number"
                      step="any"
                      value={transformParam}
                      onChange={(e) => setTransformParam(Number(e.target.value))}
                      className="w-full px-3 py-2 text-xs font-mono bg-[#FAF8F3] border border-[#DFD7C8] rounded-md"
                    />
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  const col = safeCol(transformCol);
                  const res = cleanTransformColumn(dataset.rows, col, transformOp, transformParam);
                  commitChange(res.rows, 'Transform Values', res.details, res.rowsAffected);
                }}
                className="px-4 py-2 text-xs font-medium text-white bg-[#146C53] rounded-md hover:bg-[#105743] inline-flex items-center gap-1.5"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Run Transformation
              </button>
            </div>
          )}
        </div>

        {/* Transformation Audit Log */}
        <div className="bg-white border border-[#DFD7C8] rounded-lg p-5 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#1E2022]">Transformation Log</h2>
              <span className="text-xs font-mono text-[#72767A] tabular-nums">
                {dataset.transformations.length} step{dataset.transformations.length === 1 ? '' : 's'}
              </span>
            </div>

            {dataset.transformations.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#72767A]">
                No cleaning transformations applied yet. All steps taken here are automatically saved with the dataset.
              </div>
            ) : (
              <ol className="space-y-3 max-h-60 overflow-y-auto pr-1 divide-y divide-[#EFEAE0]">
                {dataset.transformations.map((log) => (
                  <li key={log.id} className="pt-2 first:pt-0">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#1E2022]">{log.operation}</span>
                      <span className="font-mono text-[11px] text-[#72767A] tabular-nums">
                        {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="text-xs text-[#5F6368] mt-0.5">{log.details}</p>
                  </li>
                ))}
              </ol>
            )}
          </div>

          <div className="pt-4 mt-4 border-t border-[#EAE3D5] text-xs text-[#72767A] flex items-center justify-between">
            <span>Column Quality</span>
            <span className="font-mono text-[#1E2022] tabular-nums">
              {dataset.columns.filter((c) => c.missingCount === 0).length}/{dataset.columns.length} complete
            </span>
          </div>
        </div>
      </div>

      {/* Live Working Table */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#1E2022]">Working Dataset Records</h2>
          <span className="text-xs text-[#72767A]">Live view updates immediately after each operation</span>
        </div>
        <DataTable
          columns={tableColumns}
          rows={dataset.rows}
          pageSize={10}
          searchPlaceholder="Filter records across all columns..."
        />
      </div>
    </div>
  );
};
