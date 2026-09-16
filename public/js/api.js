// GEOVISION REST API Wrapper Client

const API_BASE = "";

async function fetchStats() {
  try {
    const res = await fetch(`${API_BASE}/api/stats`);
    if (!res.ok) throw new Error("Failed to fetch stats");
    return await res.json();
  } catch (err) {
    console.error("API Error fetchStats:", err);
    return null;
  }
}

async function fetchSensors() {
  try {
    const res = await fetch(`${API_BASE}/api/sensors`);
    if (!res.ok) throw new Error("Failed to fetch sensors");
    return await res.json();
  } catch (err) {
    console.error("API Error fetchSensors:", err);
    return [];
  }
}

async function fetchReports() {
  try {
    const res = await fetch(`${API_BASE}/api/reports`);
    if (!res.ok) throw new Error("Failed to fetch reports");
    return await res.json();
  } catch (err) {
    console.error("API Error fetchReports:", err);
    return [];
  }
}

async function postReport(reportData) {
  try {
    const res = await fetch(`${API_BASE}/api/reports`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(reportData)
    });
    return await res.json();
  } catch (err) {
    console.error("API Error postReport:", err);
    return { success: false, error: err.message };
  }
}

async function postSOS(sosData) {
  try {
    const res = await fetch(`${API_BASE}/api/sos`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(sosData)
    });
    return await res.json();
  } catch (err) {
    console.error("API Error postSOS:", err);
    return { success: false, error: err.message };
  }
}

async function verifyReport(reportId) {
  try {
    const res = await fetch(`${API_BASE}/api/reports/${reportId}/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" }
    });
    return await res.json();
  } catch (err) {
    console.error("API Error verifyReport:", err);
    return { success: false };
  }
}
