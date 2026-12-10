import axios from 'axios';

//  Uses Vite proxy in dev (see vite.config.ts), or VITE_API_URL env var in production
const API_URL = import.meta.env.VITE_API_URL || '/api';

// Create axios instance with timeout
const api = axios.create({
  baseURL: API_URL,
  timeout: 10000, // 10 second timeout to prevent hanging
});

//   Attach JWT token to every request automatically
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ✅ Handle 401 (expired/invalid token) globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/';
    }
    return Promise.reject(error);
  }
);

// ─── Auth API ────────────────────────────────────────────────────────────────

export const authAPI = {
  register: async (data: { email: string; password: string; name: string; role: string; tier?: string }) => {
    const response = await api.post('/auth/register', data);
    // Registration now returns no token — user must verify email first
    return response.data;
  },

  login: async (data: { email: string; password: string }) => {
    const response = await api.post('/auth/login', data);
    if (response.data.token) {
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user', JSON.stringify(response.data.user));
    }
    return response.data;
  },

  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  },

  getCurrentUser: async () => {
    const response = await api.get('/auth/me');
    return response.data;
  },

  verifyEmail: async (token: string) => {
    const response = await api.get(`/auth/verify-email?token=${token}`);
    return response.data;
  },

  forgotPassword: async (email: string) => {
    const response = await api.post('/auth/forgot-password', { email });
    return response.data;
  },

  resetPassword: async (token: string, newPassword: string) => {
    const response = await api.post('/auth/reset-password', { token, newPassword });
    return response.data;
  },
};

// ─── Services API ─────────────────────────────────────────────────────────────

export const servicesAPI = {
  getAll: async (params: {
    category?: string;
    search?: string;
    minRating?: number;
    location?: string;
    priceRange?: string;
    vendorId?: number;
  } = {}) => {
    // Use params via axios to keep querystring encoding correct.
    // axios instance already attaches Authorization header via interceptor.
    const response = await api.get('/services', { params });
    return response.data;
  },

  getById: async (id: number) => {
    const response = await api.get(`/services/${id}`);
    return response.data;
  },

  create: async (formData: FormData) => {
    const response = await api.post('/services', formData);
    return response.data;
  },

  update: async (id: number, formData: FormData) => {
    const response = await api.put(`/services/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  delete: async (id: number) => {
    const response = await api.delete(`/services/${id}`);
    return response.data;
  },
};

// ─── Vendors API ─────────────────────────────────────────────────────────────

export const vendorsAPI = {
  getFeatured: async () => {
    const response = await api.get('/vendors/featured');
    return response.data;
  },

  getProfile: async () => {
    const response = await api.get('/vendors/profile');
    return response.data;
  },

  updateProfile: async (data: { businessName?: string; email?: string; phone?: string; location?: string; description?: string; contactEmail?: string }) => {
    const response = await api.put('/vendors/profile', data);
    return response.data;
  },

  updateSubscription: async (data: { tier: string; paymentMethod?: string }) => {
    const response = await api.put('/vendors/subscription', data);
    return response.data;
  },

  // ✅ NEW: Get vendor's own services (filtered by authenticated vendor for data isolation)
  getVendorServices: async () => {
    const response = await api.get('/vendors/services');
    return response.data;
  },
};

// ─── Bookings API ─────────────────────────────────────────────────────────────

export const bookingsAPI = {
  create: async (data: { serviceId: number; date: string; numberOfPersons: number; pricePerPerson: number; totalAmount: number; message?: string }) => {
    const response = await api.post('/bookings', data);
    return response.data;
  },

  getAll: async () => {
    const response = await api.get('/bookings');
    return response.data;
  },

  updateStatus: async (id: number, status: string) => {
    const response = await api.put(`/bookings/${id}/status`, { status });
    return response.data;
  },

  // Vendor mark as done  
  markAsDone: async (id: number) => {
    const response = await api.put(`/bookings/${id}/done`);
    return response.data;
  },
  
  // Customer mark as done
  customerMarkDone: async (id: number) => {
    const response = await api.put(`/bookings/${id}/customer-done`);
    return response.data;
  },

  // Get vendor earnings
  getVendorEarnings: async () => {
    const response = await api.get('/vendors/earnings');
    return response.data;
  },
  
  // Admin earnings (all)
  getAdminEarnings: async () => {
    const response = await api.get('/admin/earnings');
    return response.data;
  },

  // Get bookings that can be rated
  getCanRate: async () => {
    const response = await api.get('/bookings/can-rate');
    return response.data;
  },


};

// ─── Reviews API ──────────────────────────────────────────────────────────────

export const reviewsAPI = {
  getAll: async () => {
    const response = await api.get('/reviews');
    return response.data;
  },

  getByService: async (serviceId: number) => {
    const response = await api.get(`/reviews/service/${serviceId}`);
    return response.data;
  },

  // Check if customer has already rated a specific service
  checkRating: async (serviceId: number) => {
    const response = await api.get(`/reviews/check/${serviceId}`);
    return response.data;
  },

  create: async (data: { serviceId: number; rating: number; comment: string; bookingId?: number }) => {
    const response = await api.post('/reviews', data);
    return response.data;
  },

  delete: async (id: number) => {
    const response = await api.delete(`/reviews/${id}`);
    return response.data;
  },
};

// ─── Success Stories API ──────────────────────────────────────────────────────

export const successStoriesAPI = {
  getAll: async () => {
    const response = await api.get('/success-stories');
    return response.data;
  },

  create: async (formData: FormData) => {
    const response = await api.post('/success-stories', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  update: async (id: number, formData: FormData) => {
    const response = await api.put(`/success-stories/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  delete: async (id: number) => {
    const response = await api.delete(`/success-stories/${id}`);
    return response.data;
  },
};

// ─── FAQs API ─────────────────────────────────────────────────────────────────

export const faqsAPI = {
  // Public - Get only FAQs with answers (for public display)
  getAll: async (params?: { search?: string; category?: string }) => {
    const response = await api.get('/faqs', { params });
    return response.data;
  },

  // Admin - Get all FAQs including unanswered (for admin dashboard)
  getAllAdmin: async (params?: { search?: string; category?: string }) => {
    const response = await api.get('/faqs/all', { params });
    return response.data;
  },

  // Admin - Create a new FAQ
  create: async (data: { question: string; answer?: string; category?: string }) => {
    const response = await api.post('/admin/faqs', data);
    return response.data;
  },

  // Admin - Update an existing FAQ
  update: async (id: number, data: { question?: string; answer?: string; category?: string }) => {
    const response = await api.put(`/admin/faqs/${id}`, data);
    return response.data;
  },

  // Admin - Delete an FAQ
  delete: async (id: number) => {
    const response = await api.delete(`/admin/faqs/${id}`);
    return response.data;
  },

  // Legacy - Answer an FAQ (admin only)
  answer: async (id: number, answer: string) => {
    const response = await api.put(`/faqs/${id}/answer`, { answer });
    return response.data;
  },
};

// ─── Content Pages API ────────────────────────────────────────────────────────

export const contentAPI = {
  get: async (page: string) => {
    const response = await api.get(`/content/${page}`);
    return response.data;
  },

  update: async (page: string, content: unknown) => {
    const response = await api.put(`/content/${page}`, { content });
    return response.data;
  },

  delete: async (page: string) => {
    const response = await api.delete(`/content/${page}`);
    return response.data;
  },
};

// ─── Payments API (Stripe) ───────────────────────────────────────────────────



// ─── Users API (Profile Pictures) ────────────────────────────────────────────

export const usersAPI = {
  uploadProfilePicture: async (formData: FormData) => {
    const response = await api.post('/users/profile-picture', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  deleteProfilePicture: async () => {
    const response = await api.delete('/users/profile-picture');
    return response.data;
  },

  getProfilePicture: async (userId: number) => {
    const response = await api.get(`/users/${userId}/profile-picture`);
    return response.data;
  },

  updateProfile: async (data: { name?: string }) => {
    const response = await api.put('/users/profile', data);
    return response.data;
  },
};

// ─── Testimonials API ───────────────────────────────────────────────────────

export const testimonialsAPI = {
  submit: async (data: { vendorId: number; rating: number; comment: string; bookingId?: number }) => {
    const response = await api.post('/testimonials', data);
    return response.data;
  },

  // Get customer's own testimonials
  getMyTestimonials: async () => {
    const response = await api.get('/testimonials/my');
    return response.data;
  },

  // Get all testimonials (admin only - for admin dashboard)
  getAll: async () => {
    const response = await api.get('/success-stories/all');
    return response.data;
  },

  verify: async (id: number, status: 'approved' | 'rejected') => {
    const response = await api.put(`/success-stories/${id}/verify`, { status });
    return response.data;
  },

  // Get testimonials for a vendor (vendor's own view - shows customer-submitted testimonials)
  getVendorTestimonials: async () => {
    const response = await api.get('/testimonials/vendor');
    return response.data;
  },
};

// ─── Messages API ─────────────────────────────────────────────────────────────

export const messagesAPI = {
  send: async (data: { vendorId: number; bookingId?: number; subject?: string; message: string }) => {
    const response = await api.post('/messages', data);
    return response.data;
  },
  // ✅ NEW: Vendor sends message to customer
  sendFromVendor: async (data: { customerId: number; bookingId?: number; subject?: string; message: string }) => {
    const response = await api.post('/messages/vendor', data);
    return response.data;
  },
  getConversations: async () => {
    const response = await api.get('/messages');
    return response.data;
  },
  getVendorMessages: async (vendorId: number) => {
    const response = await api.get(`/messages/vendor/${vendorId}`);
    return response.data;
  },
  reply: async (data: { receiverId: number; message: string }) => {
    const response = await api.post('/messages/1/reply', data);
    return response.data;
  },
  // Get messages by booking ID (linked to booking)
  getByBooking: async (bookingId: number) => {
    const response = await api.get(`/messages/booking/${bookingId}`);
    return response.data;
  },
  // Get all bookings that have messages (for inbox view)
  getBookingsWithMessages: async () => {
    const response = await api.get('/messages/bookings');
    return response.data;
  },
  // Delete all messages for a booking (chat deletion)
  deleteByBooking: async (bookingId: number) => {
    const response = await api.delete(`/messages/booking/${bookingId}`);
    return response.data;
  },
};

// ─── Vendors Contact API ─────────────────────────────────────────────────────

export const vendorsContactAPI = {
  getContact: async (vendorId: number) => {
    const response = await api.get(`/vendors/${vendorId}/contact`);
    return response.data;
  },
  updateContactEmail: async (contactEmail: string) => {
    const response = await api.put('/vendors/contact-email', { contactEmail });
    return response.data;
  },
};

// ─── Customers API ─────────────────────────────────────────────────────────────

export const customersAPI = {
  getProfile: async () => {
    const response = await api.get('/customers/profile');
    return response.data;
  },

  updateProfile: async (data: { phone?: string; address?: string }) => {
    const response = await api.put('/customers/profile', data);
    return response.data;
  },

  uploadProfilePicture: async (formData: FormData) => {
    const response = await api.post('/customers/profile-picture', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  deleteProfilePicture: async () => {
    const response = await api.delete('/customers/profile-picture');
    return response.data;
  },
};

// ─── Favourites API ─────────────────────────────────────────────────────────

// ✅ NEW: Favourites API for customer favorites with proper user isolation
export const favouritesAPI = {
  // Get customer's favourites (filtered by authenticated customer)
  getAll: async () => {
    const response = await api.get('/favourites');
    return response.data;
  },

  // Add to favourites (linked to authenticated customer)
  add: async (serviceId: number) => {
    const response = await api.post('/favourites', { serviceId });
    return response.data;
  },

  // Remove from favourites (filtered by authenticated customer)
  remove: async (serviceId: number) => {
    const response = await api.delete(`/favourites/${serviceId}`);
    return response.data;
  },

  // Check if a service is in customer's favourites
  check: async (serviceId: number) => {
    const response = await api.get(`/favourites/check/${serviceId}`);
    return response.data;
  },
};

// ─── Vendors API (Profile Pictures Extended) ─────────────────────────────────

// REMOVED: vendorsAPIExtended - vendor profile picture endpoints deleted from backend
// getEarnings moved to bookingsAPI.getVendorEarnings()

// ─── Admin API ────────────────────────────────────────────────────────────────

export const adminAPI = {
  getUsers: async () => {
    const response = await api.get('/admin/users');
    return response.data;
  },

  deleteUser: async (id: number) => {
    const response = await api.delete(`/admin/users/${id}`);
    return response.data;
  },

  getStats: async () => {
    const response = await api.get('/admin/stats');
    return response.data;
  },

  getAllTestimonials: async () => {
    const response = await api.get('/success-stories/all');
    return response.data;
  },

  verifyTestimonial: async (id: number, status: 'approved' | 'rejected') => {
    const response = await api.put(`/success-stories/${id}/verify`, { status });
    return response.data;
  },

  getDashboardFeatures: async () => {
    const response = await api.get('/admin/dashboard-features');
    return response.data;
  },

  updateDashboardFeatures: async (features: {
    users?: boolean;
    vendors?: boolean;
    bookings?: boolean;
    services?: boolean;
    reviews?: boolean;
    testimonials?: boolean;
    faqs?: boolean;
    content?: boolean;
    payments?: boolean;
    analytics?: boolean;
  }) => {
    const response = await api.put('/admin/dashboard-features', { features });
    return response.data;
  },

  getAllAdmins: async () => {
    const response = await api.get('/admin/all');
    return response.data;
  },

  // Featured Vendors API
  getFeaturedVendors: async () => {
    const response = await api.get('/admin/featured-vendors');
    return response.data;
  },

  addFeaturedVendor: async (data: { vendorId: number; serviceId?: number; displayOrder?: number }) => {
    const response = await api.post('/admin/featured-vendors', data);
    return response.data;
  },

  removeFeaturedVendor: async (id: number) => {
    const response = await api.delete(`/admin/featured-vendors/${id}`);
    return response.data;
  },

  updateFeaturedVendor: async (id: number, data: { displayOrder?: number; serviceId?: number }) => {
    const response = await api.put(`/admin/featured-vendors/${id}`, data);
    return response.data;
  },

  // Vendor Earnings API (admin view)
  getVendorEarnings: async () => {
    const response = await api.get('/admin/vendor-earnings');
    return response.data;
  },
};

// ─── Stripe API ─────────────────────────────────────────────────────────────────



// ─── Featured Vendors API (Public) ────────────────────────────────────────────

export const featuredVendorsAPI = {
  getAll: async () => {
    const response = await api.get('/featured-vendors');
    return response.data;
  },
};

// ─── Booking Requests API (Custom Quote System) ─────────────────────────────────

export const bookingRequestsAPI = {
  // Customer creates a quote request
  create: async (data: { serviceId: number; numberOfPersons?: number; eventDate: string; notes?: string }) => {
    const response = await api.post('/booking-request', data);
    return response.data;
  },
  // Customer views their quote requests
  getCustomerRequests: async () => {
    const response = await api.get('/customer/booking-requests');
    return response.data;
  },
  // Vendor views their quote requests
  getVendorRequests: async () => {
    const response = await api.get('/vendor/booking-requests');
    return response.data;
  },
  // Vendor submits custom price quote
  submitQuote: async (id: number, data: { quotedPrice: number; quoteNotes?: string }) => {
    const response = await api.put(`/vendor/booking-requests/${id}/quote`, data);
    return response.data;
  },
  // Customer accepts quote
  acceptQuote: async (id: number) => {
    const response = await api.put(`/customer/booking-requests/${id}/accept`);
    return response.data;
  },
  // Customer rejects quote
  rejectQuote: async (id: number) => {
    const response = await api.put(`/customer/booking-requests/${id}/reject`);
    return response.data;
  },
  // Admin views all quote requests
  getAllRequests: async () => {
    const response = await api.get('/admin/booking-requests');
    return response.data;
  },
};

export default api;
