const $ = (id) => document.getElementById(id);
const refreshButton = $("refresh-btn");
const logBox = $("log");

function setPill(id, status, label) {
  const el = $(id);
  el.className = "pill " + (
    status === "online" ? "online" :
    status === "offline" ? "offline" :
    status === "warning" ? "warning" : "neutral"
  );
  el.textContent = label;
}
function ms(value) {
  return typeof value === "number" ? `${value.toFixed(1)} ms` : "—";
}
function duration(seconds) {
  if (typeof seconds !== "number") return "—";
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return [d ? `${d}d` : "", h ? `${h}h` : "", m ? `${m}m` : "", `${s}s`].filter(Boolean).join(" ");
}
function addLog(message, bad = false) {
  const line = document.createElement("div");
  line.className = "log-line";
  const dot = document.createElement("span");
  dot.className = "log-dot" + (bad ? " bad" : "");
  const text = document.createElement("span");
  text.textContent = `${new Date().toLocaleTimeString()}  ${message}`;
  line.append(dot, text);
  logBox.prepend(line);
  while (logBox.children.length > 8) logBox.lastElementChild.remove();
}

async function runCheck() {
  refreshButton.disabled = true;
  refreshButton.innerHTML = '<span aria-hidden="true">↻</span> Checking…';
  const started = performance.now();

  // The fact that this page is executing confirms that the frontend loaded.
  setPill("frontend-status", "online", "Online");
  $("frontend-time").textContent = `${Math.round(performance.now() - window.pageLoadedAt)} ms`;
  $("frontend-detail").textContent = "Dashboard loaded and running in your browser.";

  try {
    const response = await fetch("/api/health", { cache: "no-store" });
    const elapsed = performance.now() - started;
    if (!response.ok) throw new Error(`API returned HTTP ${response.status}`);
    const data = await response.json();

    setPill("backend-status", data.backend.status, data.backend.status === "online" ? "Online" : "Offline");
    $("backend-time").textContent = ms(data.backend.responseTimeMs);
    $("backend-detail").textContent = `Health endpoint responded in ${elapsed.toFixed(1)} ms.`;

    if (data.database.status === "online") {
      setPill("database-status", "online", "Online");
    } else if (data.database.status === "not_configured") {
      setPill("database-status", "warning", "Not configured");
    } else {
      setPill("database-status", "offline", "Offline");
    }
    $("database-time").textContent = ms(data.database.responseTimeMs);
    $("database-detail").textContent = data.database.message;

    $("node-version").textContent = data.server.nodeVersion || "—";
    $("platform").textContent = data.server.platform || "—";
    $("uptime").textContent = duration(data.server.uptimeSeconds);
    $("last-checked").textContent = new Date(data.checkedAt).toLocaleString();

    const healthy = data.overallStatus === "healthy";
    setPill("overall-pill", healthy ? "online" : "warning",
      healthy ? "All systems operational" :
      data.overallStatus === "partially_configured" ? "Database not configured" : "Service issue detected");

    addLog(healthy
      ? `All checks passed. Database query ${ms(data.database.responseTimeMs)}.`
      : `Check completed: ${data.database.message}`,
      !healthy && data.database.status !== "not_configured");
  } catch (error) {
    setPill("backend-status", "offline", "Offline");
    setPill("database-status", "neutral", "Unknown");
    setPill("overall-pill", "offline", "Backend unavailable");
    $("backend-time").textContent = "—";
    $("backend-detail").textContent = error.message;
    $("database-time").textContent = "—";
    $("database-detail").textContent = "Could not check database because the API did not respond.";
    $("last-checked").textContent = new Date().toLocaleString();
    addLog(`Backend check failed: ${error.message}`, true);
  } finally {
    refreshButton.disabled = false;
    refreshButton.innerHTML = '<span aria-hidden="true">↻</span> Refresh';
  }
}

window.pageLoadedAt = performance.now();
refreshButton.addEventListener("click", runCheck);
runCheck();
setInterval(runCheck, 30000);
