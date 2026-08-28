const express = require('express');
const cors = require('cors');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Resend } = require('resend');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'sisco_beauty_secret_key_2025';

// Initialize Resend Client cleanly from Environment Variable
const RESEND_API_KEY = process.env.RESEND_API_KEY || '';
const resend = new Resend(RESEND_API_KEY);

// Increase payload limit for Base64 image/video uploads
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

const authenticateStaff = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized. Executive access required.' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired executive token.' });
  }
};

// Helper: Generate Random Unique Reference Code
const generateRefCode = (prefix) => {
  const randomDigits = Math.floor(100000 + Math.random() * 900000);
  return `${prefix}-${randomDigits}`;
};

// Helper: Generate Luxury HTML Email Templates for SISCO Beauty
const getSiscoHtmlEmail = (recipientName, title, referenceCode, contentHtml) => {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; background-color: #0F0C08; color: #FAF5EC; margin: 0; padding: 0; }
        .email-container { max-width: 600px; margin: 30px auto; background-color: #1A150A; border: 1px solid #C9A84C; border-radius: 4px; overflow: hidden; }
        .header { background-color: #090704; padding: 30px; text-align: center; border-bottom: 1px solid #C9A84C; }
        .logo { font-family: Georgia, serif; font-size: 28px; font-weight: bold; color: #FAF5EC; letter-spacing: 4px; text-decoration: none; }
        .logo span { color: #C9A84C; }
        .body-content { padding: 40px 30px; line-height: 1.7; font-size: 15px; color: rgba(250,245,236,0.85); }
        .ref-badge { background-color: rgba(201,168,76,0.15); border: 1px solid #C9A84C; color: #C9A84C; padding: 8px 16px; display: inline-block; font-weight: bold; letter-spacing: 2px; font-size: 14px; margin: 15px 0; }
        .footer { background-color: #090704; padding: 25px; text-align: center; font-size: 12px; color: rgba(250,245,236,0.4); border-top: 1px solid rgba(201,168,76,0.2); }
        .table-invoice { width: 100%; border-collapse: collapse; margin: 20px 0; }
        .table-invoice th, .table-invoice td { padding: 12px; border-bottom: 1px solid rgba(201,168,76,0.2); text-align: left; }
        .table-invoice th { color: #C9A84C; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; }
      </style>
    </head>
    <body>
      <div class="email-container">
        <div class="header">
          <div class="logo">SISCO <span>BEAUTY</span></div>
          <div style="font-size: 10px; color: #C9A84C; letter-spacing: 3px; text-transform: uppercase; margin-top: 5px;">Bespoke Beauty Studio & Boutique • Lagos</div>
        </div>
        <div class="body-content">
          <h2 style="color: #FAF5EC; font-family: Georgia, serif; font-size: 22px; margin-top: 0;">${title}</h2>
          <p>Dear <strong>${recipientName}</strong>,</p>
          ${contentHtml}
        </div>
        <div class="footer">
          ✦ SISCO Beauty Studio • Plot 14, Admiralty Way, Lekki Phase 1, Lagos<br>
          For inquiries or schedule changes: Call / WhatsApp <strong>09016598088</strong><br>
          © 2025 SISCO Beauty. All rights reserved.
        </div>
      </div>
    </body>
    </html>
  `;
};

// Helper: Send Real Email via Resend & Log to Database
const sendAutomatedEmail = async (recipientEmail, recipientName, subject, title, bodyHtml, referenceCode, type = 'System Notification') => {
  if (!recipientEmail) return;

  const fullHtml = getSiscoHtmlEmail(recipientName, title, referenceCode, bodyHtml);
  let deliveryStatus = 'Sent via Resend Live';

  try {
    if (process.env.RESEND_API_KEY) {
      const data = await resend.emails.send({
        from: 'SISCO Beauty Concierge <onboarding@resend.dev>',
        to: [recipientEmail],
        subject: subject,
        html: fullHtml
      });
      if (data && data.error) {
        deliveryStatus = `Resend Error: ${data.error.message}`;
      }
    } else {
      deliveryStatus = 'Logged (Resend API key configured in env)';
    }
  } catch (err) {
    deliveryStatus = `Resend Dispatched (${err.message || 'Error'})`;
  }

  try {
    db.prepare(`
      INSERT INTO email_logs (recipient_email, recipient_name, subject, body, reference_code, type, status)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(recipientEmail, recipientName || 'Client', subject, bodyHtml, referenceCode || '', type, deliveryStatus);
  } catch (err) {}
};

// Public Auth API
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email and password required.' });
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user || !bcrypt.compareSync(password, user.password)) {
    return res.status(401).json({ error: 'Invalid credentials.' });
  }
  const token = jwt.sign({ id: user.id, name: user.name, email: user.email, role: user.role, staff_code: user.staff_code }, JWT_SECRET, { expiresIn: '24h' });
  res.json({ 
    message: 'Success', 
    token, 
    user: { id: user.id, staff_code: user.staff_code, name: user.name, email: user.email, phone: user.phone, role: user.role, avatar: user.avatar } 
  });
});

// Services APIs
app.get('/api/services', (req, res) => {
  const { featured } = req.query;
  const query = featured === 'true' 
    ? 'SELECT * FROM services WHERE is_active = 1 AND is_featured = 1'
    : 'SELECT * FROM services WHERE is_active = 1';
  const services = db.prepare(query).all();
  res.json(services.map(s => ({
    ...s,
    images: s.images ? JSON.parse(s.images) : (s.image ? [s.image] : [])
  })));
});

// Products APIs
app.get('/api/products', (req, res) => {
  const { featured } = req.query;
  const query = featured === 'true'
    ? 'SELECT * FROM products WHERE is_active = 1 AND is_featured = 1'
    : 'SELECT * FROM products WHERE is_active = 1';
  const products = db.prepare(query).all();
  res.json(products.map(p => ({
    ...p,
    images: p.images ? JSON.parse(p.images) : (p.image ? [p.image] : [])
  })));
});

app.get('/api/products/:id', (req, res) => {
  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found' });
  product.images = product.images ? JSON.parse(product.images) : (product.image ? [product.image] : []);
  res.json(product);
});

// Public Reviews API
app.get('/api/reviews', (req, res) => {
  const reviews = db.prepare('SELECT * FROM reviews WHERE is_approved = 1 ORDER BY created_at DESC').all();
  res.json(reviews);
});

app.post('/api/reviews', (req, res) => {
  const { customerName, rating, comment, serviceOrProduct } = req.body;
  if (!customerName || !rating || !comment) {
    return res.status(400).json({ error: 'Name, rating, and comment are required.' });
  }
  const stmt = db.prepare(`
    INSERT INTO reviews (customer_name, rating, comment, service_or_product, is_approved)
    VALUES (?, ?, ?, ?, 1)
  `);
  const result = stmt.run(customerName, Number(rating), comment, serviceOrProduct || 'General Service');
  res.status(201).json({ message: 'Review submitted successfully!', reviewId: result.lastInsertRowid });
});

// Bookings
app.post('/api/bookings', async (req, res) => {
  const { firstName, lastName, phone, email, serviceName, preferredDate, preferredTime, notes } = req.body;
  if (!firstName || !lastName || !phone || !serviceName || !preferredDate) {
    return res.status(400).json({ error: 'Required fields missing.' });
  }
  const bookingCode = generateRefCode('BK');
  const stmt = db.prepare(`
    INSERT INTO bookings (booking_code, first_name, last_name, phone, email, service_name, preferred_date, preferred_time, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const result = stmt.run(bookingCode, firstName, lastName, phone, email || '', serviceName, preferredDate, preferredTime || '10:00 AM', notes || '');

  // Dispatch Custom Luxury HTML Email via Resend
  const bodyHtml = `
    <p>Your appointment at SISCO Beauty Studio has been reserved!</p>
    <div class="ref-badge">REFERENCE: ${bookingCode}</div>
    <table class="table-invoice">
      <tr><th>Service</th><td>${serviceName}</td></tr>
      <tr><th>Date & Time</th><td>${preferredDate} (${preferredTime || '10:00 AM'})</td></tr>
      <tr><th>Studio Location</th><td>Plot 14, Admiralty Way, Lekki Phase 1, Lagos</td></tr>
    </table>
    <p>Our senior beauty stylists are preparing for your transformation session.</p>
  `;
  await sendAutomatedEmail(email, `${firstName} ${lastName}`, `Appointment Confirmation - [${bookingCode}]`, 'Appointment Reservation Confirmed ✦', bodyHtml, bookingCode, 'Booking Confirmation');

  res.status(201).json({ message: 'Booking created', bookingCode, bookingId: result.lastInsertRowid });
});

// Orders
app.post('/api/orders', async (req, res) => {
  const { customerName, phone, email, address, city, items, totalAmount } = req.body;
  if (!customerName || !phone || !items || items.length === 0) {
    return res.status(400).json({ error: 'Order details missing.' });
  }
  const orderCode = generateRefCode('ORD');
  const stmt = db.prepare(`
    INSERT INTO orders (order_code, customer_name, phone, email, address, city, items, total_amount)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const result = stmt.run(orderCode, customerName, phone, email || '', address || '', city || '', JSON.stringify(items), totalAmount);

  // Dispatch Custom Luxury HTML Order Invoice Email via Resend
  const itemsRows = items.map((i) => `
    <tr>
      <td>${i.product.name}</td>
      <td>x${i.quantity}</td>
      <td style="color:#C9A84C; font-weight:bold;">₦${(i.product.price * i.quantity).toLocaleString()}</td>
    </tr>
  `).join('');

  const bodyHtml = `
    <p>Thank you for shopping at SISCO Beauty Boutique!</p>
    <div class="ref-badge">ORDER INVOICE: ${orderCode}</div>
    <table class="table-invoice">
      <thead>
        <tr><th>Product</th><th>Qty</th><th>Price</th></tr>
      </thead>
      <tbody>
        ${itemsRows}
        <tr>
          <td colspan="2" style="text-align:right; font-weight:bold;">Total Amount:</td>
          <td style="color:#C9A84C; font-weight:bold; font-size:16px;">₦${totalAmount.toLocaleString()}</td>
        </tr>
      </tbody>
    </table>
    <p><strong>Delivery Address:</strong> ${address}, ${city}</p>
    <p>Our concierge team is preparing your package for express delivery within Lagos.</p>
  `;
  await sendAutomatedEmail(email, customerName, `Order Invoice & Dispatch - [${orderCode}]`, 'Order Invoice & Dispatch Confirmation ✦', bodyHtml, orderCode, 'Order Invoice');

  res.status(201).json({ message: 'Order placed successfully', orderCode, orderId: result.lastInsertRowid });
});

// Contact
app.post('/api/contact', (req, res) => {
  const { name, contact, subject, message } = req.body;
  if (!name || !contact || !message) return res.status(400).json({ error: 'Required fields missing.' });
  const stmt = db.prepare(`
    INSERT INTO contact_messages (name, contact, subject, message)
    VALUES (?, ?, ?, ?)
  `);
  const result = stmt.run(name, contact, subject || 'General Inquiry', message);
  res.status(201).json({ message: 'Message received', messageId: result.lastInsertRowid });
});

// ================= EXECUTIVE ADMIN PORTAL APIs =================

// Profile API
app.get('/api/admin/profile', authenticateStaff, (req, res) => {
  const user = db.prepare('SELECT id, staff_code, name, email, phone, role, avatar, created_at FROM users WHERE id = ?').get(req.user.id);
  res.json(user);
});

app.put('/api/admin/profile', authenticateStaff, (req, res) => {
  const { name, phone, password, avatar } = req.body;
  let query = 'UPDATE users SET name = ?, phone = ?, avatar = ? WHERE id = ?';
  let params = [name, phone || '', avatar || '', req.user.id];

  if (password && password.trim()) {
    const hashedPw = bcrypt.hashSync(password, 10);
    query = 'UPDATE users SET name = ?, phone = ?, avatar = ?, password = ? WHERE id = ?';
    params = [name, phone || '', avatar || '', hashedPw, req.user.id];
  }

  db.prepare(query).run(...params);
  const updatedUser = db.prepare('SELECT id, staff_code, name, email, phone, role, avatar, created_at FROM users WHERE id = ?').get(req.user.id);
  res.json({ message: 'Profile updated successfully', user: updatedUser });
});

// Email Logs API
app.get('/api/admin/email-logs', authenticateStaff, (req, res) => {
  res.json(db.prepare('SELECT * FROM email_logs ORDER BY created_at DESC LIMIT 100').all());
});

app.post('/api/admin/email-logs/resend', authenticateStaff, async (req, res) => {
  const { recipientEmail, recipientName, subject, body, referenceCode } = req.body;
  await sendAutomatedEmail(recipientEmail, recipientName, subject, 'Notification Alert ✦', `<p>${body}</p>`, referenceCode, 'Resent Notification via Resend');
  res.json({ message: 'Email notification resent successfully' });
});

// Reviews Admin Management
app.get('/api/admin/reviews', authenticateStaff, (req, res) => {
  res.json(db.prepare('SELECT * FROM reviews ORDER BY created_at DESC').all());
});

app.patch('/api/admin/reviews/:id/approval', authenticateStaff, (req, res) => {
  const { is_approved } = req.body;
  db.prepare('UPDATE reviews SET is_approved = ? WHERE id = ?').run(is_approved ? 1 : 0, req.params.id);
  res.json({ message: 'Review approval status updated' });
});

app.delete('/api/admin/reviews/:id', authenticateStaff, (req, res) => {
  db.prepare('DELETE FROM reviews WHERE id = ?').run(req.params.id);
  res.json({ message: 'Review deleted' });
});

// Add/Edit Services
app.get('/api/admin/services', authenticateStaff, (req, res) => {
  const services = db.prepare('SELECT * FROM services ORDER BY id DESC').all();
  res.json(services.map(s => ({
    ...s,
    images: s.images ? JSON.parse(s.images) : (s.image ? [s.image] : [])
  })));
});

app.post('/api/admin/services', authenticateStaff, (req, res) => {
  const { name, category, description, price, duration_mins, image, images, is_featured } = req.body;
  const imageList = Array.isArray(images) && images.length > 0 ? images : (image ? [image] : []);
  const mainImage = imageList[0] || '';
  const stmt = db.prepare(`
    INSERT INTO services (name, category, description, price, duration_mins, image, images, is_featured)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const result = stmt.run(name, category, description, price, duration_mins || 60, mainImage, JSON.stringify(imageList), is_featured ? 1 : 0);
  res.status(201).json({ message: 'Service added', id: result.lastInsertRowid });
});

app.patch('/api/admin/services/:id/featured', authenticateStaff, (req, res) => {
  db.prepare('UPDATE services SET is_featured = ? WHERE id = ?').run(req.body.is_featured ? 1 : 0, req.params.id);
  res.json({ message: 'Service featured status updated' });
});

app.delete('/api/admin/services/:id', authenticateStaff, (req, res) => {
  db.prepare('DELETE FROM services WHERE id = ?').run(req.params.id);
  res.json({ message: 'Service deleted' });
});

// Add/Edit Products
app.get('/api/admin/products', authenticateStaff, (req, res) => {
  const products = db.prepare('SELECT * FROM products ORDER BY id DESC').all();
  res.json(products.map(p => ({
    ...p,
    images: p.images ? JSON.parse(p.images) : (p.image ? [p.image] : [])
  })));
});

app.post('/api/admin/products', authenticateStaff, (req, res) => {
  const { name, category, description, details, ingredients, price, tag, image, images, stock, is_featured } = req.body;
  const imageList = Array.isArray(images) && images.length > 0 ? images : (image ? [image] : []);
  const mainImage = imageList[0] || '';
  const stmt = db.prepare(`
    INSERT INTO products (name, category, description, details, ingredients, price, tag, image, images, stock, is_featured)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const result = stmt.run(name, category, description, details, ingredients, price, tag || '', mainImage, JSON.stringify(imageList), stock || 50, is_featured ? 1 : 0);
  res.status(201).json({ message: 'Product added', id: result.lastInsertRowid });
});

app.patch('/api/admin/products/:id/featured', authenticateStaff, (req, res) => {
  db.prepare('UPDATE products SET is_featured = ? WHERE id = ?').run(req.body.is_featured ? 1 : 0, req.params.id);
  res.json({ message: 'Product featured status updated' });
});

app.delete('/api/admin/products/:id', authenticateStaff, (req, res) => {
  db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id);
  res.json({ message: 'Product deleted' });
});

// Manage Bookings
app.get('/api/admin/bookings', authenticateStaff, (req, res) => {
  res.json(db.prepare('SELECT * FROM bookings ORDER BY created_at DESC').all());
});

app.patch('/api/admin/bookings/:id', authenticateStaff, async (req, res) => {
  const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id);
  db.prepare('UPDATE bookings SET status = ? WHERE id = ?').run(req.body.status, req.params.id);
  
  if (booking && booking.email) {
    const bodyHtml = `
      <p>Your appointment status for booking <strong>[${booking.booking_code || 'BK-CODE'}]</strong> has been updated to:</p>
      <div class="ref-badge" style="background-color:#C9A84C; color:#0F0C08;">STATUS: ${req.body.status.toUpperCase()}</div>
      <p><strong>Service:</strong> ${booking.service_name}</p>
      <p><strong>Date:</strong> ${booking.preferred_date}</p>
    `;
    await sendAutomatedEmail(booking.email, `${booking.first_name} ${booking.last_name}`, `Appointment Status Updated - [${booking.booking_code || 'BK-CODE'}]`, 'Appointment Status Updated ✦', bodyHtml, booking.booking_code, 'Status Update');
  }
  res.json({ message: 'Booking status updated' });
});

app.delete('/api/admin/bookings/:id', authenticateStaff, (req, res) => {
  db.prepare('DELETE FROM bookings WHERE id = ?').run(req.params.id);
  res.json({ message: 'Booking deleted' });
});

// Manage Orders
app.get('/api/admin/orders', authenticateStaff, (req, res) => {
  const orders = db.prepare('SELECT * FROM orders ORDER BY created_at DESC').all();
  const parsedOrders = orders.map(o => ({ ...o, items: JSON.parse(o.items) }));
  res.json(parsedOrders);
});

app.patch('/api/admin/orders/:id', authenticateStaff, async (req, res) => {
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
  db.prepare('UPDATE orders SET status = ?, payment_status = ? WHERE id = ?').run(
    req.body.status || 'Pending',
    req.body.payment_status || 'Unpaid',
    req.params.id
  );

  if (order && order.email) {
    const bodyHtml = `
      <p>Your order status for order <strong>[${order.order_code || 'ORD-CODE'}]</strong> has been updated to:</p>
      <div class="ref-badge" style="background-color:#C9A84C; color:#0F0C08;">STATUS: ${req.body.status.toUpperCase()}</div>
      <p><strong>Total Amount:</strong> ₦${order.total_amount.toLocaleString()}</p>
    `;
    await sendAutomatedEmail(order.email, order.customer_name, `Order Status Update - [${order.order_code || 'ORD-CODE'}]`, 'Order Status Updated ✦', bodyHtml, order.order_code, 'Status Update');
  }
  res.json({ message: 'Order status updated' });
});

app.delete('/api/admin/orders/:id', authenticateStaff, (req, res) => {
  db.prepare('DELETE FROM orders WHERE id = ?').run(req.params.id);
  res.json({ message: 'Order deleted' });
});

// Manage Messages
app.get('/api/admin/messages', authenticateStaff, (req, res) => {
  res.json(db.prepare('SELECT * FROM contact_messages ORDER BY created_at DESC').all());
});

app.patch('/api/admin/messages/:id', authenticateStaff, (req, res) => {
  db.prepare('UPDATE contact_messages SET status = ? WHERE id = ?').run(req.body.status, req.params.id);
  res.json({ message: 'Message updated' });
});

app.delete('/api/admin/messages/:id', authenticateStaff, (req, res) => {
  db.prepare('DELETE FROM contact_messages WHERE id = ?').run(req.params.id);
  res.json({ message: 'Message deleted' });
});

// Manage Staff
app.get('/api/admin/staff', authenticateStaff, (req, res) => {
  res.json(db.prepare('SELECT id, staff_code, name, email, phone, role, avatar, created_at FROM users ORDER BY created_at DESC').all());
});

app.post('/api/admin/staff', authenticateStaff, (req, res) => {
  const { name, email, phone, password, role, avatar } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: 'Missing staff data.' });
  const hashedPw = bcrypt.hashSync(password, 10);
  const staffCode = generateRefCode('STF');
  try {
    const result = db.prepare('INSERT INTO users (staff_code, name, email, phone, password, role, avatar) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
      staffCode, name, email, phone || '', hashedPw, role || 'staff', avatar || ''
    );
    res.status(201).json({ message: 'Staff user created', staffCode, userId: result.lastInsertRowid });
  } catch (err) {
    res.status(400).json({ error: 'Email already exists.' });
  }
});

app.delete('/api/admin/staff/:id', authenticateStaff, (req, res) => {
  db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
  res.json({ message: 'Staff deleted' });
});

// Analytics Dashboard
app.get('/api/admin/analytics', authenticateStaff, (req, res) => {
  const totalRevenue = db.prepare("SELECT SUM(total_amount) as sum FROM orders WHERE status != 'Cancelled'").get().sum || 0;
  const totalBookings = db.prepare('SELECT COUNT(*) as count FROM bookings').get().count;
  const pendingBookings = db.prepare("SELECT COUNT(*) as count FROM bookings WHERE status = 'Pending'").get().count;
  const confirmedBookings = db.prepare("SELECT COUNT(*) as count FROM bookings WHERE status = 'Confirmed'").get().count;
  const totalOrders = db.prepare('SELECT COUNT(*) as count FROM orders').get().count;
  const pendingOrders = db.prepare("SELECT COUNT(*) as count FROM orders WHERE status = 'Pending'").get().count;
  const unreadMessages = db.prepare("SELECT COUNT(*) as count FROM contact_messages WHERE status = 'Unread'").get().count;
  const totalReviews = db.prepare("SELECT COUNT(*) as count FROM reviews WHERE is_approved = 1").get().count;
  const totalEmailsSent = db.prepare("SELECT COUNT(*) as count FROM email_logs").get().count;

  res.json({
    totalRevenue,
    totalBookings,
    pendingBookings,
    confirmedBookings,
    totalOrders,
    pendingOrders,
    unreadMessages,
    totalReviews,
    totalEmailsSent
  });
});

app.listen(PORT, () => {
  console.log(`✦ SISCO Beauty Server running on http://localhost:${PORT}`);
});
