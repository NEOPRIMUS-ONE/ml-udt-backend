const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

const app = express();
const PORT = Number.parseInt(process.env.PORT, 10) || 5000;

// Don't leak server implementation details.
app.disable("x-powered-by");

// Baseline security headers (CSP, X-Frame-Options, etc.).
app.use(helmet());

// Restrict CORS to an explicit allowlist from env (comma-separated).
// Defaults to same-origin only (no cross-origin) to avoid the wide-open `*`
// behavior of `cors()` with no options.
const allowedOrigins = (process.env.ALLOWED_ORIGINS || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // Allow same-origin / non-browser requests (no Origin header).
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new Error("Origin not allowed by CORS"));
    },
    methods: ["GET", "POST"],
    credentials: false,
  })
);

// Cap JSON body size to mitigate resource-exhaustion attacks.
app.use(express.json({ limit: "16kb" }));

// Basic rate limiting to mitigate brute force / DoS.
app.use(
  rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 120, // 120 requests per IP per window
    standardHeaders: true,
    legacyHeaders: false,
  })
);

// Optional API-key auth: only enforced when API_KEY is set in env.
// Keeps local/dev use frictionless but lets production lock down the
// non-public endpoints via the `x-api-key` header.
function requireApiKey(req, res, next) {
  const expected = process.env.API_KEY;
  if (!expected) return next();
  const provided = req.get("x-api-key");
  if (provided && provided === expected) return next();
  return res.status(401).json({ error: "Unauthorized" });
}

app.get("/", (req, res) => {
  res.send("ML-UDT DIGITAL TWIN SYSTEM ONLINE");
});

const systemState = {
  cpu: "72%",
  memory: "64%",
  aiStatus: "active",
  nodes: 12,
  uptime: "online",
};

app.get("/system", requireApiKey, (req, res) => {
  res.json(systemState);
});

const MAX_MESSAGE_LENGTH = 2000;

app.post("/query", requireApiKey, (req, res) => {
  const { message } = req.body || {};

  if (typeof message !== "string") {
    return res.status(400).json({ error: "`message` must be a string" });
  }

  const trimmed = message.trim();
  if (!trimmed) {
    return res.status(400).json({ error: "`message` is required" });
  }

  if (trimmed.length > MAX_MESSAGE_LENGTH) {
    return res
      .status(413)
      .json({ error: `\`message\` exceeds ${MAX_MESSAGE_LENGTH} characters` });
  }

  return res.json({
    reply: `Digital Twin processed: ${trimmed}`,
    systemSnapshot: systemState,
  });
});

// Catch-all 404 for unknown routes.
app.use((req, res) => {
  res.status(404).json({ error: "Not found" });
});

// Centralized error handler — avoid leaking stack traces to clients.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, _next) => {
  if (err && err.message === "Origin not allowed by CORS") {
    return res.status(403).json({ error: "Origin not allowed by CORS" });
  }
  console.error(err);
  return res.status(500).json({ error: "Internal server error" });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`ML-UDT running on http://localhost:${PORT}`);
  });
}

module.exports = app;
