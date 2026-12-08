import Papa from 'papaparse';
import {
  CellValue,
  ColumnMeta,
  ColumnType,
  DataRow,
  Dataset,
  RoleMapping,
  SemanticRole,
  ValidationIssue,
  ValidationReport,
} from '../types/bizmetrics';

const ROLE_PATTERNS: Array<{ role: Exclude<SemanticRole, 'none'>; patterns: RegExp[] }> = [
  { role: 'date', patterns: [/^date$/i, /order_?date/i, /trans.*date/i, /period/i, /month/i, /timestamp/i, /created/i] },
  { role: 'revenue', patterns: [/^revenue$/i, /^sales$/i, /gross_?rev/i, /total_?sales/i, /^amount$/i, /income/i, /turnover/i] },
  { role: 'expense', patterns: [/expense/i, /^cost$/i, /cogs/i, /spend/i, /opex/i, /outflow/i] },
  { role: 'profit', patterns: [/profit/i, /net_?income/i, /ebitda/i, /margin_?amt/i] },
  { role: 'quantity', patterns: [/qty/i, /quantity/i, /units/i, /volume/i, /^count$/i] },
  { role: 'product', patterns: [/product/i, /^item$/i, /sku/i, /offering/i, /service/i] },
  { role: 'category', patterns: [/category/i, /segment/i, /line/i, /department/i, /vertical/i] },
  { role: 'region', patterns: [/region/i, /country/i, /territory/i, /market/i, /location/i, /state/i, /geo/i] },
  { role: 'customer', patterns: [/customer/i, /client/i, /account/i, /buyer/i, /company/i] },
  { role: 'budget', patterns: [/budget/i, /target/i, /plan/i, /quota/i] },
  { role: 'channel', patterns: [/channel/i, /source/i, /medium/i] },
];

export function isMissing(val: CellValue | undefined): boolean {
  if (val === null || val === undefined) return true;
  if (typeof val === 'number') return Number.isNaN(val);
  if (typeof val === 'string') {
    const trimmed = val.trim().toLowerCase();
    return trimmed === '' || trimmed === 'null' || trimmed === 'na' || trimmed === 'n/a' || trimmed === 'nan' || trimmed === 'undefined';
  }
  return false;
}

export function parseNumeric(val: CellValue | undefined): number | null {
  if (isMissing(val)) return null;
  if (typeof val === 'number') return Number.isFinite(val) ? val : null;
  if (typeof val === 'boolean') return val ? 1 : 0;
  const cleaned = String(val).replace(/[$,%\s,]/g, '');
  if (cleaned === '') return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

export function parseDateValue(val: CellValue | undefined): Date | null {
  if (isMissing(val)) return null;
  if (typeof val === 'number') return null;
  const s = String(val).trim();
  // Match YYYY-MM-DD, YYYY/MM/DD, MM/DD/YYYY, YYYY-MM
  if (/^\d{4}[-/]\d{1,2}([-/]\d{1,2})?/.test(s) || /^\d{1,2}\/\d{1,2}\/\d{2,4}$/.test(s)) {
    const normalized = /^\d{4}-\d{2}$/.test(s) ? `${s}-01` : s;
    const d = new Date(normalized);
    if (!Number.isNaN(d.getTime()) && d.getFullYear() >= 1970 && d.getFullYear() <= 2100) {
      return d;
    }
  }
  return null;
}

export function toYearMonth(val: CellValue | undefined): string | null {
  const d = parseDateValue(val);
  if (!d) return null;
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function inferColumnType(rows: DataRow[], colName: string): ColumnType {
  let numHits = 0;
  let dateHits = 0;
  let boolHits = 0;
  let nonEmpty = 0;

  const limit = Math.min(rows.length, 300);
  for (let i = 0; i < limit; i++) {
    const v = rows[i][colName];
    if (isMissing(v)) continue;
    nonEmpty++;

    if (typeof v === 'boolean' || (typeof v === 'string' && /^(true|false)$/i.test(v.trim()))) {
      boolHits++;
    } else if (parseDateValue(v) !== null) {
      dateHits++;
    } else if (parseNumeric(v) !== null) {
      numHits++;
    }
  }

  if (nonEmpty === 0) return 'string';
  if (dateHits / nonEmpty >= 0.75) return 'date';
  if (numHits / nonEmpty >= 0.8) return 'number';
  if (boolHits / nonEmpty >= 0.85) return 'boolean';
  return 'string';
}

export function autoDetectMappings(columns: Array<{ name: string; type: ColumnType }>): RoleMapping {
  const mapping: RoleMapping = {
    date: null,
    revenue: null,
    expense: null,
    profit: null,
    quantity: null,
    product: null,
    category: null,
    region: null,
    customer: null,
    budget: null,
    channel: null,
  };

  const used = new Set<string>();

  for (const { role, patterns } of ROLE_PATTERNS) {
    for (const col of columns) {
      if (used.has(col.name)) continue;
      if (patterns.some((p) => p.test(col.name))) {
        mapping[role] = col.name;
        used.add(col.name);
        break;
      }
    }
  }

  // Fallback by data type if date or revenue were not matched by header name
  if (!mapping.date) {
    const firstDate = columns.find((c) => c.type === 'date' && !used.has(c.name));
    if (firstDate) {
      mapping.date = firstDate.name;
      used.add(firstDate.name);
    }
  }
  if (!mapping.revenue) {
    const firstNum = columns.find((c) => c.type === 'number' && !used.has(c.name));
    if (firstNum) {
      mapping.revenue = firstNum.name;
      used.add(firstNum.name);
    }
  }

  return mapping;
}

export function computeColumnsMeta(rows: DataRow[], existingMappings?: RoleMapping): {
  columns: ColumnMeta[];
  mappings: RoleMapping;
} {
  const keySet = new Set<string>();
  for (const row of rows) {
    Object.keys(row).forEach((k) => keySet.add(k));
  }
  const colNames = Array.from(keySet);

  const basic = colNames.map((name) => ({
    name,
    type: inferColumnType(rows, name),
  }));

  const autoMap = autoDetectMappings(basic);
  const mappings: RoleMapping = { ...autoMap };

  if (existingMappings) {
    (Object.keys(existingMappings) as Array<keyof RoleMapping>).forEach((role) => {
      const col = existingMappings[role];
      if (col && colNames.includes(col)) {
        mappings[role] = col;
      }
    });
  }

  const colToRole = new Map<string, SemanticRole>();
  (Object.keys(mappings) as Array<keyof RoleMapping>).forEach((role) => {
    const c = mappings[role];
    if (c) colToRole.set(c, role);
  });

  const columns: ColumnMeta[] = basic.map((b) => {
    let missingCount = 0;
    const uniques = new Set<string>();
    const samples: string[] = [];

    for (const row of rows) {
      const val = row[b.name];
      if (isMissing(val)) {
        missingCount++;
      } else {
        const str = String(val);
        uniques.add(str);
        if (samples.length < 3 && !samples.includes(str)) {
          samples.push(str);
        }
      }
    }

    return {
      name: b.name,
      type: b.type,
      role: colToRole.get(b.name) || 'none',
      missingCount,
      uniqueCount: uniques.size,
      sampleValues: samples,
    };
  });

  return { columns, mappings };
}

export function normalizeRowsByType(rows: DataRow[], columns: ColumnMeta[]): DataRow[] {
  return rows.map((row) => {
    const next: DataRow = {};
    for (const col of columns) {
      const raw = row[col.name];
      if (isMissing(raw)) {
        next[col.name] = null;
      } else if (col.type === 'number') {
        const parsed = parseNumeric(raw);
        next[col.name] = parsed !== null ? parsed : raw;
      } else if (col.type === 'boolean') {
        if (typeof raw === 'boolean') next[col.name] = raw;
        else next[col.name] = String(raw).trim().toLowerCase() === 'true';
      } else {
        next[col.name] = typeof raw === 'string' ? raw : String(raw);
      }
    }
    return next;
  });
}

export function buildDatasetFromRows(
  name: string,
  rawRows: DataRow[],
  sourceType: 'csv' | 'json' | 'sample',
  notes = '',
  existingMappings?: RoleMapping
): Dataset {
  const { columns, mappings } = computeColumnsMeta(rawRows, existingMappings);
  const normalized = normalizeRowsByType(rawRows, columns);
  const now = new Date().toISOString();
  return {
    id: `ds_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name,
    sourceType,
    createdAt: now,
    updatedAt: now,
    rows: normalized,
    columns,
    mappings,
    transformations: [],
    notes,
  };
}

export function detectDuplicates(rows: DataRow[], subsetColumns?: string[]): number[] {
  const seen = new Set<string>();
  const dupIndices: number[] = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const keys = subsetColumns && subsetColumns.length > 0 ? subsetColumns : Object.keys(row).sort();
    const signature = keys.map((k) => `${k}:${row[k] === null || row[k] === undefined ? '__NULL__' : String(row[k])}`).join('|');
    if (seen.has(signature)) {
      dupIndices.push(i);
    } else {
      seen.add(signature);
    }
  }
  return dupIndices;
}

export function validateRows(rows: DataRow[]): ValidationReport {
  const issues: ValidationIssue[] = [];

  if (!Array.isArray(rows) || rows.length === 0) {
    return {
      valid: false,
      rowCount: 0,
      columnCount: 0,
      duplicateRowIndices: [],
      totalMissingCells: 0,
      missingByColumn: {},
      issues: [
        {
          severity: 'error',
          code: 'EMPTY_DATASET',
          message: 'Dataset contains no records. Verify the file has a header row and at least one data row.',
        },
      ],
    };
  }

  const { columns, mappings } = computeColumnsMeta(rows);
  if (columns.length === 0) {
    return {
      valid: false,
      rowCount: rows.length,
      columnCount: 0,
      duplicateRowIndices: [],
      totalMissingCells: 0,
      missingByColumn: {},
      issues: [
        {
          severity: 'error',
          code: 'NO_COLUMNS',
          message: 'No valid column headers were detected in the file.',
        },
      ],
    };
  }

  const missingByColumn: Record<string, number> = {};
  let totalMissingCells = 0;

  for (const col of columns) {
    missingByColumn[col.name] = col.missingCount;
    totalMissingCells += col.missingCount;
    if (col.missingCount > 0) {
      const pct = ((col.missingCount / rows.length) * 100).toFixed(1);
      issues.push({
        severity: col.missingCount / rows.length > 0.25 ? 'warning' : 'info',
        code: 'MISSING_VALUES',
        column: col.name,
        count: col.missingCount,
        message: `Column "${col.name}" has ${col.missingCount} missing value${col.missingCount === 1 ? '' : 's'} (${pct}%).`,
      });
    }
  }

  const duplicateRowIndices = detectDuplicates(rows);
  if (duplicateRowIndices.length > 0) {
    issues.push({
      severity: 'warning',
      code: 'DUPLICATES_FOUND',
      count: duplicateRowIndices.length,
      message: `${duplicateRowIndices.length} exact duplicate record${duplicateRowIndices.length === 1 ? '' : 's'} detected.`,
    });
  }

  if (!mappings.revenue) {
    issues.push({
      severity: 'warning',
      code: 'NO_REVENUE_COLUMN',
      message: 'No numeric revenue/sales column was automatically detected. Map a revenue column manually below.',
    });
  }

  if (!mappings.date) {
    issues.push({
      severity: 'info',
      code: 'NO_DATE_COLUMN',
      message: 'No date column detected. Time-series trends and forecasting require a valid date field.',
    });
  }

  return {
    valid: true,
    rowCount: rows.length,
    columnCount: columns.length,
    duplicateRowIndices,
    totalMissingCells,
    missingByColumn,
    issues,
  };
}

export function parseCsvText(csvText: string): {
  rows: DataRow[];
  report: ValidationReport;
  parseError?: string;
} {
  const trimmed = csvText.trim();
  if (!trimmed) {
    return {
      rows: [],
      report: validateRows([]),
      parseError: 'The uploaded CSV file is empty.',
    };
  }

  const parsed = Papa.parse<Record<string, unknown>>(trimmed, {
    header: true,
    skipEmptyLines: 'greedy',
    dynamicTyping: false,
    transformHeader: (h) => h.trim(),
  });

  if (parsed.errors.length > 0) {
    const fatal = parsed.errors.find((e) => e.type === 'Quotes' || e.type === 'Delimiter');
    if (fatal && parsed.data.length === 0) {
      return {
        rows: [],
        report: validateRows([]),
        parseError: `Malformed CSV at row ${fatal.row ?? 0}: ${fatal.message}`,
      };
    }
  }

  const fields = (parsed.meta.fields || []).filter((f) => f && f.trim() !== '');
  if (fields.length === 0) {
    return {
      rows: [],
      report: validateRows([]),
      parseError: 'CSV header row is missing or invalid. Ensure the first line contains column names.',
    };
  }

  const cleanRows: DataRow[] = parsed.data.map((raw) => {
    const row: DataRow = {};
    for (const f of fields) {
      const val = raw[f];
      if (val === undefined || val === null || val === '') {
        row[f] = null;
      } else {
        row[f] = typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean' ? val : String(val);
      }
    }
    return row;
  });

  const report = validateRows(cleanRows);
  if (parsed.errors.length > 0) {
    report.issues.unshift({
      severity: 'warning',
      code: 'CSV_PARSE_WARNINGS',
      count: parsed.errors.length,
      message: `Parser flagged ${parsed.errors.length} structural warning(s) (e.g., Row ${parsed.errors[0].row}: ${parsed.errors[0].message}).`,
    });
  }

  return { rows: cleanRows, report };
}

export function parseJsonText(jsonText: string): {
  rows: DataRow[];
  report: ValidationReport;
  parseError?: string;
} {
  const trimmed = jsonText.trim();
  if (!trimmed) {
    return {
      rows: [],
      report: validateRows([]),
      parseError: 'The uploaded JSON file is empty.',
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch (err) {
    return {
      rows: [],
      report: validateRows([]),
      parseError: `Invalid JSON syntax: ${err instanceof Error ? err.message : 'Unable to parse file.'}`,
    };
  }

  let rawArray: unknown[] | null = null;
  if (Array.isArray(parsed)) {
    rawArray = parsed;
  } else if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    const candidateKey = Object.keys(obj).find((k) => Array.isArray(obj[k]));
    if (candidateKey) {
      rawArray = obj[candidateKey] as unknown[];
    }
  }

  if (!rawArray || rawArray.length === 0) {
    return {
      rows: [],
      report: validateRows([]),
      parseError: 'JSON must be a non-empty array of record objects (e.g. [{"date": "2026-01-01", "revenue": 1200}]).',
    };
  }

  const validObjects = rawArray.filter((item) => item !== null && typeof item === 'object' && !Array.isArray(item));
  if (validObjects.length === 0) {
    return {
      rows: [],
      report: validateRows([]),
      parseError: 'JSON array does not contain tabular objects. Nested primitive arrays cannot be mapped to columns.',
    };
  }

  const allKeys = new Set<string>();
  validObjects.forEach((item) => {
    Object.keys(item as Record<string, unknown>).forEach((k) => allKeys.add(k));
  });
  const keyList = Array.from(allKeys);

  const cleanRows: DataRow[] = validObjects.map((item) => {
    const rec = item as Record<string, unknown>;
    const row: DataRow = {};
    for (const k of keyList) {
      const v = rec[k];
      if (v === null || v === undefined || v === '') {
        row[k] = null;
      } else if (typeof v === 'object') {
        row[k] = JSON.stringify(v);
      } else {
        row[k] = v as CellValue;
      }
    }
    return row;
  });

  const report = validateRows(cleanRows);
  return { rows: cleanRows, report };
}

// ==========================================
// Data Cleaning Studio Operations (Pandas-style)
// ==========================================

export function cleanRemoveDuplicates(rows: DataRow[], subsetColumns?: string[]) {
  const dupSet = new Set(detectDuplicates(rows, subsetColumns));
  const nextRows = rows.filter((_, idx) => !dupSet.has(idx));
  return {
    rows: nextRows,
    rowsAffected: dupSet.size,
    details:
      subsetColumns && subsetColumns.length > 0
        ? `Removed ${dupSet.size} duplicate rows on [${subsetColumns.join(', ')}]`
        : `Removed ${dupSet.size} exact duplicate rows`,
  };
}

export type MissingStrategy = 'drop' | 'mean' | 'median' | 'mode' | 'zero' | 'custom';

export function cleanHandleMissing(
  rows: DataRow[],
  column: string,
  strategy: MissingStrategy,
  customValue?: string
) {
  let affected = 0;

  if (strategy === 'drop') {
    const nextRows = rows.filter((r) => {
      const miss = isMissing(r[column]);
      if (miss) affected++;
      return !miss;
    });
    return {
      rows: nextRows,
      rowsAffected: affected,
      details: `Dropped ${affected} rows with missing "${column}"`,
    };
  }

  let fillValue: CellValue = customValue ?? '';

  if (strategy === 'zero') {
    fillValue = 0;
  } else if (strategy === 'mean' || strategy === 'median') {
    const nums = rows
      .map((r) => parseNumeric(r[column]))
      .filter((v): v is number => v !== null)
      .sort((a, b) => a - b);
    if (nums.length > 0) {
      if (strategy === 'mean') {
        fillValue = Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 100) / 100;
      } else {
        const mid = Math.floor(nums.length / 2);
        fillValue = nums.length % 2 === 0 ? Math.round(((nums[mid - 1] + nums[mid]) / 2) * 100) / 100 : nums[mid];
      }
    } else {
      fillValue = 0;
    }
  } else if (strategy === 'mode') {
    const freq = new Map<string, { val: CellValue; count: number }>();
    for (const r of rows) {
      if (!isMissing(r[column])) {
        const k = String(r[column]);
        const cur = freq.get(k);
        if (cur) cur.count++;
        else freq.set(k, { val: r[column], count: 1 });
      }
    }
    let best: { val: CellValue; count: number } | null = null;
    freq.forEach((entry) => {
      if (!best || entry.count > best.count) best = entry;
    });
    fillValue = best ? (best as { val: CellValue; count: number }).val : '';
  }

  const nextRows = rows.map((r) => {
    if (isMissing(r[column])) {
      affected++;
      return { ...r, [column]: fillValue };
    }
    return r;
  });

  return {
    rows: nextRows,
    rowsAffected: affected,
    details: `Imputed ${affected} missing cells in "${column}" using ${strategy} (${String(fillValue)})`,
  };
}

export function cleanRenameColumn(rows: DataRow[], oldName: string, newName: string) {
  const trimmed = newName.trim();
  if (!trimmed || trimmed === oldName) {
    return { rows, rowsAffected: 0, details: 'No column renamed' };
  }
  const nextRows = rows.map((r) => {
    const next: DataRow = {};
    for (const k of Object.keys(r)) {
      next[k === oldName ? trimmed : k] = r[k];
    }
    return next;
  });
  return {
    rows: nextRows,
    rowsAffected: rows.length,
    details: `Renamed column "${oldName}" to "${trimmed}"`,
  };
}

export function cleanChangeType(rows: DataRow[], column: string, targetType: ColumnType) {
  let converted = 0;
  const nextRows = rows.map((r) => {
    const val = r[column];
    if (isMissing(val)) return r;
    let nextVal: CellValue = val;
    if (targetType === 'number') {
      const n = parseNumeric(val);
      nextVal = n !== null ? n : null;
      converted++;
    } else if (targetType === 'string') {
      nextVal = String(val);
      converted++;
    } else if (targetType === 'boolean') {
      const s = String(val).trim().toLowerCase();
      nextVal = s === 'true' || s === '1' || s === 'yes';
      converted++;
    } else if (targetType === 'date') {
      const d = parseDateValue(val);
      nextVal = d ? d.toISOString().slice(0, 10) : String(val);
      converted++;
    }
    return { ...r, [column]: nextVal };
  });

  return {
    rows: nextRows,
    rowsAffected: converted,
    details: `Cast "${column}" to ${targetType} across ${converted} records`,
  };
}

export type FilterOperator = 'equals' | 'not_equals' | 'contains' | 'gt' | 'gte' | 'lt' | 'lte' | 'not_empty';

export function cleanFilterRows(
  rows: DataRow[],
  column: string,
  operator: FilterOperator,
  value: string
) {
  const nextRows = rows.filter((r) => {
    const cell = r[column];
    if (operator === 'not_empty') return !isMissing(cell);
    if (isMissing(cell)) return false;

    const numCell = parseNumeric(cell);
    const numTarget = parseNumeric(value);
    const strCell = String(cell).toLowerCase();
    const strTarget = value.trim().toLowerCase();

    switch (operator) {
      case 'equals':
        return numCell !== null && numTarget !== null ? numCell === numTarget : strCell === strTarget;
      case 'not_equals':
        return numCell !== null && numTarget !== null ? numCell !== numTarget : strCell !== strTarget;
      case 'contains':
        return strCell.includes(strTarget);
      case 'gt':
        return numCell !== null && numTarget !== null ? numCell > numTarget : strCell > strTarget;
      case 'gte':
        return numCell !== null && numTarget !== null ? numCell >= numTarget : strCell >= strTarget;
      case 'lt':
        return numCell !== null && numTarget !== null ? numCell < numTarget : strCell < strTarget;
      case 'lte':
        return numCell !== null && numTarget !== null ? numCell <= numTarget : strCell <= strTarget;
      default:
        return true;
    }
  });

  const removed = rows.length - nextRows.length;
  return {
    rows: nextRows,
    rowsAffected: removed,
    details: `Filtered "${column}" (${operator} "${value}") — removed ${removed} rows, kept ${nextRows.length}`,
  };
}

export function cleanSortRows(rows: DataRow[], column: string, direction: 'asc' | 'desc') {
  const mult = direction === 'asc' ? 1 : -1;
  const nextRows = [...rows].sort((a, b) => {
    const va = a[column];
    const vb = b[column];
    if (isMissing(va) && isMissing(vb)) return 0;
    if (isMissing(va)) return 1;
    if (isMissing(vb)) return -1;

    const na = parseNumeric(va);
    const nb = parseNumeric(vb);
    if (na !== null && nb !== null) return (na - nb) * mult;

    return String(va).localeCompare(String(vb)) * mult;
  });

  return {
    rows: nextRows,
    rowsAffected: rows.length,
    details: `Sorted dataset by "${column}" (${direction.toUpperCase()})`,
  };
}

export type ValueTransform =
  | 'trim'
  | 'titlecase'
  | 'uppercase'
  | 'lowercase'
  | 'round2'
  | 'abs'
  | 'multiply'
  | 'add';

export function cleanTransformColumn(
  rows: DataRow[],
  column: string,
  transform: ValueTransform,
  param = 1
) {
  let affected = 0;
  const nextRows = rows.map((r) => {
    const val = r[column];
    if (isMissing(val)) return r;
    let nextVal: CellValue = val;

    if (transform === 'trim') {
      nextVal = String(val).trim().replace(/\s+/g, ' ');
    } else if (transform === 'uppercase') {
      nextVal = String(val).trim().toUpperCase();
    } else if (transform === 'lowercase') {
      nextVal = String(val).trim().toLowerCase();
    } else if (transform === 'titlecase') {
      nextVal = String(val)
        .trim()
        .replace(/\s+/g, ' ')
        .replace(/\b\w/g, (ch) => ch.toUpperCase());
    } else {
      const n = parseNumeric(val);
      if (n === null) return r;
      if (transform === 'round2') nextVal = Math.round(n * 100) / 100;
      else if (transform === 'abs') nextVal = Math.abs(n);
      else if (transform === 'multiply') nextVal = Math.round(n * param * 100) / 100;
      else if (transform === 'add') nextVal = Math.round((n + param) * 100) / 100;
    }

    if (nextVal !== val) affected++;
    return { ...r, [column]: nextVal };
  });

  return {
    rows: nextRows,
    rowsAffected: affected,
    details: `Applied ${transform}${transform === 'multiply' || transform === 'add' ? ` (${param})` : ''} on "${column}" (${affected} cells updated)`,
  };
}

export function exportDatasetToCsv(dataset: Dataset): string {
  const fields = dataset.columns.map((c) => c.name);
  return Papa.unparse({
    fields,
    data: dataset.rows.map((r) => fields.map((f) => (r[f] === null || r[f] === undefined ? '' : r[f]))),
  });
}

export function downloadTextFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
