/** @module RecipesView */
import React, { useMemo, useState } from 'react';
import {
  Calculator,
  CalendarPlus,
  ChefHat,
  Copy,
  Edit3,
  Heart,
  Plus,
  Printer,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  DifficultyLevel,
  IngredientLibraryItem,
  MealSlot,
  Recipe,
} from '../types/kitchen';
import { calculateRecipeNutrition } from '../utils/nutrition';
import { formatQuantity } from '../utils/units';
import { formatLocalDate } from '../hooks/useKitchenStore';
import { RecipeArtwork } from './RecipeArtwork';
import { downloadTextFile, recipesToCsv } from '../utils/io';

/** Props for the recipe catalog, filtering, and detail workspace. */
interface RecipesViewProps {
  recipes: Recipe[];
  customCategories: string[];
  ingredients: IngredientLibraryItem[];
  selectedRecipeId: string | null;
  onSelectRecipe: (recipe: Recipe | null) => void;
  onToggleFavorite: (recipeId: string) => void;
  onCreateRecipe: () => void;
  onEditRecipe: (recipe: Recipe) => void;
  onDuplicateRecipe: (recipe: Recipe) => void;
  onDeleteRecipe: (recipeId: string) => void;
  onAddCustomCategory: (name: string) => void;
  onRemoveCustomCategory: (name: string) => void;
  onStartCooking: (recipe: Recipe, servings?: number) => void;
  onOpenCalculator: (recipe: Recipe) => void;
  onAssignMealPlan: (date: string, slot: MealSlot, recipeId: string, servings: number) => void;
}

const BUILTIN_CATEGORIES = ['Breakfast', 'Lunch', 'Dinner', 'Snacks', 'Desserts'];

/** Browse, search, filter, inspect, and manage recipes and collections. */
export const RecipesView: React.FC<RecipesViewProps> = ({
  recipes,
  customCategories,
  ingredients,
  selectedRecipeId,
  onSelectRecipe,
  onToggleFavorite,
  onCreateRecipe,
  onEditRecipe,
  onDuplicateRecipe,
  onDeleteRecipe,
  onAddCustomCategory,
  onRemoveCustomCategory,
  onStartCooking,
  onOpenCalculator,
  onAssignMealPlan,
}) => {
  const [activeCollection, setActiveCollection] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | DifficultyLevel>('All');
  const [maxTimeFilter, setMaxTimeFilter] = useState<'all' | '30' | '60'>('all');
  const [newCategoryName, setNewCategoryName] = useState('');
  const [showAddCategory, setShowAddCategory] = useState(false);

  // Quick meal plan assignment inside detail drawer
  const [assignDate, setAssignDate] = useState(formatLocalDate(new Date()));
  const [assignSlot, setAssignSlot] = useState<MealSlot>('dinner');
  const [assignServings, setAssignServings] = useState<number>(2);
  const [assignConfirm, setAssignConfirm] = useState(false);

  const allCategories = useMemo(
    () => [...BUILTIN_CATEGORIES, ...customCategories],
    [customCategories]
  );

  const filteredRecipes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return recipes.filter((r) => {
      if (activeCollection === 'Favorites' && !r.isFavorite) return false;
      if (
        activeCollection !== 'All' &&
        activeCollection !== 'Favorites' &&
        r.category !== activeCollection
      ) {
        return false;
      }
      if (difficultyFilter !== 'All' && r.difficulty !== difficultyFilter) return false;
      const totalTime = r.prepMinutes + r.cookMinutes;
      if (maxTimeFilter === '30' && totalTime > 30) return false;
      if (maxTimeFilter === '60' && totalTime > 60) return false;
      if (q) {
        const hay = `${r.title} ${r.description} ${r.category} ${r.ingredients
          .map((i) => i.name)
          .join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [recipes, activeCollection, searchQuery, difficultyFilter, maxTimeFilter]);

  const selectedRecipe = useMemo(
    () => recipes.find((r) => r.id === selectedRecipeId) ?? null,
    [recipes, selectedRecipeId]
  );

  const selectedNutrition = useMemo(() => {
    if (!selectedRecipe) return null;
    return calculateRecipeNutrition(selectedRecipe, ingredients, selectedRecipe.servings);
  }, [selectedRecipe, ingredients]);

  const handleAddCategorySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    onAddCustomCategory(newCategoryName);
    setActiveCollection(newCategoryName.trim());
    setNewCategoryName('');
    setShowAddCategory(false);
  };

  const handleAssignToPlan = () => {
    if (!selectedRecipe) return;
    onAssignMealPlan(assignDate, assignSlot, selectedRecipe.id, assignServings);
    setAssignConfirm(true);
    setTimeout(() => setAssignConfirm(false), 2500);
  };

  const handlePrintRecipe = () => {
    window.print();
  };

  // Render detailed recipe view when a recipe is selected
  if (selectedRecipe && selectedNutrition) {
    return (
      <div className="flex-1 flex flex-col w-full divide-y divide-[#E2D9C8]">
        <div className="w-full px-5 sm:px-6 py-4 bg-[#FBF8F3] flex flex-wrap items-center justify-between gap-4 no-print">
          <button
            onClick={() => onSelectRecipe(null)}
            className="text-sm font-medium text-[#59463B] hover:text-[#33261F] cursor-pointer"
          >
            &larr; Back to Recipes &amp; Collections
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => onStartCooking(selectedRecipe)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#BF553A] hover:bg-[#A3442C] text-[#FBF8F3] text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ChefHat className="w-4 h-4" />
              <span>Start Cooking Mode</span>
            </button>
            <button
              onClick={() => onOpenCalculator(selectedRecipe)}
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#FFFFFF] border border-[#E2D9C8] hover:border-[#4A6650] text-[#33261F] text-sm font-medium rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Calculator className="w-4 h-4 text-[#4A6650]" />
              <span>Scale &amp; Convert</span>
            </button>
            <button
              onClick={() => onEditRecipe(selectedRecipe)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#FFFFFF] border border-[#E2D9C8] hover:border-[#B9AA92] text-[#33261F] text-sm font-medium rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Edit3 className="w-4 h-4" />
              <span>Edit</span>
            </button>
            <button
              onClick={() => onDuplicateRecipe(selectedRecipe)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#FFFFFF] border border-[#E2D9C8] hover:border-[#B9AA92] text-[#33261F] text-sm font-medium rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Copy className="w-4 h-4" />
              <span>Duplicate</span>
            </button>
            <button
              onClick={handlePrintRecipe}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#FFFFFF] border border-[#E2D9C8] hover:border-[#B9AA92] text-[#33261F] text-sm font-medium rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print Card</span>
            </button>
            <button
              onClick={() => {
                onDeleteRecipe(selectedRecipe.id);
                onSelectRecipe(null);
              }}
              aria-label="Delete recipe"
              className="p-2 text-[#A3442C] hover:bg-[#F8E8E3] border border-[#E2D9C8] rounded-lg cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Recipe Card */}
        <article className="w-full flex-1 bg-[#FFFFFF] overflow-hidden print-card flex flex-col">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch border-b border-[#E2D9C8]">
            <div className="lg:col-span-5 aspect-[4/3] lg:aspect-auto lg:min-h-[320px] bg-[#F3EDE2]">
              <RecipeArtwork recipe={selectedRecipe} />
            </div>
            <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-4">
                  <p className="text-xs font-medium text-[#59463B]">
                    {selectedRecipe.category} · {selectedRecipe.difficulty}
                  </p>
                  <button
                    onClick={() => onToggleFavorite(selectedRecipe.id)}
                    className={`no-print inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer ${
                      selectedRecipe.isFavorite ? 'text-[#BF553A]' : 'text-[#7B675B]'
                    }`}
                  >
                    <Heart
                      className={`w-4 h-4 ${selectedRecipe.isFavorite ? 'fill-current' : ''}`}
                    />
                    <span>{selectedRecipe.isFavorite ? 'Favorited' : 'Favorite'}</span>
                  </button>
                </div>

                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#33261F] mt-2 text-balance">
                  {selectedRecipe.title}
                </h2>
                <p className="text-sm sm:text-base text-[#59463B] mt-3 leading-relaxed">
                  {selectedRecipe.description}
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 mt-6 border-t border-[#E2D9C8]">
                <div>
                  <span className="text-xs text-[#7B675B]">Prep time</span>
                  <p className="font-mono text-sm font-semibold text-[#33261F] tabular-nums mt-0.5">
                    {selectedRecipe.prepMinutes} min
                  </p>
                </div>
                <div>
                  <span className="text-xs text-[#7B675B]">Cook time</span>
                  <p className="font-mono text-sm font-semibold text-[#33261F] tabular-nums mt-0.5">
                    {selectedRecipe.cookMinutes} min
                  </p>
                </div>
                <div>
                  <span className="text-xs text-[#7B675B]">Total time</span>
                  <p className="font-mono text-sm font-semibold text-[#33261F] tabular-nums mt-0.5">
                    {selectedRecipe.prepMinutes + selectedRecipe.cookMinutes} min
                  </p>
                </div>
                <div>
                  <span className="text-xs text-[#7B675B]">Yield</span>
                  <p className="font-mono text-sm font-semibold text-[#33261F] tabular-nums mt-0.5">
                    {selectedRecipe.servings} servings
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#E2D9C8]">
            {/* Ingredients Column */}
            <div className="lg:col-span-5 p-6 sm:p-8 space-y-6">
              <div>
                <h3 className="font-display text-xl font-semibold text-[#33261F]">
                  Ingredients
                </h3>
                <p className="text-xs text-[#7B675B] mt-1">
                  Base yield for {selectedRecipe.servings} servings
                </p>
              </div>

              <ul className="divide-y divide-[#F3EDE2]">
                {selectedRecipe.ingredients.map((ing) => (
                  <li key={ing.id} className="py-3 flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-[#33261F]">
                        {ing.name}
                        {ing.prepNote && (
                          <span className="font-normal text-[#7B675B]">, {ing.prepNote}</span>
                        )}
                      </p>
                      <p className="text-xs text-[#7B675B] mt-0.5">{ing.category}</p>
                      {ing.substitution && (
                        <p className="text-xs text-[#4A6650] mt-0.5">
                          Swap: {ing.substitution}
                        </p>
                      )}
                    </div>
                    <span className="font-mono text-sm font-semibold text-[#33261F] tabular-nums whitespace-nowrap shrink-0">
                      {formatQuantity(ing.quantity, ing.unit)} {ing.unit}
                    </span>
                  </li>
                ))}
              </ul>

              {/* Per-Serving Nutrition Summary */}
              <div className="pt-4 border-t border-[#E2D9C8] space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-semibold text-[#33261F]">
                    Nutrition per serving
                  </h4>
                  <span
                    className={`text-xs font-medium ${
                      selectedNutrition.source === 'verified'
                        ? 'text-[#38503D]'
                        : 'text-[#A3442C]'
                    }`}
                  >
                    {selectedNutrition.source === 'verified'
                      ? 'Verified nutrition label'
                      : `Estimated (${selectedNutrition.matchedCount}/${selectedNutrition.totalIngredients} ingredients)`}
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-2 text-center bg-[#FBF8F3] border border-[#E2D9C8] rounded-lg p-3">
                  <div>
                    <span className="text-xs text-[#7B675B]">Calories</span>
                    <p className="font-mono text-sm font-semibold text-[#33261F] tabular-nums">
                      {selectedNutrition.perServing.calories}
                    </p>
                  </div>
                  <div>
                    <span className="text-xs text-[#7B675B]">Protein</span>
                    <p className="font-mono text-sm font-semibold text-[#33261F] tabular-nums">
                      {selectedNutrition.perServing.protein}g
                    </p>
                  </div>
                  <div>
                    <span className="text-xs text-[#7B675B]">Carbs</span>
                    <p className="font-mono text-sm font-semibold text-[#33261F] tabular-nums">
                      {selectedNutrition.perServing.carbs}g
                    </p>
                  </div>
                  <div>
                    <span className="text-xs text-[#7B675B]">Fat</span>
                    <p className="font-mono text-sm font-semibold text-[#33261F] tabular-nums">
                      {selectedNutrition.perServing.fat}g
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Preparation Steps Column */}
            <div className="lg:col-span-7 p-6 sm:p-8 space-y-6">
              <div className="flex items-center justify-between gap-4">
                <h3 className="font-display text-xl font-semibold text-[#33261F]">
                  Preparation Steps
                </h3>
                <div className="flex items-center gap-2 no-print">
                  <button
                    onClick={() =>
                      downloadTextFile(
                        `${selectedRecipe.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`,
                        JSON.stringify(selectedRecipe, null, 2),
                        'application/json'
                      )
                    }
                    className="text-xs font-medium text-[#59463B] hover:text-[#33261F] underline cursor-pointer"
                  >
                    Export JSON
                  </button>
                  <span className="text-[#D4C8B4]">·</span>
                  <button
                    onClick={() =>
                      downloadTextFile(
                        `${selectedRecipe.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`,
                        recipesToCsv([selectedRecipe]),
                        'text/csv'
                      )
                    }
                    className="text-xs font-medium text-[#59463B] hover:text-[#33261F] underline cursor-pointer"
                  >
                    Export CSV
                  </button>
                </div>
              </div>

              <ol className="space-y-6">
                {selectedRecipe.steps.map((step, idx) => (
                  <li key={step.id} className="flex gap-4">
                    <span className="font-mono text-sm font-semibold text-[#4A6650] tabular-nums pt-0.5 shrink-0">
                      {String(idx + 1).padStart(2, '0')}.
                    </span>
                    <div className="space-y-1.5">
                      <p className="text-sm sm:text-base text-[#33261F] leading-relaxed">
                        {step.instruction}
                      </p>
                      {step.timerMinutes && (
                        <p className="text-xs font-mono text-[#A3442C] tabular-nums">
                          Suggested timer: {step.timerMinutes} min
                        </p>
                      )}
                    </div>
                  </li>
                ))}
              </ol>

              {/* Quick Assign to Meal Plan */}
              <div className="pt-6 border-t border-[#E2D9C8] no-print">
                <h4 className="text-sm font-semibold text-[#33261F] mb-3">
                  Schedule in Meal Planner
                </h4>
                <div className="flex flex-wrap items-end gap-3">
                  <div>
                    <label className="block text-xs text-[#7B675B] mb-1">Date</label>
                    <input
                      type="date"
                      value={assignDate}
                      onChange={(e) => setAssignDate(e.target.value)}
                      className="px-3 py-2 text-sm bg-[#FBF8F3] border border-[#E2D9C8] rounded-lg text-[#33261F]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#7B675B] mb-1">Meal slot</label>
                    <select
                      value={assignSlot}
                      onChange={(e) => setAssignSlot(e.target.value as MealSlot)}
                      className="px-3 py-2 text-sm bg-[#FBF8F3] border border-[#E2D9C8] rounded-lg text-[#33261F]"
                    >
                      <option value="breakfast">Breakfast</option>
                      <option value="lunch">Lunch</option>
                      <option value="dinner">Dinner</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-[#7B675B] mb-1">Servings</label>
                    <input
                      type="number"
                      min={1}
                      max={24}
                      value={assignServings}
                      onChange={(e) => setAssignServings(Math.max(1, Number(e.target.value)))}
                      className="w-20 px-3 py-2 text-sm font-mono bg-[#FBF8F3] border border-[#E2D9C8] rounded-lg text-[#33261F] tabular-nums"
                    />
                  </div>
                  <button
                    onClick={handleAssignToPlan}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#4A6650] hover:bg-[#38503D] text-[#FBF8F3] text-sm font-medium rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    <CalendarPlus className="w-4 h-4" />
                    <span>{assignConfirm ? 'Added to Plan' : 'Add to Plan'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </article>
      </div>
    );
  }

  // Render recipe collection filters and grid
  return (
    <div className="flex-1 flex flex-col w-full divide-y divide-[#E2D9C8]">
      {/* Collection Segmented Bar & Custom Category Creator */}
      <section className="w-full bg-[#FFFFFF] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {['All', 'Favorites', ...allCategories].map((cat) => {
              const isCustom = customCategories.includes(cat);
              const isActive = activeCollection === cat;
              return (
                <div key={cat} className="inline-flex items-center">
                  <button
                    onClick={() => setActiveCollection(cat)}
                    className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-[#4A6650] text-[#FBF8F3]'
                        : 'bg-[#F3EDE2] text-[#59463B] hover:bg-[#EAE1D2] hover:text-[#33261F]'
                    }`}
                  >
                    {cat}
                  </button>
                  {isCustom && (
                    <button
                      onClick={() => {
                        onRemoveCustomCategory(cat);
                        if (activeCollection === cat) setActiveCollection('All');
                      }}
                      title={`Remove custom collection ${cat}`}
                      aria-label={`Remove ${cat}`}
                      className="ml-0.5 p-1 text-[#7B675B] hover:text-[#A3442C] cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              );
            })}

            {!showAddCategory ? (
              <button
                onClick={() => setShowAddCategory(true)}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-[#4A6650] border border-dashed border-[#B9AA92] hover:border-[#4A6650] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Custom Collection</span>
              </button>
            ) : (
              <form onSubmit={handleAddCategorySubmit} className="inline-flex items-center gap-1.5">
                <input
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="Collection name"
                  autoFocus
                  className="px-3 py-1.5 text-sm bg-[#FBF8F3] border border-[#E2D9C8] rounded-lg w-40"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 text-sm font-medium bg-[#4A6650] text-[#FBF8F3] rounded-lg cursor-pointer"
                >
                  Add
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddCategory(false)}
                  className="px-2 py-1.5 text-sm text-[#7B675B] cursor-pointer"
                >
                  Cancel
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Search and Filters */}
        <div className="flex flex-col sm:flex-row gap-3 pt-2 border-t border-[#F3EDE2]">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#7B675B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search recipes by title, description, or ingredient..."
              className="w-full pl-9 pr-4 py-2 text-sm bg-[#FBF8F3] border border-[#E2D9C8] rounded-lg text-[#33261F] placeholder:text-[#7B675B] focus:outline-none focus:border-[#4A6650]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value as 'All' | DifficultyLevel)}
              aria-label="Filter by difficulty"
              className="px-3 py-2 text-sm bg-[#FBF8F3] border border-[#E2D9C8] rounded-lg text-[#33261F]"
            >
              <option value="All">All difficulties</option>
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>

            <select
              value={maxTimeFilter}
              onChange={(e) => setMaxTimeFilter(e.target.value as 'all' | '30' | '60')}
              aria-label="Filter by total time"
              className="px-3 py-2 text-sm bg-[#FBF8F3] border border-[#E2D9C8] rounded-lg text-[#33261F]"
            >
              <option value="all">Any time</option>
              <option value="30">30 min or less</option>
              <option value="60">60 min or less</option>
            </select>
          </div>
        </div>
      </section>

      {/* Recipe Grid */}
      <div className="w-full flex-1 p-5 sm:p-6">
      {filteredRecipes.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#E2D9C8] rounded-lg p-12 text-center space-y-4">
          <h3 className="font-display text-xl font-semibold text-[#33261F]">
            No matching recipes
          </h3>
          <p className="text-sm text-[#59463B] max-w-md mx-auto">
            Try clearing your search or category filter, or add a new recipe to this collection.
          </p>
          <div className="flex items-center justify-center gap-3">
            <button
              onClick={() => {
                setActiveCollection('All');
                setSearchQuery('');
                setDifficultyFilter('All');
                setMaxTimeFilter('all');
              }}
              className="px-4 py-2 text-sm font-medium border border-[#E2D9C8] rounded-lg text-[#33261F] cursor-pointer"
            >
              Reset filters
            </button>
            <button
              onClick={onCreateRecipe}
              className="px-4 py-2 text-sm font-medium bg-[#4A6650] text-[#FBF8F3] rounded-lg cursor-pointer"
            >
              Create Recipe
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredRecipes.map((recipe) => {
            const nutrition = calculateRecipeNutrition(recipe, ingredients, recipe.servings);
            return (
              <article
                key={recipe.id}
                className="bg-[#FFFFFF] border border-[#E2D9C8] rounded-xl overflow-hidden flex flex-col hover:border-[#B9AA92] transition-colors"
              >
                <div
                  onClick={() => onSelectRecipe(recipe)}
                  className="aspect-[4/3] bg-[#F3EDE2] overflow-hidden cursor-pointer"
                >
                  <RecipeArtwork recipe={recipe} />
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-[#7B675B]">
                      <span className="truncate">
                        {recipe.category} · {recipe.prepMinutes + recipe.cookMinutes} min ·{' '}
                        {recipe.difficulty}
                      </span>
                      <button
                        onClick={() => onToggleFavorite(recipe.id)}
                        aria-label={`Toggle favorite for ${recipe.title}`}
                        className={`p-1 -mr-1 cursor-pointer shrink-0 ${
                          recipe.isFavorite ? 'text-[#BF553A]' : 'text-[#B9AA92] hover:text-[#BF553A]'
                        }`}
                      >
                        <Heart
                          className={`w-4 h-4 ${recipe.isFavorite ? 'fill-current' : ''}`}
                        />
                      </button>
                    </div>

                    <button
                      onClick={() => onSelectRecipe(recipe)}
                      className="mt-1.5 text-left font-display text-xl font-semibold text-[#33261F] hover:text-[#4A6650] transition-colors cursor-pointer"
                    >
                      {recipe.title}
                    </button>

                    <p className="mt-2 text-sm text-[#59463B] line-clamp-2 leading-relaxed">
                      {recipe.description}
                    </p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-[#F3EDE2] flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono text-[#59463B] tabular-nums">
                      {nutrition.perServing.calories} kcal ·{' '}
                      {nutrition.source === 'verified' ? 'Verified' : 'Est.'}
                    </span>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => onStartCooking(recipe)}
                        className="px-3 py-1.5 font-medium text-[#BF553A] hover:bg-[#F8E8E3] rounded-md cursor-pointer whitespace-nowrap"
                      >
                        Cook
                      </button>
                      <button
                        onClick={() => onSelectRecipe(recipe)}
                        className="px-3 py-1.5 font-medium text-[#4A6650] hover:bg-[#E8EFE9] rounded-md cursor-pointer whitespace-nowrap"
                      >
                        Open
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
      </div>
    </div>
  );
};
