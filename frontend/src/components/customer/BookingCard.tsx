import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ImageWithFallback } from '../figma/ImageWithFallback';
import { Loader2, Eye, MessageSquare, CheckCircle, Check, Calendar } from 'lucide-react';
import { toast } from 'sonner';
import { bookingsAPI } from '../../services/bookingRequestsAPI';
import type { Booking } from '../../../../types/bookingRequests';

interface BookingCardProps {
  booking: Booking & { image?: string; vendor_name?: string }; // Extend for dashboard data
  onRefresh: () => void;
}

const BookingCard: React.FC<BookingCardProps> = ({ booking, onRefresh }) => {
  const [submitting, setSubmitting] = useState(false);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmed':
        return 'bg-green-500/20 text-green-400 border-green-500/40';
      case 'pending':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/40';
      case 'cancelled':
        return 'bg-red-500/20 text-red-400 border-red-500/40';
      case 'completed':
        return 'bg-blue-500/20 text-blue-400 border-blue-500/40';
      default:
        return 'bg-gray-500/20 text-gray-400 border-gray-500/40';
    }
  };

  const handleCustomerMarkDone = async () => {
    if (submitting) return;
    
    setSubmitting(true);
    try {
      await bookingsAPI.customerMarkDone(booking.id);
      toast.success('Service marked as done! Waiting for vendor confirmation.');
      onRefresh();
    } catch (error) {
      toast.error('Failed to mark as done. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleContactVendor = () => {
    // Trigger contact modal or navigate to messages
    toast.info('Contact vendor feature → Messages tab');
  };

  const handleViewDetails = () => {
    // Navigate to booking details or open modal
    toast.info(`Booking #${booking.id} details`);
  };

  const renderActionButtons = () => {
    // Service Completed (both done)
    if (booking.customer_done && booking.vendor_done) {
      return (
        <Badge className="px-4 py-2 text-lg bg-emerald-500/20 text-emerald-400 border-emerald-500/40">
          <CheckCircle className="w-4 h-4 mr-1" />
          Service Completed ✓
        </Badge>
      );
    }

    // Customer done, waiting vendor
    if (booking.customer_done && !booking.vendor_done) {
      return (
        <Badge variant="secondary" className="px-4 py-2 text-lg bg-orange-500/20 text-orange-400 border-orange-500/40">
          <Check className="w-4 h-4 mr-1" />
          Waiting Vendor Confirmation
        </Badge>
      );
    }

    // Show "Service Done" button for confirmed bookings
    if (booking.status === 'confirmed' && !booking.customer_done) {
      return (
        <Button 
          onClick={handleCustomerMarkDone}
          disabled={submitting}
          className="w-full bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-500/30 h-12"
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Processing...
            </>
          ) : (
            <>
              <Check className="w-4 h-4 mr-2" />
              Service Done
            </>
          )}
        </Button>
      );
    }

    // Default actions
    return (
      <div className="flex gap-2">
        <Button 
          onClick={handleContactVendor}
          variant="outline"
          className="flex-1 h-11"
        >
          <MessageSquare className="w-4 h-4 mr-1" />
          Contact Vendor
        </Button>
        <Button 
          onClick={handleViewDetails}
          variant="ghost"
          className="h-11 px-3"
        >
          <Eye className="w-4 h-4" />
        </Button>
      </div>
    );
  };

  return (
    <Card className="bg-slate-900/60 border border-purple-500/20 hover:border-purple-500/40 transition-all group">
      <CardHeader className="pb-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3 flex-1">
            <ImageWithFallback
              src={booking.image || '/api/placeholder/120/120'}
              alt={booking.service_name}
              className="w-16 h-16 rounded-lg object-cover flex-shrink-0"
            />
            <div>
              <CardTitle className="text-white text-lg leading-tight">{booking.service_name}</CardTitle>
              <CardDescription className="text-purple-300">{booking.vendor_name || 'Vendor'}</CardDescription>
            </div>
          </div>
          <Badge className={`${getStatusColor(booking.status)} text-sm px-3 py-1`}>
            {booking.status}
          </Badge>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4 pb-6">
        {/* Event Info */}
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-purple-400 block mb-1">Event Date</span>
            <span className="text-white font-medium">
              {new Date(booking.booking_date).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })}
            </span>
          </div>
          <div>
            <span className="text-purple-400 block mb-1">Guests</span>
            <span className="text-white font-medium">{booking.persons || booking.number_of_persons || 'N/A'}</span>
          </div>
          {booking.price_per_person && (
            <>
              <div>
                <span className="text-purple-400 block mb-1">Rate/Person</span>
                <span className="text-white font-medium">${booking.price_per_person.toLocaleString()}</span>
              </div>
              <div>
                <span className="text-purple-400 block mb-1">Total</span>
                <span className="font-bold text-lg text-emerald-400">
                  ${booking.total_amount?.toLocaleString() || 'TBD'}
                </span>
              </div>
            </>
          )}
        </div>

        {/* Action Buttons */}
        <div className="pt-4 border-t border-purple-500/20">
          {renderActionButtons()}
        </div>
      </CardContent>
    </Card>
  );
};

export default BookingCard;

