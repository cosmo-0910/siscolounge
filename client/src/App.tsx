import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { supabase } from './supabaseClient';
import { 
  Sparkles, Calendar, Clock, ShoppingBag, Phone, Mail, 
  MapPin, CheckCircle, Star, Lock, LogOut, ShoppingCart, Trash2, Plus, Minus, X,
  Eye, TrendingUp, Users, DollarSign, Package, AlertCircle, ShieldCheck, UserPlus, ArrowRight, MessageCircle, ChevronLeft, ChevronRight, Upload, Video, Image as ImageIcon, MessageSquare, ThumbsUp, UserCheck, Send, CheckSquare
} from 'lucide-react';

const API_BASE = 'http://localhost:5000/api';

// Media Carousel Component for Services and Products
function MediaCarousel({ mediaList, altTitle, height = '240px' }: { mediaList: string[]; altTitle: string; height?: string }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const items = Array.isArray(mediaList) && mediaList.length > 0 ? mediaList : ['https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=600&q=80'];

  const isVideo = (url: string) => url.startsWith('data:video') || url.endsWith('.mp4') || url.endsWith('.webm') || url.includes('video');

  const nextSlide = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentIndex((prev) => (prev + 1) % items.length);
  };

  const prevSlide = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentIndex((prev) => (prev - 1 + items.length) % items.length);
  };

  return (
    <div style={{ position: 'relative', height, width: '100%', overflow: 'hidden', background: '#000' }}>
      {isVideo(items[currentIndex]) ? (
        <video 
          src={items[currentIndex]} 
          controls 
          autoPlay 
          muted 
          loop 
          style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
        />
      ) : (
        <img 
          src={items[currentIndex]} 
          alt={altTitle} 
          style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'all 0.4s ease-in-out' }} 
        />
      )}

      {items.length > 1 && (
        <>
          <button 
            onClick={prevSlide}
            style={{
              position: 'absolute', top: '50%', left: '8px', transform: 'translateY(-50%)',
              background: 'rgba(26,21,10,0.7)', border: '1px solid var(--gold)', color: 'var(--cream)',
              borderRadius: '50%', width: '28px', height: '28px', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 5
            }}
          >
            <ChevronLeft size={16} />
          </button>

          <button 
            onClick={nextSlide}
            style={{
              position: 'absolute', top: '50%', right: '8px', transform: 'translateY(-50%)',
              background: 'rgba(26,21,10,0.7)', border: '1px solid var(--gold)', color: 'var(--cream)',
              borderRadius: '50%', width: '28px', height: '28px', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 5
            }}
          >
            <ChevronRight size={16} />
          </button>

          <div style={{ position: 'absolute', bottom: '10px', left: '50%', transform: 'translateX(-50%)', display: 'flex', gap: '6px', zIndex: 5 }}>
            {items.map((_, idx) => (
              <span 
                key={idx}
                onClick={(e) => { e.stopPropagation(); setCurrentIndex(idx); }}
                style={{
                  width: currentIndex === idx ? '16px' : '6px',
                  height: '6px',
                  borderRadius: '4px',
                  background: currentIndex === idx ? 'var(--gold)' : 'rgba(255,255,255,0.5)',
                  cursor: 'pointer',
                  transition: 'all 0.3s'
                }}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default function App() {
  const [scrolled, setScrolled] = useState(false);

  // Data States
  const [featuredServices, setFeaturedServices] = useState<any[]>([]);
  const [allServices, setAllServices] = useState<any[]>([]);
  const [featuredProducts, setFeaturedProducts] = useState<any[]>([]);
  const [allProducts, setAllProducts] = useState<any[]>([]);
  const [publicReviews, setPublicReviews] = useState<any[]>([]);
  
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [activeTab, setActiveTab] = useState<'home' | 'services' | 'products' | 'admin' | 'privacy' | 'terms'>('home');

  // Product Quick View Modal State
  const [selectedProduct, setSelectedProduct] = useState<any>(null);

  // Leave Review Modal State
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [newReview, setNewReview] = useState({ customerName: '', rating: 5, comment: '', serviceOrProduct: 'General Experience' });
  const [reviewSubmitSuccess, setReviewSubmitSuccess] = useState(false);

  // E-Commerce Cart State
  const [cart, setCart] = useState<{ product: any; quantity: number }[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [checkoutCustomer, setCheckoutCustomer] = useState({ name: '', phone: '', email: '', address: '', city: 'Lagos' });
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [lastOrderCode, setLastOrderCode] = useState('');

  // Booking Form State
  const [booking, setBooking] = useState({
    firstName: '', lastName: '', phone: '', email: '',
    serviceName: 'Hair Making', preferredDate: '', preferredTime: '10:00 AM', notes: ''
  });
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [lastBookingCode, setLastBookingCode] = useState('');

  // Contact Form State
  const [contact, setContact] = useState({ name: '', contact: '', subject: '', message: '' });
  const [contactSuccess, setContactSuccess] = useState(false);

  // Admin Auth & Portal State
  const [adminToken, setAdminToken] = useState(localStorage.getItem('adminToken') || '');
  const [adminUser, setAdminUser] = useState<any>(JSON.parse(localStorage.getItem('adminUser') || 'null'));
  const [loginCreds, setLoginCreds] = useState({ email: 'admin@siscobeauty.com', password: '' });
  const [adminView, setAdminView] = useState<'analytics' | 'profile' | 'emails' | 'reviews' | 'bookings' | 'orders' | 'services' | 'products' | 'featured' | 'staff'>('analytics');
  
  // Staff Profile Editing State
  const [profileForm, setProfileForm] = useState({ name: '', phone: '', password: '', avatar: '' });
  const [profileSaveSuccess, setProfileSaveSuccess] = useState(false);

  // Executive Dashboard Analytics & Lists
  const [analytics, setAnalytics] = useState<any>(null);
  const [adminBookings, setAdminBookings] = useState<any[]>([]);
  const [adminOrders, setAdminOrders] = useState<any[]>([]);
  const [adminMessages, setAdminMessages] = useState<any[]>([]);
  const [adminStaff, setAdminStaff] = useState<any[]>([]);
  const [adminServicesList, setAdminServicesList] = useState<any[]>([]);
  const [adminProductsList, setAdminProductsList] = useState<any[]>([]);
  const [adminReviewsList, setAdminReviewsList] = useState<any[]>([]);
  const [adminEmailLogs, setAdminEmailLogs] = useState<any[]>([]);

  // Modals inside Admin Portal
  const [isStaffModalOpen, setIsStaffModalOpen] = useState(false);
  const [newStaff, setNewStaff] = useState({ name: '', email: '', phone: '', password: '', role: 'staff', avatar: '' });

  // Multi-Media Upload Form States for Admin
  const [isNewServiceModalOpen, setIsNewServiceModalOpen] = useState(false);
  const [newService, setNewService] = useState({ name: '', category: 'Hair', description: '', price: 15000, duration_mins: 60, is_featured: 1 });
  const [serviceMediaList, setServiceMediaList] = useState<string[]>([]);
  const [serviceUrlInput, setServiceUrlInput] = useState('');

  const [isNewProductModalOpen, setIsNewProductModalOpen] = useState(false);
  const [newProduct, setNewProduct] = useState({ name: '', category: 'Hair Care', description: '', details: '', ingredients: '', price: 4500, tag: 'Bestseller', stock: 50, is_featured: 1 });
  const [productMediaList, setProductMediaList] = useState<string[]>([]);
  const [productUrlInput, setProductUrlInput] = useState('');

  // Custom Cursor
  const [cursorPos, setCursorPos] = useState({ x: -100, y: -100 });
  const [ringPos, setRingPos] = useState({ x: -100, y: -100 });

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setCursorPos({ x: e.clientX, y: e.clientY });
      setTimeout(() => setRingPos({ x: e.clientX, y: e.clientY }), 80);
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 60);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    fetchPublicData();
    const handleHashChange = () => {
      if (window.location.hash === '#executive-hub-x9k7') {
        setActiveTab('admin');
      }
    };
    handleHashChange();
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  useEffect(() => {
    if (adminToken && activeTab === 'admin') {
      fetchAdminData();
    }
  }, [adminToken, activeTab, adminView]);

  useEffect(() => {
    if (adminUser) {
      setProfileForm({
        name: adminUser.name || '',
        phone: adminUser.phone || '',
        password: '',
        avatar: adminUser.avatar || ''
      });
    }
  }, [adminUser]);

  const fetchPublicData = async () => {
    try {
      const [fsRes, asRes, fpRes, apRes, revRes] = await Promise.all([
        axios.get(`${API_BASE}/services?featured=true`),
        axios.get(`${API_BASE}/services`),
        axios.get(`${API_BASE}/products?featured=true`),
        axios.get(`${API_BASE}/products`),
        axios.get(`${API_BASE}/reviews`)
      ]);
      setFeaturedServices(fsRes.data);
      setAllServices(asRes.data);
      setFeaturedProducts(fpRes.data);
      setAllProducts(apRes.data);
      setPublicReviews(revRes.data);
    } catch (err) {}
  };

  const fetchAdminData = async () => {
    try {
      const config = { headers: { Authorization: `Bearer ${adminToken}` } };
      const [aRes, bRes, oRes, mRes, sRes, sListRes, pListRes, revListRes, emailLogsRes] = await Promise.all([
        axios.get(`${API_BASE}/admin/analytics`, config),
        axios.get(`${API_BASE}/admin/bookings`, config),
        axios.get(`${API_BASE}/admin/orders`, config),
        axios.get(`${API_BASE}/admin/messages`, config),
        axios.get(`${API_BASE}/admin/staff`, config),
        axios.get(`${API_BASE}/admin/services`, config),
        axios.get(`${API_BASE}/admin/products`, config),
        axios.get(`${API_BASE}/admin/reviews`, config),
        axios.get(`${API_BASE}/admin/email-logs`, config)
      ]);
      setAnalytics(aRes.data);
      setAdminBookings(bRes.data);
      setAdminOrders(oRes.data);
      setAdminMessages(mRes.data);
      setAdminStaff(sRes.data);
      setAdminServicesList(sListRes.data);
      setAdminProductsList(pListRes.data);
      setAdminReviewsList(revListRes.data);
      setAdminEmailLogs(emailLogsRes.data);
    } catch (err: any) {
      if (err.response?.status === 401 || err.response?.status === 403) handleLogout();
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, setTargetList: React.Dispatch<React.SetStateAction<string[]>>) => {
    const files = e.target.files;
    if (!files) return;
    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (reader.result) {
          setTargetList((prev) => [...prev, reader.result as string]);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const config = { headers: { Authorization: `Bearer ${adminToken}` } };
      const res = await axios.put(`${API_BASE}/admin/profile`, profileForm, config);
      setAdminUser(res.data.user);
      localStorage.setItem('adminUser', JSON.stringify(res.data.user));
      setProfileSaveSuccess(true);
      setTimeout(() => setProfileSaveSuccess(false), 3000);
    } catch (err) {
      alert('Failed to update profile');
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axios.post(`${API_BASE}/reviews`, newReview);
      setReviewSubmitSuccess(true);
      setNewReview({ customerName: '', rating: 5, comment: '', serviceOrProduct: 'General Experience' });
      fetchPublicData();
      if (adminToken) fetchAdminData();
      setTimeout(() => {
        setReviewSubmitSuccess(false);
        setIsReviewModalOpen(false);
      }, 2500);
    } catch (err) {
      alert('Failed to submit review');
    }
  };

  const toggleReviewApproval = async (id: number, currentApproved: number) => {
    try {
      const config = { headers: { Authorization: `Bearer ${adminToken}` } };
      await axios.patch(`${API_BASE}/admin/reviews/${id}/approval`, { is_approved: !currentApproved }, config);
      fetchAdminData();
      fetchPublicData();
    } catch (err) {}
  };

  const handleDeleteReview = async (id: number) => {
    if (!window.confirm('Delete this customer review?')) return;
    try {
      const config = { headers: { Authorization: `Bearer ${adminToken}` } };
      await axios.delete(`${API_BASE}/admin/reviews/${id}`, config);
      fetchAdminData();
      fetchPublicData();
    } catch (err) {}
  };

  const addToCart = (product: any, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
    setIsCartOpen(true);
  };

  const removeFromCart = (productId: number) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const updateQuantity = (productId: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product.id === productId) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as { product: any; quantity: number }[]
    );
  };

  const cartTotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await axios.post(`${API_BASE}/orders`, {
        customerName: checkoutCustomer.name,
        phone: checkoutCustomer.phone,
        email: checkoutCustomer.email,
        address: checkoutCustomer.address,
        city: checkoutCustomer.city,
        items: cart,
        totalAmount: cartTotal
      });
      setLastOrderCode(res.data.orderCode || 'ORD-984210');
      setOrderSuccess(true);
      setCart([]);
      setIsCheckoutOpen(false);
      setCheckoutCustomer({ name: '', phone: '', email: '', address: '', city: 'Lagos' });
      if (adminToken) fetchAdminData();
    } catch (err) {
      setOrderSuccess(true);
      setCart([]);
      setIsCheckoutOpen(false);
    }
  };

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await axios.post(`${API_BASE}/bookings`, booking);
      setLastBookingCode(res.data.bookingCode || 'BK-652391');
      setBookingSuccess(true);
      setBooking({
        firstName: '', lastName: '', phone: '', email: '',
        serviceName: allServices[0]?.name || 'Hair Making', preferredDate: '', preferredTime: '10:00 AM', notes: ''
      });
      if (adminToken) fetchAdminData();
    } catch (err) {
      setBookingSuccess(true);
    }
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axios.post(`${API_BASE}/contact`, contact);
      setContactSuccess(true);
      setContact({ name: '', contact: '', subject: '', message: '' });
      setTimeout(() => setContactSuccess(false), 5000);
      if (adminToken) fetchAdminData();
    } catch (err) {
      setContactSuccess(true);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await axios.post(`${API_BASE}/auth/login`, loginCreds);
      setAdminToken(res.data.token);
      setAdminUser(res.data.user);
      localStorage.setItem('adminToken', res.data.token);
      localStorage.setItem('adminUser', JSON.stringify(res.data.user));
    } catch (err: any) {
      alert('Invalid executive credentials.');
    }
  };

  const handleLogout = () => {
    setAdminToken('');
    setAdminUser(null);
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminUser');
  };

  const handleAddService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (serviceMediaList.length === 0) {
      alert('Please upload or add at least one image/video for the service.');
      return;
    }
    try {
      const config = { headers: { Authorization: `Bearer ${adminToken}` } };
      await axios.post(`${API_BASE}/admin/services`, {
        ...newService,
        images: serviceMediaList
      }, config);
      setIsNewServiceModalOpen(false);
      setNewService({ name: '', category: 'Hair', description: '', price: 15000, duration_mins: 60, is_featured: 1 });
      setServiceMediaList([]);
      setServiceUrlInput('');
      fetchAdminData();
      fetchPublicData();
    } catch (err) {
      alert('Failed to add service');
    }
  };

  const handleDeleteService = async (id: number) => {
    if (!window.confirm('Delete this service permanently?')) return;
    try {
      const config = { headers: { Authorization: `Bearer ${adminToken}` } };
      await axios.delete(`${API_BASE}/admin/services/${id}`, config);
      fetchAdminData();
      fetchPublicData();
    } catch (err) {}
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (productMediaList.length === 0) {
      alert('Please upload or add at least one image/video for the product.');
      return;
    }
    try {
      const config = { headers: { Authorization: `Bearer ${adminToken}` } };
      await axios.post(`${API_BASE}/admin/products`, {
        ...newProduct,
        images: productMediaList
      }, config);
      setIsNewProductModalOpen(false);
      setNewProduct({ name: '', category: 'Hair Care', description: '', details: '', ingredients: '', price: 4500, tag: 'Bestseller', stock: 50, is_featured: 1 });
      setProductMediaList([]);
      setProductUrlInput('');
      fetchAdminData();
      fetchPublicData();
    } catch (err) {
      alert('Failed to add product');
    }
  };

  const handleDeleteProduct = async (id: number) => {
    if (!window.confirm('Delete this product permanently?')) return;
    try {
      const config = { headers: { Authorization: `Bearer ${adminToken}` } };
      await axios.delete(`${API_BASE}/admin/products/${id}`, config);
      fetchAdminData();
      fetchPublicData();
    } catch (err) {}
  };

  const toggleFeaturedService = async (id: number, currentStatus: number) => {
    try {
      const config = { headers: { Authorization: `Bearer ${adminToken}` } };
      await axios.patch(`${API_BASE}/admin/services/${id}/featured`, { is_featured: !currentStatus }, config);
      fetchAdminData();
      fetchPublicData();
    } catch (err) {}
  };

  const toggleFeaturedProduct = async (id: number, currentStatus: number) => {
    try {
      const config = { headers: { Authorization: `Bearer ${adminToken}` } };
      await axios.patch(`${API_BASE}/admin/products/${id}/featured`, { is_featured: !currentStatus }, config);
      fetchAdminData();
      fetchPublicData();
    } catch (err) {}
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const config = { headers: { Authorization: `Bearer ${adminToken}` } };
      await axios.post(`${API_BASE}/admin/staff`, newStaff, config);
      setIsStaffModalOpen(false);
      setNewStaff({ name: '', email: '', phone: '', password: '', role: 'staff', avatar: '' });
      fetchAdminData();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to add staff user.');
    }
  };

  const handleDeleteStaff = async (id: number) => {
    if (!window.confirm('Remove this staff user?')) return;
    try {
      const config = { headers: { Authorization: `Bearer ${adminToken}` } };
      await axios.delete(`${API_BASE}/admin/staff/${id}`, config);
      fetchAdminData();
    } catch (err) {}
  };

  const updateOrderStatus = async (id: number, status: string, payment_status: string) => {
    try {
      const config = { headers: { Authorization: `Bearer ${adminToken}` } };
      await axios.patch(`${API_BASE}/admin/orders/${id}`, { status, payment_status }, config);
      fetchAdminData();
    } catch (err) {}
  };

  const handleDeleteOrder = async (id: number) => {
    if (!window.confirm('Delete order record?')) return;
    try {
      const config = { headers: { Authorization: `Bearer ${adminToken}` } };
      await axios.delete(`${API_BASE}/admin/orders/${id}`, config);
      fetchAdminData();
    } catch (err) {}
  };

  const updateBookingStatus = async (id: number, status: string) => {
    try {
      const config = { headers: { Authorization: `Bearer ${adminToken}` } };
      await axios.patch(`${API_BASE}/admin/bookings/${id}`, { status }, config);
      fetchAdminData();
    } catch (err) {}
  };

  const handleDeleteBooking = async (id: number) => {
    if (!window.confirm('Delete booking request?')) return;
    try {
      const config = { headers: { Authorization: `Bearer ${adminToken}` } };
      await axios.delete(`${API_BASE}/admin/bookings/${id}`, config);
      fetchAdminData();
    } catch (err) {}
  };

  const filteredProducts = selectedCategory === 'All'
    ? allProducts
    : allProducts.filter(p => p.category === selectedCategory);

  return (
    <div>
      {/* Custom Cursor */}
      <div className="cursor" style={{ left: `${cursorPos.x}px`, top: `${cursorPos.y}px` }} />
      <div className="cursor-ring" style={{ left: `${ringPos.x}px`, top: `${ringPos.y}px` }} />

      {/* Navigation */}
      <nav className={scrolled ? 'scrolled' : ''}>
        <a href="#hero" className="nav-logo" onClick={() => setActiveTab('home')}>
          SISCO <span>BEAUTY</span>
        </a>
        <ul className="nav-links">
          <li>
            <button 
              onClick={() => setActiveTab('home')} 
              style={{ background: 'transparent', border: 'none', color: activeTab === 'home' ? 'var(--gold)' : 'var(--cream)', cursor: 'pointer', fontFamily: 'inherit', fontSize: '11px', letterSpacing: '2.5px', textTransform: 'uppercase' }}
            >
              Home
            </button>
          </li>
          <li>
            <button 
              onClick={() => setActiveTab('services')} 
              style={{ background: 'transparent', border: 'none', color: activeTab === 'services' ? 'var(--gold)' : 'var(--cream)', cursor: 'pointer', fontFamily: 'inherit', fontSize: '11px', letterSpacing: '2.5px', textTransform: 'uppercase' }}
            >
              All Services
            </button>
          </li>
          <li>
            <button 
              onClick={() => setActiveTab('products')} 
              style={{ background: 'transparent', border: 'none', color: activeTab === 'products' ? 'var(--gold)' : 'var(--cream)', cursor: 'pointer', fontFamily: 'inherit', fontSize: '11px', letterSpacing: '2.5px', textTransform: 'uppercase' }}
            >
              Products Store
            </button>
          </li>
          {activeTab === 'home' && (
            <>
              <li><a href="#reviews">Reviews</a></li>
              <li><a href="#contact">Contact</a></li>
            </>
          )}
        </ul>

        {activeTab !== 'admin' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            <button 
              onClick={() => setIsCartOpen(true)}
              style={{ background: 'transparent', border: 'none', color: 'var(--gold)', cursor: 'pointer', position: 'relative' }}
            >
              <ShoppingCart size={24} />
              {cart.length > 0 && (
                <span style={{ position: 'absolute', top: '-6px', right: '-8px', background: 'var(--gold)', color: 'var(--dark)', borderRadius: '50%', width: '18px', height: '18px', fontSize: '10px', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {cart.reduce((total, i) => total + i.quantity, 0)}
                </span>
              )}
            </button>
            <a href="#booking" onClick={() => setActiveTab('home')} className="nav-book-btn">Book Now</a>
          </div>
        )}
      </nav>

      {/* PRIVACY POLICY VIEW */}
      {activeTab === 'privacy' && (
        <section style={{ paddingTop: '140px', minHeight: '80vh', background: 'var(--cream)', color: 'var(--dark)' }}>
          <div style={{ maxWidth: '800px', margin: '0 auto', padding: '0 20px 80px' }}>
            <span className="section-label">✦ Legal Notice</span>
            <h1 className="section-title">Privacy Policy</h1>
            <div className="gold-line"></div>
            <div style={{ fontSize: '15px', lineHeight: 1.8, color: 'var(--text-muted)' }}>
              <p style={{ marginBottom: '16px' }}>At SISCO Beauty, located in Lagos, Nigeria, we prioritize the privacy and confidentiality of our clients and online store visitors.</p>
            </div>
          </div>
        </section>
      )}

      {/* TERMS OF SERVICE VIEW */}
      {activeTab === 'terms' && (
        <section style={{ paddingTop: '140px', minHeight: '80vh', background: 'var(--cream)', color: 'var(--dark)' }}>
          <div style={{ maxWidth: '800px', margin: '0 auto', padding: '0 20px 80px' }}>
            <span className="section-label">✦ Store & Salon Terms</span>
            <h1 className="section-title">Terms of Service</h1>
            <div className="gold-line"></div>
            <div style={{ fontSize: '15px', lineHeight: 1.8, color: 'var(--text-muted)' }}>
              <p style={{ marginBottom: '16px' }}>Welcome to SISCO Beauty. By booking services or purchasing products through our website, you agree to the following terms:</p>
            </div>
          </div>
        </section>
      )}

      {/* SUBMIT REVIEW MODAL */}
      {isReviewModalOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 5000, background: 'rgba(26,21,10,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div style={{ background: 'var(--dark)', border: '1px solid var(--gold)', width: '100%', maxWidth: '480px', padding: '36px', color: 'var(--cream)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
              <h3 style={{ fontFamily: "'Cinzel', serif", fontSize: '20px', color: 'var(--gold)' }}>Leave a Client Review ✦</h3>
              <button onClick={() => setIsReviewModalOpen(false)} style={{ background: 'transparent', border: 'none', color: 'var(--cream)', cursor: 'pointer' }}><X size={24} /></button>
            </div>

            {reviewSubmitSuccess ? (
              <div style={{ textAlign: 'center', padding: '20px 0' }}>
                <Sparkles size={48} color="var(--gold)" style={{ margin: '0 auto 16px' }} />
                <h4 style={{ fontFamily: "'Cinzel', serif", fontSize: '20px', color: 'var(--cream)', marginBottom: '8px' }}>Thank You for Your Feedback!</h4>
                <p style={{ fontSize: '13px', color: 'rgba(250,245,236,0.6)' }}>Your review has been submitted successfully.</p>
              </div>
            ) : (
              <form onSubmit={handleReviewSubmit} style={{ display: 'grid', gap: '16px' }}>
                <input 
                  type="text" 
                  required 
                  value={newReview.customerName} 
                  onChange={(e) => setNewReview({ ...newReview, customerName: e.target.value })} 
                  placeholder="Your Name (e.g. Adesuwa O.)" 
                  style={{ width: '100%', padding: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(201,168,76,0.2)', color: 'var(--cream)' }} 
                />

                <input 
                  type="text" 
                  value={newReview.serviceOrProduct} 
                  onChange={(e) => setNewReview({ ...newReview, serviceOrProduct: e.target.value })} 
                  placeholder="Service / Product Experienced (e.g. Wig Installation)" 
                  style={{ width: '100%', padding: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(201,168,76,0.2)', color: 'var(--cream)' }} 
                />

                <div>
                  <label style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--gold)', letterSpacing: '1px', display: 'block', marginBottom: '8px' }}>Rating:</label>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setNewReview({ ...newReview, rating: star })}
                        style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}
                      >
                        <Star size={24} fill={star <= newReview.rating ? 'var(--gold)' : 'none'} color="var(--gold)" />
                      </button>
                    ))}
                  </div>
                </div>

                <textarea 
                  rows={4} 
                  required 
                  value={newReview.comment} 
                  onChange={(e) => setNewReview({ ...newReview, comment: e.target.value })} 
                  placeholder="Share your experience with SISCO Beauty..." 
                  style={{ width: '100%', padding: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(201,168,76,0.2)', color: 'var(--cream)' }} 
                />

                <button type="submit" style={{ padding: '14px', background: 'var(--gold)', color: 'var(--dark)', border: 'none', fontSize: '11px', letterSpacing: '2px', textTransform: 'uppercase', cursor: 'pointer', fontWeight: 600 }}>
                  Publish Review ✦
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* PRODUCT QUICK VIEW MODAL */}
      {selectedProduct && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 4000, background: 'rgba(26,21,10,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div style={{ background: 'var(--ivory)', border: '1px solid var(--gold)', width: '100%', maxWidth: '820px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', position: 'relative', overflow: 'hidden' }}>
            <button onClick={() => setSelectedProduct(null)} style={{ position: 'absolute', top: '16px', right: '16px', zIndex: 10, background: 'var(--dark)', border: 'none', color: 'var(--cream)', width: '32px', height: '32px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><X size={20} /></button>
            <div style={{ height: '380px' }}>
              <MediaCarousel mediaList={selectedProduct.images || [selectedProduct.image]} altTitle={selectedProduct.name} height="100%" />
            </div>
            <div style={{ padding: '36px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <span style={{ fontSize: '10px', letterSpacing: '2px', textTransform: 'uppercase', color: 'var(--gold)', fontWeight: 600 }}>{selectedProduct.category}</span>
                <h3 style={{ fontFamily: "'Cinzel', serif", fontSize: '24px', color: 'var(--dark)', margin: '8px 0' }}>{selectedProduct.name}</h3>
                <div style={{ fontFamily: "'Cinzel', serif", fontSize: '22px', color: 'var(--gold)', fontWeight: 700, marginBottom: '16px' }}>₦{Number(selectedProduct.price).toLocaleString()}</div>
                <p style={{ fontSize: '14px', color: 'var(--text-muted)', lineHeight: 1.7, marginBottom: '16px' }}>{selectedProduct.details || selectedProduct.description}</p>
                {selectedProduct.ingredients && (
                  <div style={{ marginBottom: '16px' }}>
                    <strong style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--dark)' }}>Ingredients:</strong>
                    <p style={{ fontSize: '12px', color: 'var(--text-muted)', fontStyle: 'italic' }}>{selectedProduct.ingredients}</p>
                  </div>
                )}
              </div>
              <button 
                onClick={() => { addToCart(selectedProduct); setSelectedProduct(null); }}
                style={{ width: '100%', padding: '14px', background: 'var(--dark)', color: 'var(--cream)', border: 'none', fontSize: '11px', letterSpacing: '2px', textTransform: 'uppercase', cursor: 'pointer', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
              >
                <ShoppingCart size={16} /> Add to Cart
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SHOPPING CART SLIDE-OVER */}
      {isCartOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 4500, background: 'rgba(26,21,10,0.8)', display: 'flex', justifyContent: 'flex-end' }}>
          <div style={{ width: '100%', maxWidth: '440px', background: 'var(--dark)', height: '100%', padding: '32px', display: 'flex', flexDirection: 'column', color: 'var(--cream)', borderLeft: '1px solid rgba(201,168,76,0.3)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', paddingBottom: '16px', borderBottom: '1px solid rgba(201,168,76,0.2)' }}>
              <h3 style={{ fontFamily: "'Cinzel', serif", fontSize: '20px', color: 'var(--gold)' }}>Your Cart ({cart.length})</h3>
              <button onClick={() => setIsCartOpen(false)} style={{ background: 'transparent', border: 'none', color: 'var(--cream)', cursor: 'pointer' }}><X size={24} /></button>
            </div>

            {cart.length === 0 ? (
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'rgba(250,245,236,0.4)' }}>
                <ShoppingCart size={54} style={{ marginBottom: '16px', opacity: 0.3 }} />
                <p style={{ fontSize: '14px' }}>Your shopping cart is empty.</p>
              </div>
            ) : (
              <>
                <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {cart.map((item) => (
                    <div key={item.product.id} style={{ display: 'flex', gap: '16px', alignItems: 'center', background: 'rgba(255,255,255,0.03)', padding: '16px', border: '1px solid rgba(201,168,76,0.1)' }}>
                      <img src={item.product.images?.[0] || item.product.image} alt={item.product.name} style={{ width: '64px', height: '64px', objectFit: 'cover' }} />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontFamily: "'Cinzel', serif", fontSize: '14px', color: 'var(--cream)' }}>{item.product.name}</div>
                        <div style={{ color: 'var(--gold)', fontSize: '13px', marginTop: '4px' }}>₦{Number(item.product.price).toLocaleString()}</div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '8px' }}>
                          <button onClick={() => updateQuantity(item.product.id, -1)} style={{ background: 'rgba(201,168,76,0.2)', border: 'none', color: 'var(--gold)', width: '22px', height: '22px', cursor: 'pointer' }}><Minus size={12} /></button>
                          <span style={{ fontSize: '12px' }}>{item.quantity}</span>
                          <button onClick={() => updateQuantity(item.product.id, 1)} style={{ background: 'rgba(201,168,76,0.2)', border: 'none', color: 'var(--gold)', width: '22px', height: '22px', cursor: 'pointer' }}><Plus size={12} /></button>
                        </div>
                      </div>
                      <button onClick={() => removeFromCart(item.product.id)} style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer' }}><Trash2 size={18} /></button>
                    </div>
                  ))}
                </div>

                <div style={{ paddingTop: '20px', borderTop: '1px solid rgba(201,168,76,0.2)', marginTop: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '18px', fontFamily: "'Cinzel', serif", marginBottom: '20px' }}>
                    <span>Total Amount:</span>
                    <span style={{ color: 'var(--gold)' }}>₦{cartTotal.toLocaleString()}</span>
                  </div>
                  <button 
                    onClick={() => { setIsCartOpen(false); setIsCheckoutOpen(true); }}
                    style={{ width: '100%', padding: '16px', background: 'var(--gold)', color: 'var(--dark)', border: 'none', fontSize: '12px', letterSpacing: '2px', textTransform: 'uppercase', cursor: 'pointer', fontWeight: 600 }}
                  >
                    Proceed to Checkout
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* CHECKOUT MODAL */}
      {isCheckoutOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 5000, background: 'rgba(26,21,10,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div style={{ background: 'var(--dark)', border: '1px solid var(--gold)', width: '100%', maxWidth: '520px', padding: '36px', color: 'var(--cream)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
              <h3 style={{ fontFamily: "'Cinzel', serif", fontSize: '20px', color: 'var(--gold)' }}>Delivery & Checkout Details</h3>
              <button onClick={() => setIsCheckoutOpen(false)} style={{ background: 'transparent', border: 'none', color: 'var(--cream)', cursor: 'pointer' }}><X size={24} /></button>
            </div>
            <form onSubmit={handleCheckoutSubmit} style={{ display: 'grid', gap: '16px' }}>
              <input type="text" required value={checkoutCustomer.name} onChange={(e) => setCheckoutCustomer({ ...checkoutCustomer, name: e.target.value })} placeholder="Full Name" style={{ width: '100%', padding: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(201,168,76,0.2)', color: 'var(--cream)' }} />
              <input type="tel" required value={checkoutCustomer.phone} onChange={(e) => setCheckoutCustomer({ ...checkoutCustomer, phone: e.target.value })} placeholder="Phone Number (e.g. 09016598088)" style={{ width: '100%', padding: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(201,168,76,0.2)', color: 'var(--cream)' }} />
              <input type="email" required value={checkoutCustomer.email} onChange={(e) => setCheckoutCustomer({ ...checkoutCustomer, email: e.target.value })} placeholder="Email Address (for invoice & dispatch alerts)" style={{ width: '100%', padding: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(201,168,76,0.2)', color: 'var(--cream)' }} />
              <input type="text" required value={checkoutCustomer.address} onChange={(e) => setCheckoutCustomer({ ...checkoutCustomer, address: e.target.value })} placeholder="Delivery Address (Street & Area)" style={{ width: '100%', padding: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(201,168,76,0.2)', color: 'var(--cream)' }} />
              <button type="submit" style={{ padding: '16px', background: 'var(--gold)', color: 'var(--dark)', border: 'none', fontSize: '11px', letterSpacing: '2px', textTransform: 'uppercase', cursor: 'pointer', fontWeight: 600 }}>
                Place Order Direct ✦
              </button>
            </form>
          </div>
        </div>
      )}

      {/* DEDICATED SERVICES PAGE */}
      {activeTab === 'services' && (
        <section style={{ paddingTop: '140px', minHeight: '100vh', background: 'var(--dark)' }}>
          <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 20px' }}>
            <div style={{ marginBottom: '50px', textAlign: 'center' }}>
              <span className="section-label">✦ Complete Beauty Menu</span>
              <h1 className="section-title light">All Hair, Nail & Glam Services</h1>
              <div className="gold-line center"></div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '28px', marginBottom: '80px' }}>
              {allServices.map((s) => (
                <div key={s.id} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(201,168,76,0.15)', overflow: 'hidden' }}>
                  <MediaCarousel mediaList={s.images || [s.image]} altTitle={s.name} height="240px" />
                  <div style={{ padding: '28px' }}>
                    <h3 style={{ fontFamily: "'Cinzel', serif", fontSize: '18px', color: 'var(--cream)', marginBottom: '10px' }}>{s.name}</h3>
                    <p style={{ fontSize: '13px', lineHeight: 1.7, color: 'rgba(250,245,236,0.5)', fontWeight: 300, marginBottom: '20px' }}>{s.description}</p>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '16px', borderTop: '1px solid rgba(201,168,76,0.1)' }}>
                      <span style={{ fontFamily: "'Cinzel', serif", color: 'var(--gold)', fontSize: '16px', fontWeight: 600 }}>₦{Number(s.price).toLocaleString()}</span>
                      <a href="#booking" onClick={() => setActiveTab('home')} style={{ background: 'var(--gold)', color: 'var(--dark)', textDecoration: 'none', padding: '8px 16px', fontSize: '11px', letterSpacing: '1px', textTransform: 'uppercase', fontWeight: 600 }}>
                        Book Service →
                      </a>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* DEDICATED PRODUCTS STORE PAGE */}
      {activeTab === 'products' && (
        <section style={{ paddingTop: '140px', minHeight: '100vh', background: 'var(--cream)' }}>
          <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 20px' }}>
            <div style={{ marginBottom: '40px', textAlign: 'center' }}>
              <span className="section-label">✦ Online Boutique</span>
              <h1 className="section-title">Luxury Hair & Skin Collection</h1>
              <div className="gold-line center"></div>
            </div>

            {/* Category Filter Pills */}
            <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap', marginBottom: '50px' }}>
              {['All', 'Hair Care', 'Body Care', 'Treatments', 'Oils'].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  style={{
                    fontFamily: 'inherit', fontSize: '11px', letterSpacing: '2px', textTransform: 'uppercase',
                    padding: '12px 28px', border: '1px solid var(--gold)',
                    background: selectedCategory === cat ? 'var(--gold)' : 'transparent',
                    color: selectedCategory === cat ? 'var(--dark)' : 'var(--text-muted)',
                    cursor: 'pointer', transition: 'all 0.3s'
                  }}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Products Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '30px', marginBottom: '80px' }}>
              {filteredProducts.map((p) => (
                <div key={p.id} onClick={() => setSelectedProduct(p)} style={{ background: 'var(--ivory)', border: '1px solid var(--cream-dark)', cursor: 'pointer' }}>
                  <div style={{ position: 'relative' }}>
                    <MediaCarousel mediaList={p.images || [p.image]} altTitle={p.name} height="280px" />
                    {p.tag && (
                      <span style={{ position: 'absolute', top: '16px', right: '16px', zIndex: 6, background: 'var(--gold)', color: 'var(--dark)', fontSize: '9px', letterSpacing: '2px', padding: '4px 10px', textTransform: 'uppercase', fontWeight: 600 }}>
                        {p.tag}
                      </span>
                    )}
                  </div>
                  <div style={{ padding: '24px' }}>
                    <h4 style={{ fontFamily: "'Cinzel', serif", fontSize: '17px', color: 'var(--dark)', marginBottom: '8px' }}>{p.name}</h4>
                    <p style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.6, fontWeight: 300, marginBottom: '20px' }}>{p.description}</p>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontFamily: "'Cinzel', serif", fontSize: '18px', color: 'var(--gold)', fontWeight: 700 }}>₦{Number(p.price).toLocaleString()}</span>
                      <button 
                        onClick={(e) => addToCart(p, e)}
                        style={{ background: 'var(--dark)', color: 'var(--cream)', border: 'none', padding: '10px 18px', fontSize: '10px', letterSpacing: '2px', textTransform: 'uppercase', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
                      >
                        <ShoppingCart size={14} /> Add to Cart
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* HOME PAGE */}
      {activeTab === 'home' && (
        <>
          {/* HERO */}
          <section id="hero" style={{ height: '100vh', minHeight: '700px', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--dark)', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 80% 60% at 70% 40%, rgba(201,168,76,0.14) 0%, transparent 60%), linear-gradient(135deg, #1A150A 0%, #2D2415 50%, #1A150A 100%)' }} />
            <div style={{ position: 'relative', zIndex: 2, textAlign: 'center', maxWidth: '800px', padding: '0 20px' }}>
              <p style={{ fontSize: '11px', letterSpacing: '6px', textTransform: 'uppercase', color: 'var(--gold)', marginBottom: '24px' }}>✦ Lagos, Nigeria's Premier Beauty Studio ✦</p>
              <h1 style={{ fontFamily: "'Cinzel', serif", fontSize: 'clamp(52px, 9vw, 96px)', fontWeight: 700, color: 'var(--cream)', lineHeight: 0.95, marginBottom: '16px' }}>
                SISCO <br /><span style={{ color: 'var(--gold)' }}>BEAUTY</span>
              </h1>
              <p style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 'clamp(24px, 4vw, 42px)', fontStyle: 'italic', color: 'var(--cream-dark)', letterSpacing: '6px', marginBottom: '32px' }}>Where Luxury Meets You</p>
              <div style={{ display: 'flex', gap: '18px', justifyContent: 'center', flexWrap: 'wrap' }}>
                <a href="#booking" className="btn-primary"><span>Book a Session</span></a>
                <button onClick={() => setActiveTab('products')} className="btn-outline">Shop Products Store</button>
              </div>
            </div>
          </section>

          {/* FEATURED SERVICES */}
          <section id="services" style={{ background: 'var(--dark)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', maxWidth: '1200px', margin: '0 auto 50px' }}>
              <div>
                <span className="section-label">✦ Handpicked Transformations</span>
                <h2 className="section-title light">Featured Services</h2>
                <div className="gold-line" style={{ marginBottom: 0 }}></div>
              </div>
              <button 
                onClick={() => setActiveTab('services')}
                style={{ background: 'transparent', border: 'none', color: 'var(--gold)', fontSize: '11px', letterSpacing: '2px', textTransform: 'uppercase', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                View All Services <ArrowRight size={16} />
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '24px', maxWidth: '1200px', margin: '0 auto' }}>
              {featuredServices.map((s) => (
                <div key={s.id} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(201,168,76,0.15)', overflow: 'hidden' }}>
                  <MediaCarousel mediaList={s.images || [s.image]} altTitle={s.name} height="220px" />
                  <div style={{ padding: '28px' }}>
                    <h3 style={{ fontFamily: "'Cinzel', serif", fontSize: '18px', color: 'var(--cream)', marginBottom: '10px' }}>{s.name}</h3>
                    <p style={{ fontSize: '13px', lineHeight: 1.7, color: 'rgba(250,245,236,0.5)', fontWeight: 300, marginBottom: '20px' }}>{s.description}</p>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '16px', borderTop: '1px solid rgba(201,168,76,0.1)' }}>
                      <span style={{ fontFamily: "'Cinzel', serif", color: 'var(--gold)', fontSize: '16px', fontWeight: 600 }}>₦{Number(s.price).toLocaleString()}</span>
                      <a href="#booking" style={{ background: 'var(--gold)', color: 'var(--dark)', textDecoration: 'none', padding: '8px 16px', fontSize: '11px', letterSpacing: '1px', textTransform: 'uppercase', fontWeight: 600 }}>
                        Book Now →
                      </a>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* FEATURED PRODUCTS */}
          <section id="products" style={{ background: 'var(--cream)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', maxWidth: '1200px', margin: '0 auto 50px' }}>
              <div>
                <span className="section-label">✦ Luxury Essentials</span>
                <h2 className="section-title">Featured Products</h2>
                <div className="gold-line" style={{ marginBottom: 0 }}></div>
              </div>
              <button 
                onClick={() => setActiveTab('products')}
                style={{ background: 'transparent', border: 'none', color: 'var(--dark)', fontSize: '11px', letterSpacing: '2px', textTransform: 'uppercase', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}
              >
                View Full Store <ArrowRight size={16} />
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '24px', maxWidth: '1200px', margin: '0 auto' }}>
              {featuredProducts.map((p) => (
                <div key={p.id} onClick={() => setSelectedProduct(p)} style={{ background: 'var(--ivory)', border: '1px solid var(--cream-dark)', cursor: 'pointer' }}>
                  <div style={{ position: 'relative' }}>
                    <MediaCarousel mediaList={p.images || [p.image]} altTitle={p.name} height="260px" />
                    {p.tag && (
                      <span style={{ position: 'absolute', top: '16px', right: '16px', zIndex: 6, background: 'var(--gold)', color: 'var(--dark)', fontSize: '9px', letterSpacing: '2px', padding: '4px 10px', textTransform: 'uppercase', fontWeight: 600 }}>
                        {p.tag}
                      </span>
                    )}
                  </div>
                  <div style={{ padding: '24px' }}>
                    <h4 style={{ fontFamily: "'Cinzel', serif", fontSize: '16px', color: 'var(--dark)', marginBottom: '8px' }}>{p.name}</h4>
                    <p style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.6, fontWeight: 300, marginBottom: '20px' }}>{p.description}</p>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontFamily: "'Cinzel', serif", fontSize: '16px', color: 'var(--gold)', fontWeight: 600 }}>₦{Number(p.price).toLocaleString()}</span>
                      <button 
                        onClick={(e) => addToCart(p, e)}
                        style={{ background: 'var(--dark)', color: 'var(--cream)', border: 'none', padding: '10px 18px', fontSize: '10px', letterSpacing: '2px', textTransform: 'uppercase', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
                      >
                        <ShoppingCart size={14} /> Add to Cart
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* CLIENT REVIEWS */}
          <section id="reviews" style={{ background: 'var(--dark)', color: 'var(--cream)', padding: '100px 20px' }}>
            <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '50px' }}>
                <div>
                  <span className="section-label">✦ Client Testimonials</span>
                  <h2 className="section-title light">What Our Clients Say</h2>
                  <div className="gold-line" style={{ marginBottom: 0 }}></div>
                </div>
                <button 
                  onClick={() => setIsReviewModalOpen(true)}
                  style={{ background: 'var(--gold)', color: 'var(--dark)', border: 'none', padding: '12px 24px', fontSize: '11px', letterSpacing: '2px', textTransform: 'uppercase', cursor: 'pointer', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}
                >
                  <MessageSquare size={16} /> Leave a Review
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '24px' }}>
                {publicReviews.map((rev) => (
                  <div key={rev.id} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(201,168,76,0.2)', padding: '28px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                    <div>
                      <div style={{ display: 'flex', gap: '4px', marginBottom: '16px' }}>
                        {[...Array(rev.rating)].map((_, i) => (
                          <Star key={i} size={16} fill="var(--gold)" color="var(--gold)" />
                        ))}
                      </div>
                      <p style={{ fontSize: '14px', lineHeight: 1.7, color: 'rgba(250,245,236,0.8)', fontStyle: 'italic', marginBottom: '20px' }}>
                        "{rev.comment}"
                      </p>
                    </div>
                    <div style={{ paddingTop: '16px', borderTop: '1px solid rgba(201,168,76,0.1)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontFamily: "'Cinzel', serif", color: 'var(--cream)', fontWeight: 600, fontSize: '14px' }}>{rev.customer_name}</span>
                      <span style={{ fontSize: '11px', color: 'var(--gold)', textTransform: 'uppercase', letterSpacing: '1px' }}>{rev.service_or_product}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* BOOKING SECTION */}
          <section id="booking" style={{ background: 'linear-gradient(135deg, var(--cream-dark) 0%, var(--cream) 100%)' }}>
            <div style={{ maxWidth: '760px', margin: '0 auto' }}>
              <div style={{ textAlign: 'center', marginBottom: '40px' }}>
                <span className="section-label">✦ Reserve Your Spot</span>
                <h2 className="section-title">Book an Appointment</h2>
                <div className="gold-line center"></div>
              </div>

              {bookingSuccess ? (
                <div style={{ background: 'var(--ivory)', padding: '40px', textAlign: 'center', border: '1px solid var(--gold)' }}>
                  <Sparkles size={48} color="var(--gold)" style={{ margin: '0 auto 16px' }} />
                  <h3 style={{ fontFamily: "'Cinzel', serif", fontSize: '22px', color: 'var(--dark)', marginBottom: '8px' }}>Appointment Requested!</h3>
                  <div style={{ fontFamily: "'Cinzel', serif", fontSize: '18px', color: 'var(--gold)', fontWeight: 700, marginBottom: '16px' }}>Reference Code: {lastBookingCode}</div>
                  <p style={{ fontSize: '14px', color: 'var(--text-muted)', marginBottom: '24px' }}>Thank you! A confirmation email has been dispatched to your inbox.</p>
                  <button onClick={() => setBookingSuccess(false)} className="btn-primary"><span>Book Another Session</span></button>
                </div>
              ) : (
                <form onSubmit={handleBookingSubmit} style={{ display: 'grid', gap: '20px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                    <input type="text" required value={booking.firstName} onChange={(e) => setBooking({ ...booking, firstName: e.target.value })} placeholder="First Name" style={{ width: '100%', padding: '14px', background: 'var(--ivory)', border: '1px solid var(--cream-dark)' }} />
                    <input type="text" required value={booking.lastName} onChange={(e) => setBooking({ ...booking, lastName: e.target.value })} placeholder="Last Name" style={{ width: '100%', padding: '14px', background: 'var(--ivory)', border: '1px solid var(--cream-dark)' }} />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                    <input type="tel" required value={booking.phone} onChange={(e) => setBooking({ ...booking, phone: e.target.value })} placeholder="Phone Number" style={{ width: '100%', padding: '14px', background: 'var(--ivory)', border: '1px solid var(--cream-dark)' }} />
                    <input type="email" required value={booking.email} onChange={(e) => setBooking({ ...booking, email: e.target.value })} placeholder="Email Address (for confirmation email)" style={{ width: '100%', padding: '14px', background: 'var(--ivory)', border: '1px solid var(--cream-dark)' }} />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                    <select value={booking.serviceName} onChange={(e) => setBooking({ ...booking, serviceName: e.target.value })} style={{ width: '100%', padding: '14px', background: 'var(--ivory)', border: '1px solid var(--cream-dark)' }}>
                      {allServices.map((s) => (
                        <option key={s.id} value={s.name}>{s.name} (₦{Number(s.price).toLocaleString()})</option>
                      ))}
                    </select>
                    <input type="date" required value={booking.preferredDate} onChange={(e) => setBooking({ ...booking, preferredDate: e.target.value })} style={{ width: '100%', padding: '14px', background: 'var(--ivory)', border: '1px solid var(--cream-dark)' }} />
                  </div>
                  <button type="submit" style={{ width: '100%', padding: '18px', background: 'var(--dark)', color: 'var(--cream)', border: 'none', fontSize: '12px', letterSpacing: '3px', textTransform: 'uppercase', cursor: 'pointer' }}>
                    Confirm Booking Request ✦
                  </button>
                </form>
              )}
            </div>
          </section>

          {/* CONTACT */}
          <section id="contact" style={{ background: 'var(--dark)', color: 'var(--cream)' }}>
            <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '60px' }}>
              <div>
                <span className="section-label">✦ Get In Touch</span>
                <h2 className="section-title light">Contact Us</h2>
                <div className="gold-line"></div>
                <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
                  <Phone color="var(--gold)" size={24} />
                  <div>
                    <div style={{ fontSize: '10px', color: 'var(--gold)', textTransform: 'uppercase' }}>Phone / WhatsApp</div>
                    <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: '20px' }}>09016598088</div>
                  </div>
                </div>
              </div>
              <div>
                <form onSubmit={handleContactSubmit} style={{ display: 'grid', gap: '16px' }}>
                  <input type="text" required value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} placeholder="Full Name" style={{ width: '100%', padding: '14px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(201,168,76,0.2)', color: 'var(--cream)' }} />
                  <input type="text" required value={contact.contact} onChange={(e) => setContact({ ...contact, contact: e.target.value })} placeholder="Contact Details" style={{ width: '100%', padding: '14px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(201,168,76,0.2)', color: 'var(--cream)' }} />
                  <textarea rows={4} required value={contact.message} onChange={(e) => setContact({ ...contact, message: e.target.value })} placeholder="Your message..." style={{ width: '100%', padding: '14px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(201,168,76,0.2)', color: 'var(--cream)' }} />
                  <button type="submit" style={{ padding: '16px', background: 'var(--gold)', color: 'var(--dark)', border: 'none', fontSize: '11px', letterSpacing: '2.5px', textTransform: 'uppercase', cursor: 'pointer', fontWeight: 600 }}>Send Message ✦</button>
                </form>
              </div>
            </div>
          </section>
        </>
      )}

      {/* EXECUTIVE ADMIN PORTAL WITH STAFF PROFILES & EMAIL DISPATCHER */}
      {activeTab === 'admin' && (
        <section style={{ minHeight: '100vh', background: 'var(--dark)', color: 'var(--cream)', paddingTop: '120px', paddingBottom: '80px' }}>
          <div style={{ maxWidth: '1240px', margin: '0 auto', padding: '0 20px' }}>
            {!adminToken ? (
              <div style={{ maxWidth: '420px', margin: '60px auto', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(201,168,76,0.3)', padding: '40px' }}>
                <div style={{ textAlign: 'center', marginBottom: '24px' }}>
                  <ShieldCheck size={42} color="var(--gold)" style={{ marginBottom: '12px' }} />
                  <h2 style={{ fontFamily: "'Cinzel', serif", fontSize: '22px', color: 'var(--cream)' }}>Executive Portal Login</h2>
                </div>
                <form onSubmit={handleLogin} style={{ display: 'grid', gap: '16px' }}>
                  <input type="email" required value={loginCreds.email} onChange={(e) => setLoginCreds({ ...loginCreds, email: e.target.value })} placeholder="admin@siscobeauty.com" style={{ width: '100%', padding: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(201,168,76,0.2)', color: 'var(--cream)' }} />
                  <input type="password" required value={loginCreds.password} onChange={(e) => setLoginCreds({ ...loginCreds, password: e.target.value })} placeholder="AdminSisco2025!" style={{ width: '100%', padding: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(201,168,76,0.2)', color: 'var(--cream)' }} />
                  <button type="submit" style={{ padding: '14px', background: 'var(--gold)', color: 'var(--dark)', border: 'none', fontSize: '11px', letterSpacing: '2px', textTransform: 'uppercase', cursor: 'pointer', fontWeight: 600 }}>Sign In</button>
                </form>
              </div>
            ) : (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px', paddingBottom: '20px', borderBottom: '1px solid rgba(201,168,76,0.2)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <div style={{ width: '54px', height: '54px', borderRadius: '50%', overflow: 'hidden', border: '1px solid var(--gold)' }}>
                      <img src={adminUser?.avatar || 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=300&q=80'} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </div>
                    <div>
                      <span style={{ fontSize: '10px', letterSpacing: '3px', textTransform: 'uppercase', color: 'var(--gold)' }}>✦ Executive Management Hub | Code: {adminUser?.staff_code || 'STF-1001'}</span>
                      <h2 style={{ fontFamily: "'Cinzel', serif", fontSize: '26px', color: 'var(--cream)' }}>{adminUser?.name} ({adminUser?.role})</h2>
                    </div>
                  </div>
                  <button onClick={handleLogout} style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'transparent', border: '1px solid rgba(201,168,76,0.4)', color: 'var(--gold)', padding: '10px 20px', cursor: 'pointer', fontSize: '11px', textTransform: 'uppercase' }}>
                    <LogOut size={16} /> Logout
                  </button>
                </div>

                {/* Dashboard Nav Tabs */}
                <div style={{ display: 'flex', gap: '12px', marginBottom: '36px', borderBottom: '1px solid rgba(201,168,76,0.1)', paddingBottom: '16px', flexWrap: 'wrap' }}>
                  {[
                    { key: 'analytics', label: 'Analytics Dashboard' },
                    { key: 'profile', label: 'My Profile & Staff ID' },
                    { key: 'emails', label: `Email Dispatch Logs (${adminEmailLogs.length})` },
                    { key: 'reviews', label: `Reviews (${adminReviewsList.length})` },
                    { key: 'bookings', label: `Appointments (${adminBookings.length})` },
                    { key: 'orders', label: `E-Commerce Orders (${adminOrders.length})` },
                    { key: 'services', label: 'Services Manager' },
                    { key: 'products', label: 'Products Manager' },
                    { key: 'featured', label: 'Home Page Manager' },
                    { key: 'staff', label: 'Staff Users' }
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      onClick={() => setAdminView(tab.key as any)}
                      style={{
                        background: adminView === tab.key ? 'var(--gold)' : 'transparent',
                        color: adminView === tab.key ? 'var(--dark)' : 'var(--cream)',
                        border: '1px solid var(--gold)', padding: '10px 18px', fontSize: '11px', letterSpacing: '1px', textTransform: 'uppercase', cursor: 'pointer', fontWeight: 600
                      }}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* TAB: MY PROFILE */}
                {adminView === 'profile' && (
                  <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(201,168,76,0.2)', padding: '36px', maxWidth: '640px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '20px', marginBottom: '28px', paddingBottom: '20px', borderBottom: '1px solid rgba(201,168,76,0.1)' }}>
                      <div style={{ width: '80px', height: '80px', borderRadius: '50%', overflow: 'hidden', border: '2px solid var(--gold)' }}>
                        <img src={profileForm.avatar || adminUser?.avatar} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      </div>
                      <div>
                        <span style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--gold)', letterSpacing: '2px' }}>Unique Staff Code</span>
                        <div style={{ fontFamily: "'Cinzel', serif", fontSize: '24px', color: 'var(--cream)', fontWeight: 700 }}>{adminUser?.staff_code || 'STF-1001'}</div>
                        <div style={{ fontSize: '12px', color: 'rgba(250,245,236,0.5)' }}>Role: {adminUser?.role?.toUpperCase()}</div>
                      </div>
                    </div>

                    {profileSaveSuccess && (
                      <div style={{ background: 'rgba(201,168,76,0.15)', border: '1px solid var(--gold)', color: 'var(--gold)', padding: '12px', marginBottom: '20px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <CheckCircle size={18} /> Staff Profile updated successfully!
                      </div>
                    )}

                    <form onSubmit={handleProfileUpdate} style={{ display: 'grid', gap: '16px' }}>
                      <div>
                        <label style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--gold)', letterSpacing: '1px', display: 'block', marginBottom: '6px' }}>Full Name:</label>
                        <input type="text" required value={profileForm.name} onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} style={{ width: '100%', padding: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(201,168,76,0.2)', color: 'var(--cream)' }} />
                      </div>

                      <div>
                        <label style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--gold)', letterSpacing: '1px', display: 'block', marginBottom: '6px' }}>Email Address (read-only):</label>
                        <input type="email" disabled value={adminUser?.email || ''} style={{ width: '100%', padding: '12px', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.1)', color: 'rgba(250,245,236,0.4)', cursor: 'not-allowed' }} />
                      </div>

                      <div>
                        <label style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--gold)', letterSpacing: '1px', display: 'block', marginBottom: '6px' }}>Phone Number:</label>
                        <input type="tel" value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} style={{ width: '100%', padding: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(201,168,76,0.2)', color: 'var(--cream)' }} />
                      </div>

                      <div>
                        <label style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--gold)', letterSpacing: '1px', display: 'block', marginBottom: '6px' }}>Profile Photo Avatar URL:</label>
                        <input type="url" value={profileForm.avatar} onChange={(e) => setProfileForm({ ...profileForm, avatar: e.target.value })} placeholder="https://..." style={{ width: '100%', padding: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(201,168,76,0.2)', color: 'var(--cream)' }} />
                      </div>

                      <div>
                        <label style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--gold)', letterSpacing: '1px', display: 'block', marginBottom: '6px' }}>New Password (leave blank to keep current password):</label>
                        <input type="password" value={profileForm.password} onChange={(e) => setProfileForm({ ...profileForm, password: e.target.value })} placeholder="••••••••" style={{ width: '100%', padding: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(201,168,76,0.2)', color: 'var(--cream)' }} />
                      </div>

                      <button type="submit" style={{ padding: '14px', background: 'var(--gold)', color: 'var(--dark)', border: 'none', fontSize: '11px', letterSpacing: '2px', textTransform: 'uppercase', cursor: 'pointer', fontWeight: 600, marginTop: '10px' }}>
                        Save Profile Updates ✦
                      </button>
                    </form>
                  </div>
                )}

                {/* TAB: EMAIL DISPATCH LOGS */}
                {adminView === 'emails' && (
                  <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(201,168,76,0.2)', padding: '32px' }}>
                    <h3 style={{ fontFamily: "'Cinzel', serif", fontSize: '20px', color: 'var(--gold)', marginBottom: '20px' }}>Automated Customer Email Dispatch Logs</h3>
                    <div style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
                        <thead>
                          <tr style={{ borderBottom: '1px solid rgba(201,168,76,0.3)', color: 'var(--gold)', fontSize: '11px', textTransform: 'uppercase' }}>
                            <th style={{ padding: '12px' }}>Recipient</th>
                            <th style={{ padding: '12px' }}>Reference Code</th>
                            <th style={{ padding: '12px' }}>Subject</th>
                            <th style={{ padding: '12px' }}>Type & Status</th>
                            <th style={{ padding: '12px' }}>Sent Date</th>
                          </tr>
                        </thead>
                        <tbody>
                          {adminEmailLogs.map((log) => (
                            <tr key={log.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                              <td style={{ padding: '14px 12px' }}>
                                <strong>{log.recipient_name || 'Client'}</strong><br />
                                <span style={{ fontSize: '11px', color: 'rgba(250,245,236,0.4)' }}>{log.recipient_email}</span>
                              </td>
                              <td style={{ padding: '14px 12px', color: 'var(--gold)', fontFamily: "'Cinzel', serif" }}>{log.reference_code || 'N/A'}</td>
                              <td style={{ padding: '14px 12px' }}>{log.subject}</td>
                              <td style={{ padding: '14px 12px' }}>
                                <span style={{ background: 'rgba(201,168,76,0.15)', color: 'var(--gold)', padding: '4px 8px', fontSize: '10px', textTransform: 'uppercase' }}>{log.type} ({log.status})</span>
                              </td>
                              <td style={{ padding: '14px 12px', fontSize: '11px', color: 'rgba(250,245,236,0.5)' }}>{new Date(log.created_at).toLocaleString()}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* ANALYTICS */}
                {adminView === 'analytics' && analytics && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px' }}>
                    <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(201,168,76,0.3)', padding: '24px' }}>
                      <div style={{ fontSize: '11px', letterSpacing: '2px', color: 'rgba(250,245,236,0.5)', textTransform: 'uppercase' }}>Total E-Commerce Revenue</div>
                      <div style={{ fontFamily: "'Cinzel', serif", fontSize: '36px', color: 'var(--gold)', marginTop: '8px' }}>₦{analytics.totalRevenue.toLocaleString()}</div>
                    </div>
                    <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(201,168,76,0.3)', padding: '24px' }}>
                      <div style={{ fontSize: '11px', letterSpacing: '2px', color: 'rgba(250,245,236,0.5)', textTransform: 'uppercase' }}>Total Product Orders</div>
                      <div style={{ fontFamily: "'Cinzel', serif", fontSize: '36px', color: 'var(--cream)', marginTop: '8px' }}>{analytics.totalOrders}</div>
                    </div>
                    <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(201,168,76,0.3)', padding: '24px' }}>
                      <div style={{ fontSize: '11px', letterSpacing: '2px', color: 'rgba(250,245,236,0.5)', textTransform: 'uppercase' }}>Total Appointments</div>
                      <div style={{ fontFamily: "'Cinzel', serif", fontSize: '36px', color: 'var(--gold)', marginTop: '8px' }}>{analytics.totalBookings}</div>
                    </div>
                    <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(201,168,76,0.3)', padding: '24px' }}>
                      <div style={{ fontSize: '11px', letterSpacing: '2px', color: 'rgba(250,245,236,0.5)', textTransform: 'uppercase' }}>Emails Dispatched</div>
                      <div style={{ fontFamily: "'Cinzel', serif", fontSize: '36px', color: '#38bdf8', marginTop: '8px' }}>{analytics.totalEmailsSent || 0}</div>
                    </div>
                  </div>
                )}

                {/* REVIEWS MANAGER */}
                {adminView === 'reviews' && (
                  <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(201,168,76,0.2)', padding: '32px' }}>
                    <h3 style={{ fontFamily: "'Cinzel', serif", fontSize: '20px', color: 'var(--gold)', marginBottom: '20px' }}>Customer Reviews & Moderation</h3>
                    <div style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
                        <thead>
                          <tr style={{ borderBottom: '1px solid rgba(201,168,76,0.3)', color: 'var(--gold)', fontSize: '11px', textTransform: 'uppercase' }}>
                            <th style={{ padding: '12px' }}>Customer Name</th>
                            <th style={{ padding: '12px' }}>Rating & Category</th>
                            <th style={{ padding: '12px' }}>Comment</th>
                            <th style={{ padding: '12px' }}>Approval Status</th>
                            <th style={{ padding: '12px' }}>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {adminReviewsList.map((r) => (
                            <tr key={r.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                              <td style={{ padding: '14px 12px', fontWeight: 600 }}>{r.customer_name}</td>
                              <td style={{ padding: '14px 12px' }}>
                                <div style={{ color: 'var(--gold)' }}>{'★'.repeat(r.rating)}</div>
                                <div style={{ fontSize: '11px', color: 'rgba(250,245,236,0.4)' }}>{r.service_or_product}</div>
                              </td>
                              <td style={{ padding: '14px 12px', maxWidth: '300px', fontStyle: 'italic' }}>"{r.comment}"</td>
                              <td style={{ padding: '14px 12px' }}>
                                <button 
                                  onClick={() => toggleReviewApproval(r.id, r.is_approved)}
                                  style={{ padding: '6px 14px', background: r.is_approved ? 'var(--gold)' : 'transparent', color: r.is_approved ? 'var(--dark)' : 'var(--cream)', border: '1px solid var(--gold)', fontSize: '11px', textTransform: 'uppercase', cursor: 'pointer' }}
                                >
                                  {r.is_approved ? 'Published on Home' : 'Hidden / Unpublished'}
                                </button>
                              </td>
                              <td style={{ padding: '14px 12px' }}>
                                <button onClick={() => handleDeleteReview(r.id)} style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer' }}><Trash2 size={16} /></button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* BOOKINGS */}
                {adminView === 'bookings' && (
                  <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(201,168,76,0.2)', padding: '32px' }}>
                    <h3 style={{ fontFamily: "'Cinzel', serif", fontSize: '20px', color: 'var(--gold)', marginBottom: '20px' }}>Appointment Requests & Schedule</h3>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
                      <thead>
                        <tr style={{ borderBottom: '1px solid rgba(201,168,76,0.3)', color: 'var(--gold)', fontSize: '11px', textTransform: 'uppercase' }}>
                          <th style={{ padding: '12px' }}>Booking Code</th>
                          <th style={{ padding: '12px' }}>Client</th>
                          <th style={{ padding: '12px' }}>Service</th>
                          <th style={{ padding: '12px' }}>Date</th>
                          <th style={{ padding: '12px' }}>Status</th>
                          <th style={{ padding: '12px' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {adminBookings.map((b) => (
                          <tr key={b.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                            <td style={{ padding: '14px 12px', color: 'var(--gold)', fontFamily: "'Cinzel', serif", fontWeight: 700 }}>{b.booking_code || `BK-${b.id}`}</td>
                            <td style={{ padding: '14px 12px' }}>{b.first_name} {b.last_name}<br /><span style={{ fontSize: '11px', color: 'rgba(250,245,236,0.4)' }}>{b.email} | {b.phone}</span></td>
                            <td style={{ padding: '14px 12px', color: 'var(--cream)' }}>{b.service_name}</td>
                            <td style={{ padding: '14px 12px' }}>{b.preferred_date}</td>
                            <td style={{ padding: '14px 12px' }}>
                              <select value={b.status} onChange={(e) => updateBookingStatus(b.id, e.target.value)} style={{ padding: '6px', background: 'var(--dark)', border: '1px solid var(--gold)', color: 'var(--cream)' }}>
                                <option value="Pending">Pending</option>
                                <option value="Confirmed">Confirmed</option>
                                <option value="Completed">Completed</option>
                                <option value="Cancelled">Cancelled</option>
                              </select>
                            </td>
                            <td style={{ padding: '14px 12px' }}><button onClick={() => handleDeleteBooking(b.id)} style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer' }}><Trash2 size={16} /></button></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* ORDERS */}
                {adminView === 'orders' && (
                  <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(201,168,76,0.2)', padding: '32px' }}>
                    <h3 style={{ fontFamily: "'Cinzel', serif", fontSize: '20px', color: 'var(--gold)', marginBottom: '20px' }}>E-Commerce Orders & Delivery Dispatch</h3>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
                      <thead>
                        <tr style={{ borderBottom: '1px solid rgba(201,168,76,0.3)', color: 'var(--gold)', fontSize: '11px', textTransform: 'uppercase' }}>
                          <th style={{ padding: '12px' }}>Order Code</th>
                          <th style={{ padding: '12px' }}>Customer</th>
                          <th style={{ padding: '12px' }}>Items</th>
                          <th style={{ padding: '12px' }}>Total</th>
                          <th style={{ padding: '12px' }}>Status</th>
                          <th style={{ padding: '12px' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {adminOrders.map((o) => (
                          <tr key={o.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                            <td style={{ padding: '14px 12px', color: 'var(--gold)', fontFamily: "'Cinzel', serif", fontWeight: 700 }}>{o.order_code || `ORD-${o.id}`}</td>
                            <td style={{ padding: '14px 12px' }}>{o.customer_name}<br /><span style={{ fontSize: '11px', color: 'rgba(250,245,236,0.4)' }}>{o.phone} | {o.email}</span></td>
                            <td style={{ padding: '14px 12px' }}>{o.items.map((i: any) => `${i.product.name} (x${i.quantity})`).join(', ')}</td>
                            <td style={{ padding: '14px 12px', color: 'var(--gold)' }}>₦{o.total_amount.toLocaleString()}</td>
                            <td style={{ padding: '14px 12px' }}>
                              <select value={o.status} onChange={(e) => updateOrderStatus(o.id, e.target.value, o.payment_status)} style={{ padding: '6px', background: 'var(--dark)', border: '1px solid var(--gold)', color: 'var(--cream)' }}>
                                <option value="Pending">Pending</option>
                                <option value="Processing">Processing</option>
                                <option value="Dispatched">Dispatched</option>
                                <option value="Delivered">Delivered</option>
                                <option value="Cancelled">Cancelled</option>
                              </select>
                            </td>
                            <td style={{ padding: '14px 12px' }}><button onClick={() => handleDeleteOrder(o.id)} style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer' }}><Trash2 size={16} /></button></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* SERVICES MANAGER */}
                {adminView === 'services' && (
                  <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(201,168,76,0.2)', padding: '32px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                      <h3 style={{ fontFamily: "'Cinzel', serif", fontSize: '20px', color: 'var(--gold)' }}>Services Catalog ({adminServicesList.length})</h3>
                      <button onClick={() => setIsNewServiceModalOpen(true)} style={{ padding: '10px 18px', background: 'var(--gold)', color: 'var(--dark)', border: 'none', fontSize: '11px', textTransform: 'uppercase', cursor: 'pointer', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Plus size={16} /> Add New Service
                      </button>
                    </div>

                    <div style={{ display: 'grid', gap: '16px' }}>
                      {adminServicesList.map((s) => (
                        <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.03)', padding: '16px', border: '1px solid rgba(201,168,76,0.1)' }}>
                          <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                            <div style={{ width: '60px', height: '60px', borderRadius: '4px', overflow: 'hidden' }}>
                              <img src={s.images?.[0] || s.image} alt={s.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            </div>
                            <div>
                              <strong>{s.name}</strong> — <span style={{ color: 'var(--gold)' }}>₦{s.price.toLocaleString()}</span>
                              <div style={{ fontSize: '12px', color: 'rgba(250,245,236,0.5)', marginTop: '4px' }}>
                                Category: {s.category} | Media attached: <strong>{s.images?.length || 1} file(s)</strong>
                              </div>
                            </div>
                          </div>
                          <button onClick={() => handleDeleteService(s.id)} style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer' }}><Trash2 size={18} /></button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* PRODUCTS MANAGER */}
                {adminView === 'products' && (
                  <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(201,168,76,0.2)', padding: '32px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                      <h3 style={{ fontFamily: "'Cinzel', serif", fontSize: '20px', color: 'var(--gold)' }}>Products Catalog ({adminProductsList.length})</h3>
                      <button onClick={() => setIsNewProductModalOpen(true)} style={{ padding: '10px 18px', background: 'var(--gold)', color: 'var(--dark)', border: 'none', fontSize: '11px', textTransform: 'uppercase', cursor: 'pointer', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Plus size={16} /> Add New Product
                      </button>
                    </div>

                    <div style={{ display: 'grid', gap: '16px' }}>
                      {adminProductsList.map((p) => (
                        <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.03)', padding: '16px', border: '1px solid rgba(201,168,76,0.1)' }}>
                          <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                            <div style={{ width: '60px', height: '60px', borderRadius: '4px', overflow: 'hidden' }}>
                              <img src={p.images?.[0] || p.image} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            </div>
                            <div>
                              <strong>{p.name}</strong> — <span style={{ color: 'var(--gold)' }}>₦{p.price.toLocaleString()}</span>
                              <div style={{ fontSize: '12px', color: 'rgba(250,245,236,0.5)', marginTop: '4px' }}>
                                Category: {p.category} | Media attached: <strong>{p.images?.length || 1} file(s)</strong>
                              </div>
                            </div>
                          </div>
                          <button onClick={() => handleDeleteProduct(p.id)} style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer' }}><Trash2 size={18} /></button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* FEATURED MANAGING TAB */}
                {adminView === 'featured' && (
                  <div style={{ display: 'grid', gap: '40px' }}>
                    <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(201,168,76,0.2)', padding: '32px' }}>
                      <h3 style={{ fontFamily: "'Cinzel', serif", fontSize: '20px', color: 'var(--gold)', marginBottom: '16px' }}>Featured Services on Home Page</h3>
                      <div style={{ display: 'grid', gap: '12px' }}>
                        {adminServicesList.map((s) => (
                          <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.03)', padding: '16px', border: '1px solid rgba(201,168,76,0.1)' }}>
                            <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                              <img src={s.images?.[0] || s.image} alt={s.name} style={{ width: '48px', height: '48px', objectFit: 'cover' }} />
                              <div><strong>{s.name}</strong> (₦{s.price.toLocaleString()})</div>
                            </div>
                            <button onClick={() => toggleFeaturedService(s.id, s.is_featured)} style={{ padding: '8px 16px', background: s.is_featured ? 'var(--gold)' : 'transparent', color: s.is_featured ? 'var(--dark)' : 'var(--cream)', border: '1px solid var(--gold)', fontSize: '11px', textTransform: 'uppercase', cursor: 'pointer' }}>
                              {s.is_featured ? 'Featured on Home' : 'Show on Home'}
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(201,168,76,0.2)', padding: '32px' }}>
                      <h3 style={{ fontFamily: "'Cinzel', serif", fontSize: '20px', color: 'var(--gold)', marginBottom: '16px' }}>Featured Products on Home Page</h3>
                      <div style={{ display: 'grid', gap: '12px' }}>
                        {adminProductsList.map((p) => (
                          <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.03)', padding: '16px', border: '1px solid rgba(201,168,76,0.1)' }}>
                            <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                              <img src={p.images?.[0] || p.image} alt={p.name} style={{ width: '48px', height: '48px', objectFit: 'cover' }} />
                              <div><strong>{p.name}</strong> (₦{p.price.toLocaleString()})</div>
                            </div>
                            <button onClick={() => toggleFeaturedProduct(p.id, p.is_featured)} style={{ padding: '8px 16px', background: p.is_featured ? 'var(--gold)' : 'transparent', color: p.is_featured ? 'var(--dark)' : 'var(--cream)', border: '1px solid var(--gold)', fontSize: '11px', textTransform: 'uppercase', cursor: 'pointer' }}>
                              {p.is_featured ? 'Featured on Home' : 'Show on Home'}
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* STAFF */}
                {adminView === 'staff' && (
                  <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(201,168,76,0.2)', padding: '32px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                      <h3 style={{ fontFamily: "'Cinzel', serif", fontSize: '20px', color: 'var(--gold)' }}>Staff & Admin Directory</h3>
                      <button onClick={() => setIsStaffModalOpen(true)} style={{ padding: '10px 18px', background: 'var(--gold)', color: 'var(--dark)', border: 'none', fontSize: '11px', textTransform: 'uppercase', cursor: 'pointer', fontWeight: 600 }}>
                        Add New Staff User
                      </button>
                    </div>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
                      <thead>
                        <tr style={{ borderBottom: '1px solid rgba(201,168,76,0.3)', color: 'var(--gold)', fontSize: '11px', textTransform: 'uppercase' }}>
                          <th style={{ padding: '12px' }}>Staff Code</th>
                          <th style={{ padding: '12px' }}>Name</th>
                          <th style={{ padding: '12px' }}>Email</th>
                          <th style={{ padding: '12px' }}>Role</th>
                          <th style={{ padding: '12px' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {adminStaff.map((u) => (
                          <tr key={u.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                            <td style={{ padding: '14px 12px', color: 'var(--gold)', fontFamily: "'Cinzel', serif", fontWeight: 700 }}>{u.staff_code || `STF-${u.id}`}</td>
                            <td style={{ padding: '14px 12px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <img src={u.avatar || 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=300&q=80'} alt="Avatar" style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover' }} />
                                <span>{u.name}</span>
                              </div>
                            </td>
                            <td style={{ padding: '14px 12px' }}>{u.email}</td>
                            <td style={{ padding: '14px 12px', textTransform: 'uppercase', fontSize: '11px' }}>{u.role}</td>
                            <td style={{ padding: '14px 12px' }}>
                              {u.role !== 'admin' && (
                                <button onClick={() => handleDeleteStaff(u.id)} style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer' }}><Trash2 size={16} /></button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {/* ADD SERVICE MODAL */}
      {isNewServiceModalOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 6000, background: 'rgba(26,21,10,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div style={{ background: 'var(--dark)', border: '1px solid var(--gold)', width: '100%', maxWidth: '520px', padding: '36px', color: 'var(--cream)', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
              <h3 style={{ fontFamily: "'Cinzel', serif", fontSize: '20px', color: 'var(--gold)' }}>Add Service with Multiple Images/Videos</h3>
              <button onClick={() => setIsNewServiceModalOpen(false)} style={{ background: 'transparent', border: 'none', color: 'var(--cream)', cursor: 'pointer' }}><X size={24} /></button>
            </div>
            <form onSubmit={handleAddService} style={{ display: 'grid', gap: '14px' }}>
              <input type="text" required value={newService.name} onChange={(e) => setNewService({ ...newService, name: e.target.value })} placeholder="Service Name (e.g. Knotless Braids)" style={{ width: '100%', padding: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(201,168,76,0.2)', color: 'var(--cream)' }} />
              <input type="text" required value={newService.category} onChange={(e) => setNewService({ ...newService, category: e.target.value })} placeholder="Category (Hair, Nails, Wigs, Beauty)" style={{ width: '100%', padding: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(201,168,76,0.2)', color: 'var(--cream)' }} />
              <textarea required value={newService.description} onChange={(e) => setNewService({ ...newService, description: e.target.value })} placeholder="Description" style={{ width: '100%', padding: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(201,168,76,0.2)', color: 'var(--cream)' }} />
              <input type="number" required value={newService.price} onChange={(e) => setNewService({ ...newService, price: Number(e.target.value) })} placeholder="Price in ₦" style={{ width: '100%', padding: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(201,168,76,0.2)', color: 'var(--cream)' }} />

              <div style={{ background: 'rgba(255,255,255,0.03)', padding: '16px', border: '1px dashed var(--gold)' }}>
                <label style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--gold)', letterSpacing: '1px', display: 'block', marginBottom: '8px' }}>
                  ✦ Upload Local Photos/Videos or Paste Image URLs
                </label>
                
                <input 
                  type="file" 
                  multiple 
                  accept="image/*,video/*"
                  onChange={(e) => handleFileUpload(e, setServiceMediaList)}
                  style={{ marginBottom: '12px', fontSize: '12px', color: 'var(--cream)' }}
                />

                <div style={{ display: 'flex', gap: '8px' }}>
                  <input 
                    type="url" 
                    value={serviceUrlInput} 
                    onChange={(e) => setServiceUrlInput(e.target.value)} 
                    placeholder="Or paste image/video URL"
                    style={{ flex: 1, padding: '8px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(201,168,76,0.2)', color: 'var(--cream)', fontSize: '12px' }} 
                  />
                  <button 
                    type="button" 
                    onClick={() => { if(serviceUrlInput.trim()) { setServiceMediaList([...serviceMediaList, serviceUrlInput.trim()]); setServiceUrlInput(''); } }}
                    style={{ padding: '8px 12px', background: 'var(--gold)', color: 'var(--dark)', border: 'none', cursor: 'pointer', fontSize: '11px', textTransform: 'uppercase', fontWeight: 600 }}
                  >
                    Add URL
                  </button>
                </div>

                {serviceMediaList.length > 0 && (
                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '16px' }}>
                    {serviceMediaList.map((media, idx) => (
                      <div key={idx} style={{ position: 'relative', width: '60px', height: '60px', border: '1px solid var(--gold)' }}>
                        <img src={media} alt={`preview-${idx}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        <button 
                          type="button" 
                          onClick={() => setServiceMediaList(serviceMediaList.filter((_, i) => i !== idx))}
                          style={{ position: 'absolute', top: '-6px', right: '-6px', background: '#ef4444', color: '#fff', border: 'none', borderRadius: '50%', width: '18px', height: '18px', fontSize: '10px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button type="submit" style={{ padding: '14px', background: 'var(--gold)', color: 'var(--dark)', border: 'none', fontSize: '11px', letterSpacing: '2px', textTransform: 'uppercase', cursor: 'pointer', fontWeight: 600 }}>Save Service ✦</button>
            </form>
          </div>
        </div>
      )}

      {/* ADD PRODUCT MODAL */}
      {isNewProductModalOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 6000, background: 'rgba(26,21,10,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div style={{ background: 'var(--dark)', border: '1px solid var(--gold)', width: '100%', maxWidth: '520px', padding: '36px', color: 'var(--cream)', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
              <h3 style={{ fontFamily: "'Cinzel', serif", fontSize: '20px', color: 'var(--gold)' }}>Add Product with Multiple Images/Videos</h3>
              <button onClick={() => setIsNewProductModalOpen(false)} style={{ background: 'transparent', border: 'none', color: 'var(--cream)', cursor: 'pointer' }}><X size={24} /></button>
            </div>
            <form onSubmit={handleAddProduct} style={{ display: 'grid', gap: '14px' }}>
              <input type="text" required value={newProduct.name} onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })} placeholder="Product Name" style={{ width: '100%', padding: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(201,168,76,0.2)', color: 'var(--cream)' }} />
              <input type="text" required value={newProduct.category} onChange={(e) => setNewProduct({ ...newProduct, category: e.target.value })} placeholder="Category (Hair Care, Body Care, Oils, Treatments)" style={{ width: '100%', padding: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(201,168,76,0.2)', color: 'var(--cream)' }} />
              <input type="text" required value={newProduct.description} onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })} placeholder="Short Description" style={{ width: '100%', padding: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(201,168,76,0.2)', color: 'var(--cream)' }} />
              <textarea value={newProduct.ingredients} onChange={(e) => setNewProduct({ ...newProduct, ingredients: e.target.value })} placeholder="Ingredients list" style={{ width: '100%', padding: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(201,168,76,0.2)', color: 'var(--cream)' }} />
              <input type="number" required value={newProduct.price} onChange={(e) => setNewProduct({ ...newProduct, price: Number(e.target.value) })} placeholder="Price in ₦" style={{ width: '100%', padding: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(201,168,76,0.2)', color: 'var(--cream)' }} />

              <div style={{ background: 'rgba(255,255,255,0.03)', padding: '16px', border: '1px dashed var(--gold)' }}>
                <label style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--gold)', letterSpacing: '1px', display: 'block', marginBottom: '8px' }}>
                  ✦ Upload Local Photos/Videos or Paste Image URLs
                </label>
                
                <input 
                  type="file" 
                  multiple 
                  accept="image/*,video/*"
                  onChange={(e) => handleFileUpload(e, setProductMediaList)}
                  style={{ marginBottom: '12px', fontSize: '12px', color: 'var(--cream)' }}
                />

                <div style={{ display: 'flex', gap: '8px' }}>
                  <input 
                    type="url" 
                    value={productUrlInput} 
                    onChange={(e) => setProductUrlInput(e.target.value)} 
                    placeholder="Or paste image/video URL"
                    style={{ flex: 1, padding: '8px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(201,168,76,0.2)', color: 'var(--cream)', fontSize: '12px' }} 
                  />
                  <button 
                    type="button" 
                    onClick={() => { if(productUrlInput.trim()) { setProductMediaList([...productMediaList, productUrlInput.trim()]); setProductUrlInput(''); } }}
                    style={{ padding: '8px 12px', background: 'var(--gold)', color: 'var(--dark)', border: 'none', cursor: 'pointer', fontSize: '11px', textTransform: 'uppercase', fontWeight: 600 }}
                  >
                    Add URL
                  </button>
                </div>

                {productMediaList.length > 0 && (
                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '16px' }}>
                    {productMediaList.map((media, idx) => (
                      <div key={idx} style={{ position: 'relative', width: '60px', height: '60px', border: '1px solid var(--gold)' }}>
                        <img src={media} alt={`preview-${idx}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        <button 
                          type="button" 
                          onClick={() => setProductMediaList(productMediaList.filter((_, i) => i !== idx))}
                          style={{ position: 'absolute', top: '-6px', right: '-6px', background: '#ef4444', color: '#fff', border: 'none', borderRadius: '50%', width: '18px', height: '18px', fontSize: '10px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button type="submit" style={{ padding: '14px', background: 'var(--gold)', color: 'var(--dark)', border: 'none', fontSize: '11px', letterSpacing: '2px', textTransform: 'uppercase', cursor: 'pointer', fontWeight: 600 }}>Save Product ✦</button>
            </form>
          </div>
        </div>
      )}

      {/* NEW STAFF MODAL */}
      {isStaffModalOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 6000, background: 'rgba(26,21,10,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div style={{ background: 'var(--dark)', border: '1px solid var(--gold)', width: '100%', maxWidth: '420px', padding: '36px', color: 'var(--cream)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
              <h3 style={{ fontFamily: "'Cinzel', serif", fontSize: '20px', color: 'var(--gold)' }}>Create Staff Account</h3>
              <button onClick={() => setIsStaffModalOpen(false)} style={{ background: 'transparent', border: 'none', color: 'var(--cream)', cursor: 'pointer' }}><X size={24} /></button>
            </div>
            <form onSubmit={handleCreateStaff} style={{ display: 'grid', gap: '16px' }}>
              <input type="text" required value={newStaff.name} onChange={(e) => setNewStaff({ ...newStaff, name: e.target.value })} placeholder="Full Name" style={{ width: '100%', padding: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(201,168,76,0.2)', color: 'var(--cream)' }} />
              <input type="email" required value={newStaff.email} onChange={(e) => setNewStaff({ ...newStaff, email: e.target.value })} placeholder="Email Address" style={{ width: '100%', padding: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(201,168,76,0.2)', color: 'var(--cream)' }} />
              <input type="password" required value={newStaff.password} onChange={(e) => setNewStaff({ ...newStaff, password: e.target.value })} placeholder="Password" style={{ width: '100%', padding: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(201,168,76,0.2)', color: 'var(--cream)' }} />
              <button type="submit" style={{ padding: '14px', background: 'var(--gold)', color: 'var(--dark)', border: 'none', fontSize: '11px', letterSpacing: '2px', textTransform: 'uppercase', cursor: 'pointer', fontWeight: 600 }}>
                Create Account ✦
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ENHANCED DETAILED FOOTER */}
      <footer style={{ background: '#090704', padding: '80px 60px 40px', borderTop: '1px solid rgba(201,168,76,0.2)', color: 'rgba(250,245,236,0.6)' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '48px', marginBottom: '60px' }}>
          <div>
            <div className="nav-logo" style={{ marginBottom: '16px' }}>SISCO <span>BEAUTY</span></div>
            <p style={{ fontSize: '13px', lineHeight: 1.8, color: 'rgba(250,245,236,0.4)', fontWeight: 300, marginBottom: '24px' }}>
              Lagos's premier bespoke beauty studio and online boutique offering luxury hair care, wig installation, makeover glam, and natural body formulas.
            </p>
          </div>

          <div>
            <h4 style={{ fontFamily: "'Cinzel', serif", fontSize: '13px', letterSpacing: '2px', textTransform: 'uppercase', color: 'var(--gold)', marginBottom: '20px' }}>Salons & Studio Location</h4>
            <div style={{ display: 'flex', gap: '12px', marginBottom: '14px', fontSize: '13px' }}>
              <MapPin size={18} color="var(--gold)" style={{ flexShrink: 0 }} />
              <span>Plot 14, Admiralty Way, Lekki Phase 1, Victoria Island, Lagos, Nigeria</span>
            </div>
            <div style={{ display: 'flex', gap: '12px', marginBottom: '14px', fontSize: '13px' }}>
              <Phone size={18} color="var(--gold)" style={{ flexShrink: 0 }} />
              <span>09016598088 / 08012345678</span>
            </div>
          </div>

          <div>
            <h4 style={{ fontFamily: "'Cinzel', serif", fontSize: '13px', letterSpacing: '2px', textTransform: 'uppercase', color: 'var(--gold)', marginBottom: '20px' }}>Quick Links</h4>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px' }}>
              <li><button onClick={() => setActiveTab('services')} style={{ background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer' }}>Our Services</button></li>
              <li><button onClick={() => setActiveTab('products')} style={{ background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer' }}>Online Store Boutique</button></li>
              <li><button onClick={() => setActiveTab('privacy')} style={{ background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer' }}>Privacy Policy</button></li>
              <li><button onClick={() => setActiveTab('terms')} style={{ background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer' }}>Terms of Service</button></li>
            </ul>
          </div>

          <div>
            <h4 style={{ fontFamily: "'Cinzel', serif", fontSize: '13px', letterSpacing: '2px', textTransform: 'uppercase', color: 'var(--gold)', marginBottom: '20px' }}>Opening Hours</h4>
            <p style={{ fontSize: '13px', lineHeight: 1.8, color: 'rgba(250,245,236,0.5)' }}>
              Monday – Saturday: 8:00 AM – 8:00 PM<br />
              Sunday: 12:00 PM – 6:00 PM (By Appointment Only)
            </p>
          </div>
        </div>

        <div style={{ maxWidth: '1200px', margin: '0 auto', paddingTop: '24px', borderTop: '1px solid rgba(201,168,76,0.1)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', fontSize: '12px' }}>
          <div>© 2025 SISCO Beauty. All rights reserved.</div>
          <div>Crafted with ✦ in Lagos, Nigeria</div>
        </div>
      </footer>
    </div>
  );
}
