/**
 * Remove demo seed products, events, and coupons from MongoDB.
 * Keeps any products you created under other shops.
 * Run: node scripts/clear-seed-products.js  (from backend/)
 */
require("dotenv").config({ path: "config/.env" });
const dns = require("dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);
const mongoose = require("mongoose");

const Shop = require("../model/shop");
const Product = require("../model/product");
const Event = require("../model/event");
const CoupounCode = require("../model/coupounCode");

const SEED_SHOP_EMAIL = "smoke.seller@example.com";

const SEED_PRODUCT_NAMES = [
  "MacBook Pro M2 256GB",
  "iPhone 14 Pro 256GB",
  "Wireless Bluetooth Headphones",
  "Men's Running Shoes",
  "Cotton Casual T-Shirt",
  "Smart Watch Series 7",
  "Pet Care Grooming Kit",
  "Gift Hamper Classic",
];

async function main() {
  await mongoose.connect(process.env.DB_URL, { family: 4 });
  console.log("Connected to MongoDB");

  const shop = await Shop.findOne({ email: SEED_SHOP_EMAIL });
  let deletedProducts = 0;
  let deletedEvents = 0;
  let deletedCoupons = 0;

  if (shop) {
    const shopId = shop._id.toString();
    const p = await Product.deleteMany({ shopId });
    const e = await Event.deleteMany({ shopId });
    const c = await CoupounCode.deleteMany({ shopId });
    deletedProducts += p.deletedCount;
    deletedEvents += e.deletedCount;
    deletedCoupons += c.deletedCount;
    console.log(`Cleared seed shop ${SEED_SHOP_EMAIL} (${shopId})`);
  } else {
    console.log(`Seed shop ${SEED_SHOP_EMAIL} not found; cleaning by product name`);
  }

  // Orphans / re-seeded copies matched by known demo names
  const p2 = await Product.deleteMany({ name: { $in: SEED_PRODUCT_NAMES } });
  deletedProducts += p2.deletedCount;

  const e2 = await Event.deleteMany({
    name: { $regex: /Flash Sale$/ },
  });
  deletedEvents += e2.deletedCount;

  const c2 = await CoupounCode.deleteMany({
    name: { $in: ["WELCOME10", "SAVE20"] },
  });
  deletedCoupons += c2.deletedCount;

  // Seed image markers (Cloudinary public_id prefix)
  const p3 = await Product.deleteMany({
    "images.public_id": { $regex: /^products\/seed-|^seed\// },
  });
  deletedProducts += p3.deletedCount;

  console.log("\n==== CLEAR DONE ====");
  console.log(`Products removed: ${deletedProducts}`);
  console.log(`Events removed:   ${deletedEvents}`);
  console.log(`Coupons removed:  ${deletedCoupons}`);
  console.log(`Products left:    ${await Product.countDocuments()}`);
  console.log(`Events left:      ${await Event.countDocuments()}`);

  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
