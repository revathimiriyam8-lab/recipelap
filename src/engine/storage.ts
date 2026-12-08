import { AnalysisProject, Dataset, SavedDashboard, SavedReport } from '../types/bizmetrics';
import { createMessySampleDataset, createPrimarySampleDataset } from './sampleData';

const STORAGE_KEYS = {
  DATASETS: 'bizmetrics_datasets_v1',
  ACTIVE_DATASET: 'bizmetrics_active_dataset_v1',
  DASHBOARDS: 'bizmetrics_dashboards_v1',
  REPORTS: 'bizmetrics_reports_v1',
  PROJECTS: 'bizmetrics_projects_v1',
};

export interface WorkspaceState {
  datasets: Dataset[];
  activeDatasetId: string;
  dashboards: SavedDashboard[];
  reports: SavedReport[];
  projects: AnalysisProject[];
}

function createDefaultDashboards(primaryDataset: Dataset): SavedDashboard[] {
  const revCol = primaryDataset.mappings.revenue || 'revenue';
  const expCol = primaryDataset.mappings.expense || 'expenses';
  const dateCol = primaryDataset.mappings.date || 'order_date';
  const regCol = primaryDataset.mappings.region || 'region';
  const catCol = primaryDataset.mappings.category || 'category';

  return [
    {
      id: 'dash_default_exec',
      name: 'Boardroom Performance View',
      description: 'Default multi-widget overview tracking top-line revenue, regional mix, and category contribution.',
      updatedAt: new Date().toISOString(),
      widgets: [
        {
          id: 'w_1',
          title: 'Total Revenue',
          type: 'kpi',
          datasetId: primaryDataset.id,
          metricField: revCol,
          dimensionField: '',
          aggregation: 'sum',
          span: 1,
          colorScheme: 'emerald',
        },
        {
          id: 'w_2',
          title: 'Total Expenses',
          type: 'kpi',
          datasetId: primaryDataset.id,
          metricField: expCol,
          dimensionField: '',
          aggregation: 'sum',
          span: 1,
          colorScheme: 'purple',
        },
        {
          id: 'w_3',
          title: 'Monthly Revenue Trajectory',
          type: 'line',
          datasetId: primaryDataset.id,
          metricField: revCol,
          dimensionField: dateCol,
          aggregation: 'sum',
          span: 2,
          colorScheme: 'emerald',
        },
        {
          id: 'w_4',
          title: 'Revenue by Region',
          type: 'bar',
          datasetId: primaryDataset.id,
          metricField: revCol,
          dimensionField: regCol,
          aggregation: 'sum',
          span: 1,
          colorScheme: 'purple',
        },
        {
          id: 'w_5',
          title: 'Category Share',
          type: 'doughnut',
          datasetId: primaryDataset.id,
          metricField: revCol,
          dimensionField: catCol,
          aggregation: 'sum',
          span: 1,
          colorScheme: 'emerald',
        },
      ],
    },
  ];
}

function createDefaultProjects(primary: Dataset, messy: Dataset): AnalysisProject[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'proj_annual_review',
      name: 'FY25-FY26 Commercial Performance Review',
      description: 'Cross-regional revenue growth, operating margin discipline, and 6-month statistical demand forecast.',
      datasetId: primary.id,
      createdAt: now,
      updatedAt: now,
      status: 'Active',
    },
    {
      id: 'proj_data_audit',
      name: 'Q1 Ledger Quality Audit',
      description: 'Deduplication and missing-value remediation workflow prior to executive consolidation.',
      datasetId: messy.id,
      createdAt: now,
      updatedAt: now,
      status: 'Reviewed',
    },
  ];
}

export function createInitialWorkspace(): WorkspaceState {
  const primary = createPrimarySampleDataset();
  const messy = createMessySampleDataset();
  return {
    datasets: [primary, messy],
    activeDatasetId: primary.id,
    dashboards: createDefaultDashboards(primary),
    reports: [],
    projects: createDefaultProjects(primary, messy),
  };
}

export function loadWorkspaceFromStorage(): WorkspaceState {
  try {
    const rawDatasets = localStorage.getItem(STORAGE_KEYS.DATASETS);
    if (!rawDatasets) {
      const initial = createInitialWorkspace();
      saveWorkspaceToStorage(initial);
      return initial;
    }

    const datasets = JSON.parse(rawDatasets) as Dataset[];
    if (!Array.isArray(datasets) || datasets.length === 0) {
      const initial = createInitialWorkspace();
      saveWorkspaceToStorage(initial);
      return initial;
    }

    const activeId = localStorage.getItem(STORAGE_KEYS.ACTIVE_DATASET) || datasets[0].id;
    const validActive = datasets.some((d) => d.id === activeId) ? activeId : datasets[0].id;

    const rawDash = localStorage.getItem(STORAGE_KEYS.DASHBOARDS);
    const dashboards: SavedDashboard[] = rawDash ? JSON.parse(rawDash) : createDefaultDashboards(datasets[0]);

    const rawReports = localStorage.getItem(STORAGE_KEYS.REPORTS);
    const reports: SavedReport[] = rawReports ? JSON.parse(rawReports) : [];

    const rawProjects = localStorage.getItem(STORAGE_KEYS.PROJECTS);
    const projects: AnalysisProject[] = rawProjects
      ? JSON.parse(rawProjects)
      : createDefaultProjects(datasets[0], datasets[1] || datasets[0]);

    return {
      datasets,
      activeDatasetId: validActive,
      dashboards,
      reports,
      projects,
    };
  } catch {
    return createInitialWorkspace();
  }
}

export function saveWorkspaceToStorage(state: WorkspaceState): { ok: boolean; error?: string } {
  try {
    localStorage.setItem(STORAGE_KEYS.DATASETS, JSON.stringify(state.datasets));
    localStorage.setItem(STORAGE_KEYS.ACTIVE_DATASET, state.activeDatasetId);
    localStorage.setItem(STORAGE_KEYS.DASHBOARDS, JSON.stringify(state.dashboards));
    localStorage.setItem(STORAGE_KEYS.REPORTS, JSON.stringify(state.reports));
    localStorage.setItem(STORAGE_KEYS.PROJECTS, JSON.stringify(state.projects));
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? `Browser storage limit reached (${err.message}). Export older datasets or remove unused files.`
          : 'Unable to persist to browser local storage.',
    };
  }
}

export function resetWorkspaceStorage(): WorkspaceState {
  Object.values(STORAGE_KEYS).forEach((k) => localStorage.removeItem(k));
  const initial = createInitialWorkspace();
  saveWorkspaceToStorage(initial);
  return initial;
}
