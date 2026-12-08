export type ColumnType = 'string' | 'number' | 'date' | 'boolean';

export type SemanticRole =
  | 'date'
  | 'revenue'
  | 'expense'
  | 'profit'
  | 'quantity'
  | 'product'
  | 'category'
  | 'region'
  | 'customer'
  | 'budget'
  | 'channel'
  | 'none';

export type RoleMapping = Record<Exclude<SemanticRole, 'none'>, string | null>;

export interface ColumnMeta {
  name: string;
  type: ColumnType;
  role: SemanticRole;
  missingCount: number;
  uniqueCount: number;
  sampleValues: string[];
}

export type CellValue = string | number | boolean | null;
export type DataRow = Record<string, CellValue>;

export interface TransformationLog {
  id: string;
  timestamp: string;
  operation: string;
  details: string;
  rowsAffected: number;
}

export interface Dataset {
  id: string;
  name: string;
  sourceType: 'csv' | 'json' | 'sample';
  createdAt: string;
  updatedAt: string;
  rows: DataRow[];
  columns: ColumnMeta[];
  mappings: RoleMapping;
  transformations: TransformationLog[];
  notes: string;
}

export interface ValidationIssue {
  severity: 'error' | 'warning' | 'info';
  code: string;
  message: string;
  column?: string;
  count?: number;
}

export interface ValidationReport {
  valid: boolean;
  rowCount: number;
  columnCount: number;
  duplicateRowIndices: number[];
  totalMissingCells: number;
  missingByColumn: Record<string, number>;
  issues: ValidationIssue[];
}

export type AggregationType = 'sum' | 'avg' | 'count' | 'min' | 'max';

export interface DashboardWidget {
  id: string;
  title: string;
  type: 'kpi' | 'line' | 'bar' | 'doughnut' | 'table';
  datasetId: string;
  metricField: string;
  dimensionField: string;
  aggregation: AggregationType;
  span: 1 | 2;
  colorScheme: 'emerald' | 'purple' | 'charcoal';
}

export interface SavedDashboard {
  id: string;
  name: string;
  description: string;
  updatedAt: string;
  widgets: DashboardWidget[];
}

export interface SavedReport {
  id: string;
  title: string;
  subtitle: string;
  author: string;
  datasetId: string;
  createdAt: string;
  selectedMetrics: string[];
  selectedCharts: string[];
  executiveSummary: string;
  assumptions: string;
}

export interface AnalysisProject {
  id: string;
  name: string;
  description: string;
  datasetId: string;
  createdAt: string;
  updatedAt: string;
  status: 'Active' | 'Reviewed' | 'Archived';
}

export type ModuleId =
  | 'landing'
  | 'executive'
  | 'import'
  | 'cleaning'
  | 'sales'
  | 'financial'
  | 'customers'
  | 'forecasting'
  | 'builder'
  | 'reports'
  | 'workspace';
