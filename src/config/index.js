const clientUrls = (process.env.CLIENT_URL || "http://localhost:3000")
  .split(",")
  .map((s) => s.trim().replace(/\/$/, ""))
  .filter(Boolean);

export const config = {
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI,
  dbName: process.env.MONGODB_DB || "krishihaat",
  jwtSecret: process.env.JWT_SECRET,
  clientUrls,
  serverUrl: (process.env.SERVER_URL || `http://localhost:${process.env.PORT || 5000}`).replace(/\/$/, ""),
  ssl: {
    storeId: process.env.SSLC_STORE_ID,
    storePassword: process.env.SSLC_STORE_PASSWORD,
    isLive: process.env.SSLC_IS_LIVE === "true",
  },
  gemini: {
    apiKey: process.env.GEMINI_API_KEY,
    model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
  },
};

// Where the buyer is sent after paying (the first CLIENT_URL).
export const primaryClientUrl = () => config.clientUrls[0];
