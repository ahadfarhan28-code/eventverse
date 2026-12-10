import { Filter } from 'lucide-react';
import { useState } from 'react';

interface CompareConnectProps {
  onNavigate: (view: 'landing' | 'browse', category?: string, location?: string, minRating?: number, priceRange?: string) => void;
}

const categories = [
  { id: 'Venues', label: 'Venues', icon: '🏛️' },
  { id: 'Catering', label: 'Catering', icon: '🍽️' },
  { id: 'Photography', label: 'Photography', icon: '📷' },
  { id: 'Decoration', label: 'Decoration', icon: '🎀' },
  { id: 'Entertainment', label: 'Entertainment', icon: '🎭' },
  { id: 'Planning', label: 'Planning', icon: '📋' },
];

const priceRanges = [
  { id: 'all', label: 'All Prices', range: '' },
];

export function CompareConnect({ onNavigate }: CompareConnectProps) {
  const [minRating, setMinRating] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedPriceRange, setSelectedPriceRange] = useState<string | null>(null);

  const handleRatingClick = (rating: number) => {
    setMinRating(rating === minRating ? 0 : rating);
  };

  const handleCategoryClick = (categoryId: string) => {
    setSelectedCategory(categoryId === selectedCategory ? null : categoryId);
  };

  const handlePriceClick = (priceId: string) => {
    setSelectedPriceRange(priceId === selectedPriceRange ? null : priceId);
  };

  const handleBrowse = () => {
    // Pass all filters to the browse page
    onNavigate(
      'browse',
      selectedCategory || undefined,
      undefined,
      minRating > 0 ? minRating : undefined,
      selectedPriceRange || undefined
    );
  };

  const activeFiltersCount = [
    minRating > 0 ? 1 : 0,
    selectedCategory ? 1 : 0,
    selectedPriceRange ? 1 : 0,
  ].reduce((a, b) => a + b, 0);

  return (
    <div className="bg-slate-900/40 backdrop-blur-sm border border-purple-500/20 rounded-2xl p-12">
      <div className="text-center mb-8">
        <h2 className="text-4xl text-white mb-4">Compare & Connect</h2>
        <p className="text-xl text-purple-200">
          Filter vendors by category, rating, and price to find your perfect match
        </p>
      </div>
      
      {/* Category Filter */}
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-4">
          <Filter className="w-5 h-5 text-purple-400" />
          <p className="text-purple-300 font-medium">Service Category</p>
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          <span 
            onClick={() => handleCategoryClick('all')}
            className={`px-4 py-2 cursor-pointer transition-all ${
              selectedCategory === null
                ? 'text-white underline'
                : 'text-purple-300 hover:text-white'
            }`}
          >
            All Categories
          </span>
          {categories.map((category) => (
            <span
              key={category.id}
              onClick={() => handleCategoryClick(category.id)}
              className={`px-4 py-2 cursor-pointer transition-all ${
                selectedCategory === category.id
                  ? 'text-white underline'
                  : 'text-purple-300 hover:text-white'
              }`}
            >
              {category.label}
            </span>
          ))}
        </div>
      </div>

      {/* Rating Filter */}
      <div className="mb-8">
        <p className="text-purple-300 mb-4 text-center">Minimum Rating:</p>
        <div className="flex items-center justify-center gap-2 flex-wrap">
          {[1, 2, 3, 4, 5].map((rating) => (
            <span
              key={rating}
              onClick={() => handleRatingClick(rating)}
              className={`px-3 py-1 cursor-pointer transition-all ${
                minRating === rating
                  ? 'text-white underline'
                  : 'text-purple-300 hover:text-white'
              }`}
            >
              {rating}+ Stars
            </span>
          ))}
        </div>
        {minRating > 0 && (
          <p className="text-purple-300 mt-3 text-center">
            Showing vendors with {minRating}+ star ratings
          </p>
        )}
      </div>

      {/* Price Filter */}
      <div className="mb-8">
        <div className="flex items-center justify-center gap-2 flex-wrap">
          <p className="text-purple-300 text-center w-full mb-2">Max Price ($)</p>
          <input
            type="number"
            placeholder="e.g., 5000"
            value={selectedPriceRange || ''}
            onChange={(e) => setSelectedPriceRange(e.target.value || null)}
            className="px-4 py-2 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white placeholder-purple-300/50 focus:outline-none focus:ring-2 focus:ring-purple-500/50 w-40"
          />
          <span
            className="px-4 py-2 text-purple-300 cursor-pointer hover:text-white underline"
          >
            Apply Filters
          </span>
        </div>
        {selectedPriceRange && (
          <p className="text-green-400 mt-3 text-center">
            Showing services at or below ${selectedPriceRange}
          </p>
        )}
      </div>

      {/* Active Filters Summary */}
      {activeFiltersCount > 0 && (
        <div className="mb-6 p-4 bg-purple-900/30 rounded-lg border border-purple-500/30">
          <p className="text-purple-300 text-center mb-2">Active Filters: {activeFiltersCount}</p>
          <div className="flex flex-wrap justify-center gap-2">
            {selectedCategory && (
              <span className="px-3 py-1 bg-purple-600/50 text-white rounded-full text-sm">
                {categories.find(c => c.id === selectedCategory)?.label}
              </span>
            )}
            {minRating > 0 && (
              <span className="px-3 py-1 bg-yellow-600/50 text-white rounded-full text-sm">
                {minRating}+ Stars
              </span>
            )}
            {selectedPriceRange && (
              <span className="px-3 py-1 bg-green-600/50 text-white rounded-full text-sm">
                ${selectedPriceRange} or less
              </span>
            )}
          </div>
        </div>
      )}

      <div className="text-center">
        <button
          onClick={handleBrowse}
          className="bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 px-8 py-4 rounded-lg text-white text-lg transition-all shadow-lg shadow-purple-500/30 hover:shadow-purple-500/50"
        >
          Browse All Services
        </button>
        <p className="text-purple-400/60 text-sm mt-3">
          {activeFiltersCount > 0 
            ? 'Click to apply your filters' 
            : 'Or browse all services without filters'}
        </p>
      </div>
    </div>
  );
}

