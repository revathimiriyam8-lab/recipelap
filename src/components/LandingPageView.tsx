import React from 'react';
import { ArrowRight, Calculator, CalendarDays, ChefHat, ShoppingBasket } from 'lucide-react';
import {
  ActiveView,
  IngredientLibraryItem,
  MealPlanEntry,
  Recipe,
  ShoppingListItem,
} from '../types/kitchen';
import { RecipeArtwork } from './RecipeArtwork';

/** Props for the RecipeLab editorial landing page view. */
interface LandingPageViewProps {
  recipes: Recipe[];
  ingredients: IngredientLibraryItem[];
  mealPlans: MealPlanEntry[];
  shoppingList: ShoppingListItem[];
  onEnterApp: (view: ActiveView) => void;
  onOpenRecipe: (recipe: Recipe) => void;
  onStartCooking: (recipe: Recipe) => void;
}

/** Editorial welcome and feature showcase for RecipeLab. */
export const LandingPageView: React.FC<LandingPageViewProps> = ({
  recipes,
  ingredients,
  mealPlans,
  shoppingList,
  onEnterApp,
  onOpenRecipe,
  onStartCooking,
}) => {
  const heroRecipe = recipes[0];
  const showcaseRecipes = recipes.slice(0, 4);
  const pendingShopping = shoppingList.filter((i) => !i.purchased).length;
  const lowStockCount = ingredients.filter(
    (i) => i.pantryQuantity <= i.lowStockThreshold
  ).length;

  // Render editorial hero and feature entry points
  return (
    <div className="min-h-screen w-full flex flex-col bg-[#FBF8F3] text-[#33261F]">
      {/* Top Bar Contract: 3 zones, gap-8, single-line */}
      <header className="w-full h-16 px-4 sm:px-8 border-b border-[#E2D9C8] bg-[#FBF8F3] flex items-center justify-between gap-8 sticky top-0 z-30">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="font-display text-2xl font-semibold tracking-tight text-[#33261F] whitespace-nowrap shrink-0"
        >
          RecipeLab
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#59463B]"
        >
          <button
            onClick={() => onEnterApp('recipes')}
            className="hover:text-[#33261F] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Recipes
          </button>
          <button
            onClick={() => onEnterApp('planner')}
            className="hover:text-[#33261F] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Meal Planner
          </button>
          <button
            onClick={() => onEnterApp('calculator')}
            className="hover:text-[#33261F] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Calculator
          </button>
          <button
            onClick={() => onEnterApp('ingredients')}
            className="hover:text-[#33261F] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Pantry
          </button>
          <button
            onClick={() => onEnterApp('nutrition')}
            className="hover:text-[#33261F] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Nutrition
          </button>
        </nav>

        <div className="shrink-0">
          <button
            onClick={() => onEnterApp('dashboard')}
            className="px-4 py-2 bg-[#4A6650] hover:bg-[#38503D] text-[#FBF8F3] text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Open Kitchen Workspace
          </button>
        </div>
      </header>

      {/* Hero Split Section (Full-Bleed Edge-to-Edge) */}
      <section className="w-full grid grid-cols-1 lg:grid-cols-12 items-stretch border-b border-[#E2D9C8]">
        <div className="lg:col-span-6 p-8 sm:p-12 lg:p-16 flex flex-col justify-between bg-[#FBF8F3]">
          <div className="space-y-6">
            <p className="text-sm font-medium text-[#4A6650]">
              Local-First Recipe, Meal Planning &amp; Pantry System
            </p>
            <h1
              className="font-display font-semibold text-[#33261F] leading-[1.08] tracking-tight text-balance max-w-xl"
              style={{ fontSize: 'clamp(2.25rem, 4vw, 3.75rem)' }}
            >
              Every recipe, weekly meal plan, and pantry shelf in one quiet kitchen.
            </h1>
            <p className="text-base text-[#59463B] leading-relaxed max-w-lg">
              Organize your culinary library, scale ingredients across metric and US units, consolidate weekly grocery lists against what is already in your pantry, and cook hands-free with step timers.
            </p>
          </div>

          <div className="pt-8 flex flex-wrap items-center gap-6">
            <button
              onClick={() => onEnterApp('dashboard')}
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#4A6650] hover:bg-[#38503D] text-[#FBF8F3] text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Open Kitchen Workspace</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => onEnterApp('recipes')}
              className="text-sm font-semibold text-[#BF553A] hover:text-[#A3442C] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Browse Recipe Library
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 relative min-h-[360px] lg:min-h-[540px] bg-[#F3EDE2] overflow-hidden border-t lg:border-t-0 lg:border-l border-[#E2D9C8]">
          {heroRecipe ? (
            <>
              <RecipeArtwork recipe={heroRecipe} className="lg:h-full object-cover" />
              <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8 bg-gradient-to-t from-black/80 via-black/40 to-transparent text-[#FBF8F3] flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs text-[#E2D9C8]">
                    {heroRecipe.category} · {heroRecipe.prepMinutes + heroRecipe.cookMinutes} min ·{' '}
                    {heroRecipe.servings} servings
                  </p>
                  <p className="font-display text-xl sm:text-2xl font-semibold mt-1">
                    {heroRecipe.title}
                  </p>
                </div>
                <button
                  onClick={() => onStartCooking(heroRecipe)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#BF553A] hover:bg-[#A3442C] text-[#FBF8F3] text-xs font-medium rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ChefHat className="w-4 h-4" />
                  <span>Cook Now</span>
                </button>
              </div>
            </>
          ) : null}
        </div>
      </section>

      {/* 4-Column Live Workspace Strip Directly Below Hero Split */}
      <section className="w-full grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 divide-x divide-[#E2D9C8] bg-[#FFFFFF] border-b border-[#E2D9C8]">
        <button
          onClick={() => onEnterApp('recipes')}
          className="p-6 text-left hover:bg-[#FBF8F3] transition-colors cursor-pointer"
        >
          <span className="text-xs text-[#7B675B]">Saved Recipes</span>
          <p className="font-mono text-2xl font-semibold text-[#33261F] tabular-nums mt-1">
            {recipes.length}
          </p>
          <span className="text-xs font-medium text-[#4A6650] mt-2 inline-block">
            View collections &rarr;
          </span>
        </button>

        <button
          onClick={() => onEnterApp('planner')}
          className="p-6 text-left hover:bg-[#FBF8F3] transition-colors cursor-pointer"
        >
          <span className="text-xs text-[#7B675B]">Scheduled Meals</span>
          <p className="font-mono text-2xl font-semibold text-[#33261F] tabular-nums mt-1">
            {mealPlans.length}
          </p>
          <span className="text-xs font-medium text-[#4A6650] mt-2 inline-block">
            Open meal calendar &rarr;
          </span>
        </button>

        <button
          onClick={() => onEnterApp('shopping')}
          className="p-6 text-left hover:bg-[#FBF8F3] transition-colors cursor-pointer"
        >
          <span className="text-xs text-[#7B675B]">Shopping Items Pending</span>
          <p className="font-mono text-2xl font-semibold text-[#33261F] tabular-nums mt-1">
            {pendingShopping}
          </p>
          <span className="text-xs font-medium text-[#4A6650] mt-2 inline-block">
            Manage grocery list &rarr;
          </span>
        </button>

        <button
          onClick={() => onEnterApp('ingredients')}
          className="p-6 text-left hover:bg-[#FBF8F3] transition-colors cursor-pointer"
        >
          <span className="text-xs text-[#7B675B]">Pantry Low-Stock Alerts</span>
          <p className="font-mono text-2xl font-semibold text-[#A3442C] tabular-nums mt-1">
            {lowStockCount}
          </p>
          <span className="text-xs font-medium text-[#4A6650] mt-2 inline-block">
            Check inventory &rarr;
          </span>
        </button>
      </section>

      {/* Core Capabilities Asymmetric Bento Grid */}
      <section className="w-full grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#E2D9C8] border-b border-[#E2D9C8]">
        <div className="lg:col-span-7 p-8 sm:p-10 bg-[#FBF8F3] flex flex-col justify-between">
          <div className="space-y-3">
            <p className="text-xs font-mono text-[#4A6650]">01. Recipe Scaling &amp; Unit Conversion</p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#33261F] text-balance">
              Scale from two portions to a full table without rounding guesswork.
            </h2>
            <p className="text-sm text-[#59463B] leading-relaxed max-w-xl">
              Adjust serving counts dynamically, toggle between original measurements, metric grams/milliliters, and US cups/ounces, and inspect per-ingredient estimated batch weight alongside verified vs. calculated nutritional totals.
            </p>
          </div>
          <div className="pt-6">
            <button
              onClick={() => onEnterApp('calculator')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#4A6650] hover:text-[#38503D] cursor-pointer"
            >
              <Calculator className="w-4 h-4" />
              <span>Launch Recipe Calculator</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 p-8 sm:p-10 bg-[#FFFFFF] flex flex-col justify-between">
          <div className="space-y-3">
            <p className="text-xs font-mono text-[#4A6650]">02. Weekly Calendar &amp; Reusable Plans</p>
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#33261F] text-balance">
              Assign breakfast, lunch, and dinner across the week.
            </h2>
            <p className="text-sm text-[#59463B] leading-relaxed">
              Save favorite weekly rotations as reusable templates and apply them to any upcoming Monday in one click.
            </p>
          </div>
          <div className="pt-6">
            <button
              onClick={() => onEnterApp('planner')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#4A6650] hover:text-[#38503D] cursor-pointer"
            >
              <CalendarDays className="w-4 h-4" />
              <span>Open Meal Planner</span>
            </button>
          </div>
        </div>
      </section>

      <section className="w-full grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#E2D9C8] border-b border-[#E2D9C8]">
        <div className="lg:col-span-5 p-8 sm:p-10 bg-[#FFFFFF] flex flex-col justify-between">
          <div className="space-y-3">
            <p className="text-xs font-mono text-[#BF553A]">03. Smart Shopping &amp; Pantry Stock</p>
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#33261F] text-balance">
              Combine duplicate ingredients automatically.
            </h2>
            <p className="text-sm text-[#59463B] leading-relaxed">
              Generate aisle-grouped grocery lists directly from your meal calendar, subtract items already stocked in your pantry, and restock your inventory as you check items off.
            </p>
          </div>
          <div className="pt-6">
            <button
              onClick={() => onEnterApp('shopping')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#BF553A] hover:text-[#A3442C] cursor-pointer"
            >
              <ShoppingBasket className="w-4 h-4" />
              <span>Open Shopping List</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-7 p-8 sm:p-10 bg-[#FBF8F3] flex flex-col justify-between">
          <div className="space-y-3">
            <p className="text-xs font-mono text-[#BF553A]">04. Cooking Mode &amp; Transparent Nutrition</p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#33261F] text-balance">
              Distraction-free step focus with built-in timers and honest macro tracking.
            </h2>
            <p className="text-sm text-[#59463B] leading-relaxed max-w-xl">
              Keep your screen readable while prepping with interactive checklists, multiple concurrent countdown timers, and clear labeling distinguishing verified nutrition labels from ingredient-based estimates.
            </p>
          </div>
          <div className="pt-6">
            <button
              onClick={() => onEnterApp('nutrition')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#4A6650] hover:text-[#38503D] cursor-pointer"
            >
              <span>Inspect Nutrition Tracker</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Featured Recipe Collection Strip */}
      <section className="w-full p-8 sm:p-10 bg-[#FFFFFF] border-b border-[#E2D9C8] space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#33261F]">
              From Your Starter Kitchen Library
            </h2>
            <p className="text-sm text-[#59463B] mt-1">
              Select any dish to inspect ingredients, print a recipe card, or start Cooking Mode.
            </p>
          </div>
          <button
            onClick={() => onEnterApp('recipes')}
            className="text-sm font-semibold text-[#4A6650] hover:text-[#38503D] cursor-pointer whitespace-nowrap"
          >
            View all {recipes.length} recipes &rarr;
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {showcaseRecipes.map((recipe) => (
            <article
              key={recipe.id}
              onClick={() => onOpenRecipe(recipe)}
              className="bg-[#FBF8F3] border border-[#E2D9C8] hover:border-[#B9AA92] rounded-lg overflow-hidden flex flex-col cursor-pointer transition-colors"
            >
              <div className="aspect-[4/3] bg-[#F3EDE2] overflow-hidden">
                <RecipeArtwork recipe={recipe} />
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between">
                <div>
                  <p className="text-xs text-[#7B675B]">
                    {recipe.category} · {recipe.prepMinutes + recipe.cookMinutes} min ·{' '}
                    {recipe.difficulty}
                  </p>
                  <h3 className="font-display text-base font-semibold text-[#33261F] mt-1.5">
                    {recipe.title}
                  </h3>
                </div>
                <p className="text-xs text-[#59463B] mt-3 font-mono tabular-nums">
                  {recipe.servings} servings · {recipe.ingredients.length} ingredients
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Quiet Edge-to-Edge Footer */}
      <footer className="w-full mt-auto bg-[#F3EDE2] px-6 sm:px-10 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 text-sm text-[#59463B]">
        <div>
          <span className="font-display text-lg font-semibold text-[#33261F]">
            RecipeLab
          </span>
          <p className="text-xs text-[#7B675B] mt-1">
            All recipes, meal plans, and pantry records stored locally in your browser with JSON &amp; CSV backup.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs font-medium">
          <button
            onClick={() => onEnterApp('dashboard')}
            className="hover:text-[#33261F] cursor-pointer"
          >
            Dashboard
          </button>
          <button
            onClick={() => onEnterApp('recipes')}
            className="hover:text-[#33261F] cursor-pointer"
          >
            Recipes
          </button>
          <button
            onClick={() => onEnterApp('planner')}
            className="hover:text-[#33261F] cursor-pointer"
          >
            Meal Planner
          </button>
          <button
            onClick={() => onEnterApp('shopping')}
            className="hover:text-[#33261F] cursor-pointer"
          >
            Shopping List
          </button>
          <button
            onClick={() => onEnterApp('import-export')}
            className="hover:text-[#33261F] cursor-pointer"
          >
            Import &amp; Export
          </button>
        </div>
      </footer>
    </div>
  );
};
