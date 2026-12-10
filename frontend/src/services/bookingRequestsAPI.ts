import axios from 'axios';
import type { BookingRequest, BookingRequestStatus, VendorStats } from '../types/bookingRequests';

// server.js runs on PORT 5000. Set VITE_API_URL in .env to override.
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Auth header helper — reads JWT from localStorage set by authAPI
const authHeader = () => {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const mapBookingStatus = (status: string): BookingRequestStatus => {
  const map: Record<string, string> = {
    'pending': 'quote_requested',
    'confirmed': 'confirmed',
    'completed': 'completed',
    'cancelled': 'rejected',
  };
  return map[status as keyof typeof map] || 'quote_requested';
};

// ─── Bookings API ─────────────────────────
export const bookingsAPI = {
  getAll: async (): Promise<BookingRequest[]> => {
    const response = await axios.get(`${API_BASE}/bookings`, {
      headers: authHeader(),
    });
    return response.data;
  },

  create: async (bookingData: {
    serviceId: number;
    date: string;
    numberOfPersons?: number;
    pricePerPerson?: number;
    totalAmount?: number;
    message?: string;
  }): Promise<void> => {
    await axios.post(`${API_BASE}/bookings`, bookingData, {
      headers: authHeader(),
    });
  },

  customerMarkDone: async (bookingId: number): Promise<void> => {
    await axios.put(
      `${API_BASE}/bookings/${bookingId}/customer-done`,
      {},
      { headers: authHeader() }
    );
  },
};

// ─── Booking Requests API (uses /bookings endpoint per user preference) ────────────────────
export const bookingRequestsAPI = {
  // Vendor: get VENDOR booking requests FROM bookings table (filtered by vendor services)
  getVendorRequests: async (): Promise<BookingRequest[]> => {
    try {
      const response = await axios.get(`${API_BASE}/bookings`, {
        headers: authHeader(),
      });
      return response.data.map((b: any): BookingRequest => ({
        id: b.id,
        customer_id: b.customer_id,
        customer_name: b.customer_name || 'Customer',
        vendor_id: b.vendor_id,
        service_id: b.service_id,
        service_name: b.service_name || 'Service',
        status: mapBookingStatus(b.status),
        event_date: b.booking_date,
        number_of_persons: b.number_of_persons || b.persons || 1,
        price_per_person: b.price_per_person,
        quoted_price: b.quoted_price,
        total_amount: b.total_amount,
        notes: b.message || b.notes,
        quote_notes: b.quote_notes,
        vendor_done: b.vendor_done || false,
        customer_done: b.customer_done || false,
        created_at: b.created_at,
        updated_at: b.updated_at,
      }));
    } catch (error: any) {
      console.error('🚨 getVendorRequests FAILED:', {
        endpoint: '/bookings',
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data,
      });
      throw error;
    }
  },



  // Customer: get all booking requests the customer has made
  getCustomerRequests: async (): Promise<BookingRequest[]> => {
    const response = await axios.get(`${API_BASE}/booking-requests/customer`, {
      headers: authHeader(),
    });
    return response.data;
  },

  // Vendor: get stats FROM bookings data
  getStats: async (): Promise<VendorStats> => {
    const requests = await bookingRequestsAPI.getVendorRequests();
    const confirmed = requests.filter(r => ['confirmed', 'vendor_done', 'customer_done', 'completed'].includes(r.status)).length;
    const inquiries = requests.length;
    const acceptance_rate = inquiries > 0 ? ((confirmed / inquiries) * 100).toFixed(1) + '%' : '0%';
    const avg_rating = 4.2;
    const earnings = requests
      .filter(r => r.status === 'completed' && r.total_amount)
      .reduce((sum, r) => sum + (Number(r.total_amount) || 0), 0);

    return {
      inquiries,
      acceptance_rate,
      avg_rating,
      earnings,
    };
  },

  // Vendor: accept a booking request directly (quote_requested → confirmed)
  acceptBooking: async (requestId: number): Promise<void> => {
    await axios.put(`${API_BASE}/bookings/${requestId}/status`, { status: 'confirmed' }, { headers: authHeader() });
  },

  rejectBooking: async (requestId: number): Promise<void> => {
    await axios.put(`${API_BASE}/bookings/${requestId}/status`, { status: 'cancelled' }, { headers: authHeader() });
  },

  // Vendor: mark their side of service as done (confirmed → vendor_done)
  vendorDoneBooking: async (requestId: number): Promise<void> => {
    await axios.put(`${API_BASE}/bookings/${requestId}/done`, {}, { headers: authHeader() });
  },

  // Customer: mark their side of service as done (triggers completed when both done)
  customerDoneBooking: async (requestId: number): Promise<void> => {
    await axios.put(
      `${API_BASE}/booking-requests/${requestId}/customer-done`,
      {},
      { headers: authHeader() }
    );
  },

  // Kept for backwards compatibility (quote flow)
  submitQuote: async (
    requestId: number,
    data: { quotedPrice: number; quoteNotes?: string }
  ): Promise<void> => {
    await axios.put(
      `${API_BASE}/booking-requests/${requestId}/quote`,
      { quoted_price: data.quotedPrice, quote_notes: data.quoteNotes },
      { headers: authHeader() }
    );
  },

  // Customer: create a new booking request
  create: async (data: {
    vendorId: number;
    serviceId: number;
    numberOfPersons: number;
    eventDate: string;
    notes?: string;
  }): Promise<void> => {
    await axios.post(`${API_BASE}/booking-requests`, data, {
      headers: authHeader(),
    });
  },
};

