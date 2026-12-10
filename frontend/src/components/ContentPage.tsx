
import { useState, useEffect } from 'react';
import { Loader2, ArrowLeft, Home } from 'lucide-react';
import { EventverseLogo } from '../components/EventverseLogo';

import { contentAPI } from '../services/api';


interface ContentPageProps {
  pageName: string;
  onNavigate: (view: 'landing' | 'browse' | 'detail' | 'how-it-works' | 'pricing' | 'vendor-benefits' | 'content', page?: string) => void;
  onNavigateHome: () => void;
}

export function ContentPage({ pageName, onNavigate, onNavigateHome }: ContentPageProps) {
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Map page names to display titles
  const pageTitles: Record<string, string> = {
    'about-us': 'About Us',
    'contact': 'Contact Us',
    'privacy-policy': 'Privacy Policy'
  };

  useEffect(() => {
    const fetchContent = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await contentAPI.get(pageName);
        setContent(data.content || '');
      } catch (err) {
        console.error('Error fetching content:', err);
        setError('Content not found or unavailable');
      } finally {
        setLoading(false);
      }
    };
    fetchContent();
  }, [pageName]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-950 via-purple-950/20 to-slate-950">
        <nav className="bg-slate-950/80 backdrop-blur-md border-b border-purple-500/20 sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
              <div className="flex items-center gap-2">
                <button onClick={onNavigateHome} className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-violet-600 rounded-lg flex items-center justify-center">
                    <EventverseLogo />
                  </div>
                  <span className="text-xl text-white">Eventverse</span>
                </button>
              </div>
              <button
                onClick={onNavigateHome}
                className="flex items-center gap-2 text-purple-200 hover:text-white transition-colors"
              >
                <Home className="w-5 h-5" />
                Home
              </button>
            </div>
          </div>
        </nav>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="w-10 h-10 text-purple-500 animate-spin" />
          <span className="ml-3 text-purple-300">Loading content...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-purple-950/20 to-slate-950 flex flex-col">
      {/* Navigation */}
      <nav className="bg-slate-950/80 backdrop-blur-md border-b border-purple-500/20 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            <div className="flex items-center gap-2">
              <button onClick={onNavigateHome} className="flex items-center gap-2">
                <EventverseLogo />
              </button>
            </div>
            <div className="flex items-center gap-4">
              <button
                onClick={onNavigateHome}
                className="flex items-center gap-2 text-purple-200 hover:text-white transition-colors"
              >
                <Home className="w-5 h-5" />
                Home
              </button>
            </div>
          </div>
        </div>
      </nav>

      

      {/* Content — grows to fill space, pushing footer down */}
      <div className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-12">

        <h1 className="text-4xl md:text-5xl mb-8 text-white">
          {pageTitles[pageName] || pageName}
        </h1>

        {error ? (
          <div className="bg-slate-900/60 border border-purple-500/20 rounded-xl p-8 text-center">
            <p className="text-purple-300 text-lg">{error}</p>
            <p className="text-purple-400 mt-4">
              This content is currently being updated. Please check back later.
            </p>
          </div>
        ) : content ? (
          <div className="bg-slate-900/60 border border-purple-500/20 rounded-xl p-8">
            <div className="prose prose-invert prose-purple max-w-none">
              {(() => {
                // Handle JSON content stored as string
                try {
                  const parsed = JSON.parse(content);
                  if (typeof parsed === 'object' && parsed !== null) {
                    return Object.entries(parsed).map(([key, value], index) => (
                      key !== 'title' ? (
                        <div key={index} className="mb-4">
                          <span className="text-purple-400 text-sm uppercase tracking-wider font-medium capitalize">
                            {key.replace(/_/g, ' ')}
                          </span>
                          <p className="text-purple-200 leading-relaxed mt-1">
                            {String(value)}
                          </p>
                        </div>
                      ) : null
                    ));
                  }
                } catch {
                  // Not JSON — render as plain text paragraphs
                }
                return content.split('\n').map((paragraph, index) => (
                  paragraph.trim() ? (
                    <p key={index} className="text-purple-200 mb-4 leading-relaxed">
                      {paragraph}
                    </p>
                  ) : (
                    <br key={index} />
                  )
                ));
              })()}
            </div>
          </div>
        ) : (
          <div className="bg-slate-900/60 border border-purple-500/20 rounded-xl p-8 text-center">
            <p className="text-purple-300 text-lg">
              No content available for this page yet.
            </p>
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