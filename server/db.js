const sqlite = require('better-sqlite3');
const path = require('path');
const bcrypt = require('bcryptjs');

const dbPath = path.join(__dirname, 'sisco_beauty.db');
const db = sqlite(dbPath);

db.pragma('foreign_keys = ON');

function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      staff_code TEXT UNIQUE,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      phone TEXT,
      password TEXT NOT NULL,
      avatar TEXT,
      role TEXT DEFAULT 'staff',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS services (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT,
      price REAL,
      duration_mins INTEGER DEFAULT 60,
      image TEXT,
      images TEXT,
      is_featured INTEGER DEFAULT 1,
      is_active INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT,
      details TEXT,
      ingredients TEXT,
      how_to_use TEXT,
      price REAL NOT NULL,
      tag TEXT,
      image TEXT,
      images TEXT,
      stock INTEGER DEFAULT 50,
      is_featured INTEGER DEFAULT 1,
      is_active INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_code TEXT UNIQUE,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT,
      service_name TEXT NOT NULL,
      preferred_date TEXT NOT NULL,
      preferred_time TEXT DEFAULT '10:00 AM',
      notes TEXT,
      status TEXT DEFAULT 'Pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_code TEXT UNIQUE,
      customer_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT,
      address TEXT,
      city TEXT,
      items TEXT NOT NULL,
      total_amount REAL NOT NULL,
      status TEXT DEFAULT 'Pending',
      payment_status TEXT DEFAULT 'Unpaid',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS email_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      recipient_email TEXT NOT NULL,
      recipient_name TEXT,
      subject TEXT NOT NULL,
      body TEXT NOT NULL,
      type TEXT DEFAULT 'Notification',
      reference_code TEXT,
      status TEXT DEFAULT 'Sent',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS contact_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      contact TEXT NOT NULL,
      subject TEXT,
      message TEXT NOT NULL,
      status TEXT DEFAULT 'Unread',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_name TEXT NOT NULL,
      rating INTEGER NOT NULL DEFAULT 5,
      comment TEXT NOT NULL,
      service_or_product TEXT,
      is_approved INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Column migration fallbacks
  try { db.exec("ALTER TABLE users ADD COLUMN staff_code TEXT"); } catch (e) {}
  try { db.exec("ALTER TABLE users ADD COLUMN avatar TEXT"); } catch (e) {}
  try { db.exec("ALTER TABLE bookings ADD COLUMN booking_code TEXT"); } catch (e) {}
  try { db.exec("ALTER TABLE orders ADD COLUMN order_code TEXT"); } catch (e) {}

  // Seed default admin
  const adminExists = db.prepare('SELECT * FROM users WHERE email = ?').get('admin@siscobeauty.com');
  if (!adminExists) {
    const hashedPw = bcrypt.hashSync('AdminSisco2025!', 10);
    db.prepare(`
      INSERT INTO users (staff_code, name, email, phone, password, role, avatar)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run('STF-1001', 'SISCO Owner', 'admin@siscobeauty.com', '09016598088', hashedPw, 'admin', 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=300&q=80');
  }

  // Seed default manager
  const managerExists = db.prepare('SELECT * FROM users WHERE email = ?').get('manager@siscobeauty.com');
  if (!managerExists) {
    const hashedPw = bcrypt.hashSync('ManagerSisco2025!', 10);
    db.prepare(`
      INSERT INTO users (staff_code, name, email, phone, password, role, avatar)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run('STF-1002', 'Store Manager', 'manager@siscobeauty.com', '08098765432', hashedPw, 'manager', 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=300&q=80');
  }

  // Seed reviews
  const reviewCount = db.prepare('SELECT COUNT(*) as count FROM reviews').get().count;
  if (reviewCount === 0) {
    const insertReview = db.prepare(`
      INSERT INTO reviews (customer_name, rating, comment, service_or_product, is_approved)
      VALUES (?, ?, ?, ?, 1)
    `);
    const defaultReviews = [
      ['Adesuwa O.', 5, 'SISCO Beauty is by far the best salon in Lekki Phase 1! My knotless braids were done seamlessly and lasted for over 6 weeks. 10/10 service!', 'Knotless Braids'],
      ['Chioma E.', 5, 'Ordered the Silk Revival Shampoo and Velvet Body Cream. Delivery within Lagos was super fast and my hair feels so soft now!', 'Silk Revival Shampoo'],
      ['Bisi A.', 5, 'The wig installation was flawless. People thought it was my natural scalp growing out! The staff are so warm and professional.', 'Wig Installation'],
      ['Kemi T.', 5, 'Clean studio, luxury treatment, and high attention to detail. Will definitely be returning for my glam makeover!', 'Makeover Glam']
    ];
    defaultReviews.forEach(r => insertReview.run(...r));
  }

  // Seed services
  db.prepare('DELETE FROM services').run();
  const insertService = db.prepare(`
    INSERT INTO services (name, category, description, price, image, images, is_featured)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const defaultServices = [
    ['Hair Making', 'Hair', 'Expert braiding, weaves, and intricate hairstyles tailored to your personality and face shape.', 15000, 
      'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=600&q=80',
      JSON.stringify(['https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=600&q=80', 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=600&q=80', 'https://images.unsplash.com/photo-1519699047748-de8e457a634e?auto=format&fit=crop&w=600&q=80']), 1],
    ['Manicure & Pedicure', 'Nails', 'Luxurious nail care treatments with premium polishes, designs, and relaxing hand & foot therapy.', 8000, 
      'https://images.unsplash.com/photo-1604654894610-df63bc536371?auto=format&fit=crop&w=600&q=80',
      JSON.stringify(['https://images.unsplash.com/photo-1604654894610-df63bc536371?auto=format&fit=crop&w=600&q=80', 'https://images.unsplash.com/photo-1632345031435-8727f6897d53?auto=format&fit=crop&w=600&q=80']), 1],
    ['Hair Barbing', 'Hair', 'Precision cuts and fades for all hair types, delivering sharp, clean looks with expert technique.', 5000, 
      'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=600&q=80',
      JSON.stringify(['https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=600&q=80', 'https://images.unsplash.com/photo-1622286342621-4bd786c2447c?auto=format&fit=crop&w=600&q=80']), 0],
    ['Makeover', 'Beauty', 'Full glam transformations — from natural looks to editorial styles — for any occasion.', 25000, 
      'https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?auto=format&fit=crop&w=600&q=80',
      JSON.stringify(['https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?auto=format&fit=crop&w=600&q=80', 'https://images.unsplash.com/photo-1512496015851-a90fb38ba796?auto=format&fit=crop&w=600&q=80']), 1],
    ['Hair Styling', 'Hair', 'Creative and classic styling solutions from bouncy blowouts to sleek updos.', 10000, 
      'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=600&q=80',
      JSON.stringify(['https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=600&q=80', 'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=600&q=80']), 0],
    ['Hair Installation', 'Wigs', 'Seamless extensions and closures installed with care for a natural finish.', 20000, 
      'https://images.unsplash.com/photo-1519699047748-de8e457a634e?auto=format&fit=crop&w=600&q=80',
      JSON.stringify(['https://images.unsplash.com/photo-1519699047748-de8e457a634e?auto=format&fit=crop&w=600&q=80', 'https://images.unsplash.com/photo-1562322140-8baeececf3df?auto=format&fit=crop&w=600&q=80']), 1],
    ['Dreadlocks', 'Hair', 'New installations, retwists, and loc maintenance keeping your locs healthy and thriving.', 18000, 
      'https://images.unsplash.com/photo-1574621100236-d25b64cfd647?auto=format&fit=crop&w=600&q=80',
      JSON.stringify(['https://images.unsplash.com/photo-1574621100236-d25b64cfd647?auto=format&fit=crop&w=600&q=80']), 0],
    ['Wig Installation', 'Wigs', 'Professional wig installs with flawless edges, customised to fit your head perfectly.', 15000, 
      'https://images.unsplash.com/photo-1562322140-8baeececf3df?auto=format&fit=crop&w=600&q=80',
      JSON.stringify(['https://images.unsplash.com/photo-1562322140-8baeececf3df?auto=format&fit=crop&w=600&q=80', 'https://images.unsplash.com/photo-1519699047748-de8e457a634e?auto=format&fit=crop&w=600&q=80']), 1],
    ['Lash Tech', 'Beauty', 'Classic, volume, and hybrid lash extensions for eyes that captivate.', 12000, 
      'https://images.unsplash.com/photo-1583001809873-a1284d563dbe?auto=format&fit=crop&w=600&q=80',
      JSON.stringify(['https://images.unsplash.com/photo-1583001809873-a1284d563dbe?auto=format&fit=crop&w=600&q=80']), 0]
  ];
  defaultServices.forEach(s => insertService.run(...s));

  // Seed products
  db.prepare('DELETE FROM products').run();
  const insertProduct = db.prepare(`
    INSERT INTO products (name, category, description, details, ingredients, how_to_use, price, tag, image, images, is_featured)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const defaultProducts = [
    ['Silk Revival Shampoo', 'Hair Care', 'Sulphate-free cleansing formula enriched with argan oil for silky hair.', 'Formulated for dry and damaged hair to gently cleanse without stripping natural moisture.', 'Water, Argania Spinosa Kernel Oil, Silk Amino Acids, Hydrolyzed Wheat Protein, Coco-Glucoside.', 'Apply to wet hair, lather gently, rinse thoroughly with warm water. Repeat if necessary.', 4500, 'Bestseller', 
      'https://images.unsplash.com/photo-1535585209827-a15fcdbc4c2d?auto=format&fit=crop&w=600&q=80',
      JSON.stringify(['https://images.unsplash.com/photo-1535585209827-a15fcdbc4c2d?auto=format&fit=crop&w=600&q=80', 'https://images.unsplash.com/photo-1526947425960-945c6e72858f?auto=format&fit=crop&w=600&q=80']), 1],
    ['Gold Luxe Hair Cream', 'Hair Care', 'Rich leave-in cream that moisturises and defines curls while reducing frizz.', 'Deeply hydrating leave-in conditioner that seals moisture into coarse curls and textured hair.', 'Shea Butter, Jojoba Oil, Aloe Vera Extract, Tocopherol (Vitamin E), Essential Fragrance Blend.', 'Apply generously to damp or dry hair from roots to ends. Style as desired.', 3800, null, 
      'https://images.unsplash.com/photo-1608248597263-00079e96047a?auto=format&fit=crop&w=600&q=80',
      JSON.stringify(['https://images.unsplash.com/photo-1608248597263-00079e96047a?auto=format&fit=crop&w=600&q=80']), 1],
    ['Deep Hydration Conditioner', 'Hair Care', 'Intensive conditioning treatment that restores elasticity to all hair types.', 'Restores brittle, color-treated, or heat-damaged strands to silky, lustrous softness.', 'Deionized Water, Cetearyl Alcohol, Coconut Oil, Avocado Extract, Keratin Amino Acids.', 'After shampooing, apply from mid-lengths to ends. Leave for 3-5 minutes, then rinse cleanly.', 4200, 'New', 
      'https://images.unsplash.com/photo-1526947425960-945c6e72858f?auto=format&fit=crop&w=600&q=80',
      JSON.stringify(['https://images.unsplash.com/photo-1526947425960-945c6e72858f?auto=format&fit=crop&w=600&q=80', 'https://images.unsplash.com/photo-1535585209827-a15fcdbc4c2d?auto=format&fit=crop&w=600&q=80']), 0],
    ['Velvet Body Cream', 'Body Care', 'Luxurious body cream with shea butter and vitamin E for deeply nourished skin.', 'Ultra-rich body butter that melts into skin for 24-hour intense glow and hydration.', 'Unrefined Raw Shea Butter, Sweet Almond Oil, Cocoa Butter, Rosehip Seed Oil, Glycerin.', 'Massage into skin immediately after showering for best absorption.', 5500, null, 
      'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=600&q=80',
      JSON.stringify(['https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=600&q=80']), 1],
    ['Scalp Revival Oil', 'Oils', 'Lightweight scalp oil with black seed and castor oil blend for scalp health.', 'Stimulates hair follicles, reduces scalp flaking, and promotes thicker edge growth.', 'Black Seed Oil, Jamaican Black Castor Oil, Peppermint Essential Oil, Rosemary Leaf Extract.', 'Massage 3-5 drops directly onto scalp 3 times a week.', 3500, 'Organic', 
      'https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=600&q=80',
      JSON.stringify(['https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=600&q=80']), 1],
    ['Keratin Hair Treatment', 'Treatments', 'Professional-grade keratin treatment that transforms damaged hair.', 'Salons-strength smooth out treatment that eliminates frizz for up to 12 weeks.', 'Hydrolyzed Keratin Protein, Amino Acid Matrix, Argan Oil, Macadamia Nut Oil.', 'Apply to cleansed hair, blow-dry and seal with a flat iron at recommended heat settings.', 8500, null, 
      'https://images.unsplash.com/photo-1527799820374-dcf8d9d4a388?auto=format&fit=crop&w=600&q=80',
      JSON.stringify(['https://images.unsplash.com/photo-1527799820374-dcf8d9d4a388?auto=format&fit=crop&w=600&q=80']), 0]
  ];
  defaultProducts.forEach(p => insertProduct.run(...p));
}

initDatabase();
module.exports = db;
