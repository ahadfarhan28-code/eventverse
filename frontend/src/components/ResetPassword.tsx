import { useState } from 'react';
import { Loader2, CheckCircle, XCircle, Lock } from 'lucide-react';
import { authAPI } from '../services/api';

export function ResetPassword() {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [status, setStatus] = useState<'form' | 'loading' | 'success' | 'error'>('form');
  const [message, setMessage] = useState('');

  const token = new URLSearchParams(window.location.search).get('token');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) {
      setMessage('Passwords do not match.');
      setStatus('error');
      return;
    }
    if (password.length < 6) {
      setMessage('Password must be at least 6 characters.');
      setStatus('error');
      return;
    }
    setStatus('loading');
    try {
      const data = await authAPI.resetPassword(token!, password);
      setMessage(data.message);
      setStatus('success');
    } catch (err: any) {
      setMessage(err?.response?.data?.error || 'Reset failed. Please try again.');
      setStatus('error');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-purple-500/30 rounded-2xl p-10 max-w-md w-full">
        <h2 className="text-white text-2xl text-center mb-6">Set New Password</h2>

        {status === 'success' && (
          <div className="text-center">
            <CheckCircle className="w-12 h-12 text-green-400 mx-auto mb-4" />
            <p className="text-green-300 mb-6">{message}</p>
            <a href="/" className="bg-gradient-to-r from-purple-600 to-violet-600 px-8 py-3 rounded-lg text-white inline-block">
              Go to Login
            </a>
          </div>
        )}

        {status === 'error' && !message.includes('match') && !message.includes('characters') && (
          <div className="text-center">
            <XCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
            <p className="text-red-300 mb-6">{message}</p>
            <a href="/" className="bg-gradient-to-r from-purple-600 to-violet-600 px-8 py-3 rounded-lg text-white inline-block">
              Back to Home
            </a>
          </div>
        )}

        {(status === 'form' || status === 'loading' || (status === 'error' && (message.includes('match') || message.includes('characters')))) && (
          <form onSubmit={handleSubmit} className="space-y-4">
            {message && (
              <p className="text-red-300 text-sm text-center bg-red-900/20 border border-red-500/30 rounded-lg p-3">
                {message}
              </p>
            )}
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-purple-400" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="New password (min 6 chars)"
                required
                minLength={6}
                className="w-full pl-10 pr-4 py-3 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white placeholder-purple-300/50 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
              />
            </div>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-purple-400" />
              <input
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="Confirm new password"
                required
                className="w-full pl-10 pr-4 py-3 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white placeholder-purple-300/50 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
              />
            </div>
            <button
              type="submit"
              disabled={status === 'loading'}
              className="w-full bg-gradient-to-r from-purple-600 to-violet-600 py-3 rounded-lg text-white disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {status === 'loading' ? <><Loader2 className="w-4 h-4 animate-spin" />Resetting...</> : 'Reset Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

