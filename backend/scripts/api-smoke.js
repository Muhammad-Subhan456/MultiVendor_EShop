/**
 * Local API smoke test. Seeds test accounts if missing, then hits core endpoints.
 * Run from backend/: node scripts/api-smoke.js  (API server must be running)
 */
require("dotenv").config({ path: "config/.env" });
const dns = require("dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);
const mongoose = require("mongoose");

const User = require("../model/user");
const Shop = require("../model/shop");

const API = `http://localhost:${process.env.PORT || 8000}/api/v2`;
const PASSWORD = "Test1234!";
const PIXEL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

const results = [];

function parseCookies(res) {
  const raw = res.headers.getSetCookie
    ? res.headers.getSetCookie()
    : res.headers.raw?.()["set-cookie"];
  if (!raw || !raw.length) {
    const single = res.headers.get("set-cookie");
    if (!single) return "";
    return single.split(",").map((c) => c.split(";")[0].trim()).join("; ");
  }
  return raw.map((c) => c.split(";")[0]).join("; ");
}

async function req(method, path, { data, cookie, label } = {}) {
  const name = label || `${method.toUpperCase()} ${path}`;
  try {
    const res = await fetch(`${API}${path}`, {
      method: method.toUpperCase(),
      headers: {
        "Content-Type": "application/json",
        ...(cookie ? { Cookie: cookie } : {}),
      },
      body: data !== undefined ? JSON.stringify(data) : undefined,
    });
    let body;
    const text = await res.text();
    try {
      body = JSON.parse(text);
    } catch {
      body = text;
    }
    const ok = res.status >= 200 && res.status < 300;
    results.push({ name, ok, status: res.status, body });
    if (!ok) {
      console.log(`FAIL ${name} [${res.status}]`, JSON.stringify(body));
    } else {
      console.log(`OK   ${name} [${res.status}]`);
    }
    return { status: res.status, data: body, headers: res.headers, ok, raw: res };
  } catch (err) {
    results.push({ name, ok: false, status: 0, body: err.message });
    console.log(`FAIL ${name}`, err.message);
    return null;
  }
}

async function ensureAccounts() {
  await mongoose.connect(process.env.DB_URL);

  let user = await User.findOne({ email: "smoke.user@example.com" });
  if (!user) {
    user = await User.create({
      name: "Smoke User",
      email: "smoke.user@example.com",
      password: PASSWORD,
      avatar: { public_id: "smoke/user", url: "https://via.placeholder.com/80" },
      role: "user",
    });
    console.log("Created smoke user");
  }

  let admin = await User.findOne({ email: "smoke.admin@example.com" });
  if (!admin) {
    admin = await User.create({
      name: "Smoke Admin",
      email: "smoke.admin@example.com",
      password: PASSWORD,
      avatar: {
        public_id: "smoke/admin",
        url: "https://via.placeholder.com/80",
      },
      role: "Admin",
    });
    console.log("Created smoke admin");
  } else if (admin.role !== "Admin") {
    admin.role = "Admin";
    await admin.save();
    console.log("Promoted smoke admin");
  }

  let seller = await Shop.findOne({ email: "smoke.seller@example.com" });
  if (!seller) {
    seller = await Shop.create({
      name: "Smoke Shop",
      email: "smoke.seller@example.com",
      password: PASSWORD,
      address: "123 Test St",
      phoneNumber: 1234567890,
      zipCode: 10001,
      avatar: {
        public_id: "smoke/shop",
        url: "https://via.placeholder.com/80",
      },
      availableBalance: 500,
    });
    console.log("Created smoke seller");
  }

  return { user, admin, seller };
}

async function main() {
  const { user, seller } = await ensureAccounts();

  await req("get", "/product/get-all-products", { label: "public products" });
  await req("get", "/event/get-all-events", { label: "public events" });
  await req("get", "/payment/stripeapikey", { label: "stripe key" });
  await req("get", `/shop/get-shop-info/${seller._id}`, { label: "shop info" });

  const userLogin = await req("post", "/user/login-user", {
    data: { email: "smoke.user@example.com", password: PASSWORD },
    label: "user login",
  });
  const userCookie = userLogin ? parseCookies(userLogin.raw) : "";
  await req("get", "/user/getuser", {
    cookie: userCookie,
    label: "user getuser",
  });

  const adminLogin = await req("post", "/user/login-user", {
    data: { email: "smoke.admin@example.com", password: PASSWORD },
    label: "admin login",
  });
  const adminCookie = adminLogin ? parseCookies(adminLogin.raw) : "";
  await req("get", "/user/admin-all-users", {
    cookie: adminCookie,
    label: "admin all users",
  });
  await req("get", "/shop/admin-all-sellers", {
    cookie: adminCookie,
    label: "admin all sellers",
  });
  await req("get", "/product/admin-all-products", {
    cookie: adminCookie,
    label: "admin all products",
  });
  await req("get", "/event/admin-all-events", {
    cookie: adminCookie,
    label: "admin all events",
  });
  await req("get", "/order/admin-all-orders", {
    cookie: adminCookie,
    label: "admin all orders",
  });
  await req("get", "/withdraw/get-all-withdraw-request", {
    cookie: adminCookie,
    label: "admin withdraws",
  });

  const sellerLogin = await req("post", "/shop/login-shop", {
    data: { email: "smoke.seller@example.com", password: PASSWORD },
    label: "seller login",
  });
  const sellerCookie = sellerLogin ? parseCookies(sellerLogin.raw) : "";
  await req("get", "/shop/getSeller", {
    cookie: sellerCookie,
    label: "seller getSeller",
  });
  await req("put", "/shop/update-seller-info", {
    cookie: sellerCookie,
    data: {
      name: "Smoke Shop",
      description: "Smoke test shop",
      address: "123 Test St",
      phoneNumber: 1234567890,
      zipCode: 10001,
    },
    label: "seller update info",
  });

  const productRes = await req("post", "/product/create-product", {
    data: {
      name: "Smoke Product",
      description: "Created by api-smoke",
      category: "Others",
      tags: "smoke",
      originalPrice: 100,
      discountPrice: 80,
      stock: 10,
      shopId: seller._id.toString(),
      images: [PIXEL],
    },
    label: "create product",
  });
  const productId = productRes?.data?.product?._id;

  await req("get", `/product/get-all-products-shop/${seller._id}`, {
    label: "shop products",
  });

  const start = new Date();
  const end = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
  const eventRes = await req("post", "/event/create-event", {
    data: {
      name: "Smoke Event",
      description: "Created by api-smoke",
      category: "Others",
      tags: "smoke",
      originalPrice: 100,
      discountPrice: 50,
      stock: 5,
      shopId: seller._id.toString(),
      images: [PIXEL],
      start_Date: start.toISOString(),
      Finish_Date: end.toISOString(),
    },
    label: "create event",
  });
  const eventId = eventRes?.data?.event?._id;

  await req("get", `/event/get-all-events/${seller._id}`, {
    label: "shop events",
  });

  const couponName = `SMOKE${Date.now().toString().slice(-6)}`;
  await req("post", "/coupon/create-coupon-code", {
    cookie: sellerCookie,
    data: {
      name: couponName,
      value: 10,
      minAmount: 10,
      maxAmount: 1000,
      shopId: seller._id.toString(),
    },
    label: "create coupon",
  });
  await req("get", `/coupon/get-coupon/${seller._id}`, {
    cookie: sellerCookie,
    label: "list coupons",
  });
  await req("get", `/coupon/get-coupon-value/${couponName}`, {
    label: "coupon value",
  });

  await req("post", "/payment/process", {
    data: { amount: 10000 },
    label: "stripe process",
  });

  await req("post", "/order/create-order", {
    data: {
      cart: [
        {
          _id: productId,
          name: "Smoke Product",
          qty: 1,
          discountPrice: 80,
          shopId: seller._id.toString(),
          shop: { _id: seller._id.toString(), name: seller.name },
        },
      ],
      shippingAddress: {
        address1: "1 Main",
        city: "Test",
        country: "US",
        zipCode: 10001,
      },
      user: { _id: user._id.toString(), name: user.name, email: user.email },
      totalPrice: 80,
      paymentInfo: { type: "Cash On Delivery", status: "pending" },
    },
    label: "create order",
  });

  await req("get", `/order/get-all-orders/${user._id}`, { label: "user orders" });
  await req("get", `/order/get-seller-all-orders/${seller._id}`, {
    label: "seller orders",
  });

  const convRes = await req("post", "/conversation/create-new-conversation", {
    data: {
      groupTitle: `smoke-${Date.now()}`,
      userId: user._id.toString(),
      sellerId: seller._id.toString(),
    },
    label: "create conversation",
  });
  const convId = convRes?.data?.conversation?._id;
  await req("get", `/conversation/get-all-conversation-user/${user._id}`, {
    cookie: userCookie,
    label: "user conversations",
  });
  await req("get", `/conversation/get-all-conversation-seller/${seller._id}`, {
    cookie: sellerCookie,
    label: "seller conversations",
  });
  if (convId) {
    await req("post", "/message/create-new-message", {
      data: {
        conversationId: convId,
        sender: user._id.toString(),
        text: "hello from smoke",
      },
      label: "create message",
    });
    await req("get", `/message/get-all-messages/${convId}`, {
      label: "list messages",
    });
    await req("put", `/conversation/update-last-message/${convId}`, {
      data: {
        lastMessage: "hello from smoke",
        lastMessageId: user._id.toString(),
      },
      label: "update last message",
    });
  }

  if (productId) {
    await req("delete", `/product/delete-shop-product/${productId}`, {
      cookie: sellerCookie,
      label: "delete product",
    });
  }
  if (eventId) {
    await req("delete", `/event/delete-shop-event/${eventId}`, {
      cookie: sellerCookie,
      label: "delete event",
    });
  }

  await req("get", "/user/logout", { cookie: userCookie, label: "user logout" });
  await req("get", "/shop/logout", {
    cookie: sellerCookie,
    label: "seller logout",
  });

  const failed = results.filter((r) => !r.ok);
  console.log("\n==== SUMMARY ====");
  console.log(`Passed: ${results.length - failed.length}/${results.length}`);
  if (failed.length) {
    console.log("Failed:");
    failed.forEach((f) =>
      console.log(` - ${f.name} [${f.status}]`, JSON.stringify(f.body))
    );
    process.exitCode = 1;
  }

  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
