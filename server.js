const express = require("express");
const cors = require("cors");

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.send("ML-UDT DIGITAL TWIN SYSTEM ONLINE 🔥");
});

let systemState = {
  cpu: "72%",
  memory: "64%",
  aiStatus: "active",
  nodes: 12,
  uptime: "online"
};

app.get("/system", (req, res) => {
  res.json(systemState);
});

app.post("/query", (req, res) => {
  const message = req.body.message;

  if (!message) {
    return res.json({ reply: "No input received" });
  }

  res.json({
    reply: `Digital Twin processed: ${message}`,
    systemSnapshot: systemState
  });
});

app.listen(PORT, () => {
  console.log(`ML-UDT running on http://localhost:${PORT}`);
});
