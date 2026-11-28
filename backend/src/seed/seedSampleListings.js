// Seeds realistic demo listings owned by three demo accounts.
//   npm run seed:samples           -> add any missing demo listings (safe to re-run)
//   npm run seed:samples -- --reset -> delete demo listings first, then re-add
// Only items owned by the demo accounts below are ever created or deleted.
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const cloudinary = require('../config/cloudinary');
const User = require('../models/User');
const Item = require('../models/Item');
const Category = require('../models/Category');

const DEMO_PASSWORD = 'demo1234';

const OWNERS = [
  { key: 'arun', name: 'Arun Kumar (Demo)', email: 'arun.demo@rentit.demo', phone: '9000000001' },
  { key: 'priya', name: 'Priya Sharma (Demo)', email: 'priya.demo@rentit.demo', phone: '9000000002' },
  { key: 'vikram', name: 'Vikram Rao (Demo)', email: 'vikram.demo@rentit.demo', phone: '9000000003' },
];

const CITIES = {
  Chennai: [80.2707, 13.0827],
  Bengaluru: [77.5946, 12.9716],
  Coimbatore: [76.9558, 11.0168],
  Mumbai: [72.8777, 19.076],
  Hyderabad: [78.4867, 17.385],
  Delhi: [77.209, 28.6139],
};

const img = (id) => `https://images.unsplash.com/photo-${id}?w=1200&q=80`;

const LISTINGS = [
  // Laptops
  { owner: 'arun', category: 'laptop', subCategory: 'Apple', title: 'MacBook Air 13" M2 (8GB / 256GB)', price: 450, deposit: 5000, city: 'Chennai', condition: 'like-new', photo: '1496181133206-80ce9b88a853',
    description: 'Lightweight MacBook Air with the M2 chip. Great for travel, college work and video calls. Comes with the original charger and a padded sleeve. Battery health 96%.' },
  { owner: 'priya', category: 'laptop', subCategory: 'Apple', title: 'MacBook Pro 16" M1 Pro for Video Editing', price: 900, deposit: 10000, city: 'Bengaluru', condition: 'good', photo: '1517336714731-489689fd1ca8',
    description: '16GB RAM, 512GB SSD. Ideal for Final Cut / Premiere projects and short-term freelance work. Minor scuff on the lid, screen is perfect. Charger included.' },
  { owner: 'vikram', category: 'laptop', subCategory: 'Dell', title: 'Dell XPS 13 Ultrabook', price: 400, deposit: 4000, city: 'Hyderabad', condition: 'like-new', photo: '1593642702821-c8da6771f0c6',
    description: 'Intel i7, 16GB RAM, 512GB SSD, Windows 11. Slim and fast, perfect for office work or exams. Includes USB-C charger and a USB hub.' },
  { owner: 'arun', category: 'laptop', subCategory: 'Lenovo', title: 'Lenovo ThinkPad E14 Business Laptop', price: 300, deposit: 3000, city: 'Coimbatore', condition: 'good', photo: '1588872657578-7efd1f1555ed',
    description: 'Reliable ThinkPad with Ryzen 5, 8GB RAM and a full-size keyboard. MS Office installed. Good for interviews, coding practice and online classes.' },

  // Cameras
  { owner: 'priya', category: 'camera', subCategory: 'Canon', title: 'Canon EOS 1500D DSLR with 18-55mm Lens', price: 600, deposit: 6000, city: 'Bengaluru', condition: 'good', photo: '1502920917128-1aa500764cbd',
    description: 'Beginner-friendly DSLR, 24MP. Kit includes the 18-55mm lens, two batteries, charger, 32GB card and a camera bag. Great for trips and events.' },
  { owner: 'vikram', category: 'camera', subCategory: 'Sony', title: 'Sony Alpha Mirrorless Camera + 2 Lenses', price: 1200, deposit: 12000, city: 'Mumbai', condition: 'like-new', photo: '1516035069371-29a1b244cc32',
    description: 'Full kit for weddings and shoots: body plus a 28-70mm zoom and a 50mm prime. Two batteries and a 64GB card included. Shutter count under 8,000.' },
  { owner: 'arun', category: 'camera', subCategory: 'Fujifilm', title: 'Fujifilm X100 Series Compact Camera', price: 700, deposit: 8000, city: 'Chennai', condition: 'like-new', photo: '1510127034890-ba27508e9f1c',
    description: 'Retro-style compact with beautiful colour straight out of the camera. Perfect for street photography and travel. Comes with a leather strap and spare battery.' },
  { owner: 'priya', category: 'camera', subCategory: 'Polaroid', title: 'Polaroid Instant Camera for Parties', price: 250, deposit: 1500, city: 'Delhi', condition: 'good', photo: '1526170375885-4d8ecf77b99f',
    description: 'Fun instant camera for birthdays, weddings and get-togethers. Film packs are not included but can be bought separately; ask me for recommendations.' },

  // Bikes
  { owner: 'vikram', category: 'bike', subCategory: 'Road bike', title: 'Carbon Road Bike, 22-Speed', price: 500, deposit: 5000, city: 'Bengaluru', condition: 'good', photo: '1532298229144-0ec0c57515c7',
    description: 'Lightweight carbon road bike for weekend rides and Nandi Hills climbs. Size M (fits 5\'7" to 5\'11"). Helmet and lock included on request.' },
  { owner: 'arun', category: 'bike', subCategory: 'City bike', title: 'Single-Speed City Bike', price: 150, deposit: 1500, city: 'Chennai', condition: 'good', photo: '1485965120184-e220f721d03e',
    description: 'Simple, low-maintenance bike for commuting and beach-road rides. Comfortable saddle, recently serviced brakes and new tyres.' },
  { owner: 'priya', category: 'bike', subCategory: 'Road bike', title: 'Aluminium Road Bike with Disc Brakes', price: 350, deposit: 3500, city: 'Hyderabad', condition: 'like-new', photo: '1576435728678-68d0fbf94e91',
    description: 'Disc brakes, 18 gears and tubeless-ready wheels. Great for fitness rides and long weekend routes. Bottle cage and front light included.' },
  { owner: 'vikram', category: 'bike', subCategory: 'City bike', title: 'Vintage-Style Commuter Bicycle', price: 120, deposit: 1000, city: 'Coimbatore', condition: 'fair', photo: '1571068316344-75bc76f77890',
    description: 'Classic look with leather-style grips and saddle. Some cosmetic wear on the frame but rides smoothly. Good for short daily trips around town.' },

  // Mobiles
  { owner: 'priya', category: 'mobile', subCategory: 'Apple', title: 'iPhone 13 (128GB)', price: 350, deposit: 8000, city: 'Mumbai', condition: 'good', photo: '1511707171634-5f897ff02aa9',
    description: 'Unlocked iPhone 13 in working condition with a screen guard and case. Handy as a backup phone or while yours is being repaired. Charger cable included.' },
  { owner: 'arun', category: 'mobile', subCategory: 'Apple', title: 'iPhone 11 Pro with Triple Camera', price: 280, deposit: 6000, city: 'Chennai', condition: 'good', photo: '1592750475338-74b7b21085ab',
    description: 'Great camera phone for travel or a one-off shoot. 64GB storage, battery health 85%. Cable and case included.' },
  { owner: 'vikram', category: 'mobile', subCategory: 'Android', title: 'Android Phone with 5000mAh Battery', price: 150, deposit: 3000, city: 'Delhi', condition: 'like-new', photo: '1598327105666-5b89351aff97',
    description: 'Dual-SIM Android phone with long battery life. Ideal as a temporary phone for visitors or while travelling. Comes with charger and a case.' },

  // Furniture
  { owner: 'priya', category: 'furniture', subCategory: 'Sofa', title: '3-Seater Velvet Sofa', price: 400, deposit: 4000, city: 'Bengaluru', condition: 'like-new', photo: '1555041469-a586c61ea9bc',
    description: 'Comfortable emerald-green velvet sofa, great for short-term rentals, staging a flat for sale, or events. Delivery within the city can be arranged for an extra fee.' },
  { owner: 'vikram', category: 'furniture', subCategory: 'Armchair', title: 'Mustard Accent Armchair', price: 150, deposit: 1500, city: 'Hyderabad', condition: 'good', photo: '1586023492125-27b2c045efd7',
    description: 'Mid-century style armchair that brightens up any room. Ideal for photo shoots, home staging or a cosy reading corner.' },
  { owner: 'arun', category: 'furniture', subCategory: 'Chair', title: 'Classic White Lounge Chair', price: 120, deposit: 1200, city: 'Coimbatore', condition: 'good', photo: '1567538096630-e0c55bd6374c',
    description: 'Elegant tufted chair, popular for weddings, baby showers and event backdrops. Available in a set of two on request.' },

  // Tools
  { owner: 'vikram', category: 'tools', subCategory: 'DeWalt', title: 'DeWalt 20V Cordless Drill Driver', price: 200, deposit: 2000, city: 'Mumbai', condition: 'good', photo: '1572981779307-38b8cabb2407',
    description: 'Cordless drill with two batteries and a fast charger. Includes a set of drill and screwdriver bits. Perfect for hanging shelves, curtain rods and TV mounts.' },
  { owner: 'arun', category: 'tools', subCategory: 'Power drill', title: '18V Hammer Drill for Concrete Walls', price: 250, deposit: 2500, city: 'Chennai', condition: 'good', photo: '1504148455328-c376907d081c',
    description: 'Powerful hammer drill that handles brick and concrete easily. Comes with masonry bits and a carry case. Safety goggles included.' },
  { owner: 'priya', category: 'tools', subCategory: 'Tool kit', title: 'Complete Home Repair Tool Kit', price: 100, deposit: 1000, city: 'Delhi', condition: 'fair', photo: '1581147036324-c17ac41dfa6c',
    description: 'Big box of essentials: screwdrivers, pliers, spanners, hammer, measuring tape, a small drill and more. Everything you need for moving-day fixes.' },
];

// Uploads the photo to Cloudinary when configured so it behaves exactly like a
// user upload; otherwise stores the source URL directly.
// Cloudinary rejects with a plain object ({ error: { message } }), not an Error.
const errorMessage = (error) => error?.message || error?.error?.message || JSON.stringify(error);

const resolveImage = async (photoId) => {
  if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET) {
    let lastError;
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      try {
        const result = await cloudinary.uploader.upload(img(photoId), {
          folder: 'renthub/seed',
          public_id: photoId,
          overwrite: false,
          transformation: [{ width: 1600, height: 1600, crop: 'limit' }],
        });
        return { url: result.secure_url, publicId: result.public_id };
      } catch (error) {
        lastError = error;
        await new Promise((resolve) => setTimeout(resolve, 2000 * attempt));
      }
    }
    throw new Error(errorMessage(lastError));
  }
  return { url: img(photoId), publicId: `external/unsplash/${photoId}` };
};

const ensureOwner = async ({ name, email, phone }) => {
  let user = await User.findOne({ email });
  if (!user) user = await User.create({ name, email, phone, password: DEMO_PASSWORD });
  return user;
};

const run = async () => {
  await connectDB();
  const reset = process.argv.includes('--reset');

  const categories = await Category.find();
  const categoryBySlug = Object.fromEntries(categories.map((c) => [c.slug, c._id]));
  const missing = [...new Set(LISTINGS.map((l) => l.category))].filter((slug) => !categoryBySlug[slug]);
  if (missing.length) {
    console.error(`Missing categories: ${missing.join(', ')}. Run "npm run seed:categories" first.`);
    process.exit(1);
  }

  const owners = {};
  for (const o of OWNERS) owners[o.key] = await ensureOwner(o);
  const ownerIds = Object.values(owners).map((u) => u._id);

  if (reset) {
    const { deletedCount } = await Item.deleteMany({ owner: { $in: ownerIds } });
    console.log(`Removed ${deletedCount} existing demo listing(s)`);
  }

  let created = 0;
  let skipped = 0;
  for (const l of LISTINGS) {
    const owner = owners[l.owner];
    if (await Item.exists({ owner: owner._id, title: l.title })) {
      skipped += 1;
      continue;
    }
    try {
      const image = await resolveImage(l.photo);
      await Item.create({
        owner: owner._id,
        title: l.title,
        description: l.description,
        category: categoryBySlug[l.category],
        subCategory: l.subCategory,
        pricePerDay: l.price,
        securityDeposit: l.deposit,
        images: [image],
        location: l.city,
        geoLocation: { type: 'Point', coordinates: CITIES[l.city] },
        condition: l.condition,
        status: 'active',
      });
      created += 1;
      console.log(`  + ${l.title}`);
    } catch (error) {
      console.error(`  ! Failed "${l.title}": ${errorMessage(error)}`);
    }
  }

  console.log(`\nDone: ${created} created, ${skipped} already existed.`);
  console.log(`Demo owner logins (password "${DEMO_PASSWORD}"): ${OWNERS.map((o) => o.email).join(', ')}`);
  await mongoose.disconnect();
  process.exit(0);
};

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
