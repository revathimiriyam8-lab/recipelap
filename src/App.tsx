/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { DashboardView } from './components/DashboardView';
import { RecipesView } from './components/RecipesView';
import { RecipeEditorModal } from './components/RecipeEditorModal';
import { MealPlannerView } from './components/MealPlannerView';
import { ShoppingListView } from './components/ShoppingListView';
import { IngredientsPantryView } from './components/IngredientsPantryView';
import { CalculatorView } from './components/CalculatorView';
import { NutritionView } from './components/NutritionView';
import { ImportExportView } from './components/ImportExportView';
import { CookingModeView } from './components/CookingModeView';
import { LandingPageView } from './components/LandingPageView';
import { useKitchenStore } from './hooks/useKitchenStore';
import { ActiveView, Recipe } from './types/kitchen';

const BUILTIN_CATEGORIES = ['Breakfast', 'Lunch', 'Dinner', 'Snacks', 'Desserts'];

/** Root RecipeLab application component managing navigation, modals, and workspace state. */
export default function App() {
  const {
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
  } = useKitchenStore();

  const [showLanding, setShowLanding] = useState(true);
  const [activeView, setActiveView] = useState<ActiveView>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [selectedRecipeId, setSelectedRecipeId] = useState<string | null>(null);
  const [calculatorRecipeId, setCalculatorRecipeId] = useState<string | null>(null);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null);
  const [cookingState, setCookingState] = useState<{
    recipe: Recipe;
    servings?: number;
  } | null>(null);

  const allCategories = useMemo(
    () => [...BUILTIN_CATEGORIES, ...data.customCategories],
    [data.customCategories]
  );

  const remainingShoppingCount = useMemo(
    () => data.shoppingList.filter((i) => !i.purchased).length,
    [data.shoppingList]
  );

  const lowStockCount = useMemo(
    () => data.ingredients.filter((i) => i.pantryQuantity <= i.lowStockThreshold).length,
    [data.ingredients]
  );

  const handleNavigate = (view: ActiveView) => {
    setShowLanding(false);
    setActiveView(view);
    if (view !== 'recipes') {
      setSelectedRecipeId(null);
    }
  };

  const handleOpenRecipe = (recipe: Recipe | null) => {
    if (!recipe) {
      setSelectedRecipeId(null);
      return;
    }
    recordRecipeView(recipe.id);
    setSelectedRecipeId(recipe.id);
    setShowLanding(false);
    setActiveView('recipes');
  };

  const handleStartCooking = (recipe: Recipe, servings?: number) => {
    recordRecipeView(recipe.id);
    setCookingState({ recipe, servings });
  };

  const handleOpenCalculator = (recipe: Recipe) => {
    setCalculatorRecipeId(recipe.id);
    setActiveView('calculator');
  };

  const handleCreateRecipe = () => {
    setEditingRecipe(null);
    setEditorOpen(true);
  };

  const handleEditRecipe = (recipe: Recipe) => {
    setEditingRecipe(recipe);
    setEditorOpen(true);
  };

  const handleDuplicateRecipe = (recipe: Recipe) => {
    const now = new Date().toISOString();
    const copy: Recipe = {
      ...recipe,
      id: `rec-${Date.now()}`,
      title: `${recipe.title} (Copy)`,
      isFavorite: false,
      createdAt: now,
      updatedAt: now,
    };
    upsertRecipe(copy);
    setSelectedRecipeId(copy.id);
  };

  const handleSaveRecipe = (recipe: Recipe) => {
    upsertRecipe(recipe);
    setEditorOpen(false);
    setSelectedRecipeId(recipe.id);
    setActiveView('recipes');
  };

  const handleGenerateShoppingFromWeek = (startDate: string, endDate: string) => {
    generateShoppingListForRange(startDate, endDate, true, true);
    setActiveView('shopping');
  };

  // Render editorial landing page before entering the workspace
  if (showLanding) {
    return (
      <>
        <LandingPageView
          recipes={data.recipes}
          ingredients={data.ingredients}
          mealPlans={data.mealPlans}
          shoppingList={data.shoppingList}
          onEnterApp={handleNavigate}
          onOpenRecipe={(r) => handleOpenRecipe(r)}
          onStartCooking={(r) => handleStartCooking(r)}
        />

        {cookingState && (
          <CookingModeView
            recipe={cookingState.recipe}
            initialServings={cookingState.servings}
            onExit={() => setCookingState(null)}
          />
        )}
      </>
    );
  }

  // Render main workspace shell with Sidebar, TopBar, active view, and overlays
  return (
    <div className="min-h-screen flex bg-[#FBF8F3] text-[#33261F]">
      <Sidebar
        activeView={activeView}
        onNavigate={handleNavigate}
        onOpenLanding={() => setShowLanding(true)}
        shoppingCount={remainingShoppingCount}
        lowStockCount={lowStockCount}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0 min-h-screen w-full">
        <TopBar
          activeView={activeView}
          onOpenMobileNav={() => setMobileNavOpen(true)}
          onNewRecipe={handleCreateRecipe}
        />

        <main className="flex-1 w-full flex flex-col">
          {activeView === 'dashboard' && (
            <DashboardView
              recipes={data.recipes}
              ingredients={data.ingredients}
              mealPlans={data.mealPlans}
              shoppingList={data.shoppingList}
              recentlyViewedIds={data.recentlyViewedIds}
              onNavigate={handleNavigate}
              onOpenRecipe={handleOpenRecipe}
              onStartCooking={handleStartCooking}
              onToggleFavorite={toggleFavorite}
            />
          )}

          {activeView === 'recipes' && (
            <RecipesView
              recipes={data.recipes}
              customCategories={data.customCategories}
              ingredients={data.ingredients}
              selectedRecipeId={selectedRecipeId}
              onSelectRecipe={handleOpenRecipe}
              onToggleFavorite={toggleFavorite}
              onCreateRecipe={handleCreateRecipe}
              onEditRecipe={handleEditRecipe}
              onDuplicateRecipe={handleDuplicateRecipe}
              onDeleteRecipe={deleteRecipe}
              onAddCustomCategory={addCustomCategory}
              onRemoveCustomCategory={removeCustomCategory}
              onStartCooking={handleStartCooking}
              onOpenCalculator={handleOpenCalculator}
              onAssignMealPlan={assignMealPlan}
            />
          )}

          {activeView === 'planner' && (
            <MealPlannerView
              recipes={data.recipes}
              ingredients={data.ingredients}
              mealPlans={data.mealPlans}
              templates={data.mealPlanTemplates}
              onAssignMeal={assignMealPlan}
              onUpdateServings={updateMealPlanServings}
              onRemoveMeal={removeMealPlanEntry}
              onSaveWeekTemplate={saveWeekAsTemplate}
              onApplyTemplate={applyTemplateToWeek}
              onDeleteTemplate={deleteMealPlanTemplate}
              onGenerateShoppingForWeek={handleGenerateShoppingFromWeek}
              onOpenRecipe={handleOpenRecipe}
            />
          )}

          {activeView === 'shopping' && (
            <ShoppingListView
              items={data.shoppingList}
              onGenerateFromRange={(start, end, deduct) =>
                generateShoppingListForRange(start, end, deduct, true)
              }
              onTogglePurchased={toggleShoppingItem}
              onAddCustomItem={addShoppingItem}
              onRemoveItem={removeShoppingItem}
              onClearPurchased={clearPurchasedShoppingItems}
            />
          )}

          {activeView === 'ingredients' && (
            <IngredientsPantryView
              ingredients={data.ingredients}
              onUpsertIngredient={upsertIngredient}
              onAdjustStock={adjustPantryStock}
              onDeleteIngredient={deleteIngredient}
              onAddToShoppingList={addShoppingItem}
            />
          )}

          {activeView === 'calculator' && (
            <CalculatorView
              recipes={data.recipes}
              ingredients={data.ingredients}
              initialRecipeId={calculatorRecipeId}
            />
          )}

          {activeView === 'nutrition' && (
            <NutritionView
              recipes={data.recipes}
              ingredients={data.ingredients}
              mealPlans={data.mealPlans}
              targets={data.nutritionTargets}
              onUpdateTargets={updateNutritionTargets}
            />
          )}

          {activeView === 'import-export' && (
            <ImportExportView
              data={data}
              categories={allCategories}
              onImportRecipes={importRecipesBatch}
              onRestoreBackup={restoreSnapshot}
              onResetSampleData={resetToSampleData}
            />
          )}
        </main>
      </div>

      {editorOpen && (
        <RecipeEditorModal
          initialRecipe={editingRecipe}
          categories={allCategories}
          ingredientLibrary={data.ingredients}
          onSave={handleSaveRecipe}
          onClose={() => setEditorOpen(false)}
        />
      )}

      {cookingState && (
        <CookingModeView
          recipe={cookingState.recipe}
          initialServings={cookingState.servings}
          onExit={() => setCookingState(null)}
        />
      )}
    </div>
  );
}
