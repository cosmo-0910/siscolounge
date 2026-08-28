import { createClient } from '@supabase/supabase-js';

// Live Supabase Project Credentials
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://gntoqxqcjjglaxvifcim.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdudG9xeHFjampnbGF4dmlmY2ltIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODc5MjkwMzksImV4cCI6MjEwMzUwNTAzOX0.anLTbjB4Z4PlvTmU-hwvVbqe8k1IKwcUX7Cno-Ysg10';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Direct Supabase Helper Services (Works Serverless on Vercel without Node.js backend server!)
export const supabaseService = {
  // Fetch Services
  async getServices(featuredOnly = false) {
    let query = supabase.from('services').select('*').eq('is_active', 1);
    if (featuredOnly) query = query.eq('is_featured', 1);
    const { data, error } = await query;
    if (error) throw error;
    return (data || []).map(s => ({
      ...s,
      images: s.images ? (typeof s.images === 'string' ? JSON.parse(s.images) : s.images) : (s.image ? [s.image] : [])
    }));
  },

  // Fetch Products
  async getProducts(featuredOnly = false) {
    let query = supabase.from('products').select('*').eq('is_active', 1);
    if (featuredOnly) query = query.eq('is_featured', 1);
    const { data, error } = await query;
    if (error) throw error;
    return (data || []).map(p => ({
      ...p,
      images: p.images ? (typeof p.images === 'string' ? JSON.parse(p.images) : p.images) : (p.image ? [p.image] : [])
    }));
  },

  // Fetch Reviews
  async getReviews() {
    const { data, error } = await supabase.from('reviews').select('*').eq('is_approved', 1).order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  },

  // Create Booking
  async createBooking(bookingData: any) {
    const bookingCode = 'BK-' + Math.floor(100000 + Math.random() * 900000);
    const { data, error } = await supabase.from('bookings').insert([{
      booking_code: bookingCode,
      first_name: bookingData.firstName,
      last_name: bookingData.lastName,
      phone: bookingData.phone,
      email: bookingData.email,
      service_name: bookingData.serviceName,
      preferred_date: bookingData.preferredDate,
      preferred_time: bookingData.preferredTime || '10:00 AM',
      notes: bookingData.notes || '',
      status: 'Pending'
    }]).select();
    if (error) throw error;
    return { bookingCode, data };
  },

  // Create Order
  async createOrder(orderData: any) {
    const orderCode = 'ORD-' + Math.floor(100000 + Math.random() * 900000);
    const { data, error } = await supabase.from('orders').insert([{
      order_code: orderCode,
      customer_name: orderData.customerName,
      phone: orderData.phone,
      email: orderData.email,
      address: orderData.address,
      city: orderData.city,
      items: JSON.stringify(orderData.items),
      total_amount: orderData.totalAmount,
      status: 'Pending',
      payment_status: 'Unpaid'
    }]).select();
    if (error) throw error;
    return { orderCode, data };
  },

  // Submit Review
  async createReview(reviewData: any) {
    const { data, error } = await supabase.from('reviews').insert([{
      customer_name: reviewData.customerName,
      rating: Number(reviewData.rating),
      comment: reviewData.comment,
      service_or_product: reviewData.serviceOrProduct || 'General Experience',
      is_approved: 1
    }]).select();
    if (error) throw error;
    return data;
  }
};
