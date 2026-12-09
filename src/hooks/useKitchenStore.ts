import { useCallback, useEffect, useState } from 'react';
import seedJson from '../data/seedData.json';
import {
  IngredientLibraryItem,
  KitchenStoreData,
  MealPlanEntry,
  MealSlot,
  NutritionTargets,
  Recipe,
  ReusableMealPlanTemplate,
  ShoppingListItem,
} from '../types/kitchen';
import { normalizeIngredientKey, sumCompatibleQuantities } from '../utils/units';

const STORAGE_KEY = 'recipelab_workspace_v1';

/** Formats a Date instance into a local YYYY-MM-DD string. */
export function formatLocalDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Returns the Monday Date for the week containing the given date. */
export function getMondayOfWeek(date: Date): Date {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = copy.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  copy.setDate(copy.getDate() + diff);
  return copy;
}

/** Returns a new Date offset by the specified number of days. */
export function addDays(date: Date, days: number): Date {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  copy.setDate(copy.getDate() + days);
  return copy;
}

function buildInitialSeedState(): KitchenStoreData {
  const base = seedJson as unknown as Omit<
    KitchenStoreData,
    'mealPlans' | 'shoppingList' | 'recentlyViewedIds'
  >;
  const today = new Date();
  const monday = getMondayOfWeek(today);

  const dayStr = (offset: number) => formatLocalDate(addDays(monday, offset));

  const mealPlans: MealPlanEntry[] = [
    { id: 'mp-1', date: dayStr(0), slot: 'breakfast', recipeId: 'rec-shakshuka', servings: 2 },
    { id: 'mp-2', date: dayStr(0), slot: 'lunch', recipeId: 'rec-farro-bowl', servings: 2 },
    { id: 'mp-3', date: dayStr(0), slot: 'dinner', recipeId: 'rec-herb-chicken', servings: 4 },
    { id: 'mp-4', date: dayStr(1), slot: 'breakfast', recipeId: 'rec-overnight-oats', servings: 2 },
    { id: 'mp-5', date: dayStr(1), slot: 'lunch', recipeId: 'rec-tuscan-soup', servings: 2 },
    { id: 'mp-6', date: dayStr(1), slot: 'dinner', recipeId: 'rec-miso-salmon', servings: 2 },
    { id: 'mp-7', date: dayStr(2), slot: 'breakfast', recipeId: 'rec-shakshuka', servings: 3 },
    { id: 'mp-8', date: dayStr(2), slot: 'dinner', recipeId: 'rec-chickpea-flatbread', servings: 4 },
    { id: 'mp-9', date: dayStr(3), slot: 'breakfast', recipeId: 'rec-overnight-oats', servings: 2 },
    { id: 'mp-10', date: dayStr(3), slot: 'lunch', recipeId: 'rec-farro-bowl', servings: 2 },
    { id: 'mp-11', date: dayStr(4), slot: 'dinner', recipeId: 'rec-miso-salmon', servings: 2 },
    { id: 'mp-12', date: dayStr(5), slot: 'lunch', recipeId: 'rec-tuscan-soup', servings: 4 },
    { id: 'mp-13', date: dayStr(6), slot: 'dinner', recipeId: 'rec-herb-chicken', servings: 4 },
  ];

  // Ensure today always has a complete Breakfast / Lunch / Dinner showcase if today is Thu-Sun
  const todayStr = formatLocalDate(today);
  if (!mealPlans.some((m) => m.date === todayStr && m.slot === 'breakfast')) {
    mealPlans.push({
      id: 'mp-today-b',
      date: todayStr,
      slot: 'breakfast',
      recipeId: 'rec-shakshuka',
      servings: 2,
    });
  }
  if (!mealPlans.some((m) => m.date === todayStr && m.slot === 'lunch')) {
    mealPlans.push({
      id: 'mp-today-l',
      date: todayStr,
      slot: 'lunch',
      recipeId: 'rec-farro-bowl',
      servings: 2,
    });
  }
  if (!mealPlans.some((m) => m.date === todayStr && m.slot === 'dinner')) {
    mealPlans.push({
      id: 'mp-today-d',
      date: todayStr,
      slot: 'dinner',
      recipeId: 'rec-miso-salmon',
      servings: 2,
    });
  }

  const shoppingList: ShoppingListItem[] = [
    {
      id: 'shop-seed-1',
      name: 'Crumbled Feta Cheese',
      quantity: 200,
      unit: 'g',
      category: 'Dairy & Eggs',
      purchased: false,
      isCustom: false,
      sourceRecipes: ['Spiced Tomato & Feta Shakshuka'],
      ingredientId: 'ing-feta',
    },
    {
      id: 'shop-seed-2',
      name: 'Fresh Rosemary',
      quantity: 6,
      unit: 'sprig',
      category: 'Herbs & Spices',
      purchased: false,
      isCustom: false,
      sourceRecipes: ['Herb-Roasted Lemon Chicken & Potatoes', 'Tuscan White Bean & Rosemary Soup'],
      ingredientId: 'ing-rosemary',
    },
    {
      id: 'shop-seed-3',
      name: 'Cannellini White Beans',
      quantity: 2,
      unit: 'can',
      category: 'Pantry & Grains',
      purchased: false,
      isCustom: false,
      sourceRecipes: ['Tuscan White Bean & Rosemary Soup'],
      ingredientId: 'ing-cannellini',
    },
    {
      id: 'shop-seed-4',
      name: 'Parchment Paper Rolls',
      quantity: 1,
      unit: 'whole',
      category: 'Other',
      purchased: true,
      isCustom: true,
      sourceRecipes: ['Custom item'],
    },
  ];

  return {
    version: 1,
    recipes: base.recipes,
    customCategories: base.customCategories ?? [],
    ingredients: base.ingredients,
    mealPlans,
    mealPlanTemplates: base.mealPlanTemplates ?? [],
    shoppingList,
    recentlyViewedIds: ['rec-herb-chicken', 'rec-shakshuka', 'rec-almond-cake'],
    nutritionTargets: base.nutritionTargets ?? {
      calories: 2100,
      protein: 115,
      carbs: 230,
      fat: 70,
    },
  };
}

function loadFromStorage(): KitchenStoreData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return buildInitialSeedState();
    const parsed = JSON.parse(raw) as KitchenStoreData;
    if (!parsed || !Array.isArray(parsed.recipes)) {
      return buildInitialSeedState();
    }
    return parsed;
  } catch {
    return buildInitialSeedState();
  }
}

/** Central persisted state store hook for RecipeLab recipes, planner, pantry, and shopping list. */
export function useKitchenStore() {
  const [data, setData] = useState<KitchenStoreData>(() => loadFromStorage());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (err) {
      console.error('Failed to save RecipeLab state to localStorage:', err);
    }
  }, [data]);

  const recordRecipeView = useCallback((recipeId: string) => {
    setData((prev) => {
      const next = [recipeId, ...prev.recentlyViewedIds.filter((id) => id !== recipeId)].slice(
        0,
        8
      );
      return { ...prev, recentlyViewedIds: next };
    });
  }, []);

  const toggleFavorite = useCallback((recipeId: string) => {
    setData((prev) => ({
      ...prev,
      recipes: prev.recipes.map((r) =>
        r.id === recipeId ? { ...r, isFavorite: !r.isFavorite } : r
      ),
    }));
  }, []);

  const upsertRecipe = useCallback((recipe: Recipe) => {
    setData((prev) => {
      const exists = prev.recipes.some((r) => r.id === recipe.id);
      const recipes = exists
        ? prev.recipes.map((r) => (r.id === recipe.id ? recipe : r))
        : [recipe, ...prev.recipes];
      return { ...prev, recipes };
    });
  }, []);

  /** Removes a recipe and cleans up associated meal plans and history. */
  const deleteRecipe = useCallback((recipeId: string) => {
    setData((prev) => ({
      ...prev,
      recipes: prev.recipes.filter((r) => r.id !== recipeId),
      mealPlans: prev.mealPlans.filter((m) => m.recipeId !== recipeId),
      recentlyViewedIds: prev.recentlyViewedIds.filter((id) => id !== recipeId),
    }));
  }, []);

  /** Registers a new custom recipe category if not already present. */
  const addCustomCategory = useCallback((name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setData((prev) => {
      if (prev.customCategories.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
        return prev;
      }
      return { ...prev, customCategories: [...prev.customCategories, trimmed] };
    });
  }, []);

  const removeCustomCategory = useCallback((name: string) => {
    setData((prev) => ({
      ...prev,
      customCategories: prev.customCategories.filter((c) => c !== name),
    }));
  }, []);

  const upsertIngredient = useCallback((item: IngredientLibraryItem) => {
    setData((prev) => {
      const exists = prev.ingredients.some((i) => i.id === item.id);
      const ingredients = exists
        ? prev.ingredients.map((i) => (i.id === item.id ? item : i))
        : [item, ...prev.ingredients];
      return { ...prev, ingredients };
    });
  }, []);

  const adjustPantryStock = useCallback((ingredientId: string, delta: number) => {
    setData((prev) => ({
      ...prev,
      ingredients: prev.ingredients.map((i) =>
        i.id === ingredientId
          ? { ...i, pantryQuantity: Math.max(0, Math.round((i.pantryQuantity + delta) * 100) / 100) }
          : i
      ),
    }));
  }, []);

  const deleteIngredient = useCallback((ingredientId: string) => {
    setData((prev) => ({
      ...prev,
      ingredients: prev.ingredients.filter((i) => i.id !== ingredientId),
    }));
  }, []);

  /** Assigns a recipe to a specific date and meal slot. */
  const assignMealPlan = useCallback(
    (date: string, slot: MealSlot, recipeId: string, servings: number) => {
      setData((prev) => {
        const existingIndex = prev.mealPlans.findIndex(
          (m) => m.date === date && m.slot === slot
        );
        const newEntry: MealPlanEntry = {
          id: existingIndex >= 0 ? prev.mealPlans[existingIndex].id : `mp-${Date.now()}`,
          date,
          slot,
          recipeId,
          servings: Math.max(1, servings),
        };
        const mealPlans =
          existingIndex >= 0
            ? prev.mealPlans.map((m, idx) => (idx === existingIndex ? newEntry : m))
            : [...prev.mealPlans, newEntry];
        return { ...prev, mealPlans };
      });
    },
    []
  );

  const updateMealPlanServings = useCallback((entryId: string, servings: number) => {
    setData((prev) => ({
      ...prev,
      mealPlans: prev.mealPlans.map((m) =>
        m.id === entryId ? { ...m, servings: Math.max(1, servings) } : m
      ),
    }));
  }, []);

  const removeMealPlanEntry = useCallback((entryId: string) => {
    setData((prev) => ({
      ...prev,
      mealPlans: prev.mealPlans.filter((m) => m.id !== entryId),
    }));
  }, []);

  const saveWeekAsTemplate = useCallback(
    (weekStartMonday: Date, name: string, description: string) => {
      setData((prev) => {
        const entries: ReusableMealPlanTemplate['entries'] = [];
        for (let offset = 0; offset < 7; offset++) {
          const dStr = formatLocalDate(addDays(weekStartMonday, offset));
          const dayMeals = prev.mealPlans.filter((m) => m.date === dStr);
          for (const meal of dayMeals) {
            entries.push({
              dayOffset: offset,
              slot: meal.slot,
              recipeId: meal.recipeId,
              servings: meal.servings,
            });
          }
        }
        const template: ReusableMealPlanTemplate = {
          id: `tpl-${Date.now()}`,
          name: name.trim() || 'Saved Weekly Plan',
          description: description.trim() || `${entries.length} scheduled meals`,
          entries,
          createdAt: new Date().toISOString(),
        };
        return {
          ...prev,
          mealPlanTemplates: [template, ...prev.mealPlanTemplates],
        };
      });
    },
    []
  );

  const applyTemplateToWeek = useCallback(
    (templateId: string, weekStartMonday: Date) => {
      setData((prev) => {
        const template = prev.mealPlanTemplates.find((t) => t.id === templateId);
        if (!template) return prev;

        const targetDates = new Set<string>();
        for (let i = 0; i < 7; i++) {
          targetDates.add(formatLocalDate(addDays(weekStartMonday, i)));
        }

        const remainingPlans = prev.mealPlans.filter((m) => !targetDates.has(m.date));
        const appliedPlans: MealPlanEntry[] = template.entries
          .filter((e) => prev.recipes.some((r) => r.id === e.recipeId))
          .map((e, idx) => ({
            id: `mp-tpl-${Date.now()}-${idx}`,
            date: formatLocalDate(addDays(weekStartMonday, e.dayOffset)),
            slot: e.slot,
            recipeId: e.recipeId,
            servings: e.servings,
          }));

        return {
          ...prev,
          mealPlans: [...remainingPlans, ...appliedPlans],
        };
      });
    },
    []
  );

  const deleteMealPlanTemplate = useCallback((templateId: string) => {
    setData((prev) => ({
      ...prev,
      mealPlanTemplates: prev.mealPlanTemplates.filter((t) => t.id !== templateId),
    }));
  }, []);

  const generateShoppingListForRange = useCallback(
    (startDate: string, endDate: string, deductPantry: boolean, preserveCustom = true) => {
      setData((prev) => {
        const matchingMeals = prev.mealPlans.filter(
          (m) => m.date >= startDate && m.date <= endDate
        );

        const combined: ShoppingListItem[] = [];

        for (const meal of matchingMeals) {
          const recipe = prev.recipes.find((r) => r.id === meal.recipeId);
          if (!recipe) continue;

          const scaleFactor = meal.servings / Math.max(1, recipe.servings);

          for (const ing of recipe.ingredients) {
            const scaledQty = ing.quantity * scaleFactor;
            const key = normalizeIngredientKey(ing.name);

            const existingIdx = combined.findIndex((c) => {
              if (normalizeIngredientKey(c.name) !== key) return false;
              return sumCompatibleQuantities(c.quantity, c.unit, scaledQty, ing.unit) !== null;
            });

            if (existingIdx >= 0) {
              const current = combined[existingIdx];
              const merged = sumCompatibleQuantities(
                current.quantity,
                current.unit,
                scaledQty,
                ing.unit
              );
              if (merged) {
                combined[existingIdx] = {
                  ...current,
                  quantity: Math.round(merged.quantity * 100) / 100,
                  unit: merged.unit,
                  sourceRecipes: current.sourceRecipes.includes(recipe.title)
                    ? current.sourceRecipes
                    : [...current.sourceRecipes, recipe.title],
                };
              }
            } else {
              combined.push({
                id: `shop-${Date.now()}-${combined.length}-${Math.random().toString(36).slice(2, 5)}`,
                name: ing.name,
                quantity: Math.round(scaledQty * 100) / 100,
                unit: ing.unit,
                category: ing.category,
                purchased: false,
                isCustom: false,
                sourceRecipes: [recipe.title],
                ingredientId: ing.ingredientId,
              });
            }
          }
        }

        const adjusted = deductPantry
          ? combined
              .map((item) => {
                const lib = prev.ingredients.find(
                  (i) =>
                    (item.ingredientId && i.id === item.ingredientId) ||
                    normalizeIngredientKey(i.name) === normalizeIngredientKey(item.name)
                );
                if (!lib || lib.pantryQuantity <= 0) return item;
                const diff = sumCompatibleQuantities(
                  item.quantity,
                  item.unit,
                  -lib.pantryQuantity,
                  lib.defaultUnit
                );
                if (!diff) return item;
                if (diff.quantity <= 0.01) return null;
                return {
                  ...item,
                  quantity: Math.round(diff.quantity * 100) / 100,
                  unit: diff.unit,
                };
              })
              .filter((item): item is ShoppingListItem => item !== null)
          : combined;

        const customItems = preserveCustom
          ? prev.shoppingList.filter((i) => i.isCustom)
          : [];

        return {
          ...prev,
          shoppingList: [...adjusted, ...customItems],
        };
      });
    },
    []
  );

  /** Toggles purchased state for a shopping list item and optionally restocks pantry. */
  const toggleShoppingItem = useCallback((itemId: string, restockPantry = false) => {
    setData((prev) => {
      const target = prev.shoppingList.find((i) => i.id === itemId);
      if (!target) return prev;
      const nextPurchased = !target.purchased;

      let nextIngredients = prev.ingredients;
      if (restockPantry && nextPurchased && !target.isCustom) {
        nextIngredients = prev.ingredients.map((lib) => {
          const matches =
            (target.ingredientId && lib.id === target.ingredientId) ||
            normalizeIngredientKey(lib.name) === normalizeIngredientKey(target.name);
          if (!matches) return lib;
          const summed = sumCompatibleQuantities(
            lib.pantryQuantity,
            lib.defaultUnit,
            target.quantity,
            target.unit
          );
          if (!summed) return lib;
          // Keep in lib's default unit if same, else add directly
          return {
            ...lib,
            pantryQuantity:
              summed.unit === lib.defaultUnit
                ? Math.round(summed.quantity * 100) / 100
                : Math.round((lib.pantryQuantity + target.quantity) * 100) / 100,
          };
        });
      }

      return {
        ...prev,
        ingredients: nextIngredients,
        shoppingList: prev.shoppingList.map((i) =>
          i.id === itemId ? { ...i, purchased: nextPurchased } : i
        ),
      };
    });
  }, []);

  /** Adds or merges a custom item into the shopping list. */
  const addShoppingItem = useCallback((item: Omit<ShoppingListItem, 'id'>) => {
    setData((prev) => {
      const key = normalizeIngredientKey(item.name);
      const existingIdx = prev.shoppingList.findIndex(
        (i) =>
          !i.purchased &&
          normalizeIngredientKey(i.name) === key &&
          sumCompatibleQuantities(i.quantity, i.unit, item.quantity, item.unit) !== null
      );
      if (existingIdx >= 0) {
        const current = prev.shoppingList[existingIdx];
        const merged = sumCompatibleQuantities(
          current.quantity,
          current.unit,
          item.quantity,
          item.unit
        );
        if (merged) {
          return {
            ...prev,
            shoppingList: prev.shoppingList.map((entry, idx) =>
              idx === existingIdx
                ? {
                    ...entry,
                    quantity: Math.round(merged.quantity * 100) / 100,
                    unit: merged.unit,
                  }
                : entry
            ),
          };
        }
      }
      return {
        ...prev,
        shoppingList: [
          ...prev.shoppingList,
          { ...item, id: `shop-cust-${Date.now()}-${Math.random().toString(36).slice(2, 5)}` },
        ],
      };
    });
  }, []);

  const removeShoppingItem = useCallback((itemId: string) => {
    setData((prev) => ({
      ...prev,
      shoppingList: prev.shoppingList.filter((i) => i.id !== itemId),
    }));
  }, []);

  const clearPurchasedShoppingItems = useCallback(() => {
    setData((prev) => ({
      ...prev,
      shoppingList: prev.shoppingList.filter((i) => !i.purchased),
    }));
  }, []);

  const updateNutritionTargets = useCallback((targets: NutritionTargets) => {
    setData((prev) => ({ ...prev, nutritionTargets: targets }));
  }, []);

  const importRecipesBatch = useCallback((newRecipes: Recipe[]) => {
    setData((prev) => {
      const newCategories = [...prev.customCategories];
      const builtIn = new Set(['Breakfast', 'Lunch', 'Dinner', 'Snacks', 'Desserts']);
      for (const r of newRecipes) {
        if (!builtIn.has(r.category) && !newCategories.includes(r.category)) {
          newCategories.push(r.category);
        }
      }
      return {
        ...prev,
        recipes: [...newRecipes, ...prev.recipes],
        customCategories: newCategories,
      };
    });
  }, []);

  const restoreSnapshot = useCallback((snapshot: KitchenStoreData) => {
    setData(snapshot);
  }, []);

  const resetToSampleData = useCallback(() => {
    setData(buildInitialSeedState());
  }, []);

  return {
    data,
    recordRecipeView,
    toggleFavorite,
    upsertRecipe,
    deleteRecipe,
    addCustomCategory,
    removeCustomCategory,
    upsertIngredient,
    adjustPantryStock,
    deleteIngredient,
    assignMealPlan,
    updateMealPlanServings,
    removeMealPlanEntry,
    saveWeekAsTemplate,
    applyTemplateToWeek,
    deleteMealPlanTemplate,
    generateShoppingListForRange,
    toggleShoppingItem,
    addShoppingItem,
    removeShoppingItem,
    clearPurchasedShoppingItems,
    updateNutritionTargets,
    importRecipesBatch,
    restoreSnapshot,
    resetToSampleData,
  };
}
