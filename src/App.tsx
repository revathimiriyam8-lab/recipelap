import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Database,
  FileText,
  FolderKanban,
  Home,
  Landmark,
  LayoutDashboard,
  LayoutGrid,
  Menu,
  SlidersHorizontal,
  TrendingUp,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  loadWorkspaceFromStorage,
  resetWorkspaceStorage,
  saveWorkspaceToStorage,
  WorkspaceState,
} from './engine/storage';
import { AnalysisProject, Dataset, ModuleId, SavedDashboard, SavedReport } from './types/bizmetrics';
import { LandingPageModule } from './modules/LandingPageModule';
import { ExecutiveDashboardModule } from './modules/ExecutiveDashboardModule';
import { DataImportModule } from './modules/DataImportModule';
import { DataCleaningModule } from './modules/DataCleaningModule';
import { SalesAnalyticsModule } from './modules/SalesAnalyticsModule';
import { FinancialAnalyticsModule } from './modules/FinancialAnalyticsModule';
import { CustomerAnalyticsModule } from './modules/CustomerAnalyticsModule';
import { ForecastingLabModule } from './modules/ForecastingLabModule';
import { CustomDashboardModule } from './modules/CustomDashboardModule';
import { ReportStudioModule } from './modules/ReportStudioModule';
import { DatasetWorkspaceModule } from './modules/DatasetWorkspaceModule';

interface NavGroup {
  label: string;
  items: Array<{
    id: ModuleId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Overview',
    items: [{ id: 'landing', label: 'Landing Page', icon: Home }],
  },
  {
    label: 'Intelligence',
    items: [
      { id: 'executive', label: 'Executive Dashboard', icon: LayoutDashboard },
      { id: 'sales', label: 'Sales Analytics', icon: BarChart3 },
      { id: 'financial', label: 'Financial Analytics', icon: Landmark },
      { id: 'customers', label: 'Customer Analytics', icon: Users },
      { id: 'forecasting', label: 'Forecasting Lab', icon: TrendingUp },
    ],
  },
  {
    label: 'Data Operations',
    items: [
      { id: 'import', label: 'Data Import', icon: Upload },
      { id: 'cleaning', label: 'Data Cleaning Studio', icon: SlidersHorizontal },
      { id: 'workspace', label: 'Dataset Workspace', icon: FolderKanban },
    ],
  },
  {
    label: 'Authoring',
    items: [
      { id: 'builder', label: 'Dashboard Builder', icon: LayoutGrid },
      { id: 'reports', label: 'Report Studio', icon: FileText },
    ],
  },
];

export default function App() {
  const [workspace, setWorkspace] = useState<WorkspaceState>(() => loadWorkspaceFromStorage());
  const [activeModule, setActiveModule] = useState<ModuleId>('landing');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);

  useEffect(() => {
    const res = saveWorkspaceToStorage(workspace);
    if (!res.ok && res.error) {
      setStorageWarning(res.error);
    } else {
      setStorageWarning(null);
    }
  }, [workspace]);

  const activeDataset = useMemo(
    () =>
      workspace.datasets.find((d) => d.id === workspace.activeDatasetId) ||
      workspace.datasets[0],
    [workspace.datasets, workspace.activeDatasetId]
  );

  const activeMeta = useMemo(() => {
    for (const g of NAV_GROUPS) {
      const found = g.items.find((i) => i.id === activeModule);
      if (found) return { group: g.label, title: found.label };
    }
    return { group: 'Intelligence', title: 'Executive Dashboard' };
  }, [activeModule]);

  const handleSelectDataset = (id: string) => {
    setWorkspace((prev) => ({ ...prev, activeDatasetId: id }));
  };

  const handleImportDataset = (dataset: Dataset, goToCleaning = false) => {
    setWorkspace((prev) => ({
      ...prev,
      datasets: [dataset, ...prev.datasets],
      activeDatasetId: dataset.id,
    }));
    setActiveModule(goToCleaning ? 'cleaning' : 'executive');
  };

  const handleUpdateDataset = (updated: Dataset) => {
    setWorkspace((prev) => ({
      ...prev,
      datasets: prev.datasets.map((d) => (d.id === updated.id ? updated : d)),
    }));
  };

  const handleDuplicateDataset = (id: string) => {
    const src = workspace.datasets.find((d) => d.id === id);
    if (!src) return;
    const now = new Date().toISOString();
    const copy: Dataset = {
      ...src,
      id: `ds_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: `${src.name} (Copy)`,
      createdAt: now,
      updatedAt: now,
      rows: src.rows.map((r) => ({ ...r })),
      transformations: [...src.transformations],
    };
    setWorkspace((prev) => ({
      ...prev,
      datasets: [copy, ...prev.datasets],
      activeDatasetId: copy.id,
    }));
  };

  const handleDeleteDataset = (id: string) => {
    if (workspace.datasets.length <= 1) return;
    setWorkspace((prev) => {
      const nextDs = prev.datasets.filter((d) => d.id !== id);
      const nextActive = prev.activeDatasetId === id ? nextDs[0].id : prev.activeDatasetId;
      return {
        ...prev,
        datasets: nextDs,
        activeDatasetId: nextActive,
      };
    });
  };

  const handleUpdateDatasetNotes = (id: string, notes: string) => {
    setWorkspace((prev) => ({
      ...prev,
      datasets: prev.datasets.map((d) => (d.id === id ? { ...d, notes } : d)),
    }));
  };

  const handleSaveDashboards = (dashboards: SavedDashboard[]) => {
    setWorkspace((prev) => ({ ...prev, dashboards }));
  };

  const handleSaveReports = (reports: SavedReport[]) => {
    setWorkspace((prev) => ({ ...prev, reports }));
  };

  const handleAddProject = (project: AnalysisProject) => {
    setWorkspace((prev) => ({ ...prev, projects: [project, ...prev.projects] }));
  };

  const handleUpdateProjectStatus = (id: string, status: AnalysisProject['status']) => {
    setWorkspace((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === id ? { ...p, status, updatedAt: new Date().toISOString() } : p
      ),
    }));
  };

  const handleDeleteProject = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      projects: prev.projects.filter((p) => p.id !== id),
    }));
  };

  const handleResetWorkspace = () => {
    const fresh = resetWorkspaceStorage();
    setWorkspace(fresh);
    setActiveModule('executive');
  };

  const navigateTo = (mod: ModuleId) => {
    setActiveModule(mod);
    setMobileNavOpen(false);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  // Full-bleed edge-to-edge Landing Page (zero left/right gaps)
  if (activeModule === 'landing') {
    return (
      <LandingPageModule
        dataset={activeDataset}
        datasetCount={workspace.datasets.length}
        onNavigate={navigateTo}
      />
    );
  }

  return (
    <div className="min-h-screen w-full flex bg-[#FAF8F3] text-[#1E2022] m-0 p-0">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-[#F1ECE1] border-r border-[#DFD7C8] sticky top-0 h-screen">
        <div className="h-14 px-5 flex items-center border-b border-[#DFD7C8]">
          <button
            type="button"
            onClick={() => navigateTo('landing')}
            className="text-lg font-bold tracking-tight text-[#1E2022] whitespace-nowrap shrink-0 font-[var(--font-display)]"
          >
            BizMetrics
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Primary Navigation">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="space-y-1">
              <div className="px-3 pb-1 text-[11px] font-semibold text-[#72767A] tracking-wide">
                {group.label}
              </div>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activeModule === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm rounded-md transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-white text-[#146C53] font-semibold border border-[#DFD7C8]'
                        : 'text-[#4B4E52] hover:text-[#1E2022] hover:bg-[#E7E0D1]/70 font-medium border border-transparent'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#146C53]' : 'text-[#6B6E72]'}`} />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="p-4 border-t border-[#DFD7C8] bg-[#EAE3D5]/60 space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#5F6368]">
            <Database className="w-3.5 h-3.5 text-[#6B5B8C]" />
            <span>Active Local Dataset</span>
          </div>
          <div className="text-xs font-medium text-[#1E2022] truncate">{activeDataset.name}</div>
          <div className="text-[11px] font-mono text-[#72767A] tabular-nums">
            {activeDataset.rows.length.toLocaleString()} rows · {activeDataset.columns.length} columns
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#1E2022]/40"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#F1ECE1] border-r border-[#DFD7C8] flex flex-col h-full z-10">
            <div className="h-14 px-5 flex items-center justify-between border-b border-[#DFD7C8]">
              <button
                type="button"
                onClick={() => navigateTo('landing')}
                className="text-lg font-bold tracking-tight text-[#1E2022]"
              >
                BizMetrics
              </button>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="p-1.5 text-[#4B4E52] hover:text-[#1E2022]"
                aria-label="Close navigation"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
              {NAV_GROUPS.map((group) => (
                <div key={group.label} className="space-y-1">
                  <div className="px-3 pb-1 text-[11px] font-semibold text-[#72767A]">
                    {group.label}
                  </div>
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = activeModule === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => navigateTo(item.id)}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm rounded-md whitespace-nowrap ${
                          active
                            ? 'bg-white text-[#146C53] font-semibold border border-[#DFD7C8]'
                            : 'text-[#4B4E52] hover:text-[#1E2022] font-medium'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </nav>
          </aside>
        </div>
      )}

      {/* Right Main Column — 100% Full Width Edge-to-Edge */}
      <div className="flex-1 flex flex-col min-w-0 w-full">
        <header className="w-full h-14 bg-white border-b border-[#DFD7C8] px-5 lg:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-1.5 -ml-1 text-[#4B4E52] hover:text-[#1E2022]"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-xs text-[#72767A] truncate">
              <span className="hidden sm:inline whitespace-nowrap">{activeMeta.group}</span>
              <span className="hidden sm:inline" aria-hidden="true">/</span>
              <span className="font-semibold text-[#1E2022] truncate">{activeMeta.title}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <select
              aria-label="Active dataset"
              value={activeDataset.id}
              onChange={(e) => handleSelectDataset(e.target.value)}
              className="hidden sm:block text-xs bg-[#FAF8F3] border border-[#DFD7C8] rounded-md px-3 py-1.5 text-[#1E2022] max-w-[230px] truncate focus:outline-none focus:border-[#146C53]"
            >
              {workspace.datasets.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => navigateTo('import')}
              className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#146C53] rounded-md hover:bg-[#105743] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Upload className="w-3.5 h-3.5" />
              Import Data
            </button>
          </div>
        </header>

        {/* Full-Width Zero Left/Right Gap Main Viewport */}
        <main className="flex-1 w-full max-w-none m-0 p-0 workspace-edge">
          {storageWarning && (
            <div className="px-6 py-3 bg-[#FAF5EB] border-b border-[#E5D7BC] text-xs text-[#6B4A16]">
              {storageWarning}
            </div>
          )}

          {activeModule === 'executive' && (
            <ExecutiveDashboardModule dataset={activeDataset} onNavigate={navigateTo} />
          )}

          {activeModule === 'import' && (
            <DataImportModule onImportDataset={handleImportDataset} />
          )}

          {activeModule === 'cleaning' && (
            <DataCleaningModule dataset={activeDataset} onUpdateDataset={handleUpdateDataset} />
          )}

          {activeModule === 'sales' && <SalesAnalyticsModule dataset={activeDataset} />}

          {activeModule === 'financial' && <FinancialAnalyticsModule dataset={activeDataset} />}

          {activeModule === 'customers' && <CustomerAnalyticsModule dataset={activeDataset} />}

          {activeModule === 'forecasting' && <ForecastingLabModule dataset={activeDataset} />}

          {activeModule === 'builder' && (
            <CustomDashboardModule
              datasets={workspace.datasets}
              dashboards={workspace.dashboards}
              onSaveDashboards={handleSaveDashboards}
            />
          )}

          {activeModule === 'reports' && (
            <ReportStudioModule
              dataset={activeDataset}
              reports={workspace.reports}
              onSaveReports={handleSaveReports}
            />
          )}

          {activeModule === 'workspace' && (
            <DatasetWorkspaceModule
              datasets={workspace.datasets}
              activeDatasetId={workspace.activeDatasetId}
              projects={workspace.projects}
              onSelectDataset={handleSelectDataset}
              onDuplicateDataset={handleDuplicateDataset}
              onDeleteDataset={handleDeleteDataset}
              onUpdateDatasetNotes={handleUpdateDatasetNotes}
              onAddProject={handleAddProject}
              onUpdateProjectStatus={handleUpdateProjectStatus}
              onDeleteProject={handleDeleteProject}
              onNavigate={navigateTo}
              onResetWorkspace={handleResetWorkspace}
            />
          )}
        </main>
      </div>
    </div>
  );
}
