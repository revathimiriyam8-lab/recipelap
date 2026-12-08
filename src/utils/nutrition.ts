import {
  IngredientLibraryItem,
  MacroValues,
  MealPlanEntry,
  Recipe,
} from '../types/kitchen';
import { estimateGramsForIngredient, normalizeIngredientKey } from './units';

/** Indicates whether nutrition values come from verified labels or ingredient estimation. */
export type NutritionSource = 'verified' | 'estimated';

/** Per-ingredient macronutrient breakdown for an estimated recipe. */
export interface IngredientNutritionBreakdown {
  ingredientName: string;
  estimatedGrams: number;
  matched: boolean;
  macros: MacroValues;
}

/** Computed per-serving and total nutrition result for a recipe. */
export interface RecipeNutritionResult {
  perServing: MacroValues;
  totalBatch: MacroValues;
  source: NutritionSource;
  matchedCount: number;
  totalIngredients: number;
  breakdown: IngredientNutritionBreakdown[];
}

/** Finds the best matching ingredient library item by ID or normalized name. */
export function findLibraryMatch(
  name: string,
  ingredientId: string | undefined,
  library: IngredientLibraryItem[]
): IngredientLibraryItem | undefined {
  if (ingredientId) {
    const direct = library.find((item) => item.id === ingredientId);
    if (direct) return direct;
  }
  const target = normalizeIngredientKey(name);
  const exact = library.find((item) => normalizeIngredientKey(item.name) === target);
  if (exact) return exact;

  return library.find((item) => {
    const candidate = normalizeIngredientKey(item.name);
    return target.includes(candidate) || candidate.includes(target);
  });
}

/** Calculates recipe nutrition using verified label data or ingredient-level estimation. */
export function calculateRecipeNutrition(
  recipe: Recipe,
  library: IngredientLibraryItem[],
  targetServings = recipe.servings
): RecipeNutritionResult {
  const safeBaseServings = Math.max(1, recipe.servings);
  const safeTargetServings = Math.max(1, targetServings);
  const scaleFactor = safeTargetServings / safeBaseServings;

  const breakdown: IngredientNutritionBreakdown[] = [];
  let sumCalories = 0;
  let sumProtein = 0;
  let sumCarbs = 0;
  let sumFat = 0;
  let matchedCount = 0;

  for (const ing of recipe.ingredients) {
    const match = findLibraryMatch(ing.name, ing.ingredientId, library);
    const scaledQty = ing.quantity * scaleFactor;

    if (!match) {
      breakdown.push({
        ingredientName: ing.name,
        estimatedGrams: 0,
        matched: false,
        macros: { calories: 0, protein: 0, carbs: 0, fat: 0 },
      });
      continue;
    }

    matchedCount += 1;
    const grams = estimateGramsForIngredient(
      scaledQty,
      ing.unit,
      match.gramsPerDefaultUnit ?? 100,
      match.defaultUnit,
      match.densityGPerMl ?? 1
    );
    const factor = grams / 100;
    const macros: MacroValues = {
      calories: Math.round(match.nutritionPer100g.calories * factor),
      protein: Math.round(match.nutritionPer100g.protein * factor * 10) / 10,
      carbs: Math.round(match.nutritionPer100g.carbs * factor * 10) / 10,
      fat: Math.round(match.nutritionPer100g.fat * factor * 10) / 10,
    };

    sumCalories += macros.calories;
    sumProtein += macros.protein;
    sumCarbs += macros.carbs;
    sumFat += macros.fat;

    breakdown.push({
      ingredientName: ing.name,
      estimatedGrams: Math.round(grams * 10) / 10,
      matched: true,
      macros,
    });
  }

  if (recipe.hasVerifiedNutrition && recipe.verifiedNutrition) {
    const v = recipe.verifiedNutrition;
    return {
      perServing: {
        calories: Math.round(v.calories),
        protein: Math.round(v.protein * 10) / 10,
        carbs: Math.round(v.carbs * 10) / 10,
        fat: Math.round(v.fat * 10) / 10,
      },
      totalBatch: {
        calories: Math.round(v.calories * safeTargetServings),
        protein: Math.round(v.protein * safeTargetServings * 10) / 10,
        carbs: Math.round(v.carbs * safeTargetServings * 10) / 10,
        fat: Math.round(v.fat * safeTargetServings * 10) / 10,
      },
      source: 'verified',
      matchedCount,
      totalIngredients: recipe.ingredients.length,
      breakdown,
    };
  }

  const totalBatch: MacroValues = {
    calories: Math.round(sumCalories),
    protein: Math.round(sumProtein * 10) / 10,
    carbs: Math.round(sumCarbs * 10) / 10,
    fat: Math.round(sumFat * 10) / 10,
  };

  const perServing: MacroValues = {
    calories: Math.round(sumCalories / safeTargetServings),
    protein: Math.round((sumProtein / safeTargetServings) * 10) / 10,
    carbs: Math.round((sumCarbs / safeTargetServings) * 10) / 10,
    fat: Math.round((sumFat / safeTargetServings) * 10) / 10,
  };

  return {
    perServing,
    totalBatch,
    source: 'estimated',
    matchedCount,
    totalIngredients: recipe.ingredients.length,
    breakdown,
  };
}

/** Aggregated macronutrient summary for all meals scheduled on a single date. */
export interface DailyNutritionSummary {
  date: string;
  totals: MacroValues;
  verifiedMealsCount: number;
  estimatedMealsCount: number;
  meals: Array<{
    entry: MealPlanEntry;
    recipe: Recipe;
    macros: MacroValues;
    source: NutritionSource;
  }>;
}

/** Summarizes total daily nutrition across all meal plan entries for a date. */
export function summarizeDailyNutrition(
  date: string,
  mealPlans: MealPlanEntry[],
  recipes: Recipe[],
  library: IngredientLibraryItem[]
): DailyNutritionSummary {
  const dayEntries = mealPlans.filter((entry) => entry.date === date);
  const meals: DailyNutritionSummary['meals'] = [];
  let calories = 0;
  let protein = 0;
  let carbs = 0;
  let fat = 0;
  let verifiedMealsCount = 0;
  let estimatedMealsCount = 0;

  for (const entry of dayEntries) {
    const recipe = recipes.find((r) => r.id === entry.recipeId);
    if (!recipe) continue;

    const result = calculateRecipeNutrition(recipe, library, entry.servings);
    // For daily meal intake, each MealPlanEntry represents 1 serving of that planned meal
    // unless servings > 1 means household portion; we track per-serving intake per meal slot
    // or allow user to inspect per-serving vs full planned batch. Standard meal tracker logs 1 serving per person,
    // wait: if user changes serving size on meal planner, usually it's either household servings or their own portion.
    // Let's use perServing * 1 serving for the individual daily intake, OR let's make it clear:
    // Actually, in meal planner "servings" is how many servings are cooked/planned; let's display per-serving nutrition for daily intake AND note planned servings!
    const mealMacros = result.perServing;
    calories += mealMacros.calories;
    protein += mealMacros.protein;
    carbs += mealMacros.carbs;
    fat += mealMacros.fat;

    if (result.source === 'verified') verifiedMealsCount += 1;
    else estimatedMealsCount += 1;

    meals.push({
      entry,
      recipe,
      macros: mealMacros,
      source: result.source,
    });
  }

  return {
    date,
    totals: {
      calories: Math.round(calories),
      protein: Math.round(protein * 10) / 10,
      carbs: Math.round(carbs * 10) / 10,
      fat: Math.round(fat * 10) / 10,
    },
    verifiedMealsCount,
    estimatedMealsCount,
    meals,
  };
}
