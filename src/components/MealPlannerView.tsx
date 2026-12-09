/** @module MealPlannerView */
import React, { useMemo, useState } from 'react';
import {
  BookmarkPlus,
  Calendar,
  ChevronLeft,
  ChevronRight,
  FolderOpen,
  Minus,
  Plus,
  ShoppingBasket,
  Trash2,
  X,
} from 'lucide-react';
import {
  IngredientLibraryItem,
  MealPlanEntry,
  MealSlot,
  Recipe,
  ReusableMealPlanTemplate,
} from '../types/kitchen';
import { addDays, formatLocalDate, getMondayOfWeek } from '../hooks/useKitchenStore';
import { summarizeDailyNutrition } from '../utils/nutrition';

/** Props for the weekly and daily meal planner view. */
interface MealPlannerViewProps {
  recipes: Recipe[];
  ingredients: IngredientLibraryItem[];
  mealPlans: MealPlanEntry[];
  templates: ReusableMealPlanTemplate[];
  onAssignMeal: (date: string, slot: MealSlot, recipeId: string, servings: number) => void;
  onUpdateServings: (entryId: string, servings: number) => void;
  onRemoveMeal: (entryId: string) => void;
  onSaveWeekTemplate: (weekStartMonday: Date, name: string, description: string) => void;
  onApplyTemplate: (templateId: string, weekStartMonday: Date) => void;
  onDeleteTemplate: (templateId: string) => void;
  onGenerateShoppingForWeek: (startDate: string, endDate: string) => void;
  onOpenRecipe: (recipe: Recipe) => void;
}

const SLOTS: Array<{ id: MealSlot; label: string }> = [
  { id: 'breakfast', label: 'Breakfast' },
  { id: 'lunch', label: 'Lunch' },
  { id: 'dinner', label: 'Dinner' },
];

/** Interactive weekly/daily meal calendar with reusable templates and grocery list generation. */
export const MealPlannerView: React.FC<MealPlannerViewProps> = ({
  recipes,
  ingredients,
  mealPlans,
  templates,
  onAssignMeal,
  onUpdateServings,
  onRemoveMeal,
  onSaveWeekTemplate,
  onApplyTemplate,
  onDeleteTemplate,
  onGenerateShoppingForWeek,
  onOpenRecipe,
}) => {
  const [viewMode, setViewMode] = useState<'week' | 'day'>('week');
  const [anchorDate, setAnchorDate] = useState<Date>(() => new Date());
  const [pickerTarget, setPickerTarget] = useState<{ date: string; slot: MealSlot } | null>(
    null
  );
  const [pickerRecipeId, setPickerRecipeId] = useState<string>(recipes[0]?.id ?? '');
  const [pickerServings, setPickerServings] = useState<number>(2);

  const [showTemplateSave, setShowTemplateSave] = useState(false);
  const [templateName, setTemplateName] = useState('');
  const [templateDesc, setTemplateDesc] = useState('');
  const [showTemplatesDrawer, setShowTemplatesDrawer] = useState(false);

  const todayStr = formatLocalDate(new Date());
  const weekMonday = useMemo(() => getMondayOfWeek(anchorDate), [anchorDate]);

  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const date = addDays(weekMonday, i);
      const dateStr = formatLocalDate(date);
      return {
        date,
        dateStr,
        isToday: dateStr === todayStr,
        label: date.toLocaleDateString('en-US', { weekday: 'short' }),
        fullLabel: date.toLocaleDateString('en-US', {
          weekday: 'long',
          month: 'short',
          day: 'numeric',
        }),
        summary: summarizeDailyNutrition(dateStr, mealPlans, recipes, ingredients),
      };
    });
  }, [weekMonday, todayStr, mealPlans, recipes, ingredients]);

  const selectedDayStr = formatLocalDate(anchorDate);
  const selectedDayObj =
    weekDays.find((d) => d.dateStr === selectedDayStr) ?? {
      date: anchorDate,
      dateStr: selectedDayStr,
      isToday: selectedDayStr === todayStr,
      label: anchorDate.toLocaleDateString('en-US', { weekday: 'short' }),
      fullLabel: anchorDate.toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
      }),
      summary: summarizeDailyNutrition(selectedDayStr, mealPlans, recipes, ingredients),
    };

  const openPicker = (date: string, slot: MealSlot) => {
    const existing = mealPlans.find((m) => m.date === date && m.slot === slot);
    const defaultRecId = existing?.recipeId ?? recipes[0]?.id ?? '';
    const defaultRec = recipes.find((r) => r.id === defaultRecId);
    setPickerRecipeId(defaultRecId);
    setPickerServings(existing?.servings ?? defaultRec?.servings ?? 2);
    setPickerTarget({ date, slot });
  };

  const handleConfirmAssign = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pickerTarget || !pickerRecipeId) return;
    onAssignMeal(pickerTarget.date, pickerTarget.slot, pickerRecipeId, pickerServings);
    setPickerTarget(null);
  };

  const handleSaveTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!templateName.trim()) return;
    onSaveWeekTemplate(weekMonday, templateName, templateDesc);
    setTemplateName('');
    setTemplateDesc('');
    setShowTemplateSave(false);
  };

  const startOfWeekStr = weekDays[0].dateStr;
  const endOfWeekStr = weekDays[6].dateStr;

  // Render planner toolbar, weekly grid, and template drawers
  return (
    <div className="flex-1 flex flex-col w-full divide-y divide-[#E2D9C8]">
      {/* Planner Toolbar & View Mode Switcher */}
      <section className="w-full bg-[#FFFFFF] p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center p-1 bg-[#F3EDE2] rounded-lg">
            <button
              onClick={() => setViewMode('week')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap ${
                viewMode === 'week'
                  ? 'bg-[#FFFFFF] text-[#33261F]'
                  : 'text-[#59463B] hover:text-[#33261F]'
              }`}
            >
              Weekly Calendar
            </button>
            <button
              onClick={() => setViewMode('day')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap ${
                viewMode === 'day'
                  ? 'bg-[#FFFFFF] text-[#33261F]'
                  : 'text-[#59463B] hover:text-[#33261F]'
              }`}
            >
              Daily Plan
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() =>
                setAnchorDate((d) => addDays(d, viewMode === 'week' ? -7 : -1))
              }
              aria-label="Previous period"
              className="p-2 border border-[#E2D9C8] hover:border-[#B9AA92] rounded-lg cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setAnchorDate(new Date())}
              className="px-3 py-1.5 text-xs font-medium border border-[#E2D9C8] hover:border-[#4A6650] rounded-lg cursor-pointer whitespace-nowrap"
            >
              Today
            </button>
            <button
              onClick={() =>
                setAnchorDate((d) => addDays(d, viewMode === 'week' ? 7 : 1))
              }
              aria-label="Next period"
              className="p-2 border border-[#E2D9C8] hover:border-[#B9AA92] rounded-lg cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <span className="font-display text-base font-semibold text-[#33261F] ml-1">
            {viewMode === 'week'
              ? `${weekDays[0].date.toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                })} – ${weekDays[6].date.toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })}`
              : selectedDayObj.fullLabel}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowTemplateSave(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#E2D9C8] hover:border-[#B9AA92] rounded-lg text-[#33261F] cursor-pointer whitespace-nowrap"
          >
            <BookmarkPlus className="w-4 h-4 text-[#4A6650]" />
            <span>Save Week Template</span>
          </button>

          <button
            onClick={() => setShowTemplatesDrawer((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#E2D9C8] hover:border-[#B9AA92] rounded-lg text-[#33261F] cursor-pointer whitespace-nowrap"
          >
            <FolderOpen className="w-4 h-4 text-[#59463B]" />
            <span>Reusable Plans ({templates.length})</span>
          </button>

          <button
            onClick={() => onGenerateShoppingForWeek(startOfWeekStr, endOfWeekStr)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#4A6650] hover:bg-[#38503D] text-[#FBF8F3] rounded-lg cursor-pointer whitespace-nowrap"
          >
            <ShoppingBasket className="w-4 h-4" />
            <span>Generate Week Shopping List</span>
          </button>
        </div>
      </section>

      {/* Reusable Meal Plan Templates Drawer */}
      {showTemplatesDrawer && (
        <section className="w-full bg-[#FFFFFF] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-lg font-semibold text-[#33261F]">
                Reusable Meal Plan Templates
              </h3>
              <p className="text-xs text-[#7B675B]">
                Apply a saved rotation to the currently displayed week ({startOfWeekStr} to{' '}
                {endOfWeekStr}).
              </p>
            </div>
            <button
              onClick={() => setShowTemplatesDrawer(false)}
              className="p-1.5 text-[#7B675B] hover:text-[#33261F] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {templates.length === 0 ? (
            <p className="text-sm text-[#7B675B]">
              No saved templates yet. Use &ldquo;Save Week Template&rdquo; to store a reusable week.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {templates.map((tpl) => (
                <div
                  key={tpl.id}
                  className="p-4 bg-[#FBF8F3] border border-[#E2D9C8] rounded-lg flex items-start justify-between gap-4"
                >
                  <div>
                    <p className="font-semibold text-sm text-[#33261F]">{tpl.name}</p>
                    <p className="text-xs text-[#59463B] mt-0.5">{tpl.description}</p>
                    <p className="font-mono text-xs text-[#7B675B] mt-2 tabular-nums">
                      {tpl.entries.length} meals included
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => {
                        onApplyTemplate(tpl.id, weekMonday);
                        setShowTemplatesDrawer(false);
                      }}
                      className="px-3 py-1.5 bg-[#4A6650] hover:bg-[#38503D] text-[#FBF8F3] text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap"
                    >
                      Apply to Week
                    </button>
                    <button
                      onClick={() => onDeleteTemplate(tpl.id)}
                      aria-label={`Delete template ${tpl.name}`}
                      className="p-1.5 text-[#7B675B] hover:text-[#A3442C] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Weekly Calendar Grid */}
      {viewMode === 'week' ? (
        <div className="w-full flex-1 p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-7 gap-3 content-start">
          {weekDays.map((day) => (
            <div
              key={day.dateStr}
              className={`bg-[#FFFFFF] border rounded-xl flex flex-col ${
                day.isToday ? 'border-[#4A6650]' : 'border-[#E2D9C8]'
              }`}
            >
              <div
                className={`px-4 py-3 border-b flex items-center justify-between ${
                  day.isToday
                    ? 'bg-[#E8EFE9] border-[#E2D9C8]'
                    : 'bg-[#F3EDE2]/60 border-[#E2D9C8]'
                }`}
              >
                <div>
                  <p className="text-xs font-semibold text-[#59463B]">{day.label}</p>
                  <p className="font-mono text-base font-semibold text-[#33261F] tabular-nums">
                    {day.date.toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                    })}
                  </p>
                </div>
                <span className="font-mono text-xs text-[#59463B] tabular-nums">
                  {day.summary.totals.calories > 0 ? `${day.summary.totals.calories} kcal` : '—'}
                </span>
              </div>

              <div className="p-3 space-y-3 flex-1">
                {SLOTS.map((slot) => {
                  const entry = mealPlans.find(
                    (m) => m.date === day.dateStr && m.slot === slot.id
                  );
                  const recipe = entry
                    ? recipes.find((r) => r.id === entry.recipeId)
                    : undefined;

                  return (
                    <div
                      key={slot.id}
                      className="p-2.5 bg-[#FBF8F3] border border-[#E2D9C8] rounded-lg"
                    >
                      <div className="flex items-center justify-between text-[11px] text-[#7B675B] mb-1">
                        <span className="font-semibold">{slot.label}</span>
                        {entry && (
                          <button
                            onClick={() => onRemoveMeal(entry.id)}
                            aria-label="Remove meal"
                            className="hover:text-[#A3442C] cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {entry && recipe ? (
                        <div className="space-y-2">
                          <button
                            onClick={() => onOpenRecipe(recipe)}
                            className="text-left text-xs font-semibold text-[#33261F] hover:text-[#4A6650] line-clamp-2 cursor-pointer"
                          >
                            {recipe.title}
                          </button>

                          <div className="flex items-center justify-between gap-1 pt-1">
                            <div className="inline-flex items-center gap-1 border border-[#E2D9C8] bg-[#FFFFFF] rounded px-1 py-0.5">
                              <button
                                onClick={() =>
                                  onUpdateServings(entry.id, Math.max(1, entry.servings - 1))
                                }
                                aria-label="Decrease servings"
                                className="p-0.5 text-[#59463B] cursor-pointer"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="font-mono text-[11px] tabular-nums px-1">
                                {entry.servings}s
                              </span>
                              <button
                                onClick={() => onUpdateServings(entry.id, entry.servings + 1)}
                                aria-label="Increase servings"
                                className="p-0.5 text-[#59463B] cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                            <button
                              onClick={() => openPicker(day.dateStr, slot.id)}
                              className="text-[11px] text-[#4A6650] hover:underline cursor-pointer"
                            >
                              Swap
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          onClick={() => openPicker(day.dateStr, slot.id)}
                          className="w-full py-2 text-xs text-[#7B675B] hover:text-[#4A6650] flex items-center justify-center gap-1 border border-dashed border-[#D4C8B4] rounded cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Assign</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Daily Meal Plan View */
        <section className="w-full flex-1 bg-[#FFFFFF] p-5 sm:p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E2D9C8]">
            <div>
              <h3 className="font-display text-2xl font-semibold text-[#33261F]">
                {selectedDayObj.fullLabel}
              </h3>
              <p className="text-xs text-[#7B675B] mt-1 font-mono tabular-nums">
                Daily summary: {selectedDayObj.summary.totals.calories} kcal ·{' '}
                {selectedDayObj.summary.totals.protein}g protein ·{' '}
                {selectedDayObj.summary.totals.carbs}g carbs ·{' '}
                {selectedDayObj.summary.totals.fat}g fat
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#7B675B]" />
              <input
                type="date"
                value={selectedDayStr}
                onChange={(e) => {
                  if (e.target.value) {
                    const [y, m, d] = e.target.value.split('-').map(Number);
                    setAnchorDate(new Date(y, m - 1, d));
                  }
                }}
                className="px-3 py-1.5 text-sm bg-[#FBF8F3] border border-[#E2D9C8] rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {SLOTS.map((slot) => {
              const entry = mealPlans.find(
                (m) => m.date === selectedDayStr && m.slot === slot.id
              );
              const recipe = entry
                ? recipes.find((r) => r.id === entry.recipeId)
                : undefined;

              return (
                <div
                  key={slot.id}
                  className="bg-[#FBF8F3] border border-[#E2D9C8] rounded-xl p-5 flex flex-col justify-between min-h-[190px]"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-sm font-semibold text-[#4A6650]">
                        {slot.label}
                      </span>
                      {entry && (
                        <button
                          onClick={() => onRemoveMeal(entry.id)}
                          className="text-xs text-[#A3442C] hover:underline cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>

                    {entry && recipe ? (
                      <>
                        <button
                          onClick={() => onOpenRecipe(recipe)}
                          className="text-left font-display text-lg font-semibold text-[#33261F] hover:text-[#4A6650] cursor-pointer"
                        >
                          {recipe.title}
                        </button>
                        <p className="text-xs text-[#59463B] mt-2 line-clamp-2">
                          {recipe.description}
                        </p>
                      </>
                    ) : (
                      <p className="text-sm text-[#7B675B]">
                        Nothing assigned for {slot.label.toLowerCase()} on this day.
                      </p>
                    )}
                  </div>

                  <div className="pt-4 mt-4 border-t border-[#E2D9C8] flex items-center justify-between">
                    {entry ? (
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-[#7B675B]">Servings:</span>
                        <input
                          type="number"
                          min={1}
                          max={24}
                          value={entry.servings}
                          onChange={(e) =>
                            onUpdateServings(entry.id, Math.max(1, Number(e.target.value)))
                          }
                          className="w-16 px-2 py-1 text-xs font-mono bg-[#FFFFFF] border border-[#E2D9C8] rounded tabular-nums"
                        />
                      </div>
                    ) : (
                      <span />
                    )}
                    <button
                      onClick={() => openPicker(selectedDayStr, slot.id)}
                      className="text-xs font-semibold text-[#4A6650] hover:text-[#38503D] cursor-pointer"
                    >
                      {entry ? 'Change Recipe' : 'Assign Recipe'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Assign Recipe Modal */}
      {pickerTarget && (
        <div className="fixed inset-0 z-50 bg-[#33261F]/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmAssign}
            className="bg-[#FFFFFF] border border-[#E2D9C8] rounded-xl w-full max-w-md p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-[#33261F]">
                Assign Meal ({pickerTarget.slot})
              </h3>
              <button
                type="button"
                onClick={() => setPickerTarget(null)}
                className="p-1 text-[#7B675B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#7B675B] font-mono">{pickerTarget.date}</p>

            <div>
              <label className="block text-xs font-medium text-[#59463B] mb-1">
                Select Recipe
              </label>
              <select
                value={pickerRecipeId}
                onChange={(e) => {
                  setPickerRecipeId(e.target.value);
                  const found = recipes.find((r) => r.id === e.target.value);
                  if (found) setPickerServings(found.servings);
                }}
                className="w-full px-3 py-2 text-sm bg-[#FBF8F3] border border-[#E2D9C8] rounded-lg"
              >
                {recipes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title} ({r.category})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#59463B] mb-1">
                Planned Servings
              </label>
              <input
                type="number"
                min={1}
                max={24}
                value={pickerServings}
                onChange={(e) => setPickerServings(Math.max(1, Number(e.target.value)))}
                className="w-28 px-3 py-2 text-sm font-mono bg-[#FBF8F3] border border-[#E2D9C8] rounded-lg tabular-nums"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPickerTarget(null)}
                className="px-4 py-2 text-sm border border-[#E2D9C8] rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-medium bg-[#4A6650] text-[#FBF8F3] rounded-lg cursor-pointer"
              >
                Save to Calendar
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Save Week Template Modal */}
      {showTemplateSave && (
        <div className="fixed inset-0 z-50 bg-[#33261F]/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveTemplate}
            className="bg-[#FFFFFF] border border-[#E2D9C8] rounded-xl w-full max-w-md p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-[#33261F]">
                Save Current Week as Reusable Plan
              </h3>
              <button
                type="button"
                onClick={() => setShowTemplateSave(false)}
                className="p-1 text-[#7B675B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#59463B] mb-1">
                Template Name
              </label>
              <input
                type="text"
                required
                value={templateName}
                onChange={(e) => setTemplateName(e.target.value)}
                placeholder="e.g., Cozy Autumn Rotation"
                className="w-full px-3 py-2 text-sm bg-[#FBF8F3] border border-[#E2D9C8] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#59463B] mb-1">
                Notes
              </label>
              <input
                type="text"
                value={templateDesc}
                onChange={(e) => setTemplateDesc(e.target.value)}
                placeholder="Optional description"
                className="w-full px-3 py-2 text-sm bg-[#FBF8F3] border border-[#E2D9C8] rounded-lg"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowTemplateSave(false)}
                className="px-4 py-2 text-sm border border-[#E2D9C8] rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-medium bg-[#4A6650] text-[#FBF8F3] rounded-lg cursor-pointer"
              >
                Save Template
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
