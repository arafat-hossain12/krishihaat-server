import "dotenv/config";
import { config } from "./config/index.js";
import { connectDB } from "./config/db.js";

const { app } = await import("./app.js");

await connectDB();
app.listen(config.port, () => console.log(`KrishiHaat API running on port ${config.port}`));
