const express = require("express");
const path = require("path");
const { Pool } = require("pg");

const app = express();
const PORT = process.env.PORT || 3000;

app.disable("x-powered-by");
app.use(express.static(path.join(__dirname, "public")));

let pool = null;
if (process.env.DATABASE_URL) {
  pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    // Enable this only if your database provider requires SSL.
    // For Antideploy, follow the connection details shown in its dashboard.
    ssl: process.env.DATABASE_SSL === "true"
      ? { rejectUnauthorized: false }
      : undefined,
    connectionTimeoutMillis: 5000,
    idleTimeoutMillis: 10000,
    max: 5
  });
}

const startedAt = Date.now();

app.get("/api/health", async (req, res) => {
  const result = {
    checkedAt: new Date().toISOString(),
    server: {
      status: "online",
      uptimeSeconds: Math.floor(process.uptime()),
      nodeVersion: process.version,
      platform: process.platform
    },
    backend: {
      status: "online",
      responseTimeMs: null
    },
    database: {
      status: "not_configured",
      responseTimeMs: null,
      message: process.env.DATABASE_URL
        ? "Database check not completed."
        : "DATABASE_URL environment variable is not configured."
    }
  };

  const backendStart = process.hrtime.bigint();
  result.backend.responseTimeMs = Number(process.hrtime.bigint() - backendStart) / 1e6;

  if (pool) {
    const dbStart = process.hrtime.bigint();
    try {
      await pool.query("SELECT 1 AS health_check");
      result.database.status = "online";
      result.database.message = "Connected. SELECT 1 succeeded.";
      result.database.responseTimeMs =
        Number(process.hrtime.bigint() - dbStart) / 1e6;
    } catch (error) {
      result.database.status = "offline";
      result.database.message = "Database query failed: " + safeError(error);
      result.database.responseTimeMs =
        Number(process.hrtime.bigint() - dbStart) / 1e6;
    }
  }

  const overallOk =
    result.server.status === "online" &&
    result.backend.status === "online" &&
    result.database.status === "online";

  res.status(200).json({
    ...result,
    overallStatus: overallOk ? "healthy" :
      result.database.status === "not_configured" ? "partially_configured" : "degraded"
  });
});

app.get("/api", (req, res) => {
  res.json({ message: "Health Monitor API is running. Visit /api/health for diagnostics." });
});

function safeError(error) {
  // Avoid returning credentials, connection strings, or full stack traces to browsers.
  const code = error && error.code ? ` (${error.code})` : "";
  return "Unable to query database" + code;
}

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

const server = app.listen(PORT, "0.0.0.0", () => {
  console.log(`Health Monitor listening on port ${PORT}`);
});

async function shutdown() {
  server.close(async () => {
    if (pool) await pool.end().catch(() => {});
    process.exit(0);
  });
}
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
