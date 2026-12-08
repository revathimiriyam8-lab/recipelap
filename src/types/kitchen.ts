/** Supported recipe preparation difficulty levels. */
export type DifficultyLevel = 'Easy' | 'Medium' | 'Hard';

/** Built-in recipe collection categories. */
export type BuiltInCategory =
  | 'Breakfast'
  | 'Lunch'
  | 'Dinner'
  | 'Snacks'
  | 'Desserts';

/** Grocery aisle and pantry storage categories. */
export type IngredientCategory =
  | 'Produce'
  | 'Dairy & Eggs'
  | 'Meat & Seafood'
  | 'Pantry & Grains'
  | 'Oils & Condiments'
  | 'Herbs & Spices'
  | 'Bakery'
  | 'Other';

/** Supported mass, volume, and count measurement units. */
export type MeasurementUnit =
  | 'g'
  | 'kg'
  | 'oz'
  | 'lb'
  | 'ml'
  | 'l'
  | 'tsp'
  | 'tbsp'
  | 'cup'
  | 'fl oz'
  | 'whole'
  | 'clove'
  | 'slice'
  | 'sprig'
  | 'can'
  | 'bunch'
  | 'pinch';

export type MealSlot = 'breakfast' | 'lunch' | 'dinner';

/** Macronutrient and caloric values. */
export interface MacroValues {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

/** Single ingredient entry within a recipe. */
export interface RecipeIngredient {
  id: string;
  ingredientId?: string;
  name: string;
  quantity: number;
  unit: MeasurementUnit;
  category: IngredientCategory;
  prepNote?: string;
  substitution?: string;
}

/** Single ordered preparation step with optional timer. */
export interface RecipeStep {
  id: string;
  instruction: string;
  timerMinutes?: number;
}

/** Complete recipe record including ingredients, steps, and nutrition. */
export interface Recipe {
  id: string;
  title: string;
  description: string;
  category: string;
  difficulty: DifficultyLevel;
  prepMinutes: number;
  cookMinutes: number;
  servings: number;
  imageUrl?: string;
  illustrationKey?: 'oats' | 'soup' | 'salad' | 'pasta' | 'bake' | 'bowl';
  isFavorite: boolean;
  ingredients: RecipeIngredient[];
  steps: RecipeStep[];
  hasVerifiedNutrition: boolean;
  verifiedNutrition?: MacroValues; // per serving
  createdAt: string;
  updatedAt: string;
}

export interface IngredientLibraryItem {
  id: string;
  name: string;
  category: IngredientCategory;
  defaultUnit: MeasurementUnit;
  pantryQuantity: number;
  lowStockThreshold: number;
  substitutions: string[];
  /** Approximate grams per 1 defaultUnit (used when unit is count-based or volume) */
  gramsPerDefaultUnit?: number;
  /** Density g per ml if volume-based (defaults to 1.0 if omitted) */
  densityGPerMl?: number;
  /** Nutrition per 100g */
  nutritionPer100g: MacroValues;
}

/** Scheduled meal entry on a specific calendar date and slot. */
export interface MealPlanEntry {
  id: string;
  date: string; // YYYY-MM-DD
  slot: MealSlot;
  recipeId: string;
  servings: number;
}

export interface ReusableMealPlanTemplate {
  id: string;
  name: string;
  description: string;
  /** Relative day index 0 (Monday) through 6 (Sunday) */
  entries: Array<{
    dayOffset: number;
    slot: MealSlot;
    recipeId: string;
    servings: number;
  }>;
  createdAt: string;
}

/** Grocery item in the smart shopping list. */
export interface ShoppingListItem {
  id: string;
  name: string;
  quantity: number;
  unit: MeasurementUnit;
  category: IngredientCategory;
  purchased: boolean;
  isCustom: boolean;
  sourceRecipes: string[];
  ingredientId?: string;
}

/** Daily macronutrient and calorie goals. */
export interface NutritionTargets {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export type ActiveView =
  | 'dashboard'
  | 'recipes'
  | 'planner'
  | 'shopping'
  | 'ingredients'
  | 'calculator'
  | 'nutrition'
  | 'import-export';

export interface KitchenStoreData {
  version: number;
  recipes: Recipe[];
  customCategories: string[];
  ingredients: IngredientLibraryItem[];
  mealPlans: MealPlanEntry[];
  mealPlanTemplates: ReusableMealPlanTemplate[];
  shoppingList: ShoppingListItem[];
  recentlyViewedIds: string[];
  nutritionTargets: NutritionTargets;
}

/** Lightweight summary projection of a recipe for list and card views. */
export type RecipeSummary = Pick<
  Recipe,
  'id' | 'title' | 'category' | 'difficulty' | 'prepMinutes' | 'cookMinutes' | 'servings'
>;
