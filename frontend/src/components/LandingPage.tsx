import { Search, MapPin, Calendar, Users, Star, Shield, Clock, ChevronDown, User, LogOut, Filter, DollarSign, Info } from 'lucide-react';import { ImageWithFallback } from './figma/ImageWithFallback';
import { useState, useEffect } from 'react';
import { Service, User as UserType } from '../App';
import { allServices } from '../data/services';
import { successStoriesAPI, featuredVendorsAPI } from '../services/api';
import { EventverseLogo } from '../components/EventverseLogo';

interface LandingPageProps {
  onOpenAuth: (mode: 'signin' | 'signup', role: 'customer' | 'vendor') => void;
  onNavigate: (view: 'landing' | 'browse' | 'detail' | 'how-it-works' | 'pricing' | 'vendor-benefits' | 'content', page?: string, location?: string, minRating?: number, priceRange?: string, vendorId?: number) => void;
  onViewService: (service: Service) => void;
  currentUser: UserType | null;
  onSignOut: () => void;
  onNavigateHome?: () => void;
  onNavigateToPortal?: () => void;
}

interface Testimonial {
  id: number;
  title: string;
  description: string;
  rating: number;
  client_name: string;
  vendor_name: string;
  vendor_picture: string;
  image: string;
}

export function LandingPage({ onOpenAuth, onNavigate, onViewService, currentUser, onSignOut, onNavigateHome, onNavigateToPortal }: LandingPageProps) {
  const [searchCategory, setSearchCategory] = useState('');
  const [searchLocation, setSearchLocation] = useState('');
  const [showBrowseDropdown, setShowBrowseDropdown] = useState(false);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [minRating, setMinRating] = useState(0);
  const [maxPrice, setMaxPrice] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filteredServices, setFilteredServices] = useState<Service[]>([]);
  const [showFilteredResults, setShowFilteredResults] = useState(false);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [loadingTestimonials, setLoadingTestimonials] = useState(true);
  const [featuredVendors, setFeaturedVendors] = useState<any[]>([]);
  const [loadingFeaturedVendors, setLoadingFeaturedVendors] = useState(true);

  // Fetch verified testimonials
  useEffect(() => {
    const fetchTestimonials = async () => {
      try {
        setLoadingTestimonials(true);
        const data = await successStoriesAPI.getAll();
        setTestimonials(data);
      } catch (error) {
        console.error('Error fetching testimonials:', error);
      } finally {
        setLoadingTestimonials(false);
      }
    };
    fetchTestimonials();
  }, []);

  // Fetch featured vendors
  useEffect(() => {
    const fetchFeaturedVendors = async () => {
      try {
        setLoadingFeaturedVendors(true);
        const data = await featuredVendorsAPI.getAll();
        
        // If API returns data, use it; otherwise fall back to localStorage
        if (data && data.length > 0) {
          setFeaturedVendors(data);
        } else {
          // Fallback to localStorage
          const stored = localStorage.getItem('featuredVendors');
          if (stored) {
            setFeaturedVendors(JSON.parse(stored));
          }
        }
      } catch (error) {
        console.error('Error fetching featured vendors:', error);
        // Fallback to localStorage on error
        try {
          const stored = localStorage.getItem('featuredVendors');
          if (stored) {
            setFeaturedVendors(JSON.parse(stored));
          }
        } catch (e) {
          console.error('Error reading localStorage:', e);
        }
      } finally {
        setLoadingFeaturedVendors(false);
      }
    };
    fetchFeaturedVendors();
  }, []);

  const categories = [
    {
      name: 'Venues',
      icon: '🏛️',
      image: 'https://images.unsplash.com/photo-1761110787206-2cc164e4913c?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxsdXh1cnklMjBldmVudCUyMHZlbnVlfGVufDF8fHx8MTc2MjYwOTkxOHww&ixlib=rb-4.1.0&q=80&w=1080',
      
    },
    {
      name: 'Catering',
      icon: '🍽️',
      image: 'https://images.unsplash.com/photo-1555244162-803834f70033?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjYXRlcmluZyUyMGZvb2R8ZW58MXx8fHwxNzYyNjc4NzM0fDA&ixlib=rb-4.1.0&q=80&w=1080',
    },
    {
      name: 'Photography',
      icon: '📸',
      image: 'https://images.unsplash.com/photo-1618661148759-0d481c0c2116?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxwcm9mZXNzaW9uYWwlMjBwaG90b2dyYXBoZXJ8ZW58MXx8fHwxNzYyNjE1NjYzfDA&ixlib=rb-4.1.0&q=80&w=1080',
    },
    {
      name: 'Decoration',
      icon: '🎨',
      image: 'https://images.unsplash.com/photo-1587271407850-8d438ca9fdf2?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx3ZWRkaW5nJTIwZGVjb3JhdGlvbnxlbnwxfHx8fDE3NjI2Nzg3MzN8MA&ixlib=rb-4.1.0&q=80&w=1080',
    },
    {
      name: 'Entertainment',
      icon: '🎵',
      image: 'https://images.unsplash.com/photo-1577733563933-0d02086b1a82?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxsaXZlJTIwbXVzaWMlMjBiYW5kfGVufDF8fHx8MTc2MjYyNjYxN3ww&ixlib=rb-4.1.0&q=80&w=1080',
    },
    {
      name: 'Planning',
      icon: '📋',
      image: 'https://images.unsplash.com/photo-1653821355736-0c2598d0a63e?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxldmVudCUyMHBsYW5uaW5nfGVufDF8fHx8MTc2MjY3ODczNHww&ixlib=rb-4.1.0&q=80&w=1080',
    }
  ];

  const displayTestimonials = testimonials;

  // Helper function to extract numeric price from priceRange string
  const extractMaxPrice = (priceRange: string): number => {
    const numbers = priceRange.match(/\d+,?\d*/g);
    if (numbers && numbers.length > 0) {
      const lastNumber = numbers[numbers.length - 1];
      return parseInt(lastNumber.replace(',', ''));
    }
    return 0;
  };

  const handleApplyFilters = () => {
    let results = allServices;
    if (filterCategory !== 'all') {
      results = results.filter(service => service.category === filterCategory);
    }
    if (minRating > 0) {
      results = results.filter(service => service.rating >= minRating);
    }
    if (maxPrice) {
      const priceLimit = parseInt(maxPrice);
      results = results.filter(service => {
        const serviceMaxPrice = extractMaxPrice(service.priceRange);
        return serviceMaxPrice <= priceLimit;
      });
    }
    setFilteredServices(results);
    setShowFilteredResults(true);
  };

  const handleClearFilters = () => {
    setMinRating(0);
    setMaxPrice('');
    setFilterCategory('all');
    setShowFilteredResults(false);
    setFilteredServices([]);
  };

  const handleRatingClick = (rating: number) => {
    setMinRating(rating === minRating ? 0 : rating);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-purple-950/20 to-slate-950">
      {/* Navigation */}
      <nav className="bg-slate-950/80 backdrop-blur-md border-b border-purple-500/20 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-8">
              <button onClick={() => onNavigate('landing')} className="flex items-center gap-2">
                <EventverseLogo />
              </button>
              <div className="hidden md:flex items-center gap-6">
                <div className="relative">
                  <button 
                    onClick={() => setShowBrowseDropdown(!showBrowseDropdown)}
                    className="flex items-center gap-1 text-purple-200 hover:text-white transition-colors"
                  >
                    Browse Services
                    <ChevronDown className="w-4 h-4" />
                  </button>
                  {showBrowseDropdown && (
                    <div className="absolute top-full mt-2 w-48 bg-slate-900 border border-purple-500/30 rounded-lg shadow-xl shadow-purple-500/20 py-2 z-50">
                      <button 
                        onClick={() => { onNavigate('browse', 'all'); setShowBrowseDropdown(false); }}
                        className="w-full px-4 py-2 text-left text-purple-200 hover:bg-purple-600/20 hover:text-white transition-colors"
                      >
                        All Services
                      </button>
                      {categories.map(cat => (
                        <button
                          key={cat.name}
                          onClick={() => { onNavigate('browse', cat.name); setShowBrowseDropdown(false); }}
                          className="w-full px-4 py-2 text-left text-purple-200 hover:bg-purple-600/20 hover:text-white transition-colors"
                        >
                          {cat.icon} {cat.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <button onClick={() => onNavigate('vendor-benefits')} className="text-purple-200 hover:text-white transition-colors">
                  For Vendors
                </button>
                <button onClick={() => onNavigate('how-it-works')} className="text-purple-200 hover:text-white transition-colors">
                  How It Works
                </button>
              </div>
            </div>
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
                        onClick={() => { if (onNavigateToPortal) onNavigateToPortal(); setShowProfileDropdown(false); }}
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
                  <button onClick={() => onOpenAuth('signin', 'customer')} className="text-purple-200 hover:text-white transition-colors">
                    Sign In
                  </button>
                  <button onClick={() => onOpenAuth('signup', 'customer')} className="bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 px-6 py-2 rounded-lg text-white transition-all shadow-lg shadow-purple-500/25">
                    Get Started
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-purple-900/30 via-violet-900/20 to-transparent"></div>
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              "url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPjxkZWZzPjxwYXR0ZXJuIGlkPSJncmlkIiB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHBhdHRlcm5Vbml0cz0idXNlclNwYWNlT25Vc2UiPjxwYXRoIGQ9Ik0gNDAgMCBMIDAgMCAwIDQwIiBmaWxsPSJub25lIiBzdHJva2U9InJnYmEoMTI3LCA2MywgMjU1LCAwLjA1KSIgc3Ryb2tlLXdpZHRoPSIxIi8+PC9wYXR0ZXJuPjwvZGVmcz48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSJ1cmwoI2dyaWQpIi8+PC9zdmc+')",
          }}
        />
        
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <div className="text-center mb-12">
            <h1 className="text-5xl md:text-7xl mb-6 bg-gradient-to-r from-white via-purple-200 to-violet-300 bg-clip-text text-transparent tracking-tight">
              Plan Your Perfect Event
            </h1>
            <p className="text-xl text-purple-200 max-w-2xl mx-auto">
              Connect with top-rated vendors for venues, catering, photography, and more
            </p>
          </div>

          {/* Search Box */}
          <div className="max-w-4xl mx-auto bg-slate-900/60 backdrop-blur-xl p-6 rounded-2xl border border-purple-500/20 shadow-2xl shadow-purple-500/10">
            <div className="grid md:grid-cols-3 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-purple-400" />
                <select
                  value={searchCategory}
                  onChange={(e) => setSearchCategory(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                >
                  <option value="">Event Category</option>
                  <option value="Venues">Venues</option>
                  <option value="Catering">Catering</option>
                  <option value="Photography">Photography</option>
                  <option value="Decoration">Decoration</option>
                  <option value="Entertainment">Entertainment</option>
                  <option value="Planning">Planning</option>
                </select>
              </div>
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-purple-400" />
                <input
                  type="text"
                  placeholder="Location"
                  value={searchLocation}
                  onChange={(e) => setSearchLocation(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white placeholder-purple-300/50 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                />
              </div>
              <button onClick={() => onNavigate('browse', searchCategory || 'all', searchLocation)} className="bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 px-6 py-3 rounded-lg text-white transition-all shadow-lg shadow-purple-500/30">
                Search Services
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Categories Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center mb-12">
          <h2 className="text-4xl mb-4 text-white">Browse by Category</h2>
          <p className="text-purple-300">Explore our wide range of event services</p>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
          {categories.map((category, index) => (
            <div key={index} onClick={() => onNavigate('browse', category.name)} className="group relative overflow-hidden rounded-xl bg-slate-900/60 border border-purple-500/20 hover:border-purple-500/50 transition-all cursor-pointer">
              <div className="aspect-square relative">
                <ImageWithFallback src={category.image} alt={category.name} className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-purple-950/60 to-transparent"></div>
                <div className="absolute inset-0 flex flex-col items-center justify-center p-4">
                  <div className="text-4xl mb-2">{category.icon}</div>
                  <h3 className="text-white text-center mb-1">{category.name}</h3>
                  <p className="text-xs text-purple-300"></p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Featured Vendors */}
      {featuredVendors.length > 0 && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="text-center mb-12">
            <h2 className="text-4xl mb-4 text-white">Featured Vendors</h2>
            <p className="text-white">Top-rated professionals ready to make your event special</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {featuredVendors.map((vendor: any, index: number) => (
              <div
                key={vendor.vendor_id || index}
                className="bg-slate-900/60 border border-purple-500/20 hover:border-purple-500/50 rounded-xl overflow-hidden transition-all hover:shadow-xl hover:shadow-purple-500/20 group flex flex-col"
              >
                {/* Image strip — first 3 service images side by side */}
                <div className="grid grid-cols-3 h-40 overflow-hidden flex-shrink-0">
                  {(vendor.services || []).slice(0, 3).map((service: any, idx: number) => (
                    <div key={idx} className="relative overflow-hidden">
                      <ImageWithFallback
                        src={
                          service.image
                            ? (service.image.startsWith('http')
                                ? service.image
                                : `http://localhost:5000${service.image}`)
                            : 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?w=400&h=300&fit=crop'
                        }
                        alt={service.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute bottom-1 left-1 bg-slate-900/85 backdrop-blur-sm px-1.5 py-0.5 rounded text-xs text-white font-medium">
                        ${service.price_per_person}/p
                      </div>
                    </div>
                  ))}
                  {/* Fill empty image slots */}
                  {Array.from({ length: Math.max(0, 3 - (vendor.services || []).length) }).map((_, idx) => (
                    <div key={`empty-${idx}`} className="bg-slate-800/60 flex items-center justify-center">
                      <span className="text-purple-500/20 text-3xl">✦</span>
                    </div>
                  ))}
                </div>

                {/* Vendor info */}
                <div className="p-5 flex flex-col flex-1">
                  {/* Name + Rating row */}
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="text-white font-semibold text-lg leading-tight flex-1 mr-2">
                      {vendor.vendor_name}
                    </h3>
                    <div className="flex items-center gap-1 flex-shrink-0 bg-yellow-400/10 border border-yellow-400/20 px-2 py-1 rounded-lg">
                      <Star className="w-3.5 h-3.5 text-yellow-400 fill-yellow-400" />
                      <span className="text-white text-sm font-medium">
                        {Number(vendor.vendor_rating || 0).toFixed(1)}
                      </span>
                      
                    </div>
                  </div>

                  {/* Location */}
                  {vendor.location && (
                    <div className="flex items-center gap-1.5 mb-3">
                      <MapPin className="w-3.5 h-3.5 text-purple-400 flex-shrink-0" />
                      <span className="text-purple-400 text-sm truncate">{vendor.location}</span>
                    </div>
                  )}

                  {/* Category badges */}
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {(vendor.categories || []).slice(0, 3).map((cat: string) => (
                      <span
                        key={cat}
                        className="px-2 py-0.5 bg-purple-600/20 border border-purple-500/30 rounded-full text-xs text-purple-300"
                      >
                        {cat}
                      </span>
                    ))}
                  </div>

                 

                  {/* Spacer to push button to bottom */}
                  <div className="flex-1" />

                  {/* View Details & Book */}
                  <button
                    onClick={() => onNavigate('browse', 'all', undefined, undefined, undefined, vendor.vendor_id)}
                    className="w-full bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 py-2.5 rounded-lg text-white text-sm font-medium transition-all shadow-lg shadow-purple-500/20 hover:shadow-purple-500/40"
                  >
                    View Details &amp; Book
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Compare & Connect */}
      <div className="max-w-4xl mx-auto mb-8 px-4 sm:px-6 lg:px-8">
        <h2 className="text-4xl text-white mb-4 text-center">Compare & Connect</h2>
        <p className="text-l  text-purple-800 mb-8 text-center">Find and connect with top-rated vendors for your perfect event</p>
        
        {/* Filter Info Cards - Professional Read-Only Display */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          {/* Service Category */}
          <div className="bg-slate-800/30 border border-purple-500/20 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-3">
              <Filter className="w-4 h-4 text-white" />
              <span className="text-white text-sm font-medium">Service Category</span>
            </div>
            <p className="text-purple-800 text-lg font-semibold">All Categories</p>
            <p className="text-white text-sm mt-1">Venues, Catering, Photography & more</p>
          </div>

          {/* Price Range */}
          <div className="bg-slate-800/30 border border-purple-500/20 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-3">
              <DollarSign className="w-4 h-4 text-white" />
              <span className="text-white text-sm font-medium">Price Range</span>
            </div>
            <p className="text-purple-800 text-lg font-semibold">All Prices</p>
            <p className="text-white text-sm mt-1">Budget to premium options available</p>
          </div>

          {/* Rating */}
          <div className="bg-slate-800/30 border border-purple-500/20 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-3">
              <Star className="w-4 h-4 text-white" />
              <span className="text-white text-sm font-medium">Vendor Rating</span>
            </div>
            <p className="text-purple-800 text-lg font-semibold">All Ratings</p>
            <p className="text-white text-sm mt-1">Filter by rating on services page</p>
          </div>
        </div>

        {/* Info Message */}
        <div className="bg-purple-900/20 border border-purple-500/20 rounded-lg p-4 mb-8">
          <div className="flex items-center justify-center gap-2 text-purple-800">
            <Info className="w-4 h-4" />
            <span>Use the filters on our services page to find vendors by category, price, and rating</span>
          </div>
        </div>

        <div className="text-center mt-8">
          <button onClick={() => onNavigate('browse', 'all')} className="bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 px-8 py-4 rounded-lg text-white text-lg transition-all shadow-lg shadow-purple-500/30 hover:shadow-purple-500/50">
            Browse All Services
          </button>
          <p className="text-black text-sm mt-3">
            Explore all available vendors and use filters to find your perfect match
          </p>
        </div>
      </div>

      {/* How It Works */}
      <div className="bg-slate-900/40 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl mb-4 text-white">How It Works</h2>
            <p className="text-purple-300">Simple steps to your perfect event</p>
          </div>
          <div className="grid md:grid-cols-3 gap-12">
            <div onClick={() => onNavigate('browse', 'all')} className="text-center cursor-pointer group">
              <div className="w-16 h-16 bg-gradient-to-br from-purple-600 to-violet-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-purple-500/30 group-hover:scale-110 transition-transform">
                <Search className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl mb-3 text-white group-hover:text-purple-300 transition-colors">1. Search & Browse</h3>
              <p className="text-purple-300">Find vendors that match your event needs and budget</p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-gradient-to-br from-purple-600 to-violet-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-purple-500/30">
                <Users className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl mb-3 text-white">2. Compare & Connect</h3>
              <p className="text-purple-300">Review profiles, ratings, and communicate directly</p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-gradient-to-br from-purple-600 to-violet-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-purple-500/30">
                <Calendar className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl mb-3 text-white">3. Book & Celebrate</h3>
              <p className="text-purple-300">Secure your vendors and enjoy your perfect event</p>
            </div>
          </div>
        </div>
      </div>

      {/* Testimonials */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center mb-12">
          <h2 className="text-4xl mb-4 text-white">What Our Clients Say</h2>
          <p className="text-purple-300">Trusted by thousands of event planners</p>
        </div>
        <div className="grid md:grid-cols-3 gap-8">
          {displayTestimonials.map((testimonial, index) => (
            <div key={index} className="bg-slate-900/60 border border-purple-500/20 rounded-xl p-6">
              <div className="flex items-center gap-1 mb-4">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className={`w-4 h-4 ${i < (testimonial.rating || 5) ? 'text-yellow-400 fill-yellow-400' : 'text-gray-400'}`} />
                ))}
              </div>
              <p className="text-purple-200 mb-6">{testimonial.description || testimonial.title}</p>
              <div className="flex items-center gap-3">
                <ImageWithFallback
                  src={testimonial.image || testimonial.vendor_picture || 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&h=150&fit=crop'}
                  alt={testimonial.client_name || testimonial.vendor_name}
                  className="w-12 h-12 rounded-full object-cover"
                />
                <div>
                  <div className="text-white">{testimonial.client_name || testimonial.vendor_name}</div>
                  <div className="text-sm text-purple-400">{testimonial.vendor_name ? `${testimonial.vendor_name} Vendor` : 'Customer'}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* CTA Section */}
      {!currentUser && (
        <div className="bg-gradient-to-r from-purple-900/40 to-violet-900/40 border-t border-b border-purple-500/20 py-20">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-4xl mb-6 text-white">Ready to Start Planning?</h2>
            <p className="text-xl text-purple-200 mb-8">
              Join thousands of satisfied customers who found their perfect vendors
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button onClick={() => onOpenAuth('signup', 'customer')} className="bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 px-8 py-3 rounded-lg text-white transition-all shadow-lg shadow-purple-500/30">
                Get Started as Customer
              </button>
              <button onClick={() => onOpenAuth('signup', 'vendor')} className="bg-slate-800/80 hover:bg-slate-700/80 border border-purple-500/30 px-8 py-3 rounded-lg text-white transition-all">
                Register as Vendor
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="bg-slate-950 border-t border-purple-500/20 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-8 mb-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                  <EventverseLogo/>
              </div>
              <p className="text-purple-300 text-sm">Your trusted platform for finding the perfect event vendors</p>
            </div>
            <div>
              <h4 className="text-white mb-4">For Customers</h4>
              <ul className="space-y-2 text-sm text-purple-300">
                <li><button onClick={() => onNavigate('browse', 'all')} className="hover:text-white transition-colors text-left">Browse Services</button></li>
                <li><button onClick={() => onNavigate('how-it-works')} className="hover:text-white transition-colors text-left">How It Works</button></li>
                <li><button onClick={() => onNavigate('pricing')} className="hover:text-white transition-colors text-left">Pricing</button></li>
              </ul>
            </div>
            <div>
              <h4 className="text-white mb-4">For Vendors</h4>
              <ul className="space-y-2 text-sm text-purple-300">
                <li><button onClick={() => onOpenAuth('signup', 'vendor')} className="hover:text-white transition-colors text-left">Register</button></li>
                <li><button onClick={() => onNavigate('vendor-benefits')} className="hover:text-white transition-colors text-left">Vendor Benefits</button></li>
              </ul>
            </div>
            <div>
              <h4 className="text-white mb-4">Company</h4>
              <ul className="space-y-2 text-sm text-purple-300">
                <li><button onClick={() => onNavigate('content', 'about-us')} className="hover:text-white transition-colors text-left">About Us</button></li>
                <li><button onClick={() => onNavigate('content', 'contact')} className="hover:text-white transition-colors text-left">Contact</button></li>
                <li><button onClick={() => onNavigate('content', 'privacy-policy')} className="hover:text-white transition-colors text-left">Privacy Policy</button></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-purple-500/20 pt-8 text-center text-sm text-purple-400">
            <p>&copy; 2026 Eventverse. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}