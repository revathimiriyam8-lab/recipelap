import {
  DifficultyLevel,
  IngredientCategory,
  KitchenStoreData,
  MeasurementUnit,
  Recipe,
  ShoppingListItem,
} from '../types/kitchen';
import { ALL_UNITS, INGREDIENT_CATEGORIES } from './units';

/** Triggers a browser file download for generated text/CSV/JSON content. */
export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function escapeCsvCell(value: string | number | boolean | undefined): string {
  const str = value === undefined ? '' : String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/** Serializes an array of recipes into an RFC-4180 compatible CSV string. */
export function recipesToCsv(recipes: Recipe[]): string {
  const headers = [
    'title',
    'description',
    'category',
    'difficulty',
    'prepMinutes',
    'cookMinutes',
    'servings',
    'isFavorite',
    'ingredients',
    'steps',
    'hasVerifiedNutrition',
    'calories',
    'protein',
    'carbs',
    'fat',
  ];

  const rows = recipes.map((r) => {
    const ingStr = r.ingredients
      .map((i) => `${i.quantity}|${i.unit}|${i.name}|${i.category}|${i.prepNote ?? ''}`)
      .join('; ');
    const stepsStr = r.steps
      .map((s) => (s.timerMinutes ? `${s.instruction} [timer:${s.timerMinutes}]` : s.instruction))
      .join(' | ');
    return [
      r.title,
      r.description,
      r.category,
      r.difficulty,
      r.prepMinutes,
      r.cookMinutes,
      r.servings,
      r.isFavorite,
      ingStr,
      stepsStr,
      r.hasVerifiedNutrition,
      r.verifiedNutrition?.calories ?? '',
      r.verifiedNutrition?.protein ?? '',
      r.verifiedNutrition?.carbs ?? '',
      r.verifiedNutrition?.fat ?? '',
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return [headers.join(','), ...rows].join('\n');
}

/** Serializes shopping list items into a CSV export string. */
export function shoppingListToCsv(items: ShoppingListItem[]): string {
  const headers = ['category', 'item', 'quantity', 'unit', 'purchased', 'sourceRecipes'];
  const rows = items.map((item) =>
    [
      item.category,
      item.name,
      item.quantity,
      item.unit,
      item.purchased ? 'Yes' : 'No',
      item.sourceRecipes.join('; '),
    ]
      .map(escapeCsvCell)
      .join(',')
  );
  return [headers.join(','), ...rows].join('\n');
}

/** Formats shopping list items grouped by aisle category as plain text. */
export function shoppingListToPlainText(items: ShoppingListItem[]): string {
  const grouped = new Map<string, ShoppingListItem[]>();
  for (const item of items) {
    const list = grouped.get(item.category) ?? [];
    list.push(item);
    grouped.set(item.category, list);
  }

  const lines: string[] = ['RecipeLab Shopping List', '=======================', ''];
  for (const [category, catItems] of grouped.entries()) {
    lines.push(category.toUpperCase());
    for (const item of catItems) {
      const box = item.purchased ? '[x]' : '[ ]';
      lines.push(`  ${box} ${item.quantity} ${item.unit} ${item.name}`);
    }
    lines.push('');
  }
  return lines.join('\n');
}

function parseCsvLines(text: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const next = text[i + 1];

    if (char === '"') {
      if (inQuotes && next === '"') {
        currentCell += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      currentRow.push(currentCell.trim());
      currentCell = '';
    } else if ((char === '\n' || char === '\r') && !inQuotes) {
      if (char === '\r' && next === '\n') i += 1;
      currentRow.push(currentCell.trim());
      if (currentRow.some((c) => c.length > 0)) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentCell = '';
    } else {
      currentCell += char;
    }
  }
  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(currentCell.trim());
    if (currentRow.some((c) => c.length > 0)) rows.push(currentRow);
  }
  return rows;
}

function sanitizeUnit(raw: string | undefined): MeasurementUnit {
  if (!raw) return 'whole';
  const cleaned = raw.trim().toLowerCase();
  if (ALL_UNITS.includes(cleaned as MeasurementUnit)) {
    return cleaned as MeasurementUnit;
  }
  if (cleaned === 'grams' || cleaned === 'gram') return 'g';
  if (cleaned === 'cups') return 'cup';
  if (cleaned === 'tablespoon' || cleaned === 'tablespoons') return 'tbsp';
  if (cleaned === 'teaspoon' || cleaned === 'teaspoons') return 'tsp';
  if (cleaned === 'cloves') return 'clove';
  if (cleaned === 'slices') return 'slice';
  if (cleaned === 'cans') return 'can';
  return 'whole';
}

function sanitizeCategory(raw: string | undefined): IngredientCategory {
  if (!raw) return 'Other';
  const match = INGREDIENT_CATEGORIES.find(
    (c) => c.toLowerCase() === raw.trim().toLowerCase()
  );
  return match ?? 'Other';
}

function sanitizeDifficulty(raw: string | undefined): DifficultyLevel {
  if (!raw) return 'Medium';
  const lower = raw.trim().toLowerCase();
  if (lower === 'easy') return 'Easy';
  if (lower === 'hard') return 'Hard';
  return 'Medium';
}

/** Parses and validates recipe records from raw JSON input. */
export function parseRecipesFromJson(rawJson: string): {
  recipes: Recipe[];
  errors: string[];
} {
  const errors: string[] = [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { recipes: [], errors: ['Invalid JSON syntax. Please verify brackets and quotes.'] };
  }

  const list: unknown[] = Array.isArray(parsed)
    ? parsed
    : typeof parsed === 'object' && parsed !== null && 'recipes' in parsed && Array.isArray((parsed as { recipes: unknown[] }).recipes)
      ? (parsed as { recipes: unknown[] }).recipes
      : [parsed];

  const recipes: Recipe[] = [];
  const now = new Date().toISOString();

  list.forEach((item, idx) => {
    if (!item || typeof item !== 'object') {
      errors.push(`Entry #${idx + 1} is not a valid recipe object.`);
      return;
    }
    const obj = item as Record<string, unknown>;
    const title = typeof obj.title === 'string' ? obj.title.trim() : '';
    if (!title) {
      errors.push(`Entry #${idx + 1} is missing a recipe "title".`);
      return;
    }

    const rawIngredients = Array.isArray(obj.ingredients) ? obj.ingredients : [];
    const ingredients = rawIngredients.map((ing, iIdx) => {
      if (typeof ing === 'string') {
        return {
          id: `imp-ing-${Date.now()}-${idx}-${iIdx}`,
          name: ing,
          quantity: 1,
          unit: 'whole' as MeasurementUnit,
          category: 'Other' as IngredientCategory,
        };
      }
      const ingObj = (ing ?? {}) as Record<string, unknown>;
      return {
        id:
          typeof ingObj.id === 'string'
            ? ingObj.id
            : `imp-ing-${Date.now()}-${idx}-${iIdx}`,
        ingredientId: typeof ingObj.ingredientId === 'string' ? ingObj.ingredientId : undefined,
        name: typeof ingObj.name === 'string' ? ingObj.name : 'Ingredient',
        quantity: Number(ingObj.quantity) > 0 ? Number(ingObj.quantity) : 1,
        unit: sanitizeUnit(typeof ingObj.unit === 'string' ? ingObj.unit : undefined),
        category: sanitizeCategory(
          typeof ingObj.category === 'string' ? ingObj.category : undefined
        ),
        prepNote: typeof ingObj.prepNote === 'string' ? ingObj.prepNote : undefined,
        substitution: typeof ingObj.substitution === 'string' ? ingObj.substitution : undefined,
      };
    });

    const rawSteps = Array.isArray(obj.steps) ? obj.steps : [];
    const steps = rawSteps.map((step, sIdx) => {
      if (typeof step === 'string') {
        return {
          id: `imp-step-${Date.now()}-${idx}-${sIdx}`,
          instruction: step,
        };
      }
      const stepObj = (step ?? {}) as Record<string, unknown>;
      return {
        id:
          typeof stepObj.id === 'string'
            ? stepObj.id
            : `imp-step-${Date.now()}-${idx}-${sIdx}`,
        instruction:
          typeof stepObj.instruction === 'string' ? stepObj.instruction : 'Continue preparation.',
        timerMinutes:
          Number(stepObj.timerMinutes) > 0 ? Number(stepObj.timerMinutes) : undefined,
      };
    });

    const hasVerified = Boolean(obj.hasVerifiedNutrition && obj.verifiedNutrition);
    const vn = (obj.verifiedNutrition ?? {}) as Record<string, unknown>;

    recipes.push({
      id: `imp-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      title,
      description:
        typeof obj.description === 'string' ? obj.description : 'Imported recipe.',
      category:
        typeof obj.category === 'string' && obj.category.trim()
          ? obj.category.trim()
          : 'Dinner',
      difficulty: sanitizeDifficulty(
        typeof obj.difficulty === 'string' ? obj.difficulty : undefined
      ),
      prepMinutes: Number(obj.prepMinutes) >= 0 ? Number(obj.prepMinutes) : 15,
      cookMinutes: Number(obj.cookMinutes) >= 0 ? Number(obj.cookMinutes) : 20,
      servings: Number(obj.servings) >= 1 ? Number(obj.servings) : 4,
      imageUrl: typeof obj.imageUrl === 'string' ? obj.imageUrl : undefined,
      illustrationKey: 'bowl',
      isFavorite: Boolean(obj.isFavorite),
      ingredients:
        ingredients.length > 0
          ? ingredients
          : [
              {
                id: `imp-ing-${Date.now()}-${idx}-0`,
                name: 'Seasoning to taste',
                quantity: 1,
                unit: 'pinch',
                category: 'Herbs & Spices',
              },
            ],
      steps:
        steps.length > 0
          ? steps
          : [
              {
                id: `imp-step-${Date.now()}-${idx}-0`,
                instruction: 'Prepare and combine all ingredients according to taste.',
              },
            ],
      hasVerifiedNutrition: hasVerified,
      verifiedNutrition: hasVerified
        ? {
            calories: Number(vn.calories) || 0,
            protein: Number(vn.protein) || 0,
            carbs: Number(vn.carbs) || 0,
            fat: Number(vn.fat) || 0,
          }
        : undefined,
      createdAt: now,
      updatedAt: now,
    });
  });

  return { recipes, errors };
}

/** Parses and normalizes recipe rows from CSV text input. */
export function parseRecipesFromCsv(rawCsv: string): {
  recipes: Recipe[];
  errors: string[];
} {
  const rows = parseCsvLines(rawCsv);
  if (rows.length < 2) {
    return {
      recipes: [],
      errors: ['CSV must include a header row and at least one recipe row.'],
    };
  }

  const headers = rows[0].map((h) => h.trim().toLowerCase());
  const titleIdx = headers.indexOf('title');
  if (titleIdx === -1) {
    return { recipes: [], errors: ['CSV is missing a required "title" column.'] };
  }

  const getCol = (row: string[], name: string): string => {
    const idx = headers.indexOf(name.toLowerCase());
    return idx >= 0 && idx < row.length ? row[idx] : '';
  };

  const recipes: Recipe[] = [];
  const errors: string[] = [];
  const now = new Date().toISOString();

  rows.slice(1).forEach((row, idx) => {
    const title = getCol(row, 'title').trim();
    if (!title) {
      errors.push(`Row ${idx + 2} skipped: missing title.`);
      return;
    }

    const rawIngs = getCol(row, 'ingredients');
    const ingredients = rawIngs
      ? rawIngs.split(';').map((chunk, iIdx) => {
          const parts = chunk.split('|').map((p) => p.trim());
          if (parts.length >= 3) {
            return {
              id: `csv-ing-${Date.now()}-${idx}-${iIdx}`,
              quantity: Number(parts[0]) > 0 ? Number(parts[0]) : 1,
              unit: sanitizeUnit(parts[1]),
              name: parts[2] || 'Ingredient',
              category: sanitizeCategory(parts[3]),
              prepNote: parts[4] || undefined,
            };
          }
          return {
            id: `csv-ing-${Date.now()}-${idx}-${iIdx}`,
            quantity: 1,
            unit: 'whole' as MeasurementUnit,
            name: chunk.trim(),
            category: 'Other' as IngredientCategory,
          };
        })
      : [];

    const rawSteps = getCol(row, 'steps');
    const steps = rawSteps
      ? rawSteps.split('|').map((s, sIdx) => {
          const timerMatch = s.match(/\[timer:(\d+)\]/i);
          const instruction = s.replace(/\[timer:\d+\]/gi, '').trim();
          return {
            id: `csv-step-${Date.now()}-${idx}-${sIdx}`,
            instruction: instruction || 'Continue step.',
            timerMinutes: timerMatch ? Number(timerMatch[1]) : undefined,
          };
        })
      : [];

    const cal = Number(getCol(row, 'calories'));
    const pro = Number(getCol(row, 'protein'));
    const carb = Number(getCol(row, 'carbs'));
    const fat = Number(getCol(row, 'fat'));
    const hasVerified =
      getCol(row, 'hasverifiednutrition').toLowerCase() === 'true' ||
      (cal > 0 && (pro > 0 || carb > 0 || fat > 0));

    recipes.push({
      id: `csv-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      title,
      description: getCol(row, 'description') || 'Imported from CSV.',
      category: getCol(row, 'category') || 'Dinner',
      difficulty: sanitizeDifficulty(getCol(row, 'difficulty')),
      prepMinutes: Number(getCol(row, 'prepminutes')) || 15,
      cookMinutes: Number(getCol(row, 'cookminutes')) || 20,
      servings: Number(getCol(row, 'servings')) || 4,
      illustrationKey: 'bowl',
      isFavorite: getCol(row, 'isfavorite').toLowerCase() === 'true',
      ingredients:
        ingredients.length > 0
          ? ingredients
          : [
              {
                id: `csv-ing-${Date.now()}-${idx}-0`,
                name: 'Main ingredient',
                quantity: 1,
                unit: 'whole',
                category: 'Other',
              },
            ],
      steps:
        steps.length > 0
          ? steps
          : [
              {
                id: `csv-step-${Date.now()}-${idx}-0`,
                instruction: 'Follow preparation instructions.',
              },
            ],
      hasVerifiedNutrition: hasVerified,
      verifiedNutrition: hasVerified
        ? { calories: cal || 0, protein: pro || 0, carbs: carb || 0, fat: fat || 0 }
        : undefined,
      createdAt: now,
      updatedAt: now,
    });
  });

  return { recipes, errors };
}

/** Validates a full RecipeLab JSON backup snapshot before restoring. */
export function validateBackupSnapshot(rawJson: string): {
  data: KitchenStoreData | null;
  error: string | null;
} {
  try {
    const parsed = JSON.parse(rawJson) as Partial<KitchenStoreData>;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !Array.isArray(parsed.recipes) ||
      !Array.isArray(parsed.ingredients) ||
      !Array.isArray(parsed.mealPlans)
    ) {
      return {
        data: null,
        error: 'Backup file does not match RecipeLab backup schema (missing recipes, ingredients, or mealPlans).',
      };
    }
    return {
      data: {
        version: parsed.version ?? 1,
        recipes: parsed.recipes,
        customCategories: Array.isArray(parsed.customCategories) ? parsed.customCategories : [],
        ingredients: parsed.ingredients,
        mealPlans: parsed.mealPlans,
        mealPlanTemplates: Array.isArray(parsed.mealPlanTemplates) ? parsed.mealPlanTemplates : [],
        shoppingList: Array.isArray(parsed.shoppingList) ? parsed.shoppingList : [],
        recentlyViewedIds: Array.isArray(parsed.recentlyViewedIds) ? parsed.recentlyViewedIds : [],
        nutritionTargets: parsed.nutritionTargets ?? {
          calories: 2100,
          protein: 115,
          carbs: 230,
          fat: 70,
        },
      },
      error: null,
    };
  } catch {
    return { data: null, error: 'Unable to parse backup JSON file.' };
  }
}
