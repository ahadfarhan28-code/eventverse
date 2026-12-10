import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader } from '../../ui/card';
import { Badge } from '../../ui/badge';
import { Button } from '../../ui/button';
import { Loader2, MessageSquare, TrendingUp, Star, DollarSign, Calendar, Filter } from 'lucide-react';
import { toast } from 'sonner';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../ui/select';
import BookingRequestCard from '../vendor/BookingRequestCard';
import { bookingRequestsAPI } from '../../services/bookingRequestsAPI';
import type { BookingRequest } from '../../types/bookingRequests';

const getStatusColor = (status: string) => {
  switch (status) {
    case 'confirmed':
      return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40';
    case 'quote_requested':
      return 'bg-blue-500/20 text-blue-400 border-blue-500/40';
    case 'quote_sent':
      return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/40';
    case 'completed':
      return 'bg-green-500/20 text-green-400 border-green-500/40';
    case 'rejected':
      return 'bg-red-500/20 text-red-400 border-red-500/40';
    default:
      return 'bg-gray-500/20 text-gray-400 border-gray-500/40';
  }
};

export default function QuoteRequestsTab() {
  const [requests, setRequests] = useState<BookingRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'quote_requested' | 'quote_sent' | 'confirmed' | 'rejected' | 'vendor_done' | 'customer_done' | 'completed'>('all');

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const requestsRes = await bookingRequestsAPI.getCustomerRequests();
      setRequests(requestsRes);
    } catch (error) {
      toast.error('Failed to load quote requests');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredRequests = requests.filter((req) => filter === 'all' || req.status === filter);

  const getStatusCount = (status: string) => requests.filter((req) => req.status === status).length;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-10 h-10 text-purple-500 animate-spin mr-3" />
        <span className="text-white">Loading quote requests...</span>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="bg-gradient-to-br from-blue-500/10 to-purple-500/10 border-blue-500/30 backdrop-blur-md">
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2 mb-1">
              <MessageSquare className="w-4 h-4 text-blue-400" />
              <span className="text-xs uppercase tracking-wider text-blue-300 font-medium">Total Requests</span>
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-white">{requests.length}</div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-emerald-500/10 to-blue-500/10 border-emerald-500/30 backdrop-blur-md">
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2 mb-1">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
              <span className="text-xs uppercase tracking-wider text-emerald-300 font-medium">Confirmed</span>
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-white">{getStatusCount('confirmed')}</div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-yellow-500/10 to-orange-500/10 border-yellow-500/30 backdrop-blur-md">
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2 mb-1">
              <Star className="w-4 h-4 text-yellow-400" />
              <span className="text-xs uppercase tracking-wider text-yellow-300 font-medium">Completed</span>
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-white">{getStatusCount('completed')}</div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-emerald-500/10 to-green-500/10 border-emerald-500/30 backdrop-blur-md">
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2 mb-1">
              <DollarSign className="w-4 h-4 text-emerald-400" />
              <span className="text-xs uppercase tracking-wider text-emerald-300 font-medium">Total Spent</span>
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-white">$0</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-bold text-white">My Quote Requests</h1>
              <div className="flex gap-2">
                <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/40">
                  {getStatusCount('quote_requested')} Pending
                </Badge>
                <Badge className="bg-yellow-500/20 text-yellow-400 border-yellow-500/40">
                  {getStatusCount('quote_sent')} Quotes Received
                </Badge>
                <Badge className="bg-purple-500/20 text-purple-400 border-purple-500/40">
                  {getStatusCount('confirmed')} Confirmed
                </Badge>
              </div>
            </div>
            <div className="flex gap-2">
              <Select value={filter} onValueChange={(value: any) => setFilter(value)}>
                <SelectTrigger className="w-[180px] bg-slate-800/50 border-slate-700/50">
                  <Filter className="w-4 h-4 mr-2" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Requests</SelectItem>
                  <SelectItem value="quote_requested">Pending Quotes</SelectItem>
                  <SelectItem value="quote_sent">Quotes Received</SelectItem>
                  <SelectItem value="confirmed">Confirmed</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                  <SelectItem value="vendor_done">Vendor Done</SelectItem>
                  <SelectItem value="customer_done">Customer Done</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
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

      <div className="grid gap-6">
              {filteredRequests.length > 0 ? (
          filteredRequests.map((request) => (
            <div key={request.id} className="bg-slate-900/60 border border-purple-500/20 rounded-xl p-6">
              <div className="flex items-center gap-3 mb-4">
                <h3 className="text-xl font-bold text-white flex-1">{request.customer_name || 'Customer'}</h3>
                <Badge className={`px-3 py-1 rounded-full text-sm ${getStatusColor(request.status)}`}>
                  {request.status.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                </Badge>
              </div>
              <p className="text-purple-300 mb-4">{request.service_name}</p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm mb-4">
                <div>
                  <span className="text-purple-400 block mb-1">Event Date</span>
                  <span className="text-white font-medium">{new Date(request.event_date).toLocaleDateString()}</span>
                </div>
                <div>
                  <span className="text-purple-400 block mb-1"># Persons</span>
                  <span className="text-white font-medium">{request.number_of_persons || 'TBD'}</span>
                </div>
                <div>
                  <span className="text-purple-400 block mb-1">Price/Person</span>
                  <span className="text-white font-medium">${request.price_per_person?.toLocaleString() || 'TBD'}</span>
                </div>
                <div>
                  <span className="text-purple-400 block mb-1">Total</span>
                  <span className="text-emerald-400 font-bold">${request.total_amount?.toLocaleString() || 'TBD'}</span>
                </div>
              </div>
              {request.notes && (
                <div className="bg-slate-800/60 p-4 rounded-lg mb-4">
                  <span className="text-purple-400 block mb-2 font-medium">[n]</span>
                  <p className="text-purple-200">{request.notes}</p>
                </div>
              )}
              {request.status === 'quote_requested' && (
                <div className="text-center py-8 text-purple-400">
                  <p>Waiting for vendor quote...</p>
                </div>
              )}
              {request.status === 'quote_sent' && (
                <div className="flex gap-3">
                  <Button className="flex-1 bg-emerald-600 hover:bg-emerald-500">
                    Accept
                  </Button>
                  <Button variant="destructive" className="flex-1">
                    Decline
                  </Button>
                </div>
              )}
              {request.status === 'confirmed' && (
                <Button className="w-full bg-indigo-600 hover:bg-indigo-500">
                  Mark Service Done
                </Button>
              )}
            </div>
          ))
        ) : (
          <Card className="border-slate-700/50">
            <CardContent className="flex flex-col items-center justify-center py-20 text-center">
              <Calendar className="w-16 h-16 text-slate-500/50 mb-4" />
              <h3 className="text-2xl font-bold text-white mb-2">No quote requests {filter !== 'all' && `in "${filter}" status`}</h3>
              <p className="text-slate-400 mb-6">Quote requests you sent to vendors will appear here.</p>
              <Button variant="outline" className="border-slate-700/50">
                Browse Services
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
