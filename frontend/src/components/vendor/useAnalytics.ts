import { useMemo, useEffect, useState } from 'react';
import { toast } from 'sonner';
import type { Booking } from '../../types/bookingRequests';
import { bookingsAPI } from '../../services/bookingRequestsAPI';

interface MonthlyStats {
  month: string;
  totalBookings: number;
  confirmedBookings: number;
}

interface AnalyticsData {
  totalInquiries: number;
  conversionRate: string;
  monthlyStats: MonthlyStats[];
  avgRating: string;
  testimonialCount: number;
  totalEarnings: string;
  loading: boolean;
}

export function useAnalyticsData(vendorProfile: any): AnalyticsData {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBookings = async () => {
      try {
        setLoading(true);
        const data = await bookingsAPI.getAll() as Booking[];
        setBookings(data);
      } catch (error) {
        console.error('Failed to load analytics data:', error);
        toast.error('Failed to load analytics data');
      } finally {
        setLoading(false);
      }
    };
    fetchBookings();
  }, []);

  const monthlyStats = useMemo(() => {
    const stats: MonthlyStats[] = [];
  const grouped: Record<string, {total: number; confirmed: number}> = bookings.reduce((acc: Record<string, {total: number; confirmed: number}>, booking) => {
      const date = new Date(booking.booking_date);
      const monthKey = date.toISOString().slice(0, 7); // YYYY-MM
      if (!acc[monthKey]) {
        acc[monthKey] = { total: 0, confirmed: 0 };
      }
      acc[monthKey].total += 1;
      if (booking.status === 'confirmed') {
        acc[monthKey].confirmed += 1;
      }
      return acc;
    }, {});


    Object.entries(grouped).forEach(([month, data]) => {
      stats.push({
        month,
        totalBookings: data.total,
        confirmedBookings: data.confirmed,
      });
    });

    // Sort by month descending
    stats.sort((a, b) => new Date(b.month + '-01').getTime() - new Date(a.month + '-01').getTime());
    return stats.slice(0, 6); // Last 6 months
  }, [bookings]);

  const totalInquiries = bookings.length;
  const confirmedCount = bookings.filter((b: Booking) => b.status === 'confirmed').length;
  const conversionRate = totalInquiries > 0 ? ((confirmedCount / totalInquiries) * 100).toFixed(1) + '%' : '0%';
  const avgRating = vendorProfile?.rating ? Number(vendorProfile.rating).toFixed(1) : '0';
  const testimonialCount = vendorProfile?.testimonial_count || 0;
  const totalEarnings = '$0'; // TODO: integrate real earnings

  return {
    totalInquiries,
    conversionRate,
    monthlyStats,
    avgRating,
    testimonialCount,
    totalEarnings,
    loading,
  };
}


