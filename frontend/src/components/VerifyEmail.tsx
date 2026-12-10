import { useEffect, useState } from 'react';
import { Loader2, CheckCircle, XCircle } from 'lucide-react';
import { authAPI } from '../services/api';

export function VerifyEmail() {
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get('token');
    if (!token) {
      setStatus('error');
      setMessage('No verification token found.');
      return;
    }
    authAPI.verifyEmail(token)
      .then((data) => {
        setStatus('success');
        setMessage(data.message);
      })
      .catch((err) => {
        setStatus('error');
        setMessage(err?.response?.data?.error || 'Verification failed.');
      });
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center">
      <div className="bg-slate-900 border border-purple-500/30 rounded-2xl p-12 max-w-md w-full text-center">
        {status === 'loading' && (
          <>
            <Loader2 className="w-12 h-12 text-purple-500 animate-spin mx-auto mb-4" />
            <p className="text-white text-xl">Verifying your email...</p>
          </>
        )}
        {status === 'success' && (
          <>
            <CheckCircle className="w-12 h-12 text-green-400 mx-auto mb-4" />
            <h2 className="text-white text-2xl mb-2">Email Verified!</h2>
            <p className="text-purple-300 mb-6">{message}</p>
            <a href="/" className="bg-gradient-to-r from-purple-600 to-violet-600 px-8 py-3 rounded-lg text-white inline-block">
              Go to Login
            </a>
          </>
        )}
        {status === 'error' && (
          <>
            <XCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
            <h2 className="text-white text-2xl mb-2">Verification Failed</h2>
            <p className="text-purple-300 mb-6">{message}</p>
            <a href="/" className="bg-gradient-to-r from-purple-600 to-violet-600 px-8 py-3 rounded-lg text-white inline-block">
              Back to Home
            </a>
          </>
        )}
      </div>
    </div>
  );
}

