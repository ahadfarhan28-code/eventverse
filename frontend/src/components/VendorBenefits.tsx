import { ArrowLeft, TrendingUp, Users, Star, DollarSign, Clock, Target, Shield, Zap, User, LogOut } from 'lucide-react';
import { EventverseLogo } from '../components/EventverseLogo';
import { useState } from 'react';
import { User as UserType } from '../App';

interface VendorBenefitsProps {
  onNavigate: (view: 'landing' | 'browse' | 'detail' | 'how-it-works' | 'pricing' | 'vendor-benefits', category?: string) => void;
  onOpenAuth: (mode: 'signin' | 'signup', role: 'customer' | 'vendor') => void;
  currentUser: UserType | null;
  onSignOut: () => void;
  onNavigateHome: () => void;
}

export function VendorBenefits({ onNavigate, onOpenAuth, currentUser, onSignOut, onNavigateHome }: VendorBenefitsProps) {
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);

  const benefits = [
    {
      icon: Users,
      title: 'Reach Thousands of Customers',
      description: 'Get discovered by customers actively searching for event services in your area.'
    },
    {
      icon: TrendingUp,
      title: 'Grow Your Business',
      description: 'Expand your customer base and increase bookings with our powerful platform.'
    },
    {
      icon: Star,
      title: 'Build Your Reputation',
      description: 'Collect reviews and ratings to establish trust and credibility with new clients.'
    },
    {
      icon: DollarSign,
      title: 'Flexible Pricing',
      description: 'Set your own prices and packages. We never take a commission on your earnings.'
    },
    {
      icon: Clock,
      title: 'Save Time',
      description: 'Manage all your bookings and inquiries in one centralized dashboard.'
    },
    {
      icon: Target,
      title: 'Targeted Marketing',
      description: 'Reach customers specifically looking for your type of service.'
    }
  ];



  const features = [
    {
      icon: Zap,
      title: 'Easy Setup',
      description: 'Get your profile up and running in minutes with our simple onboarding process.'
    },
    {
      icon: Shield,
      title: 'Verified Badge',
      description: 'Earn a verified badge to show customers you\'re a trusted professional.'
    },
    {
      icon: TrendingUp,
      title: 'Analytics',
      description: 'Track views, inquiries, and bookings with detailed analytics.'
    }
  ];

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
                        onClick={() => {
                          onNavigateHome();
                          setShowProfileDropdown(false);
                        }}
                        className="w-full px-4 py-2 text-left text-purple-200 hover:bg-purple-600/20 hover:text-white transition-colors"
                      >
                        Dashboard
                      </button>
                      <button 
                        onClick={() => {
                          onSignOut();
                          setShowProfileDropdown(false);
                        }}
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
                    onClick={() => onOpenAuth('signin', 'vendor')}
                    className="text-purple-200 hover:text-white transition-colors"
                  >
                    Sign In
                  </button>
                  <button 
                    onClick={() => onOpenAuth('signup', 'vendor')}
                    className="bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 px-6 py-2 rounded-lg text-white transition-all shadow-lg shadow-purple-500/25"
                  >
                    Register Now
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        


        {/* Hero */}
        <div className="text-center mb-16">
          <h1 className="text-5xl md:text-6xl mb-6 bg-gradient-to-r from-white via-purple-200 to-violet-300 bg-clip-text text-transparent tracking-tight">
            Grow Your Event Business
          </h1>
          <p className="text-xl text-purple-200 max-w-3xl mx-auto mb-8">
            Join thousands of successful vendors using Eventverse to connect with customers and grow their businesses.
          </p>
          {!currentUser && (
            <button 
              onClick={() => onOpenAuth('signup', 'vendor')}
              className="bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 px-8 py-4 rounded-lg text-white text-lg transition-all shadow-lg shadow-purple-500/30"
            >
              Start Your Free Trial
            </button>
          )}
        </div>

        {/* Benefits Grid */}
        <div className="mb-20">
          <h2 className="text-3xl text-white mb-12 text-center">Why Vendors Love Eventverse</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {benefits.map((benefit, index) => {
              const Icon = benefit.icon;
              return (
                <div key={index} className="bg-slate-900/60 border border-purple-500/20 rounded-xl p-8">
                  <div className="w-12 h-12 bg-gradient-to-br from-purple-600 to-violet-600 rounded-xl flex items-center justify-center mb-4">
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-xl text-white mb-3">{benefit.title}</h3>
                  <p className="text-purple-300">{benefit.description}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Features */}
        <div className="mb-20">
          <h2 className="text-3xl text-white mb-12 text-center">Platform Features</h2>
          <div className="grid md:grid-cols-3 gap-8">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <div key={index} className="bg-slate-900/60 border border-purple-500/20 rounded-xl p-8 text-center">
                  <div className="w-16 h-16 bg-gradient-to-br from-purple-600 to-violet-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-purple-500/30">
                    <Icon className="w-8 h-8 text-white" />
                  </div>
                  <h3 className="text-2xl text-white mb-4">{feature.title}</h3>
                  <p className="text-purple-300">{feature.description}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* How It Works */}
        <div className="mb-20">
          <h2 className="text-3xl text-white mb-12 text-center">Getting Started is Easy</h2>
          <div className="grid md:grid-cols-4 gap-8">
            <div className="text-center">
              <div className="w-12 h-12 bg-gradient-to-br from-purple-600 to-violet-600 rounded-full flex items-center justify-center mx-auto mb-4 text-white text-xl">
                1
              </div>
              <h3 className="text-lg text-white mb-2">Sign Up</h3>
              <p className="text-purple-300 text-sm">Create your vendor account in minutes</p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-gradient-to-br from-purple-600 to-violet-600 rounded-full flex items-center justify-center mx-auto mb-4 text-white text-xl">
                2
              </div>
              <h3 className="text-lg text-white mb-2">Build Profile</h3>
              <p className="text-purple-300 text-sm">Add your portfolio</p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-gradient-to-br from-purple-600 to-violet-600 rounded-full flex items-center justify-center mx-auto mb-4 text-white text-xl">
                3
              </div>
              <h3 className="text-lg text-white mb-2">Add Services</h3>
              <p className="text-purple-300 text-sm">Add your services</p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-gradient-to-br from-purple-600 to-violet-600 rounded-full flex items-center justify-center mx-auto mb-4 text-white text-xl">
                4
              </div>
              <h3 className="text-lg text-white mb-2">Start Earning</h3>
              <p className="text-purple-300 text-sm">Receive bookings and grow</p>
            </div>
          </div>
        </div>

        {/* CTA */}
        {!currentUser && (
          <div className="bg-gradient-to-r from-purple-900/40 to-violet-900/40 border border-purple-500/20 rounded-2xl p-12 text-center">
            <h2 className="text-3xl text-white mb-4">Ready to Join Eventverse?</h2>
            <p className="text-xl text-purple-200 mb-8 max-w-2xl mx-auto">
Start your free trial today and see how Eventverse can help grow your event business
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button 
                onClick={() => onOpenAuth('signup', 'vendor')}
                className="bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 px-8 py-3 rounded-lg text-white transition-all shadow-lg shadow-purple-500/30"
              >
                Register as Vendor
              </button>
              <button 
                onClick={() => onNavigate('pricing')}
                className="bg-slate-800/80 hover:bg-slate-700/80 border border-purple-500/30 px-8 py-3 rounded-lg text-white transition-all"
              >
                View Pricing
              </button>
            </div>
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
