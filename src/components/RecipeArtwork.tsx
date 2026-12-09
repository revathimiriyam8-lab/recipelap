import React, { useState } from 'react';
import { Recipe } from '../types/kitchen';

interface RecipeArtworkProps {
  recipe: Pick<Recipe, 'title' | 'category' | 'imageUrl' | 'illustrationKey'>;
  className?: string;
}

/** Renders recipe photography with graceful fallback artwork. */
export const RecipeArtwork: React.FC<RecipeArtworkProps> = ({ recipe, className = '' }) => {
  const [imgError, setImgError] = useState(false);

  if (recipe.imageUrl && !imgError) {
    return (
      <img
        src={recipe.imageUrl}
        alt={recipe.title}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  const key = recipe.illustrationKey ?? 'bowl';
  const isOats = key === 'oats' || recipe.category === 'Breakfast';
  const isSoup = key === 'soup';

  return (
    <div
      className={`w-full h-full flex flex-col items-center justify-center bg-[#F3EDE2] text-[#59463B] relative overflow-hidden select-none ${className}`}
      role="img"
      aria-label={recipe.title}
    >
      <svg
        viewBox="0 0 320 240"
        className="w-full h-full"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect width="320" height="240" fill="#F3EDE2" />
        <circle cx="160" cy="120" r="78" fill="#EAE1D2" />
        {isOats ? (
          <>
            {/* Glass jar silhouette */}
            <rect
              x="120"
              y="70"
              width="80"
              height="108"
              rx="14"
              fill="#FBF8F3"
              stroke="#59463B"
              strokeWidth="2.5"
            />
            <rect
              x="114"
              y="58"
              width="92"
              height="14"
              rx="4"
              fill="#4A6650"
              stroke="#38503D"
              strokeWidth="2"
            />
            <path d="M122 122 Q160 132 198 122 L198 164 Q160 172 122 164 Z" fill="#E2D9C8" />
            <circle cx="144" cy="140" r="3" fill="#33261F" />
            <circle cx="164" cy="148" r="2.5" fill="#33261F" />
            <circle cx="176" cy="136" r="3" fill="#33261F" />
            <path d="M138 110 C148 96, 172 96, 182 110" stroke="#BF553A" strokeWidth="3" strokeLinecap="round" />
          </>
        ) : isSoup ? (
          <>
            {/* Dutch oven pot */}
            <path
              d="M95 112 H225 L215 168 C213 176 205 182 196 182 H124 C115 182 107 176 105 168 Z"
              fill="#BF553A"
              stroke="#33261F"
              strokeWidth="2.5"
            />
            <path d="M84 120 H96 M224 120 H236" stroke="#33261F" strokeWidth="3.5" strokeLinecap="round" />
            <ellipse cx="160" cy="112" rx="65" ry="12" fill="#F8E8E3" stroke="#33261F" strokeWidth="2.5" />
            <circle cx="142" cy="112" r="5" fill="#4A6650" />
            <circle cx="166" cy="114" r="4" fill="#FBF8F3" />
            <circle cx="182" cy="110" r="4.5" fill="#4A6650" />
            <path d="M135 84 Q140 74 135 64" stroke="#7B675B" strokeWidth="2" strokeLinecap="round" />
            <path d="M160 80 Q165 68 160 58" stroke="#7B675B" strokeWidth="2" strokeLinecap="round" />
            <path d="M185 84 Q190 74 185 64" stroke="#7B675B" strokeWidth="2" strokeLinecap="round" />
          </>
        ) : (
          <>
            {/* Ceramic bowl & botanical sprig */}
            <path
              d="M90 116 H230 C226 156 198 180 160 180 C122 180 94 156 90 116 Z"
              fill="#FBF8F3"
              stroke="#33261F"
              strokeWidth="2.5"
            />
            <path d="M115 116 C125 94, 155 92, 165 116" fill="#4A6650" />
            <path d="M150 116 C165 92, 200 94, 210 116" fill="#BF553A" />
            <path d="M140 82 Q160 66 184 74" stroke="#4A6650" strokeWidth="2.5" strokeLinecap="round" />
          </>
        )}
      </svg>
    </div>
  );
};
