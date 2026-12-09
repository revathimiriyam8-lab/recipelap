/** @module NutritionView */
import React, { useMemo, useState } from 'react';
import { Info, ShieldCheck, Sliders } from 'lucide-react';
import {
  IngredientLibraryItem,
  MealPlanEntry,
  NutritionTargets,
  Recipe,
} from '../types/kitchen';
import { addDays, formatLocalDate, getMondayOfWeek } from '../hooks/useKitchenStore';
import {
  calculateRecipeNutrition,
  summarizeDailyNutrition,
} from '../utils/nutrition';

/** Props for the daily nutrition tracking and recipe comparison view. */
interface NutritionViewProps {
  recipes: Recipe[];
  ingredients: IngredientLibraryItem[];
  mealPlans: MealPlanEntry[];
  targets: NutritionTargets;
  onUpdateTargets: (targets: NutritionTargets) => void;
}

/** Tracks daily macro targets, scheduled meal nutrition, and side-by-side recipe comparisons. */
export const NutritionView: React.FC<NutritionViewProps> = ({
  recipes,
  ingredients,
  mealPlans,
  targets,
  onUpdateTargets,
}) => {
  const [selectedDate, setSelectedDate] = useState(formatLocalDate(new Date()));
  const [editingTargets, setEditingTargets] = useState(false);
  const [draftTargets, setDraftTargets] = useState<NutritionTargets>(targets);

  const [compareRecipeA, setCompareRecipeA] = useState(recipes[0]?.id ?? '');
  const [compareRecipeB, setCompareRecipeB] = useState(
    recipes[1]?.id ?? recipes[0]?.id ?? ''
  );

  const dailySummary = useMemo(
    () => summarizeDailyNutrition(selectedDate, mealPlans, recipes, ingredients),
    [selectedDate, mealPlans, recipes, ingredients]
  );

  const weekSummary = useMemo(() => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    const monday = getMondayOfWeek(new Date(y, m - 1, d));
    return Array.from({ length: 7 }, (_, i) => {
      const dateObj = addDays(monday, i);
      const dateStr = formatLocalDate(dateObj);
      return {
        dateObj,
        dateStr,
        label: dateObj.toLocaleDateString('en-US', {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
        }),
        summary: summarizeDailyNutrition(dateStr, mealPlans, recipes, ingredients),
      };
    });
  }, [selectedDate, mealPlans, recipes, ingredients]);

  const recipeA = recipes.find((r) => r.id === compareRecipeA);
  const recipeB = recipes.find((r) => r.id === compareRecipeB);
  const nutA = recipeA
    ? calculateRecipeNutrition(recipeA, ingredients, recipeA.servings)
    : null;
  const nutB = recipeB
    ? calculateRecipeNutrition(recipeB, ingredients, recipeB.servings)
    : null;

  const macroRows = [
    {
      label: 'Calories',
      value: dailySummary.totals.calories,
      target: targets.calories,
      unit: 'kcal',
      barColor: 'bg-[#4A6650]',
    },
    {
      label: 'Protein',
      value: dailySummary.totals.protein,
      target: targets.protein,
      unit: 'g',
      barColor: 'bg-[#BF553A]',
    },
    {
      label: 'Carbohydrates',
      value: dailySummary.totals.carbs,
      target: targets.carbs,
      unit: 'g',
      barColor: 'bg-[#7B675B]',
    },
    {
      label: 'Fat',
      value: dailySummary.totals.fat,
      target: targets.fat,
      unit: 'g',
      barColor: 'bg-[#A3442C]',
    },
  ];

  // Render daily macro progress, target editor, and recipe comparison
  return (
    <div className="flex-1 flex flex-col w-full divide-y divide-[#E2D9C8]">
      {/* Daily Summary & Target Progress */}
      <section className="w-full bg-[#FFFFFF] p-5 sm:p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E2D9C8]">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#33261F]">
              Daily Nutrition Summary
            </h2>
            <div className="flex flex-wrap items-center gap-3 mt-1 text-xs">
              <span className="text-[#59463B]">
                Values calculated per single serving of each scheduled meal
              </span>
              {dailySummary.estimatedMealsCount > 0 && (
                <span className="inline-flex items-center gap-1 font-medium text-[#A3442C]">
                  <Info className="w-3.5 h-3.5" />
                  <span>
                    Includes {dailySummary.estimatedMealsCount} estimated meal
                    {dailySummary.estimatedMealsCount > 1 ? 's' : ''}
                  </span>
                </span>
              )}
              {dailySummary.verifiedMealsCount > 0 && (
                <span className="inline-flex items-center gap-1 font-medium text-[#38503D]">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>
                    {dailySummary.verifiedMealsCount} verified label
                    {dailySummary.verifiedMealsCount > 1 ? 's' : ''}
                  </span>
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
              className="px-3 py-2 text-sm bg-[#FBF8F3] border border-[#E2D9C8] rounded-lg"
            />
            <button
              onClick={() => {
                setDraftTargets(targets);
                setEditingTargets((v) => !v);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#E2D9C8] hover:border-[#B9AA92] rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Daily Targets</span>
            </button>
          </div>
        </div>

        {editingTargets && (
          <div className="p-4 bg-[#FBF8F3] border border-[#E2D9C8] rounded-lg flex flex-wrap items-end gap-4">
            <div>
              <label className="block text-xs text-[#59463B] mb-1">Calories (kcal)</label>
              <input
                type="number"
                value={draftTargets.calories}
                onChange={(e) =>
                  setDraftTargets((t) => ({ ...t, calories: Number(e.target.value) }))
                }
                className="w-28 px-3 py-1.5 text-sm font-mono bg-[#FFFFFF] border border-[#E2D9C8] rounded tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs text-[#59463B] mb-1">Protein (g)</label>
              <input
                type="number"
                value={draftTargets.protein}
                onChange={(e) =>
                  setDraftTargets((t) => ({ ...t, protein: Number(e.target.value) }))
                }
                className="w-24 px-3 py-1.5 text-sm font-mono bg-[#FFFFFF] border border-[#E2D9C8] rounded tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs text-[#59463B] mb-1">Carbs (g)</label>
              <input
                type="number"
                value={draftTargets.carbs}
                onChange={(e) =>
                  setDraftTargets((t) => ({ ...t, carbs: Number(e.target.value) }))
                }
                className="w-24 px-3 py-1.5 text-sm font-mono bg-[#FFFFFF] border border-[#E2D9C8] rounded tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs text-[#59463B] mb-1">Fat (g)</label>
              <input
                type="number"
                value={draftTargets.fat}
                onChange={(e) =>
                  setDraftTargets((t) => ({ ...t, fat: Number(e.target.value) }))
                }
                className="w-24 px-3 py-1.5 text-sm font-mono bg-[#FFFFFF] border border-[#E2D9C8] rounded tabular-nums"
              />
            </div>
            <button
              onClick={() => {
                onUpdateTargets(draftTargets);
                setEditingTargets(false);
              }}
              className="px-4 py-1.5 bg-[#4A6650] text-[#FBF8F3] text-xs font-medium rounded-lg cursor-pointer"
            >
              Save Targets
            </button>
          </div>
        )}

        {/* Macro Progress Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {macroRows.map((m) => {
            const pct = Math.min(100, Math.round((m.value / Math.max(1, m.target)) * 100));
            return (
              <div
                key={m.label}
                className="p-4 bg-[#FBF8F3] border border-[#E2D9C8] rounded-lg space-y-2.5"
              >
                <div className="flex items-center justify-between text-xs text-[#59463B]">
                  <span className="font-semibold">{m.label}</span>
                  <span className="font-mono tabular-nums">{pct}%</span>
                </div>
                <p className="font-mono text-xl font-semibold text-[#33261F] tabular-nums">
                  {m.value}{' '}
                  <span className="text-xs font-normal text-[#7B675B]">
                    / {m.target} {m.unit}
                  </span>
                </p>
                <div className="h-2 bg-[#E2D9C8] rounded-full overflow-hidden">
                  <div
                    className={`h-full ${m.barColor} transition-all`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Meals Scheduled on Selected Day */}
        <div className="pt-2">
          <h3 className="text-sm font-semibold text-[#33261F] mb-3">
            Meals Contributing to {selectedDate}
          </h3>
          {dailySummary.meals.length === 0 ? (
            <p className="text-sm text-[#7B675B]">
              No meals scheduled on {selectedDate}. Assign recipes in the Meal Planner to track daily macros.
            </p>
          ) : (
            <div className="overflow-x-auto border border-[#E2D9C8] rounded-lg">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#F3EDE2]/70 border-b border-[#E2D9C8] text-xs font-semibold text-[#59463B]">
                    <th className="py-2.5 px-4">Meal</th>
                    <th className="py-2.5 px-4">Recipe</th>
                    <th className="py-2.5 px-4">Data Source</th>
                    <th className="py-2.5 px-4 text-right">Calories</th>
                    <th className="py-2.5 px-4 text-right">Protein</th>
                    <th className="py-2.5 px-4 text-right">Carbs</th>
                    <th className="py-2.5 px-4 text-right">Fat</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3EDE2]">
                  {dailySummary.meals.map((m) => (
                    <tr key={m.entry.id}>
                      <td className="py-2.5 px-4 capitalize text-xs font-semibold text-[#4A6650]">
                        {m.entry.slot}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-[#33261F]">
                        {m.recipe.title}
                      </td>
                      <td className="py-2.5 px-4 text-xs">
                        {m.source === 'verified' ? (
                          <span className="text-[#38503D] font-medium">
                            Verified label
                          </span>
                        ) : (
                          <span className="text-[#A3442C] font-medium">
                            Calculated estimate
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                        {m.macros.calories} kcal
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                        {m.macros.protein} g
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                        {m.macros.carbs} g
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                        {m.macros.fat} g
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* Meal & Recipe Comparison + Weekly Overview */}
      <div className="w-full flex-1 grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#E2D9C8]">
        {/* Side-by-side Recipe Nutrition Comparison */}
        <section className="lg:col-span-6 bg-[#FFFFFF] p-5 sm:p-6 space-y-5">
          <div>
            <h3 className="font-display text-xl font-semibold text-[#33261F]">
              Meal &amp; Recipe Comparison
            </h3>
            <p className="text-xs text-[#7B675B] mt-0.5">
              Compare per-serving macronutrients and verify data origin side by side
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              value={compareRecipeA}
              onChange={(e) => setCompareRecipeA(e.target.value)}
              className="px-3 py-2 text-sm bg-[#FBF8F3] border border-[#E2D9C8] rounded-lg"
            >
              {recipes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title}
                </option>
              ))}
            </select>
            <select
              value={compareRecipeB}
              onChange={(e) => setCompareRecipeB(e.target.value)}
              className="px-3 py-2 text-sm bg-[#FBF8F3] border border-[#E2D9C8] rounded-lg"
            >
              {recipes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title}
                </option>
              ))}
            </select>
          </div>

          {recipeA && recipeB && nutA && nutB && (
            <div className="overflow-x-auto border border-[#E2D9C8] rounded-lg">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#F3EDE2]/70 border-b border-[#E2D9C8] text-xs font-semibold text-[#59463B]">
                    <th className="py-2.5 px-3">Metric</th>
                    <th className="py-2.5 px-3 text-right">{recipeA.title}</th>
                    <th className="py-2.5 px-3 text-right">{recipeB.title}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3EDE2]">
                  <tr>
                    <td className="py-2.5 px-3 text-xs text-[#59463B]">Source</td>
                    <td className="py-2.5 px-3 text-right text-xs font-medium">
                      {nutA.source === 'verified' ? (
                        <span className="text-[#38503D]">Verified</span>
                      ) : (
                        <span className="text-[#A3442C]">Estimated</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right text-xs font-medium">
                      {nutB.source === 'verified' ? (
                        <span className="text-[#38503D]">Verified</span>
                      ) : (
                        <span className="text-[#A3442C]">Estimated</span>
                      )}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3">Calories</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold">
                      {nutA.perServing.calories} kcal
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold">
                      {nutB.perServing.calories} kcal
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3">Protein</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {nutA.perServing.protein} g
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {nutB.perServing.protein} g
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3">Carbohydrates</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {nutA.perServing.carbs} g
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {nutB.perServing.carbs} g
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3">Fat</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {nutA.perServing.fat} g
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {nutB.perServing.fat} g
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* 7-Day Weekly Comparison */}
        <section className="lg:col-span-6 bg-[#FFFFFF] p-5 sm:p-6 space-y-5">
          <div>
            <h3 className="font-display text-xl font-semibold text-[#33261F]">
              Weekly Intake Breakdown
            </h3>
            <p className="text-xs text-[#7B675B] mt-0.5">
              Click any day to inspect its meal breakdown above
            </p>
          </div>

          <div className="space-y-3">
            {weekSummary.map((day) => {
              const pct = Math.min(
                100,
                Math.round((day.summary.totals.calories / Math.max(1, targets.calories)) * 100)
              );
              const isSelected = day.dateStr === selectedDate;
              return (
                <button
                  key={day.dateStr}
                  onClick={() => setSelectedDate(day.dateStr)}
                  className={`w-full text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#4A6650] bg-[#E8EFE9]/40'
                      : 'border-[#E2D9C8] hover:bg-[#FBF8F3]'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-semibold text-[#33261F]">{day.label}</span>
                    <span className="font-mono text-[#59463B] tabular-nums">
                      {day.summary.totals.calories} kcal · {day.summary.totals.protein}g P ·{' '}
                      {day.summary.totals.carbs}g C · {day.summary.totals.fat}g F
                    </span>
                  </div>
                  <div className="h-2 bg-[#F3EDE2] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#4A6650]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
