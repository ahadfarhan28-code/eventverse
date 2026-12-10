import { useState } from 'react';
import { X, Mail, Lock, User, Loader2, AlertCircle, CheckCircle } from 'lucide-react';
import { authAPI } from '../services/api';
import type { User as AppUser } from '../App';

interface AuthModalProps {
  mode: 'signin' | 'signup';
  role: 'customer' | 'vendor';
  tier?: 'basic' | 'professional' | 'enterprise';
  onClose: () => void;
  //  FIX: receives real user object after successful API call
  onAuthSuccess: (user: AppUser) => void;
}

export function AuthModal({ mode, role, tier, onClose, onAuthSuccess }: AuthModalProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [currentMode, setCurrentMode] = useState(mode);
  const [selectedTier, setSelectedTier] = useState(tier || 'basic');
  // NEW: loading and error states
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verificationSent, setVerificationSent] = useState(false);
  const [verifyUrl, setVerifyUrl] = useState<string | null>(null);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSent, setForgotSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setError(null);
    setLoading(true);

    try {
      let data;
      if (currentMode === 'signup') {
        //  FIX: call real registration API with tier
        data = await authAPI.register({ email, password, name, role, tier: selectedTier });
      } else {
        //  FIX: call real login API
        data = await authAPI.login({ email, password });
      }

      // After successful signup, check if verification is required
      if (currentMode === 'signup' && data.requiresVerification) {
        setError(null);
        setVerifyUrl(data.verifyUrl || null);
        setVerificationSent(true);
        return;
      }

      // API returns { token, user } — token already stored in localStorage by api.ts
      onAuthSuccess(data.user as AppUser);
    } catch (err: unknown) {
      //  FIX: show actual server error messages
      const error = err as { response?: { data?: { error?: string } }; message?: string };
      const message =
        error?.response?.data?.error ||
        error?.message ||
        'Something went wrong. Please try again.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const switchMode = () => {
    setCurrentMode(currentMode === 'signin' ? 'signup' : 'signin');
    setError(null);
  };

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-slate-900 border border-purple-500/30 rounded-2xl max-w-md w-full p-8 relative shadow-2xl shadow-purple-500/20">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-purple-300 hover:text-white transition-colors"
          disabled={loading}
        >
          <X className="w-6 h-6" />
        </button>

        <div className="text-center mb-8">
          <h2 className="text-3xl mb-2 text-white">
            {currentMode === 'signin' ? 'Welcome Back' : 'Create Account'}
          </h2>
          <p className="text-purple-300">
            {currentMode === 'signin' ? 'Sign in' : 'Sign up'} as{' '}
            {role === 'vendor' ? 'a vendor' : 'a customer'}
          </p>
        </div>

        {/*  Error message display */}
        {error && (
          <div className="mb-4 p-3 bg-red-900/30 border border-red-500/40 rounded-lg flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 mt-0.5 flex-shrink-0" />
            <p className="text-red-300 text-sm">{error}</p>
          </div>
        )}

        {/* Verification sent success message */}
        {verificationSent && (
          <div className="mb-4 p-4 bg-green-900/30 border border-green-500/40 rounded-lg text-center space-y-3">
            <CheckCircle className="w-8 h-8 text-green-400 mx-auto mb-2" />
            <p className="text-green-300 font-medium">Check your email!</p>
            <p className="text-green-400 text-sm">
              We sent a verification link to {email}. Click it to activate your account.
            </p>
            {verifyUrl && (
              <div className="pt-2 border-t border-green-500/20">
                <p className="text-green-500 text-xs mb-1">Development mode — click below to verify instantly:</p>
                <a
                  href={verifyUrl}
                  className="inline-block text-sm text-green-300 hover:text-green-200 underline break-all"
                  onClick={() => setTimeout(() => onClose(), 500)}
                >
                  {verifyUrl}
                </a>
              </div>
            )}
          </div>
        )}

        {!verificationSent && (
          <form onSubmit={handleSubmit} className="space-y-4">
            {currentMode === 'signup' && (
              <div>
                <label className="block text-sm text-purple-300 mb-2">Full Name</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-purple-400" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full pl-10 pr-4 py-3 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white placeholder-purple-300/50 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                    required
                    disabled={loading}
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm text-purple-300 mb-2">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-purple-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="w-full pl-10 pr-4 py-3 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white placeholder-purple-300/50 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  required
                  disabled={loading}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm text-purple-300 mb-2">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-purple-400" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-10 pr-4 py-3 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white placeholder-purple-300/50 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  required
                  disabled={loading}
                  minLength={6}
                />
              </div>
            </div>

            {currentMode === 'signin' && (
              <div className="flex items-center justify-between text-sm">
                <label className="flex items-center text-purple-300">
                  <input type="checkbox" className="mr-2" />
                  Remember me
                </label>
                <button
                  type="button"
                  onClick={() => setShowForgotPassword(true)}
                  className="text-purple-400 hover:text-purple-300 transition-colors"
                >
                  Forgot password?
                </button>
              </div>
            )}

            {/*  FIX: Shows loading spinner while API call is in progress */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 py-3 rounded-lg text-white transition-all shadow-lg shadow-purple-500/30 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {currentMode === 'signin' ? 'Signing In...' : 'Creating Account...'}
                </>
              ) : (
                currentMode === 'signin' ? 'Sign In' : 'Create Account'
              )}
            </button>
          </form>
        )}

        {showForgotPassword && (
          <div className="space-y-4">
            <h3 className="text-white text-xl text-center">Reset Password</h3>
            {forgotSent ? (
              <div className="p-4 bg-green-900/30 border border-green-500/40 rounded-lg text-center">
                <CheckCircle className="w-8 h-8 text-green-400 mx-auto mb-2" />
                <p className="text-green-300 font-medium">Reset link sent!</p>
                <p className="text-green-400 text-sm mt-1">
                  Check your inbox and click the link to reset your password.
                </p>
              </div>
            ) : (
              <>
                <p className="text-purple-300 text-sm text-center">
                  Enter your email and we'll send you a reset link.
                </p>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-purple-400" />
                  <input
                    type="email"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="Enter your email"
                    className="w-full pl-10 pr-4 py-3 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white placeholder-purple-300/50 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  />
                </div>
                <button
                  type="button"
                  disabled={loading || !forgotEmail}
                  onClick={async () => {
                    setLoading(true);
                    try {
                      await authAPI.forgotPassword(forgotEmail);
                      setForgotSent(true);
                    } catch {
                      setError('Failed to send reset email. Try again.');
                    } finally {
                      setLoading(false);
                    }
                  }}
                  className="w-full bg-gradient-to-r from-purple-600 to-violet-600 py-3 rounded-lg text-white disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {loading ? <><Loader2 className="w-4 h-4 animate-spin" />Sending...</> : 'Send Reset Link'}
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => { setShowForgotPassword(false); setForgotSent(false); setForgotEmail(''); }}
              className="w-full text-purple-400 hover:text-purple-300 text-sm transition-colors"
            >
              ← Back to Sign In
            </button>
          </div>
        )}

        <div className="mt-6 text-center">
          {!verificationSent ? (
            <p className="text-purple-300 text-sm">
              {currentMode === 'signin' ? "Don't have an account? " : 'Already have an account? '}
              <button
                onClick={switchMode}
                disabled={loading}
                className="text-purple-400 hover:text-purple-300 transition-colors"
              >
                {currentMode === 'signin' ? 'Sign up' : 'Sign in'}
              </button>
            </p>
          ) : (
            <button
              onClick={() => { setVerificationSent(false); setVerifyUrl(null); setCurrentMode('signin'); setError(null); }}
              className="text-purple-400 hover:text-purple-300 transition-colors text-sm"
            >
              Back to Sign In
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
