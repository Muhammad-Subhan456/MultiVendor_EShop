/**
 * Create demo buyer / seller / admin accounts only (no catalog products).
 * Run: node scripts/seed-store.js  (from backend/)
 */
require("dotenv").config({ path: "config/.env" });
const dns = require("dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);
const cloudinary = require("cloudinary").v2;
const mongoose = require("mongoose");

const User = require("../model/user");
const Shop = require("../model/shop");

cloudinary.config({
  cloud_name: (process.env.CLOUDINARY_NAME || "").trim(),
  api_key: (process.env.CLOUDINARY_API_KEY || "").trim(),
  api_secret: (process.env.CLOUDINARY_API_SECRET || "").trim(),
  secure: true,
});

const PASSWORD = "Test1234!";

const img = async (text, folder = "avatars") => {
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
      avatar: await img("Admin"),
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
      avatar: await img("Buyer"),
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
      avatar: await img("Shop"),
      availableBalance: 1000,
    });
    console.log("Created seller smoke.seller@example.com");
  }

  console.log("\n==== SEED DONE (accounts only) ====");
  console.log("No demo products/events/coupons were created.");
  console.log("Buyer:  smoke.user@example.com / Test1234!");
  console.log("Seller: smoke.seller@example.com / Test1234!");
  console.log("Admin:  smoke.admin@example.com / Test1234!");

  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
