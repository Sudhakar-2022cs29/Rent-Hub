require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Category = require('../models/Category');

const DEFAULT_CATEGORIES = [
  { name: 'Laptop', slug: 'laptop', icon: '💻' },
  { name: 'Bike', slug: 'bike', icon: '🚲' },
  { name: 'Mobile', slug: 'mobile', icon: '📱' },
  { name: 'Camera', slug: 'camera', icon: '📷' },
  { name: 'Furniture', slug: 'furniture', icon: '🛋️' },
  { name: 'Tools', slug: 'tools', icon: '🛠️' },
];

const run = async () => {
  await connectDB();

  for (const category of DEFAULT_CATEGORIES) {
    await Category.updateOne({ slug: category.slug }, { $setOnInsert: category }, { upsert: true });
  }

  console.log(`Seeded ${DEFAULT_CATEGORIES.length} categories`);
  await mongoose.disconnect();
  process.exit(0);
};

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
