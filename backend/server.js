require('dotenv').config();

const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const nodemailer = require('nodemailer');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'eventify-dev-secret-key-2024';

// ✅ FIX: Fail fast if critical env vars are missing
if (!JWT_SECRET) {
  console.error('❌ FATAL: JWT_SECRET is not set in .env file');
  process.exit(1);
}

// ─── Email Transporter ───────────────────────────────────────────────────────
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

// Helper: send verification email
async function sendVerificationEmail(email, name, token) {
  const verifyUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/verify-email?token=${token}`;
  
  // Always log the URL for development/testing (even if SMTP is not configured)
  console.log('\n📧 Verification Email:');
  console.log('   To:', email);
  console.log('   URL:', verifyUrl);
  console.log('   (If SMTP is not configured, use this URL manually)\n');
  
  // Only attempt to send if SMTP is configured
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER) {
    console.log('⚠️  SMTP not configured — email not sent. Use the URL above to verify manually.');
    return { success: false, verifyUrl, reason: 'SMTP not configured' };
  }
  
  await transporter.sendMail({
    from: process.env.SMTP_FROM || 'Eventify <noreply@eventify.com>',
    to: email,
    subject: 'Verify your Eventify account',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #7c3aed;">Welcome to Eventify, ${name}!</h2>
        <p>Thank you for registering. Please verify your email address to activate your account.</p>
        <a href="${verifyUrl}" 
           style="display: inline-block; background: #7c3aed; color: white; 
                  padding: 12px 24px; border-radius: 8px; text-decoration: none; 
                  margin: 16px 0;">
          Verify Email Address
        </a>
        <p style="color: #666; font-size: 14px;">This link expires in 24 hours.</p>
        <p style="color: #666; font-size: 14px;">If you did not register, ignore this email.</p>
      </div>
    `,
  });
  
  return { success: true, verifyUrl };
}

// Helper: send password reset email
async function sendPasswordResetEmail(email, name, token) {
  const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password?token=${token}`;

  // Always log the URL for development/testing
  console.log('\n🔑 Password Reset Email:');
  console.log('   To:', email);
  console.log('   URL:', resetUrl);
  console.log('   (If SMTP is not configured, use this URL manually)\n');

  // Only attempt to send if SMTP is configured
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER) {
    console.log('⚠️  SMTP not configured — email not sent. Use the URL above to reset manually.');
    return { success: false, resetUrl, reason: 'SMTP not configured' };
  }

  await transporter.sendMail({
    from: process.env.SMTP_FROM || 'Eventify <noreply@eventify.com>',
    to: email,
    subject: 'Reset your Eventify password',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #7c3aed;">Password Reset Request</h2>
        <p>Hi ${name}, we received a request to reset your Eventify password.</p>
        <a href="${resetUrl}"
           style="display: inline-block; background: #7c3aed; color: white;
                  padding: 12px 24px; border-radius: 8px; text-decoration: none;
                  margin: 16px 0;">
          Reset Password
        </a>
        <p style="color: #666; font-size: 14px;">This link expires in 1 hour.</p>
        <p style="color: #666; font-size: 14px;">If you did not request this, ignore this email. Your password will not change.</p>
      </div>
    `,
  });

  return { success: true, resetUrl };
}


// Serve the dashboard at root endpoint
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'dashboard.html'));
});

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
}));
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => cb(null, `${Date.now()}${path.extname(file.originalname)}`),
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|gif/;
    if (allowed.test(path.extname(file.originalname).toLowerCase()) && allowed.test(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only image files (jpeg, jpg, png, gif) are allowed'));
    }
  },
});

// ✅ FIX: Database connection pool using env variables
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306'),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'eventify',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

// ✅ NEW: Test DB connection on startup
pool.getConnection()
  .then(async (conn) => {
    console.log('✅ Database connected successfully');
    
    // Run migrations to ensure columns exist (MySQL compatible - ignore errors if columns exist)
    
    // REMOVED: Vendor profile_picture migration (no longer used)
    
    // Migration: Create customers table if not exists
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS customers (
          id INT AUTO_INCREMENT PRIMARY KEY,
          user_id INT NOT NULL UNIQUE,
          phone VARCHAR(50),
          address TEXT,
          profile_picture VARCHAR(500) DEFAULT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
      `);
      console.log('✅ Migration: customers table created');
    } catch (migrationError) {
      if (migrationError.code !== 'ER_TABLE_EXISTS_ERROR') {
        console.log('ℹ️  customers table creation:', migrationError.message);
      }
    }
    
    // Migration: Create admin table if not exists (renamed from admins)
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS admin (
          id INT AUTO_INCREMENT PRIMARY KEY,
          user_id INT NOT NULL UNIQUE,
          email VARCHAR(255) UNIQUE NOT NULL,
          password VARCHAR(255) NOT NULL,
          name VARCHAR(255) NOT NULL,
          profile_picture VARCHAR(500) DEFAULT NULL,
          dashboard_features JSON,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
      `);
      console.log('✅ Migration: admin table created');
    } catch (migrationError) {
      if (migrationError.code !== 'ER_TABLE_EXISTS_ERROR') {
        console.log('ℹ️  admin table creation:', migrationError.message);
      }
    }
    
    // Migration: Add profile_picture to admin table if not exists
    try {
      await pool.query('ALTER TABLE admin ADD COLUMN profile_picture VARCHAR(500) DEFAULT NULL');
      console.log('✅ Migration: profile_picture column added to admin table');
    } catch (migrationError) {
      if (migrationError.code === 'ER_DUP_FIELDNAME') {
        console.log('ℹ️  profile_picture column already exists in admin');
      } else {
        console.log('ℹ️  admin profile_picture migration:', migrationError.message);
      }
    }
    
    // Insert default admin if not exists (use env variables)
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@eventify.com';
    const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
    const hashedAdminPassword = await bcrypt.hash(adminPassword, 10);
    
    // First create a user for admin
    const [existingAdminUser] = await pool.query('SELECT id FROM users WHERE email = ?', [adminEmail]);
    let adminUserId;
    
    if (existingAdminUser.length === 0) {
      const [userResult] = await pool.query(
        'INSERT INTO users (email, password, name, role) VALUES (?, ?, ?, ?)',
        [adminEmail, hashedAdminPassword, 'Admin User', 'admin']
      );
      adminUserId = userResult.insertId;
    } else {
      adminUserId = existingAdminUser[0].id;
    }
    
    // Check if admin exists in admin table
    const [existingAdmin] = await pool.query('SELECT id FROM admin WHERE email = ?', [adminEmail]);
    if (existingAdmin.length === 0) {
        const defaultFeatures = JSON.stringify({
        users: true,
        vendors: true,
        bookings: true,
        services: true,
        reviews: true,
        testimonials: true,
        faqs: true,
        content: true,
        analytics: true
      });
      await pool.query(
        'INSERT INTO admin (user_id, email, password, name, dashboard_features) VALUES (?, ?, ?, ?, ?)',
        [adminUserId, adminEmail, hashedAdminPassword, 'Admin User', defaultFeatures]
      );
      console.log('✅ Default admin created');
    }
    
    // Migration: Add customer_id to success_stories
    try {
      await pool.query('ALTER TABLE success_stories ADD COLUMN customer_id INT DEFAULT NULL');
      console.log('✅ Migration: customer_id column added to success_stories');
    } catch (migrationError) {
      if (migrationError.code !== 'ER_DUP_FIELDNAME') {
        console.log('ℹ️  customer_id column:', migrationError.message);
      }
    }
    
    // Migration: Add rating to success_stories
    try {
      await pool.query('ALTER TABLE success_stories ADD COLUMN rating INT DEFAULT 5');
    } catch (migrationError) {
      if (migrationError.code !== 'ER_DUP_FIELDNAME') {
        console.log('ℹ️  rating column:', migrationError.message);
      }
    }
    
    // Migration: Add is_verified to success_stories
    try {
      await pool.query("ALTER TABLE success_stories ADD COLUMN is_verified ENUM('pending', 'approved', 'rejected') DEFAULT 'pending'");
      console.log('✅ Migration: is_verified column added');
    } catch (migrationError) {
      if (migrationError.code !== 'ER_DUP_FIELDNAME') {
        console.log('ℹ️  is_verified column:', migrationError.message);
      }
    }
    
    // Migration: Create featured_vendors table
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS featured_vendors (
          id INT AUTO_INCREMENT PRIMARY KEY,
          vendor_id INT NOT NULL,
          service_id INT,
          display_order INT DEFAULT 0,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (vendor_id) REFERENCES users(id) ON DELETE CASCADE,
          FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE SET NULL
        )
      `);
      console.log('✅ Migration: featured_vendors table created');
    } catch (migrationError) {
      if (migrationError.code !== 'ER_TABLE_EXISTS_ERROR') {
        console.log('ℹ️  featured_vendors table creation:', migrationError.message);
      }
    }
    
    // Migration: Add contact_email to vendor_profiles
    try {
      await pool.query('ALTER TABLE vendor_profiles ADD COLUMN contact_email VARCHAR(255) DEFAULT NULL');
      console.log('✅ Migration: contact_email column added to vendor_profiles');
    } catch (migrationError) {
      if (migrationError.code !== 'ER_DUP_FIELDNAME') {
        console.log('ℹ️  contact_email column:', migrationError.message);
      }
    }
    
    // Migration: Add phone to vendor_profiles
    try {
      await pool.query('ALTER TABLE vendor_profiles ADD COLUMN phone VARCHAR(50) DEFAULT NULL');
      console.log('✅ Migration: phone column added to vendor_profiles');
    } catch (migrationError) {
      if (migrationError.code !== 'ER_DUP_FIELDNAME') {
        console.log('ℹ️  phone column:', migrationError.message);
      }
    }
    
    // Migration: Add location to vendor_profiles
    try {
      await pool.query('ALTER TABLE vendor_profiles ADD COLUMN location VARCHAR(255) DEFAULT NULL');
      console.log('✅ Migration: location column added to vendor_profiles');
    } catch (migrationError) {
      if (migrationError.code !== 'ER_DUP_FIELDNAME') {
        console.log('ℹ️  location column:', migrationError.message);
      }
    }
    
    // Migration: Add description to vendor_profiles
    try {
      await pool.query('ALTER TABLE vendor_profiles ADD COLUMN description TEXT DEFAULT NULL');
      console.log('✅ Migration: description column added to vendor_profiles');
    } catch (migrationError) {
      if (migrationError.code !== 'ER_DUP_FIELDNAME') {
        console.log('ℹ️  description column:', migrationError.message);
      }
    }
    
// Migration: Add rating to vendor_profiles
    try {
      await pool.query('ALTER TABLE vendor_profiles ADD COLUMN rating DECIMAL(3,2) DEFAULT 0.00');
      console.log('✅ Migration: rating column added to vendor_profiles');
    } catch (migrationError) {
      if (migrationError.code !== 'ER_DUP_FIELDNAME') {
        console.log('ℹ️  rating column:', migrationError.message);
      }
    }
    
    // Migration: Add testimonial_count to vendor_profiles
    try {
      await pool.query('ALTER TABLE vendor_profiles ADD COLUMN testimonial_count INT DEFAULT 0');
      console.log('✅ Migration: testimonial_count column added to vendor_profiles');
    } catch (migrationError) {
      if (migrationError.code !== 'ER_DUP_FIELDNAME') {
        console.log('ℹ️  testimonial_count column:', migrationError.message);
      }
    }
    
    // Migration: Add 'admin' role to users table and update existing admin
    try {
      // First, try to update any existing admin user from 'vendor' to 'admin'
      await pool.query('UPDATE users SET role = "admin" WHERE email = "admin@eventify.com"');
      console.log('✅ Migration: admin user role updated to admin');
    } catch (migrationError) {
      console.log('ℹ️  admin user update:', migrationError.message);
    }
    
    try {
      // Then add 'admin' to the role ENUM
      await pool.query('ALTER TABLE users MODIFY COLUMN role ENUM("customer", "vendor", "admin") NOT NULL DEFAULT "customer"');
      console.log('✅ Migration: admin role added to users table');
    } catch (migrationError) {
      if (migrationError.code !== 'ER_DUP_FIELDNAME') {
        console.log('ℹ️  admin role ENUM:', migrationError.message);
      }
    }
    
    // Migration: Create messages table
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS messages (
          id INT AUTO_INCREMENT PRIMARY KEY,
          sender_id INT NOT NULL,
          receiver_id INT NOT NULL,
          booking_id INT,
          subject VARCHAR(255),
          message TEXT NOT NULL,
          is_read BOOLEAN DEFAULT FALSE,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
          FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE,
          FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE SET NULL
        )
      `);
      console.log('✅ Migration: messages table created');
    } catch (migrationError) {
      if (migrationError.code !== 'ER_TABLE_EXISTS_ERROR') {
        console.log('ℹ️  messages table creation:', migrationError.message);
      }
    }
    

    
    // Migration: Add is_done column to bookings table
    try {
      await pool.query('ALTER TABLE bookings ADD COLUMN is_done BOOLEAN DEFAULT FALSE');
      console.log('✅ Migration: is_done column added to bookings');
    } catch (migrationError) {
      if (migrationError.code !== 'ER_DUP_FIELDNAME') {
        console.log('ℹ️  is_done column:', migrationError.message);
      }
    }
    // Migration: Add persons, message, price_per_person, total_amount to bookings
    try {
      await pool.query('ALTER TABLE bookings ADD COLUMN persons INT DEFAULT NULL');
      console.log('✅ Migration: persons column added to bookings');
    } catch (migrationError) {
      console.log('ℹ️  bookings persons column:', migrationError.message);
    }
    try {
      await pool.query('ALTER TABLE bookings ADD COLUMN price_per_person DECIMAL(10,2) DEFAULT NULL');
      console.log('✅ Migration: price_per_person column added to bookings');
    } catch (migrationError) {
      console.log('ℹ️  bookings price_per_person column:', migrationError.message);
    }
    try {
      await pool.query('ALTER TABLE bookings ADD COLUMN total_amount DECIMAL(10,2) DEFAULT NULL');
      console.log('✅ Migration: total_amount column added to bookings');
    } catch (migrationError) {
      console.log('ℹ️  bookings total_amount column:', migrationError.message);
    }
    try {
      await pool.query("ALTER TABLE bookings ADD COLUMN message TEXT DEFAULT NULL");
      console.log('✅ Migration: message column added to bookings');
    } catch (migrationError) {
      console.log('ℹ️  bookings message column:', migrationError.message);
    }
    try {
      await pool.query('ALTER TABLE bookings ADD COLUMN vendor_done BOOLEAN DEFAULT FALSE');
      console.log('✅ Migration: vendor_done column added to bookings');
    } catch (migrationError) {
      console.log('ℹ️  bookings vendor_done column:', migrationError.message);
    }
    try {
      await pool.query('ALTER TABLE bookings ADD COLUMN customer_done BOOLEAN DEFAULT FALSE');
      console.log('✅ Migration: customer_done column added to bookings');
    } catch (migrationError) {
      console.log('ℹ️  bookings customer_done column:', migrationError.message);
    }
    
    // Migration: Create booking_ratings table to track ratings
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS booking_ratings (
          id INT AUTO_INCREMENT PRIMARY KEY,
          booking_id INT NOT NULL,
          customer_id INT NOT NULL,
          service_id INT NOT NULL,
          rated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
          FOREIGN KEY (customer_id) REFERENCES customers(user_id) ON DELETE CASCADE,
          FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE CASCADE,
          UNIQUE KEY unique_booking_rating (booking_id)
        )
      `);
      console.log('✅ Migration: booking_ratings table created');
    } catch (migrationError) {
      if (migrationError.code !== 'ER_TABLE_EXISTS_ERROR') {
        console.log('ℹ️  booking_ratings table:', migrationError.message);
      }
    }
    
    // Migration: Create favourites table for customer favorites
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS favourites (
          id INT AUTO_INCREMENT PRIMARY KEY,
          customer_id INT NOT NULL,
          service_id INT NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (customer_id) REFERENCES customers(user_id) ON DELETE CASCADE,
          FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE CASCADE,
          UNIQUE KEY unique_favourite (customer_id, service_id)
        )
      `);
      console.log('✅ Migration: favourites table created');
    } catch (migrationError) {
      if (migrationError.code !== 'ER_TABLE_EXISTS_ERROR') {
        console.log('ℹ️  favourites table creation:', migrationError.message);
      }
    }
    
    // Migration: Add index for favourites table
    try {
      await pool.query('CREATE INDEX idx_favourites_customer ON favourites(customer_id)');
      console.log('✅ Migration: favourites customer index created');
    } catch (migrationError) {
      if (migrationError.code !== 'ER_DUP_KEYNAME') {
        console.log('ℹ️  favourites customer index:', migrationError.message);
      }
    }
    
    // Migration: Create booking_requests table for custom quote system
    try {
      await pool.query(`
CREATE TABLE IF NOT EXISTS booking_requests (
          id                  INT AUTO_INCREMENT PRIMARY KEY,
          customer_id         INT NOT NULL,
          vendor_id           INT NOT NULL,
          service_id          INT NOT NULL,
          number_of_persons   INT DEFAULT NULL,
          event_date          DATE NOT NULL,
          notes               TEXT,
          quoted_price        DECIMAL(10,2) DEFAULT NULL,
          quote_notes         TEXT DEFAULT NULL,
          total_amount        DECIMAL(10,2) DEFAULT NULL,
          status              ENUM('quote_requested', 'quote_sent', 'confirmed', 'vendor_done', 'customer_done', 'completed', 'rejected') DEFAULT 'quote_requested',
          vendor_done         BOOLEAN DEFAULT FALSE,
          customer_done       BOOLEAN DEFAULT FALSE,
          created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          FOREIGN KEY (customer_id) REFERENCES customers(user_id) ON DELETE CASCADE,
          FOREIGN KEY (vendor_id) REFERENCES users(id) ON DELETE CASCADE,
          FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE CASCADE
        )
      `);
      console.log('✅ Migration: booking_requests table created');
    } catch (migrationError) {
      if (migrationError.code !== 'ER_TABLE_EXISTS_ERROR') {
        console.log('ℹ️  booking_requests table creation:', migrationError.message);
      } else {
      console.log('ℹ️  booking_requests table already exists');

      // Add missing columns if they don't exist
      const addColumns = [
        'ALTER TABLE booking_requests ADD COLUMN total_amount DECIMAL(10,2) DEFAULT NULL',
        'ALTER TABLE booking_requests ADD COLUMN vendor_done BOOLEAN DEFAULT FALSE',
        'ALTER TABLE booking_requests ADD COLUMN customer_done BOOLEAN DEFAULT FALSE',
        "ALTER TABLE booking_requests MODIFY COLUMN status ENUM('quote_requested', 'quote_sent', 'confirmed', 'vendor_done', 'customer_done', 'completed', 'rejected') DEFAULT 'quote_requested'"
      ];

      for (const sql of addColumns) {
        try {
          await pool.query(sql);
          console.log('✅ Added column to booking_requests:', sql.split(' ')[3] || 'status');
        } catch (colError) {
          if (colError.code === 'ER_DUP_FIELDNAME' || colError.code === 'ER_BAD_FIELD_ERROR') {
            console.log('ℹ️  Column already exists:', colError.message.split(' ')[-1]);
          } else {
            console.log('ℹ️  Column migration:', colError.message);
          }
        }
      }
    }
  
    }
    
    // Migration: Add indexes for booking_requests table
    try {
      await pool.query('CREATE INDEX idx_booking_requests_customer ON booking_requests(customer_id)');
      console.log('✅ Migration: booking_requests customer index created');
    } catch (migrationError) {
      if (migrationError.code !== 'ER_DUP_KEYNAME') {
        console.log('ℹ️  booking_requests customer index:', migrationError.message);
      }
    }
    
    try {
      await pool.query('CREATE INDEX idx_booking_requests_vendor ON booking_requests(vendor_id)');
      console.log('✅ Migration: booking_requests vendor index created');
    } catch (migrationError) {
      if (migrationError.code !== 'ER_DUP_KEYNAME') {
        console.log('ℹ️  booking_requests vendor index:', migrationError.message);
      }
    }
    
    try {
      await pool.query('CREATE INDEX idx_booking_requests_status ON booking_requests(status)');
      console.log('✅ Migration: booking_requests status index created');
    } catch (migrationError) {
      if (migrationError.code !== 'ER_DUP_KEYNAME') {
        console.log('ℹ️  booking_requests status index:', migrationError.message);
      }
    }
    
    // Migration: Add email verification columns to users table
    try {
      await pool.query('ALTER TABLE users ADD COLUMN is_verified BOOLEAN DEFAULT FALSE');
      console.log('✅ Migration: is_verified column added to users');
    } catch (migrationError) {
      if (migrationError.code === 'ER_DUP_FIELDNAME') {
        console.log('ℹ️  is_verified column already exists in users');
      } else {
        console.log('ℹ️  is_verified migration:', migrationError.message);
      }
    }

    try {
      await pool.query('ALTER TABLE users ADD COLUMN verification_token VARCHAR(255) DEFAULT NULL');
      console.log('✅ Migration: verification_token column added to users');
    } catch (migrationError) {
      if (migrationError.code === 'ER_DUP_FIELDNAME') {
        console.log('ℹ️  verification_token column already exists in users');
      } else {
        console.log('ℹ️  verification_token migration:', migrationError.message);
      }
    }

    try {
      await pool.query('ALTER TABLE users ADD COLUMN verification_token_expires TIMESTAMP NULL');
      console.log('✅ Migration: verification_token_expires column added to users');
    } catch (migrationError) {
      if (migrationError.code === 'ER_DUP_FIELDNAME') {
        console.log('ℹ️  verification_token_expires column already exists in users');
      } else {
        console.log('ℹ️  verification_token_expires migration:', migrationError.message);
      }
    }

    // Migration: Add reset_token column to users table
    try {
      await pool.query('ALTER TABLE users ADD COLUMN reset_token VARCHAR(255) DEFAULT NULL');
      console.log('✅ Migration: reset_token column added to users');
    } catch (migrationError) {
      if (migrationError.code === 'ER_DUP_FIELDNAME') {
        console.log('ℹ️  reset_token column already exists in users');
      } else {
        console.log('ℹ️  reset_token migration:', migrationError.message);
      }
    }

    // Migration: Add reset_token_expires column to users table
    try {
      await pool.query('ALTER TABLE users ADD COLUMN reset_token_expires TIMESTAMP NULL');
      console.log('✅ Migration: reset_token_expires column added to users');
    } catch (migrationError) {
      if (migrationError.code === 'ER_DUP_FIELDNAME') {
        console.log('ℹ️  reset_token_expires column already exists in users');
      } else {
        console.log('ℹ️  reset_token_expires migration:', migrationError.message);
      }
    }

    // Migration: Add unique constraint to email column in users table
    try {
      await pool.query('ALTER TABLE users ADD UNIQUE INDEX idx_users_email_unique (email)');
      console.log('✅ Migration: unique constraint added to users.email');
    } catch (migrationError) {
      if (migrationError.code === 'ER_DUP_KEYNAME' || migrationError.code === 'ER_CANT_CREATE_TABLE') {
        console.log('ℹ️  unique constraint already exists on users.email');
      } else {
        console.log('ℹ️  email unique constraint migration:', migrationError.message);
      }
    }

    // Pre-verify all existing users so they are not locked out
    try {
      await pool.query('UPDATE users SET is_verified = TRUE WHERE is_verified = FALSE OR is_verified IS NULL');
      console.log('✅ Migration: existing users pre-verified');
    } catch (migrationError) {
      console.log('ℹ️  Existing users pre-verify:', migrationError.message);
    }

    // Migration: Drop unique_review(customer_id, service_id) from reviews.
    // This allows a customer to rate the same service for each separate booking.
    // The per-booking uniqueness is enforced by unique_review_per_booking(customer_id, booking_id).
    try {
      await pool.query('ALTER TABLE reviews DROP INDEX unique_review');
      console.log('✅ Migration: dropped reviews unique_review(customer_id, service_id)');
    } catch (migrationError) {
      if (migrationError.code === 'ER_CANT_DROP_FIELD_OR_KEY') {
        console.log('ℹ️  reviews unique_review index already dropped');
      } else {
        console.log('ℹ️  reviews unique_review drop:', migrationError.message);
      }
    }

        conn.release();
  })
  .catch((err) => {
    console.error('❌ Database connection failed:', err.message);
    console.error('   Check your .env DB_* variables and make sure MySQL is running.');
    process.exit(1);
  });

// ─── Auth Middleware ─────────────────────────────────────────────────────────

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Access token required' });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: 'Invalid or expired token' });
    req.user = user;
    next();
  });
};

const requireAdmin = async (req, res, next) => {
  try {
    // Allow special admin-1 ID or admin@eventify.com email (from env login)
    if (req.user.id === 'admin-1' || req.user.email === 'admin@eventify.com') {
      return next();
    }
    
    // Check if user exists in admin table
    const [admins] = await pool.query('SELECT id FROM admin WHERE user_id = ?', [req.user.id]);
    if (admins.length === 0) {
      return res.status(403).json({ error: 'Admin access required' });
    }
    next();
  } catch (error) {
    console.error('Admin check error:', error);
    return res.status(500).json({ error: 'Server error' });
  }
};



// ─── AUTH ROUTES ─────────────────────────────────────────────────────────────

// Register
app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password, name, role, tier } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    if (!email || !password || !name || !role) {
      return res.status(400).json({ error: 'All fields are required' });
    }
    if (!['customer', 'vendor'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role. Must be customer or vendor.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    // Validate tier for vendors
    const validTiers = ['basic', 'professional', 'enterprise'];
    const subscriptionTier = role === 'vendor' && tier && validTiers.includes(tier) ? tier : 'basic';

    const [existingUsers] = await pool.query(
      'SELECT id FROM users WHERE email = ?',
      [normalizedEmail]
    );

    if (existingUsers.length > 0) {
      return res.status(409).json({
        error: 'An account with this email already exists. Please sign in instead.'
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      'INSERT INTO users (email, password, name, role) VALUES (?, ?, ?, ?)',
      [normalizedEmail, hashedPassword, name, role]
    );

    if (role === 'vendor') {
      await pool.query(
        'INSERT INTO vendor_profiles (user_id, subscription_tier) VALUES (?, ?)',
        [result.insertId, subscriptionTier]
      );
    }

    // Create customer record for customers
    if (role === 'customer') {
      await pool.query(
        'INSERT INTO customers (user_id) VALUES (?)',
        [result.insertId]
      );
    }

    // Generate verification token
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const expires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    // Save token to DB
    await pool.query(
      'UPDATE users SET verification_token = ?, verification_token_expires = ? WHERE id = ?',
      [verificationToken, expires, result.insertId]
    );

    // Send verification email (non-blocking)
    const emailResult = await sendVerificationEmail(normalizedEmail, name, verificationToken).catch(err => {
      console.error('Failed to send verification email:', err.message);
      return { success: false, verifyUrl: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/verify-email?token=${verificationToken}`, reason: err.message };
    });

    // Return success WITHOUT token — user must verify first
    res.status(201).json({
      message: 'Registration successful! Please check your email to verify your account.',
      requiresVerification: true,
      verifyUrl: emailResult.verifyUrl, // For development/testing
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ error: 'Server error during registration' });
  }
});

// Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const body = req.body || {};               // ← guard against undefined body
    const { email, password } = body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const normalizedEmail = email.toLowerCase().trim();

    // ✅ Admin login uses env variable for security
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@eventify.com';
    const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';

    if (normalizedEmail === adminEmail && password === adminPassword) {
      const token = jwt.sign({ id: 'admin-1', email: normalizedEmail, role: 'admin' }, JWT_SECRET, { expiresIn: '7d' });
      return res.json({
        token,
        user: { id: 'admin-1', email: normalizedEmail, name: 'Admin User', role: 'admin' },
      });
    }

    const [users] = await pool.query('SELECT * FROM users WHERE email = ?', [normalizedEmail]);
    if (users.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const user = users[0];
    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Check if user is verified (skip for admin accounts)
    if (!user.is_verified && user.role !== 'admin') {
      return res.status(403).json({
        error: 'Please verify your email address before logging in. Check your inbox.'
      });
    }

    // Ensure role is included in the token - get from database role field, fallback to customer
    const userRole = user.role || 'customer';
    
    const token = jwt.sign(
      { id: user.id, email: user.email, role: userRole },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    // ✅ FIX: Ensure role is explicitly returned in response - query users table for role
    const [userWithRole] = await pool.query(
      'SELECT id, email, name, role FROM users WHERE id = ?',
      [user.id]
    );
    const responseUser = userWithRole[0] || { id: user.id, email: user.email, name: user.name, role: userRole };

    res.json({
      token,
      user: responseUser,
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Server error during login' });
  }
});

// Verify email
app.get('/api/auth/verify-email', async (req, res) => {
  try {
    const { token } = req.query;
    if (!token) return res.status(400).json({ error: 'Token is required' });

    const [users] = await pool.query(
      `SELECT id, email, name, verification_token_expires 
       FROM users 
       WHERE verification_token = ? AND is_verified = FALSE`,
      [token]
    );

    if (users.length === 0) {
      return res.status(400).json({ error: 'Invalid or already used verification link' });
    }

    const user = users[0];

    // Check expiry
    if (new Date() > new Date(user.verification_token_expires)) {
      return res.status(400).json({ error: 'Verification link has expired. Please register again.' });
    }

    // Mark as verified
    await pool.query(
      'UPDATE users SET is_verified = TRUE, verification_token = NULL, verification_token_expires = NULL WHERE id = ?',
      [user.id]
    );

    res.json({ message: 'Email verified successfully! You can now log in.' });
  } catch (error) {
    console.error('Verify email error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Forgot password
app.post('/api/auth/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Email is required' });

    const normalizedEmail = email.toLowerCase().trim();

    const [users] = await pool.query(
      'SELECT id, name, email FROM users WHERE email = ?',
      [normalizedEmail]
    );

    // Always return success even if email not found (security best practice)
    if (users.length === 0) {
      return res.json({ message: 'If that email exists, a reset link has been sent.' });
    }

    const user = users[0];
    const resetToken = crypto.randomBytes(32).toString('hex');
    const expires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await pool.query(
      'UPDATE users SET reset_token = ?, reset_token_expires = ? WHERE id = ?',
      [resetToken, expires, user.id]
    );

    // Log URL for development if SMTP not configured
    console.log(`\n🔑 Password Reset:\n   To: ${normalizedEmail}\n   URL: ${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password?token=${resetToken}\n`);

    try {
      await sendPasswordResetEmail(user.email, user.name, resetToken);
      console.log('✅ Reset email sent to:', normalizedEmail);
    } catch (emailErr) {
      console.error('⚠️ SMTP not configured — email not sent. Use the URL above.');
    }

    res.json({ message: 'If that email exists, a reset link has been sent.' });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Reset password
app.post('/api/auth/reset-password', async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    if (!token || !newPassword) {
      return res.status(400).json({ error: 'Token and new password are required' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const [users] = await pool.query(
      'SELECT id, email FROM users WHERE reset_token = ? AND reset_token_expires > NOW()',
      [token]
    );

    if (users.length === 0) {
      return res.status(400).json({ error: 'Invalid or expired reset link. Please request a new one.' });
    }

    const hashed = await bcrypt.hash(newPassword, 10);

    await pool.query(
      'UPDATE users SET password = ?, reset_token = NULL, reset_token_expires = NULL WHERE id = ?',
      [hashed, users[0].id]
    );

    res.json({ message: 'Password reset successfully! You can now log in.' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get current user - with timeout to prevent hanging
app.get('/api/auth/me', authenticateToken, async (req, res) => {
  try {
    // Admin users - fetch from admin table
    if (req.user.id === 'admin-1' || req.user.email === 'admin@eventify.com') {
      const adminEmail = req.user.email || 'admin@eventify.com';
      
      // Try to fetch admin from admin table
      const [admins] = await pool.query('SELECT * FROM admin WHERE email = ?', [adminEmail]);
      
      if (admins.length > 0) {
        const admin = admins[0];
        return res.json({ 
          id: admin.user_id, 
          email: admin.email, 
          name: admin.name, 
          role: 'admin',
          profile_picture: admin.profile_picture || null
        });
      }
      
      // Fallback if admin not in admin table
      return res.json({ id: 'admin-1', email: 'admin@eventify.com', name: 'Admin User', role: 'admin' });
    }
    
    // Set a timeout for database queries
    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error('Database query timeout')), 5000)
    );
    
    const queryPromise = pool.query('SELECT id, email, name, role, profile_picture FROM users WHERE id = ?', [req.user.id]);
    
    const [users] = await Promise.race([queryPromise, timeoutPromise]);
    
    if (users.length === 0) return res.status(404).json({ error: 'User not found' });
    res.json(users[0]);
  } catch (error) {
    console.error('Get user error:', error);
    // For admin users, return cached data even if DB is down
    if (req.user.id === 'admin-1') {
      return res.json({ id: 'admin-1', email: 'admin@eventify.com', name: 'Admin User', role: 'admin' });
    }
    res.status(500).json({ error: 'Server error - database connection issue' });
  }
});

// ─── PROFILE PICTURE ROUTES ───────────────────────────────────────────────────

// Upload profile picture - handles both regular users and admin users
app.post('/api/users/profile-picture', authenticateToken, upload.single('profilePicture'), async (req, res) => {
  try {
    const profilePicture = req.file ? `/uploads/${req.file.filename}` : null;
    
    if (!profilePicture) {
      return res.status(400).json({ error: 'No image file provided' });
    }
    
    // Check if this is an admin user (id is 'admin-1' or email is admin@eventify.com)
    const isAdmin = req.user.id === 'admin-1' || req.user.email === 'admin@eventify.com';
    
    if (isAdmin) {
      // For admin users, store profile picture in admin table
      const adminEmail = req.user.email || 'admin@eventify.com';
      
      // Get current profile picture to delete old file
      const [admins] = await pool.query('SELECT profile_picture FROM admin WHERE email = ?', [adminEmail]);
      const oldPicture = admins.length > 0 ? admins[0].profile_picture : null;
      
      // Update with new profile picture
      await pool.query('UPDATE admin SET profile_picture = ?, updated_at = NOW() WHERE email = ?', [profilePicture, adminEmail]);
      
      // Delete old file if exists and not a default
      if (oldPicture && oldPicture.startsWith('/uploads/')) {
        const oldFilePath = path.join(__dirname, oldPicture);
        if (fs.existsSync(oldFilePath)) {
          fs.unlinkSync(oldFilePath);
        }
      }
      
      res.json({ profilePicture, message: 'Admin profile picture updated successfully' });
    } else {
      // For regular users, store profile picture in users table
      // Get current profile picture to delete old file
      const [users] = await pool.query('SELECT profile_picture FROM users WHERE id = ?', [req.user.id]);
      const oldPicture = users.length > 0 ? users[0].profile_picture : null;
      
      // Update with new profile picture
      await pool.query('UPDATE users SET profile_picture = ? WHERE id = ?', [profilePicture, req.user.id]);
      
      // Delete old file if exists and not a default
      if (oldPicture && oldPicture.startsWith('/uploads/')) {
        const oldFilePath = path.join(__dirname, oldPicture);
        if (fs.existsSync(oldFilePath)) {
          fs.unlinkSync(oldFilePath);
        }
      }
      
      res.json({ profilePicture, message: 'Profile picture updated successfully' });
    }
  } catch (error) {
    console.error('Upload profile picture error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete profile picture - handles both regular users and admin users
app.delete('/api/users/profile-picture', authenticateToken, async (req, res) => {
  try {
    // Check if this is an admin user (id is 'admin-1' or email is admin@eventify.com)
    const isAdmin = req.user.id === 'admin-1' || req.user.email === 'admin@eventify.com';
    
    if (isAdmin) {
      // For admin users, delete profile picture from admin table
      const adminEmail = req.user.email || 'admin@eventify.com';
      
      // Get current profile picture
      const [admins] = await pool.query('SELECT profile_picture FROM admin WHERE email = ?', [adminEmail]);
      const oldPicture = admins.length > 0 ? admins[0].profile_picture : null;
      
      // Update to remove profile picture
      await pool.query('UPDATE admin SET profile_picture = NULL, updated_at = NOW() WHERE email = ?', [adminEmail]);
      
      // Delete old file if exists
      if (oldPicture && oldPicture.startsWith('/uploads/')) {
        const oldFilePath = path.join(__dirname, oldPicture);
        if (fs.existsSync(oldFilePath)) {
          fs.unlinkSync(oldFilePath);
        }
      }
      
      res.json({ message: 'Admin profile picture deleted successfully' });
    } else {
      // For regular users, delete profile picture from users table
      // Get current profile picture
      const [users] = await pool.query('SELECT profile_picture FROM users WHERE id = ?', [req.user.id]);
      const oldPicture = users.length > 0 ? users[0].profile_picture : null;
      
      // Update to remove profile picture
      await pool.query('UPDATE users SET profile_picture = NULL WHERE id = ?', [req.user.id]);
      
      // Delete old file if exists
      if (oldPicture && oldPicture.startsWith('/uploads/')) {
        const oldFilePath = path.join(__dirname, oldPicture);
        if (fs.existsSync(oldFilePath)) {
          fs.unlinkSync(oldFilePath);
        }
      }
      
      res.json({ message: 'Profile picture deleted successfully' });
    }
  } catch (error) {
    console.error('Delete profile picture error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get user profile picture (by user ID)
app.get('/api/users/:id/profile-picture', async (req, res) => {
  try {
    const [users] = await pool.query('SELECT profile_picture FROM users WHERE id = ?', [req.params.id]);
    if (users.length === 0) return res.status(404).json({ error: 'User not found' });
    res.json({ profilePicture: users[0].profile_picture });
  } catch (error) {
    console.error('Get profile picture error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update user profile (name only for now - used by admin)
app.put('/api/users/profile', authenticateToken, async (req, res) => {
  try {
    const { name } = req.body;
    
    if (!name) {
      return res.status(400).json({ error: 'Name is required' });
    }
    
    // Check if this is an admin user
    const isAdmin = req.user.id === 'admin-1' || req.user.email === 'admin@eventify.com';
    
    if (isAdmin) {
      // Update admin in admin table
      const adminEmail = req.user.email || 'admin@eventify.com';
      await pool.query('UPDATE admin SET name = ?, updated_at = NOW() WHERE email = ?', [name, adminEmail]);
    } else {
      // Update regular user in users table
      await pool.query('UPDATE users SET name = ? WHERE id = ?', [name, req.user.id]);
    }
    
    res.json({ message: 'Profile updated successfully', name });
  } catch (error) {
    console.error('Update user profile error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ─── CUSTOMER ROUTES ─────────────────────────────────────────────────────────

// Get customer profile
app.get('/api/customers/profile', authenticateToken, async (req, res) => {
  try {
    // Use nullish coalescing to handle cases where role might be undefined
    const userRole = req.user.role;
    if (userRole && userRole !== 'customer') {
      console.log('Customer profile access denied - user role:', userRole, 'user:', req.user);
      return res.status(403).json({ error: 'Customer access required' });
    }
    
    console.log('Fetching customer profile for user:', req.user.id);
    
    const [customers] = await pool.query('SELECT * FROM customers WHERE user_id = ?', [req.user.id]);
    if (customers.length === 0) {
      // Create customer record if doesn't exist
      await pool.query('INSERT INTO customers (user_id) VALUES (?)', [req.user.id]);
      return res.json({ user_id: req.user.id, phone: null, address: null, profile_picture: null });
    }
    res.json(customers[0]);
  } catch (error) {
    console.error('Get customer profile error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update customer profile
app.put('/api/customers/profile', authenticateToken, async (req, res) => {
  try {
    // Allow both 'customer' role AND users without a specific role (for backwards compatibility)
    const userRole = req.user.role;
    if (userRole && userRole !== 'customer') {
      console.log('Customer profile update denied - user role:', userRole, 'user:', req.user);
      return res.status(403).json({ error: 'Customer access required' });
    }
    
    console.log('Updating customer profile for user:', req.user.id);
    
    const { phone, address } = req.body;
    
    const [existing] = await pool.query('SELECT id FROM customers WHERE user_id = ?', [req.user.id]);
    if (existing.length === 0) {
      await pool.query('INSERT INTO customers (user_id, phone, address) VALUES (?, ?, ?)', [req.user.id, phone, address]);
    } else {
      await pool.query('UPDATE customers SET phone = ?, address = ?, updated_at = NOW() WHERE user_id = ?', [phone, address, req.user.id]);
    }
    res.json({ message: 'Customer profile updated successfully' });
  } catch (error) {
    console.error('Update customer profile error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Upload customer profile picture
app.post('/api/customers/profile-picture', authenticateToken, upload.single('profilePicture'), async (req, res) => {
  try {
    // Allow both 'customer' role AND users without a specific role (for backwards compatibility)
    const userRole = req.user.role;
    if (userRole && userRole !== 'customer') {
      console.log('Customer profile picture upload denied - user role:', userRole, 'user:', req.user);
      return res.status(403).json({ error: 'Customer access required' });
    }
    
    console.log('Processing customer profile picture upload for user:', req.user.id);
    
    const profilePicture = req.file ? `/uploads/${req.file.filename}` : null;
    
    if (!profilePicture) {
      return res.status(400).json({ error: 'No image file provided' });
    }
    
    // Get current profile picture to delete old file
    const [customers] = await pool.query('SELECT profile_picture FROM customers WHERE user_id = ?', [req.user.id]);
    const oldPicture = customers.length > 0 ? customers[0].profile_picture : null;
    
    // Update with new profile picture in customers table
    const [existing] = await pool.query('SELECT id FROM customers WHERE user_id = ?', [req.user.id]);
    if (existing.length === 0) {
      await pool.query('INSERT INTO customers (user_id, profile_picture) VALUES (?, ?)', [req.user.id, profilePicture]);
    } else {
      await pool.query('UPDATE customers SET profile_picture = ?, updated_at = NOW() WHERE user_id = ?', [profilePicture, req.user.id]);
    }
    
    // Delete old file if exists
    if (oldPicture && oldPicture.startsWith('/uploads/')) {
      const oldFilePath = path.join(__dirname, oldPicture);
      if (fs.existsSync(oldFilePath)) {
        fs.unlinkSync(oldFilePath);
      }
    }
    
    res.json({ profilePicture, message: 'Profile picture updated successfully' });
  } catch (error) {
    console.error('Upload customer profile picture error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete customer profile picture
app.delete('/api/customers/profile-picture', authenticateToken, async (req, res) => {
  try {
    // Allow both 'customer' role AND users without a specific role (for backwards compatibility)
    const userRole = req.user.role;
    if (userRole && userRole !== 'customer') {
      console.log('Customer profile picture delete denied - user role:', userRole, 'user:', req.user);
      return res.status(403).json({ error: 'Customer access required' });
    }
    
    console.log('Deleting customer profile picture for user:', req.user.id);
    
    // Get current profile picture to delete old file
    const [customers] = await pool.query('SELECT profile_picture FROM customers WHERE user_id = ?', [req.user.id]);
    const oldPicture = customers.length > 0 ? customers[0].profile_picture : null;
    
    // Update to remove profile picture
    await pool.query('UPDATE customers SET profile_picture = NULL, updated_at = NOW() WHERE user_id = ?', [req.user.id]);
    
    // Delete old file if exists
    if (oldPicture && oldPicture.startsWith('/uploads/')) {
      const oldFilePath = path.join(__dirname, oldPicture);
      if (fs.existsSync(oldFilePath)) {
        fs.unlinkSync(oldFilePath);
      }
    }
    
    res.json({ message: 'Profile picture deleted successfully' });
  } catch (error) {
    console.error('Delete customer profile picture error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ─── VENDOR PROFILE PICTURE ROUTES ───────────────────────────────────────────

// REMOVED: Vendor profile picture upload endpoint

// REMOVED: Vendor profile picture delete endpoint

// REMOVED: Vendor profile picture get endpoint

// ─── VENDOR ROUTES ────────────────────────────────────────────────────────────

const requireVendor = async (req, res, next) => {
  try {
    console.log(`🔍 Vendor check: user.id=${req.user.id}, role='${req.user.role}'`);
    
    if (req.user.role !== 'vendor') {
      console.log('❌ Vendor check failed: wrong role');
      return res.status(403).json({ error: 'Vendor access required', debug_role: req.user.role });
    }
    
    // Check vendor profile - AUTO-CREATE if missing
    const [profiles] = await pool.query('SELECT id FROM vendor_profiles WHERE user_id = ?', [req.user.id]);
    if (profiles.length === 0) {
      console.log('⚠️  Missing vendor_profiles - auto-creating');
      await pool.query(
        'INSERT INTO vendor_profiles (user_id, subscription_tier, created_at) VALUES (?, "basic", NOW())',
        [req.user.id]
      );
      console.log('✅ Auto-created vendor_profiles record');
    }
    
    next();
  } catch (error) {
    console.error('Vendor check error:', error);
    return res.status(500).json({ error: 'Server error', debug: 'middleware_error' });
  }
};

// 🔍 NEW: Diagnostic endpoint to debug vendor auth/profile issues
app.get('/api/debug/vendor-status', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const userRole = req.user.role;
    
    console.log(`🔍 DEBUG /vendor-status: user=${userId}, role='${userRole}'`);
    
    // Check users table
    const [userRow] = await pool.query('SELECT id, email, role FROM users WHERE id = ?', [userId]);
    
    // Check vendor_profiles
    const [profileRow] = await pool.query('SELECT id FROM vendor_profiles WHERE user_id = ?', [userId]);
    
    res.json({
      success: true,
      user_id: userId,
      token_role: userRole,
      user_exists: userRow.length > 0,
      user_data: userRow[0],
      profile_exists: profileRow.length > 0,
      vendor_ok: (userRole === 'vendor' && profileRow.length > 0),
      next_steps: !profileRow.length > 0 ? 'Run database/fix_vendor_profiles.sql' : 'Should work now!'
    });
  } catch (error) {
    console.error('DEBUG vendor-status error:', error);
    res.status(500).json({ error: 'Debug failed', debug_error: error.message });
  }
});

app.get('/api/vendors/profile', authenticateToken, requireVendor, async (req, res) => {
  try {
    const [profiles] = await pool.query('SELECT * FROM vendor_profiles WHERE user_id = ?', [req.user.id]);
    if (profiles.length === 0) return res.status(404).json({ error: 'Vendor profile not found' });
    res.json(profiles[0]);
  } catch (error) {
    console.error('Get vendor profile error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update vendor profile
app.put('/api/vendors/profile', authenticateToken, requireVendor, async (req, res) => {
  try {
    const { businessName, email, phone, location, description, contactEmail } = req.body;
    
    // Build update query dynamically based on provided fields
    const updates = [];
    const params = [];
    
    if (businessName !== undefined) {
      updates.push('company_name = ?');
      params.push(businessName);
    }
    if (email !== undefined) {
      updates.push('contact_email = ?');
      params.push(email);
    }
    if (phone !== undefined) {
      updates.push('phone = ?');
      params.push(phone);
    }
    if (location !== undefined) {
      updates.push('location = ?');
      params.push(location);
    }
    if (description !== undefined) {
      updates.push('description = ?');
      params.push(description);
    }
    if (contactEmail !== undefined) {
      updates.push('contact_email = ?');
      params.push(contactEmail);
    }
    
    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }
    
    // Check if vendor profile exists
    const [existing] = await pool.query('SELECT id FROM vendor_profiles WHERE user_id = ?', [req.user.id]);
    
    if (existing.length === 0) {
      // Create new profile with provided fields
      const columns = ['user_id'];
      const values = [req.user.id];
      
      if (businessName !== undefined) { columns.push('company_name'); values.push(businessName); }
      if (email !== undefined) { columns.push('contact_email'); values.push(email); }
      if (phone !== undefined) { columns.push('phone'); values.push(phone); }
      if (location !== undefined) { columns.push('location'); values.push(location); }
      if (description !== undefined) { columns.push('description'); values.push(description); }
      if (contactEmail !== undefined) { columns.push('contact_email'); values.push(contactEmail); }
      
      await pool.query(
        `INSERT INTO vendor_profiles (${columns.join(', ')}) VALUES (${values.map(() => '?').join(', ')})`,
        values
      );
    } else {
      // Update existing profile
      params.push(req.user.id);
      await pool.query(
        `UPDATE vendor_profiles SET ${updates.join(', ')}, updated_at = NOW() WHERE user_id = ?`,
        params
      );
    }
    
    res.json({ message: 'Vendor profile updated successfully' });
  } catch (error) {
    console.error('Update vendor profile error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.put('/api/vendors/subscription', authenticateToken, requireVendor, async (req, res) => {
  try {
    const { tier, paymentMethod } = req.body;
    if (!['basic', 'professional', 'enterprise'].includes(tier)) {
      return res.status(400).json({ error: 'Invalid subscription tier' });
    }

    const [profiles] = await pool.query('SELECT id FROM vendor_profiles WHERE user_id = ?', [req.user.id]);
    if (profiles.length === 0) {
      await pool.query('INSERT INTO vendor_profiles (user_id, subscription_tier) VALUES (?, ?)', [req.user.id, tier]);
    } else {
      await pool.query('UPDATE vendor_profiles SET subscription_tier = ?, updated_at = NOW() WHERE user_id = ?', [tier, req.user.id]);
    }

    if (tier !== 'basic' && paymentMethod) {
      const amount = tier === 'professional' ? 29.99 : 79.99;
      await pool.query(
        'INSERT INTO payments (user_id, amount, payment_method, subscription_tier, status) VALUES (?, ?, ?, ?, ?)',
        [req.user.id, amount, paymentMethod, tier, 'completed']
      );
    }

    res.json({ message: 'Subscription updated successfully', tier });
  } catch (error) {
    console.error('Update subscription error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/vendors/featured', async (req, res) => {
  try {
    // Get vendors with high ratings (≥ 4.0) or top-rated vendors regardless of tier
    const [vendors] = await pool.query(`
      SELECT u.id, u.name, u.email, vp.subscription_tier, vp.rating as vendor_rating, vp.testimonial_count, s.*
      FROM users u
      INNER JOIN vendor_profiles vp ON u.id = vp.user_id
      LEFT JOIN services s ON u.id = s.vendor_id
      WHERE s.id IS NOT NULL
      ORDER BY 
        CASE 
          WHEN vp.rating >= 4.0 THEN 1 
          WHEN vp.rating >= 3.0 THEN 2 
          ELSE 3 
        END,
        vp.rating DESC,
        s.rating DESC
      LIMIT 6
    `);
    res.json(vendors);
  } catch (error) {
    console.error('Get featured vendors error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get vendor contact info (for customers to see vendor's contact email)
app.get('/api/vendors/:id/contact', authenticateToken, async (req, res) => {
  try {
    // Allow both customers and admins to view vendor contact info
    if (req.user.role !== 'customer' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only customers can access vendor contact info' });
    }
    
    const vendorId = parseInt(req.params.id);
    
    // Get vendor's profile with contact email
    const [profiles] = await pool.query(`
      SELECT vp.*, u.email as user_email, u.name as vendor_name
      FROM vendor_profiles vp
      INNER JOIN users u ON vp.user_id = u.id
      WHERE vp.user_id = ?
    `, [vendorId]);
    
    if (profiles.length === 0) {
      return res.status(404).json({ error: 'Vendor not found' });
    }
    
    const profile = profiles[0];
    res.json({
      vendor_id: vendorId,
      vendor_name: profile.vendor_name,
      contact_email: profile.contact_email || profile.user_email,
      phone: profile.phone
    });
  } catch (error) {
    console.error('Get vendor contact error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update vendor contact email (vendor only)
app.put('/api/vendors/contact-email', authenticateToken, requireVendor, async (req, res) => {
  try {
    const { contactEmail } = req.body;
    
    if (!contactEmail) {
      return res.status(400).json({ error: 'Contact email is required' });
    }
    
    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(contactEmail)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }
    
    const [existing] = await pool.query('SELECT id FROM vendor_profiles WHERE user_id = ?', [req.user.id]);
    if (existing.length === 0) {
      await pool.query('INSERT INTO vendor_profiles (user_id, contact_email) VALUES (?, ?)', [req.user.id, contactEmail]);
    } else {
      await pool.query('UPDATE vendor_profiles SET contact_email = ?, updated_at = NOW() WHERE user_id = ?', [contactEmail, req.user.id]);
    }
    
    res.json({ message: 'Contact email updated successfully', contactEmail });
  } catch (error) {
    console.error('Update contact email error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ─── MESSAGES ROUTES ─────────────────────────────────────────────────────────

// Send a message to a vendor
app.post('/api/messages', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'customer') {
      return res.status(403).json({ error: 'Only customers can send messages' });
    }
    
    const { vendorId, bookingId, subject, message } = req.body;
    
    if (!vendorId || !message) {
      return res.status(400).json({ error: 'Vendor ID and message are required' });
    }
    
    // Verify vendor exists
    const [vendors] = await pool.query('SELECT id, role FROM users WHERE id = ?', [vendorId]);
    if (vendors.length === 0 || vendors[0].role !== 'vendor') {
      return res.status(404).json({ error: 'Vendor not found' });
    }
    
    const [result] = await pool.query(
      'INSERT INTO messages (sender_id, receiver_id, booking_id, subject, message) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, vendorId, bookingId || null, subject || 'Inquiry', message]
    );
    
    res.status(201).json({ id: result.insertId, message: 'Message sent successfully' });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get messages for current user (conversations)
app.get('/api/messages', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Get all conversations (messages where user is sender or receiver)
    const [conversations] = await pool.query(`
      SELECT 
        m.*,
        CASE 
          WHEN m.sender_id = ? THEN u_receiver.name
          ELSE u_sender.name
        END as other_party_name,
        CASE 
          WHEN m.sender_id = ? THEN m.receiver_id
          ELSE m.sender_id
        END as other_party_id,
        CASE 
          WHEN m.sender_id = ? THEN 'sent'
          ELSE 'received'
        END as direction
      FROM messages m
      INNER JOIN users u_sender ON m.sender_id = u_sender.id
      INNER JOIN users u_receiver ON m.receiver_id = u_receiver.id
      WHERE m.sender_id = ? OR m.receiver_id = ?
      ORDER BY m.created_at DESC
    `, [userId, userId, userId, userId, userId]);
    
    // Group by other party
    const conversationMap = new Map();
    conversations.forEach(msg => {
      const otherPartyId = msg.other_party_id;
      if (!conversationMap.has(otherPartyId)) {
        conversationMap.set(otherPartyId, {
          other_party_id: otherPartyId,
          other_party_name: msg.other_party_name,
          last_message: msg.message,
          last_message_at: msg.created_at,
          unread_count: 0
        });
      }
      if (!msg.is_read && msg.direction === 'received') {
        const conv = conversationMap.get(otherPartyId);
        conv.unread_count++;
      }
    });
    
    res.json(Array.from(conversationMap.values()));
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get messages with a specific vendor
app.get('/api/messages/vendor/:vendorId', authenticateToken, async (req, res) => {
  try {
    const vendorId = parseInt(req.params.vendorId);
    const customerId = req.user.id;
    
    // Verify user is a customer
    if (req.user.role !== 'customer') {
      return res.status(403).json({ error: 'Only customers can access this route' });
    }
    
    // Get all messages between customer and vendor
    const [messages] = await pool.query(`
      SELECT m.*, u.name as sender_name
      FROM messages m
      INNER JOIN users u ON m.sender_id = u.id
      WHERE (m.sender_id = ? AND m.receiver_id = ?) OR (m.sender_id = ? AND m.receiver_id = ?)
      ORDER BY m.created_at ASC
    `, [customerId, vendorId, vendorId, customerId]);
    
    // Mark messages as read
    await pool.query(
      'UPDATE messages SET is_read = TRUE WHERE sender_id = ? AND receiver_id = ? AND is_read = FALSE',
      [vendorId, customerId]
    );
    
    // Get vendor info
    const [vendors] = await pool.query('SELECT name FROM users WHERE id = ?', [vendorId]);
    
    res.json({
      vendor_id: vendorId,
      vendor_name: vendors.length > 0 ? vendors[0].name : 'Unknown',
      messages: messages
    });
  } catch (error) {
    console.error('Get vendor messages error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get vendor's messages (vendor dashboard)
app.get('/api/messages/vendor', authenticateToken, requireVendor, async (req, res) => {
  try {
    const vendorId = req.user.id;
    
    // Get all messages for this vendor
    const [messages] = await pool.query(`
      SELECT m.*, u.name as sender_name, u.email as sender_email
      FROM messages m
      INNER JOIN users u ON m.sender_id = u.id
      WHERE m.receiver_id = ?
      ORDER BY m.created_at DESC
    `, [vendorId]);
    
    res.json(messages);
  } catch (error) {
    console.error('Get vendor messages error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get messages by booking ID - for linked chat in booking requests
app.get('/api/messages/booking/:bookingId', authenticateToken, async (req, res) => {
  try {
    const bookingId = parseInt(req.params.bookingId);
    const userId = req.user.id;
    
    // Get the booking to verify access
    const [bookings] = await pool.query(`
      SELECT b.*, s.vendor_id as service_vendor_id
      FROM bookings b
      INNER JOIN services s ON b.service_id = s.id
      WHERE b.id = ?
    `, [bookingId]);
    
    if (bookings.length === 0) {
      return res.status(404).json({ error: 'Booking not found' });
    }
    
    const booking = bookings[0];
    
    // Verify user is either the customer or the vendor for this booking
    const isCustomer = booking.customer_id === userId;
    const isVendor = booking.service_vendor_id === userId;
    
    if (!isCustomer && !isVendor) {
      return res.status(403).json({ error: 'Not authorized to view messages for this booking' });
    }
    
    // Get messages for this booking
    const [messages] = await pool.query(`
      SELECT m.*, u.name as sender_name, u.profile_picture as sender_picture
      FROM messages m
      INNER JOIN users u ON m.sender_id = u.id
      WHERE m.booking_id = ?
      ORDER BY m.created_at ASC
    `, [bookingId]);
    
    res.json({
      booking_id: bookingId,
      customer_id: booking.customer_id,
      vendor_id: booking.service_vendor_id,
      messages: messages
    });
  } catch (error) {
    console.error('Get booking messages error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get all bookings with messages for a user (for inbox view)
app.get('/api/messages/bookings', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    
    let query, params;
    
    if (req.user.role === 'customer') {
      // Get bookings for this customer that have messages
      query = `
        SELECT DISTINCT b.*, s.name as service_name, s.vendor_id, u.name as vendor_name,
               (SELECT COUNT(*) FROM messages m WHERE m.booking_id = b.id) as message_count,
               (SELECT MAX(m.created_at) FROM messages m WHERE m.booking_id = b.id) as last_message_at,
               (SELECT m.message FROM messages m WHERE m.booking_id = b.id ORDER BY m.created_at DESC LIMIT 1) as last_message
        FROM bookings b
        INNER JOIN services s ON b.service_id = s.id
        INNER JOIN users u ON s.vendor_id = u.id
        WHERE b.customer_id = ?
        ORDER BY last_message_at DESC
      `;
      params = [userId];
    } else if (req.user.role === 'vendor') {
      // Get bookings for services owned by this vendor that have messages
      query = `
        SELECT DISTINCT b.*, s.name as service_name, s.vendor_id, cu.name as customer_name,
               (SELECT COUNT(*) FROM messages m WHERE m.booking_id = b.id) as message_count,
               (SELECT MAX(m.created_at) FROM messages m WHERE m.booking_id = b.id) as last_message_at,
               (SELECT m.message FROM messages m WHERE m.booking_id = b.id ORDER BY m.created_at DESC LIMIT 1) as last_message
        FROM bookings b
        INNER JOIN services s ON b.service_id = s.id
        INNER JOIN users cu ON b.customer_id = cu.id
        WHERE s.vendor_id = ?
        ORDER BY last_message_at DESC
      `;
      params = [userId];
    } else {
      return res.status(403).json({ error: 'Invalid role for this endpoint' });
    }
    
    const [bookings] = await pool.query(query, params);
    res.json(bookings);
  } catch (error) {
    console.error('Get bookings with messages error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Reply to a message
app.post('/api/messages/:conversationId/reply', authenticateToken, async (req, res) => {
  try {
    const { receiverId, message } = req.body;
    
    if (!receiverId || !message) {
      return res.status(400).json({ error: 'Receiver ID and message are required' });
    }
    
    const [result] = await pool.query(
      'INSERT INTO messages (sender_id, receiver_id, message) VALUES (?, ?, ?)',
      [req.user.id, receiverId, message]
    );
    
    res.status(201).json({ id: result.insertId, message: 'Reply sent successfully' });
  } catch (error) {
    console.error('Reply message error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ✅ NEW: Vendor sends a message to a customer
app.post('/api/messages/vendor', authenticateToken, requireVendor, async (req, res) => {
  try {
    const { customerId, bookingId, subject, message } = req.body;
    
    if (!customerId || !message) {
      return res.status(400).json({ error: 'Customer ID and message are required' });
    }
    
    // Verify customer exists
    const [customers] = await pool.query('SELECT id, role FROM users WHERE id = ?', [customerId]);
    if (customers.length === 0 || customers[0].role !== 'customer') {
      return res.status(404).json({ error: 'Customer not found' });
    }
    
    const [result] = await pool.query(
      'INSERT INTO messages (sender_id, receiver_id, booking_id, subject, message) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, customerId, bookingId || null, subject || 'Vendor Response', message]
    );
    
    res.status(201).json({ id: result.insertId, message: 'Message sent successfully' });
  } catch (error) {
    console.error('Vendor send message error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete all messages for a booking (chat deletion)
app.delete('/api/messages/booking/:bookingId', authenticateToken, async (req, res) => {
  try {
    const bookingId = parseInt(req.params.bookingId);
    const userId = req.user.id;
    
    // Get the booking to verify access
    const [bookings] = await pool.query(`
      SELECT b.*, s.vendor_id as service_vendor_id
      FROM bookings b
      INNER JOIN services s ON b.service_id = s.id
      WHERE b.id = ?
    `, [bookingId]);
    
    if (bookings.length === 0) {
      return res.status(404).json({ error: 'Booking not found' });
    }
    
    const booking = bookings[0];
    
    // Verify user is either the customer or the vendor for this booking
    const isCustomer = booking.customer_id === userId;
    const isVendor = booking.service_vendor_id === userId;
    
    if (!isCustomer && !isVendor) {
      return res.status(403).json({ error: 'Not authorized to delete messages for this booking' });
    }
    
    // Delete all messages for this booking
    await pool.query('DELETE FROM messages WHERE booking_id = ?', [bookingId]);
    
    res.json({ message: 'Chat deleted successfully' });
  } catch (error) {
    console.error('Delete chat error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});



// ─── SERVICES ROUTES ──────────────────────────────────────────────────────────

app.get('/api/services', async (req, res) => {
  try {
    const { category, search, minRating, location, priceRange } = req.query;
    let query = 'SELECT * FROM services WHERE 1=1';
    const params = [];

    // Category filter - case insensitive
    if (category && category !== 'all') { 
      query += ' AND LOWER(category) = ?'; 
      params.push(String(category).toLowerCase()); 
    }
    if (search) { query += ' AND (name LIKE ? OR description LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }
    if (minRating) { query += ' AND rating >= ?'; params.push(parseFloat(minRating)); }
    if (location) { query += ' AND location LIKE ?'; params.push(`%${location}%`); }
    
    // Price filtering - filter by numeric price (show services at or below the entered price)
    if (priceRange) {
      const priceValue = parseFloat(priceRange);
      if (!isNaN(priceValue) && priceValue > 0) {
        query += ' AND (price_per_person <= ? OR price_per_person IS NULL)';
        params.push(priceValue);
      }
    }
    
    query += ' ORDER BY rating DESC';

    const [services] = await pool.query(query, params);
    res.json(services);
  } catch (error) {
    console.error('Get services error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/services/:id', async (req, res) => {
  try {
    const [services] = await pool.query('SELECT * FROM services WHERE id = ?', [req.params.id]);
    if (services.length === 0) return res.status(404).json({ error: 'Service not found' });
    res.json(services[0]);
  } catch (error) {
    console.error('Get service error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/services', authenticateToken, requireVendor, upload.single('image'), async (req, res) => {
  try {
    const { name, category, description, price_per_person, location, availability } = req.body;
    const image = req.file ? `/uploads/${req.file.filename}` : null;
    const [result] = await pool.query(
      'INSERT INTO services (vendor_id, name, category, description, price_per_person, location, availability, image) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [req.user.id, name, category, description, price_per_person || null, location, availability, image]
    );
    res.status(201).json({ id: result.insertId, message: 'Service created successfully' });
  } catch (error) {
    console.error('Create service error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.put('/api/services/:id', authenticateToken, requireVendor, upload.single('image'), async (req, res) => {
  try {
    const { name, category, description, price_per_person, location, availability } = req.body;
    const [services] = await pool.query('SELECT vendor_id FROM services WHERE id = ?', [req.params.id]);
    if (services.length === 0) return res.status(404).json({ error: 'Service not found' });
    if (services[0].vendor_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized' });
    }

    let query = 'UPDATE services SET name = ?, category = ?, description = ?, price_per_person = ?, location = ?, availability = ?';
    const params = [name, category, description, price_per_person || null, location, availability];
    if (req.file) { query += ', image = ?'; params.push(`/uploads/${req.file.filename}`); }
    query += ' WHERE id = ?';
    params.push(req.params.id);
    await pool.query(query, params);
    res.json({ message: 'Service updated successfully' });
  } catch (error) {
    console.error('Update service error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.delete('/api/services/:id', authenticateToken, requireVendor, async (req, res) => {
  try {
    const [services] = await pool.query('SELECT vendor_id FROM services WHERE id = ?', [req.params.id]);
    if (services.length === 0) return res.status(404).json({ error: 'Service not found' });
    if (services[0].vendor_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized' });
    }
    await pool.query('DELETE FROM services WHERE id = ?', [req.params.id]);
    res.json({ message: 'Service deleted successfully' });
  } catch (error) {
    console.error('Delete service error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ✅ NEW: Get vendor's own services (filtered by authenticated vendor for data isolation)
app.get('/api/vendors/services', authenticateToken, requireVendor, async (req, res) => {
  try {
    // ✅ FIX: Filter services by the authenticated vendor's ID
    const [services] = await pool.query(
      'SELECT * FROM services WHERE vendor_id = ? ORDER BY created_at DESC',
      [req.user.id]
    );
    res.json(services);
  } catch (error) {
    console.error('Get vendor services error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ─── FAVOURITES ROUTES ───────────────────────────────────────────────────────

// ✅ NEW: Get customer's favourites (filtered by authenticated customer for data isolation)
app.get('/api/favourites', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'customer') {
      return res.status(403).json({ error: 'Customer access required' });
    }
    
    // ✅ FIX: Filter favourites by the authenticated customer's ID
    const [favourites] = await pool.query(`
      SELECT f.*, s.name, s.category, s.description, s.price_per_person, s.location, s.availability, s.image, s.rating, s.reviews
      FROM favourites f
      INNER JOIN services s ON f.service_id = s.id
      WHERE f.customer_id = ?
      ORDER BY f.created_at DESC
    `, [req.user.id]);
    
    res.json(favourites);
  } catch (error) {
    console.error('Get favourites error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ✅ NEW: Add to favourites (linked to authenticated customer)
app.post('/api/favourites', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'customer') {
      return res.status(403).json({ error: 'Customer access required' });
    }
    
    const { serviceId } = req.body;
    
    if (!serviceId) {
      return res.status(400).json({ error: 'Service ID is required' });
    }
    
    // Verify service exists
    const [services] = await pool.query('SELECT id FROM services WHERE id = ?', [serviceId]);
    if (services.length === 0) {
      return res.status(404).json({ error: 'Service not found' });
    }
    
    // Check if already in favourites
    const [existing] = await pool.query(
      'SELECT id FROM favourites WHERE customer_id = ? AND service_id = ?',
      [req.user.id, serviceId]
    );
    
    if (existing.length > 0) {
      return res.status(400).json({ error: 'Service already in favourites' });
    }
    
    // ✅ FIX: Insert favourite with the authenticated customer's ID
    await pool.query(
      'INSERT INTO favourites (customer_id, service_id) VALUES (?, ?)',
      [req.user.id, serviceId]
    );
    
    res.status(201).json({ message: 'Service added to favourites' });
  } catch (error) {
    console.error('Add favourite error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ✅ NEW: Remove from favourites (filtered by authenticated customer)
app.delete('/api/favourites/:serviceId', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'customer') {
      return res.status(403).json({ error: 'Customer access required' });
    }
    
    const serviceId = parseInt(req.params.serviceId);
    
    // ✅ FIX: Delete only if the favourite belongs to the authenticated customer
    const [result] = await pool.query(
      'DELETE FROM favourites WHERE customer_id = ? AND service_id = ?',
      [req.user.id, serviceId]
    );
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Favourite not found' });
    }
    
    res.json({ message: 'Service removed from favourites' });
  } catch (error) {
    console.error('Remove favourite error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ✅ NEW: Check if a service is in customer's favourites
app.get('/api/favourites/check/:serviceId', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'customer') {
      return res.status(403).json({ error: 'Customer access required' });
    }
    
    const serviceId = parseInt(req.params.serviceId);
    
    // ✅ FIX: Check only for the authenticated customer's favourites
    const [existing] = await pool.query(
      'SELECT id FROM favourites WHERE customer_id = ? AND service_id = ?',
      [req.user.id, serviceId]
    );
    
    res.json({ isFavourite: existing.length > 0 });
  } catch (error) {
    console.error('Check favourite error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ─── BOOKINGS ROUTES ──────────────────────────────────────────────────────────

app.post('/api/bookings', authenticateToken, async (req, res) => {
  try {
    const { serviceId, date, message, numberOfPersons, pricePerPerson, totalAmount } = req.body;
    
    // ✅ Only customers can book services
    if (req.user.role !== 'customer') {
      console.log('🚫 Booking denied - role:', req.user.role);
      return res.status(403).json({ error: 'Only customers can book services' });
    }
    
    console.log('🛒 Booking attempt - user ID:', req.user.id, 'role:', req.user.role, 'serviceId:', serviceId);
    
    if (!serviceId || !date) {
      return res.status(400).json({ error: 'serviceId and date are required' });
    }
    
    // 🔧 FIX FK: Auto-create customer record if missing
    const [customerExists] = await pool.query('SELECT id FROM customers WHERE user_id = ?', [req.user.id]);
    if (customerExists.length === 0) {
      console.log('👤 Creating missing customer record for user:', req.user.id);
      await pool.query('INSERT INTO customers (user_id) VALUES (?)', [req.user.id]);
    }
    
    // Verify service exists
    const [serviceExists] = await pool.query('SELECT id FROM services WHERE id = ?', [serviceId]);
    if (serviceExists.length === 0) {
      return res.status(404).json({ error: 'Service not found' });
    }
    
    const [result] = await pool.query(
      'INSERT INTO bookings (customer_id, service_id, booking_date, status, persons, price_per_person, total_amount, message) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [req.user.id, serviceId, date, 'pending', numberOfPersons || null, pricePerPerson || null, totalAmount || null, message || null]
    );
    console.log('✅ SAFE INSERT SUCCESS - Booking ID:', result.insertId);
    
    // ✅ ENHANCE: Return full booking details with service/vendor info
    const [booking] = await pool.query(`
      SELECT b.*, 
             s.name as service_name, s.category, s.price_per_person, s.image,
             u.name as vendor_name
      FROM bookings b
      INNER JOIN services s ON b.service_id = s.id
      INNER JOIN users u ON s.vendor_id = u.id
      WHERE b.id = ?
    `, [result.insertId]);
    
    console.log('✅ Booking created:', result.insertId, 'for service:', serviceId);
    res.status(201).json({ 
      id: result.insertId, 
      booking: booking[0],
      message: 'Booking request sent successfully! Vendor will contact you soon.' 
    });
  } catch (error) {
    console.error('Create booking error:', error);
    res.status(500).json({ error: 'Server error during booking' });
  }
});

app.get('/api/bookings', authenticateToken, async (req, res) => {
  try {
    let query, params;
    if (req.user.role === 'customer') {
      query = `
        SELECT 
          b.*, 
          s.name as service_name, s.category,
          COALESCE(b.price_per_person, s.price_per_person) as price_per_person,
          s.image, s.vendor_id, u.name as vendor_name,
          CASE WHEN br.id IS NOT NULL THEN 1 ELSE 0 END as my_rating,
          NULL as my_comment
        FROM bookings b
        INNER JOIN services s ON b.service_id = s.id
        INNER JOIN users u ON s.vendor_id = u.id
        LEFT JOIN booking_ratings br ON br.booking_id = b.id AND br.customer_id = b.customer_id
        WHERE b.customer_id = ?
        ORDER BY b.created_at DESC
      `;
      params = [req.user.id];
    } else if (req.user.role === 'vendor') {
      query = `
        SELECT b.*, s.name as service_name, s.category, s.price_per_person as service_price_per_person,
               u.name as customer_name, u.email as customer_email
        FROM bookings b
        INNER JOIN services s ON b.service_id = s.id
        INNER JOIN users u ON b.customer_id = u.id
        WHERE s.vendor_id = ?
        ORDER BY b.created_at DESC
      `;
      params = [req.user.id];
    } else {
      query = `
        SELECT b.*, s.name as service_name, s.category,
               u1.name as customer_name, u2.name as vendor_name
        FROM bookings b
        INNER JOIN services s ON b.service_id = s.id
        INNER JOIN users u1 ON b.customer_id = u1.id
        INNER JOIN users u2 ON s.vendor_id = u2.id
        ORDER BY b.created_at DESC
      `;
      params = [];
    }
    const [bookings] = await pool.query(query, params);
    
    // For customer role, add hasRated field
    if (req.user.role === 'customer') {
      const bookingsWithRatingStatus = await Promise.all(bookings.map(async (booking) => {
        const hasReview = !!(booking.my_rating && booking.my_rating > 0);
        return {
          ...booking,
          hasRated: hasReview
        };
      }));
      return res.json(bookingsWithRatingStatus);
    }
    
    res.json(bookings);
  } catch (error) {
    console.error('Get bookings error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});
// GET /api/admin/bookings — Admin views all bookings
app.get('/api/admin/bookings', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const [bookings] = await pool.query(`
      SELECT b.*,
             s.name as service_name, s.category,
             COALESCE(b.price_per_person, s.price_per_person) as price_per_person,
             u1.name as customer_name,
             u2.name as vendor_name
      FROM bookings b
      INNER JOIN services s  ON b.service_id  = s.id
      INNER JOIN users u1    ON b.customer_id = u1.id
      INNER JOIN users u2    ON s.vendor_id   = u2.id
      ORDER BY b.created_at DESC
    `);
    res.json(bookings);
  } catch (error) {
    console.error('Admin get bookings error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});
app.put('/api/bookings/:id/status', authenticateToken, async (req, res) => {
  try {
    const { status } = req.body;
    if (!['pending', 'confirmed', 'cancelled', 'completed'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    await pool.query('UPDATE bookings SET status = ?, updated_at = NOW() WHERE id = ?', [status, req.params.id]);
    res.json({ message: 'Booking status updated successfully' });
  } catch (error) {
    console.error('Update booking status error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Mark booking as done - VENDOR SIDE (sets vendor_done)
app.put('/api/bookings/:id/done', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'vendor') {
      return res.status(403).json({ error: 'Only vendors can mark as done' });
    }
    
    const bookingId = parseInt(req.params.id);
    
    const [bookings] = await pool.query(`
      SELECT b.*, s.vendor_id, s.price_per_person
      FROM bookings b
      INNER JOIN services s ON b.service_id = s.id
      WHERE b.id = ?
    `, [bookingId]);
    
    if (bookings.length === 0) return res.status(404).json({ error: 'Booking not found' });
    const booking = bookings[0];
    
    if (String(booking.vendor_id) !== String(req.user.id)) {
      return res.status(403).json({ error: 'Not authorized' });
    }
    
    if (booking.status !== 'confirmed') {
      return res.status(400).json({ error: 'Only confirmed bookings' });
    }
    
    // Set vendor_done = true
    await pool.query(
      'UPDATE bookings SET vendor_done = TRUE, updated_at = NOW() WHERE id = ?',
      [bookingId]
    );
    
    // Check if CUSTOMER also marked done → set is_done = TRUE + create earning
    const [updatedBooking] = await pool.query('SELECT * FROM bookings WHERE id = ?', [bookingId]);
    const updated = updatedBooking[0];
    
    if (updated.customer_done && updated.vendor_done) {
      await pool.query(
        'UPDATE bookings SET is_done = TRUE, updated_at = NOW() WHERE id = ?',
        [bookingId]
      );
      await createEarning(updated);
    }
    
    res.json({ message: 'Service marked done by vendor! Waiting for customer confirmation.' });
  } catch (error) {
    console.error('Vendor mark done error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// NEW: Customer marks service done
app.put('/api/bookings/:id/customer-done', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'customer') {
      return res.status(403).json({ error: 'Only customers can mark as done' });
    }
    
    const bookingId = parseInt(req.params.id);
    
    const [bookings] = await pool.query(`
      SELECT b.*, s.vendor_id, s.price_per_person, u.id as customer_user_id
      FROM bookings b
      INNER JOIN services s ON b.service_id = s.id
      INNER JOIN customers c ON b.customer_id = c.user_id
      INNER JOIN users u ON c.user_id = u.id
      WHERE b.id = ?
    `, [bookingId]);
    
    if (bookings.length === 0) return res.status(404).json({ error: 'Booking not found' });
    const booking = bookings[0];
    
    if (String(booking.customer_user_id) !== String(req.user.id)) {
      return res.status(403).json({ error: 'Not authorized' });
    }
    
    // Set customer_done = true  
    await pool.query(
      'UPDATE bookings SET customer_done = TRUE, updated_at = NOW() WHERE id = ?',
      [bookingId]
    );
    
    // Check if VENDOR also marked done → create earning
    const [updatedBooking] = await pool.query('SELECT * FROM bookings WHERE id = ?', [bookingId]);
    const updated = updatedBooking[0];
    
    if (updated.customer_done && updated.vendor_done) {
      await createEarning(updated);
    }
    
    res.json({ message: 'Service marked done by customer! Service completed.' });
  } catch (error) {
    console.error('Customer mark done error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// NEW: Helper - Create earning record when both mark done
async function createEarning(booking) {
  try {
    // Guard: both fields must be valid numbers
    const pricePerPerson = parseFloat(booking.price_per_person);
    const persons        = parseInt(booking.persons);

    if (!pricePerPerson || isNaN(pricePerPerson) || !persons || isNaN(persons)) {
      console.log(`⚠️ Skipping earning for booking ${booking.id} — missing price or persons`);
      return;
    }

    const totalAmount = pricePerPerson * persons;

    const [existing] = await pool.query(
      'SELECT id FROM vendor_earnings WHERE booking_id = ?',
      [booking.id]
    );
    if (existing.length > 0) {
      console.log(`Earning already exists for booking ${booking.id}`);
      return;
    }

    // Get vendor_id from service since booking may not have it directly
    const [serviceRows] = await pool.query(
      'SELECT vendor_id FROM services WHERE id = ?',
      [booking.service_id]
    );
    const vendorId = serviceRows?.[0]?.vendor_id;
    if (!vendorId) {
      console.log(`⚠️ Cannot record earning — vendor not found for service ${booking.service_id}`);
      return;
    }

    await pool.query(`
      INSERT INTO vendor_earnings
        (booking_id, vendor_id, customer_id, service_id, persons, price_per_person, total_amount)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [
      booking.id,
      vendorId,
      booking.customer_id,
      booking.service_id,
      persons,
      pricePerPerson,
      totalAmount,
    ]);

    console.log(`✅ Earning recorded: $${totalAmount} for booking ${booking.id}`);
  } catch (error) {
    console.error('createEarning error:', error);
  }
}

// NEW: Get vendor earnings
app.get('/api/vendors/earnings', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'vendor') {
      return res.status(403).json({ error: 'Vendor access only' });
    }
    
    const [summary] = await pool.query(`
      SELECT 
        COUNT(*) as total_earnings,
        SUM(CASE WHEN payment_status='paid' THEN total_amount ELSE 0 END) as paid_total,
        SUM(CASE WHEN payment_status='pending' THEN total_amount ELSE 0 END) as pending_total
      FROM vendor_earnings 
      WHERE vendor_id = ?
    `, [req.user.id]);
    
    const [earnings] = await pool.query(`
      SELECT ve.*, b.booking_date, s.name as service_name, u.name as customer_name
      FROM vendor_earnings ve
      JOIN bookings b ON ve.booking_id = b.id
      JOIN services s ON ve.service_id = s.id  
      JOIN users u ON ve.customer_id = u.id
      WHERE ve.vendor_id = ?
      ORDER BY ve.earned_at DESC
      LIMIT 50
    `, [req.user.id]);
    
    res.json({ summary: summary[0], earnings });
  } catch (error) {
    console.error('Get vendor earnings error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// NEW: Admin earnings view
app.get('/api/admin/earnings', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const [earnings] = await pool.query(`
      SELECT 
        ve.*, 
        v.name as vendor_name, 
        c.name as customer_name,
        s.name as service_name,
        b.booking_date
      FROM vendor_earnings ve
      JOIN users v ON ve.vendor_id = v.id
      JOIN users c ON ve.customer_id = c.id  
      JOIN services s ON ve.service_id = s.id
      JOIN bookings b ON ve.booking_id = b.id
      ORDER BY ve.earned_at DESC
    `);
    
    res.json(earnings);
  } catch (error) {
    console.error('Get admin earnings error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});




// ─── BOOKING REQUESTS (CUSTOM QUOTE) ROUTES ───────────────────────────────────

// POST /api/booking-request - Customer creates a quote request
app.post('/api/booking-request', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'customer') {
      return res.status(403).json({ error: 'Only customers can create quote requests' });
    }
    
    const { serviceId, numberOfPersons, eventDate, notes } = req.body;
    
    if (!serviceId || !eventDate) {
      return res.status(400).json({ error: 'Service ID and event date are required' });
    }
    
    // Verify service exists and get vendor info
    const [services] = await pool.query(`
      SELECT s.*, u.id as vendor_user_id 
      FROM services s 
      INNER JOIN users u ON s.vendor_id = u.id 
      WHERE s.id = ?
    `, [serviceId]);
    
    if (services.length === 0) {
      return res.status(404).json({ error: 'Service not found' });
    }
    
    const service = services[0];
    
    // Create the booking request
    const [result] = await pool.query(
      'INSERT INTO booking_requests (customer_id, vendor_id, service_id, number_of_persons, event_date, notes, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [req.user.id, service.vendor_id, serviceId, numberOfPersons || null, eventDate, notes || null, 'quote_requested']
    );
    
    res.status(201).json({ 
      id: result.insertId, 
      message: 'Quote request submitted successfully. The vendor will review and send you a custom quote.' 
    });
  } catch (error) {
    console.error('Create booking request error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/customer/booking-requests - Customer views their quote requests
app.get('/api/customer/booking-requests', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'customer') {
      return res.status(403).json({ error: 'Only customers can view their quote requests' });
    }
    
    const [requests] = await pool.query(`
      SELECT br.*, 
             s.name as service_name, 
             s.category, 
             s.image,
             s.vendor_id,
             u.name as vendor_name
      FROM booking_requests br
      INNER JOIN services s ON br.service_id = s.id
      INNER JOIN users u ON br.vendor_id = u.id
      WHERE br.customer_id = ?
      ORDER BY br.created_at DESC
    `, [req.user.id]);
    
    res.json(requests);
  } catch (error) {
    console.error('Get customer booking requests error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/vendor/booking-requests - Vendor views their quote requests
app.get('/api/vendor/booking-requests', authenticateToken, requireVendor, async (req, res) => {
  try {
    const [requests] = await pool.query(`
      SELECT br.*, 
             s.name as service_name, 
             s.category, 
             s.image,
             s.price_per_person,
             cu.name as customer_name,
             cu.email as customer_email
      FROM booking_requests br
      INNER JOIN services s ON br.service_id = s.id
      INNER JOIN users cu ON br.customer_id = cu.id
      WHERE br.vendor_id = ?
      ORDER BY br.created_at DESC
    `, [req.user.id]);
    
    res.json(requests);
  } catch (error) {
    console.error('Get vendor booking requests error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/vendor/booking-requests/:id/quote - Vendor submits custom price
app.put('/api/vendor/booking-requests/:id/quote', authenticateToken, requireVendor, async (req, res) => {
  try {
    const requestId = parseInt(req.params.id);
    const { quotedPrice, quoteNotes } = req.body;
    
    if (!quotedPrice || isNaN(parseFloat(quotedPrice))) {
      return res.status(400).json({ error: 'Valid quoted price is required' });
    }
    
    // Get the booking request
    const [requests] = await pool.query('SELECT * FROM booking_requests WHERE id = ?', [requestId]);
    
    if (requests.length === 0) {
      return res.status(404).json({ error: 'Booking request not found' });
    }
    
    const request = requests[0];
    
    // Verify the vendor owns this request
    if (String(request.vendor_id) !== String(req.user.id)) {
      return res.status(403).json({ error: 'Not authorized to update this request' });
    }
    
    // Check if request is in quote_requested status
    if (request.status !== 'quote_requested') {
      return res.status(400).json({ error: 'This request has already been processed' });
    }
    
    // Update with vendor's quote
    await pool.query(
      'UPDATE booking_requests SET quoted_price = ?, quote_notes = ?, status = ?, updated_at = NOW() WHERE id = ?',
      [quotedPrice, quoteNotes || null, 'quote_sent', requestId]
    );
    
    res.json({ message: 'Quote sent to customer successfully' });
  } catch (error) {
    console.error('Vendor quote error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/customer/booking-requests/:id/accept - Customer accepts quote
app.put('/api/customer/booking-requests/:id/accept', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'customer') {
      return res.status(403).json({ error: 'Only customers can accept quotes' });
    }
    
    const requestId = parseInt(req.params.id);
    
    // Get the booking request
    const [requests] = await pool.query(`
      SELECT br.*, s.vendor_id
      FROM booking_requests br
      INNER JOIN services s ON br.service_id = s.id
      WHERE br.id = ?
    `, [requestId]);
    
    if (requests.length === 0) {
      return res.status(404).json({ error: 'Booking request not found' });
    }
    
    const request = requests[0];
    
    // Verify the customer owns this request
    if (String(request.customer_id) !== String(req.user.id)) {
      return res.status(403).json({ error: 'Not authorized to update this request' });
    }
    
    // Check if request is in quote_sent status
    if (request.status !== 'quote_sent') {
      return res.status(400).json({ error: 'Cannot accept - no quote has been sent yet' });
    }
    
    // Update status to confirmed
    await pool.query(
      'UPDATE booking_requests SET status = ?, updated_at = NOW() WHERE id = ?',
      ['confirmed', requestId]
    );
    
    // Optionally create a booking record as well
    // This depends on your business logic
    
    res.json({ message: 'Quote accepted successfully! You can now proceed to payment.' });
  } catch (error) {
    console.error('Accept quote error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/customer/booking-requests/:id/reject - Customer rejects quote
app.put('/api/customer/booking-requests/:id/reject', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'customer') {
      return res.status(403).json({ error: 'Only customers can reject quotes' });
    }
    
    const requestId = parseInt(req.params.id);
    
    // Get the booking request
    const [requests] = await pool.query('SELECT * FROM booking_requests WHERE id = ?', [requestId]);
    
    if (requests.length === 0) {
      return res.status(404).json({ error: 'Booking request not found' });
    }
    
    const request = requests[0];
    
    // Verify the customer owns this request
    if (String(request.customer_id) !== String(req.user.id)) {
      return res.status(403).json({ error: 'Not authorized to update this request' });
    }
    
    // Check if request is in quote_sent status
    if (request.status !== 'quote_sent') {
      return res.status(400).json({ error: 'Cannot reject - no quote has been sent yet' });
    }
    
    // Update status to rejected
    await pool.query(
      'UPDATE booking_requests SET status = ?, updated_at = NOW() WHERE id = ?',
      ['rejected', requestId]
    );
    
    res.json({ message: 'Quote rejected' });
  } catch (error) {
    console.error('Reject quote error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/admin/booking-requests - Admin views all quote requests
app.get('/api/admin/booking-requests', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const [requests] = await pool.query(`
      SELECT br.*, 
             s.name as service_name, 
             s.category,
             cu.name as customer_name,
             cu.email as customer_email,
             vu.name as vendor_name,
             vu.email as vendor_email
      FROM booking_requests br
      INNER JOIN services s ON br.service_id = s.id
      INNER JOIN users cu ON br.customer_id = cu.id
      INNER JOIN users vu ON br.vendor_id = vu.id
      ORDER BY br.created_at DESC
    `);
    
    res.json(requests);
  } catch (error) {
    console.error('Get all booking requests error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});


// GET /api/booking-requests/vendor  → alias for /api/vendor/booking-requests
app.get('/api/booking-requests/vendor', authenticateToken, requireVendor, async (req, res) => {
  try {
    const [requests] = await pool.query(`
      SELECT br.*,
             s.name  AS service_name,
             s.category,
             s.image,
             s.price_per_person,
             cu.name  AS customer_name,
             cu.email AS customer_email
      FROM booking_requests br
      INNER JOIN services s ON br.service_id = s.id
      INNER JOIN users    cu ON br.customer_id = cu.id
      WHERE br.vendor_id = ?
      ORDER BY br.created_at DESC
    `, [req.user.id]);

    res.json(requests);
  } catch (error) {
    console.error('GET /api/booking-requests/vendor error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/booking-requests/customer  → alias for /api/customer/booking-requests
app.get('/api/booking-requests/customer', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'customer') {
      return res.status(403).json({ error: 'Customer access required' });
    }

    const [requests] = await pool.query(`
      SELECT br.*,
             s.name     AS service_name,
             s.category,
             s.image,
             s.vendor_id,
             u.name     AS vendor_name
      FROM booking_requests br
      INNER JOIN services s ON br.service_id = s.id
      INNER JOIN users    u ON br.vendor_id   = u.id
      WHERE br.customer_id = ?
      ORDER BY br.created_at DESC
    `, [req.user.id]);

    res.json(requests);
  } catch (error) {
    console.error('GET /api/booking-requests/customer error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ─── Stats endpoint ────────────────────────────────────────────────────────────

// GET /api/booking-requests/stats  — vendor dashboard stats card
app.get('/api/booking-requests/stats', authenticateToken, requireVendor, async (req, res) => {
  try {
    // Total inquiries received by this vendor
    const [[{ total }]] = await pool.query(
      'SELECT COUNT(*) AS total FROM booking_requests WHERE vendor_id = ?',
      [req.user.id]
    );

    // Confirmed count (for acceptance rate)
    const [[{ confirmed }]] = await pool.query(
      "SELECT COUNT(*) AS confirmed FROM booking_requests WHERE vendor_id = ? AND status IN ('confirmed','vendor_done','customer_done','completed')",
      [req.user.id]
    );

    const acceptance_rate =
      total > 0 ? ((confirmed / total) * 100).toFixed(1) + '%' : '0%';

    // Average rating from vendor_profiles
    const [[profile]] = await pool.query(
      'SELECT rating FROM vendor_profiles WHERE user_id = ?',
      [req.user.id]
    );
const avg_rating = profile ? Number(profile.rating || 0).toFixed(1) : '0.0';

    // Total earnings from completed booking_requests
    // (uses total_amount stored on the booking_request row when both sides mark done)
const [[{ earnings }]] = await pool.query(`
      SELECT COALESCE(SUM(COALESCE(total_amount, quoted_price * number_of_persons, 0)), 0) AS earnings
      FROM booking_requests
      WHERE vendor_id = ? AND status = 'completed'
    `, [req.user.id]);

    res.json({
      inquiries: total,
      acceptance_rate,
      avg_rating,
      earnings: Number(earnings),
    });
  } catch (error) {
    console.error('GET /api/booking-requests/stats error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ─── Vendor directly accepts a request (quote_requested → confirmed) ───────────

// PUT /api/booking-requests/:id/accept
app.put('/api/booking-requests/:id/accept', authenticateToken, requireVendor, async (req, res) => {
  try {
    const requestId = parseInt(req.params.id);

    const [rows] = await pool.query(
      'SELECT * FROM booking_requests WHERE id = ?',
      [requestId]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Booking request not found' });
    }
    const br = rows[0];

    if (String(br.vendor_id) !== String(req.user.id)) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    // Allow accept from quote_requested OR quote_sent
    if (!['quote_requested', 'quote_sent'].includes(br.status)) {
      return res.status(400).json({ error: `Cannot accept a request with status "${br.status}"` });
    }

    await pool.query(
      'UPDATE booking_requests SET status = ?, updated_at = NOW() WHERE id = ?',
      ['confirmed', requestId]
    );

    res.json({ message: 'Booking request accepted. Service is now confirmed.' });
  } catch (error) {
    console.error('PUT /api/booking-requests/:id/accept error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ─── Vendor directly rejects a request (quote_requested → rejected) ────────────

// PUT /api/booking-requests/:id/reject
app.put('/api/booking-requests/:id/reject', authenticateToken, requireVendor, async (req, res) => {
  try {
    const requestId = parseInt(req.params.id);

    const [rows] = await pool.query(
      'SELECT * FROM booking_requests WHERE id = ?',
      [requestId]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Booking request not found' });
    }
    const br = rows[0];

    if (String(br.vendor_id) !== String(req.user.id)) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    if (!['quote_requested', 'quote_sent'].includes(br.status)) {
      return res.status(400).json({ error: `Cannot reject a request with status "${br.status}"` });
    }

    await pool.query(
      'UPDATE booking_requests SET status = ?, updated_at = NOW() WHERE id = ?',
      ['rejected', requestId]
    );

    res.json({ message: 'Booking request rejected.' });
  } catch (error) {
    console.error('PUT /api/booking-requests/:id/reject error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ─── Vendor marks service as done (confirmed → vendor_done, or completed) ───────

// PUT /api/booking-requests/:id/vendor-done
app.put('/api/booking-requests/:id/vendor-done', authenticateToken, requireVendor, async (req, res) => {
  try {
    const requestId = parseInt(req.params.id);

    const [rows] = await pool.query(
      'SELECT * FROM booking_requests WHERE id = ?',
      [requestId]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Booking request not found' });
    }
    const br = rows[0];

    if (String(br.vendor_id) !== String(req.user.id)) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    if (br.status !== 'confirmed') {
      return res.status(400).json({ error: 'Can only mark done when status is "confirmed"' });
    }

    if (br.vendor_done) {
      return res.status(400).json({ error: 'Already marked as done by vendor' });
    }

    // Determine new status
    const newStatus = br.customer_done ? 'completed' : 'vendor_done';

    await pool.query(
      'UPDATE booking_requests SET vendor_done = TRUE, status = ?, updated_at = NOW() WHERE id = ?',
      [newStatus, requestId]
    );

    // If both sides done → record the earning
    if (newStatus === 'completed') {
      await createBookingRequestEarning(br, br.vendor_id);
    }

    const msg =
      newStatus === 'completed'
        ? 'Both sides confirmed — service marked as completed!'
        : 'Service marked done by you. Waiting for customer to confirm.';

    res.json({ message: msg, status: newStatus });
  } catch (error) {
    console.error('PUT /api/booking-requests/:id/vendor-done error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ─── Customer marks service as done (vendor_done → completed) ──────────────────
// NOTE: The old /api/customer/booking-requests/:id/accept handled QUOTE accept.
//       This new endpoint handles the SERVICE DONE step after confirmation.

// PUT /api/booking-requests/:id/customer-done
app.put('/api/booking-requests/:id/customer-done', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'customer') {
      return res.status(403).json({ error: 'Customer access required' });
    }

    const requestId = parseInt(req.params.id);

    const [rows] = await pool.query(
      'SELECT * FROM booking_requests WHERE id = ?',
      [requestId]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Booking request not found' });
    }
    const br = rows[0];

    if (String(br.customer_id) !== String(req.user.id)) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    if (!['confirmed', 'vendor_done'].includes(br.status)) {
      return res.status(400).json({ error: `Cannot mark done at status "${br.status}"` });
    }

    if (br.customer_done) {
      return res.status(400).json({ error: 'Already marked as done by customer' });
    }

    const newStatus = br.vendor_done ? 'completed' : 'customer_done';

    await pool.query(
      'UPDATE booking_requests SET customer_done = TRUE, status = ?, updated_at = NOW() WHERE id = ?',
      [newStatus, requestId]
    );

    if (newStatus === 'completed') {
      await createBookingRequestEarning(br, br.vendor_id);
    }

    const msg =
      newStatus === 'completed'
        ? 'Both sides confirmed — service marked as completed!'
        : 'Service marked done by you. Waiting for vendor to confirm.';

    res.json({ message: msg, status: newStatus });
  } catch (error) {
    console.error('PUT /api/booking-requests/:id/customer-done error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ─── Helper: record earnings when a booking_request completes ─────────────────
// Separate from createEarning() which handles the old bookings table.
async function createBookingRequestEarning(br, vendorId) {
  try {
    // Avoid duplicate earnings
    const [existing] = await pool.query(
      'SELECT id FROM vendor_earnings WHERE booking_id = ? AND service_id = ?',
      [br.id, br.service_id]
    );
    if (existing.length > 0) {
      console.log(`Earning already exists for booking_request ${br.id}`);
      return;
    }

    // Calculate total — prefer stored total_amount, else derive from quote
    const quotedPrice = parseFloat(br.quoted_price) || 0;
    const numPersons = parseInt(br.number_of_persons) || 0;
    const totalAmount =
      parseFloat(br.total_amount) ||
      (quotedPrice * numPersons) ||
      0;

    if (!totalAmount || totalAmount <= 0) {
      console.log(`⚠️ Skipping earning for request ${br.id} — total_amount is 0 or missing`);
      return;
    }

    await pool.query(`
      INSERT INTO vendor_earnings
        (booking_id, vendor_id, customer_id, service_id, persons, price_per_person, total_amount)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [
      br.id,
      vendorId,
      br.customer_id,
      br.service_id,
      numPersons,
      quotedPrice,
      totalAmount,
    ]);

    console.log(`✅ Booking request earning recorded: $${totalAmount} for request ${br.id}`);

    // Also update vendor stats
    await pool.query(`
      UPDATE vendor_profiles
      SET updated_at = NOW()
      WHERE user_id = ?
    `, [vendorId]);

  } catch (error) {
    console.error('createBookingRequestEarning error:', error);
  }
}

// ─── REVIEWS ROUTES ───────────────────────────────────────────────────────────

app.get('/api/reviews/service/:serviceId', async (req, res) => {
  try {
    const [reviews] = await pool.query(`
      SELECT r.*, u.name as customer_name
      FROM reviews r INNER JOIN users u ON r.customer_id = u.id
      WHERE r.service_id = ? ORDER BY r.created_at DESC
    `, [req.params.serviceId]);
    res.json(reviews);
  } catch (error) {
    console.error('Get reviews error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/reviews', async (req, res) => {
  try {
    const [reviews] = await pool.query(`
      SELECT r.*, u.name as customer_name, s.name as service_name
      FROM reviews r
      INNER JOIN users u ON r.customer_id = u.id
      INNER JOIN services s ON r.service_id = s.id
      ORDER BY r.created_at DESC LIMIT 20
    `);
    res.json(reviews);
  } catch (error) {
    console.error('Get reviews error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Check if customer has already rated a specific service
app.get('/api/reviews/check/:serviceId', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'customer') {
      return res.status(403).json({ error: 'Only customers can check ratings' });
    }
    
    const serviceId = parseInt(req.params.serviceId);
    const customerId = req.user.id;
    
    // Check if customer has already reviewed this service
    const [existing] = await pool.query(
      'SELECT id FROM reviews WHERE customer_id = ? AND service_id = ?',
      [customerId, serviceId]
    );
    
    // Also check in booking_ratings table
    const [bookingRatings] = await pool.query(
      'SELECT id FROM booking_ratings WHERE customer_id = ? AND service_id = ?',
      [customerId, serviceId]
    );
    
    const hasRated = existing.length > 0 || bookingRatings.length > 0;
    
    res.json({ 
      hasRated: hasRated,
      canRate: hasRated ? false : true,
      message: hasRated ? 'You have already rated this service' : 'You can rate this service'
    });
  } catch (error) {
    console.error('Check rating error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get bookings that are done/can be rated (for customer)
app.get('/api/bookings/can-rate', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'customer') {
      return res.status(403).json({ error: 'Only customers can access this' });
    }
    
    // Get bookings that are confirmed or completed AND is_done = true
    const [bookings] = await pool.query(`
      SELECT b.*, s.name as service_name, s.category, s.price, s.image, s.vendor_id, u.name as vendor_name
      FROM bookings b
      INNER JOIN services s ON b.service_id = s.id
      INNER JOIN users u ON s.vendor_id = u.id
      WHERE b.customer_id = ? AND (b.status = 'completed' OR b.is_done = TRUE)
      ORDER BY b.created_at DESC
    `, [req.user.id]);
    
    // For each booking, check if customer has already rated
    const bookingsWithRatingStatus = await Promise.all(bookings.map(async (booking) => {
      const [existing] = await pool.query(
        'SELECT id FROM reviews WHERE customer_id = ? AND service_id = ?',
        [req.user.id, booking.service_id]
      );
      return {
        ...booking,
        hasRated: existing.length > 0
      };
    }));
    
    res.json(bookingsWithRatingStatus);
  } catch (error) {
    console.error('Get can-rate bookings error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/reviews', authenticateToken, async (req, res) => {
  try {
    const { serviceId, rating, comment, bookingId } = req.body;
    if (req.user.role !== 'customer') {
      return res.status(403).json({ error: 'Only customers can leave reviews' });
    }
    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Rating must be between 1 and 5' });
    }
    
    // Check if booking is done or completed - allow rating only when service is done
    const [bookings] = await pool.query(
      'SELECT id FROM bookings WHERE customer_id = ? AND service_id = ? AND (status = ? OR is_done = TRUE)',
      [req.user.id, serviceId, 'completed']
    );
    if (bookings.length === 0) {
      return res.status(403).json({ error: 'You must wait for the vendor to mark the service as done before leaving a review' });
    }
    
    const actualBookingId = bookingId || bookings[0].id;
    
    // One rating per booking — customer can rate same service for different bookings
    const [existing] = await pool.query('SELECT id FROM booking_ratings WHERE customer_id = ? AND booking_id = ?', [req.user.id, actualBookingId]);
    if (existing.length > 0) {
      return res.status(400).json({ error: 'You have already rated this booking' });
    }
    const [result] = await pool.query(
      'INSERT INTO reviews (customer_id, service_id, booking_id, rating, comment) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, serviceId, actualBookingId, rating, comment]
    );
    
    // Record in booking_ratings table to track that this customer rated this service
    try {
      await pool.query(
        'INSERT INTO booking_ratings (booking_id, customer_id, service_id) VALUES (?, ?, ?)',
        [actualBookingId, req.user.id, serviceId]
      );
    } catch (ratingError) {
      // Ignore if already exists - unique constraint will handle this
      console.log('Booking rating already recorded or error:', ratingError.message);
    }
    
    await updateServiceRating(serviceId);
    res.status(201).json({ id: result.insertId, message: 'Review created successfully' });
  } catch (error) {
    console.error('Create review error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.delete('/api/reviews/:id', authenticateToken, async (req, res) => {
  try {
    const [reviews] = await pool.query('SELECT customer_id, service_id FROM reviews WHERE id = ?', [req.params.id]);
    if (reviews.length === 0) return res.status(404).json({ error: 'Review not found' });
    if (reviews[0].customer_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized' });
    }
    const serviceId = reviews[0].service_id;
    await pool.query('DELETE FROM reviews WHERE id = ?', [req.params.id]);
    await updateServiceRating(serviceId);
    res.json({ message: 'Review deleted successfully' });
  } catch (error) {
    console.error('Delete review error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

async function updateServiceRating(serviceId) {
  const [result] = await pool.query(
    'SELECT AVG(rating) as avg_rating, COUNT(*) as review_count FROM reviews WHERE service_id = ?',
    [serviceId]
  );
  await pool.query('UPDATE services SET rating = ?, reviews = ? WHERE id = ?', [
    Math.round((result[0].avg_rating || 0) * 10) / 10,
    result[0].review_count || 0,
    serviceId,
  ]);
}

// ─── SUCCESS STORIES / TESTIMONIALS ROUTES ───────────────────────────────────

// Get all verified success stories (public - for landing page)
// Only shows vendor-submitted stories (customer_id IS NULL), not customer testimonials
app.get('/api/success-stories', async (req, res) => {
  try {
    const [stories] = await pool.query(`
      SELECT ss.*, u.name as vendor_name, u.profile_picture as vendor_picture
      FROM success_stories ss
      INNER JOIN users u ON ss.vendor_id = u.id
      WHERE ss.is_verified = 'approved' AND ss.customer_id IS NULL
      ORDER BY ss.created_at DESC
    `);
    res.json(stories);
  } catch (error) {
    console.error('Get success stories error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get all success stories including pending (admin only)
app.get('/api/success-stories/all', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const [stories] = await pool.query(`
      SELECT ss.*, u.name as vendor_name, u.profile_picture as vendor_picture,
             cu.name as customer_name, cu.profile_picture as customer_picture
      FROM success_stories ss
      INNER JOIN users u ON ss.vendor_id = u.id
      LEFT JOIN users cu ON ss.customer_id = cu.id
      ORDER BY ss.created_at DESC
    `);
    res.json(stories);
  } catch (error) {
    console.error('Get all success stories error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Vendor submits a success story
app.post('/api/success-stories', authenticateToken, requireVendor, upload.single('image'), async (req, res) => {
  try {
    const { title, description, clientName, rating } = req.body;
    const image = req.file ? `/uploads/${req.file.filename}` : null;
    const [result] = await pool.query(
      'INSERT INTO success_stories (vendor_id, title, description, client_name, rating, image, is_verified) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [req.user.id, title, description, clientName, rating || 5, image, 'pending']
    );
    res.status(201).json({ id: result.insertId, message: 'Success story submitted for review' });
  } catch (error) {
    console.error('Create success story error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Customer submits a testimonial
app.post('/api/testimonials', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'customer') {
      return res.status(403).json({ error: 'Only customers can submit testimonials' });
    }
    const { vendorId, rating, comment, bookingId, serviceId } = req.body;
    
    if (!vendorId || !rating || !bookingId) {
      return res.status(400).json({ error: 'Vendor ID, rating, and bookingId are required' });
    }
    
    const commentText = comment || '';
    
    // Verify the vendor exists
    const [vendors] = await pool.query('SELECT id FROM users WHERE id = ? AND role = ?', [vendorId, 'vendor']);
    if (vendors.length === 0) {
      return res.status(404).json({ error: 'Vendor not found' });
    }
    
    // ✅ NEW: Check if customer already rated this booking
    const [existingRating] = await pool.query(
      'SELECT id FROM booking_ratings WHERE customer_id = ? AND booking_id = ?',
      [req.user.id, bookingId]
    );
    if (existingRating.length > 0) {
      return res.status(400).json({ error: `Already rated this service (Booking #${bookingId})` });
    }
    
    // Verify booking exists and belongs to this customer + service/vendor match
    const [booking] = await pool.query(`
      SELECT b.*, s.id as service_id 
      FROM bookings b 
      INNER JOIN services s ON b.service_id = s.id 
      WHERE b.id = ? AND b.customer_id = ?
    `, [bookingId, req.user.id]);
    if (booking.length === 0) {
      return res.status(400).json({ error: 'Invalid booking or not your booking' });
    }
    const targetServiceId = booking[0].service_id;
    
    // Atomic transaction: Insert booking_rating + success_stories
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      // Insert into booking_ratings first (enforces unique constraint)
      const [bookingRatingInsertResult] = await connection.query(
        'INSERT INTO booking_ratings (booking_id, customer_id, service_id) VALUES (?, ?, ?)',
        [bookingId, req.user.id, targetServiceId]
      );

      // ✅ FIX: derive the actual vendor from the booking's service
      const [serviceRows] = await connection.query(
        'SELECT vendor_id FROM services WHERE id = ?',
        [targetServiceId]
      );
      const actualVendorId = serviceRows?.[0]?.vendor_id;
      if (!actualVendorId) {
        throw new Error('Service vendor not found for booking');
      }

      if (String(actualVendorId) !== String(vendorId)) {
        console.log('⚠️ Testimonial vendorId mismatch. Using actualVendorId:', {
          vendorId,
          actualVendorId,
          bookingId,
          customerId: req.user.id,
          serviceId: targetServiceId,
        });
      }

      // Insert success_stories testimonial (always with the correct vendor)
      const [result] = await connection.query(
        'INSERT INTO success_stories (vendor_id, customer_id, title, description, rating, is_verified, booking_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [actualVendorId, req.user.id, 'Customer Testimonial', commentText, rating, 'approved', bookingId]
      );

      // ✅ Optional: persist into `reviews` (used for service.rating). 
      // If reviews unique constraint fails, we still want the testimonial (success_stories) to save.
      try {
        await connection.query(
          'INSERT INTO reviews (customer_id, service_id, rating, comment) VALUES (?, ?, ?, ?)',
          [req.user.id, targetServiceId, rating, commentText]
        );
      } catch (reviewsError) {
        if (reviewsError?.code !== 'ER_DUP_ENTRY') {
          throw reviewsError;
        }
        console.log('ℹ️ reviews insert skipped (duplicate):', reviewsError?.sqlMessage || reviewsError?.message);
      }




      // Quick sanity check: ensure success story was created inside the tx
      if (!result || !result.insertId) {
        throw new Error('Testimonial insert failed (no insertId)');
      }

      await connection.commit();
      
      console.log('✅ Testimonial saved:', {
        bookingId,
        customerId: req.user.id,
        vendorId,
        bookingRatingInsertId: bookingRatingInsertResult?.insertId,
        successStoryId: result.insertId,
        serviceId: targetServiceId,
      });
      
      // Update vendor's rating from approved testimonials
      await updateVendorRating(vendorId);
      
      // Update service rating
      await updateServiceRating(targetServiceId);
      
      res.status(201).json({ 
        id: result.insertId, 
        message: 'Rating submitted successfully! Thank you' 
      });
    } catch (txError) {
      await connection.rollback();
      // Log full SQL error so we can debug why `reviews` insert isn't persisting
      console.error('❌ Testimonial transaction failed:', {
        message: txError?.message,
        code: txError?.code,
        sqlMessage: txError?.sqlMessage,
        sql: txError?.sql,
      });
      throw txError;
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Create testimonial error:', error);


    const bookingIdForError = typeof bookingId !== 'undefined' ? bookingId : (req.body?.bookingId ?? null);

    if (error && error.code === 'ER_DUP_ENTRY') {
      res.status(400).json({ error: `Already rated this service (Booking #${bookingIdForError})` });
    } else {
      res.status(500).json({ error: 'Server error' });
    }
  }

});

// Function to update vendor's rating from approved testimonials
async function updateVendorRating(vendorId) {
  try {
    // Get average rating from approved testimonials for this vendor
    const [result] = await pool.query(
      'SELECT AVG(rating) as avg_rating, COUNT(*) as testimonial_count FROM success_stories WHERE vendor_id = ? AND is_verified = ?',
      [vendorId, 'approved']
    );
    
    const avgRating = result[0].avg_rating || 0;
    const testimonialCount = result[0].testimonial_count || 0;
    
    // Update vendor_profiles with the new rating
    await pool.query(
      'UPDATE vendor_profiles SET rating = ?, testimonial_count = ?, updated_at = NOW() WHERE user_id = ?',
      [Math.round(avgRating * 10) / 10, testimonialCount, vendorId]
    );
    
    console.log(`✅ Vendor ${vendorId} rating updated: ${avgRating.toFixed(2)} (${testimonialCount} testimonials)`);
  } catch (error) {
    console.error('Error updating vendor rating:', error);
  }
}

// Get customer's own testimonials
app.get('/api/testimonials/my', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'customer') {
      return res.status(403).json({ error: 'Only customers can view their testimonials' });
    }
    
    const [stories] = await pool.query(`
      SELECT ss.*, u.name as vendor_name, u.profile_picture as vendor_picture
      FROM success_stories ss
      INNER JOIN users u ON ss.vendor_id = u.id
      WHERE ss.customer_id = ?
      ORDER BY ss.created_at DESC
    `, [req.user.id]);
    
    res.json(stories);
  } catch (error) {
    console.error('Get my testimonials error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get testimonials for a vendor (vendor's own view - shows customer-submitted testimonials)
app.get('/api/testimonials/vendor', authenticateToken, async (req, res) => {
  try {
    // Vendor sees only their own submitted success stories (no customer testimonials)
    const vendorId = req.user.id;
    
    const [stories] = await pool.query(`
      SELECT ss.*, u.name as customer_name, u.profile_picture as customer_picture
      FROM success_stories ss
      LEFT JOIN users u ON ss.customer_id = u.id
      WHERE ss.vendor_id = ? AND ss.customer_id IS NULL
      ORDER BY ss.created_at DESC
    `, [vendorId]);
    
    res.json(stories);
  } catch (error) {
    console.error('Get vendor testimonials error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});


// Admin verifies a success story/testimonial
app.put('/api/success-stories/:id/verify', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { status } = req.body; // 'approved' or 'rejected'
    
    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status. Must be approved or rejected' });
    }
    
    const [stories] = await pool.query('SELECT id, vendor_id FROM success_stories WHERE id = ?', [req.params.id]);
    if (stories.length === 0) {
      return res.status(404).json({ error: 'Success story not found' });
    }
    
    const vendorId = stories[0].vendor_id;
    await pool.query('UPDATE success_stories SET is_verified = ?, updated_at = NOW() WHERE id = ?', [status, req.params.id]);
    
    // Update vendor's rating when testimonial is approved
    if (status === 'approved') {
      await updateVendorRating(vendorId);
    }
    
    res.json({ message: `Success story ${status} successfully` });
  } catch (error) {
    console.error('Verify success story error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.put('/api/success-stories/:id', authenticateToken, requireVendor, upload.single('image'), async (req, res) => {
  try {
    const { title, description, clientName, rating } = req.body;
    const [stories] = await pool.query('SELECT vendor_id FROM success_stories WHERE id = ?', [req.params.id]);
    if (stories.length === 0) return res.status(404).json({ error: 'Success story not found' });
    if (stories[0].vendor_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized' });
    }
    let query = 'UPDATE success_stories SET title = ?, description = ?, client_name = ?, rating = ?';
    const params = [title, description, clientName, rating || 5];
    if (req.file) { query += ', image = ?'; params.push(`/uploads/${req.file.filename}`); }
    query += ', is_verified = ? WHERE id = ?';
    params.push('pending', req.params.id);
    await pool.query(query, params);
    res.json({ message: 'Success story updated successfully' });
  } catch (error) {
    console.error('Update success story error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.delete('/api/success-stories/:id', authenticateToken, requireVendor, async (req, res) => {
  try {
    const [stories] = await pool.query('SELECT vendor_id FROM success_stories WHERE id = ?', [req.params.id]);
    if (stories.length === 0) return res.status(404).json({ error: 'Success story not found' });
    if (stories[0].vendor_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized' });
    }
    await pool.query('DELETE FROM success_stories WHERE id = ?', [req.params.id]);
    res.json({ message: 'Success story deleted successfully' });
  } catch (error) {
    console.error('Delete success story error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ─── FAQ ROUTES ───────────────────────────────────────────────────────────────

// GET /api/faqs - Public endpoint (accessible by all users)
// Returns a list of ALL FAQs sorted by newest first
// Supports search and category filtering
app.get('/api/faqs', async (req, res) => {
  try {
    const { search, category } = req.query;
    
    // Get ALL FAQs from the database - no user_id filter needed for public FAQs
    let query = 'SELECT * FROM faqs WHERE answer IS NOT NULL AND answer != ""';
    const params = [];
    
    // Search by keyword in question or answer
    if (search) {
      query += ' AND (question LIKE ? OR answer LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }
    
    // Filter by category
    if (category && category !== 'all') {
      query += ' AND category = ?';
      params.push(category);
    }
    
    // Sort by newest first
    query += ' ORDER BY created_at DESC';
    
    const [faqs] = await pool.query(query, params);
    res.json(faqs);
  } catch (error) {
    console.error('Get FAQs error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/faqs/all - Admin only: Get all FAQs including unanswered
app.get('/api/faqs/all', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { search, category } = req.query;
    
    let query = 'SELECT * FROM faqs WHERE 1=1';
    const params = [];
    
    // Search by keyword in question or answer
    if (search) {
      query += ' AND (question LIKE ? OR answer LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }
    
    // Filter by category
    if (category && category !== 'all') {
      query += ' AND category = ?';
      params.push(category);
    }
    
    // Sort by newest first
    query += ' ORDER BY created_at DESC';
    
    const [faqs] = await pool.query(query, params);
    res.json(faqs);
  } catch (error) {
    console.error('Get all FAQs error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/admin/faqs - Admin only: Create a new FAQ
app.post('/api/admin/faqs', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { question, answer, category } = req.body;
    
    if (!question) {
      return res.status(400).json({ error: 'Question is required' });
    }
    
    const [result] = await pool.query(
      'INSERT INTO faqs (question, answer, category) VALUES (?, ?, ?)',
      [question, answer || null, category || 'general']
    );
    
    res.status(201).json({ 
      id: result.insertId, 
      message: 'FAQ created successfully',
      question,
      answer,
      category: category || 'general'
    });
  } catch (error) {
    console.error('Create FAQ error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/admin/faqs/:id - Admin only: Update an existing FAQ
app.put('/api/admin/faqs/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { question, answer, category } = req.body;
    const faqId = req.params.id;
    
    // Check if FAQ exists
    const [faqs] = await pool.query('SELECT id FROM faqs WHERE id = ?', [faqId]);
    if (faqs.length === 0) {
      return res.status(404).json({ error: 'FAQ not found' });
    }
    
    // Build update query dynamically
    const updates = [];
    const params = [];
    
    if (question !== undefined) {
      updates.push('question = ?');
      params.push(question);
    }
    if (answer !== undefined) {
      updates.push('answer = ?');
      params.push(answer);
    }
    if (category !== undefined) {
      updates.push('category = ?');
      params.push(category);
    }
    
    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }
    
    params.push(faqId);
    
    await pool.query(
      `UPDATE faqs SET ${updates.join(', ')}, updated_at = NOW() WHERE id = ?`,
      params
    );
    
    res.json({ message: 'FAQ updated successfully' });
  } catch (error) {
    console.error('Update FAQ error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/admin/faqs/:id - Admin only: Delete an FAQ
app.delete('/api/admin/faqs/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const faqId = req.params.id;
    
    // Check if FAQ exists
    const [faqs] = await pool.query('SELECT id FROM faqs WHERE id = ?', [faqId]);
    if (faqs.length === 0) {
      return res.status(404).json({ error: 'FAQ not found' });
    }
    
    await pool.query('DELETE FROM faqs WHERE id = ?', [faqId]);
    
    res.json({ message: 'FAQ deleted successfully' });
  } catch (error) {
    console.error('Delete FAQ error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Legacy route - kept for backward compatibility
// PUT /api/faqs/:id/answer - Admin only: Answer an FAQ
app.put('/api/faqs/:id/answer', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { answer } = req.body;
    const faqId = req.params.id;
    
    // Check if FAQ exists
    const [faqs] = await pool.query('SELECT id FROM faqs WHERE id = ?', [faqId]);
    if (faqs.length === 0) {
      return res.status(404).json({ error: 'FAQ not found' });
    }
    
    await pool.query('UPDATE faqs SET answer = ?, answered_at = NOW() WHERE id = ?', [answer, faqId]);
    res.json({ message: 'FAQ answered successfully' });
  } catch (error) {
    console.error('Answer FAQ error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Legacy POST route - kept for backward compatibility
app.post('/api/faqs', authenticateToken, async (req, res) => {
  try {
    const { question, category } = req.body;
    if (!question) return res.status(400).json({ error: 'Question is required' });
    
    // For non-admin users, create question without answer
    const isAdmin = req.user.id === 'admin-1' || req.user.email === 'admin@eventify.com';
    
    if (isAdmin) {
      const [result] = await pool.query(
        'INSERT INTO faqs (question, answer, category) VALUES (?, ?, ?)',
        [question, '', category || 'general']
      );
      res.status(201).json({ id: result.insertId, message: 'FAQ created successfully' });
    } else {
      // Non-admin users can only submit questions
      const [result] = await pool.query(
        'INSERT INTO faqs (user_id, question, category) VALUES (?, ?, ?)',
        [req.user.id, question, category || 'general']
      );
      res.status(201).json({ id: result.insertId, message: 'Question submitted successfully' });
    }
  } catch (error) {
    console.error('Create FAQ error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Legacy DELETE route - kept for backward compatibility
app.delete('/api/faqs/:id', authenticateToken, async (req, res) => {
  try {
    const [faqs] = await pool.query('SELECT user_id FROM faqs WHERE id = ?', [req.params.id]);
    if (faqs.length === 0) return res.status(404).json({ error: 'FAQ not found' });
    
    // Only admin can delete any FAQ, users can only delete their own
    const isAdmin = req.user.id === 'admin-1' || req.user.email === 'admin@eventify.com';
    if (!isAdmin && faqs[0].user_id !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }
    
    await pool.query('DELETE FROM faqs WHERE id = ?', [req.params.id]);
    res.json({ message: 'FAQ deleted successfully' });
  } catch (error) {
    console.error('Delete FAQ error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ─── CONTENT PAGES ROUTES ─────────────────────────────────────────────────────

app.get('/api/content/:page', async (req, res) => {
  try {
    const [pages] = await pool.query('SELECT * FROM content_pages WHERE page_name = ?', [req.params.page]);
    if (pages.length === 0) return res.status(404).json({ error: 'Page not found' });
    res.json(pages[0]);
  } catch (error) {
    console.error('Get content page error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.put('/api/content/:page', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { content } = req.body;
    const [pages] = await pool.query('SELECT id FROM content_pages WHERE page_name = ?', [req.params.page]);
    if (pages.length === 0) {
      await pool.query('INSERT INTO content_pages (page_name, content) VALUES (?, ?)', [req.params.page, content]);
    } else {
      await pool.query('UPDATE content_pages SET content = ?, updated_at = NOW() WHERE page_name = ?', [content, req.params.page]);
    }
    res.json({ message: 'Content page updated successfully' });
  } catch (error) {
    console.error('Update content page error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete a content page
app.delete('/api/content/:page', authenticateToken, requireAdmin, async (req, res) => {
  try {
    await pool.query('DELETE FROM content_pages WHERE page_name = ?', [req.params.page]);
    res.json({ message: 'Content page deleted successfully' });
  } catch (error) {
    console.error('Delete content page error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ─── ADMIN ROUTES ─────────────────────────────────────────────────────────────

app.get('/api/admin/users', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const [users] = await pool.query('SELECT id, email, name, role, created_at FROM users WHERE role != "admin" ORDER BY created_at DESC');
    res.json(users);
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.delete('/api/admin/users/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    await pool.query('DELETE FROM users WHERE id = ?', [req.params.id]);
    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/admin/stats', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const [[userStats]] = await pool.query(`
      SELECT COUNT(*) as total_users,
        SUM(CASE WHEN role = 'customer' THEN 1 ELSE 0 END) as customers,
        SUM(CASE WHEN role = 'vendor' THEN 1 ELSE 0 END) as vendors
      FROM users
    `);
    const [[{ total_services }]] = await pool.query('SELECT COUNT(*) as total_services FROM services');
    const [[{ total_bookings }]] = await pool.query('SELECT COUNT(*) as total_bookings FROM bookings');
    const [[{ total_reviews }]] = await pool.query('SELECT COUNT(*) as total_reviews FROM reviews');

    res.json({ ...userStats, total_services, total_bookings, total_reviews });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get vendor earnings (admin) - shows which vendors earned how much
app.get('/api/admin/vendor-earnings', authenticateToken, requireAdmin, async (req, res) => {
  try {
    // Get all vendors with their total earnings from paid bookings
    const [vendorEarnings] = await pool.query(`
      SELECT 
        u.id as vendor_id,
        u.name as vendor_name,
        u.email as vendor_email,
        COUNT(b.id) as total_bookings,
        SUM(CASE WHEN b.payment_status = 'paid' THEN 1 ELSE 0 END) as paid_bookings,
        SUM(CASE WHEN b.payment_status = 'pending' THEN 1 ELSE 0 END) as pending_bookings,
        SUM(CASE WHEN b.payment_status = 'paid' THEN COALESCE(b.price, 0) ELSE 0 END) as total_earned,
        SUM(CASE WHEN b.payment_status = 'pending' THEN COALESCE(b.price, 0) ELSE 0 END) as pending_amount
      FROM users u
      INNER JOIN services s ON u.id = s.vendor_id
      LEFT JOIN bookings b ON s.id = b.service_id
      WHERE u.role = 'vendor'
      GROUP BY u.id, u.name, u.email
      ORDER BY total_earned DESC
    `);
    
    res.json(vendorEarnings);
  } catch (error) {
    console.error('Get vendor earnings error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get vendor's earnings (vendor own view)
app.get('/api/vendors/earnings', authenticateToken, requireVendor, async (req, res) => {
  try {
    const vendorId = req.user.id;
    
    // Get this vendor's earnings from paid bookings
    const [earnings] = await pool.query(`
      SELECT 
        COUNT(b.id) as total_bookings,
        SUM(CASE WHEN b.payment_status = 'paid' THEN 1 ELSE 0 END) as paid_bookings,
        SUM(CASE WHEN b.payment_status = 'pending' THEN 1 ELSE 0 END) as pending_bookings,
        SUM(CASE WHEN b.payment_status = 'paid' THEN COALESCE(b.price, 0) ELSE 0 END) as total_earned,
        SUM(CASE WHEN b.payment_status = 'pending' THEN COALESCE(b.price, 0) ELSE 0 END) as pending_amount
      FROM bookings b
      INNER JOIN services s ON b.service_id = s.id
      WHERE s.vendor_id = ?
    `, [vendorId]);
    
    // Get recent payments
    const [recentPayments] = await pool.query(`
      SELECT 
        b.id as booking_id,
        b.booking_date,
        b.price,
        b.payment_status,
        b.paid_at,
        s.name as service_name,
        u.name as customer_name
      FROM bookings b
      INNER JOIN services s ON b.service_id = s.id
      INNER JOIN users u ON b.customer_id = u.id
      WHERE s.vendor_id = ? AND b.payment_status = 'paid'
      ORDER BY b.paid_at DESC
      LIMIT 10
    `, [vendorId]);
    
    res.json({
      summary: earnings[0] || { total_bookings: 0, paid_bookings: 0, pending_bookings: 0, total_earned: 0, pending_amount: 0 },
      recentPayments: recentPayments
    });
  } catch (error) {
    console.error('Get vendor earnings error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get all featured vendors (admin)
app.get('/api/admin/featured-vendors', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const [featuredVendors] = await pool.query(`
      SELECT fv.id, fv.vendor_id, fv.service_id, fv.display_order, fv.created_at,
             u.name as vendor_name, u.email as vendor_email,
s.name as service_name, s.category, s.image, s.rating, s.price_per_person
      FROM featured_vendors fv
      INNER JOIN users u ON fv.vendor_id = u.id
      LEFT JOIN services s ON fv.service_id = s.id
      ORDER BY fv.display_order ASC, fv.created_at DESC
    `);
    res.json(featuredVendors);
  } catch (error) {
    console.error('Get featured vendors error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Add a vendor to featured list (admin)
app.post('/api/admin/featured-vendors', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { vendorId, serviceId, displayOrder } = req.body;
    
    if (!vendorId) {
      return res.status(400).json({ error: 'Vendor ID is required' });
    }
    
    // Check if vendor exists
    const [vendors] = await pool.query('SELECT id, role FROM users WHERE id = ?', [vendorId]);
    if (vendors.length === 0) {
      return res.status(404).json({ error: 'Vendor not found' });
    }
    
    if (vendors[0].role !== 'vendor') {
      return res.status(400).json({ error: 'User is not a vendor' });
    }
    
    // Check if already featured
    const [existing] = await pool.query('SELECT id FROM featured_vendors WHERE vendor_id = ?', [vendorId]);
    if (existing.length > 0) {
      return res.status(400).json({ error: 'Vendor is already featured' });
    }
    
    const [result] = await pool.query(
      'INSERT INTO featured_vendors (vendor_id, service_id, display_order) VALUES (?, ?, ?)',
      [vendorId, serviceId || null, displayOrder || 0]
    );
    
    res.status(201).json({ id: result.insertId, message: 'Vendor added to featured list' });
  } catch (error) {
    console.error('Add featured vendor error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Remove a vendor from featured list (admin)
app.delete('/api/admin/featured-vendors/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM featured_vendors WHERE id = ?', [req.params.id]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Featured vendor not found' });
    }
    
    res.json({ message: 'Vendor removed from featured list' });
  } catch (error) {
    console.error('Remove featured vendor error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update featured vendor order (admin)
app.put('/api/admin/featured-vendors/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { displayOrder, serviceId } = req.body;
    
    const [existing] = await pool.query('SELECT id FROM featured_vendors WHERE id = ?', [req.params.id]);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Featured vendor not found' });
    }
    
    let query = 'UPDATE featured_vendors SET ';
    const params = [];
    
    if (displayOrder !== undefined) {
      query += 'display_order = ?';
      params.push(displayOrder);
    }
    
    if (serviceId !== undefined) {
      if (params.length > 0) query += ', ';
      query += 'service_id = ?';
      params.push(serviceId);
    }
    
    if (params.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }
    
    query += ' WHERE id = ?';
    params.push(req.params.id);
    
    await pool.query(query, params);
    res.json({ message: 'Featured vendor updated successfully' });
  } catch (error) {
    console.error('Update featured vendor error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get featured vendors for landing page (public)
app.get('/api/featured-vendors', async (req, res) => {
  try {
    const [featuredVendors] = await pool.query(`
        SELECT fv.id, fv.vendor_id, fv.service_id, fv.display_order,
             u.name as vendor_name, u.profile_picture as vendor_picture,
             s.name as service_name, s.category, s.image, s.rating as service_rating, s.reviews, s.price_per_person, s.location,
             vp.rating as vendor_rating, vp.testimonial_count
      FROM featured_vendors fv
      INNER JOIN users u ON fv.vendor_id = u.id
      LEFT JOIN services s ON fv.service_id = s.id
      INNER JOIN vendor_profiles vp ON fv.vendor_id = vp.user_id
      ORDER BY fv.display_order ASC, fv.created_at DESC
      LIMIT 6
    `);
    res.json(featuredVendors);
  } catch (error) {
    console.error('Get featured vendors error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ─── ADMIN DASHBOARD CONFIGURATION ROUTES ─────────────────────────────────────

// Get admin dashboard features
app.get('/api/admin/dashboard-features', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const adminEmail = req.user.email || process.env.ADMIN_EMAIL || 'admin@eventify.com';
    const [admins] = await pool.query('SELECT dashboard_features FROM admin WHERE email = ?', [adminEmail]);
    
    if (admins.length === 0) {
      // Return default features if admin not found in admin table
      const defaultFeatures = {
        users: true,
        vendors: true,
        bookings: true,
        services: true,
        reviews: true,
        testimonials: true,
        faqs: true,
        content: true,
        payments: true,
        analytics: true
      };
      return res.json(defaultFeatures);
    }
    
    // Parse JSON if it's a string
    let features = admins[0].dashboard_features;
    if (typeof features === 'string') {
      features = JSON.parse(features);
    }
    res.json(features);
  } catch (error) {
    console.error('Get dashboard features error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update admin dashboard features
app.put('/api/admin/dashboard-features', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { features } = req.body;
    const adminEmail = req.user.email || process.env.ADMIN_EMAIL || 'admin@eventify.com';
    
    // Validate features object
    const validFeatures = ['users', 'vendors', 'bookings', 'services', 'reviews', 'testimonials', 'faqs', 'content', 'payments', 'analytics'];
    const validatedFeatures = {};
    
    for (const key of validFeatures) {
      validatedFeatures[key] = features[key] === true;
    }
    
    const featuresJson = JSON.stringify(validatedFeatures);
    
    const [admins] = await pool.query('SELECT id FROM admin WHERE email = ?', [adminEmail]);
    if (admins.length === 0) {
      return res.status(404).json({ error: 'Admin profile not found' });
    }
    
    await pool.query('UPDATE admin SET dashboard_features = ?, updated_at = NOW() WHERE email = ?', [featuresJson, adminEmail]);
    res.json({ message: 'Dashboard features updated successfully', features: validatedFeatures });
  } catch (error) {
    console.error('Update dashboard features error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get all admins
app.get('/api/admin/all', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const [admins] = await pool.query('SELECT id, user_id, email, name, dashboard_features, created_at, updated_at FROM admin ORDER BY created_at DESC');
    res.json(admins);
  } catch (error) {
    console.error('Get all admins error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get current admin info from admin table
app.get('/api/admin/profile', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const adminEmail = req.user.email || process.env.ADMIN_EMAIL || 'admin@eventify.com';
    const [admins] = await pool.query(
      'SELECT id, user_id, email, name, profile_picture, dashboard_features, created_at, updated_at FROM admin WHERE email = ?',
      [adminEmail]
    );
    
    if (admins.length === 0) {
      return res.status(404).json({ error: 'Admin profile not found' });
    }
    
    const admin = admins[0];
    // Parse dashboard_features if it's a string
    let features = admin.dashboard_features;
    if (typeof features === 'string') {
      features = JSON.parse(features);
    }
    
    res.json({
      id: admin.id,
      user_id: admin.user_id,
      email: admin.email,
      name: admin.name,
      profile_picture: admin.profile_picture,
      dashboard_features: features,
      created_at: admin.created_at,
      updated_at: admin.updated_at
    });
  } catch (error) {
    console.error('Get admin profile error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update current admin profile in admin table
app.put('/api/admin/profile', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { name, profile_picture } = req.body;
    const adminEmail = req.user.email || process.env.ADMIN_EMAIL || 'admin@eventify.com';
    
    // Build update query dynamically
    const updates = [];
    const params = [];
    
    if (name !== undefined) {
      updates.push('name = ?');
      params.push(name);
      // Also update the name in users table to keep them in sync
      await pool.query('UPDATE users SET name = ? WHERE email = ?', [name, adminEmail]);
    }
    
    if (profile_picture !== undefined) {
      updates.push('profile_picture = ?');
      params.push(profile_picture);
    }
    
    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }
    
    updates.push('updated_at = NOW()');
    params.push(adminEmail);
    
    await pool.query(
      `UPDATE admin SET ${updates.join(', ')} WHERE email = ?`,
      params
    );
    
    res.json({ message: 'Admin profile updated successfully' });
  } catch (error) {
    console.error('Update admin profile error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ─── 404 handler ──────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.path} not found` });
});

// ─── Global error handler ─────────────────────────────────────────────────────
app.use((err, req, res, _next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

// ─── Start server ─────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🚀 Eventverse backend running on http://localhost:${PORT}`);
  console.log(`   Environment: ${process.env.NODE_ENV || 'development'}`);
});