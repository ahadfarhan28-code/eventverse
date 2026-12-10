import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { bookingRequestsAPI } from '../../services/bookingRequestsAPI';
import { messagesAPI } from '../../services/api';
import type { BookingRequest } from '../../types/bookingRequests';

const BookingRequestCard = ({
  request,
  onRefresh,
}: {
  request: BookingRequest;
  onRefresh: () => void;
}) => {
  const [submitting, setSubmitting] = React.useState(false);

  // Dynamic status badge helper
  const getStatusBadge = () => {
    const statusMap: Record<string, { text: string; className: string }> = {
      quote_requested: { text: 'Pending', className: 'bg-blue-500/20 text-blue-400 border-blue-500/30' },
      quote_sent: { text: 'Quoted', className: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30' },
      confirmed: { text: 'Confirmed', className: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' },
      vendor_done: { text: 'Done by Me', className: 'bg-purple-500/20 text-purple-400 border-purple-500/30' },
      customer_done: { text: 'Done by Customer', className: 'bg-indigo-500/20 text-indigo-400 border-indigo-500/30' },
      completed: { text: 'Completed', className: 'bg-green-500/20 text-green-400 border-green-500/40' },
      rejected: { text: 'Rejected', className: 'bg-red-500/20 text-red-400 border-red-500/30' },
    };
    const badge = statusMap[request.status] || statusMap.quote_requested;
    return (
      <Badge className={badge.className}>
        {badge.text}
      </Badge>
    );
  };

  // Dynamic action buttons
  const getActionButtons = () => {
    if (['completed', 'rejected'].includes(request.status)) {
      return null; // No actions for final states
    }

    if (request.status === 'confirmed' || request.status === 'customer_done') {
      // Mark as Done + Contact Customer
      return (
        <div className="flex gap-3">
          <Button 
            className="flex-1 bg-purple-600 hover:bg-purple-500 text-white font-semibold h-12"
            onClick={async () => {
              setSubmitting(true);
              try {
                await bookingRequestsAPI.vendorDoneBooking(request.id);
                toast.success('Service marked as done!');
                onRefresh();
              } catch {
                toast.error('Failed to update');
              } finally {
                setSubmitting(false);
              }
            }}
            disabled={submitting || request.vendor_done}
          >
            {submitting ? <Loader2 className="animate-spin mr-2 h-4 w-4" /> : null}
            {request.vendor_done ? 'Service Done by Me' : 'Mark as Done'}
          </Button>
          <Button 
            className="flex-1 bg-blue-600 hover:bg-blue-500 text-white font-semibold h-12"
            onClick={async () => {
              // Contact customer via messages API (vendor sends to customer)
              try {
                await messagesAPI.sendFromVendor({ 
                  customerId: request.customer_id, 
                  bookingId: request.id, 
                  subject: 'Service Update', 
                  message: 'Hi! Service completed. Please confirm if satisfied.' 
                });
                toast.success('Message sent to customer!');
              } catch (error: any) {
                console.error('🚨 Send Message FAILED:', {
                  customerId: request.customer_id,
                  bookingId: request.id,
                  status: error.response?.status,
                  data: error.response?.data,
                });
                toast.error('Failed to send message');
              }
            }}
            disabled={submitting}
          >
            Contact Customer
          </Button>
        </div>
      );
    }

    // Default: Accept/Reject for pending/quoted
    return (
      <div className="flex gap-3">
        <Button 
          className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold h-12"
          onClick={async () => {
            setSubmitting(true);
            try {
              await bookingRequestsAPI.acceptBooking(request.id);
              toast.success('Accepted!');
              onRefresh();
            } catch (error: any) {
              console.error('🚨 Accept FAILED:', {
                requestId: request.id,
                status: error.response?.status,
                data: error.response?.data,
              });
              toast.error('Failed to accept');
            } finally {
              setSubmitting(false);
            }
          }}
          disabled={submitting}
        >
          {submitting ? <Loader2 className="animate-spin mr-2 h-4 w-4" /> : 'Accept'}
        </Button>
        <Button 
          className="flex-1 bg-red-600 hover:bg-red-500 text-white font-semibold h-12"
          variant="destructive"
          onClick={async () => {
            setSubmitting(true);
            try {
              await bookingRequestsAPI.rejectBooking(request.id);
              toast.success('Rejected!');
              onRefresh();
            } catch (error: any) {
              console.error('🚨 Reject FAILED:', {
                requestId: request.id,
                status: error.response?.status,
                data: error.response?.data,
              });
              toast.error('Failed to reject');
            } finally {
              setSubmitting(false);
            }
          }}
          disabled={submitting}
        >
          {submitting ? <Loader2 className="animate-spin mr-2 h-4 w-4" /> : 'Reject'}
        </Button>
      </div>
    );
  };

  // Fix: Safe numeric conversion for price fields (were strings from DB)
  const ratePerPersonRaw = request.quoted_price ?? request.price_per_person;
  const ratePerPerson = Number.isFinite(ratePerPersonRaw) 
    ? Number(ratePerPersonRaw) 
    : parseFloat(String(ratePerPersonRaw)) || 0;

  // Safe total calculation
  const totalAmountCalc = ratePerPerson * (request.number_of_persons || 0);
  const totalAmount = request.total_amount !== undefined && request.total_amount !== null
    ? Number.isFinite(request.total_amount) ? Number(request.total_amount) : parseFloat(String(request.total_amount))
    : totalAmountCalc > 0 ? totalAmountCalc : 0;

  // Helper for currency formatting
  const formatCurrency = (amount: number) => amount > 0 ? `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : 'TBD';

  return (
    <Card className="bg-slate-900 border-slate-700 hover:border-purple-500 transition-colors">
      {/* Header: customer + pending badge */}
      <CardHeader className="pb-3 border-b border-slate-800">
        <div className="flex items-center justify-between">
          <CardTitle className="text-xl font-bold text-white">
            {request.customer_name}
          </CardTitle>
{getStatusBadge()}
        </div>
        <CardTitle className="text-lg font-semibold text-slate-200">
          {request.service_name}
        </CardTitle>
      </CardHeader>

      {/* Info - 2 column compact */}
      <CardContent className="p-6 space-y-2">
        <div className="grid grid-cols-2 gap-4 text-sm">
          {/* Event Date + Guests */}
          <div>
            <div className="text-xs text-slate-400 uppercase tracking-wider font-medium mb-1">
              Event Date
            </div>
            <div className="font-medium text-white mb-1">
              {new Date(request.event_date).toLocaleDateString()}
            </div>
            <div className="text-xs text-slate-400 uppercase tracking-wider font-medium mb-1">
              Guests
            </div>
            <div className="font-bold text-white">
              {request.number_of_persons}
            </div>
          </div>

          {/* Rate + Total */}
          <div className="text-right">
            <div className="text-xs text-slate-400 uppercase tracking-wider font-medium mb-1">
              Rate/Person
            </div>
            <div className="font-bold text-emerald-400 text-lg mb-1">
              {formatCurrency(ratePerPerson)}
            </div>
            <div className="text-xs text-slate-400 uppercase tracking-wider font-medium mb-1">
              Total Amount
            </div>
            <div className="font-bold text-emerald-400 text-xl">
              {formatCurrency(totalAmount)}
            </div>
          </div>
        </div>

        {/* Customer Note */}
        {request.notes && (
          <div className="mt-4 pt-4 border-t border-slate-800">
            <div className="text-xs text-slate-400 uppercase tracking-wider font-medium mb-2">
              Customer Note
            </div>
            <div className="text-sm text-slate-200">
              {request.notes}
            </div>
          </div>
        )}
      </CardContent>

      {/* Buttons */}
      <div className="p-6 pt-0 border-t border-slate-800 bg-slate-950/50">
{getActionButtons()}
      </div>
    </Card>
  );
};

export default BookingRequestCard;

