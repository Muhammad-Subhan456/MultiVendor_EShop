require("dotenv").config({ path: "config/.env" });
const crypto = require("crypto");
const https = require("https");

const name = (process.env.CLOUDINARY_NAME || "").trim();
const key = (process.env.CLOUDINARY_API_KEY || "").trim();
const secret = (process.env.CLOUDINARY_API_SECRET || "").trim();
const timestamp = Math.floor(Date.now() / 1000);
const toSign = `folder=avatars&timestamp=${timestamp}${secret}`;
const signature = crypto.createHash("sha1").update(toSign).digest("hex");
const PIXEL =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
const boundary = "----Cloud" + Date.now();

function part(field, val) {
  return (
    `--${boundary}\r\n` +
    `Content-Disposition: form-data; name="${field}"\r\n\r\n` +
    `${val}\r\n`
  );
}

let body = "";
body += part("api_key", key);
body += part("timestamp", String(timestamp));
body += part("signature", signature);
body += part("folder", "avatars");
body +=
  `--${boundary}\r\n` +
  `Content-Disposition: form-data; name="file"; filename="x.png"\r\n` +
  `Content-Type: image/png\r\n\r\n` +
  `data:image/png;base64,${PIXEL}\r\n`;
body += `--${boundary}--\r\n`;

const opts = {
  hostname: "api.cloudinary.com",
  path: `/v1_1/${name}/image/upload`,
  method: "POST",
  headers: {
    "Content-Type": `multipart/form-data; boundary=${boundary}`,
    "Content-Length": Buffer.byteLength(body),
  },
};

console.log("POST", `https://api.cloudinary.com/v1_1/${name}/image/upload`);

const req = https.request(opts, (res) => {
  let data = "";
  res.on("data", (c) => (data += c));
  res.on("end", () => {
    console.log("status", res.statusCode);
    console.log("content-type", res.headers["content-type"]);
    console.log("server", res.headers["server"]);
    console.log("body", data.slice(0, 1500));
  });
});

req.on("error", (e) => console.log("req error", e.message));
req.write(body);
req.end();
