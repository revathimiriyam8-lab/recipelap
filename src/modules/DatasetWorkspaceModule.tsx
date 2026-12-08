import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FolderPlus,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { AnalysisProject, Dataset, ModuleId } from '../types/bizmetrics';
import { downloadTextFile, exportDatasetToCsv } from '../engine/dataframe';

interface DatasetWorkspaceModuleProps {
  datasets: Dataset[];
  activeDatasetId: string;
  projects: AnalysisProject[];
  onSelectDataset: (id: string) => void;
  onDuplicateDataset: (id: string) => void;
  onDeleteDataset: (id: string) => void;
  onUpdateDatasetNotes: (id: string, notes: string) => void;
  onAddProject: (project: AnalysisProject) => void;
  onUpdateProjectStatus: (id: string, status: AnalysisProject['status']) => void;
  onDeleteProject: (id: string) => void;
  onNavigate: (mod: ModuleId) => void;
  onResetWorkspace: () => void;
}

export const DatasetWorkspaceModule: React.FC<DatasetWorkspaceModuleProps> = ({
  datasets,
  activeDatasetId,
  projects,
  onSelectDataset,
  onDuplicateDataset,
  onDeleteDataset,
  onUpdateDatasetNotes,
  onAddProject,
  onUpdateProjectStatus,
  onDeleteProject,
  onNavigate,
  onResetWorkspace,
}) => {
  const [newProjName, setNewProjName] = useState('');
  const [newProjDesc, setNewProjDesc] = useState('');
  const [newProjDataset, setNewProjDataset] = useState(activeDatasetId);
  const [confirmReset, setConfirmReset] = useState(false);

  const storageKb = useMemo(() => {
    try {
      let bytes = 0;
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('bizmetrics_')) {
          bytes += (localStorage.getItem(k) || '').length * 2;
        }
      }
      return Math.round(bytes / 1024);
    } catch {
      return 0;
    }
  }, [datasets, projects]);

  const handleCreateProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjName.trim()) return;
    const now = new Date().toISOString();
    onAddProject({
      id: `proj_${Date.now()}`,
      name: newProjName.trim(),
      description: newProjDesc.trim() || 'Local business analysis workspace project.',
      datasetId: newProjDataset || activeDatasetId,
      createdAt: now,
      updatedAt: now,
      status: 'Active',
    });
    setNewProjName('');
    setNewProjDesc('');
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#1E2022] tracking-tight">Dataset Workspace</h1>
          <p className="text-sm text-[#5F6368] mt-1">
            {datasets.length} local dataset{datasets.length === 1 ? '' : 's'} · {projects.length} analysis project{projects.length === 1 ? '' : 's'} · {storageKb.toLocaleString()} KB stored locally
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="px-3.5 py-2 text-xs font-medium text-[#5F6368] bg-white border border-[#DFD7C8] rounded-md hover:text-[#1E2022] hover:bg-[#F1ECE1] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Restore Defaults
            </button>
          ) : (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-[#FDF2F2] border border-[#EBC7C7] rounded-md text-xs">
              <span className="text-[#8E2424]">Reset all local data?</span>
              <button
                type="button"
                onClick={() => {
                  onResetWorkspace();
                  setConfirmReset(false);
                }}
                className="font-semibold text-[#B83838] hover:underline"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="text-[#5F6368] hover:underline"
              >
                Cancel
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={() => onNavigate('import')}
            className="px-3.5 py-2 text-xs font-medium text-white bg-[#146C53] rounded-md hover:bg-[#105743] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Import New File
          </button>
        </div>
      </div>

      {/* Managed Datasets */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-[#1E2022]">Imported & Working Datasets</h2>
        <div className="bg-white border border-[#DFD7C8] rounded-lg divide-y divide-[#EAE3D5]">
          {datasets.map((ds) => {
            const isActive = ds.id === activeDatasetId;
            const missingTotal = ds.columns.reduce((acc, c) => acc + c.missingCount, 0);
            return (
              <div key={ds.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-[#1E2022]">{ds.name}</h3>
                    <span className="text-xs text-[#72767A]">
                      {ds.sourceType.toUpperCase()} · {ds.rows.length.toLocaleString()} rows · {ds.columns.length} cols · {ds.transformations.length} transforms
                      {missingTotal > 0 ? ` · ${missingTotal} missing cells` : ' · Complete'}
                    </span>
                    {isActive && (
                      <span className="text-xs font-semibold text-[#146C53] inline-flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" />
                        Active Dataset
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    value={ds.notes}
                    onChange={(e) => onUpdateDatasetNotes(ds.id, e.target.value)}
                    placeholder="Add dataset notes..."
                    className="w-full max-w-2xl text-xs text-[#5F6368] bg-transparent border-b border-transparent hover:border-[#DFD7C8] focus:border-[#146C53] focus:outline-none py-0.5"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {!isActive && (
                    <button
                      type="button"
                      onClick={() => onSelectDataset(ds.id)}
                      className="px-3 py-1.5 text-xs font-medium text-[#146C53] bg-[#E8F3EE] rounded-md hover:bg-[#D7EBE2] transition-colors whitespace-nowrap"
                    >
                      Set Active
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onSelectDataset(ds.id);
                      onNavigate('cleaning');
                    }}
                    className="px-3 py-1.5 text-xs font-medium text-[#1E2022] bg-[#FAF8F3] border border-[#DFD7C8] rounded-md hover:bg-[#F1ECE1] transition-colors whitespace-nowrap"
                  >
                    Clean Data
                  </button>
                  <button
                    type="button"
                    onClick={() => onDuplicateDataset(ds.id)}
                    title="Clone dataset"
                    className="px-2.5 py-1.5 text-xs font-medium text-[#4B4E52] bg-white border border-[#DFD7C8] rounded-md hover:bg-[#F1ECE1] inline-flex items-center gap-1"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Clone
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadTextFile(
                        exportDatasetToCsv(ds),
                        `${ds.name.toLowerCase().replace(/\s+/g, '_')}.csv`,
                        'text/csv;charset=utf-8;'
                      )
                    }
                    className="px-2.5 py-1.5 text-xs font-medium text-[#4B4E52] bg-white border border-[#DFD7C8] rounded-md hover:bg-[#F1ECE1] inline-flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" />
                    CSV
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadTextFile(
                        JSON.stringify(ds.rows, null, 2),
                        `${ds.name.toLowerCase().replace(/\s+/g, '_')}.json`,
                        'application/json'
                      )
                    }
                    className="px-2.5 py-1.5 text-xs font-medium text-[#4B4E52] bg-white border border-[#DFD7C8] rounded-md hover:bg-[#F1ECE1] inline-flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" />
                    JSON
                  </button>
                  <button
                    type="button"
                    disabled={datasets.length <= 1}
                    onClick={() => onDeleteDataset(ds.id)}
                    title="Delete dataset"
                    className="p-1.5 text-[#72767A] hover:text-[#B83838] disabled:opacity-30 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Analysis Projects */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-3">
          <h2 className="text-base font-semibold text-[#1E2022]">Analysis Projects</h2>
          <div className="bg-white border border-[#DFD7C8] rounded-lg divide-y divide-[#EAE3D5]">
            {projects.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#72767A]">
                No analysis projects saved yet. Create a project on the right to organize your datasets.
              </div>
            ) : (
              projects.map((proj) => {
                const ds = datasets.find((d) => d.id === proj.datasetId);
                return (
                  <div key={proj.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-semibold text-[#1E2022]">{proj.name}</h3>
                        <span className="text-xs text-[#72767A]">
                          · Linked to {ds ? ds.name : 'Removed dataset'}
                        </span>
                      </div>
                      <p className="text-xs text-[#5F6368]">{proj.description}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        value={proj.status}
                        onChange={(e) =>
                          onUpdateProjectStatus(proj.id, e.target.value as AnalysisProject['status'])
                        }
                        className="text-xs bg-[#FAF8F3] border border-[#DFD7C8] rounded px-2.5 py-1.5 text-[#1E2022]"
                      >
                        <option value="Active">Active</option>
                        <option value="Reviewed">Reviewed</option>
                        <option value="Archived">Archived</option>
                      </select>
                      {ds && (
                        <button
                          type="button"
                          onClick={() => {
                            onSelectDataset(ds.id);
                            onNavigate('executive');
                          }}
                          className="px-3 py-1.5 text-xs font-medium text-[#146C53] bg-[#E8F3EE] rounded-md hover:bg-[#D7EBE2] whitespace-nowrap"
                        >
                          Open
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDeleteProject(proj.id)}
                        className="p-1.5 text-[#72767A] hover:text-[#B83838]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Create New Project Form */}
        <div className="bg-white border border-[#DFD7C8] rounded-lg p-5 h-fit space-y-4">
          <div className="flex items-center gap-2">
            <FolderPlus className="w-4 h-4 text-[#6B5B8C]" />
            <h2 className="text-sm font-semibold text-[#1E2022]">New Analysis Project</h2>
          </div>
          <form onSubmit={handleCreateProject} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-[#4B4E52] mb-1">Project Name</label>
              <input
                type="text"
                required
                value={newProjName}
                onChange={(e) => setNewProjName(e.target.value)}
                placeholder="e.g. FY27 EMEA Pricing Review"
                className="w-full px-3 py-2 text-xs bg-[#FAF8F3] border border-[#DFD7C8] rounded-md focus:outline-none focus:border-[#146C53]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4B4E52] mb-1">Primary Dataset</label>
              <select
                value={newProjDataset}
                onChange={(e) => setNewProjDataset(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-[#FAF8F3] border border-[#DFD7C8] rounded-md"
              >
                {datasets.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4B4E52] mb-1">Scope & Notes</label>
              <textarea
                rows={3}
                value={newProjDesc}
                onChange={(e) => setNewProjDesc(e.target.value)}
                placeholder="Objective, key questions, or target audience..."
                className="w-full px-3 py-2 text-xs bg-[#FAF8F3] border border-[#DFD7C8] rounded-md focus:outline-none focus:border-[#146C53]"
              />
            </div>
            <button
              type="submit"
              className="w-full px-4 py-2 text-xs font-medium text-white bg-[#146C53] rounded-md hover:bg-[#105743] transition-colors"
            >
              Create Project
            </button>
          </form>
        </div>
      </section>
    </div>
  );
};
