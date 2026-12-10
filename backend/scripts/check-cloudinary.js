require("dotenv").config({ path: "config/.env" });
const crypto = require("crypto");
const https = require("https");
const cloudinary = require("cloudinary").v2;

const name = (process.env.CLOUDINARY_NAME || "").trim();
const key = (process.env.CLOUDINARY_API_KEY || "").trim();
const secret = (process.env.CLOUDINARY_API_SECRET || "").trim();

function report(label, v) {
  console.log(label + ":");
  console.log("  present:", v.length > 0);
  console.log("  length:", v.length);
}

report("CLOUDINARY_NAME", name);
report("CLOUDINARY_API_KEY", key);
report("CLOUDINARY_API_SECRET", secret);

if (!name || !key || !secret) {
  console.log("LIVE_TEST: FAIL (missing env vars)");
  process.exit(1);
}

cloudinary.config({
  cloud_name: name,
  api_key: key,
  api_secret: secret,
  secure: true,
});

(async () => {
  try {
    const ping = await cloudinary.api.ping();
    console.log("AUTH_TEST: OK (api.ping)", ping.status);
  } catch (e) {
    console.log("AUTH_TEST: FAIL");
    console.log("error:", e.message);
    console.log(
      "Your Cloud name / API Key / API Secret do not authenticate."
    );
    process.exitCode = 1;
    return;
  }

  // Raw upload to capture Cloudinary's real JSON error (SDK sometimes hides it)
  const timestamp = Math.floor(Date.now() / 1000);
  const toSign = `timestamp=${timestamp}${secret}`;
  const signature = crypto.createHash("sha1").update(toSign).digest("hex");
  const PIXEL =
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
  const boundary = "----Cloud" + Date.now();

  const part = (field, val) =>
    `--${boundary}\r\nContent-Disposition: form-data; name="${field}"\r\n\r\n${val}\r\n`;

  let body = "";
  body += part("api_key", key);
  body += part("timestamp", String(timestamp));
  body += part("signature", signature);
  body +=
    `--${boundary}\r\n` +
    `Content-Disposition: form-data; name="file"; filename="x.png"\r\n` +
    `Content-Type: image/png\r\n\r\n` +
    `data:image/png;base64,${PIXEL}\r\n`;
  body += `--${boundary}--\r\n`;

  await new Promise((resolve) => {
    const req = https.request(
      {
        hostname: "api.cloudinary.com",
        path: `/v1_1/${name}/image/upload`,
        method: "POST",
        headers: {
          "Content-Type": `multipart/form-data; boundary=${boundary}`,
          "Content-Length": Buffer.byteLength(body),
        },
      },
      (res) => {
        let data = "";
        res.on("data", (c) => (data += c));
        res.on("end", () => {
          if (res.statusCode >= 200 && res.statusCode < 300) {
            console.log("UPLOAD_TEST: OK");
            console.log("LIVE_TEST: OK");
            resolve();
            return;
          }

          console.log("UPLOAD_TEST: FAIL");
          console.log("http_code:", res.statusCode);
          console.log("body:", data);

          let hint = data;
          try {
            hint = JSON.parse(data)?.error?.message || data;
          } catch (_) {}

          if (String(hint).includes('actions=["create"]') || String(hint).includes("missing permissions")) {
            console.log(`
ROOT CAUSE: API key is valid but MISSING UPLOAD/CREATE permission.

Fix in Cloudinary Console:
  1. Settings -> API Keys
  2. Edit this API key (or create a new one)
  3. Enable permissions that allow Upload / Create (or use a full-access key)
  4. Save, update .env if you created a new key, restart backend
  5. Re-run: node scripts/check-cloudinary.js
`);
          }

          console.log("LIVE_TEST: FAIL");
          process.exitCode = 1;
          resolve();
        });
      }
    );
    req.on("error", (e) => {
      console.log("UPLOAD_TEST: FAIL", e.message);
      console.log("LIVE_TEST: FAIL");
      process.exitCode = 1;
      resolve();
    });
    req.write(body);
    req.end();
  });
})();
