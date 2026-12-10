import React, { useState } from 'react';

interface QuoteRequest {
  id: number;
  service_name?: string;
  vendor_name?: string;
  customer_name?: string;
  customer_email?: string;
  number_of_persons?: number;
  event_date: string;
  notes?: string;
  quoted_price?: number;
  quote_notes?: string;
  status: 'quote_requested' | 'quote_sent' | 'confirmed' | 'rejected';
  created_at: string;
  category?: string;
  image?: string;
}

interface QuoteRequestCardProps {
  request: QuoteRequest;
  userRole: 'customer' | 'vendor' | 'admin';
  onAccept?: (id: number) => void;
  onReject?: (id: number) => void;
  onSubmitQuote?: (id: number, price: number, notes: string) => void;
  loading?: boolean;
}

export function QuoteRequestCard({ request, userRole, onAccept, onReject, onSubmitQuote, loading }: QuoteRequestCardProps) {
  const [showQuoteForm, setShowQuoteForm] = useState(false);
  const [quotePrice, setQuotePrice] = useState('');
  const [quoteNotes, setQuoteNotes] = useState('');

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmed': 
        return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'quote_sent': 
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'rejected': 
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      default: 
        return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'quote_requested': 
        return 'Pending Quote';
      case 'quote_sent': 
        return 'Quote Received';
      case 'confirmed': 
        return 'Confirmed';
      case 'rejected': 
        return 'Rejected';
      default: 
        return status;
    }
  };

  const handleSubmitQuote = () => {
    if (quotePrice && onSubmitQuote) {
      onSubmitQuote(request.id, parseFloat(quotePrice), quoteNotes);
      setShowQuoteForm(false);
      setQuotePrice('');
      setQuoteNotes('');
    }
  };

  return (
    <div className="bg-slate-900/60 border border-purple-500/20 rounded-xl p-6">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="text-xl text-white">{request.service_name || 'Service'}</h3>
          {userRole === 'customer' && request.vendor_name && (
            <p className="text-purple-300">Vendor: {request.vendor_name}</p>
          )}
          {userRole === 'vendor' && request.customer_name && (
            <p className="text-purple-300">Customer: {request.customer_name}</p>
          )}
          {userRole === 'admin' && (
            <div className="text-purple-300">
              <p>Customer: {request.customer_name || 'Unknown'}</p>
              <p>Vendor: {request.vendor_name || 'Unknown'}</p>
            </div>
          )}
        </div>
        <span className={`px-3 py-1 rounded-full text-sm border ${getStatusColor(request.status)}`}>
          {getStatusLabel(request.status)}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="bg-slate-800/60 p-3 rounded-lg">
          <div className="text-sm text-purple-400">Event Date</div>
          <div className="text-white">
            {request.event_date ? new Date(request.event_date).toLocaleDateString() : 'N/A'}
          </div>
        </div>
        {request.number_of_persons && (
          <div className="bg-slate-800/60 p-3 rounded-lg">
            <div className="text-sm text-purple-400">Guests</div>
            <div className="text-white">{request.number_of_persons}</div>
          </div>
        )}
        {request.notes && (
          <div className="col-span-2 bg-slate-800/60 p-3 rounded-lg">
            <div className="text-sm text-purple-400">Notes</div>
            <div className="text-white">{request.notes}</div>
          </div>
        )}
        {request.quoted_price && (
          <div className="col-span-2 bg-green-500/10 p-3 rounded-lg border border-green-500/30">
            <div className="text-sm text-green-400">Quoted Price</div>
            <div className="text-2xl text-white font-bold">
              ${parseFloat(String(request.quoted_price)).toFixed(2)}
            </div>
            {request.quote_notes && (
              <div className="text-purple-300 mt-2">{request.quote_notes}</div>
            )}
          </div>
        )}
      </div>

      {/* Vendor: Submit Quote Form */}
      {userRole === 'vendor' && request.status === 'quote_requested' && !showQuoteForm && (
        <button 
          onClick={() => setShowQuoteForm(true)}
          className="px-4 py-2 bg-purple-600 hover:bg-purple-500 rounded-lg text-white transition-colors"
        >
          Send Quote
        </button>
      )}

      {userRole === 'vendor' && request.status === 'quote_requested' && showQuoteForm && (
        <div className="space-y-3">
          <div>
            <label className="block text-sm text-purple-300 mb-1">Price ($) *</label>
            <input
              type="number"
              value={quotePrice}
              onChange={(e) => setQuotePrice(e.target.value)}
              placeholder="Enter custom price"
              className="w-full px-4 py-2 bg-slate-800 border border-purple-500/30 rounded-lg text-white"
            />
          </div>
          <div>
            <label className="block text-sm text-purple-300 mb-1">Notes (optional)</label>
            <textarea
              value={quoteNotes}
              onChange={(e) => setQuoteNotes(e.target.value)}
              placeholder="Add notes for the customer"
              className="w-full px-4 py-2 bg-slate-800 border border-purple-500/30 rounded-lg text-white"
              rows={2}
            />
          </div>
          <div className="flex gap-2">
            <button 
              onClick={handleSubmitQuote}
              disabled={!quotePrice || loading}
              className="px-4 py-2 bg-green-600 hover:bg-green-500 rounded-lg text-white disabled:opacity-50"
            >
              {loading ? 'Sending...' : 'Submit Quote'}
            </button>
            <button 
              onClick={() => {
                setShowQuoteForm(false);
                setQuotePrice('');
                setQuoteNotes('');
              }}
              className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-white"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Customer: Accept/Reject buttons */}
      {userRole === 'customer' && request.status === 'quote_sent' && (
        <div className="flex gap-3">
          <button 
            onClick={() => onAccept?.(request.id)}
            disabled={loading}
            className="px-4 py-2 bg-green-600 hover:bg-green-500 rounded-lg text-white disabled:opacity-50"
          >
            {loading ? 'Processing...' : 'Accept Quote'}
          </button>
          <button 
            onClick={() => onReject?.(request.id)}
            disabled={loading}
            className="px-4 py-2 bg-red-600/20 hover:bg-red-600/30 border border-red-500/30 rounded-lg text-red-400 disabled:opacity-50"
          >
            Reject
          </button>
        </div>
      )}

      <div className="text-sm text-purple-400 mt-4">
        Requested on {new Date(request.created_at).toLocaleDateString()}
      </div>
    </div>
  );
}

export default QuoteRequestCard;

