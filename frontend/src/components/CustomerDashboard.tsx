import { useState, useEffect, useRef } from 'react';
import { Search, MapPin, Star, LogOut, User, Heart, ShoppingBag, Loader2, Home, Upload, X, MessageSquare, Send, Mail, Phone, Eye, Check, CheckCircle } from 'lucide-react';
import { ImageWithFallback } from './figma/ImageWithFallback';
import { servicesAPI, bookingsAPI, usersAPI, testimonialsAPI, messagesAPI, vendorsContactAPI, customersAPI } from '../services/api';
import BookingCard from './customer/BookingCard';
import { bookingRequestsAPI } from '../services/bookingRequestsAPI';
import { toast } from 'sonner';
import { EventverseLogo } from './EventverseLogo';





interface CustomerDashboardProps {
  user: { name: string; email: string; id: string; profile_picture?: string };
  onSignOut: () => void;
  onNavigateHome: () => void;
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
  vendor_id?: number;
  vendorName?: string;
}

interface Booking {
  id: number;
  service_id: number;
  booking_date: string;
  status: string;
  message?: string;
  service_name?: string;
  category?: string;
  price?: string;
  image?: string;
  vendor_name?: string;
  vendor_id?: number;
  customer_name?: string;
  last_message?: string;
  last_message_at?: string;
  message_count?: number;
  payment_status?: string;
  is_done?: boolean;
  vendor_done?: boolean;
  customer_done?: boolean;
  persons?: number;
  price_per_person?: number;
  total_amount?: number;
  hasRated?: boolean;
  my_rating?: number;
  my_comment?: string | null;
}

interface Testimonial {
  id: number;
  vendor_id: number;
  customer_id: number;
  title: string;
  description: string;
  rating: number;
  is_verified: 'pending' | 'approved' | 'rejected';
  created_at: string;
  vendor_name?: string;
}

interface RatingBooking extends Booking {
  ratedLocally?: boolean;
}

export function CustomerDashboard({ user, onSignOut, onNavigateHome }: CustomerDashboardProps) {
const [activeTab, setActiveTab] = useState<'browse' | 'bookings' | 'messages' | 'testimonials' | 'profile'>('browse');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedVendor, setSelectedVendor] = useState<Service | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [favorites, setFavorites] = useState<number[]>(() => {
    if (typeof window !== 'undefined') {
const saved = localStorage.getItem('eventverse_favorites');
      if (saved) {

        try {
          return JSON.parse(saved);
        } catch (e) {
          console.error('Error parsing favorites:', e);
        }
      }
    }
    return [];
  });
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
localStorage.setItem('eventverse_favorites', JSON.stringify(favorites));
    }
  }, [favorites]);
  const [loading, setLoading] = useState(true);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingDate, setBookingDate] = useState('');
  const [guestCount, setGuestCount] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');
  const [profilePicture, setProfilePicture] = useState<string>(user.profile_picture || '');
  const [uploadingPicture, setUploadingPicture] = useState(false);
  
  const [profileForm, setProfileForm] = useState({
    name: user.name || '',
    email: user.email || '',
    phone: '',
    address: ''
  });
  const [savingProfile, setSavingProfile] = useState(false);

const [showTestimonialModal, setShowTestimonialModal] = useState(false);
  const [selectedRatingBooking, setSelectedRatingBooking] = useState<Booking | null>(null);
  const [selectedVendorForTestimonial, setSelectedVendorForTestimonial] = useState<Service | null>(null);
  const [testimonialRating, setTestimonialRating] = useState(5);

  const [testimonialComment, setTestimonialComment] = useState('');
  const [submittingTestimonial, setSubmittingTestimonial] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [showContactVendorModal, setShowContactVendorModal] = useState(false);
  const [contactVendorInfo, setContactVendorInfo] = useState<{vendor_id: number; vendor_name: string; contact_email: string; phone?: string; bookingId?: number} | null>(null);
  const [contactMessage, setContactMessage] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);

  const [showViewDetailsModal, setShowViewDetailsModal] = useState(false);
  const [selectedBookingDetails, setSelectedBookingDetails] = useState<Booking | null>(null);

  const [messageBookings, setMessageBookings] = useState<Booking[]>([]);
  const [selectedChatBooking, setSelectedChatBooking] = useState<Booking | null>(null);
  const [chatMessages, setChatMessages] = useState<any[]>([]);
  const [chatMessage, setChatMessage] = useState('');
  const [sendingChatMessage, setSendingChatMessage] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const chatMessagesEndRef = useRef<HTMLDivElement>(null);



  const categories = ['all', 'Venues', 'Catering', 'Photography', 'Decoration', 'Entertainment', 'Planning'];

  useEffect(() => {
    const fetchServices = async () => {
      try {
        setLoading(true);
        const params: { category?: string; search?: string } = {};
        if (selectedCategory !== 'all') {
          params.category = selectedCategory;
        }
        if (searchTerm) {
          params.search = searchTerm;
        }
        const data = await servicesAPI.getAll(params);
        setServices(data);
      } catch (error) {
        console.error('Error fetching services:', error);
        toast.error('Failed to load services. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchServices();
  }, [selectedCategory, searchTerm]);

  useEffect(() => {
    const fetchBookings = async () => {
      try {
        const data = await bookingsAPI.getAll();
        setBookings(data);
      } catch (error) {
        console.error('Error fetching bookings:', error);
      }
    };

    if (activeTab === 'bookings' || activeTab === 'testimonials') {
      fetchBookings();
    }
  }, [activeTab]);

  useEffect(() => {
    const fetchTestimonials = async () => {
      if (activeTab === 'testimonials') {
        try {
          setLoading(true);
          const data = await testimonialsAPI.getMyTestimonials();
          setTestimonials(data);
        } catch (error) {
          console.error('Error fetching testimonials:', error);
          toast.error('Failed to load testimonials');
        } finally {
          setLoading(false);
        }
      }
    };

    fetchTestimonials();
  }, [activeTab, user.id]);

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

  useEffect(() => {
    chatMessagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const profileData = await customersAPI.getProfile();
        if (profileData) {
          setProfileForm(prev => ({
            ...prev,
            phone: profileData.phone || '',
            address: profileData.address || ''
          }));
          if (profileData.profile_picture) {
            setProfilePicture(profileData.profile_picture);
          }
        }
      } catch (error) {
        console.log('Customer profile not found yet');
      }
    };
    fetchProfile();
  }, []);

  const handleProfilePictureUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadingPicture(true);
      const formData = new FormData();
      formData.append('profilePicture', file);
      
      const result = await customersAPI.uploadProfilePicture(formData);
      setProfilePicture(result.profilePicture);
      toast.success('Profile picture updated successfully');
    } catch (error) {
      console.error('Error uploading profile picture:', error);
      toast.error('Failed to upload profile picture');
    } finally {
      setUploadingPicture(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDeleteProfilePicture = async () => {
    try {
      setUploadingPicture(true);
      await customersAPI.deleteProfilePicture();
      setProfilePicture('');
      toast.success('Profile picture removed');
    } catch (error) {
      console.error('Error deleting profile picture:', error);
      toast.error('Failed to remove profile picture');
    } finally {
      setUploadingPicture(false);
    }
  };

  const handleProfileFormChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setProfileForm(prev => ({ ...prev, [name]: value }));
  };

  const handleSaveProfile = async () => {
    try {
      setSavingProfile(true);
      await customersAPI.updateProfile({
        phone: profileForm.phone,
        address: profileForm.address
      });
      toast.success('Profile saved successfully');
    } catch (error) {
      console.error('Error saving profile:', error);
      toast.error('Failed to save profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleBookService = (vendor: Service) => {
    setSelectedVendor(vendor);
    setBookingDate('');
    setGuestCount('');
    setSpecialRequests('');
  };

  const handleSubmitBooking = async () => {
    if (!selectedVendor || !bookingDate) {
      toast.error('Please select a date for your booking');
      return;
    }

    try {
      setBookingLoading(true);
      const persons = parseInt(guestCount);
      const pricePerPerson = selectedVendor!.price_per_person;
      const totalAmount = pricePerPerson * persons;
      
      await bookingsAPI.create({
        serviceId: selectedVendor!.id,
        date: bookingDate,
        numberOfPersons: persons,
        pricePerPerson,
        totalAmount,
        message: specialRequests
      });
      toast.success('Booking request sent! The vendor will contact you soon.');
      setSelectedVendor(null);
      const data = await bookingsAPI.getAll();
      setBookings(data);
      setActiveTab('bookings');
    } catch (error: unknown) {
      console.error('Error creating booking:', error);
      const err = error as { response?: { data?: { error?: string } } };
      toast.error(err.response?.data?.error || 'Failed to create booking. Please try again.');
    } finally {
      setBookingLoading(false);
    }
  };

const handleRateBooking = (booking: Booking) => {
    setSelectedRatingBooking(booking);
    // Mock service data from booking - in production fetch from API if needed
    const mockService: Service = {
      id: booking.service_id || 0,
      name: booking.service_name || 'Service',
      category: booking.category || 'General',
      rating: 0,
      reviews: 0,
      image: booking.image || '/default-service.jpg',
      price_per_person: booking.price_per_person || 0,
      location: 'N/A',
      description: '',
      availability: 'Available',
      vendorName: booking.vendor_name || 'Vendor'
    };
    setSelectedVendorForTestimonial(mockService);
    setShowTestimonialModal(true);
  };

  const handleSubmitTestimonial = async () => {
    if (!selectedRatingBooking) {
      toast.error('Please select a booking to rate');
      return;
    }

    try {
      setSubmittingTestimonial(true);
      await testimonialsAPI.submit({
        vendorId: selectedRatingBooking.vendor_id!,
        rating: testimonialRating,
        comment: testimonialComment.trim() || '',
        bookingId: selectedRatingBooking.id // Send booking ID for backend validation
      });
      toast.success('Rating submitted successfully! Thank you for your feedback.');

      setShowTestimonialModal(false);
      setSelectedRatingBooking(null);
      setTestimonialRating(5);
      setTestimonialComment('');

      // Refresh testimonials so ratedBookingIdsFromTestimonials updates
      const data = await testimonialsAPI.getMyTestimonials();
      setTestimonials(data);
    } catch (error: any) {
      console.error('Error submitting rating:', error);
      toast.error(error.response?.data?.error || 'Failed to submit rating. Please try again.');
    } finally {
      setSubmittingTestimonial(false);
    }
  };


  const toggleFavorite = (serviceId: number) => {
    setFavorites(prev => 
      prev.includes(serviceId) 
        ? prev.filter(id => id !== serviceId)
        : [...prev, serviceId]
    );
    toast.info(favorites.includes(serviceId) ? 'Removed from favorites' : 'Added to favorites');
  };

  const handleContactVendor = async (vendorId: number, vendorName: string, bookingId?: number) => {
    try {
      const vendorInfo = await vendorsContactAPI.getContact(vendorId);
      setContactVendorInfo({...vendorInfo, bookingId});
      setShowContactVendorModal(true);
    } catch (error) {
      console.error('Error fetching vendor contact:', error);
      toast.error('Failed to get vendor contact information');
    }
  };

  const handleSendMessage = async () => {
    if (!contactVendorInfo || !contactMessage.trim()) {
      toast.error('Please enter a message');
      return;
    }

    try {
      setSendingMessage(true);
      await messagesAPI.send({
        vendorId: contactVendorInfo!.vendor_id,
        bookingId: contactVendorInfo.bookingId,
        message: contactMessage
      });
      toast.success('Message sent to vendor!');
      setShowContactVendorModal(false);
      setContactMessage('');
      setContactVendorInfo(null);
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error('Failed to send message');
    } finally {
      setSendingMessage(false);
    }
  };

  const handleViewBookingDetails = (booking: Booking) => {
    setSelectedBookingDetails(booking);
    setShowViewDetailsModal(true);
  };

  const handleContactVendorClick = (booking: Booking) => {
    if (booking.vendor_id && booking.vendor_name) {
      handleContactVendor(booking!.vendor_id!, booking!.vendor_name!, booking.id);
    }
  };



  const handleSendChatMessage = async () => {
    if (!selectedChatBooking || !chatMessage.trim()) return;
    
    try {
      setSendingChatMessage(true);
      await messagesAPI.send({
        vendorId: selectedChatBooking.vendor_id!,
        bookingId: selectedChatBooking.id,
        message: chatMessage
      });
      setChatMessage('');
      const data = await messagesAPI.getByBooking(selectedChatBooking.id);
      setChatMessages(data.messages || []);
      const bookingsData = await messagesAPI.getBookingsWithMessages();
      setMessageBookings(bookingsData);
    } catch (error) {
      console.error('Error sending chat message:', error);
      toast.error('Failed to send message');
    } finally {
      setSendingChatMessage(false);
    }
  };

  const filteredVendors = services.filter(vendor => {
    const matchesCategory = selectedCategory === 'all' || vendor.category === selectedCategory;
    const matchesSearch = vendor.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         vendor.category.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const ratedBookingIdsFromTestimonials = new Set(
    testimonials
      .map((t: any) => t.booking_id)
      .filter((id: any): id is number => typeof id === 'number')
  );

  const completedBookingsForRating = bookings
    .filter(b => b.customer_done && b.vendor_done && !ratedBookingIdsFromTestimonials.has(b.id))
    .map(b => ({
      ...b,
    } as RatingBooking));


  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmed':
        return 'bg-green-500/20 text-green-400';
      case 'pending':
        return 'bg-yellow-500/20 text-yellow-400';
      case 'cancelled':
        return 'bg-red-500/20 text-red-400';
      case 'completed':
        return 'bg-blue-500/20 text-blue-400';
      default:
        return 'bg-gray-500/20 text-gray-400';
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
      <nav className="bg-slate-950/80 backdrop-blur-md border-b border-purple-500/20 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
              <div className="flex items-center gap-2">
                <EventverseLogo />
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
        <div className="flex gap-3 mb-8">
          <button
            onClick={() => setActiveTab('browse')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg transition-all whitespace-nowrap ${
              activeTab === 'browse'
                ? 'bg-gradient-to-r from-purple-600 to-violet-600 text-white shadow-lg shadow-purple-500/30'
                : 'bg-slate-900/60 text-purple-300 hover:text-white border border-purple-500/20'
            }`}
          >
            <Search className="w-5 h-5" />
            Browse Services
          </button>
          <button
            onClick={() => setActiveTab('bookings')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg transition-all whitespace-nowrap ${
              activeTab === 'bookings'
                ? 'bg-gradient-to-r from-purple-600 to-violet-600 text-white shadow-lg shadow-purple-500/30'
                : 'bg-slate-900/60 text-purple-300 hover:text-white border border-purple-500/20'
            }`}
          >
            <ShoppingBag className="w-5 h-5" />
            My Bookings
          </button>
          <button
            onClick={() => setActiveTab('messages')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg transition-all whitespace-nowrap ${
              activeTab === 'messages'
                ? 'bg-gradient-to-r from-purple-600 to-violet-600 text-white shadow-lg shadow-purple-500/30'
                : 'bg-slate-900/60 text-purple-300 hover:text-white border border-purple-500/20'
            }`}
          >
            <MessageSquare className="w-5 h-5" />
            Messages
          </button>
          <button
            onClick={() => setActiveTab('testimonials')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg transition-all whitespace-nowrap ${
              activeTab === 'testimonials'
                ? 'bg-gradient-to-r from-purple-600 to-violet-600 text-white shadow-lg shadow-purple-500/30'
                : 'bg-slate-900/60 text-purple-300 hover:text-white border border-purple-500/20'
            }`}
          >
            <Star className="w-5 h-5" />
            Testimonials
          </button>
          <button
            onClick={() => setActiveTab('profile')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg transition-all whitespace-nowrap ${
              activeTab === 'profile'
                ? 'bg-gradient-to-r from-purple-600 to-violet-600 text-white shadow-lg shadow-purple-500/30'
                : 'bg-slate-900/60 text-purple-300 hover:text-white border border-purple-500/20'
            }`}
          >
            <User className="w-5 h-5" />
            Profile
          </button>
        </div>

        {activeTab === 'browse' && (
          <div>
            <div className="mb-8">
              <h1 className="text-4xl mb-4 text-white">Browse Services</h1>
              <p className="text-purple-300">Find the perfect vendors for your event</p>
            </div>

            <div className="bg-slate-900/60 backdrop-blur-xl p-6 rounded-xl border border-purple-500/20 mb-8">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-purple-400" />
                  <input
                    type="text"
                    placeholder="Search vendors..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white placeholder-purple-300/50 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  />
                </div>
                <div className="flex gap-2 overflow-x-auto">
                  {categories.map(category => (
                    <button
                      key={category}
                      onClick={() => setSelectedCategory(category)}
                      className={`px-4 py-2 rounded-lg whitespace-nowrap transition-all ${
                        selectedCategory === category
                          ? 'bg-purple-600 text-white'
                          : 'bg-slate-800/60 text-purple-300 hover:text-white border border-purple-500/30'
                      }`}
                    >
                      {category === 'all' ? 'All Categories' : category}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="w-10 h-10 text-purple-500 animate-spin" />
                <span className="ml-3 text-purple-300">Loading services...</span>
              </div>
            ) : filteredVendors.length > 0 ? (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredVendors.map(vendor => (
                  <div
                    key={vendor.id}
                    className="group bg-slate-900/60 border border-purple-500/20 hover:border-purple-500/50 rounded-xl overflow-hidden transition-all hover:shadow-xl hover:shadow-purple-500/20"
                  >
                    <div className="aspect-[4/3] relative overflow-hidden">
                      <ImageWithFallback
                        src={vendor.image}
                        alt={vendor.name}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      />
                      <button 
                        onClick={() => toggleFavorite(vendor.id)} 
                        className="absolute top-4 right-4 w-10 h-10 bg-slate-900/90 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-purple-600 transition-colors"
                      >
                        <Heart className={`w-5 h-5 ${favorites.includes(vendor.id) ? 'fill-purple-400 text-purple-400' : 'text-white'}`} />
                      </button>
                      <div className="absolute bottom-4 left-4 bg-slate-900/90 backdrop-blur-sm px-3 py-1 rounded-full text-sm text-purple-300">
                        ${vendor.price_per_person}/person
                      </div>
                    </div>
                    <div className="p-6">
                      <div className="text-sm text-purple-400 mb-2">{vendor.category}</div>
                      <h3 className="text-xl text-white mb-2">{vendor.name}</h3>
                      <div className="flex items-center gap-2 mb-3">
                        <MapPin className="w-4 h-4 text-purple-400" />
                        <span className="text-sm text-purple-300">{vendor.location}</span>
                      </div>
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                          <Star className="w-5 h-5 text-yellow-400 fill-yellow-400" />
                          <span className="text-white">{vendor.rating}</span>
                          <span className="text-purple-400">({vendor.reviews})</span>
                        </div>
                        <span className={`text-sm px-2 py-1 rounded ${
                          vendor.availability === 'Available' 
                            ? 'bg-green-500/20 text-green-400' 
                            : 'bg-yellow-500/20 text-yellow-400'
                        }`}>
                          {vendor.availability}
                        </span>
                      </div>
                      <button
                        onClick={() => handleBookService(vendor)}
                        className="w-full bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 py-2 rounded-lg text-white transition-all"
                      >
                        View Details & Book
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <Search className="w-16 h-16 text-purple-500/30 mx-auto mb-4" />
                <p className="text-xl text-purple-300 mb-2">No services found</p>
                <p className="text-purple-400">Try adjusting your search or filters</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'bookings' && (
          <div>
            <div className="mb-8">
              <h1 className="text-4xl mb-4 text-white">My Bookings</h1>
              <p className="text-purple-300">Manage your service bookings</p>
            </div>

            {bookings.length > 0 ? (
              <div className="space-y-4">
{bookings.map(booking => (
                  <BookingCard 
                    key={booking.id} 
                    booking={booking} 
                    onRefresh={async () => {
                      try {
                        const data = await bookingsAPI.getAll();
                        setBookings(data);
                      } catch (error) {
                        console.error('Error refreshing bookings:', error);
                      }
                    }} 
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <ShoppingBag className="w-16 h-16 text-black-500/30 mx-auto mb-4" />
                <p className="text-xl text-white-300 mb-2">No bookings yet</p>
                <p className="text-white-400">Browse services and book your first vendor!</p>
                <button 
                  onClick={() => setActiveTab('browse')}
                  className="mt-6 bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 px-6 py-3 rounded-lg text-white transition-all"
                >
                  Browse Services
                </button>
              </div>
            )}
          </div>
        )}

        {activeTab === 'messages' && (
          <div>
            <div className="mb-8">
              <h1 className="text-4xl mb-4 text-white">Messages</h1>
              <p className="text-purple-300">Chat with vendors about your bookings</p>
            </div>

            <div className="bg-slate-900/60 border border-purple-500/20 rounded-xl overflow-hidden">
              <div className="flex h-[500px]">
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
                              {(booking.vendor_name || 'V')[0].toUpperCase()}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between">
                                <h3 className="text-white font-medium truncate">{booking.vendor_name || 'Vendor'}</h3>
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
                        <p className="text-purple-400 text-sm">Contact a vendor from your bookings to start chatting</p>
                      </div>
                    </div>
                  )}
                </div>

                <div className={`${selectedChatBooking ? 'block' : 'hidden md:block'} w-full md:w-2/3 flex flex-col`}>
                  {selectedChatBooking ? (
                    <>
                      <div className="p-4 border-b border-purple-500/20 flex items-center gap-3">
                        <button
                          onClick={() => setSelectedChatBooking(null)}
                          className="md:hidden text-purple-300 hover:text-white"
                        >
                          ←
                        </button>
                        <div className="w-10 h-10 rounded-full bg-purple-600 flex items-center justify-center text-white font-bold">
                          {(selectedChatBooking.vendor_name || 'V')[0].toUpperCase()}
                        </div>
                        <div>
                          <h3 className="text-white font-medium">{selectedChatBooking.vendor_name || 'Vendor'}</h3>
                          <p className="text-purple-300 text-sm">{selectedChatBooking.service_name}</p>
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
                              {String(msg.sender_id) !== String(user.id) && selectedChatBooking.vendor_name && (
                                <p className="text-xs font-medium text-purple-400 mb-1">
                                  {selectedChatBooking.vendor_name}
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
                        <p className="text-purple-400">Choose a vendor to start chatting</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'testimonials' && (
          <div>
            <div className="mb-8">
              <h1 className="text-4xl mb-4 text-white">My Testimonials</h1>
              <p className="text-purple-300">Your submitted testimonials and reviews</p>
            </div>

{completedBookingsForRating.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
                {completedBookingsForRating.map((booking) => (
                  <div key={booking.id} className="bg-slate-900/60 border border-purple-500/20 rounded-xl p-6 hover:shadow-lg hover:shadow-purple-500/20 transition-all group">
                    <ImageWithFallback
                      src={booking.image || '/default-service.jpg'}
                      alt={booking.service_name || ''}
                      className="w-full h-32 object-cover rounded-lg mb-4 group-hover:scale-[1.02] transition-transform duration-200"
                    />
                    <h3 className="text-lg font-bold text-white mb-1 line-clamp-1">{booking.service_name}</h3>
                    <p className="text-purple-300 mb-4 text-sm">{booking.vendor_name}</p>
                    <p className="text-xs text-purple-400 mb-3">Booking #{booking.id} • {new Date(booking.booking_date).toLocaleDateString()}</p>
                    {!ratedBookingIdsFromTestimonials.has(booking.id) ? (

                      <button
                        onClick={() => handleRateBooking(booking)}
                        className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 py-3 px-4 rounded-lg text-white font-medium transition-all shadow-lg shadow-emerald-500/30 hover:shadow-xl hover:shadow-emerald-500/40 flex items-center justify-center gap-2 group-hover:scale-[1.02]"
                      >
                        <Star className="w-5 h-5 inline fill-current" />
                        Rate This Service
                      </button>
                    ) : (
                      <div className="w-full bg-gradient-to-r from-gray-700 to-gray-600 py-3 px-4 rounded-lg text-gray-300 font-medium flex items-center justify-center gap-2 shadow-md">
                        <CheckCircle className="w-5 h-5" />
                        Already Rated ✓
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {testimonials.length > 0 ? (
              <div className="space-y-4">
                {testimonials.map(testimonial => (
                  <div
                    key={testimonial.id}
                    className="bg-slate-900/60 border border-purple-500/20 rounded-xl p-6"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <h3 className="text-xl text-white mb-1">{testimonial.vendor_name || 'Vendor'}</h3>
                        <span className={`px-3 py-1 rounded-full text-sm border ${getVerificationColor(testimonial.is_verified)}`}>
                          {testimonial.is_verified === 'approved' ? 'Approved' : 
                           testimonial.is_verified === 'rejected' ? 'Rejected' : 'Pending Review'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        {[...Array(5)].map((_, i) => (
                          <Star key={i} className={`w-4 h-4 ${i < testimonial.rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-400'}`} />
                        ))}
                      </div>
                    </div>
                    <p className="text-purple-300">{testimonial.description}</p>
                    <div className="text-sm text-purple-400 mt-4">
                      Submitted on {new Date(testimonial.created_at).toLocaleDateString()}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <MessageSquare className="w-16 h-16 text-black-500/30 mx-auto mb-4" />
                <p className="text-xl text-black-300 mb-2">No testimonials yet</p>
                <p className="text-black-400">Complete a booking to leave a testimonial for vendors!</p>
              </div>
            )}
          </div>
        )}

{activeTab === 'profile' && (
          <div>
            <div className="mb-8">
              <h1 className="text-4xl mb-4 text-white">My Profile</h1>
              <p className="text-purple-300">Manage your account settings</p>
            </div>

            <div className="max-w-2xl bg-slate-900/60 border border-purple-500/20 rounded-xl p-8">
              <div className="space-y-6">
                <div>
                  <label className="block text-sm text-purple-300 mb-2">Full Name</label>
                  <input
                    type="text"
                    name="name"
                    value={profileForm.name}
                    onChange={handleProfileFormChange}
                    className="w-full px-4 py-3 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  />
                </div>
                <div>
                  <label className="block text-sm text-purple-300 mb-2">Email Address</label>
                  <input
                    type="email"
                    name="email"
                    value={profileForm.email}
                    onChange={handleProfileFormChange}
                    className="w-full px-4 py-3 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  />
                </div>
                <div>
                  <label className="block text-sm text-purple-300 mb-2">Phone Number</label>
                  <input
                    type="tel"
                    name="phone"
                    value={profileForm.phone}
                    onChange={handleProfileFormChange}
                    placeholder="Enter phone number"
                    className="w-full px-4 py-3 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white placeholder-purple-300/50 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  />
                </div>
                <div>
                  <label className="block text-sm text-purple-300 mb-2">Address</label>
                  <input
                    type="text"
                    name="address"
                    value={profileForm.address}
                    onChange={handleProfileFormChange}
                    placeholder="Enter your address"
                    className="w-full px-4 py-3 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white placeholder-purple-300/50 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  />
                </div>
                <button 
                  onClick={handleSaveProfile}
                  disabled={savingProfile}
                  className="w-full bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 py-3 rounded-lg text-white transition-all shadow-lg shadow-purple-500/30 disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {savingProfile ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    'Save Changes'
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {selectedVendor && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-purple-500/30 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-slate-900 border-b border-purple-500/20 p-6 flex items-center justify-between">
              <h2 className="text-2xl text-white">Book Service</h2>
              <button
                onClick={() => setSelectedVendor(null)}
                className="text-purple-300 hover:text-white transition-colors text-2xl"
              >
                ×
              </button>
            </div>
            <div className="p-6">
              <ImageWithFallback
                src={selectedVendor.image}
                alt={selectedVendor.name}
                className="w-full h-64 object-cover rounded-lg mb-6"
              />
              <h3 className="text-2xl text-white mb-2">{selectedVendor.name}</h3>
              <p className="text-purple-300 mb-4">{selectedVendor.description}</p>
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="bg-slate-800/60 p-4 rounded-lg">
                  <div className="text-sm text-purple-400 mb-1">Category</div>
                  <div className="text-white">{selectedVendor.category}</div>
                </div>
                <div className="bg-slate-800/60 p-4 rounded-lg">
                  <div className="text-sm text-purple-400 mb-1">Price Per Person</div>
                  <div className="text-white">${selectedVendor.price_per_person}/person</div>
                </div>
                <div className="bg-slate-800/60 p-4 rounded-lg">
                  <div className="text-sm text-purple-400 mb-1">Location</div>
                  <div className="text-white">{selectedVendor.location}</div>
                </div>
                <div className="bg-slate-800/60 p-4 rounded-lg">
                  <div className="text-sm text-purple-400 mb-1">Rating</div>
                  <div className="text-white flex items-center gap-1">
                    <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                    {selectedVendor.rating} ({selectedVendor.reviews} reviews)
                  </div>
                </div>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm text-purple-300 mb-2">Event Date *</label>
                  <input
                    type="date"
                    value={bookingDate}
                    onChange={(e) => setBookingDate(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  />
                </div>
                <div>
                  <label className="block text-sm text-purple-300 mb-2">Number of Guests *</label>
                  <input
                    type="number"
                    min="1"
                    placeholder="Expected number of guests"
                    value={guestCount}
                    onChange={(e) => setGuestCount(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white placeholder-purple-300/50 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                    required
                  />
                </div>
                {selectedVendor && guestCount && (
                  <div className="bg-emerald-500/10 border border-emerald-500/30 p-4 rounded-lg">
                    <div className="flex items-center justify-between">
                      <span className="text-emerald-300">Total Amount:</span>
                      <span className="text-2xl font-bold text-emerald-400">
                        ${parseFloat(selectedVendor.price_per_person.toString()) * parseInt(guestCount || '0')}
                      </span>
                    </div>
                    <p className="text-sm text-emerald-300 mt-1">
                      {parseInt(guestCount)} guests × ${selectedVendor.price_per_person}/person
                    </p>
                  </div>
                )}
                <div>
                  <label className="block text-sm text-purple-300 mb-2">Special Requests</label>
                  <textarea
                    rows={4}
                    placeholder="Any special requirements or questions..."
                    value={specialRequests}
                    onChange={(e) => setSpecialRequests(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white placeholder-purple-300/50 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  ></textarea>
                </div>
                <button
                  onClick={handleSubmitBooking}
                  disabled={bookingLoading || !bookingDate}
                  className="w-full bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 py-3 rounded-lg text-white transition-all shadow-lg shadow-purple-500/30 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {bookingLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Sending Request...
                    </>
                  ) : (
                    'Send Booking Request'
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

{showTestimonialModal && selectedRatingBooking && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-purple-500/30 rounded-2xl max-w-md w-full">
            <div className="sticky top-0 bg-slate-900 border-b border-purple-500/20 p-6 flex items-center justify-between">
              <h2 className="text-2xl text-white">Rate Your Experience</h2>
              <button
                onClick={() => {
                  setShowTestimonialModal(false);
                  setSelectedRatingBooking(null);
                  setSelectedVendorForTestimonial(null);
                  setTestimonialComment('');
                  setTestimonialRating(5);
                }}
                className="text-purple-300 hover:text-white transition-colors text-2xl"
              >
                ×
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="text-center mb-4">
                <h3 className="text-lg font-bold text-white mb-1">{selectedRatingBooking.service_name || selectedVendorForTestimonial?.name || 'Service'}</h3>
                <p className="text-purple-300 mb-2">{selectedRatingBooking.vendor_name || 'Vendor'}</p>
                <p className="text-sm text-purple-400">Booking #{selectedRatingBooking.id} - How was your experience?</p>
              </div>
              
              <div>
                <label className="block text-sm text-purple-300 mb-2">Rating</label>
                <div className="flex items-center justify-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      onClick={() => setTestimonialRating(star)}
                      className="focus:outline-none transition-transform hover:scale-110"
                      title={`Rate ${star} star${star > 1 ? 's' : ''}`}
                    >
                      <Star 
                        className={`w-10 h-10 ${star <= testimonialRating ? 'text-yellow-400 fill-yellow-400 shadow-lg shadow-yellow-500/25' : 'text-gray-500'} hover:text-yellow-400 hover:fill-yellow-400 transition-all duration-200`}
                      />
                    </button>
                  ))}
                </div>
                <div className="text-center mt-2 text-sm text-purple-400">
                  {testimonialRating} star{testimonialRating !== 1 ? 's' : ''}
                </div>
              </div>

              <div>
                <label className="block text-sm text-purple-300 mb-2">Comment (optional)</label>
                <textarea
                  rows={4}
                  maxLength={500}
                  placeholder="Share your experience with this service and vendor (optional)..."
                  value={testimonialComment}
                  onChange={(e) => setTestimonialComment(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white placeholder-purple-300/50 focus:outline-none focus:ring-2 focus:ring-purple-500/50 resize-vertical"
                />
                <div className="text-right text-xs text-purple-400 mt-1">
                  {testimonialComment.length}/500
                </div>
              </div>

              <button
                onClick={handleSubmitTestimonial}
                disabled={submittingTestimonial || !selectedRatingBooking}
                className="w-full bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-500 hover:to-green-500 py-3 rounded-lg text-white font-medium transition-all shadow-lg shadow-emerald-500/30 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {submittingTestimonial ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <Star className="w-4 h-4 fill-current" />
                    Submit Rating
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {showContactVendorModal && contactVendorInfo && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-purple-500/30 rounded-2xl max-w-md w-full">
            <div className="p-6 border-b border-purple-500/20 flex justify-between items-center">
              <h2 className="text-2xl text-white">Contact Vendor</h2>
              <button onClick={() => { setShowContactVendorModal(false); setContactVendorInfo(null); setContactMessage(''); }} className="text-purple-300 hover:text-white text-2xl">&times;</button>
            </div>
            <div className="p-6 space-y-4">
              <div className="bg-slate-800/60 p-4 rounded-lg">
                <h3 className="text-lg text-white mb-2">{contactVendorInfo.vendor_name}</h3>
                <div className="flex items-center gap-2 text-purple-300"><Mail className="w-4 h-4"/><span className="text-sm">{contactVendorInfo.contact_email}</span></div>
                {contactVendorInfo.phone && <div className="flex items-center gap-2 text-purple-300 mt-1"><Phone className="w-4 h-4"/><span className="text-sm">{contactVendorInfo.phone}</span></div>}
              </div>
              <div>
                <label className="block text-sm text-purple-300 mb-2">Send a Message</label>
                <textarea rows={4} placeholder="Write your message..." value={contactMessage} onChange={(e) => setContactMessage(e.target.value)} className="w-full px-4 py-3 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white"></textarea>
              </div>
              <button onClick={handleSendMessage} disabled={sendingMessage || !contactMessage.trim()} className="w-full bg-purple-600 py-3 rounded-lg text-white">
                {sendingMessage ? 'Sending...' : 'Send Message'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showViewDetailsModal && selectedBookingDetails && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-purple-500/30 rounded-2xl max-w-lg w-full">
            <div className="p-6 border-b border-purple-500/20 flex justify-between items-center">
              <h2 className="text-2xl text-white">Booking Details</h2>
              <button onClick={() => { setShowViewDetailsModal(false); setSelectedBookingDetails(null); }} className="text-purple-300 hover:text-white text-2xl">&times;</button>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex gap-4">
                <ImageWithFallback src={selectedBookingDetails.image || ''} alt="" className="w-24 h-24 rounded-lg object-cover" />
                <div>
                  <h3 className="text-xl text-white">{selectedBookingDetails.service_name}</h3>
                  <p className="text-purple-300">{selectedBookingDetails.category}</p>
                  <span className={`inline-block mt-2 px-3 py-1 rounded-full text-sm ${getStatusColor(selectedBookingDetails.status)}`}>{selectedBookingDetails.status}</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-800/60 p-4 rounded-lg"><div className="text-sm text-purple-400">Date</div><div className="text-white">{new Date(selectedBookingDetails.booking_date).toLocaleDateString()}</div></div>
                <div className="bg-slate-800/60 p-4 rounded-lg">
                  <div className="text-sm text-purple-400">Price Per Person</div>
                  <div className="text-white">${selectedBookingDetails.price_per_person || selectedBookingDetails.price || 'N/A'}/person</div>
                  {selectedBookingDetails.total_amount && (
                    <div className="text-sm text-green-400 mt-1">Total: ${selectedBookingDetails.total_amount}</div>
                  )}
                </div>
              </div>
              <div className="bg-slate-800/60 p-4 rounded-lg"><div className="text-sm text-purple-400">Vendor</div><div className="text-white">{selectedBookingDetails.vendor_name}</div></div>
              {selectedBookingDetails.message && <div className="bg-slate-800/60 p-4 rounded-lg"><div className="text-sm text-purple-400">Message</div><div className="text-white">{selectedBookingDetails.message}</div></div>}
            </div>
          </div>
        </div>
      )}


    </div>
  );
}