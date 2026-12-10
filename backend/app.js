const express = require("express");
const ErrorHandler = require("./middleware/error");
const app = express();
const cookieParser = require("cookie-parser");
const bodyParser = require("body-parser");
const cors = require("cors");

// Load local .env before CORS (Render/Vercel inject env in PRODUCTION)
if (process.env.NODE_ENV !== "PRODUCTION") {
  require("dotenv").config({
    path: "config/.env",
  });
}

const normalizeOrigin = (url) => (url || "").trim().replace(/\/$/, "");

const getAllowedOrigins = () => {
  const origins = new Set(["http://localhost:3000"]);
  const frontendUrl = normalizeOrigin(process.env.FRONTEND_URL);
  if (frontendUrl) {
    origins.add(frontendUrl);
  }
  if (process.env.CORS_ORIGINS) {
    process.env.CORS_ORIGINS.split(",")
      .map(normalizeOrigin)
      .filter(Boolean)
      .forEach((origin) => origins.add(origin));
  }
  return [...origins];
};

const allowedOrigins = getAllowedOrigins();
console.log(`CORS allowed origins: ${allowedOrigins.join(", ")}`);

app.use(
  cors({
    origin(origin, callback) {
      // Non-browser / same-origin requests may omit Origin
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      console.warn(
        `CORS blocked origin: ${origin}. Allowed: ${allowedOrigins.join(", ")}`
      );
      return callback(null, false);
    },
    credentials: true,
  })
);

app.use(express.json({ limit: "50mb" }));
app.use(cookieParser());
app.use("/test", (req, res) => {
  res.send("Hello world!");
});

app.use(bodyParser.urlencoded({ extended: true, limit: "50mb" }));

// import routes
const user = require("./controller/user");
const shop = require("./controller/shop");
const product = require("./controller/product");
const event = require("./controller/event");
const coupon = require("./controller/coupounCode");
const payment = require("./controller/payment");
const order = require("./controller/order");
const conversation = require("./controller/conversation");
const message = require("./controller/message");
const withdraw = require("./controller/withdraw");

app.use("/api/v2/user", user);
app.use("/api/v2/conversation", conversation);
app.use("/api/v2/message", message);
app.use("/api/v2/order", order);
app.use("/api/v2/shop", shop);
app.use("/api/v2/product", product);
app.use("/api/v2/event", event);
app.use("/api/v2/coupon", coupon);
app.use("/api/v2/payment", payment);
app.use("/api/v2/withdraw", withdraw);

// it's for ErrorHandling
app.use(ErrorHandler);

module.exports = app;
