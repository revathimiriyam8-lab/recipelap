/** @module RecipeEditorModal */
import React, { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import {
  DifficultyLevel,
  IngredientCategory,
  IngredientLibraryItem,
  MeasurementUnit,
  Recipe,
  RecipeIngredient,
  RecipeStep,
} from '../types/kitchen';
import { ALL_UNITS, INGREDIENT_CATEGORIES } from '../utils/units';

/** Props for the recipe creation and editing modal dialog. */
interface RecipeEditorModalProps {
  initialRecipe?: Recipe | null;
  categories: string[];
  ingredientLibrary: IngredientLibraryItem[];
  onSave: (recipe: Recipe) => void;
  onClose: () => void;
}

/** Modal form for creating and editing recipes, ingredients, steps, and verified nutrition. */
export const RecipeEditorModal: React.FC<RecipeEditorModalProps> = ({
  initialRecipe,
  categories,
  ingredientLibrary,
  onSave,
  onClose,
}) => {
  const [title, setTitle] = useState(initialRecipe?.title ?? '');
  const [description, setDescription] = useState(initialRecipe?.description ?? '');
  const [category, setCategory] = useState(initialRecipe?.category ?? 'Dinner');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(
    initialRecipe?.difficulty ?? 'Easy'
  );
  const [prepMinutes, setPrepMinutes] = useState(initialRecipe?.prepMinutes ?? 15);
  const [cookMinutes, setCookMinutes] = useState(initialRecipe?.cookMinutes ?? 25);
  const [servings, setServings] = useState(initialRecipe?.servings ?? 4);
  const [isFavorite, setIsFavorite] = useState(initialRecipe?.isFavorite ?? false);

  const [ingredients, setIngredients] = useState<RecipeIngredient[]>(
    initialRecipe?.ingredients.length
      ? initialRecipe.ingredients
      : [
          {
            id: `ing-row-${Date.now()}`,
            name: '',
            quantity: 1,
            unit: 'cup',
            category: 'Produce',
          },
        ]
  );

  const [steps, setSteps] = useState<RecipeStep[]>(
    initialRecipe?.steps.length
      ? initialRecipe.steps
      : [{ id: `step-row-${Date.now()}`, instruction: '' }]
  );

  const [hasVerifiedNutrition, setHasVerifiedNutrition] = useState(
    initialRecipe?.hasVerifiedNutrition ?? false
  );
  const [calories, setCalories] = useState(initialRecipe?.verifiedNutrition?.calories ?? 350);
  const [protein, setProtein] = useState(initialRecipe?.verifiedNutrition?.protein ?? 15);
  const [carbs, setCarbs] = useState(initialRecipe?.verifiedNutrition?.carbs ?? 35);
  const [fat, setFat] = useState(initialRecipe?.verifiedNutrition?.fat ?? 14);
  const [errorMsg, setErrorMsg] = useState('');

  const handleAddIngredient = () => {
    setIngredients((prev) => [
      ...prev,
      {
        id: `ing-row-${Date.now()}-${prev.length}`,
        name: '',
        quantity: 1,
        unit: 'g',
        category: 'Produce',
      },
    ]);
  };

  const handleIngredientChange = (
    idx: number,
    patch: Partial<RecipeIngredient>
  ) => {
    setIngredients((prev) =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        const updated = { ...row, ...patch };
        if (patch.name) {
          const match = ingredientLibrary.find(
            (lib) => lib.name.toLowerCase() === patch.name?.trim().toLowerCase()
          );
          if (match) {
            updated.ingredientId = match.id;
            updated.category = match.category;
          }
        }
        return updated;
      })
    );
  };

  const handleAddStep = () => {
    setSteps((prev) => [
      ...prev,
      { id: `step-row-${Date.now()}-${prev.length}`, instruction: '' },
    ]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg('Please enter a recipe title.');
      return;
    }
    const cleanIngredients = ingredients.filter((i) => i.name.trim().length > 0);
    if (cleanIngredients.length === 0) {
      setErrorMsg('Please include at least one ingredient.');
      return;
    }
    const cleanSteps = steps.filter((s) => s.instruction.trim().length > 0);
    if (cleanSteps.length === 0) {
      setErrorMsg('Please include at least one cooking instruction.');
      return;
    }

    const now = new Date().toISOString();
    const saved: Recipe = {
      id: initialRecipe?.id ?? `rec-${Date.now()}`,
      title: title.trim(),
      description: description.trim() || 'Homemade kitchen recipe.',
      category,
      difficulty,
      prepMinutes: Math.max(0, prepMinutes),
      cookMinutes: Math.max(0, cookMinutes),
      servings: Math.max(1, servings),
      imageUrl: initialRecipe?.imageUrl,
      illustrationKey: initialRecipe?.illustrationKey ?? 'bowl',
      isFavorite,
      ingredients: cleanIngredients,
      steps: cleanSteps,
      hasVerifiedNutrition,
      verifiedNutrition: hasVerifiedNutrition
        ? {
            calories: Math.max(0, calories),
            protein: Math.max(0, protein),
            carbs: Math.max(0, carbs),
            fat: Math.max(0, fat),
          }
        : undefined,
      createdAt: initialRecipe?.createdAt ?? now,
      updatedAt: now,
    };

    onSave(saved);
  };

  // Render modal backdrop and recipe form
  return (
    <div className="fixed inset-0 z-50 bg-[#33261F]/45 flex items-center justify-center p-4 overflow-y-auto no-print">
      <div className="bg-[#FBF8F3] border border-[#E2D9C8] rounded-xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 bg-[#FFFFFF] border-b border-[#E2D9C8] flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold text-[#33261F]">
            {initialRecipe ? 'Edit Recipe' : 'Create New Recipe'}
          </h2>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-[#7B675B] hover:text-[#33261F] rounded-md cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          {errorMsg && (
            <div className="p-3 bg-[#F8E8E3] border border-[#BF553A] rounded-lg text-sm text-[#A3442C]">
              {errorMsg}
            </div>
          )}

          {/* Core Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-[#59463B] mb-1">
                Recipe Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Crispy Garlic & Herb Roast Potatoes"
                className="w-full px-3.5 py-2 text-sm bg-[#FFFFFF] border border-[#E2D9C8] rounded-lg"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-[#59463B] mb-1">
                Description
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short culinary overview, flavor notes, or serving tips..."
                className="w-full px-3.5 py-2 text-sm bg-[#FFFFFF] border border-[#E2D9C8] rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#59463B] mb-1">
                Category / Collection
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-[#FFFFFF] border border-[#E2D9C8] rounded-lg"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#59463B] mb-1">
                Difficulty
              </label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
                className="w-full px-3.5 py-2 text-sm bg-[#FFFFFF] border border-[#E2D9C8] rounded-lg"
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </div>

            <div className="grid grid-cols-3 gap-3 md:col-span-2">
              <div>
                <label className="block text-xs font-medium text-[#59463B] mb-1">
                  Prep (min)
                </label>
                <input
                  type="number"
                  min={0}
                  value={prepMinutes}
                  onChange={(e) => setPrepMinutes(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono bg-[#FFFFFF] border border-[#E2D9C8] rounded-lg tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#59463B] mb-1">
                  Cook (min)
                </label>
                <input
                  type="number"
                  min={0}
                  value={cookMinutes}
                  onChange={(e) => setCookMinutes(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono bg-[#FFFFFF] border border-[#E2D9C8] rounded-lg tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#59463B] mb-1">
                  Servings
                </label>
                <input
                  type="number"
                  min={1}
                  value={servings}
                  onChange={(e) => setServings(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono bg-[#FFFFFF] border border-[#E2D9C8] rounded-lg tabular-nums"
                />
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-sm text-[#33261F] cursor-pointer">
              <input
                type="checkbox"
                checked={isFavorite}
                onChange={(e) => setIsFavorite(e.target.checked)}
                className="rounded border-[#B9AA92] text-[#4A6650]"
              />
              <span>Mark as favorite recipe</span>
            </label>
          </div>

          {/* Ingredients */}
          <div className="space-y-3 pt-4 border-t border-[#E2D9C8]">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-[#33261F]">
                Ingredients
              </h3>
              <button
                type="button"
                onClick={handleAddIngredient}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#4A6650] hover:text-[#38503D] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Ingredient</span>
              </button>
            </div>

            <datalist id="library-ingredient-names">
              {ingredientLibrary.map((lib) => (
                <option key={lib.id} value={lib.name} />
              ))}
            </datalist>

            <div className="space-y-2">
              {ingredients.map((ing, idx) => (
                <div
                  key={ing.id}
                  className="grid grid-cols-12 gap-2 items-center bg-[#FFFFFF] border border-[#E2D9C8] p-2.5 rounded-lg"
                >
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={ing.quantity}
                    onChange={(e) =>
                      handleIngredientChange(idx, { quantity: Number(e.target.value) })
                    }
                    placeholder="Qty"
                    className="col-span-3 sm:col-span-2 px-2.5 py-1.5 text-sm font-mono bg-[#FBF8F3] border border-[#E2D9C8] rounded tabular-nums"
                  />
                  <select
                    value={ing.unit}
                    onChange={(e) =>
                      handleIngredientChange(idx, {
                        unit: e.target.value as MeasurementUnit,
                      })
                    }
                    className="col-span-4 sm:col-span-2 px-2 py-1.5 text-sm bg-[#FBF8F3] border border-[#E2D9C8] rounded"
                  >
                    {ALL_UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    list="library-ingredient-names"
                    value={ing.name}
                    onChange={(e) => handleIngredientChange(idx, { name: e.target.value })}
                    placeholder="Ingredient name"
                    className="col-span-5 sm:col-span-4 px-2.5 py-1.5 text-sm bg-[#FBF8F3] border border-[#E2D9C8] rounded"
                  />
                  <select
                    value={ing.category}
                    onChange={(e) =>
                      handleIngredientChange(idx, {
                        category: e.target.value as IngredientCategory,
                      })
                    }
                    className="col-span-6 sm:col-span-2 px-2 py-1.5 text-xs bg-[#FBF8F3] border border-[#E2D9C8] rounded"
                  >
                    {INGREDIENT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={ing.prepNote ?? ''}
                    onChange={(e) => handleIngredientChange(idx, { prepNote: e.target.value })}
                    placeholder="Note (diced)"
                    className="col-span-5 sm:col-span-1 px-2 py-1.5 text-xs bg-[#FBF8F3] border border-[#E2D9C8] rounded"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setIngredients((prev) => prev.filter((_, i) => i !== idx))
                    }
                    aria-label="Remove ingredient"
                    className="col-span-1 p-1.5 text-[#7B675B] hover:text-[#A3442C] flex justify-center cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Steps */}
          <div className="space-y-3 pt-4 border-t border-[#E2D9C8]">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-[#33261F]">
                Cooking Instructions
              </h3>
              <button
                type="button"
                onClick={handleAddStep}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#4A6650] hover:text-[#38503D] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Step</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {steps.map((step, idx) => (
                <div
                  key={step.id}
                  className="flex flex-col sm:flex-row gap-2 bg-[#FFFFFF] border border-[#E2D9C8] p-3 rounded-lg"
                >
                  <span className="font-mono text-xs font-semibold text-[#4A6650] pt-2 shrink-0">
                    {String(idx + 1).padStart(2, '0')}.
                  </span>
                  <textarea
                    rows={2}
                    value={step.instruction}
                    onChange={(e) =>
                      setSteps((prev) =>
                        prev.map((s, i) =>
                          i === idx ? { ...s, instruction: e.target.value } : s
                        )
                      )
                    }
                    placeholder="Describe this step..."
                    className="flex-1 px-3 py-1.5 text-sm bg-[#FBF8F3] border border-[#E2D9C8] rounded"
                  />
                  <div className="flex items-center gap-2 shrink-0">
                    <div>
                      <label className="block text-[11px] text-[#7B675B]">Timer (min)</label>
                      <input
                        type="number"
                        min={0}
                        value={step.timerMinutes ?? ''}
                        onChange={(e) =>
                          setSteps((prev) =>
                            prev.map((s, i) =>
                              i === idx
                                ? {
                                    ...s,
                                    timerMinutes: e.target.value
                                      ? Number(e.target.value)
                                      : undefined,
                                  }
                                : s
                            )
                          )
                        }
                        placeholder="—"
                        className="w-20 px-2.5 py-1.5 text-sm font-mono bg-[#FBF8F3] border border-[#E2D9C8] rounded tabular-nums"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setSteps((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Remove step"
                      className="p-1.5 text-[#7B675B] hover:text-[#A3442C] mt-4 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Optional Verified Nutrition */}
          <div className="space-y-3 pt-4 border-t border-[#E2D9C8]">
            <label className="flex items-center gap-2 text-sm font-medium text-[#33261F] cursor-pointer">
              <input
                type="checkbox"
                checked={hasVerifiedNutrition}
                onChange={(e) => setHasVerifiedNutrition(e.target.checked)}
              />
              <span>Supply verified nutritional values per serving (otherwise auto-estimated from ingredients)</span>
            </label>

            {hasVerifiedNutrition && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#FFFFFF] border border-[#E2D9C8] p-4 rounded-lg">
                <div>
                  <label className="block text-xs text-[#7B675B] mb-1">Calories (kcal)</label>
                  <input
                    type="number"
                    min={0}
                    value={calories}
                    onChange={(e) => setCalories(Number(e.target.value))}
                    className="w-full px-3 py-1.5 text-sm font-mono bg-[#FBF8F3] border border-[#E2D9C8] rounded tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#7B675B] mb-1">Protein (g)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.1"
                    value={protein}
                    onChange={(e) => setProtein(Number(e.target.value))}
                    className="w-full px-3 py-1.5 text-sm font-mono bg-[#FBF8F3] border border-[#E2D9C8] rounded tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#7B675B] mb-1">Carbs (g)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.1"
                    value={carbs}
                    onChange={(e) => setCarbs(Number(e.target.value))}
                    className="w-full px-3 py-1.5 text-sm font-mono bg-[#FBF8F3] border border-[#E2D9C8] rounded tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#7B675B] mb-1">Fat (g)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.1"
                    value={fat}
                    onChange={(e) => setFat(Number(e.target.value))}
                    className="w-full px-3 py-1.5 text-sm font-mono bg-[#FBF8F3] border border-[#E2D9C8] rounded tabular-nums"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E2D9C8]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-[#59463B] border border-[#E2D9C8] rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-medium bg-[#4A6650] hover:bg-[#38503D] text-[#FBF8F3] rounded-lg cursor-pointer"
            >
              {initialRecipe ? 'Save Changes' : 'Create Recipe'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
