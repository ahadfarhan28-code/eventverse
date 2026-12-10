import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Loader2, MessageSquare, TrendingUp, Star, DollarSign, Calendar, Filter } from 'lucide-react';
import { toast } from 'sonner';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import BookingRequestCard from './BookingRequestCard';
import { bookingRequestsAPI } from '../../services/bookingRequestsAPI';
import type { BookingRequest, VendorStats } from '../../types/bookingRequests';

// Fix: add vendor_done, customer_done, completed to the filter type
type FilterStatus =
  | 'all'
  | 'confirmed'
  | 'rejected'
  | 'vendor_done'
  | 'completed';

interface BookingRequestsTabProps {
  onRefresh?: () => void;
}

export default function BookingRequestsTab({ onRefresh }: BookingRequestsTabProps) {
  const [requests, setRequests]   = useState<BookingRequest[]>([]);
  const [stats, setStats]         = useState<VendorStats | null>(null);
  const [loading, setLoading]     = useState(true);
  const [filter, setFilter]       = useState<FilterStatus>('all');

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [requestsRes, statsRes] = await Promise.all([
        bookingRequestsAPI.getVendorRequests(),
        bookingRequestsAPI.getStats(),
      ]);
      setRequests(requestsRes);
      setStats(statsRes);
    } catch {
      toast.error('Failed to load booking requests');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredRequests = requests.filter(
    (req) => filter === 'all' || req.status === filter
  );

  const getCount = (status: string) =>
    requests.filter((req) => req.status === status).length;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-10 h-10 text-purple-500 animate-spin mr-3" />
        <span className="text-white">Loading booking requests…</span>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* ── Stats bar (Hidden per user request) ────────────────────────────── */}
      {/* 
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="bg-gradient-to-br from-blue-500/10 to-purple-500/10 border-blue-500/30 backdrop-blur-md">
          <div className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <MessageSquare className="w-4 h-4 text-blue-400" />
              <span className="text-xs uppercase tracking-wider text-blue-300 font-medium">
                Inquiries
              </span>
            </div>
            <div className="text-3xl font-bold text-white">{stats?.inquiries ?? 0}</div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-emerald-500/10 to-blue-500/10 border-emerald-500/30 backdrop-blur-md">
          <div className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
              <span className="text-xs uppercase tracking-wider text-emerald-300 font-medium">
                Acceptance Rate
              </span>
            </div>
            <div className="text-3xl font-bold text-white">
              {stats?.acceptance_rate ?? '0%'}
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-yellow-500/10 to-orange-500/10 border-yellow-500/30 backdrop-blur-md">
          <div className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <Star className="w-4 h-4 text-yellow-400" />
              <span className="text-xs uppercase tracking-wider text-yellow-300 font-medium">
                Avg Rating
              </span>
            </div>
            <div className="text-3xl font-bold text-white">
              {stats?.avg_rating ?? 0}
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-emerald-500/10 to-green-500/10 border-emerald-500/30 backdrop-blur-md">
          <div className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <DollarSign className="w-4 h-4 text-emerald-400" />
              <span className="text-xs uppercase tracking-wider text-emerald-300 font-medium">
                Earnings
              </span>
            </div>
            <div className="text-3xl font-bold text-white">
              ${stats?.earnings?.toLocaleString() ?? 0}
            </div>
          </div>
        </Card>
      </div> 
      */}

      {/* ── Filter / header row ────────────────────────────────────────────── */}

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-3xl font-bold text-white">Booking Requests</h1>
              <div className="flex gap-2 flex-wrap">
                <Badge className="bg-orange-500/20 text-orange-400 border-orange-500/40">
                  {getCount('rejected')} Rejected
                </Badge>
                <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/40">
                  {getCount('confirmed')} Confirmed
                </Badge>
                
              </div>
            </div>

            <div className="flex gap-2">
              {/* Fix: was missing vendor_done, customer_done, completed options */}
              <Select
                value={filter}
                onValueChange={(value) => setFilter(value as FilterStatus)}
              >
                <SelectTrigger className="w-[200px] bg-slate-800/50 border-slate-700/50">
                  <Filter className="w-4 h-4 mr-2" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Requests</SelectItem>
                  <SelectItem value="confirmed">Confirmed</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                </SelectContent>
              </Select>

              <Button
                variant="outline"
                onClick={fetchData}
                className="border-slate-700/50 hover:bg-slate-800/50"
              >
                Refresh
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* ── Requests list ─────────────────────────────────────────────────── */}
      <div className="grid gap-6">
        {filteredRequests.length > 0 ? (
          filteredRequests.map((request) => (
            <BookingRequestCard
              key={request.id}
              request={request}
              onRefresh={fetchData}
            />
          ))
        ) : (
          <Card className="border-slate-700/50">
            <CardContent className="flex flex-col items-center justify-center py-20 text-center">
              <Calendar className="w-16 h-16 text-slate-500/50 mb-4" />
              <h3 className="text-2xl font-bold text-white mb-2">
                No requests{filter !== 'all' && ` with status "${filter}"`}
              </h3>
              <p className="text-slate-400 mb-6">
                Booking requests from customers will appear here. Share your services to get
                more inquiries!
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}