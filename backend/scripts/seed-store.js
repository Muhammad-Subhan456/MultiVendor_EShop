/**
 * Seed local MongoDB with a demo shop, products, events, and coupons.
 * Run: node scripts/seed-store.js  (from backend/)
 */
require("dotenv").config({ path: "config/.env" });
const dns = require("dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);
const cloudinary = require("cloudinary").v2;
const mongoose = require("mongoose");

const User = require("../model/user");
const Shop = require("../model/shop");
const Product = require("../model/product");
const Event = require("../model/event");
const CoupounCode = require("../model/coupounCode");

cloudinary.config({
  cloud_name: (process.env.CLOUDINARY_NAME || "").trim(),
  api_key: (process.env.CLOUDINARY_API_KEY || "").trim(),
  api_secret: (process.env.CLOUDINARY_API_SECRET || "").trim(),
  secure: true,
});

const PASSWORD = "Test1234!";

const img = async (text, folder = "products") => {
  const source = `https://placehold.co/600x600/png?text=${encodeURIComponent(
    text
  )}`;
  try {
    const result = await cloudinary.uploader.upload(source, {
      folder,
      public_id: `seed-${text.replace(/\s+/g, "-").toLowerCase()}-${Date.now()}`,
    });
    return {
      public_id: result.public_id,
      url: result.secure_url,
    };
  } catch (error) {
    console.warn(`Cloudinary upload failed for "${text}": ${error.message}`);
    return {
      public_id: `seed/${text.replace(/\s+/g, "-").toLowerCase()}`,
      url: source,
    };
  }
};


const catalog = [
  {
    name: "MacBook Pro M2 256GB",
    description:
      "Powerful laptop with M2 chip, 256GB SSD, 8GB RAM. Ideal for work and creative apps.",
    category: "Computers and Laptops",
    tags: "apple,laptop,macbook",
    originalPrice: 1299,
    discountPrice: 1099,
    stock: 25,
  },
  {
    name: "iPhone 14 Pro 256GB",
    description:
      "Flagship smartphone with Pro camera system, A16 chip, and Super Retina display.",
    category: "Mobile and Tablets",
    tags: "apple,phone,iphone",
    originalPrice: 1199,
    discountPrice: 999,
    stock: 40,
  },
  {
    name: "Wireless Bluetooth Headphones",
    description:
      "Over-ear headphones with noise cancellation, 30h battery, and deep bass.",
    category: "Music and Gaming",
    tags: "audio,headphones",
    originalPrice: 199,
    discountPrice: 129,
    stock: 80,
  },
  {
    name: "Men's Running Shoes",
    description:
      "Lightweight breathable running shoes with cushioned sole for daily training.",
    category: "Shoes",
    tags: "shoes,sports",
    originalPrice: 120,
    discountPrice: 89,
    stock: 60,
  },
  {
    name: "Cotton Casual T-Shirt",
    description:
      "Soft premium cotton tee, regular fit, available for everyday wear.",
    category: "Cloths",
    tags: "fashion,tshirt",
    originalPrice: 35,
    discountPrice: 24,
    stock: 100,
  },
  {
    name: "Smart Watch Series 7",
    description:
      "Fitness tracking, heart rate monitor, GPS, and long battery life.",
    category: "Others",
    tags: "wearable,watch",
    originalPrice: 299,
    discountPrice: 229,
    stock: 35,
  },
  {
    name: "Pet Care Grooming Kit",
    description:
      "Complete grooming kit for dogs and cats including brush, nail clipper, and shampoo.",
    category: "Pet Care",
    tags: "pets,grooming",
    originalPrice: 49,
    discountPrice: 35,
    stock: 70,
  },
  {
    name: "Gift Hamper Classic",
    description:
      "Curated gift box with snacks, candles, and greeting card — ready to ship.",
    category: "Gifts",
    tags: "gifts,hamper",
    originalPrice: 80,
    discountPrice: 59,
    stock: 45,
  },
];

async function main() {
  await mongoose.connect(process.env.DB_URL, { family: 4 });
  console.log("Connected to MongoDB");

  let admin = await User.findOne({ email: "smoke.admin@example.com" });
  if (!admin) {
    admin = await User.create({
      name: "Store Admin",
      email: "smoke.admin@example.com",
      password: PASSWORD,
      role: "Admin",
      avatar: await img("Admin", "avatars"),
    });
    console.log("Created admin smoke.admin@example.com");
  } else if (admin.role !== "Admin") {
    admin.role = "Admin";
    await admin.save();
  }

  let user = await User.findOne({ email: "smoke.user@example.com" });
  if (!user) {
    user = await User.create({
      name: "Demo Buyer",
      email: "smoke.user@example.com",
      password: PASSWORD,
      avatar: await img("Buyer", "avatars"),
      addresses: [
        {
          country: "United States",
          city: "New York",
          address1: "123 Demo Street",
          address2: "",
          zipCode: 10001,
          addressType: "Home",
        },
      ],
    });
    console.log("Created buyer smoke.user@example.com");
  }

  let shop = await Shop.findOne({ email: "smoke.seller@example.com" });
  if (!shop) {
    shop = await Shop.create({
      name: "Demo Multivendor Shop",
      email: "smoke.seller@example.com",
      password: PASSWORD,
      address: "500 Market Avenue",
      phoneNumber: 1234567890,
      zipCode: 10001,
      description: "Official demo shop for local development",
      avatar: await img("Shop", "avatars"),
      availableBalance: 1000,
    });
    console.log("Created seller smoke.seller@example.com");
  }

  // Clear previous seed products/events for this shop so re-runs stay clean
  await Product.deleteMany({ shopId: shop._id.toString() });
  await Event.deleteMany({ shopId: shop._id.toString() });
  await CoupounCode.deleteMany({ shopId: shop._id.toString() });

  const shopPayload = {
    _id: shop._id,
    name: shop.name,
    email: shop.email,
    address: shop.address,
    phoneNumber: shop.phoneNumber,
    avatar: shop.avatar,
    description: shop.description,
  };

  const products = [];
  for (const item of catalog) {
    const image = await img(item.name.split(" ").slice(0, 2).join(" "));
    const product = await Product.create({
      ...item,
      images: [image],
      shopId: shop._id.toString(),
      shop: shopPayload,
      ratings: 4.5,
      sold_out: Math.floor(Math.random() * 40),
    });
    products.push(product);
  }
  console.log(`Created ${products.length} products`);

  const start = new Date();
  const end = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000);
  const events = [];
  for (const item of catalog.slice(0, 3)) {
    const image = await img("Sale");
    const event = await Event.create({
      name: `${item.name} Flash Sale`,
      description: `Limited-time event deal on ${item.name}. ${item.description}`,
      category: item.category,
      tags: item.tags,
      originalPrice: item.originalPrice,
      discountPrice: Math.round(item.discountPrice * 0.85),
      stock: 15,
      images: [image],
      shopId: shop._id.toString(),
      shop: shopPayload,
      start_Date: start,
      Finish_Date: end,
      status: "Running",
    });
    events.push(event);
  }
  console.log(`Created ${events.length} events`);


  await CoupounCode.create({
    name: "WELCOME10",
    value: 10,
    minAmount: 50,
    maxAmount: 5000,
    shopId: shop._id.toString(),
  });
  await CoupounCode.create({
    name: "SAVE20",
    value: 20,
    minAmount: 100,
    maxAmount: 5000,
    shopId: shop._id.toString(),
  });
  console.log("Created coupons WELCOME10 and SAVE20");

  const productCount = await Product.countDocuments();
  const eventCount = await Event.countDocuments();
  console.log("\n==== SEED DONE ====");
  console.log(`Products in DB: ${productCount}`);
  console.log(`Events in DB: ${eventCount}`);
  console.log("Buyer:  smoke.user@example.com / Test1234!");
  console.log("Seller: smoke.seller@example.com / Test1234!");
  console.log("Admin:  smoke.admin@example.com / Test1234!");
  console.log("Coupons: WELCOME10, SAVE20");

  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
