import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import apiRoutes from "./routes/api";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3002;

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({ message: "Supplier Loyalty Program API", status: "online" });
});

app.use("/api", apiRoutes);

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

// Final catch-all for any unmatched route
app.use((req, res) => {
  if (req.path.startsWith("/api")) {
    res.status(404).json({ error: "API Route Not Found" });
  } else {
    res.status(404).json({ message: "Route Not Found" });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log("Routes: /api/suppliers, /api/reward/prepare, /api/reward/welcome, /api/trustline/prepare");
});
