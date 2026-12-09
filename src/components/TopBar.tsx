import React from 'react';
import { Menu, Plus } from 'lucide-react';
import { ActiveView } from '../types/kitchen';

interface TopBarProps {
  activeView: ActiveView;
  onOpenMobileNav: () => void;
  onNewRecipe: () => void;
}

const VIEW_LABELS: Record<ActiveView, string> = {
  dashboard: 'Dashboard',
  recipes: 'Recipes & Collections',
  planner: 'Meal Planner',
  shopping: 'Smart Shopping List',
  ingredients: 'Ingredients & Pantry',
  calculator: 'Recipe Calculator',
  nutrition: 'Nutrition Tracker',
  'import-export': 'Import & Export',
};

/** Top workspace bar displaying the active view title and quick actions. */
export const TopBar: React.FC<TopBarProps> = ({
  activeView,
  onOpenMobileNav,
  onNewRecipe,
}) => {
  return (
    <header className="h-16 w-full bg-[#FBF8F3] border-b border-[#E2D9C8] px-4 sm:px-6 flex items-center justify-between gap-8 sticky top-0 z-30 no-print">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onOpenMobileNav}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 -ml-2 text-[#59463B] hover:text-[#33261F] rounded-md"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="text-[#7B675B] whitespace-nowrap shrink-0 hidden sm:inline">
            RecipeLab
          </span>
          <span className="text-[#D4C8B4] hidden sm:inline" aria-hidden="true">
            /
          </span>
          <h1 className="font-display text-lg sm:text-xl font-semibold text-[#33261F] truncate">
            {VIEW_LABELS[activeView]}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <button
          onClick={onNewRecipe}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#4A6650] hover:bg-[#38503D] text-[#FBF8F3] text-sm font-medium rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4A6650] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBF8F3]"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>New Recipe</span>
        </button>
      </div>
    </header>
  );
};
