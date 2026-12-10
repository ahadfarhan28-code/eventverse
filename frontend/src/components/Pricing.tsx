import { ArrowLeft, CheckCircle, X } from 'lucide-react';
import { EventverseLogo } from '../components/EventverseLogo';

interface PricingProps {
  onNavigate: (view: 'landing' | 'browse' | 'detail' | 'how-it-works' | 'pricing' | 'vendor-benefits', category?: string) => void;
  onOpenAuth: (mode: 'signin' | 'signup', role: 'customer' | 'vendor', tier?: 'basic' | 'professional' | 'enterprise') => void;
}

export function Pricing({ onNavigate, onOpenAuth }: PricingProps) {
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
            </div>
          </div>
        </div>
      </nav>

      

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* customer */}
        <div className="text-center mb-16">
          <h1 className="text-5xl md:text-6xl mb-6 bg-gradient-to-r from-white via-purple-200 to-violet-300 bg-clip-text text-transparent tracking-tight">
            Simple, Transparent Pricing
          </h1>
          <p className="text-xl text-purple-200 max-w-3xl mx-auto">
            For customers, it's always free. Vendors pay only when they grow their business.
          </p>
        </div>

        {/* Customer Pricing */}
        <div className="mb-16">
          <h2 className="text-3xl text-white mb-8 text-center">For Customers</h2>
          <div className="max-w-2xl mx-auto bg-slate-900/60 border border-purple-500/20 rounded-2xl p-12 text-center">
            <div className="text-6xl mb-4 text-white">$0</div>
            <div className="text-2xl text-purple-300 mb-8">Always Free</div>
            <p className="text-purple-200 mb-8">
              Browse, compare, and book vendors with no fees or hidden charges. 100% free for customers.
            </p>
            <div className="space-y-4 mb-8">
              <div className="flex items-center gap-3 justify-center text-purple-200">
                <CheckCircle className="w-5 h-5 text-green-400" />
                Unlimited vendor browsing
              </div>
              <div className="flex items-center gap-3 justify-center text-purple-200">
                <CheckCircle className="w-5 h-5 text-green-400" />
                Direct vendor communication
              </div>
              <div className="flex items-center gap-3 justify-center text-purple-200">
                <CheckCircle className="w-5 h-5 text-green-400" />
                Booking management tools
              </div>
              <div className="flex items-center gap-3 justify-center text-purple-200">
                <CheckCircle className="w-5 h-5 text-green-400" />
                24/7 customer support
              </div>
            </div>
            <button 
              onClick={() => onOpenAuth('signup', 'customer')}
              className="bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 px-8 py-3 rounded-lg text-white transition-all shadow-lg shadow-purple-500/30"
            >
              Get Started Free
            </button>
          </div>
        </div>

        {/* Vendor Pricing */}
        <div>
          <h2 className="text-3xl text-white mb-8 text-center">For Vendors</h2>
          <div className="grid md:grid-cols-3 gap-8">
            {/* Basic */}
            <div className="bg-slate-900/60 border border-purple-500/20 rounded-2xl p-8">
              <h3 className="text-2xl text-white mb-2">Basic</h3>
              <div className="text-4xl text-white mb-2">Free</div>
              <div className="text-purple-400 mb-6">Perfect for getting started</div>
              <div className="space-y-3 mb-8">
                <div className="flex items-start gap-2 text-purple-200">
                  <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>Basic profile listing</span>
                </div>
                <div className="flex items-start gap-2 text-purple-200">
                  <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>Up to 5 service listings</span>
                </div>
                <div className="flex items-start gap-2 text-purple-200">
                  <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>Customer messaging</span>
                </div>
                <div className="flex items-start gap-2 text-purple-300 opacity-50">
                  <X className="w-5 h-5 flex-shrink-0 mt-0.5" />
                  <span>Featured listings</span>
                </div>
                <div className="flex items-start gap-2 text-purple-300 opacity-50">
                  <X className="w-5 h-5 flex-shrink-0 mt-0.5" />
                  <span>Analytics dashboard</span>
                </div>
              </div>
              <button 
                onClick={() => onOpenAuth('signup', 'vendor', 'basic')}
                className="w-full bg-slate-800/60 hover:bg-slate-700/60 border border-purple-500/30 py-3 rounded-lg text-white transition-all"
              >
                Start Free
              </button>
            </div>

            {/* Professional */}
            <div className="bg-gradient-to-b from-purple-900/40 to-slate-900/60 border-2 border-purple-500/50 rounded-2xl p-8 relative">
              <div className="absolute -top-4 left-1/2 transform -translate-x-1/2 bg-gradient-to-r from-purple-600 to-violet-600 px-4 py-1 rounded-full text-sm text-white">
                Popular
              </div>
              <h3 className="text-2xl text-white mb-2">Professional</h3>
              <div className="text-4xl text-white mb-2">$49</div>
              <div className="text-purple-400 mb-6">per month</div>
              <div className="space-y-3 mb-8">
                <div className="flex items-start gap-2 text-purple-200">
                  <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>Enhanced profile listing</span>
                </div>
                <div className="flex items-start gap-2 text-purple-200">
                  <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>Unlimited service listings</span>
                </div>
                <div className="flex items-start gap-2 text-purple-200">
                  <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>Customer messaging</span>
                </div>
                <div className="flex items-start gap-2 text-purple-200">
                  <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>Featured listings</span>
                </div>
                <div className="flex items-start gap-2 text-purple-200">
                  <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>Analytics dashboard</span>
                </div>
                <div className="flex items-start gap-2 text-purple-200">
                  <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>Priority support</span>
                </div>
              </div>
              <button 
                onClick={() => onOpenAuth('signup', 'vendor', 'professional')}
                className="w-full bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 py-3 rounded-lg text-white transition-all shadow-lg shadow-purple-500/30"
              >
                Get Started
              </button>
            </div>

            {/* Enterprise */}
            <div className="bg-slate-900/60 border border-purple-500/20 rounded-2xl p-8">
              <h3 className="text-2xl text-white mb-2">Enterprise</h3>
              <div className="text-4xl text-white mb-2">$149</div>
              <div className="text-purple-400 mb-6">per month</div>
              <div className="space-y-3 mb-8">
                <div className="flex items-start gap-2 text-purple-200">
                  <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>Premium profile listing</span>
                </div>
                <div className="flex items-start gap-2 text-purple-200">
                  <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>Unlimited everything</span>
                </div>
                <div className="flex items-start gap-2 text-purple-200">
                  <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>Customer messaging</span>
                </div>
                <div className="flex items-start gap-2 text-purple-200">
                  <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>Top featured placement</span>
                </div>
                <div className="flex items-start gap-2 text-purple-200">
                  <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>Advanced analytics</span>
                </div>
                <div className="flex items-start gap-2 text-purple-200">
                  <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>Dedicated account manager</span>
                </div>
              </div>
              <button 
                onClick={() => onOpenAuth('signup', 'vendor', 'enterprise')}
                className="w-full bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 py-3 rounded-lg text-white transition-all shadow-lg shadow-purple-500/30"
              >
                Get Started
              </button>
            </div>
          </div>
          
          {/* Coming Soon for Vendors */}
          <div className="mt-12 text-center">
            <span className="inline-block px-6 py-3 bg-purple-600/20 border border-purple-500/30 rounded-full text-purple-300 text-lg">
              🎉 Vendor Features Coming Soon!
            </span>
          </div>
        </div>

        {/* FAQ */}
        <div className="mt-20 max-w-3xl mx-auto">
          <h2 className="text-3xl text-white mb-8 text-center">Frequently Asked Questions</h2>
          <div className="space-y-4">
            <div className="bg-slate-900/60 border border-purple-500/20 rounded-xl p-6">
              <h3 className="text-xl text-white mb-2">Is it really free for customers?</h3>
              <p className="text-purple-300">Yes! Customers never pay any fees to use Eventverse. Browse, contact vendors, and book services completely free.</p>
            </div>
            <div className="bg-slate-900/60 border border-purple-500/20 rounded-xl p-6">
              <h3 className="text-xl text-white mb-2">Can I cancel my vendor subscription anytime?</h3>
              <p className="text-purple-300">Yes, you can cancel your subscription at any time with no cancellation fees.</p>
            </div>
            <div className="bg-slate-900/60 border border-purple-500/20 rounded-xl p-6">
              <h3 className="text-xl text-white mb-2">Are there any transaction fees?</h3>
              <p className="text-purple-300">No transaction fees. All payments are handled directly between customers and vendors.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}