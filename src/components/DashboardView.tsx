/** @module DashboardView */
import React from 'react';
import {
  ArrowRight,
  CalendarDays,
  ChefHat,
  Heart,
  Package,
  ShoppingBasket,
} from 'lucide-react';
import {
  ActiveView,
  IngredientLibraryItem,
  MealPlanEntry,
  MealSlot,
  Recipe,
  ShoppingListItem,
} from '../types/kitchen';
import { addDays, formatLocalDate, getMondayOfWeek } from '../hooks/useKitchenStore';
import { summarizeDailyNutrition } from '../utils/nutrition';
import { formatQuantity } from '../utils/units';
import { RecipeArtwork } from './RecipeArtwork';

/** Props for the culinary workspace overview dashboard. */
interface DashboardViewProps {
  recipes: Recipe[];
  ingredients: IngredientLibraryItem[];
  mealPlans: MealPlanEntry[];
  shoppingList: ShoppingListItem[];
  recentlyViewedIds: string[];
  onNavigate: (view: ActiveView) => void;
  onOpenRecipe: (recipe: Recipe) => void;
  onStartCooking: (recipe: Recipe, servings?: number) => void;
  onToggleFavorite: (recipeId: string) => void;
}

const SLOT_LABELS: Record<MealSlot, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Dinner',
};

/** Main dashboard showing today's meals, pantry alerts, and recent recipes. */
export const DashboardView: React.FC<DashboardViewProps> = ({
  recipes,
  ingredients,
  mealPlans,
  shoppingList,
  recentlyViewedIds,
  onNavigate,
  onOpenRecipe,
  onStartCooking,
  onToggleFavorite,
}) => {
  const today = new Date();
  const todayStr = formatLocalDate(today);
  const monday = getMondayOfWeek(today);

  const favoriteRecipes = recipes.filter((r) => r.isFavorite).slice(0, 4);
  const recentRecipes = recentlyViewedIds
    .map((id) => recipes.find((r) => r.id === id))
    .filter((r): r is Recipe => Boolean(r))
    .slice(0, 4);

  const todayMeals = (['breakfast', 'lunch', 'dinner'] as MealSlot[]).map((slot) => {
    const entry = mealPlans.find((m) => m.date === todayStr && m.slot === slot);
    const recipe = entry ? recipes.find((r) => r.id === entry.recipeId) : undefined;
    return { slot, entry, recipe };
  });

  const todayNutrition = summarizeDailyNutrition(todayStr, mealPlans, recipes, ingredients);

  const weekDays = Array.from({ length: 7 }, (_, idx) => {
    const d = addDays(monday, idx);
    const dStr = formatLocalDate(d);
    const entries = mealPlans.filter((m) => m.date === dStr);
    const summary = summarizeDailyNutrition(dStr, mealPlans, recipes, ingredients);
    return {
      date: d,
      dateStr: dStr,
      dayLabel: d.toLocaleDateString('en-US', { weekday: 'short' }),
      dayNum: d.getDate(),
      isToday: dStr === todayStr,
      entries,
      calories: summary.totals.calories,
    };
  });

  const remainingShopping = shoppingList.filter((i) => !i.purchased);
  const purchasedCount = shoppingList.length - remainingShopping.length;
  const lowStockItems = ingredients.filter((i) => i.pantryQuantity <= i.lowStockThreshold);

  // Render dashboard summary cards and weekly snapshot
  return (
    <div className="flex-1 flex flex-col w-full divide-y divide-[#E2D9C8]">
      {/* Today's Kitchen Hero Strip */}
      <section className="w-full bg-[#FFFFFF] p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#E2D9C8]">
          <div>
            <p className="text-sm text-[#7B675B]">
              {today.toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
              })}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#33261F] mt-1 text-balance">
              Today&rsquo;s Meals &amp; Kitchen Overview
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-sm">
            <div>
              <span className="text-[#7B675B]">Planned intake</span>
              <p className="font-mono font-semibold text-[#33261F] tabular-nums">
                {todayNutrition.totals.calories} kcal
              </p>
            </div>
            <div>
              <span className="text-[#7B675B]">Shopping pending</span>
              <p className="font-mono font-semibold text-[#33261F] tabular-nums">
                {remainingShopping.length} items
              </p>
            </div>
            <div>
              <span className="text-[#7B675B]">Low pantry stock</span>
              <p className="font-mono font-semibold text-[#A3442C] tabular-nums">
                {lowStockItems.length} items
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-5">
          {todayMeals.map(({ slot, entry, recipe }) => (
            <div
              key={slot}
              className="flex flex-col justify-between bg-[#FBF8F3] border border-[#E2D9C8] rounded-lg p-5"
            >
              <div>
                <div className="flex items-center justify-between text-xs text-[#7B675B] mb-2">
                  <span className="font-semibold text-[#4A6650]">{SLOT_LABELS[slot]}</span>
                  {entry && (
                    <span className="font-mono tabular-nums">{entry.servings} servings</span>
                  )}
                </div>

                {recipe && entry ? (
                  <>
                    <button
                      onClick={() => onOpenRecipe(recipe)}
                      className="text-left font-display text-lg font-semibold text-[#33261F] hover:text-[#4A6650] transition-colors cursor-pointer"
                    >
                      {recipe.title}
                    </button>
                    <p className="text-xs text-[#7B675B] mt-1.5 tabular-nums">
                      {recipe.prepMinutes + recipe.cookMinutes} min · {recipe.difficulty}
                    </p>
                  </>
                ) : (
                  <p className="text-sm text-[#7B675B] py-2">No meal scheduled for {SLOT_LABELS[slot].toLowerCase()}.</p>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-[#E2D9C8] flex items-center justify-between">
                {recipe && entry ? (
                  <>
                    <button
                      onClick={() => onStartCooking(recipe, entry.servings)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#BF553A] hover:text-[#A3442C] cursor-pointer whitespace-nowrap"
                    >
                      <ChefHat className="w-3.5 h-3.5" />
                      <span>Cook Mode</span>
                    </button>
                    <button
                      onClick={() => onOpenRecipe(recipe)}
                      className="text-xs font-medium text-[#59463B] hover:text-[#33261F] cursor-pointer whitespace-nowrap"
                    >
                      View recipe
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => onNavigate('planner')}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4A6650] hover:text-[#38503D] cursor-pointer whitespace-nowrap"
                  >
                    <CalendarDays className="w-3.5 h-3.5" />
                    <span>Assign meal</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Weekly Meal Overview */}
      <section className="w-full p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h3 className="font-display text-xl font-semibold text-[#33261F]">
            Weekly Meal Overview
          </h3>
          <button
            onClick={() => onNavigate('planner')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#4A6650] hover:text-[#38503D] cursor-pointer whitespace-nowrap"
          >
            <span>Open Meal Planner</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {weekDays.map((day) => (
            <button
              key={day.dateStr}
              onClick={() => onNavigate('planner')}
              className={`text-left p-4 rounded-lg border transition-colors cursor-pointer ${
                day.isToday
                  ? 'bg-[#FFFFFF] border-[#4A6650]'
                  : 'bg-[#FFFFFF] border-[#E2D9C8] hover:border-[#B9AA92]'
              }`}
            >
              <div className="flex items-baseline justify-between">
                <span
                  className={`text-xs font-semibold ${
                    day.isToday ? 'text-[#4A6650]' : 'text-[#7B675B]'
                  }`}
                >
                  {day.dayLabel}
                </span>
                <span className="font-mono text-sm font-semibold text-[#33261F] tabular-nums">
                  {day.dayNum}
                </span>
              </div>

              <div className="mt-3 space-y-1.5 min-h-[54px]">
                {day.entries.length === 0 ? (
                  <p className="text-xs text-[#7B675B]">Unplanned</p>
                ) : (
                  day.entries.slice(0, 3).map((entry) => {
                    const r = recipes.find((item) => item.id === entry.recipeId);
                    return (
                      <p key={entry.id} className="text-xs text-[#33261F] truncate">
                        <span className="text-[#7B675B] capitalize mr-1">
                          {entry.slot[0]}:
                        </span>
                        {r?.title ?? 'Meal'}
                      </p>
                    );
                  })
                )}
              </div>

              <p className="mt-3 pt-2 border-t border-[#F3EDE2] font-mono text-xs text-[#59463B] tabular-nums">
                {day.calories > 0 ? `${day.calories} kcal` : '—'}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* Favorite Recipes */}
      <section className="w-full bg-[#FFFFFF] p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h3 className="font-display text-xl font-semibold text-[#33261F]">
            Favorite Recipes
          </h3>
          <button
            onClick={() => onNavigate('recipes')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#4A6650] hover:text-[#38503D] cursor-pointer whitespace-nowrap"
          >
            <span>Browse all {recipes.length} recipes</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {favoriteRecipes.length === 0 ? (
          <div className="bg-[#FBF8F3] border border-[#E2D9C8] rounded-lg p-8 text-center">
            <p className="text-sm text-[#59463B]">
              No favorite recipes yet. Mark your go-to dishes with a heart in Recipes &amp; Collections.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {favoriteRecipes.map((recipe) => (
              <article
                key={recipe.id}
                className="bg-[#FBF8F3] border border-[#E2D9C8] rounded-lg overflow-hidden flex flex-col hover:border-[#B9AA92] transition-colors"
              >
                <div
                  onClick={() => onOpenRecipe(recipe)}
                  className="aspect-[4/3] bg-[#F3EDE2] overflow-hidden cursor-pointer relative"
                >
                  <RecipeArtwork recipe={recipe} />
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-[#7B675B]">
                      <span className="truncate">
                        {recipe.category} · {recipe.prepMinutes + recipe.cookMinutes} min
                      </span>
                      <button
                        onClick={() => onToggleFavorite(recipe.id)}
                        aria-label={`Remove ${recipe.title} from favorites`}
                        className="text-[#BF553A] hover:text-[#A3442C] p-1 -mr-1 cursor-pointer shrink-0"
                      >
                        <Heart className="w-4 h-4 fill-current" />
                      </button>
                    </div>
                    <button
                      onClick={() => onOpenRecipe(recipe)}
                      className="mt-1.5 text-left font-display text-base font-semibold text-[#33261F] hover:text-[#4A6650] transition-colors line-clamp-2 cursor-pointer"
                    >
                      {recipe.title}
                    </button>
                  </div>

                  <p className="mt-3 text-xs text-[#59463B] tabular-nums">
                    {recipe.servings} servings · {recipe.difficulty}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Recently Viewed + Shopping Summary & Pantry Alerts */}
      <section className="w-full flex-1 grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#E2D9C8]">
        <div className="lg:col-span-7 p-5 sm:p-6 space-y-4">
          <h3 className="font-display text-xl font-semibold text-[#33261F]">
            Recently Viewed Recipes
          </h3>
          <div className="bg-[#FFFFFF] border border-[#E2D9C8] rounded-lg divide-y divide-[#E2D9C8]">
            {recentRecipes.length === 0 ? (
              <p className="p-6 text-sm text-[#7B675B]">
                Open any recipe to keep quick access here.
              </p>
            ) : (
              recentRecipes.map((recipe) => (
                <div
                  key={recipe.id}
                  className="p-4 flex items-center justify-between gap-4 hover:bg-[#FBF8F3] transition-colors"
                >
                  <div
                    onClick={() => onOpenRecipe(recipe)}
                    className="flex items-center gap-4 min-w-0 cursor-pointer"
                  >
                    <div className="w-16 h-12 rounded-md overflow-hidden bg-[#F3EDE2] shrink-0">
                      <RecipeArtwork recipe={recipe} />
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-sm text-[#33261F] truncate">
                        {recipe.title}
                      </p>
                      <p className="text-xs text-[#7B675B] mt-0.5 tabular-nums">
                        {recipe.category} · {recipe.prepMinutes + recipe.cookMinutes} min ·{' '}
                        {recipe.servings} servings
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => onStartCooking(recipe)}
                    className="px-3 py-1.5 text-xs font-medium text-[#4A6650] border border-[#E2D9C8] hover:border-[#4A6650] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Cook
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="lg:col-span-5 divide-y divide-[#E2D9C8] flex flex-col">
          {/* Shopping List Summary */}
          <div className="p-5 sm:p-6 space-y-4 bg-[#FFFFFF] flex-1">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingBasket className="w-4 h-4 text-[#4A6650]" />
                <h3 className="font-display text-lg font-semibold text-[#33261F]">
                  Shopping List Summary
                </h3>
              </div>
              <button
                onClick={() => onNavigate('shopping')}
                className="text-xs font-semibold text-[#4A6650] hover:text-[#38503D] cursor-pointer whitespace-nowrap"
              >
                Manage list
              </button>
            </div>

            <div className="flex items-center justify-between text-xs text-[#59463B] pb-3 border-b border-[#E2D9C8] tabular-nums">
              <span>{remainingShopping.length} items to buy</span>
              <span>{purchasedCount} purchased</span>
            </div>

            {remainingShopping.length === 0 ? (
              <p className="text-sm text-[#7B675B]">
                All items checked off. Generate a new list from your weekly Meal Planner.
              </p>
            ) : (
              <ul className="space-y-2 text-sm">
                {remainingShopping.slice(0, 5).map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-3">
                    <span className="text-[#33261F] truncate">{item.name}</span>
                    <span className="font-mono text-xs text-[#7B675B] tabular-nums whitespace-nowrap shrink-0">
                      {formatQuantity(item.quantity, item.unit)} {item.unit}
                    </span>
                  </li>
                ))}
                {remainingShopping.length > 5 && (
                  <li className="text-xs text-[#7B675B] pt-1">
                    +{remainingShopping.length - 5} more items in shopping list
                  </li>
                )}
              </ul>
            )}
          </div>

          {/* Low Stock Pantry Alerts */}
          <div className="p-5 sm:p-6 space-y-3 bg-[#FFFFFF] flex-1">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Package className="w-4 h-4 text-[#BF553A]" />
                <h3 className="font-display text-lg font-semibold text-[#33261F]">
                  Low-Stock Pantry Alerts
                </h3>
              </div>
              <button
                onClick={() => onNavigate('ingredients')}
                className="text-xs font-semibold text-[#4A6650] hover:text-[#38503D] cursor-pointer whitespace-nowrap"
              >
                View pantry
              </button>
            </div>

            {lowStockItems.length === 0 ? (
              <p className="text-sm text-[#7B675B]">All pantry ingredients are stocked above threshold.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {lowStockItems.slice(0, 4).map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-3">
                    <span className="text-[#33261F] truncate">{item.name}</span>
                    <span className="font-mono text-xs text-[#A3442C] tabular-nums whitespace-nowrap shrink-0">
                      {item.pantryQuantity} / {item.lowStockThreshold} {item.defaultUnit}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
