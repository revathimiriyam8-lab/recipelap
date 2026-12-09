import React, { useEffect, useMemo, useState } from 'react';
import { Info, Minus, Plus, Scale, ShieldCheck } from 'lucide-react';
import {
  IngredientLibraryItem,
  MeasurementUnit,
  Recipe,
} from '../types/kitchen';
import {
  UnitSystem,
  convertToSystemUnit,
  convertUnit,
  estimateGramsForIngredient,
  formatQuantity,
  getCompatibleUnits,
} from '../utils/units';
import { calculateRecipeNutrition, findLibraryMatch } from '../utils/nutrition';

/** Props for the interactive recipe scaling and unit conversion calculator. */
interface CalculatorViewProps {
  recipes: Recipe[];
  ingredients: IngredientLibraryItem[];
  initialRecipeId?: string | null;
}

/** Interactive recipe scaling, unit system switching, and macro calculator view. */
export const CalculatorView: React.FC<CalculatorViewProps> = ({
  recipes,
  ingredients,
  initialRecipeId,
}) => {
  const [selectedRecipeId, setSelectedRecipeId] = useState<string>(
    initialRecipeId ?? recipes[0]?.id ?? ''
  );

  useEffect(() => {
    if (initialRecipeId && recipes.some((r) => r.id === initialRecipeId)) {
      setSelectedRecipeId(initialRecipeId);
    }
  }, [initialRecipeId, recipes]);

  const recipe = useMemo(
    () => recipes.find((r) => r.id === selectedRecipeId) ?? recipes[0] ?? null,
    [recipes, selectedRecipeId]
  );

  const [targetServings, setTargetServings] = useState<number>(recipe?.servings ?? 4);
  const [unitSystem, setUnitSystem] = useState<UnitSystem>('original');
  const [unitOverrides, setUnitOverrides] = useState<Record<string, MeasurementUnit>>({});

  useEffect(() => {
    if (recipe) {
      setTargetServings(recipe.servings);
      setUnitOverrides({});
    }
  }, [recipe?.id]);

  const scaledRows = useMemo(() => {
    if (!recipe) return [];
    const factor = targetServings / Math.max(1, recipe.servings);

    return recipe.ingredients.map((ing) => {
      const scaledQty = ing.quantity * factor;
      const overrideUnit = unitOverrides[ing.id];

      let displayQty = scaledQty;
      let displayUnit = ing.unit;

      if (overrideUnit) {
        const converted = convertUnit(scaledQty, ing.unit, overrideUnit);
        if (converted !== null) {
          displayQty = converted;
          displayUnit = overrideUnit;
        }
      } else if (unitSystem !== 'original') {
        const converted = convertToSystemUnit(scaledQty, ing.unit, unitSystem);
        displayQty = converted.quantity;
        displayUnit = converted.unit;
      }

      const libMatch = findLibraryMatch(ing.name, ing.ingredientId, ingredients);
      const estGrams = estimateGramsForIngredient(
        scaledQty,
        ing.unit,
        libMatch?.gramsPerDefaultUnit ?? 100,
        libMatch?.defaultUnit ?? ing.unit,
        libMatch?.densityGPerMl ?? 1
      );

      return {
        ingredient: ing,
        displayQty,
        displayUnit,
        compatibleUnits: getCompatibleUnits(ing.unit),
        estimatedGrams: Math.round(estGrams),
      };
    });
  }, [recipe, targetServings, unitSystem, unitOverrides, ingredients]);

  const totalBatchGrams = useMemo(
    () => scaledRows.reduce((sum, r) => sum + r.estimatedGrams, 0),
    [scaledRows]
  );

  const nutrition = useMemo(() => {
    if (!recipe) return null;
    return calculateRecipeNutrition(recipe, ingredients, targetServings);
  }, [recipe, ingredients, targetServings]);

  if (!recipe || !nutrition) {
    return (
      <div className="bg-[#FFFFFF] border border-[#E2D9C8] rounded-xl p-10 text-center">
        <p className="text-sm text-[#59463B]">Add a recipe first to use the Recipe Calculator.</p>
      </div>
    );
  }

  const multiplier = Math.round((targetServings / Math.max(1, recipe.servings)) * 100) / 100;

  // Render scaled ingredients table and nutrition summary
  return (
    <div className="flex-1 flex flex-col w-full divide-y divide-[#E2D9C8]">
      {/* Controls Bar */}
      <section className="w-full bg-[#FFFFFF] p-5 sm:p-6 space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
          <div className="lg:col-span-5">
            <label className="block text-xs font-medium text-[#59463B] mb-1.5">
              Recipe to Calculate
            </label>
            <select
              value={recipe.id}
              onChange={(e) => setSelectedRecipeId(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FBF8F3] border border-[#E2D9C8] rounded-lg font-medium text-[#33261F]"
            >
              {recipes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title} (Base: {r.servings} servings)
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-4">
            <label className="block text-xs font-medium text-[#59463B] mb-1.5">
              Target Servings (Multiplier: {multiplier}&times;)
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center border border-[#E2D9C8] bg-[#FBF8F3] rounded-lg">
                <button
                  onClick={() => setTargetServings((s) => Math.max(1, s - 1))}
                  aria-label="Decrease servings"
                  className="p-2.5 text-[#59463B] hover:text-[#33261F] cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <input
                  type="number"
                  min={1}
                  max={64}
                  value={targetServings}
                  onChange={(e) => setTargetServings(Math.max(1, Number(e.target.value)))}
                  className="w-14 text-center font-mono text-sm font-semibold bg-transparent tabular-nums focus:outline-none"
                />
                <button
                  onClick={() => setTargetServings((s) => Math.min(64, s + 1))}
                  aria-label="Increase servings"
                  className="p-2.5 text-[#59463B] hover:text-[#33261F] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              {[0.5, 1, 2, 3].map((mult) => {
                const val = Math.max(1, Math.round(recipe.servings * mult));
                return (
                  <button
                    key={mult}
                    onClick={() => setTargetServings(val)}
                    className={`px-2.5 py-2 text-xs font-mono rounded-lg border cursor-pointer tabular-nums ${
                      targetServings === val
                        ? 'bg-[#4A6650] text-[#FBF8F3] border-[#4A6650]'
                        : 'bg-[#FBF8F3] text-[#59463B] border-[#E2D9C8]'
                    }`}
                  >
                    {mult}&times;
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-3">
            <label className="block text-xs font-medium text-[#59463B] mb-1.5">
              Measurement System
            </label>
            <div className="inline-flex w-full p-1 bg-[#F3EDE2] rounded-lg">
              {(['original', 'metric', 'imperial'] as UnitSystem[]).map((sys) => (
                <button
                  key={sys}
                  onClick={() => {
                    setUnitSystem(sys);
                    setUnitOverrides({});
                  }}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-md capitalize cursor-pointer whitespace-nowrap ${
                    unitSystem === sys
                      ? 'bg-[#FFFFFF] text-[#33261F]'
                      : 'text-[#59463B]'
                  }`}
                >
                  {sys === 'imperial' ? 'US' : sys}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="w-full flex-1 grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#E2D9C8]">
        {/* Scaled Ingredients Table */}
        <section className="lg:col-span-7 bg-[#FFFFFF] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E2D9C8] flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#33261F]">
                Scaled Ingredient Totals
              </h2>
              <p className="text-xs text-[#7B675B]">
                Convert individual units inline or switch system above
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-mono text-[#59463B] tabular-nums">
              <Scale className="w-4 h-4 text-[#4A6650]" />
              <span>
                Est. batch weight:{' '}
                {totalBatchGrams >= 1000
                  ? `${(totalBatchGrams / 1000).toFixed(2)} kg`
                  : `${totalBatchGrams} g`}
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F3EDE2]/60 border-b border-[#E2D9C8] text-xs font-semibold text-[#59463B]">
                  <th className="py-3 px-4">Ingredient</th>
                  <th className="py-3 px-4 text-right">Scaled Amount</th>
                  <th className="py-3 px-4">Unit</th>
                  <th className="py-3 px-4 text-right">Est. Weight</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3EDE2] text-sm">
                {scaledRows.map((row) => (
                  <tr key={row.ingredient.id} className="hover:bg-[#FBF8F3]">
                    <td className="py-3 px-4">
                      <p className="font-medium text-[#33261F]">{row.ingredient.name}</p>
                      {row.ingredient.prepNote && (
                        <p className="text-xs text-[#7B675B]">{row.ingredient.prepNote}</p>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-[#33261F] tabular-nums">
                      {formatQuantity(row.displayQty, row.displayUnit)}
                    </td>
                    <td className="py-3 px-4">
                      {row.compatibleUnits.length > 1 ? (
                        <select
                          value={row.displayUnit}
                          onChange={(e) =>
                            setUnitOverrides((prev) => ({
                              ...prev,
                              [row.ingredient.id]: e.target.value as MeasurementUnit,
                            }))
                          }
                          aria-label={`Convert unit for ${row.ingredient.name}`}
                          className="px-2 py-1 text-xs font-mono bg-[#FBF8F3] border border-[#E2D9C8] rounded"
                        >
                          {row.compatibleUnits.map((u) => (
                            <option key={u} value={u}>
                              {u}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="font-mono text-xs text-[#59463B]">
                          {row.displayUnit}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-[#7B675B] tabular-nums">
                      {row.estimatedGrams} g
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Nutrition Totals & Source Transparency */}
        <section className="lg:col-span-5 bg-[#FFFFFF] p-5 sm:p-6 space-y-5">
          <div className="space-y-2 pb-4 border-b border-[#E2D9C8]">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-[#33261F]">
                Nutritional Totals
              </h2>
              {nutrition.source === 'verified' ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#38503D]">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Verified Nutrition</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A3442C]">
                  <Info className="w-4 h-4" />
                  <span>Calculated Estimate</span>
                </span>
              )}
            </div>
            <p className="text-xs text-[#59463B]">
              {nutrition.source === 'verified'
                ? 'Values are taken directly from the verified per-serving nutrition label supplied on this recipe and scaled cleanly.'
                : `Estimated dynamically from ${nutrition.matchedCount} of ${nutrition.totalIngredients} ingredients matched in your Ingredient Library.`}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 bg-[#FBF8F3] border border-[#E2D9C8] rounded-lg space-y-2">
              <p className="text-xs font-semibold text-[#59463B]">Per Serving</p>
              <p className="font-mono text-2xl font-semibold text-[#33261F] tabular-nums">
                {nutrition.perServing.calories}{' '}
                <span className="text-xs font-normal text-[#7B675B]">kcal</span>
              </p>
              <div className="space-y-1 text-xs font-mono text-[#59463B] tabular-nums pt-1">
                <div className="flex justify-between">
                  <span>Protein</span>
                  <span>{nutrition.perServing.protein} g</span>
                </div>
                <div className="flex justify-between">
                  <span>Carbs</span>
                  <span>{nutrition.perServing.carbs} g</span>
                </div>
                <div className="flex justify-between">
                  <span>Fat</span>
                  <span>{nutrition.perServing.fat} g</span>
                </div>
              </div>
            </div>

            <div className="p-4 bg-[#FBF8F3] border border-[#E2D9C8] rounded-lg space-y-2">
              <p className="text-xs font-semibold text-[#59463B]">
                Total Batch ({targetServings} servings)
              </p>
              <p className="font-mono text-2xl font-semibold text-[#33261F] tabular-nums">
                {nutrition.totalBatch.calories}{' '}
                <span className="text-xs font-normal text-[#7B675B]">kcal</span>
              </p>
              <div className="space-y-1 text-xs font-mono text-[#59463B] tabular-nums pt-1">
                <div className="flex justify-between">
                  <span>Protein</span>
                  <span>{nutrition.totalBatch.protein} g</span>
                </div>
                <div className="flex justify-between">
                  <span>Carbs</span>
                  <span>{nutrition.totalBatch.carbs} g</span>
                </div>
                <div className="flex justify-between">
                  <span>Fat</span>
                  <span>{nutrition.totalBatch.fat} g</span>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-2 pt-2">
            <h3 className="text-xs font-semibold text-[#59463B]">
              Ingredient-Level Estimate Breakdown (Batch)
            </h3>
            <div className="divide-y divide-[#F3EDE2] max-h-[260px] overflow-y-auto text-xs">
              {nutrition.breakdown.map((b, idx) => (
                <div key={idx} className="py-2 flex items-center justify-between gap-2">
                  <span className="text-[#33261F] truncate">{b.ingredientName}</span>
                  {b.matched ? (
                    <span className="font-mono text-[#59463B] tabular-nums whitespace-nowrap shrink-0">
                      {b.macros.calories} kcal · {b.macros.protein}g P
                    </span>
                  ) : (
                    <span className="text-[#7B675B] italic whitespace-nowrap shrink-0">
                      Not in library
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
