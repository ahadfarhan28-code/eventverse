import { useState, useEffect } from 'react';
import { Calendar, ArrowLeft, Star, MapPin, DollarSign, Clock, CheckCircle, Mail, User, LogOut, Send, Loader2, MessageSquare, Phone } from 'lucide-react';
import { ImageWithFallback } from './figma/ImageWithFallback';
import { Service, User as UserType } from '../App';
import { bookingsAPI, vendorsContactAPI, messagesAPI, reviewsAPI } from '../services/api';
import { toast } from 'sonner';
import { EventverseLogo } from '../components/EventverseLogo';

interface Review {
  id: number;
  customer_id: number;
  customer_name: string;
  rating: number;
  comment: string;
  created_at: string;
}

interface ServiceDetailProps {
  service: Service;
  onNavigate: (view: 'landing' | 'browse' | 'detail' | 'how-it-works' | 'pricing' | 'vendor-benefits', category?: string) => void;
  onBookService: (service: Service) => void;
  onOpenAuth: (mode: 'signin' | 'signup', role: 'customer' | 'vendor') => void;
  currentUser: UserType | null;
  onSignOut: () => void;
  onNavigateHome: () => void;
}

interface VendorContact {
  vendor_id: number;
  vendor_name: string;
  contact_email: string;
  phone?: string;
}

export function ServiceDetail({ service, onNavigate, onBookService, onOpenAuth, currentUser, onSignOut, onNavigateHome }: ServiceDetailProps) {
  const [showBookingForm, setShowBookingForm] = useState(false);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  
  const [hasCompletedBooking, setHasCompletedBooking] = useState(false);

  const [bookingDate, setBookingDate] = useState('');
  const [guestCount, setGuestCount] = useState('');
  const [totalAmount, setTotalAmount] = useState(0);
  const [specialRequests, setSpecialRequests] = useState('');
  const [submittingBooking, setSubmittingBooking] = useState(false);

  const [showContactModal, setShowContactModal] = useState(false);
  const [vendorContact, setVendorContact] = useState<VendorContact | null>(null);
  const [contactMessage, setContactMessage] = useState('');
  const [sendingContact, setSendingContact] = useState(false);

  const [reviews, setReviews] = useState<Review[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(false);

  const [showVendorModal, setShowVendorModal] = useState(false);
  const [vendorDetails, setVendorDetails] = useState<VendorContact | null>(null);
  const [loadingVendor, setLoadingVendor] = useState(false);

  useEffect(() => {
    const fetchReviews = async () => {
      try {
        setLoadingReviews(true);
        const data = await reviewsAPI.getByService(service.id);
        setReviews(data);
      } catch (error) {
        console.error('Error fetching reviews:', error);
      } finally {
        setLoadingReviews(false);
      }
    };
    fetchReviews();
  }, [service.id]);

  const handleViewVendor = async () => {
    if (!currentUser) {
      setShowVendorModal(true);
      return;
    }
    try {
      setLoadingVendor(true);
      const data = await vendorsContactAPI.getContact(service.vendor_id || service.id);
      setVendorDetails(data);
      setShowVendorModal(true);
    } catch (error) {
      console.error('Error fetching vendor details:', error);
      setVendorDetails({
        vendor_id: service.vendor_id || service.id,
        vendor_name: service.vendorName || 'Vendor',
        contact_email: service.vendorEmail || 'N/A',
        phone: undefined
      });
      setShowVendorModal(true);
    } finally {
      setLoadingVendor(false);
    }
  };

  const [showBookingAuthModal, setShowBookingAuthModal] = useState(false);

  const handleBookNow = () => {
    if (!currentUser) {
      setShowBookingAuthModal(true);
      return;
    }
    setBookingDate('');
    setGuestCount('');
    setSpecialRequests('');
    setShowBookingForm(true);
  };

  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onOpenAuth('signup', 'customer');
      return;
    }
    if (!bookingDate) {
      toast.error('Please select an event date');
      return;
    }
    try {
      setSubmittingBooking(true);
      const guests = parseInt(guestCount) || 1;
      const pricePerPerson = service.price_per_person;
      const total = pricePerPerson * guests;
      
      await bookingsAPI.create({ 
        serviceId: service.id, 
        date: bookingDate, 
        numberOfPersons: guests,
        pricePerPerson,
        totalAmount: total,
        message: specialRequests 
      });
      toast.success(`Booking request sent for $${total.toLocaleString()}! The vendor will contact you soon.`);
      setShowBookingForm(false);
      setBookingDate('');
      setGuestCount('');
      setSpecialRequests('');
      setTotalAmount(0);
    } catch (error: any) {
      console.error('Error creating booking:', error);
      const err = error as { response?: { data?: { error?: string } } };
      toast.error(err.response?.data?.error || 'Failed to create booking. Please try again.');
    } finally {
      setSubmittingBooking(false);
    }
  };

  const handleContactVendor = async () => {
    if (!currentUser) {
      onOpenAuth('signup', 'customer');
      return;
    }
    try {
      const vendorInfo = await vendorsContactAPI.getContact(service.vendor_id || service.id);
      setVendorContact(vendorInfo);
      setContactMessage('');
      setShowContactModal(true);
    } catch (error) {
      console.error('Error fetching vendor contact:', error);
      setVendorContact({ vendor_id: service.vendor_id || service.id, vendor_name: service.vendorName || 'Vendor', contact_email: service.vendorEmail || 'vendor@example.com' });
      setContactMessage('');
      setShowContactModal(true);
    }
  };

  const handleSendContactMessage = async () => {
    if (!vendorContact || !contactMessage.trim()) {
      toast.error('Please enter a message');
      return;
    }
    try {
      setSendingContact(true);
      await messagesAPI.send({ vendorId: vendorContact.vendor_id, message: contactMessage });
      toast.success('Message sent to vendor!');
      setShowContactModal(false);
      setContactMessage('');
      setVendorContact(null);
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error('Failed to send message');
    } finally {
      setSendingContact(false);
    }
  };



  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-purple-950/20 to-slate-950">
      <nav className="bg-slate-950/80 backdrop-blur-md border-b border-purple-500/20 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <button onClick={() => onNavigate('landing')} className="flex items-center gap-2">
                          <EventverseLogo />
                        </button>
            <div className="flex items-center gap-4">
              {currentUser ? (
                <div className="relative">
                  <button onClick={() => setShowProfileDropdown(!showProfileDropdown)} className="flex items-center gap-2 text-purple-200 hover:text-white transition-colors">
                    <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-violet-600 rounded-full flex items-center justify-center">
                      <User className="w-4 h-4 text-white" />
                    </div>
                    <span className="hidden md:inline">{currentUser.name}</span>
                  </button>
                  {showProfileDropdown && (
                    <div className="absolute top-full mt-2 right-0 w-48 bg-slate-900 border border-purple-500/30 rounded-lg shadow-xl shadow-purple-500/20 py-2 z-50">
                      <div className="px-4 py-2 border-b border-purple-500/20">
                        <div className="text-white font-medium">{currentUser.name}</div>
                        <div className="text-purple-300 text-sm capitalize">{currentUser.role}</div>
                      </div>
                      <button onClick={() => { onNavigateHome(); setShowProfileDropdown(false); }} className="w-full px-4 py-2 text-left text-purple-200 hover:bg-purple-600/20 hover:text-white transition-colors">Dashboard</button>
                      <button onClick={() => { onSignOut(); setShowProfileDropdown(false); }} className="w-full px-4 py-2 text-left text-purple-200 hover:bg-purple-600/20 hover:text-white transition-colors flex items-center gap-2"><LogOut className="w-4 h-4" />Sign Out</button>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <button onClick={() => onOpenAuth('signin', 'customer')} className="text-purple-200 hover:text-white transition-colors">Sign In</button>
                  <button onClick={() => onOpenAuth('signup', 'customer')} className="bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 px-6 py-2 rounded-lg text-white transition-all shadow-lg shadow-purple-500/25">Get Started</button>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <button onClick={() => onNavigate('browse', service.category)} className="flex items-center gap-2 text-purple-300 hover:text-white transition-colors mb-6">
          <ArrowLeft className="w-5 h-5" />Back to {service.category}
        </button>

        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div className="aspect-[16/9] rounded-2xl overflow-hidden">
              <ImageWithFallback src={service.image} alt={service.name} className="w-full h-full object-cover" />
            </div>

            <div className="bg-slate-900/60 border border-purple-500/20 rounded-xl p-8">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <div className="text-sm text-purple-400 mb-2">{service.category}</div>
                  <h1 className="text-4xl text-white mb-3">{service.name}</h1>
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                      <Star className="w-5 h-5 text-yellow-400 fill-yellow-400" />
                      <span className="text-white">{service.rating}</span>
                      <span className="text-purple-400">({service.reviews} reviews)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="w-5 h-5 text-purple-400" />
                      <span className="text-purple-300">{service.location}</span>
                    </div>
                  </div>
                </div>
                <span className={`px-4 py-2 rounded-lg ${service.availability === 'Available' ? 'bg-green-500/20 text-green-400 border border-green-500/30' : 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30'}`}>{service.availability}</span>
              </div>

              <div className="border-t border-purple-500/20 pt-6 mb-6">
                <h2 className="text-2xl text-white mb-4">About This Service</h2>
                <p className="text-purple-200 leading-relaxed">{service.description}</p>
              </div>

              <div className="grid md:grid-cols-2 gap-4 mb-6">
                <div className="bg-slate-800/60 p-4 rounded-lg">
                  <div className="flex items-center gap-3 mb-2"><DollarSign className="w-5 h-5 text-purple-400" /><span className="text-sm text-purple-400">Price Per Person</span></div>
                  <div className="text-white text-xl">${service.price_per_person}/person</div>
                </div>
                <div className="bg-slate-800/60 p-4 rounded-lg">
                  <div className="flex items-center gap-3 mb-2"><Clock className="w-5 h-5 text-purple-400" /><span className="text-sm text-purple-400">Availability</span></div>
                  <div className="text-white text-xl">{service.availability}</div>
                </div>
              </div>

              <div className="border-t border-purple-500/20 pt-6">
                <h2 className="text-2xl text-white mb-4">Features & Highlights</h2>
                <div className="grid md:grid-cols-2 gap-3">
                  <div className="flex items-center gap-2 text-purple-200"><CheckCircle className="w-5 h-5 text-green-400" />Professional Service</div>
                  <div className="flex items-center gap-2 text-purple-200"><CheckCircle className="w-5 h-5 text-green-400" />Experienced Team</div>
                  <div className="flex items-center gap-2 text-purple-200"><CheckCircle className="w-5 h-5 text-green-400" />Customizable Options</div>
                  <div className="flex items-center gap-2 text-purple-200"><CheckCircle className="w-5 h-5 text-green-400" />Quality Guarantee</div>
                </div>
              </div>


              <div className="border-t border-purple-500/20 pt-6">
                <h2 className="text-2xl text-white mb-4">Customer Reviews</h2>
                {loadingReviews ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-8 h-8 text-purple-500 animate-spin" />
                  </div>
                ) : reviews.length > 0 ? (
                  <div className="space-y-4">
                    {reviews.map((review) => (
                      <div key={review.id} className="bg-slate-800/30 rounded-lg p-4">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-violet-600 rounded-full flex items-center justify-center text-white text-sm font-bold">
                              {review.customer_name?.charAt(0).toUpperCase() || 'U'}
                            </div>
                            <span className="text-white font-medium">{review.customer_name || 'User'}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star
                                key={star}
                                className={`w-4 h-4 ${
                                  star <= review.rating
                                    ? 'text-yellow-400 fill-yellow-400'
                                    : 'text-gray-500'
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                        {review.comment && (
                          <p className="text-purple-200 text-sm mb-2">{review.comment}</p>
                        )}
                        <p className="text-purple-400 text-xs">
                          {new Date(review.created_at).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                          })}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 bg-slate-800/30 rounded-lg">
                    <Star className="w-12 h-12 text-purple-500/30 mx-auto mb-2" />
                    <p className="text-purple-300">No reviews yet</p>
                    <p className="text-purple-400 text-sm mt-1">
                      {currentUser
                        ? 'Be the first to book and review this service!'
                        : 'Sign in to book and leave a review.'}
                    </p>
                  </div>
                )}
              </div>

            </div>

            <div className="bg-slate-900/60 border border-purple-500/20 rounded-xl p-8">
              <h2 className="text-2xl text-white mb-4">About the Vendor</h2>
              <button
                onClick={handleViewVendor}
                className="w-full text-left group"
              >
                <div className="flex items-center gap-3 p-3 -m-3 rounded-lg hover:bg-purple-500/10 transition-colors cursor-pointer">
                  <div className="w-12 h-12 bg-gradient-to-br from-purple-600 to-violet-600 rounded-lg flex items-center justify-center text-white text-xl">{service.vendorName?.charAt(0) || 'V'}</div>
                  <div className="flex-1">
                    <div className="text-white group-hover:text-purple-200 transition-colors">{service.vendorName}</div>
                    <div className="text-sm text-purple-400">{service.category} Specialist</div>
                  </div>
                  <div className="text-purple-400 text-sm opacity-0 group-hover:opacity-100 transition-opacity">View Details →</div>
                </div>
              </button>
              {service.vendorEmail && (
                <a
                  href={`mailto:${service.vendorEmail}`}
                  className="flex items-center gap-2 text-purple-300 hover:text-white transition-colors mt-3 ml-12"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Mail className="w-4 h-4" />
                  {service.vendorEmail}
                </a>
              )}
            </div>
          </div>

          <div className="lg:col-span-1">
            <div className="bg-slate-900/60 border border-purple-500/20 rounded-xl p-6 sticky top-24">
              <div className="text-3xl text-white mb-2">${service.price_per_person}</div>
              <div className="text-purple-400 mb-6">per person</div>
              <button onClick={handleBookNow} className="w-full bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 py-3 rounded-lg text-white transition-all shadow-lg shadow-purple-500/30 mb-4">Request Booking</button>
              <div className="border-t border-purple-500/20 pt-6 space-y-3">
                <div className="flex items-center gap-2 text-purple-300 text-sm"><CheckCircle className="w-4 h-4 text-green-400" />Instant confirmation</div>
                <div className="flex items-center gap-2 text-purple-300 text-sm"><CheckCircle className="w-4 h-4 text-green-400" />Secure booking</div>
                <div className="flex items-center gap-2 text-purple-300 text-sm"><CheckCircle className="w-4 h-4 text-green-400" />Customer support</div>
              </div>
            </div>
          </div>
        </div>
      </div>



      {/* Vendor Details Modal */}
      {showVendorModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-purple-500/30 rounded-2xl max-w-md w-full">
            <div className="sticky top-0 bg-slate-900 border-b border-purple-500/20 p-6 flex items-center justify-between">
              <h2 className="text-2xl text-white">Vendor Details</h2>
              <button
                onClick={() => { setShowVendorModal(false); setVendorDetails(null); }}
                className="text-purple-300 hover:text-white transition-colors text-2xl"
              >
                ×
              </button>
            </div>
            <div className="p-6 space-y-4">
              {!currentUser ? (
                <div className="text-center py-8">
                  <User className="w-12 h-12 text-purple-500/30 mx-auto mb-4" />
                  <p className="text-purple-300 text-lg mb-2">Sign in first to view details</p>
                  <p className="text-purple-400 text-sm mb-6">Please sign in to see vendor contact information</p>
                  <button
                    onClick={() => { setShowVendorModal(false); onOpenAuth('signin', 'customer'); }}
                    className="w-full bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 py-3 rounded-lg text-white transition-all shadow-lg shadow-purple-500/30"
                  >
                    Sign In
                  </button>
                </div>
              ) : currentUser.role === 'vendor' ? (
                <div className="text-center py-8">
                  <User className="w-12 h-12 text-purple-500/30 mx-auto mb-4" />
                  <p className="text-purple-300 text-lg mb-2">Customer Access Only</p>
                  <p className="text-purple-400 text-sm mb-6">Only customers can view vendor contact details.</p>
                  <button
                    onClick={() => setShowVendorModal(false)}
                    className="w-full bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 py-3 rounded-lg text-white transition-all shadow-lg shadow-purple-500/30"
                  >
                    Close
                  </button>
                </div>
              ) : loadingVendor ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-8 h-8 text-purple-500 animate-spin" />
                </div>
              ) : vendorDetails ? (
                <>
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 bg-gradient-to-br from-purple-600 to-violet-600 rounded-xl flex items-center justify-center text-white text-2xl font-bold">
                      {vendorDetails.vendor_name?.charAt(0).toUpperCase() || 'V'}
                    </div>
                    <div>
                      <h3 className="text-xl text-white font-bold">{vendorDetails.vendor_name}</h3>
                      <p className="text-purple-400">{service.category} Specialist</p>
                    </div>
                  </div>

                  <div className="space-y-3 pt-4">
                    <div className="flex items-center gap-3 text-purple-200">
                      <Mail className="w-5 h-5 text-purple-400" />
                      <a
                        href={`mailto:${vendorDetails.contact_email}`}
                        className="hover:text-white transition-colors"
                      >
                        {vendorDetails.contact_email}
                      </a>
                    </div>
                    {vendorDetails.phone && (
                      <div className="flex items-center gap-3 text-purple-200">
                        <Phone className="w-5 h-5 text-purple-400" />
                        <a
                          href={`tel:${vendorDetails.phone}`}
                          className="hover:text-white transition-colors"
                        >
                          {vendorDetails.phone}
                        </a>
                      </div>
                    )}
                  </div>

                  
                </>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {showBookingAuthModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-purple-500/30 rounded-2xl max-w-md w-full">
            <div className="sticky top-0 bg-slate-900 border-b border-purple-500/20 p-6 flex items-center justify-between">
              <h2 className="text-2xl text-white">Booking</h2>
              <button
                onClick={() => setShowBookingAuthModal(false)}
                className="text-purple-300 hover:text-white transition-colors text-2xl"
              >
                ×
              </button>
            </div>
            <div className="p-6 space-y-4 text-center">
              <User className="w-12 h-12 text-purple-500/30 mx-auto mb-4" />
              <p className="text-purple-300 text-lg mb-2">Sign in first to request a booking</p>
              <p className="text-purple-400 text-sm mb-6">Please sign in to book this service</p>
              <button
                onClick={() => { setShowBookingAuthModal(false); onOpenAuth('signin', 'customer'); }}
                className="w-full bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 py-3 rounded-lg text-white transition-all shadow-lg shadow-purple-500/30"
              >
                Sign In
              </button>
            </div>
          </div>
        </div>
      )}

      {showBookingForm && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-purple-500/30 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-slate-900 border-b border-purple-500/20 p-6 flex items-center justify-between">
              <h2 className="text-2xl text-white">Request Booking</h2>
              <button onClick={() => setShowBookingForm(false)} className="text-purple-300 hover:text-white transition-colors">&times;</button>
            </div>
            <form onSubmit={handleSubmitBooking} className="p-6 space-y-4">
              <div>
                <label className="block text-sm text-purple-300 mb-2">Event Date</label>
                <input type="date" required value={bookingDate} onChange={(e) => setBookingDate(e.target.value)} className="w-full px-4 py-3 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50" />
              </div>
              <div>
                <label className="block text-sm text-purple-300 mb-2">Number of Guests</label>
                <input type="number" placeholder="Expected number of guests" min="1" required value={guestCount} onChange={(e) => { 
                  setGuestCount(e.target.value); 
                  const guests = parseInt(e.target.value) || 0;
                  setTotalAmount(service.price_per_person * guests);
                }} className="w-full px-4 py-3 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white placeholder-purple-300/50 focus:outline-none focus:ring-2 focus:ring-purple-500/50" />
              </div>
              {guestCount && (
                <div className="bg-green-500/10 p-3 rounded-lg border border-green-500/30">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-green-400">Total Amount</span>
                    <span className="text-xl font-bold text-white">${totalAmount.toLocaleString()}</span>
                  </div>
                  <div className="text-xs text-green-300 mt-1">(${service.price_per_person}/person × {guestCount} guests)</div>
                </div>
              )}
              <div>
                <label className="block text-sm text-purple-300 mb-2">Special Requests</label>
                <textarea rows={4} placeholder="Any special requirements or questions..." value={specialRequests} onChange={(e) => setSpecialRequests(e.target.value)} className="w-full px-4 py-3 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white placeholder-purple-300/50 focus:outline-none focus:ring-2 focus:ring-purple-500/50"></textarea>
              </div>
              <button type="submit" disabled={submittingBooking} className="w-full bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 py-3 rounded-lg text-white transition-all shadow-lg shadow-purple-500/30 disabled:opacity-60 flex items-center justify-center gap-2">
                {submittingBooking ? (<><Loader2 className="w-4 h-4 animate-spin" />Submitting...</>) : 'Submit Booking Request'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Contact Vendor Modal */}
      {showContactModal && vendorContact && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-purple-500/30 rounded-2xl max-w-md w-full">
            <div className="sticky top-0 bg-slate-900 border-b border-purple-500/20 p-6 flex items-center justify-between">
              <h2 className="text-2xl text-white">Contact Vendor</h2>
              <button
                onClick={() => { setShowContactModal(false); setVendorContact(null); setContactMessage(''); }}
                className="text-purple-300 hover:text-white transition-colors text-2xl"
              >
                ×
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="bg-slate-800/60 p-4 rounded-lg">
                <h3 className="text-lg text-white mb-2">{vendorContact.vendor_name}</h3>
                <div className="flex items-center gap-2 text-purple-300">
                  <Mail className="w-4 h-4" />
                  <span className="text-sm">{vendorContact.contact_email}</span>
                </div>
                {vendorContact.phone && (
                  <div className="flex items-center gap-2 text-purple-300 mt-1">
                    <Phone className="w-4 h-4" />
                    <span className="text-sm">{vendorContact.phone}</span>
                  </div>
                )}
              </div>
              <div>
                <label className="block text-sm text-purple-300 mb-2">Send a Message</label>
                <textarea
                  rows={4}
                  placeholder="Write your message..."
                  value={contactMessage}
                  onChange={(e) => setContactMessage(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white placeholder-purple-300/50 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                />
              </div>
              <button
                onClick={handleSendContactMessage}
                disabled={sendingContact || !contactMessage.trim()}
                className="w-full bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 py-3 rounded-lg text-white transition-all shadow-lg shadow-purple-500/30 disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {sendingContact ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    Send Message
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

