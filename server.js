// server.js
import express from "express";
import cors from "cors";
import { v4 as uuid } from "uuid";

const app = express();
app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(express.static("public")); // Serve static files
const PORT = process.env.PORT || 3001;

const records = []; // replace with DB later

app.post("/api/ingest", (req, res) => {
  const { source, collectedAt, records: incoming } = req.body;

  if (!Array.isArray(incoming)) {
    return res.status(400).json({ error: "Invalid payload" });
  }

  const normalized = incoming.map((r) => ({
    id: uuid(),
    source,
    collectedAt,
    ...r,
  }));

  records.push(...normalized);

  res.json({ status: "ok", count: normalized.length });
});

app.get("/api/records", (req, res) => {
  res.json(records);
});

// const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
  console.log(`🚀 Pipeline API running on :${PORT}`);
});
