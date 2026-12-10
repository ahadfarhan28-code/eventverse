import { ArrowLeft, Search, Users, CheckCircle, Star, MessageSquare, CreditCard, User, LogOut } from 'lucide-react';
import { EventverseLogo } from '../components/EventverseLogo';
import { useState } from 'react';
import { User as UserType } from '../App';

interface HowItWorksProps {
  onNavigate: (view: 'landing' | 'browse' | 'detail' | 'how-it-works' | 'pricing' | 'vendor-benefits', category?: string) => void;
  onOpenAuth: (mode: 'signin' | 'signup', role: 'customer' | 'vendor') => void;
  currentUser: UserType | null;
  onSignOut: () => void;
  onNavigateHome: () => void;
}

export function HowItWorks({ onNavigate, onOpenAuth, currentUser, onSignOut, onNavigateHome }: HowItWorksProps) {
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);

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
        {/* Sticky floating Back to Home button */}
        


        {/* Hero */}
        <div className="text-center mb-16">
          <h1 className="text-5xl md:text-6xl mb-6 bg-gradient-to-r from-white via-purple-200 to-violet-300 bg-clip-text text-transparent tracking-tight">
            How It Works
          </h1>
          <p className="text-xl text-purple-200 max-w-3xl mx-auto">
            Simple, transparent, and efficient. Get started with Eventverse in just a few steps.
          </p>
        </div>

        {/* For Customers */}
        <div className="mb-20">
          <h2 className="text-3xl text-white mb-12 text-center">For Customers</h2>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-slate-900/60 border border-purple-500/20 rounded-xl p-8 text-center">
              <div className="w-16 h-16 bg-gradient-to-br from-purple-600 to-violet-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-purple-500/30">
                <Search className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-2xl text-white mb-4">1. Search & Browse</h3>
              <p className="text-purple-300 mb-4">
                Browse our extensive directory of verified vendors across all event service categories.
              </p>
              <button
                onClick={() => onNavigate('browse', 'all')}
                className="text-purple-400 hover:text-purple-300 transition-colors"
              >
                Browse Services →
              </button>
            </div>

            <div className="bg-slate-900/60 border border-purple-500/20 rounded-xl p-8 text-center">
              <div className="w-16 h-16 bg-gradient-to-br from-purple-600 to-violet-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-purple-500/30">
                <Star className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-2xl text-white mb-4">2. Compare & Review</h3>
              <p className="text-purple-300 mb-4">
                View detailed profiles, ratings, reviews, and pricing to find the perfect match for your event.
              </p>
            </div>

            <div className="bg-slate-900/60 border border-purple-500/20 rounded-xl p-8 text-center">
              <div className="w-16 h-16 bg-gradient-to-br from-purple-600 to-violet-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-purple-500/30">
                <MessageSquare className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-2xl text-white mb-4">3. Connect & Book</h3>
              <p className="text-purple-300 mb-4">
                Contact vendors directly, discuss your requirements, and secure your booking with confidence.
              </p>
            </div>
          </div>
        </div>

        {/* For Vendors */}
        <div className="mb-16">
          <h2 className="text-3xl text-white mb-12 text-center">For Vendors</h2>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-slate-900/60 border border-purple-500/20 rounded-xl p-8 text-center">
              <div className="w-16 h-16 bg-gradient-to-br from-purple-600 to-violet-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-purple-500/30">
                <Users className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-2xl text-white mb-4">1. Create Profile</h3>
              <p className="text-purple-300 mb-4">
                Sign up and create your vendor profile with your services, pricing, and portfolio.
              </p>
              <button
                onClick={() => onOpenAuth('signup', 'vendor')}
                className="text-purple-400 hover:text-purple-300 transition-colors"
              >
                Register Now →
              </button>
            </div>

            <div className="bg-slate-900/60 border border-purple-500/20 rounded-xl p-8 text-center">
              <div className="w-16 h-16 bg-gradient-to-br from-purple-600 to-violet-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-purple-500/30">
                <CheckCircle className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-2xl text-white mb-4">2. Get Verified</h3>
              <p className="text-purple-300 mb-4">
                Our team reviews your profile to ensure quality and authenticity for our customers.
              </p>
            </div>

            <div className="bg-slate-900/60 border border-purple-500/20 rounded-xl p-8 text-center">
              <div className="w-16 h-16 bg-gradient-to-br from-purple-600 to-violet-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-purple-500/30">
                <CreditCard className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-2xl text-white mb-4">3. Receive Bookings</h3>
              <p className="text-purple-300 mb-4">
                Start receiving booking requests from customers and grow your business.
              </p>
            </div>
          </div>
        </div>

        {/* Features */}
        <div className="bg-slate-900/60 border border-purple-500/20 rounded-xl p-12 mb-16">
          <h2 className="text-3xl text-white mb-8 text-center">Why Choose Eventverse?</h2>
          <div className="grid md:grid-cols-2 gap-8">
            <div className="flex gap-4">
              <CheckCircle className="w-6 h-6 text-green-400 flex-shrink-0 mt-1" />
              <div>
                <h3 className="text-xl text-white mb-2">Verified Vendors</h3>
                <p className="text-purple-300">All vendors are thoroughly vetted and verified for your peace of mind.</p>
              </div>
            </div>
            <div className="flex gap-4">
              <CheckCircle className="w-6 h-6 text-green-400 flex-shrink-0 mt-1" />
              <div>
                <h3 className="text-xl text-white mb-2">Transparent Pricing</h3>
                <p className="text-purple-300">Clear pricing information with no hidden fees or surprises.</p>
              </div>
            </div>
            <div className="flex gap-4">
              <CheckCircle className="w-6 h-6 text-green-400 flex-shrink-0 mt-1" />
              <div>
                <h3 className="text-xl text-white mb-2">Secure Bookings</h3>
                <p className="text-purple-300">Safe and secure booking process with customer protection.</p>
              </div>
            </div>
            <div className="flex gap-4">
              <CheckCircle className="w-6 h-6 text-green-400 flex-shrink-0 mt-1" />
              <div>
                <h3 className="text-xl text-white mb-2">24/7 Support</h3>
                <p className="text-purple-300">Our customer support team is always here to help you.</p>
              </div>
            </div>
          </div>
        </div>

        {/* CTA */}
        {!currentUser && (
          <div className="bg-gradient-to-r from-purple-900/40 to-violet-900/40 border border-purple-500/20 rounded-2xl p-12 text-center">
            <h2 className="text-3xl text-white mb-4">Ready to Get Started?</h2>
            <p className="text-xl text-purple-200 mb-8">
              Join thousands of happy customers and vendors on Eventverse today
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button 
                onClick={() => onOpenAuth('signup', 'customer')}
                className="bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 px-8 py-3 rounded-lg text-white transition-all shadow-lg shadow-purple-500/30"
              >
                Sign Up as Customer
              </button>
              <button 
                onClick={() => onOpenAuth('signup', 'vendor')}
                className="bg-slate-800/80 hover:bg-slate-700/80 border border-purple-500/30 px-8 py-3 rounded-lg text-white transition-all"
              >
                Register as Vendor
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
