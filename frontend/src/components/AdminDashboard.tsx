import { useState, useEffect } from 'react';
import { LogOut, Trash2, Shield, Users, TrendingUp, DollarSign, Star, AlertTriangle, CheckCircle, XCircle, Loader2, Home, FileText, Phone, Lock, HelpCircle } from 'lucide-react';
import { ImageWithFallback } from './figma/ImageWithFallback';
import { adminAPI, contentAPI, servicesAPI, faqsAPI } from '../services/api';
import { toast } from 'sonner';
import { EventverseLogo } from './EventverseLogo';


interface AdminDashboardProps {
  user: { name: string; email: string; id: string; profile_picture?: string };
  onSignOut: () => void;
  onNavigateHome: () => void;
}

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  created_at: string;
  profile_picture?: string;
}

interface Testimonial {
  id: number;
  vendor_id: number;
  customer_id: number;
  title: string;
  description: string;
  rating: number;
  client_name: string;
  vendor_name: string;
  customer_name: string;
  vendor_picture: string;
  customer_picture: string;
  image: string;
  is_verified: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

interface FAQ {
  id: number;
  question: string;
  answer: string | null;
  category: string;
  created_at: string;
  updated_at?: string;
}

interface Stats {
  total_users: number;
  customers: number;
  vendors: number;
  total_services: number;
  total_bookings: number;
  total_reviews: number;
}

interface ContentPages {
  aboutUs: string;
  contact: string;
  privacyPolicy: string;
}

interface VendorWithRating extends User {
  vendor_rating?: number;
  testimonial_count?: number;
  service_count?: number;
}

export function AdminDashboard({ user, onSignOut, onNavigateHome }: AdminDashboardProps) {
        const [activeTab, setActiveTab] = useState<'vendors' | 'customers' | 'analytics' | 'settings' | 'profile' | 'testimonials' | 'featured-vendors' | 'faqs' | 'earnings' | 'bookings'>('vendors');
  const [users, setUsers] = useState<User[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [loadingTestimonials, setLoadingTestimonials] = useState(false);
  const [allVendors, setAllVendors] = useState<VendorWithRating[]>([]);
  const [loadingVendors, setLoadingVendors] = useState(false);
  const [featuredVendors, setFeaturedVendors] = useState<any[]>([]);
  const [contentPages, setContentPages] = useState<ContentPages>({
    aboutUs: '',
    contact: '',
    privacyPolicy: ''
  });
  const [savingContent, setSavingContent] = useState(false);
  const [activeContentTab, setActiveContentTab] = useState<'aboutUs' | 'contact' | 'privacyPolicy'>('aboutUs');
  const [sortByRating, setSortByRating] = useState(true);
  
  // Bookings state
  const [bookings, setBookings] = useState<any[]>([]);
  const [loadingBookings, setLoadingBookings] = useState(false);

  // FAQ state
  const [faqs, setFaqs] = useState<FAQ[]>([]);
  const [loadingFaqs, setLoadingFaqs] = useState(false);
  const [showAddFaqForm, setShowAddFaqForm] = useState(false);
  const [editingFaq, setEditingFaq] = useState<FAQ | null>(null);
  const [faqForm, setFaqForm] = useState({ question: '', answer: '', category: 'general' });
  const [faqSearch, setFaqSearch] = useState('');
  const [faqCategory, setFaqCategory] = useState('all');

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [usersData, statsData] = await Promise.all([
          adminAPI.getUsers(),
          adminAPI.getStats()
        ]);
        setUsers(usersData);
        setStats(statsData);
      } catch (error) {
        console.error('Error fetching admin data:', error);
        toast.error('Failed to load admin data');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  useEffect(() => {
    if (activeTab === 'testimonials') {
      const fetchTestimonials = async () => {
        try {
          setLoadingTestimonials(true);
          const data = await adminAPI.getAllTestimonials();
          const pending = (Array.isArray(data) ? data : []).filter(
          (t: Testimonial) => (!t.customer_id) && (t.is_verified === 'pending' || !t.is_verified)
          );
          setTestimonials(pending);
        } catch (error) {
          console.error('Error fetching testimonials:', error);
          toast.error('Failed to load testimonials');
        } finally {
          setLoadingTestimonials(false);
        }
      };
      fetchTestimonials();
    }
  }, [activeTab]);

  useEffect(() => {
    if (activeTab === 'featured-vendors') {
      const fetchData = async () => {
        try {
          setLoadingVendors(true);
          const usersData = await adminAPI.getUsers();
          const vendors = usersData.filter((u: User) => u.role === 'vendor');
          
          const vendorsWithRatings = await Promise.all(
            vendors.map(async (vendor: User) => {
              try {
                const token = localStorage.getItem('token');
                const profile = await fetch(`/api/vendors/${vendor.id}/profile`, {
                  headers: token ? { Authorization: `Bearer ${token}` } : {}
                }).then(r => r.ok ? r.json() : null).catch(() => null);
                return {
                  ...vendor,
                  vendor_rating: profile?.rating || 0,
                  testimonial_count: profile?.testimonial_count || 0
                };
              } catch {
                return { ...vendor, vendor_rating: 0, testimonial_count: 0 };
              }
            })
          );
          
          setAllVendors(vendorsWithRatings);
          const featuredData = await adminAPI.getFeaturedVendors();
          setFeaturedVendors(featuredData);
        } catch (error) {
          console.error('Error fetching vendors:', error);
          toast.error('Failed to load vendors');
        } finally {
          setLoadingVendors(false);
        }
      };
      fetchData();
    }
  }, [activeTab]);

  useEffect(() => {
    if (activeTab === 'settings') {
      const fetchContentPages = async () => {
        try {
          const [aboutUs, contact, privacyPolicy] = await Promise.all([
            contentAPI.get('about-us').catch(() => ({ content: '' })),
            contentAPI.get('contact').catch(() => ({ content: '' })),
            contentAPI.get('privacy-policy').catch(() => ({ content: '' }))
          ]);
          setContentPages({
            aboutUs: aboutUs?.content || '',
            contact: contact?.content || '',
            privacyPolicy: privacyPolicy?.content || ''
          });
        } catch (error) {
          console.error('Error fetching content pages:', error);
        }
      };
      fetchContentPages();
    }
  }, [activeTab]);

  // FAQ useEffect - fetch FAQs when tab is selected
  useEffect(() => {
    if (activeTab === 'faqs') {
      const fetchFaqs = async () => {
        try {
          setLoadingFaqs(true);
          // Admin should see ALL FAQs including unanswered - use getAllAdmin
          const data = await faqsAPI.getAllAdmin({ 
            search: faqSearch || undefined, 
            category: faqCategory !== 'all' ? faqCategory : undefined 
          });
          setFaqs(data);
        } catch (error) {
          console.error('Error fetching FAQs:', error);
          toast.error('Failed to load FAQs');
        } finally {
          setLoadingFaqs(false);
        }
      };
      fetchFaqs();
    }
  }, [activeTab, faqSearch, faqCategory]);

  useEffect(() => {
    if (activeTab === 'bookings') {
      const fetchBookings = async () => {
        try {
          setLoadingBookings(true);
          const response = await fetch('/api/bookings', {
            headers: {
              Authorization: `Bearer ${localStorage.getItem('token')}`,
            },
          });
          const data = await response.json();
          setBookings(Array.isArray(data) ? data : []);
        } catch (error) {
          console.error('Error fetching bookings:', error);
          setBookings([]);
        } finally {
          setLoadingBookings(false);
        }
      };
      fetchBookings();
    }
  }, [activeTab]);

  const handleSaveContent = async (pageName: string, content: string) => {
    try {
      setSavingContent(true);
      await contentAPI.update(pageName, content);
      toast.success(`${pageName === 'about-us' ? 'About Us' : pageName === 'privacy-policy' ? 'Privacy Policy' : 'Contact'} content saved successfully`);
    } catch (error) {
      console.error('Error saving content:', error);
      toast.error('Failed to save content');
    } finally {
      setSavingContent(false);
    }
  };

  const handleVerifyTestimonial = async (id: number, status: 'approved' | 'rejected') => {
    try {
      await adminAPI.verifyTestimonial(id, status);
      toast.success(`Story ${status} successfully`);
      setTestimonials(p => p.filter(t => t.id !== id));
    } catch (error) {
      console.error('Error verifying testimonial:', error);
      toast.error('Failed to verify testimonial');
    }
  };

  const [profileForm, setProfileForm] = useState({
    name: user.name || '',
    email: user.email || ''
  });

  const vendors = users.filter(u => u.role === 'vendor');
  const customers = users.filter(u => u.role === 'customer');

  const handleDeleteUser = async (id: number) => {
    if (confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
      try {
        await adminAPI.deleteUser(id);
        toast.success('User deleted successfully');
        setUsers(users.filter(u => u.id !== id));
        const statsData = await adminAPI.getStats();
        setStats(statsData);
      } catch (error) {
        console.error('Error deleting user:', error);
        toast.error('Failed to delete user');
      }
    }
  };

  const handleAddFeaturedVendor = async (vendor: VendorWithRating) => {
    try {
      const services = await servicesAPI.getAll();
      const vendorService = services.find((s: any) => Number(s.vendor_id) === Number(vendor.id));
      
      await adminAPI.addFeaturedVendor({ 
        vendorId: vendor.id, 
        serviceId: vendorService?.id || null 
      });
      toast.success(`${vendor.name} added to featured list!`);
      
      const featuredData = await adminAPI.getFeaturedVendors();
      setFeaturedVendors(featuredData);
    } catch (error: any) {
      console.error('Error adding featured vendor:', error);
      const msg = error?.response?.data?.error || 'Failed to add vendor to featured list';
      toast.error(msg);
    }
  };

  const handleRemoveFeaturedVendor = async (featuredId: number) => {
    try {
      await adminAPI.removeFeaturedVendor(featuredId);
      toast.success('Vendor removed from featured list');
      
      const featuredData = await adminAPI.getFeaturedVendors();
      setFeaturedVendors(featuredData);
    } catch (error: any) {
      console.error('Error removing featured vendor:', error);
      toast.error('Failed to remove vendor from featured list');
    }
  };

  // FAQ handlers
  const handleCreateFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!faqForm.question.trim()) {
      toast.error('Question is required');
      return;
    }
    
    try {
      await faqsAPI.create({
        question: faqForm.question,
        answer: faqForm.answer,
        category: faqForm.category
      });
      toast.success('FAQ created successfully');
      setShowAddFaqForm(false);
      setFaqForm({ question: '', answer: '', category: 'general' });
      
      // Refresh FAQs - use getAllAdmin for admin dashboard
      const data = await faqsAPI.getAllAdmin({ 
        search: faqSearch || undefined, 
        category: faqCategory !== 'all' ? faqCategory : undefined 
      });
      setFaqs(data);
    } catch (error) {
      console.error('Error creating FAQ:', error);
      toast.error('Failed to create FAQ');
    }
  };

  const handleUpdateFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFaq || !faqForm.question.trim()) {
      toast.error('Question is required');
      return;
    }
    
    try {
      await faqsAPI.update(editingFaq.id, {
        question: faqForm.question,
        answer: faqForm.answer,
        category: faqForm.category
      });
      toast.success('FAQ updated successfully');
      setEditingFaq(null);
      setFaqForm({ question: '', answer: '', category: 'general' });
      
      // Refresh FAQs - use getAllAdmin for admin dashboard
      const data = await faqsAPI.getAllAdmin({ 
        search: faqSearch || undefined, 
        category: faqCategory !== 'all' ? faqCategory : undefined 
      });
      setFaqs(data);
    } catch (error) {
      console.error('Error updating FAQ:', error);
      toast.error('Failed to update FAQ');
    }
  };

  const handleDeleteFaq = async (id: number) => {
    if (confirm('Are you sure you want to delete this FAQ?')) {
      try {
        await faqsAPI.delete(id);
        toast.success('FAQ deleted successfully');
        
        // Refresh FAQs - use getAllAdmin for admin dashboard
        const data = await faqsAPI.getAllAdmin({ 
          search: faqSearch || undefined, 
          category: faqCategory !== 'all' ? faqCategory : undefined 
        });
        setFaqs(data);
      } catch (error) {
        console.error('Error deleting FAQ:', error);
        toast.error('Failed to delete FAQ');
      }
    }
  };

  const handleEditFaq = (faq: FAQ) => {
    setEditingFaq(faq);
    setFaqForm({
      question: faq.question,
      answer: faq.answer || '',
      category: faq.category || 'general'
    });
    setShowAddFaqForm(true);
  };

  const sortedVendors = sortByRating 
    ? [...allVendors].sort((a, b) => (b.vendor_rating || 0) - (a.vendor_rating || 0))
    : allVendors;

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-purple-950/20 to-slate-950">
      <nav className="bg-slate-950/80 backdrop-blur-md border-b border-purple-500/20 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <EventverseLogo />
              <span className="ml-4 px-3 py-1 bg-red-600/20 border border-red-500/30 rounded-full text-sm text-red-300 flex items-center gap-2">
                <Shield className="w-4 h-4" />
                Admin Portal
              </span>
            </div>
            <div className="flex items-center gap-4">
              <button onClick={onNavigateHome} className="flex items-center gap-2 text-purple-200 hover:text-white transition-colors">
                <Home className="w-5 h-5" />
                Home
              </button>
              <span className="text-purple-200">Admin: {user.name}</span>
              <button onClick={onSignOut} className="flex items-center gap-2 text-purple-200 hover:text-white transition-colors">
                <LogOut className="w-5 h-5" />
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
          <div className="bg-slate-900/60 border border-purple-500/20 rounded-xl p-6">
            <div className="flex items-center gap-3 mb-2">
              <Users className="w-5 h-5 text-purple-400" />
              <span className="text-sm text-purple-300">Total Vendors</span>
            </div>
            <div className="text-2xl text-white">{stats?.vendors || 0}</div>
          </div>
          <div className="bg-slate-900/60 border border-purple-500/20 rounded-xl p-6">
            <div className="flex items-center gap-3 mb-2">
              <CheckCircle className="w-5 h-5 text-green-400" />
              <span className="text-sm text-purple-300">Active</span>
            </div>
            <div className="text-2xl text-white">{stats?.vendors || 0}</div>
          </div>
          <div className="bg-slate-900/60 border border-purple-500/20 rounded-xl p-6">
            <div className="flex items-center gap-3 mb-2">
              <Users className="w-5 h-5 text-purple-400" />
              <span className="text-sm text-purple-300">Customers</span>
            </div>
            <div className="text-2xl text-white">{stats?.customers || 0}</div>
          </div>
          <div className="bg-slate-900/60 border border-purple-500/20 rounded-xl p-6">
            <div className="flex items-center gap-3 mb-2">
              <DollarSign className="w-5 h-5 text-green-400" />
              <span className="text-sm text-purple-300">Services</span>
            </div>
            <div className="text-2xl text-white">{stats?.total_services || 0}</div>
          </div>
          <div className="bg-slate-900/60 border border-purple-500/20 rounded-xl p-6">
            <div className="flex items-center gap-3 mb-2">
              <TrendingUp className="w-5 h-5 text-purple-400" />
              <span className="text-sm text-purple-300">Bookings</span>
            </div>
            <div className="text-2xl text-white">{stats?.total_bookings || 0}</div>
          </div>
          <div className="bg-slate-900/60 border border-purple-500/20 rounded-xl p-6">
            <div className="flex items-center gap-3 mb-2">
              <Star className="w-5 h-5 text-yellow-400" />
              <span className="text-sm text-purple-300">Reviews</span>
            </div>
            <div className="text-2xl text-white">{stats?.total_reviews || 0}</div>
          </div>
        </div>

        <div className="flex gap-4 mb-8 overflow-x-auto">
          <button onClick={() => setActiveTab('vendors')} className={`flex items-center gap-2 px-6 py-3 rounded-lg transition-all whitespace-nowrap ${activeTab === 'vendors' ? 'bg-gradient-to-r from-purple-600 to-violet-600 text-white shadow-lg shadow-purple-500/30' : 'bg-slate-900/60 text-purple-300 hover:text-white border border-purple-500/20'}`}>
            <Users className="w-5 h-5" />Manage Vendors
          </button>
          <button onClick={() => setActiveTab('customers')} className={`flex items-center gap-2 px-6 py-3 rounded-lg transition-all whitespace-nowrap ${activeTab === 'customers' ? 'bg-gradient-to-r from-purple-600 to-violet-600 text-white shadow-lg shadow-purple-500/30' : 'bg-slate-900/60 text-purple-300 hover:text-white border border-purple-500/20'}`}>
            <Users className="w-5 h-5" />Customers
          </button>
          <button onClick={() => setActiveTab('bookings')} className={`flex items-center gap-2 px-6 py-3 rounded-lg transition-all whitespace-nowrap ${activeTab === 'bookings' ? 'bg-gradient-to-r from-purple-600 to-violet-600 text-white shadow-lg shadow-purple-500/30' : 'bg-slate-900/60 text-purple-300 hover:text-white border border-purple-500/20'}`}>
            <FileText className="w-5 h-5" />Bookings
          </button>
            <button onClick={() => setActiveTab('featured-vendors')} className={`flex items-center gap-2 px-6 py-3 rounded-lg transition-all whitespace-nowrap ${activeTab === 'featured-vendors' ? 'bg-gradient-to-r from-purple-600 to-violet-600 text-white shadow-lg shadow-purple-500/30' : 'bg-slate-900/60 text-purple-300 hover:text-white border border-purple-500/20'}`}>
            <Star className="w-5 h-5" />Featured Vendors
          </button>
          <button onClick={() => setActiveTab('analytics')} className={`flex items-center gap-2 px-6 py-3 rounded-lg transition-all whitespace-nowrap ${activeTab === 'analytics' ? 'bg-gradient-to-r from-purple-600 to-violet-600 text-white shadow-lg shadow-purple-500/30' : 'bg-slate-900/60 text-purple-300 hover:text-white border border-purple-500/20'}`}>
            <TrendingUp className="w-5 h-5" />Analytics
          </button>
          
          
          <button onClick={() => setActiveTab('testimonials')} className={`flex items-center gap-2 px-6 py-3 rounded-lg transition-all whitespace-nowrap ${activeTab === 'testimonials' ? 'bg-gradient-to-r from-purple-600 to-violet-600 text-white shadow-lg shadow-purple-500/30' : 'bg-slate-900/60 text-purple-300 hover:text-white border border-purple-500/20'}`}>
            <Star className="w-5 h-5" />Verify Testimonials
          </button>
          
          <button onClick={() => setActiveTab('faqs')} className={`flex items-center gap-2 px-6 py-3 rounded-lg transition-all whitespace-nowrap ${activeTab === 'faqs' ? 'bg-gradient-to-r from-purple-600 to-violet-600 text-white shadow-lg shadow-purple-500/30' : 'bg-slate-900/60 text-purple-300 hover:text-white border border-purple-500/20'}`}>
            <HelpCircle className="w-5 h-5" />FAQs
          </button>
          <button onClick={() => setActiveTab('profile')} className={`flex items-center gap-2 px-6 py-3 rounded-lg transition-all whitespace-nowrap ${activeTab === 'profile' ? 'bg-gradient-to-r from-purple-600 to-violet-600 text-white shadow-lg shadow-purple-500/30' : 'bg-slate-900/60 text-purple-300 hover:text-white border border-purple-500/20'}`}>
            <Shield className="w-5 h-5" />My Profile
          </button>
          <button onClick={() => setActiveTab('settings')} className={`flex items-center gap-2 px-6 py-3 rounded-lg transition-all whitespace-nowrap ${activeTab === 'settings' ? 'bg-gradient-to-r from-purple-600 to-violet-600 text-white shadow-lg shadow-purple-500/30' : 'bg-slate-900/60 text-purple-300 hover:text-white border border-purple-500/20'}`}>
            <Shield className="w-5 h-5" />Settings
          </button>
        </div>
        

        {activeTab === 'vendors' && (
          <div>
            <div className="mb-8">
              <h1 className="text-4xl mb-2 text-white">Manage Vendors</h1>
<p className="text-white">Review and manage vendor accounts on the platform</p>
            </div>
            {loading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="w-10 h-10 text-purple-500 animate-spin" />
                <span className="ml-3 text-purple-300">Loading vendors...</span>
              </div>
            ) : vendors.length > 0 ? (
              <div className="bg-slate-900/60 border border-purple-500/20 rounded-xl overflow-hidden">
                <table className="w-full">
                  <thead className="bg-slate-800/60 border-b border-purple-500/20">
                    <tr>
                      <th className="px-6 py-4 text-left text-purple-300">Profile</th>
                      <th className="px-6 py-4 text-left text-purple-300">Name</th>
                      <th className="px-6 py-4 text-left text-purple-300">Email</th>
                      <th className="px-6 py-4 text-left text-purple-300">Role</th>
                      <th className="px-6 py-4 text-left text-purple-300">Joined</th>
                      <th className="px-6 py-4 text-left text-purple-300">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {vendors.map(vendor => (
                      <tr key={vendor.id} className="border-b border-purple-500/10">
                        <td className="px-6 py-4">
                          {vendor.profile_picture ? (
                            <ImageWithFallback src={vendor.profile_picture} alt={vendor.name} className="w-10 h-10 rounded-full object-cover" />
                          ) : (
                            <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-violet-600 rounded-full flex items-center justify-center">
                              <Users className="w-5 h-5 text-white" />
                            </div>
                          )}
                        </td>
                        <td className="px-6 py-4 text-white">{vendor.name}</td>
                        <td className="px-6 py-4 text-purple-300">{vendor.email}</td>
                        <td className="px-6 py-4 text-purple-300">Vendor</td>
                        <td className="px-6 py-4 text-purple-300">{vendor.created_at ? new Date(vendor.created_at).toLocaleDateString() : 'N/A'}</td>
                        <td className="px-6 py-4">
                          <button onClick={() => handleDeleteUser(vendor.id)} className="flex items-center gap-2 px-3 py-1 bg-red-600/20 hover:bg-red-600/30 border border-red-500/30 rounded-lg text-red-400 transition-colors">
                            <Trash2 className="w-4 h-4" />Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-16 bg-slate-900/60 border border-purple-500/20 rounded-xl">
                <AlertTriangle className="w-16 h-16 text-purple-400 mx-auto mb-4" />
                <p className="text-xl text-white mb-2">No vendors found</p>
                <p className="text-purple-300">No vendors have registered yet</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'customers' && (
          <div>
            <div className="mb-8">
              <h1 className="text-4xl mb-2 text-white">Customer Management</h1>
<p className="text-white">View and manage customer accounts</p>
            </div>
            {loading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="w-10 h-10 text-purple-500 animate-spin" />
                <span className="ml-3 text-purple-300">Loading customers...</span>
              </div>
            ) : customers.length > 0 ? (
              <div className="bg-slate-900/60 border border-purple-500/20 rounded-xl overflow-hidden">
                <table className="w-full">
                  <thead className="bg-slate-800/60 border-b border-purple-500/20">
                    <tr>
                      <th className="px-6 py-4 text-left text-purple-300">Profile</th>
                      <th className="px-6 py-4 text-left text-purple-300">Name</th>
                      <th className="px-6 py-4 text-left text-purple-300">Email</th>
                      <th className="px-6 py-4 text-left text-purple-300">Role</th>
                      <th className="px-6 py-4 text-left text-purple-300">Joined</th>
                      <th className="px-6 py-4 text-left text-purple-300">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {customers.map(customer => (
                      <tr key={customer.id} className="border-b border-purple-500/10">
                        <td className="px-6 py-4">
                          {customer.profile_picture ? (
                            <ImageWithFallback src={customer.profile_picture} alt={customer.name} className="w-10 h-10 rounded-full object-cover" />
                          ) : (
                            <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-violet-600 rounded-full flex items-center justify-center">
                              <Users className="w-5 h-5 text-white" />
                            </div>
                          )}
                        </td>
                        <td className="px-6 py-4 text-white">{customer.name}</td>
                        <td className="px-6 py-4 text-purple-300">{customer.email}</td>
                        <td className="px-6 py-4 text-purple-300">{customer.role}</td>
                        <td className="px-6 py-4 text-purple-300">{new Date(customer.created_at).toLocaleDateString()}</td>
                        <td className="px-6 py-4">
                          <button onClick={() => handleDeleteUser(customer.id)} className="flex items-center gap-2 px-3 py-1 bg-red-600/20 hover:bg-red-600/30 border border-red-500/30 rounded-lg text-red-400 transition-colors">
                            <Trash2 className="w-4 h-4" />Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-16 bg-slate-900/60 border border-purple-500/20 rounded-xl">
                <AlertTriangle className="w-16 h-16 text-purple-400 mx-auto mb-4" />
                <p className="text-xl text-white mb-2">No customers found</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'analytics' && (
          <div>
            <div className="mb-8">
              <h1 className="text-4xl mb-2 text-white">Platform Analytics</h1>
              <p className="text-white">Monitor platform performance and growth</p>
            </div>
            <div className="grid md:grid-cols-2 gap-6 mb-8">
              <div className="bg-slate-900/60 border border-purple-500/20 rounded-xl p-6">
                <h3 className="text-xl text-white mb-6">User Statistics</h3>
                <div className="space-y-6">
                  <div><span className="text-purple-300">Total Users</span><div className="text-white text-2xl">{stats?.total_users || 0}</div></div>
                  <div><span className="text-purple-300">Vendors</span><div className="text-white text-2xl">{stats?.vendors || 0}</div></div>
                  <div><span className="text-purple-300">Customers</span><div className="text-white text-2xl">{stats?.customers || 0}</div></div>
                </div>
              </div>
              <div className="bg-slate-900/60 border border-purple-500/20 rounded-xl p-6">
                <h3 className="text-xl text-white mb-6">Platform Activity</h3>
                <div className="space-y-6">
                  <div><span className="text-purple-300">Total Services</span><div className="text-white text-2xl">{stats?.total_services || 0}</div></div>
                  <div><span className="text-purple-300">Total Bookings</span><div className="text-white text-2xl">{stats?.total_bookings || 0}</div></div>
                  <div><span className="text-purple-300">Total Reviews</span><div className="text-white text-2xl">{stats?.total_reviews || 0}</div></div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'settings' && (
          <div>
            <div className="mb-8">
              <h1 className="text-4xl mb-2 text-white">Platform Settings</h1>
              <p className="text-white">Configure platform settings and manage content pages</p>
            </div>
            
            <div className="mb-6">
              <div className="flex gap-4 border-b border-purple-500/20">
                <button onClick={() => setActiveContentTab('aboutUs')} className={"flex items-center gap-2 px-6 py-3 rounded-lg transition-all " + (activeContentTab === 'aboutUs' ? 'bg-gradient-to-r from-purple-600 to-violet-600 text-white shadow-lg shadow-purple-500/30' : 'bg-slate-800 text-purple-200 hover:text-white border border-purple-500/30')}>
                  <FileText className="w-5 h-5" />About Us
                </button>
                <button onClick={() => setActiveContentTab('contact')} className={"flex items-center gap-2 px-6 py-3 rounded-lg transition-all " + (activeContentTab === 'contact' ? 'bg-gradient-to-r from-purple-600 to-violet-600 text-white shadow-lg shadow-purple-500/30' : 'bg-slate-800 text-purple-200 hover:text-white border border-purple-500/30')}>
                  <Phone className="w-5 h-5" />Contact
                </button>
                <button onClick={() => setActiveContentTab('privacyPolicy')} className={"flex items-center gap-2 px-6 py-3 rounded-lg transition-all " + (activeContentTab === 'privacyPolicy' ? 'bg-gradient-to-r from-purple-600 to-violet-600 text-white shadow-lg shadow-purple-500/30' : 'bg-slate-800 text-purple-200 hover:text-white border border-purple-500/30')}>
                  <Lock className="w-5 h-5" />Privacy Policy
                </button>
              </div>
            </div>

            <div className="bg-slate-900/60 border border-purple-500/20 rounded-xl p-6">
              {activeContentTab === 'aboutUs' && (
                <div>
                  <h3 className="text-xl text-white mb-4">About Us Content</h3>
                  <p className="text-purple-300 mb-4">Edit the About Us page content that appears on your website.</p>
                  <textarea value={contentPages.aboutUs} onChange={(e) => setContentPages({ ...contentPages, aboutUs: e.target.value })} placeholder="Enter About Us content here..." className="w-full h-64 px-4 py-3 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white placeholder-purple-400/50 focus:outline-none focus:ring-2 focus:ring-purple-500/50" />
                </div>
              )}

              {activeContentTab === 'contact' && (
                <div>
                  <h3 className="text-xl text-white mb-4">Contact Information</h3>
                  <p className="text-purple-300 mb-4">Edit the Contact page content that appears on your website.</p>
                  <textarea value={contentPages.contact} onChange={(e) => setContentPages({ ...contentPages, contact: e.target.value })} placeholder="Enter Contact information here..." className="w-full h-64 px-4 py-3 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white placeholder-purple-400/50 focus:outline-none focus:ring-2 focus:ring-purple-500/50" />
                </div>
              )}

              {activeContentTab === 'privacyPolicy' && (
                <div>
                  <h3 className="text-xl text-white mb-4">Privacy Policy</h3>
                  <p className="text-purple-300 mb-4">Edit the Privacy Policy that appears on your website.</p>
                  <textarea value={contentPages.privacyPolicy} onChange={(e) => setContentPages({ ...contentPages, privacyPolicy: e.target.value })} placeholder="Enter Privacy Policy here..." className="w-full h-64 px-4 py-3 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white placeholder-purple-400/50 focus:outline-none focus:ring-2 focus:ring-purple-500/50" />
                </div>
              )}

              <button onClick={() => { const pageName = activeContentTab === 'aboutUs' ? 'about-us' : activeContentTab === 'contact' ? 'contact' : 'privacy-policy'; const content = activeContentTab === 'aboutUs' ? contentPages.aboutUs : activeContentTab === 'contact' ? contentPages.contact : contentPages.privacyPolicy; handleSaveContent(pageName, content); }} disabled={savingContent} className="mt-6 w-full bg-gradient-to-r from-purple-600 to-violet-600 py-3 rounded-lg text-white disabled:opacity-50">
                {savingContent ? 'Saving...' : 'Save Content'}
              </button>
            </div>
          </div>
        )}

        {activeTab === 'profile' && (
          <div>
            <div className="mb-8">
              <h1 className="text-4xl mb-2 text-white">My Profile</h1>
<p className="text-white">Manage your admin account settings</p>
            </div>

            <div className="max-w-2xl bg-slate-900/60 border border-purple-500/20 rounded-xl p-8">
              <div className="mb-8">
                <label className="block text-sm text-purple-300 mb-4">Admin Profile</label>
                <div className="w-24 h-24 rounded-full bg-slate-800 border-4 border-purple-500/30 flex items-center justify-center">
                  <Shield className="w-10 h-10 text-purple-400" />
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm text-purple-300 mb-2">Name</label>
                  <input type="text" name="name" value={profileForm.name} disabled className="w-full px-4 py-3 bg-slate-800/30 border border-purple-500/20 rounded-lg text-purple-400/50 cursor-not-allowed" />
                </div>
                <div>
                  <label className="block text-sm text-purple-300 mb-2">Email</label>
                  <input type="email" value={profileForm.email} disabled className="w-full px-4 py-3 bg-slate-800/30 border border-purple-500/20 rounded-lg text-purple-400/50 cursor-not-allowed" />
                </div>
                <p className="text-purple-300 text-sm mt-4">
                  To change your name, email or password, please edit the <code className="bg-slate-800 px-2 py-1 rounded">admin</code> table directly in the database.
                </p>
              </div>
            </div>
          </div>
        )}

        
        {activeTab === 'testimonials' && (
          <div>
            {/* Header — mirrors mobile header with pending count badge */}
            <div className="flex items-center justify-between mb-8">
              <div>
                <h1 className="text-4xl mb-2 text-white">Manage Reviews</h1>
                <p className="text-purple-300">Vendor success stories pending approval</p>
              </div>
              {!loadingTestimonials && (
                <span className="flex items-center gap-2 px-4 py-2 bg-amber-500/10 border border-amber-500/30 rounded-full text-amber-400 text-sm font-bold">
                  🕐 {testimonials.length} pending
                </span>
              )}
            </div>
 
            {loadingTestimonials ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="w-10 h-10 text-purple-500 animate-spin" />
                <span className="ml-3 text-purple-300">Loading stories...</span>
              </div>
            ) : testimonials.length === 0 ? (
              /* Empty state — mirrors mobile "All caught up!" */
              <div className="text-center py-20 bg-slate-900/60 border border-purple-500/20 rounded-xl">
                <CheckCircle className="w-14 h-14 text-slate-600 mx-auto mb-4" />
                <p className="text-xl text-white mb-2">All caught up!</p>
                <p className="text-purple-400">No success stories waiting for review</p>
              </div>
            ) : (
              /* Card grid — mirrors mobile FlatList of renderStory cards */
              <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
                {testimonials.map(story => {
                  const initial = (story.vendor_name || 'V')[0].toUpperCase();
                  return (
                    <div key={story.id} className="bg-slate-900/60 border border-purple-500/20 rounded-xl overflow-hidden flex flex-col">
 
                      {/* Story image — mirrors mobile Image / storyImagePlaceholder */}
                      {story.image ? (
                        <img src={story.image} alt={story.title} className="w-full h-40 object-cover"
                          onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                      ) : (
                        <div className="w-full h-28 bg-slate-800/60 flex items-center justify-center">
                          <Star className="w-7 h-7 text-slate-600" />
                        </div>
                      )}
 
                      <div className="p-4 flex flex-col flex-1">
 
                        {/* Title + pending pill — mirrors mobile titleRow */}
                        <div className="flex items-start justify-between gap-2 mb-3">
                          <h3 className="text-white font-bold text-sm leading-snug flex-1">
                            {story.title || 'Untitled Story'}
                          </h3>
                          <span className="flex items-center gap-1 px-2 py-1 bg-amber-500/10 border border-amber-500/30 rounded-full text-amber-400 text-xs font-bold flex-shrink-0">
                            🕐 Pending
                          </span>
                        </div>
 
                        {/* Vendor row — mirrors mobile metaRow */}
                        <div className="flex items-center gap-2 mb-2">
                          <div className="w-6 h-6 rounded-full bg-purple-900/60 flex items-center justify-center flex-shrink-0">
                            <span className="text-purple-300 text-xs font-bold">{initial}</span>
                          </div>
                          <span className="text-purple-300 text-xs font-semibold truncate">
                            {story.vendor_name || `Vendor #${story.vendor_id}`}
                          </span>
                        </div>
 
                        {/* Star rating — mirrors mobile ratingRow */}
                        {story.rating ? (
                          <div className="flex items-center gap-1 mb-2">
                            {[1,2,3,4,5].map(star => (
                              <Star key={star} className={`w-3 h-3 ${star <= story.rating ? 'text-yellow-400 fill-yellow-400' : 'text-slate-600'}`} />
                            ))}
                            <span className="text-purple-400 text-xs ml-1">{story.rating}/5</span>
                          </div>
                        ) : null}
 
                        {/* Description — mirrors mobile description (3 lines) */}
                        {story.description ? (
                          <p className="text-purple-300 text-xs leading-relaxed mb-3 line-clamp-3 flex-1">
                            {story.description}
                          </p>
                        ) : <div className="flex-1" />}
 
                        {/* Date — mirrors mobile dateText */}
                        {story.created_at ? (
                          <p className="text-purple-500 text-xs mb-3">
                            {new Date(story.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                          </p>
                        ) : null}
 
                        {/* Approve / Reject — mirrors mobile actionRow */}
                        <div className="flex gap-2 mt-auto">
                          <button onClick={() => handleVerifyTestimonial(story.id, 'approved')}
                            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/40 rounded-lg text-emerald-400 text-xs font-bold transition-colors">
                            <CheckCircle className="w-3.5 h-3.5" />Approve
                          </button>
                          <button onClick={() => handleVerifyTestimonial(story.id, 'rejected')}
                            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-red-500/10 hover:bg-red-500/20 border border-red-500/40 rounded-lg text-red-400 text-xs font-bold transition-colors">
                            <XCircle className="w-3.5 h-3.5" />Reject
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'featured-vendors' && (
          <div>
            <div className="mb-8">
              <h1 className="text-4xl mb-2 text-white">Featured Vendors</h1>
<p className="text-white">Manage featured vendors</p>
            </div>

            {loadingVendors ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="w-10 h-10 text-purple-500 animate-spin" />
                <span className="ml-3 text-purple-300">Loading vendors...</span>
              </div>
            ) : (
              <div className="space-y-4">
                <h2 className="text-2xl text-white mb-4">Available Vendors</h2>
                {sortedVendors.map(vendor => {
                  const isFeatured = featuredVendors.some(fv => fv.vendor_id === vendor.id);
                  return (
                    <div key={vendor.id} className="bg-slate-900/60 border border-purple-500/20 rounded-xl p-6 flex gap-6">
                      {vendor.profile_picture ? (
                        <ImageWithFallback src={vendor.profile_picture} alt={vendor.name} className="w-32 h-32 rounded-lg object-cover" />
                      ) : (
                        <div className="w-32 h-32 bg-gradient-to-br from-purple-500 to-violet-600 rounded-lg flex items-center justify-center">
                          <Users className="w-12 h-12 text-white" />
                        </div>
                      )}
                      <div className="flex-1">
                        <div className="flex items-start justify-between">
                          <div>
                            <h3 className="text-xl text-white">{vendor.name}</h3>
                            <p className="text-purple-300">{vendor.email}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <Star className="w-5 h-5 text-yellow-400 fill-yellow-400" />
                            <span className="text-white">{vendor.vendor_rating?.toFixed(1) || '0.0'}</span>
                            <span className="text-purple-400">({vendor.testimonial_count || 0} reviews)</span>
                          </div>
                        </div>
                        <button onClick={() => isFeatured ? handleRemoveFeaturedVendor(featuredVendors.find(fv => fv.vendor_id === vendor.id)?.id) : handleAddFeaturedVendor(vendor)} className={`mt-4 px-4 py-2 rounded-lg transition-colors ${isFeatured ? 'bg-red-600/20 hover:bg-red-600/30 border border-red-500/30 text-red-400' : 'bg-green-600 hover:bg-green-500 text-white'}`}>
                          {isFeatured ? 'Remove from Featured' : 'Add to Featured'}
                        </button>
                      </div>
                    </div>
                  );
                })}

                {featuredVendors.length > 0 && (
                  <>
                    <h2 className="text-2xl text-white mb-4 mt-8">Currently Featured</h2>
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {featuredVendors.map(fv => (
                        <div key={fv.id} className="bg-slate-900/60 border border-purple-500/20 rounded-xl p-4">
                          <h4 className="text-white font-medium">{fv.vendor_name}</h4>
                          <p className="text-purple-300 text-sm">{fv.service_name || 'No service'}</p>
                          <div className="flex items-center gap-2 mt-2">
                            <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                            <span className="text-white">{fv.rating || '0.0'}</span>
                          </div>
                          <button onClick={() => handleRemoveFeaturedVendor(fv.id)} className="mt-3 w-full px-3 py-2 bg-red-600/20 hover:bg-red-600/30 border border-red-500/30 rounded-lg text-red-400 text-sm transition-colors">
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        

        {activeTab === 'faqs' && (
          <div>
            <div className="mb-8">
              <h1 className="text-4xl mb-2 text-white">FAQ Manager</h1>
              <p className="text-purple-300">Create, edit, and manage frequently asked questions</p>
            </div>

            {/* Search and Filter */}
            <div className="flex flex-wrap gap-4 mb-6">
              <div className="flex-1 min-w-[200px]">
                <input
                  type="text"
                  placeholder="Search FAQs..."
                  value={faqSearch}
                  onChange={(e) => setFaqSearch(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white placeholder-purple-400/50 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                />
              </div>
              <select
                value={faqCategory}
                onChange={(e) => setFaqCategory(e.target.value)}
                className="px-4 py-3 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50"
              >
                <option value="all">All Categories</option>
                <option value="general">General</option>
                <option value="vendor">Vendor</option>
                <option value="payment">Payment</option>
              </select>
              <button
                onClick={() => {
                  setShowAddFaqForm(true);
                  setEditingFaq(null);
                  setFaqForm({ question: '', answer: '', category: 'general' });
                }}
                className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 px-6 py-3 rounded-lg text-white transition-all"
              >
                <HelpCircle className="w-5 h-5" />
                Add FAQ
              </button>
            </div>

            {/* Add/Edit FAQ Form */}
            {showAddFaqForm && (
              <div className="bg-slate-900/60 border border-purple-500/20 rounded-xl p-6 mb-6">
                <h3 className="text-xl text-white mb-4">
                  {editingFaq ? 'Edit FAQ' : 'Add New FAQ'}
                </h3>
                <form onSubmit={editingFaq ? handleUpdateFaq : handleCreateFaq}>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm text-purple-300 mb-2">Question</label>
                      <textarea
                        value={faqForm.question}
                        onChange={(e) => setFaqForm({ ...faqForm, question: e.target.value })}
                        placeholder="Enter the question..."
                        className="w-full px-4 py-3 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white placeholder-purple-400/50 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                        rows={2}
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm text-purple-300 mb-2">Answer</label>
                      <textarea
                        value={faqForm.answer}
                        onChange={(e) => setFaqForm({ ...faqForm, answer: e.target.value })}
                        placeholder="Enter the answer..."
                        className="w-full px-4 py-3 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white placeholder-purple-400/50 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                        rows={3}
                      />
                    </div>
                    <div>
                      <label className="block text-sm text-purple-300 mb-2">Category</label>
                      <select
                        value={faqForm.category}
                        onChange={(e) => setFaqForm({ ...faqForm, category: e.target.value })}
                        className="w-full px-4 py-3 bg-slate-800/60 border border-purple-500/30 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                      >
                        <option value="general">General</option>
                        <option value="vendor">Vendor</option>
                        <option value="payment">Payment</option>
                        <option value="subscription">Subscription</option>
                      </select>
                    </div>
                  </div>
                  <div className="flex gap-3 mt-6">
                    <button
                      type="submit"
                      className="bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 px-6 py-2 rounded-lg text-white transition-all"
                    >
                      {editingFaq ? 'Update FAQ' : 'Create FAQ'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowAddFaqForm(false);
                        setEditingFaq(null);
                        setFaqForm({ question: '', answer: '', category: 'general' });
                      }}
                      className="bg-slate-800/60 hover:bg-slate-700/60 px-6 py-2 rounded-lg text-white transition-all"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* FAQ List */}
            {loadingFaqs ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="w-10 h-10 text-purple-500 animate-spin" />
                <span className="ml-3 text-purple-300">Loading FAQs...</span>
              </div>
            ) : faqs.length > 0 ? (
              <div className="space-y-4">
                {faqs.map((faq) => (
                  <div key={faq.id} className="bg-slate-900/60 border border-purple-500/20 rounded-xl p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-xl text-white">{faq.question}</h3>
                          <span className="px-3 py-1 rounded-full text-sm bg-purple-500/20 text-purple-300 border border-purple-500/30">
                            {faq.category}
                          </span>
                        </div>
                        {faq.answer ? (
                          <p className="text-purple-300">{faq.answer}</p>
                        ) : (
                          <p className="text-purple-400 italic">No answer yet</p>
                        )}
                        <p className="text-sm text-purple-400 mt-2">
                          Created: {new Date(faq.created_at).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleEditFaq(faq)}
                          className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-500 rounded-lg text-white transition-colors"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDeleteFaq(faq.id)}
                          className="flex items-center gap-2 px-4 py-2 bg-red-600/20 hover:bg-red-600/30 border border-red-500/30 rounded-lg text-red-400 transition-colors"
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
              <div className="text-center py-16 bg-slate-900/60 border border-purple-500/20 rounded-xl">
                <HelpCircle className="w-16 h-16 text-purple-400 mx-auto mb-4" />
                <p className="text-xl text-white mb-2">No FAQs found</p>
                <p className="text-purple-300">Click "Add FAQ" to create your first FAQ</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'bookings' && (() => {
          // Group bookings by vendor_name
          const grouped: Record<string, any[]> = {};
          bookings.forEach(b => {
            const key = b.vendor_name || `Vendor #${b.vendor_id}`;
            if (!grouped[key]) grouped[key] = [];
            grouped[key].push(b);
          });
          const vendorGroups = Object.entries(grouped);

          const fmtDate = (val: string) => {
            if (!val) return '—';
            const d = new Date(val);
            if (isNaN(d.getTime())) return '—';
            return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
          };

          const fmtMoney = (val: any) => {
            const n = Number(val);
            if (!n || isNaN(n)) return '—';
            return `PKR ${n.toLocaleString()}`;
          };

          const STATUS_CFG: Record<string, { label: string; color: string; bg: string; border: string }> = {
            pending:   { label: 'Pending',   color: '#3B82F6', bg: '#EFF6FF', border: '#BFDBFE' },
            accepted:  { label: 'Accepted',  color: '#8B5CF6', bg: '#F5F3FF', border: '#C4B5FD' },
            confirmed: { label: 'Confirmed', color: '#10B981', bg: '#ECFDF5', border: '#6EE7B7' },
            completed: { label: 'Completed', color: '#22C55E', bg: '#F0FDF4', border: '#86EFAC' },
            cancelled: { label: 'Cancelled', color: '#EF4444', bg: '#FEF2F2', border: '#FECACA' },
          };

          return (
            <div>
              <div className="mb-8">
                <h1 className="text-4xl mb-2 text-white">Manage Bookings</h1>
                <p className="text-white">All bookings grouped by vendor</p>
              </div>

              {loadingBookings ? (
                <div className="flex items-center justify-center py-20">
                  <Loader2 className="w-10 h-10 text-purple-500 animate-spin" />
                  <span className="ml-3 text-purple-300">Loading bookings...</span>
                </div>
              ) : vendorGroups.length === 0 ? (
                <div className="text-center py-16 bg-slate-900/60 border border-purple-500/20 rounded-xl">
                  <AlertTriangle className="w-16 h-16 text-purple-400 mx-auto mb-4" />
                  <p className="text-xl text-white mb-2">No bookings yet</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {vendorGroups.map(([vendor, items]) => {
                    const initial = vendor[0].toUpperCase();
                    const confirmed = items.filter(i => i.status === 'confirmed').length;
                    const completed = items.filter(i => i.status === 'completed').length;
                    const pending   = items.filter(i => i.status === 'pending').length;
                    const cancelled = items.filter(i => i.status === 'cancelled').length;

                    return (
                      <div key={vendor} className="bg-slate-900/60 border border-purple-500/20 rounded-xl overflow-hidden">

                        {/* bookings header */}
                        <div className="flex items-center gap-3 px-5 py-4 bg-purple-950/40 border-b border-purple-500/20">
                          <div className="w-9 h-9 rounded-full bg-purple-600 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                            {initial}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-white font-bold text-sm truncate">{vendor}</p>
                            <p className="text-purple-400 text-xs">{items.length} booking{items.length !== 1 ? 's' : ''}</p>
                          </div>
                          <div className="flex items-center gap-2 flex-shrink-0">
                            {confirmed > 0 && <span className="px-2 py-0.5 rounded-full text-xs bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-bold">{confirmed} ✓</span>}
                            {completed > 0 && <span className="px-2 py-0.5 rounded-full text-xs bg-green-500/20 text-green-400 border border-green-500/30 font-bold">{completed} ★</span>}
                            {pending   > 0 && <span className="px-2 py-0.5 rounded-full text-xs bg-blue-500/20 text-blue-400 border border-blue-500/30 font-bold">{pending} ⏳</span>}
                            {cancelled > 0 && <span className="px-2 py-0.5 rounded-full text-xs bg-red-500/20 text-red-400 border border-red-500/30 font-bold">{cancelled} ✗</span>}
                          </div>
                        </div>

                        {/* Booking cards */}
                        <div className="divide-y divide-purple-500/10">
                          {items.map(item => {
                            const persons   = Number(item.persons || 0);
                            const perPerson = Number(item.price_per_person || 0);
                            const total     = Number(item.total_amount) || (perPerson && persons ? perPerson * persons : 0);
                            const cfg       = STATUS_CFG[item.status] ?? { label: item.status, color: '#6B7280', bg: '#1e293b', border: '#334155' };

                            return (
                              <div key={item.id} className="px-5 py-4">

                                {/* Service name + status */}
                                <div className="flex items-center justify-between mb-3">
                                  <div className="flex items-center gap-2 min-w-0 flex-1 pr-3">
                                    <span className="text-purple-400 text-xs flex-shrink-0">📦</span>
                                    <span className="text-white font-semibold text-sm truncate">{item.service_name || '—'}</span>
                                  </div>
                                  <span className="text-xs font-bold px-2.5 py-1 rounded-md flex-shrink-0" style={{ color: cfg.color, backgroundColor: cfg.bg, border: `1px solid ${cfg.border}` }}>
                                    {cfg.label}
                                  </span>
                                </div>

                                <div className="w-full h-px bg-purple-500/10 mb-3" />

                                {/* 2×2 info grid */}
                                <div className="grid grid-cols-2 gap-2 mb-3">
                                  <div className="flex items-center gap-2 bg-slate-800/60 rounded-lg p-2.5">
                                    <div className="w-7 h-7 rounded-md bg-purple-900/60 flex items-center justify-center flex-shrink-0">
                                      <Users className="w-3.5 h-3.5 text-purple-400" />
                                    </div>
                                    <div className="min-w-0">
                                      <p className="text-purple-400 text-xs">Customer</p>
                                      <p className="text-white text-xs font-bold truncate">{item.customer_name || '—'}</p>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-2 bg-slate-800/60 rounded-lg p-2.5">
                                    <div className="w-7 h-7 rounded-md bg-yellow-900/40 flex items-center justify-center flex-shrink-0">
                                      <span className="text-yellow-400 text-xs">📅</span>
                                    </div>
                                    <div>
                                      <p className="text-purple-400 text-xs">Event Date</p>
                                      <p className="text-white text-xs font-bold">{fmtDate(item.booking_date)}</p>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-2 bg-slate-800/60 rounded-lg p-2.5">
                                    <div className="w-7 h-7 rounded-md bg-emerald-900/40 flex items-center justify-center flex-shrink-0">
                                      <DollarSign className="w-3.5 h-3.5 text-emerald-400" />
                                    </div>
                                    <div>
                                      <p className="text-purple-400 text-xs">Per Person</p>
                                      <p className="text-white text-xs font-bold">{perPerson ? fmtMoney(perPerson) : '—'}</p>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-2 bg-slate-800/60 rounded-lg p-2.5">
                                    <div className="w-7 h-7 rounded-md bg-orange-900/40 flex items-center justify-center flex-shrink-0">
                                      <span className="text-xs">👥</span>
                                    </div>
                                    <div>
                                      <p className="text-purple-400 text-xs">Guests</p>
                                      <p className="text-white text-xs font-bold">{persons > 0 ? persons : '—'}</p>
                                    </div>
                                  </div>
                                </div>

                                {/* Total amount */}
                                <div className={`flex items-center justify-between rounded-lg px-3 py-2.5 mb-2 border ${total ? 'bg-emerald-950/40 border-emerald-500/30' : 'bg-slate-800/40 border-slate-600/30'}`}>
                                  <span className={`text-xs font-semibold ${total ? 'text-emerald-400' : 'text-purple-400'}`}>Total Amount</span>
                                  <span className={`text-sm font-bold ${total ? 'text-emerald-300' : 'text-purple-400'}`}>{total ? fmtMoney(total) : 'Not set'}</span>
                                </div>

                                {/* Booked on */}
                                <p className="text-purple-500 text-xs">Booked {fmtDate(item.created_at)}</p>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })()}
      </div>
    </div>
  );
}