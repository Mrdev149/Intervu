/**
 * Seed script — creates demo accounts + clears old demo data
 * Run with: npm run seed
 */

require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const User     = require('../models/User');

const DEMO_ACCOUNTS = [
  {
    name:     'Arjun Sharma',
    email:    'arjun@demo.com',
    password: 'demo1234',
    role:     'candidate',
    avatar:   '',
    isDemo:   true,
  },
  {
    name:     'Priya Patel',
    email:    'priya@demo.com',
    password: 'demo1234',
    role:     'candidate',
    avatar:   '',
    isDemo:   true,
  },
  {
    name:     'Rahul Verma',
    email:    'rahul@demo.com',
    password: 'demo1234',
    role:     'candidate',
    avatar:   '',
    isDemo:   true,
  },
  {
    name:     'HR Manager',
    email:    'hr@demo.com',
    password: 'demo1234',
    role:     'hr',
    avatar:   '',
    isDemo:   true,
  },
];

async function seed() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ MongoDB connected');

    // Remove existing demo accounts
    await User.deleteMany({ isDemo: true });
    console.log('🗑️  Old demo accounts removed');

    // Create fresh demo accounts
    for (const account of DEMO_ACCOUNTS) {
      const user = new User(account);
      await user.save(); // triggers bcrypt hashing
      console.log(`✅ Created: ${account.email}  (password: ${account.password})`);
    }

    console.log('\n🎉 Seeding complete! Demo accounts:');
    console.log('┌─────────────────────┬──────────────┬───────────┐');
    console.log('│ Email               │ Password     │ Role      │');
    console.log('├─────────────────────┼──────────────┼───────────┤');
    DEMO_ACCOUNTS.forEach((a) => {
      console.log(`│ ${a.email.padEnd(19)} │ ${a.password.padEnd(12)} │ ${a.role.padEnd(9)} │`);
    });
    console.log('└─────────────────────┴──────────────┴───────────┘');

    process.exit(0);
  } catch (err) {
    console.error('❌ Seed failed:', err.message);
    process.exit(1);
  }
}

seed();
