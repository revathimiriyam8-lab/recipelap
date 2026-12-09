/** @module ImportExportView */
import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileJson,
  FileSpreadsheet,
  Printer,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { KitchenStoreData, Recipe } from '../types/kitchen';
import {
  downloadTextFile,
  parseRecipesFromCsv,
  parseRecipesFromJson,
  recipesToCsv,
  validateBackupSnapshot,
} from '../utils/io';

/** Props for the recipe import, export, and workspace backup view. */
interface ImportExportViewProps {
  data: KitchenStoreData;
  categories: string[];
  onImportRecipes: (recipes: Recipe[]) => void;
  onRestoreBackup: (snapshot: KitchenStoreData) => void;
  onResetSampleData: () => void;
}

const SAMPLE_JSON_IMPORT = `[
  {
    "title": "Seared Garlic Butter Asparagus",
    "description": "Quick skillet asparagus spears finished with browned garlic butter and flaky sea salt.",
    "category": "Snacks",
    "difficulty": "Easy",
    "prepMinutes": 5,
    "cookMinutes": 8,
    "servings": 2,
    "ingredients": [
      { "name": "Asparagus Spears", "quantity": 300, "unit": "g", "category": "Produce" },
      { "name": "Unsalted Butter", "quantity": 2, "unit": "tbsp", "category": "Dairy & Eggs" },
      { "name": "Garlic Cloves", "quantity": 2, "unit": "clove", "category": "Produce" }
    ],
    "steps": [
      { "instruction": "Trim woody ends from asparagus and pat dry." },
      { "instruction": "Sear in foaming butter with sliced garlic until tender-crisp.", "timerMinutes": 6 }
    ]
  }
]`;

const SAMPLE_CSV_IMPORT = `title,description,category,difficulty,prepMinutes,cookMinutes,servings,isFavorite,ingredients,steps,hasVerifiedNutrition,calories,protein,carbs,fat
"Lemon Mint Cucumber Salad","Crisp sliced cucumbers tossed with lemon zest and fresh mint.","Lunch","Easy",10,0,2,false,"2|whole|Persian Cucumber|Produce|thinly sliced; 1|whole|Fresh Lemon|Produce|juiced; 1|tbsp|Extra Virgin Olive Oil|Oils & Condiments","Toss cucumber slices with lemon juice, olive oil, and torn mint leaves.",false,,,,`;

/** Handles JSON/CSV recipe import, collection export, and full workspace backup/restore. */
export const ImportExportView: React.FC<ImportExportViewProps> = ({
  data,
  categories,
  onImportRecipes,
  onRestoreBackup,
  onResetSampleData,
}) => {
  const [importFormat, setImportFormat] = useState<'json' | 'csv'>('json');
  const [importText, setImportText] = useState('');
  const [previewRecipes, setPreviewRecipes] = useState<Recipe[]>([]);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [exportCollection, setExportCollection] = useState<string>('All');
  const [singleRecipeId, setSingleRecipeId] = useState<string>(data.recipes[0]?.id ?? '');
  const [confirmReset, setConfirmReset] = useState(false);

  const handleParseImport = (raw: string, format: 'json' | 'csv') => {
    setImportText(raw);
    if (!raw.trim()) {
      setPreviewRecipes([]);
      setImportErrors([]);
      return;
    }
    const result =
      format === 'json' ? parseRecipesFromJson(raw) : parseRecipesFromCsv(raw);
    setPreviewRecipes(result.recipes);
    setImportErrors(result.errors);
  };

  const handleRecipeFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? '');
      const inferredFormat = file.name.toLowerCase().endsWith('.csv') ? 'csv' : 'json';
      setImportFormat(inferredFormat);
      handleParseImport(text, inferredFormat);
    };
    reader.readAsText(file);
  };

  const handleConfirmImport = () => {
    if (previewRecipes.length === 0) return;
    onImportRecipes(previewRecipes);
    setStatusMessage(`Imported ${previewRecipes.length} recipe(s) into your library.`);
    setPreviewRecipes([]);
    setImportText('');
    setImportErrors([]);
    setTimeout(() => setStatusMessage(null), 4000);
  };

  const handleBackupRestoreUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const { data: restored, error } = validateBackupSnapshot(String(reader.result ?? ''));
      if (error || !restored) {
        setImportErrors([error ?? 'Invalid backup file.']);
        return;
      }
      onRestoreBackup(restored);
      setStatusMessage(
        `Workspace restored (${restored.recipes.length} recipes, ${restored.ingredients.length} ingredients).`
      );
      setTimeout(() => setStatusMessage(null), 4000);
    };
    reader.readAsText(file);
  };

  const getCollectionRecipes = (): Recipe[] => {
    if (exportCollection === 'All') return data.recipes;
    if (exportCollection === 'Favorites') return data.recipes.filter((r) => r.isFavorite);
    return data.recipes.filter((r) => r.category === exportCollection);
  };

  const selectedSingleRecipe = data.recipes.find((r) => r.id === singleRecipeId);

  // Render import, export, and backup cards
  return (
    <div className="flex-1 flex flex-col w-full divide-y divide-[#E2D9C8]">
      {statusMessage && (
        <div className="px-5 sm:px-6 py-4 bg-[#E8EFE9] flex items-center gap-2 text-sm font-medium text-[#38503D]">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Import Recipes (JSON / CSV) */}
      <section className="w-full bg-[#FFFFFF] p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#33261F]">
              Import Recipes (JSON &amp; CSV)
            </h2>
            <p className="text-sm text-[#59463B]">
              Upload a `.json` or `.csv` recipe file, or paste structured content directly to preview before importing.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => {
                setImportFormat('json');
                handleParseImport(SAMPLE_JSON_IMPORT, 'json');
              }}
              className="px-3 py-1.5 text-xs font-medium border border-[#E2D9C8] hover:border-[#4A6650] rounded-lg cursor-pointer"
            >
              Load Sample JSON
            </button>
            <button
              onClick={() => {
                setImportFormat('csv');
                handleParseImport(SAMPLE_CSV_IMPORT, 'csv');
              }}
              className="px-3 py-1.5 text-xs font-medium border border-[#E2D9C8] hover:border-[#4A6650] rounded-lg cursor-pointer"
            >
              Load Sample CSV
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="inline-flex p-1 bg-[#F3EDE2] rounded-lg">
            <button
              onClick={() => {
                setImportFormat('json');
                handleParseImport(importText, 'json');
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                importFormat === 'json' ? 'bg-[#FFFFFF] text-[#33261F]' : 'text-[#59463B]'
              }`}
            >
              JSON Format
            </button>
            <button
              onClick={() => {
                setImportFormat('csv');
                handleParseImport(importText, 'csv');
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                importFormat === 'csv' ? 'bg-[#FFFFFF] text-[#33261F]' : 'text-[#59463B]'
              }`}
            >
              CSV Format
            </button>
          </div>

          <label className="inline-flex items-center gap-2 px-4 py-2 bg-[#FBF8F3] border border-[#E2D9C8] hover:border-[#4A6650] rounded-lg text-xs font-medium text-[#33261F] cursor-pointer">
            <Upload className="w-4 h-4 text-[#4A6650]" />
            <span>Choose .json or .csv file</span>
            <input
              type="file"
              accept=".json,.csv,application/json,text/csv"
              onChange={handleRecipeFileUpload}
              className="hidden"
            />
          </label>
        </div>

        <textarea
          rows={6}
          value={importText}
          onChange={(e) => handleParseImport(e.target.value, importFormat)}
          placeholder={
            importFormat === 'json'
              ? 'Paste JSON recipe array or single recipe object...'
              : 'Paste CSV with header row (title,description,category,difficulty,prepMinutes,cookMinutes,servings,ingredients,steps)...'
          }
          className="w-full p-3.5 text-xs font-mono bg-[#FBF8F3] border border-[#E2D9C8] rounded-lg text-[#33261F]"
        />

        {importErrors.length > 0 && (
          <div className="p-3 bg-[#F8E8E3] border border-[#BF553A] rounded-lg space-y-1 text-xs text-[#A3442C]">
            {importErrors.map((err, i) => (
              <p key={i}>{err}</p>
            ))}
          </div>
        )}

        {previewRecipes.length > 0 && (
          <div className="p-4 bg-[#FBF8F3] border border-[#E2D9C8] rounded-lg flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-[#33261F]">
                Ready to import {previewRecipes.length} recipe(s)
              </p>
              <p className="text-xs text-[#59463B] mt-0.5">
                {previewRecipes.map((r) => r.title).join(', ')}
              </p>
            </div>
            <button
              onClick={handleConfirmImport}
              className="px-4 py-2 bg-[#4A6650] hover:bg-[#38503D] text-[#FBF8F3] text-sm font-medium rounded-lg cursor-pointer whitespace-nowrap"
            >
              Import {previewRecipes.length} Recipe(s)
            </button>
          </div>
        )}
      </section>

      {/* Export Recipes & Collections + Printable Cards */}
      <div className="w-full grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-[#E2D9C8]">
        <section className="bg-[#FFFFFF] p-5 sm:p-6 space-y-4">
          <h3 className="font-display text-xl font-semibold text-[#33261F]">
            Export Individual Recipe
          </h3>
          <p className="text-sm text-[#59463B]">
            Download a single recipe as JSON or CSV, or print a clean recipe card.
          </p>

          <select
            value={singleRecipeId}
            onChange={(e) => setSingleRecipeId(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm bg-[#FBF8F3] border border-[#E2D9C8] rounded-lg"
          >
            {data.recipes.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title} ({r.category})
              </option>
            ))}
          </select>

          <div className="flex flex-wrap items-center gap-2 pt-2">
            <button
              disabled={!selectedSingleRecipe}
              onClick={() =>
                selectedSingleRecipe &&
                downloadTextFile(
                  `${selectedSingleRecipe.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`,
                  JSON.stringify(selectedSingleRecipe, null, 2),
                  'application/json'
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#4A6650] text-[#FBF8F3] rounded-lg disabled:opacity-40 cursor-pointer"
            >
              <FileJson className="w-4 h-4" />
              <span>Export JSON</span>
            </button>
            <button
              disabled={!selectedSingleRecipe}
              onClick={() =>
                selectedSingleRecipe &&
                downloadTextFile(
                  `${selectedSingleRecipe.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`,
                  recipesToCsv([selectedSingleRecipe]),
                  'text/csv'
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[#E2D9C8] hover:border-[#B9AA92] rounded-lg disabled:opacity-40 cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Export CSV</span>
            </button>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[#E2D9C8] hover:border-[#B9AA92] rounded-lg cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print Sheet</span>
            </button>
          </div>
        </section>

        <section className="bg-[#FFFFFF] p-5 sm:p-6 space-y-4">
          <h3 className="font-display text-xl font-semibold text-[#33261F]">
            Export Recipe Collections
          </h3>
          <p className="text-sm text-[#59463B]">
            Bundle an entire category or your Favorites collection for sharing or offline use.
          </p>

          <select
            value={exportCollection}
            onChange={(e) => setExportCollection(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm bg-[#FBF8F3] border border-[#E2D9C8] rounded-lg"
          >
            <option value="All">All Recipes ({data.recipes.length})</option>
            <option value="Favorites">
              Favorites ({data.recipes.filter((r) => r.isFavorite).length})
            </option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c} ({data.recipes.filter((r) => r.category === c).length})
              </option>
            ))}
          </select>

          <div className="flex flex-wrap items-center gap-2 pt-2">
            <button
              onClick={() => {
                const list = getCollectionRecipes();
                downloadTextFile(
                  `recipelab-${exportCollection.toLowerCase().replace(/\s+/g, '-')}.json`,
                  JSON.stringify(list, null, 2),
                  'application/json'
                );
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#4A6650] text-[#FBF8F3] rounded-lg cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Export Collection JSON</span>
            </button>
            <button
              onClick={() => {
                const list = getCollectionRecipes();
                downloadTextFile(
                  `recipelab-${exportCollection.toLowerCase().replace(/\s+/g, '-')}.csv`,
                  recipesToCsv(list),
                  'text/csv'
                );
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[#E2D9C8] hover:border-[#B9AA92] rounded-lg cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Export Collection CSV</span>
            </button>
          </div>
        </section>
      </div>

      {/* Full Workspace Backup & Restore */}
      <section className="w-full flex-1 bg-[#FFFFFF] p-5 sm:p-6 space-y-4">
        <div>
          <h3 className="font-display text-xl font-semibold text-[#33261F]">
            Full Workspace Backup &amp; Restore
          </h3>
          <p className="text-sm text-[#59463B]">
            Save a complete local JSON snapshot including all recipes, custom collections, pantry inventory, meal plans, templates, shopping list, and nutrition targets.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            onClick={() =>
              downloadTextFile(
                `recipelab-backup-${new Date().toISOString().slice(0, 10)}.json`,
                JSON.stringify(data, null, 2),
                'application/json'
              )
            }
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#4A6650] hover:bg-[#38503D] text-[#FBF8F3] text-sm font-medium rounded-lg cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Download Full Backup (.json)</span>
          </button>

          <label className="inline-flex items-center gap-2 px-4 py-2 bg-[#FBF8F3] border border-[#E2D9C8] hover:border-[#4A6650] rounded-lg text-sm font-medium text-[#33261F] cursor-pointer">
            <Upload className="w-4 h-4 text-[#4A6650]" />
            <span>Restore from Backup</span>
            <input
              type="file"
              accept=".json,application/json"
              onChange={handleBackupRestoreUpload}
              className="hidden"
            />
          </label>

          {!confirmReset ? (
            <button
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-[#A3442C] border border-[#E2D9C8] hover:border-[#BF553A] rounded-lg cursor-pointer ml-auto"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset to Starter Data</span>
            </button>
          ) : (
            <div className="flex items-center gap-2 ml-auto">
              <span className="text-xs text-[#A3442C] font-medium">
                Overwrite local data with starter recipes?
              </span>
              <button
                onClick={() => {
                  onResetSampleData();
                  setConfirmReset(false);
                  setStatusMessage('Workspace reset to starter sample data.');
                }}
                className="px-3 py-1.5 text-xs font-semibold bg-[#A3442C] text-[#FBF8F3] rounded-lg cursor-pointer"
              >
                Confirm Reset
              </button>
              <button
                onClick={() => setConfirmReset(false)}
                className="px-3 py-1.5 text-xs border border-[#E2D9C8] rounded-lg cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
