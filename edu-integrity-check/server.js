const path = require("path");
const express = require("express");
const { analyzeText } = require("./lib/detector");

const app = express();
const PORT = process.env.PORT || 4100;

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

app.post("/api/analyze", (req, res) => {
  const { text } = req.body || {};
  if (typeof text !== "string" || !text.trim()) {
    return res.status(400).json({ error: "Missing 'text' field." });
  }
  if (text.length > 50000) {
    return res.status(400).json({ error: "Text exceeds 50,000 character limit." });
  }
  const result = analyzeText(text);
  if (result.error) {
    return res.status(400).json(result);
  }
  res.json(result);
});

app.get("/healthz", (req, res) => res.json({ ok: true }));

app.listen(PORT, () => {
  console.log(`edu-integrity-check listening on http://localhost:${PORT}`);
});
