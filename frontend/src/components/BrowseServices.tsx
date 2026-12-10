import { useState, useEffect } from 'react';
import { Search, MapPin, Star, ArrowLeft, Heart, Loader2, User, LogOut, Filter, X } from 'lucide-react';
import { EventverseLogo } from '../components/EventverseLogo';
import { ImageWithFallback } from './figma/ImageWithFallback';
import { Service, User as UserType } from '../App';
import { servicesAPI } from '../services/api';
import { toast } from 'sonner';

interface BrowseServicesProps {
  selectedCategory: string;
  onCategoryChange: (category: string) => void;
  onNavigate: (view: 'landing' | 'browse' | 'detail' | 'how-it-works' | 'pricing' | 'vendor-benefits', category?: string, location?: string, minRating?: number, priceRange?: string, vendorId?: number) => void;
  onViewService: (service: Service) => void;
  onBookService: (service: Service) => void;
  onOpenAuth: (mode: 'signin' | 'signup', role: 'customer' | 'vendor') => void;
  currentUser: UserType | null;
  onSignOut: () => void;
  onNavigateHome: () => void;
  initialLocation?: string;
  initialMinRating?: number;
  initialPriceRange?: string;
  // NEW: filter by specific vendor (from featured vendor card)
  initialVendorId?: number;
}

export function BrowseServices({
  selectedCategory,
  onCategoryChange,
  onNavigate,
  onViewService,
  onBookService,
  onOpenAuth,
  currentUser,
  onSignOut,
  onNavigateHome,
  initialLocation,
  initialMinRating,
  initialPriceRange,
  initialVendorId,
}: BrowseServicesProps) {
  const [searchTerm, setSearchTerm]           = useState('');
  const [searchLocation, setSearchLocation]   = useState(initialLocation || '');
  const [favorites, setFavorites]             = useState<number[]>([]);
  const [services, setServices]               = useState<Service[]>([]);
  const [loading, setLoading]                 = useState(true);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [minRating, setMinRating]             = useState(initialMinRating || 0);
  const [priceRange, setPriceRange]           = useState(initialPriceRange || '');
  // NEW: vendor filter state
  const [vendorId]                            = useState<number | undefined>(initialVendorId);
  const [vendorName, setVendorName]           = useState<string>('');

  const categories = ['all', 'Venues', 'Catering', 'Photography', 'Decoration', 'Entertainment', 'Planning'];

  // Fetch services from API
  useEffect(() => {
    const fetchServices = async () => {
      try {
        setLoading(true);
        const params: {
          category?: string;
          search?: string;
          minRating?: number;
          location?: string;
          priceRange?: string;
          vendorId?: number;
        } = {};

        if (selectedCategory !== 'all') params.category = selectedCategory;
        if (searchTerm)                  params.search   = searchTerm;
        if (searchLocation)              params.location = searchLocation;
        if (minRating > 0)               params.minRating = minRating;
        if (priceRange)                  params.priceRange = priceRange;
        // NEW: pass vendorId to API if set
        if (vendorId)                    params.vendorId = vendorId;

        const data = await servicesAPI.getAll(params);
        setServices(data);

        // If filtering by vendor, get vendor name from first result
        if (vendorId && data.length > 0 && data[0].vendorName) {
          setVendorName(data[0].vendorName);
        }
      } catch (error) {
        console.error('Error fetching services:', error);
        toast.error('Failed to load services. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    const timeoutId = setTimeout(() => {
      fetchServices();
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [selectedCategory, searchTerm, searchLocation, minRating, priceRange, vendorId]);

  const toggleFavorite = (id: number) => {
    setFavorites(prev =>
      prev.includes(id) ? prev.filter(fid => fid !== id) : [...prev, id]
    );
    toast.info(favorites.includes(id) ? 'Removed from favorites' : 'Added to favorites');
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-purple-950/20 to-slate-950">
      {/* Navigation */}
      <nav className="bg-slate-950/80 backdrop-blur-md border-b border-purple-500/20 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            <button onClick={() => onNavigate('landing')} className="flex items-center gap-2">
              <EventverseLogo />
            </button>
            <div className="flex items-center gap-4">
              {currentUser ? (
                <div className="relative">
                  <button
                    onClick={() => setShowProfileDropdown(!showProfileDropdown)}
                    className="flex items-center gap-2 text-purple-200 hover:text-white transition-colors"
                  >
                    <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-violet-600 rounded-full flex items-center justify-center">
                      <User className="w-4 h-4 text-white" />
                    </div>
                    <span className="hidden md:inline">{currentUser.name}</span>
                  </button>
                  {showProfileDropdown && (
                    <div className="absolute top-full mt-2 right-0 w-48 bg-slate-900 border border-purple-500/30 rounded-lg shadow-xl shadow-purple-500/20 py-2 z-50">
                      <div className="px-4 py-2 border-b border-purple-500/20">
                        <div className="text-white font-medium">{currentUser.name}</div>
                        <div className="text-purple-300 text-sm capitalize">{currentUser.role}</div>
                      </div>
                      <button
                        onClick={() => { onNavigateHome(); setShowProfileDropdown(false); }}
                        className="w-full px-4 py-2 text-left text-purple-200 hover:bg-purple-600/20 hover:text-white transition-colors"
                      >
                        Dashboard
                      </button>
                      <button
                        onClick={() => { onSignOut(); setShowProfileDropdown(false); }}
                        className="w-full px-4 py-2 text-left text-purple-200 hover:bg-purple-600/20 hover:text-white transition-colors flex items-center gap-2"
                      >
                        <LogOut className="w-4 h-4" />
                        Sign Out
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <button
                    onClick={() => onOpenAuth('signin', 'customer')}
                    className="text-purple-200 hover:text-white transition-colors"
                  >
                    Sign In
                  </button>
                  <button
                    onClick={() => onOpenAuth('signup', 'customer')}
                    className="bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 px-6 py-2 rounded-lg text-white transition-all shadow-lg shadow-purple-500/25"
                  >
                    Get Started
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Page title — shows vendor name if filtering by vendor */}
        <div className="mb-8">
          {vendorId ? (
            <>
              <div className="flex items-center gap-3 mb-2">
                <div className="px-3 py-1 bg-purple-600/20 border border-purple-500/30 rounded-full text-purple-300 text-sm">
                  Featured Vendor
                </div>
                <button
                  onClick={() => onNavigate('browse', 'all')}
                  className="text-purple-400 hover:text-white text-sm transition-colors"
                >
                  View all services →
                </button>
              </div>
              <h1 className="text-4xl mb-2 text-white">
                {vendorName || 'Vendor Services'}
              </h1>
              <p className="text-purple-300">
                {services.length} service{services.length !== 1 ? 's' : ''} from this vendor
              </p>
            </>
          ) : (
            <>
              <h1 className="text-4xl mb-4 text-white">
                {selectedCategory === 'all' ? 'All Services' : selectedCategory}
              </h1>
              <p className="text-purple-300">
                Browse {services.length} available service{services.length !== 1 ? 's' : ''}
              </p>
            </>
          )}
        </div>

        {/* Search and Filters — hide vendor filter UI when filtering by vendor */}
        {!vendorId && (
          <div className="bg-slate-900/60 backdrop-blur-xl p-6 rounded-xl border border-purple-500/20 mb-8">
            {/* Primary Filters Row */}
            <div className="flex flex-col md:flex-row gap-4 mb-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-purple-400" />
                <input
                  type="text"
                  placeholder="Search services..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white placeholder-purple-300/50 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                />
              </div>
              <div className="flex-1 relative">
                <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-purple-400" />
                <input
                  type="text"
                  placeholder="Filter by location..."
                  value={searchLocation}
                  onChange={(e) => setSearchLocation(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white placeholder-purple-300/50 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                />
              </div>
              <div className="flex gap-2 overflow-x-auto">
                {categories.map(category => (
                  <button
                    key={category}
                    onClick={() => onCategoryChange(category)}
                    className={`px-4 py-2 rounded-lg whitespace-nowrap transition-all ${
                      selectedCategory === category
                        ? 'bg-purple-600 text-white'
                        : 'bg-slate-800/60 text-purple-300 hover:text-white border border-purple-500/30'
                    }`}
                  >
                    {category === 'all' ? 'All Categories' : category}
                  </button>
                ))}
              </div>
            </div>

            {/* Secondary Filters — Rating and Price */}
            <div className="flex flex-col md:flex-row gap-4 pt-4 border-t border-purple-500/20">
              {/* Rating Filter */}
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <Filter className="w-4 h-4 text-purple-400" />
                  <span className="text-purple-300 text-sm">Minimum Rating:</span>
                  {minRating > 0 && (
                    <button
                      onClick={() => setMinRating(0)}
                      className="ml-auto text-purple-400 hover:text-white transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((rating) => (
                    <button
                      key={rating}
                      onClick={() => setMinRating(rating === minRating ? 0 : rating)}
                      className="p-1 transition-transform hover:scale-110"
                      title={`${rating}+ stars`}
                    >
                      <Star
                        className={`w-6 h-6 ${
                          rating <= minRating
                            ? 'text-yellow-400 fill-yellow-400'
                            : 'text-purple-500/30 hover:text-purple-400'
                        }`}
                      />
                    </button>
                  ))}
                  {minRating > 0 && (
                    <span className="ml-2 text-yellow-400 text-sm font-medium">
                      {minRating}+ stars
                    </span>
                  )}
                </div>
              </div>

              {/* Price Filter */}
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-purple-300 text-sm">Price:</span>
                  {priceRange && (
                    <button
                      onClick={() => setPriceRange('')}
                      className="ml-auto text-purple-400 hover:text-white transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="number"
                    placeholder="Enter price..."
                    value={priceRange}
                    onChange={(e) => setPriceRange(e.target.value)}
                    className="px-3 py-1.5 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white placeholder-purple-300/50 focus:outline-none focus:ring-2 focus:ring-purple-500/50 w-32"
                  />
                  <span className="text-purple-300 text-sm self-center">or less</span>
                </div>
              </div>

              {/* Clear filters */}
              {(minRating > 0 || priceRange) && (
                <div className="flex items-center">
                  <button
                    onClick={() => { setMinRating(0); setPriceRange(''); }}
                    className="px-4 py-2 bg-red-600/20 text-red-400 hover:text-red-300 border border-red-500/30 rounded-lg text-sm transition-all"
                  >
                    Clear All Filters
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* When filtering by vendor — show simple search only */}
        {vendorId && (
          <div className="bg-slate-900/60 backdrop-blur-xl p-4 rounded-xl border border-purple-500/20 mb-8">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-purple-400" />
              <input
                type="text"
                placeholder="Search within vendor services..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white placeholder-purple-300/50 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
              />
            </div>
          </div>
        )}

        {/* Loading */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-10 h-10 text-purple-500 animate-spin" />
            <span className="ml-3 text-purple-300">Loading services...</span>
          </div>
        ) : services.length > 0 ? (
          /* Services Grid */
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {services.map(service => (
              <div
                key={service.id}
                className="group bg-slate-900/60 border border-purple-500/20 hover:border-purple-500/50 rounded-xl overflow-hidden transition-all hover:shadow-xl hover:shadow-purple-500/20"
              >
                <div className="aspect-[4/3] relative overflow-hidden">
                  <ImageWithFallback
                    src={service.image}
                    alt={service.name}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                  />
                  <button
                    onClick={(e) => { e.stopPropagation(); toggleFavorite(service.id); }}
                    className="absolute top-4 right-4 w-10 h-10 bg-slate-900/90 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-purple-600 transition-colors"
                  >
                    <Heart className={`w-5 h-5 ${favorites.includes(service.id) ? 'fill-purple-400 text-purple-400' : 'text-white'}`} />
                  </button>
                  <div className="absolute bottom-4 left-4 bg-slate-900/90 backdrop-blur-sm px-3 py-1 rounded-full text-sm text-purple-300">
                    ${service.price_per_person}/person
                  </div>
                </div>
                <div className="p-6">
                  <div className="text-sm text-purple-400 mb-2">{service.category}</div>
                  <h3 className="text-xl text-white mb-2">{service.name}</h3>
                  <div className="flex items-center gap-2 mb-3">
                    <MapPin className="w-4 h-4 text-purple-400" />
                    <span className="text-sm text-purple-300">{service.location}</span>
                  </div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <Star className="w-5 h-5 text-yellow-400 fill-yellow-400" />
                      <span className="text-white">{service.rating}</span>
                      <span className="text-purple-400">({service.reviews})</span>
                    </div>
                    <span className={`text-sm px-2 py-1 rounded ${
                      service.availability === 'Available'
                        ? 'bg-green-500/20 text-green-400'
                        : 'bg-yellow-500/20 text-yellow-400'
                    }`}>
                      {service.availability}
                    </span>
                  </div>
                  {/* View Details & Book  same as featured vendor card button */}
                  <button
                    onClick={() => onViewService(service)}
                    className="w-full bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 py-2 rounded-lg text-white transition-all"
                  >
                    View Details &amp; Book
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 bg-slate-900/60 border border-purple-500/20 rounded-xl">
            <Search className="w-16 h-16 text-purple-400 mx-auto mb-4" />
            <p className="text-xl text-white mb-2">No services found</p>
            <p className="text-purple-300">Try adjusting your search or filters</p>
          </div>
        )}
      </div>
      {/* Footer — always at bottom */}
      <footer className="bg-slate-950 border-t border-purple-500/20 py-8 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-sm text-purple-400">
          <p>&copy; 2026 Eventverse. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}