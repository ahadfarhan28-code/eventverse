import { Calendar, ArrowLeft, CheckCircle, X, HelpCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { useState, useEffect } from 'react';
import { User } from '../App';
import { faqsAPI } from '../services/api';
import { toast } from 'sonner';
import { EventverseLogo } from '../components/EventverseLogo';

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from './ui/accordion';

interface PricingWithFAQProps {
  onNavigate: (view: 'landing' | 'browse' | 'detail' | 'how-it-works' | 'pricing' | 'vendor-benefits', category?: string) => void;
  onOpenAuth: (mode: 'signin' | 'signup', role: 'customer' | 'vendor', tier?: 'basic' | 'professional' | 'enterprise') => void;
  currentUser: User | null;
  onSelectPlan?: (tier: 'basic' | 'professional' | 'enterprise') => void;
}

interface FAQ {
  id: number;
  question: string;
  answer: string | null;
  category: string;
  created_at: string;
}

export function PricingWithFAQ({ onNavigate, onOpenAuth, currentUser, onSelectPlan }: PricingWithFAQProps) {
  const [faqs, setFaqs] = useState<FAQ[]>([]);
  const [loadingFaqs, setLoadingFaqs] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [faqSearch, setFaqSearch] = useState('');

  // Fetch FAQs from API - only get FAQs with answers for public display
  useEffect(() => {
    const fetchFaqs = async () => {
      try {
        setLoadingFaqs(true);
        const data = await faqsAPI.getAll({
          search: faqSearch || undefined,
          category: selectedCategory !== 'all' ? selectedCategory : undefined
        });
        setFaqs(data);
      } catch (error) {
        console.error('Error fetching FAQs:', error);
        // Keep fallback data on error
        setFaqs([
          {
            id: 1,
            question: 'Is it really free for customers?',
answer: 'Yes! Customers never pay any fees to use Eventverse. Browse, contact vendors, and book services completely free.',
            category: 'general',
            created_at: '2025-01-15'
          },
          {
            id: 2,
            question: 'Can I cancel my vendor subscription anytime?',
            answer: 'Yes, you can cancel your subscription at any time with no cancellation fees. You will continue to have access until the end of your current billing period.',
            category: 'subscription',
            created_at: '2025-01-16'
          },
          {
            id: 3,
            question: 'Are there any transaction fees?',
            answer: 'No transaction fees. All payments are handled directly between customers and vendors. We never take a commission on your bookings.',
            category: 'general',
            created_at: '2025-01-17'
          },
          {
            id: 4,
            question: 'What payment methods do you accept?',
            answer: 'We accept all major credit cards (Visa, MasterCard, American Express), debit cards, and PayPal for vendor subscriptions.',
            category: 'payment',
            created_at: '2025-01-18'
          },
          {
            id: 5,
            question: 'Can I upgrade or downgrade my subscription plan?',
            answer: 'Yes! You can upgrade or downgrade your subscription at any time. When upgrading, you will be charged a prorated amount. When downgrading, the change will take effect at the end of your current billing cycle.',
            category: 'subscription',
            created_at: '2025-01-19'
          }
        ]);
      } finally {
        setLoadingFaqs(false);
      }
    };
    fetchFaqs();
  }, [selectedCategory, faqSearch]);

  const handlePlanSelection = (tier: 'basic' | 'professional' | 'enterprise') => {
    if (!currentUser) {
      onOpenAuth('signup', 'vendor', tier);
      return;
    }
    
    if (onSelectPlan) {
      onSelectPlan(tier);
    }
  };

  // Filter FAQs by category
  const filteredFaqs = selectedCategory === 'all' 
    ? faqs 
    : faqs.filter(faq => faq.category === selectedCategory);

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-purple-950/20 to-slate-950">
      {/* Navigation */}
      <nav className="bg-slate-950/80 backdrop-blur-md border-b border-purple-500/20 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <button onClick={() => onNavigate('landing')} className="flex items-center gap-2">
                          <EventverseLogo />
                           </button>
            <div className="flex items-center gap-4">
              {currentUser ? (
                <span className="text-purple-200">Welcome, {currentUser.name}</span>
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
        {/* Hero */}

        <div className="text-center mb-16">
          <h1 className="text-5xl md:text-6xl mb-6 bg-gradient-to-r from-white via-purple-200 to-violet-300 bg-clip-text text-transparent tracking-tight">
            Simple & Transparent 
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
            {!currentUser && (
              <button 
                onClick={() => onOpenAuth('signup', 'customer')}
                className="bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 px-8 py-3 rounded-lg text-white transition-all shadow-lg shadow-purple-500/30"
              >
                Get Started Free
              </button>
            )}
          </div>
        </div>

        {/* Vendor Pricing */}
        <div className="mb-16">
          <h2 className="text-3xl text-white mb-8 text-center">For Vendors</h2>
          <div className="max-w-2xl mx-auto bg-slate-900/60 border border-purple-500/20 rounded-2xl p-12 text-center">
            <div className="text-6xl mb-4 text-white">$0</div>
            <div className="text-2xl text-purple-300 mb-8">Free</div>
            <p className="text-purple-200 mb-8">
            Perfect for getting started</p>
            <div className="space-y-4 mb-8">
              <div className="flex items-center gap-3 justify-center text-purple-200">
                <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>Basic profile listing</span>
                </div>
              <div className="flex items-center gap-3 justify-center text-purple-200">
                <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>Service listings</span>
              </div>
              <div className="flex items-center gap-3 justify-center text-purple-200">
                <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>Customer messaging</span>
              </div>
              <div className="flex items-center gap-3 justify-center text-purple-200">
                <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>Featured listings</span>
              </div>
              <div className="flex items-center gap-3 justify-center text-purple-200">
                <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>Analytics dashboard</span>
              </div>
              
            </div>
              <button 
                onClick={() => handlePlanSelection('basic')}
                className="w-full bg-slate-800/60 hover:bg-slate-700/60 border border-purple-500/30 py-3 rounded-lg text-white transition-all"
              >
                Start Free
              </button>
            </div>
          </div>
        </div>

        {/* FAQ Section */}
        <div className="mt-20 max-w-4xl mx-auto">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-3xl text-white">Frequently Asked Questions</h2>
          </div>

          {/* Category Filter and Search */}
          <div className="flex flex-wrap gap-2 mb-6">
            <input
              type="text"
              placeholder="Search FAQs..."
              value={faqSearch}
              onChange={(e) => setFaqSearch(e.target.value)}
              className="px-4 py-2 rounded-lg bg-slate-800/60 border border-purple-500/30 text-white placeholder-purple-400/50 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
            />
            <button
              onClick={() => setSelectedCategory('all')}
              className={`px-4 py-2 rounded-lg transition-all ${
                selectedCategory === 'all'
                  ? 'bg-purple-600 text-white'
                  : 'bg-slate-800/60 text-purple-300 hover:bg-slate-700/60'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setSelectedCategory('general')}
              className={`px-4 py-2 rounded-lg transition-all ${
                selectedCategory === 'general'
                  ? 'bg-purple-600 text-white'
                  : 'bg-slate-800/60 text-purple-300 hover:bg-slate-700/60'
              }`}
            >
              General
            </button>
            <button
              onClick={() => setSelectedCategory('subscription')}
              className={`px-4 py-2 rounded-lg transition-all ${
                selectedCategory === 'subscription'
                  ? 'bg-purple-600 text-white'
                  : 'bg-slate-800/60 text-purple-300 hover:bg-slate-700/60'
              }`}
            >
              Subscription
            </button>
            <button
              onClick={() => setSelectedCategory('payment')}
              className={`px-4 py-2 rounded-lg transition-all ${
                selectedCategory === 'payment'
                  ? 'bg-purple-600 text-white'
                  : 'bg-slate-800/60 text-purple-300 hover:bg-slate-700/60'
              }`}
            >
              Payment
            </button>
          </div>

          {/* FAQ List using Accordion */}
          {loadingFaqs ? (
            <div className="flex items-center justify-center py-12">
              <div className="w-10 h-10 border-4 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
              <span className="ml-3 text-purple-300">Loading FAQs...</span>
            </div>
          ) : filteredFaqs.length > 0 ? (
            <Accordion type="single" collapsible className="space-y-4">
              {filteredFaqs.map((faq) => (
                <AccordionItem 
                  key={faq.id} 
                  value={`faq-${faq.id}`}
                  className="bg-slate-900/60 border border-purple-500/20 rounded-xl px-6"
                >
                  <AccordionTrigger className="text-xl text-white hover:text-purple-200 hover:no-underline py-6">
                    <div className="flex items-center gap-3 text-left">
                      <span>{faq.question}</span>
                      <span className="ml-2 px-2 py-1 rounded-full text-xs bg-purple-500/20 text-purple-300 border border-purple-500/30">
                        {faq.category}
                      </span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="text-purple-300 pb-6">
                    {faq.answer || 'No answer available yet.'}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          ) : (
            <div className="text-center py-12">
              <HelpCircle className="w-16 h-16 text-purple-400 mx-auto mb-4" />
              <p className="text-purple-300 text-lg">No questions found in this category.</p>
              {faqSearch && (
                <button
                  onClick={() => setFaqSearch('')}
                  className="mt-4 text-purple-400 hover:text-purple-300"
                >
                  Clear search
                </button>
              )}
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

