import { useState, useEffect, useRef } from 'react';
import { LogOut, Plus, Edit, Trash2, Star, Eye, MessageSquare, DollarSign, TrendingUp, Loader2, Home, Upload, X, Award, Send, Calendar } from 'lucide-react';
import { ImageWithFallback } from './figma/ImageWithFallback';
import { Badge } from './ui/badge';
import { servicesAPI, bookingsAPI, vendorsAPI, usersAPI, testimonialsAPI, successStoriesAPI, messagesAPI } from '../services/api';
import { bookingRequestsAPI } from '../services/bookingRequestsAPI';
import type { VendorStats } from '../types/bookingRequests';
import { toast } from 'sonner';
import BookingRequestsTab from './vendor/BookingRequestsTab';
import { EventverseLogo } from './EventverseLogo';


interface VendorDashboardProps {
  user: { name: string; email: string; id: string; profile_picture?: string };
  onSignOut: () => void;
  onNavigateHome: () => void;
}

interface VendorProfile {
  id: number;
  user_id: number;
  subscription_tier: string;
  rating: number;
  testimonial_count: number;
  profile_picture?: string;
  contact_email?: string;
  phone?: string;
}

interface Service {
  id: number;
  name: string;
  category: string;
  rating: number;
  reviews: number;
  image: string;
  price_per_person: number;
  location: string;
  description: string;
  availability: string;
}

  interface Booking {
  id: number;
  service_id: number;
  booking_date: string;
  status: string;
  message?: string;
  customer_name?: string;
  customer_email?: string;
  service_name?: string;
  customer_id?: number;
  last_message?: string;
  last_message_at?: string;
  message_count?: number;
  vendor_done?: boolean;
  customer_done?: boolean;
  total_amount?: number;
}

interface SuccessStory {
  id: number;
  vendor_id: number;
  title: string;
  description: string;
  client_name: string;
  rating: number;
  image?: string;
  is_verified: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

export function VendorDashboard({ user, onSignOut, onNavigateHome }: VendorDashboardProps) {
  const [activeTab, setActiveTab] = useState<'services' | 'bookings' | 'messages' | 'analytics' | 'profile' | 'success-stories' | 'earnings' | 'quote-requests'>('services');
  const [quoteRequests, setQuoteRequests] = useState<any[]>([]);
  const [loadingQuoteRequests, setLoadingQuoteRequests] = useState(false);
  const [showAddService, setShowAddService] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  // ✅ bookings kept for earnings tab only
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [vendorStats, setVendorStats] = useState<VendorStats | null>(null);
  const [loadingStats, setLoadingStats] = useState(false);
  const [successStories, setSuccessStories] = useState<SuccessStory[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [showAddStory, setShowAddStory] = useState(false);
  const [editingStory, setEditingStory] = useState<SuccessStory | null>(null);
  const [vendorProfile, setVendorProfile] = useState<VendorProfile | null>(null);

  const storyFileInputRef = useRef<HTMLInputElement>(null);
  const serviceFileInputRef = useRef<HTMLInputElement>(null);

  // Profile form state
  const [profileForm, setProfileForm] = useState({
    businessName: user.name || '',
    email: user.email || '',
    phone: '',
    location: '',
    description: ''
  });
  const [savingProfile, setSavingProfile] = useState(false);

  // Messages State
  const [messageBookings, setMessageBookings] = useState<Booking[]>([]);
  const [selectedChatBooking, setSelectedChatBooking] = useState<Booking | null>(null);
  const [chatMessages, setChatMessages] = useState<any[]>([]);
  const [chatMessage, setChatMessage] = useState('');
  const [sendingChatMessage, setSendingChatMessage] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const chatMessagesEndRef = useRef<HTMLDivElement>(null);

  // Handle profile form changes
  const handleProfileFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setProfileForm(prev => ({ ...prev, [name]: value }));
  };

  // Handle save profile
  const handleSaveProfile = async () => {
    try {
      setSavingProfile(true);
      await vendorsAPI.updateProfile({
        businessName: profileForm.businessName,
        email: profileForm.email,
        phone: profileForm.phone,
        location: profileForm.location,
        description: profileForm.description
      });
      toast.success('Profile saved successfully');
    } catch (error) {
      console.error('Error saving profile:', error);
      toast.error('Failed to save profile');
    } finally {
      setSavingProfile(false);
    }
  };

  // Fetch vendor's services and profile
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const servicesData = await vendorsAPI.getVendorServices();
        setServices(servicesData);

        try {
          const profileData = await vendorsAPI.getProfile();
          setVendorProfile(profileData);
          if (profileData) {
            setProfileForm(prev => ({
              ...prev,
              phone: profileData.phone || '',
              location: profileData.location || '',
              description: profileData.description || ''
            }));
          }
        } catch (profileError) {
          console.log('Vendor profile not found yet');
        }
      } catch (error) {
        console.error('Error fetching services:', error);
        toast.error('Failed to load services');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // ✅ Fetch bookings only for the earnings tab (no longer used for booking requests tab)
  useEffect(() => {
    const fetchBookings = async () => {
      if (activeTab === 'earnings') {
        try {
          const bookingsData = await bookingsAPI.getAll();
          setBookings(bookingsData);
        } catch (error) {
          console.error('Error fetching bookings:', error);
          toast.error('Failed to load bookings');
        }
      }
    };
    fetchBookings();
  }, [activeTab]);

  // Fetch success stories
  useEffect(() => {
    const fetchSuccessStories = async () => {
      if (activeTab === 'success-stories') {
        try {
          const storiesData = await testimonialsAPI.getVendorTestimonials();
          setSuccessStories(storiesData.map((story: any) => ({
            id: story.id,
            vendor_id: story.vendor_id,
            title: story.title || 'Customer Testimonial',
            description: story.description || story.message,
            client_name: story.customer_name,
            rating: story.rating || 5,
            image: story.image,
            is_verified: 'approved' as const,
            created_at: story.created_at,
          } as SuccessStory)));
        } catch (error) {
          console.error('Error fetching success stories:', error);
          toast.error('Failed to load success stories');
        }
      }
    };
    fetchSuccessStories();
  }, [activeTab]);

  // Fetch bookings with messages for vendor
  useEffect(() => {
    const fetchMessageBookings = async () => {
      if (activeTab === 'messages') {
        try {
          setLoadingMessages(true);
          const data = await messagesAPI.getBookingsWithMessages();
          setMessageBookings(data);
        } catch (error) {
          console.error('Error fetching message bookings:', error);
        } finally {
          setLoadingMessages(false);
        }
      }
    };
    fetchMessageBookings();
  }, [activeTab]);

  // Fetch messages when a chat is selected
  useEffect(() => {
    const fetchChatMessages = async () => {
      if (selectedChatBooking) {
        try {
          const data = await messagesAPI.getByBooking(selectedChatBooking.id);
          setChatMessages(data.messages || []);
        } catch (error) {
          console.error('Error fetching chat messages:', error);
        }
      }
    };
    fetchChatMessages();
  }, [selectedChatBooking]);

  // Scroll to bottom of chat
  useEffect(() => {
    chatMessagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const handleAddService = async (formData: FormData) => {
    const imageFile = serviceFileInputRef.current?.files?.[0];
    if (imageFile) {
      formData.append('image', imageFile);
    }

    try {
      setSubmitting(true);

      if (editingService) {
        await servicesAPI.update(editingService.id, formData);
        toast.success('Service updated successfully!');
      } else {
        await servicesAPI.create(formData);
        toast.success('Service created successfully!');
      }

      const servicesData = await vendorsAPI.getVendorServices();
      setServices(servicesData);
      setShowAddService(false);
      setEditingService(null);
      if (serviceFileInputRef.current) {
        serviceFileInputRef.current.value = '';
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to save service');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditService = (service: Service) => {
    setEditingService(service);
    setShowAddService(true);
  };

  const handleDeleteService = async (id: number) => {
    if (confirm('Are you sure you want to delete this service?')) {
      try {
        await servicesAPI.delete(id);
        toast.success('Service deleted successfully');
        setServices(services.filter(s => s.id !== id));
      } catch (error) {
        console.error('Error deleting service:', error);
        toast.error('Failed to delete service');
      }
    }
  };

  const handleSubmitSuccessStory = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    const imageFile = storyFileInputRef.current?.files?.[0];
    if (imageFile) {
      formData.append('image', imageFile);
    }

    try {
      setSubmitting(true);
      if (editingStory) {
        await successStoriesAPI.update(editingStory.id, formData);
        toast.success('Success story updated successfully!');
      } else {
        await successStoriesAPI.create(formData);
        toast.success('Success story submitted for review!');
      }

      const storiesData = await testimonialsAPI.getVendorTestimonials();
          setSuccessStories(storiesData.map((story: any) => ({
            id: story.id,
            vendor_id: story.vendor_id,
            title: story.title || 'Customer Testimonial',
            description: story.description || story.message,
            client_name: story.customer_name,
            rating: story.rating || 5,
            image: story.image,
            is_verified: 'approved' as const,
            created_at: story.created_at,
          } as SuccessStory)));

      setShowAddStory(false);
      setEditingStory(null);
    } catch (error) {
      console.error('Error submitting success story:', error);
      toast.error('Failed to submit success story');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteSuccessStory = async (id: number) => {
    if (confirm('Are you sure you want to delete this success story?')) {
      try {
        await successStoriesAPI.delete(id);
        toast.success('Success story deleted successfully');
        setSuccessStories(successStories.filter(s => s.id !== id));
      } catch (error) {
        console.error('Error deleting success story:', error);
        toast.error('Failed to delete success story');
      }
    }
  };

  const handleSendChatMessage = async () => {
    if (!selectedChatBooking || !chatMessage.trim()) return;

    const customerId = selectedChatBooking.customer_id;

    if (!customerId) {
      try {
        const bookingsData = await bookingsAPI.getAll();
        const currentBooking = bookingsData.find((b: Booking) => b.id === selectedChatBooking.id);
        if (currentBooking && currentBooking.customer_id) {
          await sendMessageToCustomer(currentBooking.customer_id);
        } else {
          toast.error('Customer information not found. Please refresh the page.');
        }
      } catch (error) {
        console.error('Error fetching booking details:', error);
        toast.error('Failed to get customer information');
      }
      return;
    }

    await sendMessageToCustomer(customerId);
  };

  const sendMessageToCustomer = async (customerId: number) => {
    try {
      setSendingChatMessage(true);
      const result = await messagesAPI.sendFromVendor({
        customerId: customerId,
        bookingId: selectedChatBooking!.id,
        message: chatMessage
      });
      setChatMessage('');
      const data = await messagesAPI.getByBooking(selectedChatBooking!.id);
      setChatMessages(data.messages || []);
      const bookingsData = await messagesAPI.getBookingsWithMessages();
      setMessageBookings(bookingsData);
      toast.success('Message sent!');
    } catch (error: any) {
      console.error('Error sending chat message:', error);
      toast.error(error.response?.data?.error || 'Failed to send message');
    } finally {
      setSendingChatMessage(false);
    }
  };

  const handleDeleteChat = async (bookingId: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this conversation? This will remove all messages.')) {
      return;
    }

    try {
      await messagesAPI.deleteByBooking(bookingId);
      toast.success('Conversation deleted');

      if (selectedChatBooking?.id === bookingId) {
        setSelectedChatBooking(null);
        setChatMessages([]);
      }

      const bookingsData = await messagesAPI.getBookingsWithMessages();
      setMessageBookings(bookingsData);
    } catch (error) {
      console.error('Error deleting chat:', error);
      toast.error('Failed to delete conversation');
    }
  };

  useEffect(() => {
    const fetchVendorStats = async () => {
      try {
        setLoadingStats(true);
        const stats = await bookingRequestsAPI.getStats();
        setVendorStats(stats);
      } catch (error) {
        console.error('Error fetching vendor stats:', error);
      } finally {
        setLoadingStats(false);
      }
    };

    if (activeTab === 'analytics' || activeTab === 'services' || activeTab === 'bookings' || activeTab === 'messages') {
      fetchVendorStats();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const analytics = {
    totalInquiries: vendorStats?.inquiries ?? 0,
    conversionRate: vendorStats?.acceptance_rate ?? '0%',
    avgRating: vendorStats ? Number(vendorStats.avg_rating).toFixed(1) : (vendorProfile?.rating ? Number(vendorProfile.rating).toFixed(1) : '0'),
    testimonialCount: vendorProfile?.testimonial_count || 0,
    totalEarnings: '$0'
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmed':
        return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'pending':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'cancelled':
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'completed':
        return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      default:
        return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  const getVerificationColor = (status: string) => {
    switch (status) {
      case 'approved':
        return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'rejected':
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      default:
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-purple-950/20 to-slate-950">
      {/* Navigation */}
      <nav className="bg-slate-950/80 backdrop-blur-md border-b border-purple-500/20 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <EventverseLogo />
              <span className="ml-4 px-3 py-1 bg-purple-600/20 border border-purple-500/30 rounded-full text-sm text-purple-300">
                Vendor Portal
              </span>
            </div>
            <div className="flex items-center gap-4">
              <button
                onClick={onNavigateHome}
                className="flex items-center gap-2 text-purple-200 hover:text-white transition-colors"
              >
                <Home className="w-5 h-5" />
                Home
              </button>
              <span className="text-purple-200">Welcome, {user.name}</span>
              <button
                onClick={onSignOut}
                className="flex items-center gap-2 text-purple-200 hover:text-white transition-colors"
              >
                <LogOut className="w-5 h-5" />
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* ── Stats Overview — 3 equal-width cards across full row ── */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          <div className="bg-slate-900/60 border border-purple-500/20 rounded-xl p-6">
            <div className="flex items-center gap-3 mb-2">
              <MessageSquare className="w-5 h-5 text-purple-400" />
              <span className="text-white">Inquiries</span>
            </div>
            <div className="text-2xl text-white">{analytics.totalInquiries}</div>
          </div>
          <div className="bg-slate-900/60 border border-purple-500/20 rounded-xl p-6">
            <div className="flex items-center gap-3 mb-2">
              <TrendingUp className="w-5 h-5 text-purple-400" />
              <span className="text-white">Conversion</span>
            </div>
            <div className="text-2xl text-white">{analytics.conversionRate}</div>
          </div>
          <div className="bg-slate-900/60 border border-purple-500/20 rounded-xl p-6">
            <div className="flex items-center gap-3 mb-2">
              <Star className="w-5 h-5 text-yellow-400" />
              <span className="text-white">Avg Rating</span>
            </div>
            <div className="text-2xl text-white">{analytics.avgRating}</div>
          </div>
        </div>

        {/* ── Tabs — all 6 buttons stretch equally across full width ── */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex gap-3 w-full">
            <button
              onClick={() => setActiveTab('services')}
              className={`flex-1 flex justify-center px-4 py-3 rounded-lg transition-all ${
                activeTab === 'services'
                  ? 'bg-gradient-to-r from-purple-600 to-violet-600 text-white shadow-lg shadow-purple-500/30'
                  : 'bg-slate-900/60 text-white hover:text-white border border-purple-500/20'
              }`}
            >
              My Services
            </button>
            <button
              onClick={() => setActiveTab('bookings')}
              className={`flex-1 flex justify-center px-4 py-3 rounded-lg transition-all ${
                activeTab === 'bookings'
                  ? 'bg-gradient-to-r from-purple-600 to-violet-600 text-white shadow-lg shadow-purple-500/30'
                  : 'bg-slate-900/60 text-purple-300 hover:text-white border border-purple-500/20'
              }`}
            >
              Booking Requests
            </button>
            <button
              onClick={() => setActiveTab('messages')}
              className={`flex-1 flex justify-center px-4 py-3 rounded-lg transition-all ${
                activeTab === 'messages'
                  ? 'bg-gradient-to-r from-purple-600 to-violet-600 text-white shadow-lg shadow-purple-500/30'
                  : 'bg-slate-900/60 text-purple-300 hover:text-white border border-purple-500/20'
              }`}
            >
              <MessageSquare className="w-4 h-4 inline mr-2" />
              Messages
            </button>
            <button
              onClick={() => setActiveTab('analytics')}
              className={`flex-1 flex justify-center px-4 py-3 rounded-lg transition-all ${
                activeTab === 'analytics'
                  ? 'bg-gradient-to-r from-purple-600 to-violet-600 text-white shadow-lg shadow-purple-500/30'
                  : 'bg-slate-900/60 text-white hover:text-white border border-purple-500/20'
              }`}
            >
              Analytics
            </button>
            <button
              onClick={() => setActiveTab('success-stories')}
              className={`flex-1 flex justify-center px-4 py-3 rounded-lg transition-all ${
                activeTab === 'success-stories'
                  ? 'bg-gradient-to-r from-purple-600 to-violet-600 text-white shadow-lg shadow-purple-500/30'
                  : 'bg-slate-900/60 text-purple-300 hover:text-white border border-purple-500/20'
              }`}
            >
              <Award className="w-4 h-4 inline mr-2" />
              Success Stories
            </button>
            <button
              onClick={() => setActiveTab('profile')}
              className={`flex-1 flex justify-center px-4 py-3 rounded-lg transition-all ${
                activeTab === 'profile'
                  ? 'bg-gradient-to-r from-purple-600 to-violet-600 text-white shadow-lg shadow-purple-500/30'
                  : 'bg-slate-900/60 text-purple-300 hover:text-white border border-purple-500/20'
              }`}
            >
              Profile
            </button>
          </div>
        </div>

        {/* ── Services Tab ──────────────────────────────────────────────────── */}
        {activeTab === 'services' && (
          <div>
            <div className="flex items-center justify-between mb-8">
              <div>
                <h1 className="text-5xl font-bold mb-3 text-white">My Services</h1>
                <p className="text-white/80">Manage your service listings</p>
              </div>
              <button
                onClick={() => {
                  setEditingService(null);
                  setShowAddService(true);
                }}
                className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 px-6 py-3 rounded-lg text-white transition-all shadow-lg shadow-purple-500/30"
              >
                <Plus className="w-5 h-5" />
                Add New Service
              </button>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="w-10 h-10 text-purple-500 animate-spin" />
                <span className="ml-3 text-purple-300">Loading services...</span>
              </div>
            ) : services.length > 0 ? (
              <div className="grid md:grid-cols-2 gap-6">
                {services.map(service => (
                  <div key={service.id} className="bg-slate-900/60 border border-purple-500/20 rounded-xl overflow-hidden">
                    <div className="aspect-[16/9] relative overflow-hidden">
                      <ImageWithFallback
                        src={service.image || 'https://images.unsplash.com/photo-1653821355736-0c2598d0a63e?w=500'}
                        alt={service.name}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-4 right-4">
                        <span className={`px-3 py-1 rounded-full text-sm ${
                          service.availability === 'Available'
                            ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                            : 'bg-gray-500/20 text-gray-400 border border-gray-500/30'
                        }`}>
                          {service.availability}
                        </span>
                      </div>
                    </div>
                    <div className="p-6">
                      <div className="text-sm text-purple-400 mb-2">{service.category}</div>
                      <h3 className="text-xl text-white mb-2">{service.name}</h3>
                      <p className="text-purple-300 text-sm mb-4">{service.description?.substring(0, 100)}...</p>
                      <div className="flex items-center justify-between mb-4">
                        <div className="text-white">${service.price_per_person}/person</div>
                        <div className="flex gap-4 text-sm">
                          <span className="text-purple-300">
                            <Star className="w-4 h-4 inline mr-1 text-yellow-400" />
                            {service.rating} ({service.reviews})
                          </span>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleEditService(service)}
                          className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-500 rounded-lg text-white transition-colors"
                        >
                          <Edit className="w-4 h-4" />
                          Edit
                        </button>
                        <button
                          onClick={() => handleDeleteService(service.id)}
                          className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-red-600/20 hover:bg-red-600/30 border border-red-500/30 rounded-lg text-red-400 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <p className="text-xl text-purple-300 mb-2">No services yet</p>
                <p className="text-purple-400">Add your first service to start getting bookings!</p>
              </div>
            )}
          </div>
        )}

        {/* ── Booking Requests Tab — now uses BookingRequestsTab component ── */}
        {activeTab === 'bookings' && (
          <BookingRequestsTab />
        )}

        {/* ── Messages Tab ──────────────────────────────────────────────────── */}
        {activeTab === 'messages' && (
          <div>
            <div className="mb-8">
              <h1 className="text-5xl font-bold mb-3 text-white">Messages</h1>
              <p className="text-white/80">Chat with customers about their bookings</p>
            </div>

            <div className="bg-slate-900/60 border border-purple-500/20 rounded-xl overflow-hidden">
              <div className="flex h-[500px]">
                {/* Conversation List */}
                <div className={`${selectedChatBooking ? 'hidden md:block' : 'block'} w-full md:w-1/3 overflow-y-auto border-r border-purple-500/20`}>
                  {loadingMessages ? (
                    <div className="flex items-center justify-center h-full">
                      <Loader2 className="w-8 h-8 text-purple-500 animate-spin" />
                    </div>
                  ) : messageBookings.length > 0 ? (
                    <div className="divide-y divide-purple-500/20">
                      {messageBookings.map(booking => (
                        <button
                          key={booking.id}
                          onClick={() => setSelectedChatBooking(booking)}
                          className={`w-full p-4 text-left hover:bg-purple-500/10 transition-colors ${
                            selectedChatBooking?.id === booking.id ? 'bg-purple-500/20' : ''
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-full bg-purple-600 flex items-center justify-center text-white font-bold">
                              {(booking.customer_name || 'C')[0].toUpperCase()}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between">
                                <h3 className="text-white font-medium truncate">{booking.customer_name || 'Customer'}</h3>
                                <span className={`text-xs px-2 py-1 rounded ${getStatusColor(booking.status)}`}>
                                  {booking.status}
                                </span>
                              </div>
                              <p className="text-purple-300 text-sm truncate">{booking.service_name || 'Service'}</p>
                              <p className="text-purple-400 text-xs truncate">{booking.last_message || 'No messages yet'}</p>
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="flex items-center justify-center h-full">
                      <div className="text-center p-4">
                        <MessageSquare className="w-12 h-12 text-purple-500/30 mx-auto mb-2" />
                        <p className="text-purple-300">No messages yet</p>
                        <p className="text-purple-400 text-sm">Customer messages will appear here</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Chat Area */}
                <div className={`${selectedChatBooking ? 'block' : 'hidden md:block'} w-full md:w-2/3 flex flex-col`}>
                  {selectedChatBooking ? (
                    <>
                      <div className="p-4 border-b border-purple-500/20 flex items-center gap-3">
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => setSelectedChatBooking(null)}
                            className="md:hidden text-purple-300 hover:text-white"
                          >
                            ←
                          </button>
                          <div className="w-10 h-10 rounded-full bg-purple-600 flex items-center justify-center text-white font-bold">
                            {(selectedChatBooking.customer_name || 'C')[0].toUpperCase()}
                          </div>
                          <div>
                            <h3 className="text-white font-medium">{selectedChatBooking.customer_name || 'Customer'}</h3>
                            <p className="text-purple-300 text-sm">{selectedChatBooking.service_name}</p>
                          </div>
                        </div>
                      </div>

                      <div className="flex-1 overflow-y-auto p-4 space-y-4">
                        {chatMessages.map((msg: any, index: number) => (
                          <div
                            key={index}
                            className={`flex ${String(msg.sender_id) === String(user.id) ? 'justify-end' : 'justify-start'}`}
                          >
                            <div
                              className={`max-w-[70%] rounded-lg p-3 ${
                                String(msg.sender_id) === String(user.id)
                                  ? 'bg-purple-600 text-white'
                                  : 'bg-slate-800 text-purple-300'
                              }`}
                            >
                              {String(msg.sender_id) !== String(user.id) && selectedChatBooking.customer_name && (
                                <p className="text-xs font-medium text-purple-400 mb-1">
                                  {selectedChatBooking.customer_name}
                                </p>
                              )}
                              <p>{msg.message}</p>
                              <p className={`text-xs mt-1 ${String(msg.sender_id) === String(user.id) ? 'text-purple-200' : 'text-purple-400'}`}>
                                {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </p>
                            </div>
                          </div>
                        ))}
                        <div ref={chatMessagesEndRef} />
                      </div>

                      <div className="p-4 border-t border-purple-500/20">
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={chatMessage}
                            onChange={(e) => setChatMessage(e.target.value)}
                            onKeyPress={(e) => e.key === 'Enter' && handleSendChatMessage()}
                            placeholder="Type a message..."
                            className="flex-1 px-4 py-2 bg-slate-800 border border-purple-500/30 rounded-lg text-white placeholder-purple-300/50 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                          />
                          <button
                            onClick={handleSendChatMessage}
                            disabled={sendingChatMessage || !chatMessage.trim()}
                            className="px-4 py-2 bg-purple-600 hover:bg-purple-500 rounded-lg text-white disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {sendingChatMessage ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                          </button>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="flex items-center justify-center h-full">
                      <div className="text-center">
                        <MessageSquare className="w-16 h-16 text-purple-500/30 mx-auto mb-4" />
                        <p className="text-purple-300 text-lg">Select a conversation</p>
                        <p className="text-purple-400">Choose a customer to start chatting</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── Analytics Tab ─────────────────────────────────────────────────── */}
        {activeTab === 'analytics' && (
          <div>
            <div className="mb-8">
              <h1 className="text-5xl font-bold mb-3 text-white">Analytics Dashboard</h1>
              <p className="text-white">Track your performance metrics</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-1 gap-6 mb-8">
              <div className="bg-gradient-to-br from-purple-900/30 to-violet-900/30 border border-purple-500/40 rounded-2xl p-8 shadow-2xl shadow-purple-500/20 backdrop-blur-sm">
                <div className="flex items-center gap-3 mb-8">
                  <TrendingUp className="w-8 h-8 text-purple-400 bg-purple-500/20 p-2 rounded-xl" />
                  <h3 className="text-2xl font-bold bg-gradient-to-r from-white to-purple-200 bg-clip-text text-transparent">Overview</h3>
                </div>
                <div className="grid md:grid-cols-2 gap-8">
                  <div className="group">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-12 h-12 bg-gradient-to-br from-blue-500/20 to-cyan-500/20 border-2 border-blue-500/30 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                        <MessageSquare className="w-6 h-6 text-blue-400" />
                      </div>
                      <span className="text-lg font-semibold text-purple-300">Total Requests</span>
                    </div>
                    <div className="text-4xl font-bold bg-gradient-to-r from-white via-purple-100 to-purple-300 bg-clip-text text-transparent">
                      {loadingStats ? '—' : analytics.totalInquiries}
                    </div>
                  </div>
                  <div className="group">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-12 h-12 bg-gradient-to-br from-green-500/20 to-emerald-500/20 border-2 border-green-500/30 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                        <Star className="w-6 h-6 text-green-400" />
                      </div>
                      <span className="text-lg font-semibold text-purple-300">Confirmed</span>
                    </div>
                    <div className="text-4xl font-bold bg-gradient-to-r from-white via-emerald-100 to-emerald-300 bg-clip-text text-transparent">
                      {loadingStats ? '—' : (vendorStats?.acceptance_rate ?? '0%')}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── Success Stories Tab ───────────────────────────────────────────── */}
        {activeTab === 'success-stories' && (
          <div>
            <div className="flex items-center justify-between mb-8">
              <div>
                <h1 className="text-5xl font-bold mb-3 text-white">Success Stories</h1>
                <p className="text-white">Share your success stories and customer testimonials</p>
              </div>
              <button
                onClick={() => {
                  setEditingStory(null);
                  setShowAddStory(true);
                }}
                className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 px-6 py-3 rounded-lg text-white transition-all shadow-lg shadow-purple-500/30"
              >
                <Plus className="w-5 h-5" />
                Add Success Story
              </button>
            </div>

            {successStories.length > 0 ? (
              <div className="grid md:grid-cols-2 gap-6">
                {successStories.map(story => (
                  <div key={story.id} className="bg-slate-900/60 border border-purple-500/20 rounded-xl p-6">
                    {/* Stars */}
                    <div className="flex items-center gap-1 mb-4">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} className={`w-4 h-4 ${i < story.rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-600'}`} />
                      ))}
                      <span className={`ml-auto px-2 py-0.5 rounded-full text-xs border ${getVerificationColor(story.is_verified)}`}>
                        {story.is_verified === 'approved' ? 'Approved' : story.is_verified === 'rejected' ? 'Rejected' : 'Pending'}
                      </span>
                    </div>

                    {/* Title + Quote */}
                    <h3 className="text-base font-semibold text-white mb-2">{story.title}</h3>
                    <p className="text-purple-200 text-sm leading-relaxed mb-6 line-clamp-4">"{story.description}"</p>

                    {/* Author row */}
                    <div className="flex items-center gap-3 mb-5">
                      {story.image ? (
                        <ImageWithFallback
                          src={story.image}
                          alt={story.client_name}
                          className="w-11 h-11 rounded-full object-cover flex-shrink-0"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-full bg-purple-600/40 border border-purple-500/40 flex items-center justify-center flex-shrink-0">
                          <span className="text-lg font-bold text-white">
                            {(story.client_name || '?')[0].toUpperCase()}
                          </span>
                        </div>
                      )}
                      <div>
                        <p className="text-white font-semibold text-sm">{story.client_name || 'Client'}</p>
                        <p className="text-purple-400 text-xs">{new Date(story.created_at).toLocaleDateString()}</p>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-2">
                      <button
                        onClick={() => { setEditingStory(story); setShowAddStory(true); }}
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-500 rounded-lg text-white transition-colors text-sm"
                      >
                        <Edit className="w-4 h-4" />Edit
                      </button>
                      <button
                        onClick={() => handleDeleteSuccessStory(story.id)}
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-red-600/20 hover:bg-red-600/30 border border-red-500/30 rounded-lg text-red-400 transition-colors text-sm"
                      >
                        <Trash2 className="w-4 h-4" />Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <Award className="w-16 h-16 text-purple-500/30 mx-auto mb-4" />
                <p className="text-xl text-purple-300 mb-2">No success stories yet</p>
                <p className="text-purple-400">Share your success stories to attract more customers!</p>
              </div>
            )}
          </div>
        )}

        {/* ── Profile Tab ───────────────────────────────────────────────────── */}
        {activeTab === 'profile' && (
          <div>
            <div className="mb-8">
              <h1 className="text-5xl font-bold mb-3 text-white">Vendor Profile</h1>
              <p className="text-purple-300">Manage your business information</p>
            </div>

            <div className="max-w-2xl bg-slate-900/60 border border-purple-500/20 rounded-xl p-8">
              <div className="flex items-center gap-4 mb-8 p-6 bg-slate-800/50 rounded-2xl">
                <div className="w-24 h-24 rounded-full bg-gradient-to-br from-purple-500 to-violet-600 flex items-center justify-center border-4 border-purple-500/30">
                  <span className="text-3xl text-white font-bold">{user.name.charAt(0).toUpperCase()}</span>
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-white">{profileForm.businessName}</h3>
                  <p className="text-purple-300">{profileForm.email}</p>
                </div>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="block text-sm text-purple-300 mb-2">Business Name</label>
                  <input type="text" name="businessName" value={profileForm.businessName} onChange={handleProfileFormChange}
                    className="w-full px-4 py-3 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50" />
                </div>
                <div>
                  <label className="block text-sm text-purple-300 mb-2">Email Address</label>
                  <input type="email" name="email" value={profileForm.email} onChange={handleProfileFormChange}
                    className="w-full px-4 py-3 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50" />
                </div>
                <div>
                  <label className="block text-sm text-purple-300 mb-2">Phone Number</label>
                  <input type="tel" name="phone" value={profileForm.phone} onChange={handleProfileFormChange} placeholder="Enter phone number"
                    className="w-full px-4 py-3 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white placeholder-purple-300/50 focus:outline-none focus:ring-2 focus:ring-purple-500/50" />
                </div>
                <div>
                  <label className="block text-sm text-purple-300 mb-2">Business Location</label>
                  <input type="text" name="location" value={profileForm.location} onChange={handleProfileFormChange} placeholder="City, State"
                    className="w-full px-4 py-3 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white placeholder-purple-300/50 focus:outline-none focus:ring-2 focus:ring-purple-500/50" />
                </div>
                <div>
                  <label className="block text-sm text-purple-300 mb-2">Business Description</label>
                  <textarea name="description" value={profileForm.description} onChange={handleProfileFormChange} rows={4} placeholder="Tell customers about your business..."
                    className="w-full px-4 py-3 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white placeholder-purple-300/50 focus:outline-none focus:ring-2 focus:ring-purple-500/50" />
                </div>
                <button onClick={handleSaveProfile} disabled={savingProfile}
                  className="w-full bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 py-3 rounded-lg text-white transition-all shadow-lg shadow-purple-500/30 disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {savingProfile ? (<><Loader2 className="w-4 h-4 animate-spin" />Saving...</>) : 'Save Changes'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── Earnings Tab ──────────────────────────────────────────────────── */}
        {activeTab === 'earnings' && (
          <div>
            <div className="mb-8">
              <h1 className="text-5xl font-bold mb-3 text-white">Earnings</h1>
              <p className="text-purple-300">Track your payment and earnings</p>
            </div>

            <div className="grid md:grid-cols-3 gap-6 mb-8">
              <div className="bg-slate-900/60 border border-purple-500/20 rounded-xl p-6">
                <div className="flex items-center gap-3 mb-2">
                  <DollarSign className="w-5 h-5 text-green-400" />
                  <span className="text-sm text-purple-300">Total Earnings</span>
                </div>
                <div className="text-3xl text-white">
                  ${new Intl.NumberFormat('en-US', {
                    style: 'currency',
                    currency: 'USD',
                    minimumFractionDigits: 0
                  }).format(
                    bookings
                      .filter(b => b?.status === 'completed' || b?.status === 'confirmed')
                      .reduce((sum, b) => {
                        const amt = Number(b?.total_amount);
                        return sum + (Number.isFinite(amt) ? amt : 0);
                      }, 0)
                  )}
                </div>
              </div>
              <div className="bg-slate-900/60 border border-purple-500/20 rounded-xl p-6">
                <div className="flex items-center gap-3 mb-2">
                  <TrendingUp className="w-5 h-5 text-purple-400" />
                  <span className="text-sm text-purple-300">Paid Bookings</span>
                </div>
                <div className="text-3xl text-white">
                  {bookings.filter(b => b.status === 'confirmed' || b.status === 'completed').length}
                </div>
              </div>
              <div className="bg-slate-900/60 border border-purple-500/20 rounded-xl p-6">
                <div className="flex items-center gap-3 mb-2">
                  <Calendar className="w-5 h-5 text-yellow-400" />
                  <span className="text-sm text-purple-300">Pending Payments</span>
                </div>
                <div className="text-3xl text-white">
                  {bookings.filter(b => b.status === 'pending').length}
                </div>
              </div>
            </div>

            <div className="bg-slate-900/60 border border-purple-500/20 rounded-xl p-6">
              <h3 className="text-xl text-white mb-6">Recent Payments</h3>
              {bookings.length > 0 ? (
                <div className="space-y-4">
                  {bookings.map(booking => (
                    <div key={booking.id} className="flex items-center justify-between p-4 bg-slate-800/60 rounded-lg">
                      <div>
                        <div className="text-white">{booking.customer_name || 'Customer'}</div>
                        <div className="text-sm text-purple-300">{booking.service_name}</div>
                        <div className="text-xs text-purple-400">{new Date(booking.booking_date).toLocaleDateString()}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-white font-medium">{new Intl.NumberFormat('en-US', {
                          style: 'currency',
                          currency: 'USD'
                        }).format(booking.total_amount || 0)}</div>
                        <span className={`px-2 py-1 rounded-full text-xs border ${
                          booking.status === 'confirmed' || booking.status === 'completed'
                            ? 'bg-green-500/20 text-green-400 border-green-500/30'
                            : 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30'
                        }`}>
                          {booking.status === 'confirmed' || booking.status === 'completed' ? 'Paid' : 'Pending'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <DollarSign className="w-12 h-12 text-purple-500/30 mx-auto mb-2" />
                  <p className="text-purple-300">No payment history yet</p>
                  <p className="text-purple-400 text-sm">Completed bookings will appear here</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ── Add/Edit Service Modal ─────────────────────────────────────────── */}
      {showAddService && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-purple-500/30 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-slate-900 border-b border-purple-500/20 p-6 flex items-center justify-between">
              <h2 className="text-2xl text-white">{editingService ? 'Edit Service' : 'Add New Service'}</h2>
              <button onClick={() => { setShowAddService(false); setEditingService(null); }}
                className="text-purple-300 hover:text-white transition-colors text-2xl">×</button>
            </div>
            <form onSubmit={(e) => { e.preventDefault(); handleAddService(new FormData(e.currentTarget)); }} className="p-6 space-y-4">
              <div>
                <label className="block text-sm text-purple-300 mb-2">Service Name</label>
                <input name="name" type="text" defaultValue={editingService?.name} placeholder="Enter service name" required
                  className="w-full px-4 py-3 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white placeholder-purple-300/50 focus:outline-none focus:ring-2 focus:ring-purple-500/50" />
              </div>
              <div>
                <label className="block text-sm text-purple-300 mb-2">Category</label>
                <select name="category" defaultValue={editingService?.category} required
                  className="w-full px-4 py-3 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50">
                  <option value="">Select category</option>
                  <option value="Venues">Venues</option>
                  <option value="Catering">Catering</option>
                  <option value="Photography">Photography</option>
                  <option value="Decoration">Decoration</option>
                  <option value="Entertainment">Entertainment</option>
                  <option value="Planning">Planning</option>
                </select>
              </div>
              <div>
                <label className="block text-sm text-purple-300 mb-2">Price Per Person</label>
                <input name="price_per_person" type="number" step="0.01" min="0" defaultValue={editingService?.price_per_person} placeholder="e.g., 150" required
                  className="w-full px-4 py-3 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white placeholder-purple-300/50 focus:outline-none focus:ring-2 focus:ring-purple-500/50" />
              </div>
              <div>
                <label className="block text-sm text-purple-300 mb-2">Location</label>
                <input name="location" type="text" defaultValue={editingService?.location} placeholder="City, State" required
                  className="w-full px-4 py-3 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white placeholder-purple-300/50 focus:outline-none focus:ring-2 focus:ring-purple-500/50" />
              </div>
              <div>
                <label className="block text-sm text-purple-300 mb-2">Availability</label>
                <select name="availability" defaultValue={editingService?.availability || 'Available'}
                  className="w-full px-4 py-3 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50">
                  <option value="Available">Available</option>
                  <option value="Limited Availability">Limited Availability</option>
                  <option value="Not Available">Not Available</option>
                </select>
              </div>
              <div>
                <label className="block text-sm text-purple-300 mb-2">Description</label>
                <textarea name="description" rows={4} defaultValue={editingService?.description} placeholder="Describe your service..." required
                  className="w-full px-4 py-3 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white placeholder-purple-300/50 focus:outline-none focus:ring-2 focus:ring-purple-500/50" />
              </div>
              <div>
                <label className="block text-sm text-purple-300 mb-2">Service Image</label>
                <input ref={serviceFileInputRef} type="file" accept="image/*"
                  className="w-full px-4 py-3 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-purple-600 file:text-white file:cursor-pointer" />
                {editingService?.image && (
                  <p className="text-sm text-purple-400 mt-2">Current image will be kept if no new image is uploaded</p>
                )}
              </div>
              <button type="submit" disabled={submitting}
                className="w-full bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 py-3 rounded-lg text-white transition-all shadow-lg shadow-purple-500/30 disabled:opacity-60 flex items-center justify-center gap-2">
                {submitting ? (<><Loader2 className="w-4 h-4 animate-spin" />Saving...</>) : editingService ? 'Update Service' : 'Add Service'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ── Add/Edit Success Story Modal ──────────────────────────────────── */}
      {showAddStory && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-purple-500/30 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-slate-900 border-b border-purple-500/20 p-6 flex items-center justify-between">
              <h2 className="text-2xl text-white">{editingStory ? 'Edit Success Story' : 'Add New Success Story'}</h2>
              <button onClick={() => { setShowAddStory(false); setEditingStory(null); }}
                className="text-purple-300 hover:text-white transition-colors text-2xl">×</button>
            </div>
            <form onSubmit={handleSubmitSuccessStory} className="p-6 space-y-4">
              <div>
                <label className="block text-sm text-purple-300 mb-2">Title</label>
                <input name="title" type="text" defaultValue={editingStory?.title} placeholder="e.g., Amazing Wedding Reception" required
                  className="w-full px-4 py-3 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white placeholder-purple-300/50 focus:outline-none focus:ring-2 focus:ring-purple-500/50" />
              </div>
              <div>
                <label className="block text-sm text-purple-300 mb-2">Client Name</label>
                <input name="clientName" type="text" defaultValue={editingStory?.client_name} placeholder="e.g., John & Jane Doe" required
                  className="w-full px-4 py-3 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white placeholder-purple-300/50 focus:outline-none focus:ring-2 focus:ring-purple-500/50" />
              </div>
              <div>
                <label className="block text-sm text-purple-300 mb-2">Rating</label>
                <select name="rating" defaultValue={editingStory?.rating || 5}
                  className="w-full px-4 py-3 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50">
                  <option value="5">5 Stars - Excellent</option>
                  <option value="4">4 Stars - Great</option>
                  <option value="3">3 Stars - Good</option>
                  <option value="2">2 Stars - Fair</option>
                  <option value="1">1 Star - Poor</option>
                </select>
              </div>
              <div>
                <label className="block text-sm text-purple-300 mb-2">Description</label>
                <textarea name="description" rows={4} defaultValue={editingStory?.description} placeholder="Tell the story of your successful event..." required
                  className="w-full px-4 py-3 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white placeholder-purple-300/50 focus:outline-none focus:ring-2 focus:ring-purple-500/50" />
              </div>
              <div>
                <label className="block text-sm text-purple-300 mb-2">Image (optional)</label>
                <input ref={storyFileInputRef} type="file" accept="image/*"
                  className="w-full px-4 py-3 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-purple-600 file:text-white file:cursor-pointer" />
              </div>
              <button type="submit" disabled={submitting}
                className="w-full bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 py-3 rounded-lg text-white transition-all shadow-lg shadow-purple-500/30 disabled:opacity-60 flex items-center justify-center gap-2">
                {submitting ? (<><Loader2 className="w-4 h-4 animate-spin" />Submitting...</>) : editingStory ? 'Update Story' : 'Submit for Review'}
              </button>
              <p className="text-sm text-purple-400 text-center">
                Your success story will be reviewed by our team before appearing on the website.
              </p>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}