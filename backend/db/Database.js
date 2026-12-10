const dns = require("dns");
const mongoose = require("mongoose");

// Avoid Windows DNS SRV failures (querySrv ECONNREFUSED) for mongodb+srv://
dns.setServers(["8.8.8.8", "1.1.1.1"]);

const connectDatabase = () => {
  mongoose
    .connect(process.env.DB_URL, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      serverSelectionTimeoutMS: 15000,
      family: 4,
    })

    .then((data) => {
      console.log(`mongod connected with server: ${data.connection.host}`);
    })
    .catch((err) => {
      console.error(`MongoDB connection failed: ${err.message}`);
      console.error(
        "Check DB_URL in backend/config/.env and Atlas Network Access (allow your IP)."
      );
    });
};

module.exports = connectDatabase;
