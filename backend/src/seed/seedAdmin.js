// Promotes an existing user to admin, or creates one if the email doesn't
// exist yet. Usage: node src/seed/seedAdmin.js <email> [password] [name]
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');

const run = async () => {
  const [, , email, password = 'admin123', name = 'Admin'] = process.argv;
  if (!email) {
    console.error('Usage: node src/seed/seedAdmin.js <email> [password] [name]');
    process.exit(1);
  }

  await connectDB();

  let user = await User.findOne({ email });
  if (user) {
    user.role = 'admin';
    await user.save();
    console.log(`Promoted existing user ${email} to admin`);
  } else {
    user = await User.create({ name, email, password, role: 'admin' });
    console.log(`Created new admin user ${email} (password: ${password})`);
  }

  await mongoose.disconnect();
  process.exit(0);
};

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
