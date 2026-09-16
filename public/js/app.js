// GEOVISION Core Application Controller

let map = null;
let sensorMarkers = [];
let reportMarkers = [];
let audioCtx = null;
let sirenOsc = null;
let sirenGain = null;
let isSirenActive = false;

// Simulation Offset Flags
let simRainOffset = 0;
let simTremorOffset = 0;

document.addEventListener("DOMContentLoaded", async () => {
  initMap();
  setupEventListeners();
  await refreshDashboard();

  // Auto poll every 6 seconds for live telemetry & community updates
  setInterval(refreshDashboard, 6000);
});

// Initialize Leaflet Map
function initMap() {
  const mapElement = document.getElementById("leafletMap");
  if (!mapElement) return;

  // Center on North-East India
  map = L.map("leafletMap", {
    center: [26.0, 92.5],
    zoom: 7,
    zoomControl: false
  });

  L.control.zoom({ position: "topright" }).addTo(map);

  // CartoDB Dark Matter tile layer
  L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
    attribution: '&copy; GEOVISION SIH2026 | &copy; OpenStreetMap & CartoDB',
    maxZoom: 18,
    subdomains: "abcd"
  }).addTo(map);
}

// Refresh all dashboard components
async function refreshDashboard() {
  const [stats, sensors, reports] = await Promise.all([
    fetchStats(),
    fetchSensors(),
    fetchReports()
  ]);

  if (stats) updateStatsUI(stats);
  if (sensors) updateSensorsUI(sensors);
  if (reports) updateReportsUI(reports);

  updateMapMarkers(sensors, reports);
}

// Update Stats UI
function updateStatsUI(stats) {
  document.getElementById("statActiveStations").innerText = stats.active_monitoring_stations || 24;
  document.getElementById("statRiskCorridors").innerText = stats.high_risk_corridors || 6;
  document.getElementById("statReportsCount").innerText = stats.citizen_reports_count || 0;
  document.getElementById("statLeadTime").innerText = stats.avg_warning_lead_time || "7.5 Hours";
}

// Update Sensors Telemetry UI
function updateSensorsUI(sensors) {
  const container = document.getElementById("telemetryGrid");
  if (!container) return;

  container.innerHTML = "";

  sensors.forEach(s => {
    // Apply simulation offsets if active
    let pore = Math.round((s.pore_pressure_kpa + simRainOffset * 4) * 10) / 10;
    let rain = Math.round((s.rainfall_24h_mm + simRainOffset * 15) * 10) / 10;
    let pga = Math.round((s.pga_g + simTremorOffset * 0.15) * 1000) / 1000;
    let fs = Math.max(0.7, Math.round((s.safety_factor - simRainOffset * 0.1 - simTremorOffset * 0.15) * 100) / 100);

    let status = s.status;
    if (fs < 1.0) status = "CRITICAL";
    else if (fs < 1.2) status = "WARNING";

    const card = document.createElement("div");
    card.className = "sensor-card";

    // Progress percentage for safety factor
    const safetyPct = Math.min(100, Math.max(10, Math.round((fs / 2.5) * 100)));
    let barColor = "var(--success-emerald)";
    if (status === "WARNING") barColor = "var(--warning-amber)";
    if (status === "CRITICAL") barColor = "var(--danger-crimson)";

    card.innerHTML = `
      <div class="sensor-card-header">
        <div>
          <div class="sensor-name">${s.name}</div>
          <div class="sensor-loc">${s.corridor} • ${s.state}</div>
        </div>
        <span class="status-badge ${status}">${status}</span>
      </div>

      <div class="metrics-list">
        <div class="metric-row">
          <span class="metric-label" data-i18n="pore_pressure">Pore Water Pressure</span>
          <span class="metric-val">${pore} kPa</span>
        </div>
        <div class="metric-row">
          <span class="metric-label" data-i18n="ground_tilt">Ground Tilt Angle</span>
          <span class="metric-val">${s.tilt_angle_deg}°</span>
        </div>
        <div class="metric-row">
          <span class="metric-label" data-i18n="rainfall">24h Accumulated Rain</span>
          <span class="metric-val">${rain} mm</span>
        </div>
        <div class="metric-row">
          <span class="metric-label" data-i18n="seismic_pga">Seismic Acceleration</span>
          <span class="metric-val">${pga} g</span>
        </div>
        <div class="metric-row">
          <span class="metric-label" data-i18n="safety_factor">ST-GNN Safety Index (Fs)</span>
          <span class="metric-val" style="color: ${barColor}">${fs}</span>
        </div>
      </div>

      <div class="safety-meter-bar">
        <div class="safety-fill" style="width: ${safetyPct}%; background: ${barColor};"></div>
      </div>

      <div class="lead-time-box" style="margin-top: 14px;">
        <span class="metric-label" data-i18n="lead_time">Lead Time to Failure</span>
        <strong style="color: ${barColor}">${s.lead_time_hrs}</strong>
      </div>
    `;

    container.appendChild(card);
  });
}

// Update User Incident Feed UI
function updateReportsUI(reports) {
  const container = document.getElementById("communityFeedList");
  if (!container) return;

  container.innerHTML = "";

  if (!reports || reports.length === 0) {
    container.innerHTML = `<div style="color: var(--text-muted); text-align: center; padding: 20px;">No community reports submitted yet.</div>`;
    return;
  }

  reports.forEach(r => {
    const card = document.createElement("div");
    card.className = "incident-card";

    let severityColor = "var(--primary-glow)";
    if (r.severity === "HIGH") severityColor = "var(--warning-amber)";
    if (r.severity === "CRITICAL") severityColor = "var(--danger-crimson)";

    const imageHtml = r.image_data ? `<img src="${r.image_data}" class="incident-img" alt="Disaster photo preview" onerror="this.style.display='none'">` : '';

    card.innerHTML = `
      <div class="incident-header">
        <span class="incident-title">${escapeHtml(r.title)}</span>
        <span class="status-badge" style="background: rgba(255,255,255,0.06); color: ${severityColor}; border: 1px solid ${severityColor}">
          ${r.severity}
        </span>
      </div>
      <div style="font-size: 0.82rem; color: var(--text-muted); margin-bottom: 8px;">
        📍 ${escapeHtml(r.location_name)} (${escapeHtml(r.state)}) • ${new Date(r.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
      </div>
      <div style="font-size: 0.9rem; color: var(--text-sub); line-height: 1.4;">
        ${escapeHtml(r.description)}
      </div>
      ${imageHtml}
      <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 12px; font-size: 0.8rem; color: var(--text-muted);">
        <span>👤 Reported by: ${escapeHtml(r.reporter_name)}</span>
        <button class="btn-sim" onclick="handleVerify(${r.id})" style="padding: 4px 10px; font-size: 0.75rem;">
          ✔ Verify (${r.verifications_count || 1})
        </button>
      </div>
    `;

    container.appendChild(card);
  });
}

// Update Map Markers for Sensors & Reports
function updateMapMarkers(sensors, reports) {
  if (!map) return;

  // Clear existing markers
  sensorMarkers.forEach(m => map.removeLayer(m));
  reportMarkers.forEach(m => map.removeLayer(m));
  sensorMarkers = [];
  reportMarkers = [];

  // Add Sensor Markers
  if (sensors) {
    sensors.forEach(s => {
      let color = "#10b981"; // normal
      if (s.status === "WARNING") color = "#f59e0b";
      if (s.status === "CRITICAL") color = "#ef4444";

      const marker = L.circleMarker([s.lat, s.lng], {
        radius: 10,
        fillColor: color,
        color: "#ffffff",
        weight: 2,
        opacity: 1,
        fillOpacity: 0.8
      }).addTo(map);

      marker.bindPopup(`
        <div style="font-family: sans-serif; color: #0f172a; padding: 4px;">
          <strong style="font-size: 1rem;">📡 ${s.name}</strong><br/>
          <span>${s.corridor} (${s.state})</span><br/>
          <hr style="margin: 6px 0; border: 0; border-top: 1px solid #ccc;"/>
          <b>Safety Index Fs:</b> ${s.safety_factor}<br/>
          <b>Rainfall 24h:</b> ${s.rainfall_24h_mm} mm<br/>
          <b>Status:</b> <span style="color: ${color}; font-weight: bold;">${s.status}</span>
        </div>
      `);
      sensorMarkers.push(marker);
    });
  }

  // Add User Disaster Report Markers
  if (reports) {
    reports.forEach(r => {
      const reportIcon = L.divIcon({
        className: 'custom-report-pin',
        html: `<div style="background: #ef4444; width: 16px; height: 16px; border-radius: 50%; border: 3px solid #ffffff; box-shadow: 0 0 10px #ef4444;"></div>`,
        iconSize: [20, 20]
      });

      const marker = L.marker([r.lat, r.lng], { icon: reportIcon }).addTo(map);
      marker.bindPopup(`
        <div style="font-family: sans-serif; color: #0f172a; max-width: 220px;">
          <strong style="color: #b91c1c; font-size: 1rem;">⚠️ ${escapeHtml(r.disaster_type)}</strong><br/>
          <b>${escapeHtml(r.title)}</b><br/>
          <span>📍 ${escapeHtml(r.location_name)}</span><br/>
          <p style="font-size: 0.85rem; margin: 4px 0;">${escapeHtml(r.description)}</p>
          <small style="color: #64748b;">Reported by ${escapeHtml(r.reporter_name)}</small>
        </div>
      `);
      reportMarkers.push(marker);
    });
  }
}

// Form Handlers & Event Listeners
function setupEventListeners() {
  // Disaster Report Submission Form
  const reportForm = document.getElementById("disasterReportForm");
  if (reportForm) {
    reportForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      
      const reportData = {
        disaster_type: document.getElementById("disasterType").value,
        title: document.getElementById("incidentTitle").value,
        location_name: document.getElementById("locationName").value,
        state: document.getElementById("stateSelect").value,
        severity: document.getElementById("severitySelect").value,
        description: document.getElementById("incidentDesc").value,
        reporter_name: document.getElementById("reporterName").value || "Anonymous Citizen",
        reporter_contact: document.getElementById("reporterContact").value || "",
        image_data: document.getElementById("imageUrl").value || "",
        lat: 25.5788 + (Math.random() - 0.5) * 1.5,
        lng: 91.8933 + (Math.random() - 0.5) * 1.5
      };

      const res = await postReport(reportData);
      if (res.success) {
        alert("Disaster report saved successfully to public database!");
        reportForm.reset();
        await refreshDashboard();
      } else {
        alert("Error saving report: " + res.error);
      }
    });
  }

  // SOS Modal Triggers
  const sosBtn = document.getElementById("btnTriggerSOS");
  const modal = document.getElementById("sosModal");
  const closeBtn = document.getElementById("closeSosModal");

  if (sosBtn && modal) {
    sosBtn.addEventListener("click", () => modal.classList.add("active"));
  }
  if (closeBtn && modal) {
    closeBtn.addEventListener("click", () => {
      modal.classList.remove("active");
      stopSirenAudio();
    });
  }

  // Simulation Controls
  const simRainBtn = document.getElementById("btnSimRain");
  const simTremorBtn = document.getElementById("btnSimTremor");
  const simResetBtn = document.getElementById("btnSimReset");

  if (simRainBtn) {
    simRainBtn.addEventListener("click", () => {
      simRainOffset += 2.5;
      refreshDashboard();
    });
  }
  if (simTremorBtn) {
    simTremorBtn.addEventListener("click", () => {
      simTremorOffset += 1.5;
      triggerSirenAudio(); // Play siren on heavy seismic event
      refreshDashboard();
    });
  }
  if (simResetBtn) {
    simResetBtn.addEventListener("click", () => {
      simRainOffset = 0;
      simTremorOffset = 0;
      stopSirenAudio();
      refreshDashboard();
    });
  }
}

// Verify Report Handler
async function handleVerify(id) {
  await verifyReport(id);
  await refreshDashboard();
}

// Dispatch SOS Emergency Handler
async function handleDispatchSOS() {
  const statusElement = document.getElementById("sosStatusMsg");
  statusElement.style.display = "block";
  statusElement.innerText = "Dispatching GPS coordinates to NDRF & BRO...";

  // Attempt Geolocation
  let lat = 25.5788, lng = 91.8933;
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        lat = pos.coords.latitude;
        lng = pos.coords.longitude;
        await sendSosPayload(lat, lng, statusElement);
      },
      async () => {
        await sendSosPayload(lat, lng, statusElement);
      }
    );
  } else {
    await sendSosPayload(lat, lng, statusElement);
  }
}

async function sendSosPayload(lat, lng, statusElement) {
  const res = await postSOS({
    user_name: "Emergency Citizen User",
    contact: "Live GPS Distress",
    lat: lat,
    lng: lng,
    location_desc: `GPS Position: [${lat.toFixed(4)}, ${lng.toFixed(4)}] - High Risk Corridor`,
    emergency_type: "Immediate Landslide / Earthquake Relief Needed"
  });

  if (res.success) {
    statusElement.innerText = getTranslation("sos_sent_msg");
    triggerSirenAudio();
  }
}

// Web Audio API Emergency Siren Synthesizer
function triggerSirenAudio() {
  if (isSirenActive) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioCtx();
    
    sirenOsc = audioCtx.createOscillator();
    sirenGain = audioCtx.createGain();

    sirenOsc.type = 'sawtooth';
    sirenOsc.frequency.setValueAtTime(440, audioCtx.currentTime);
    
    // Siren oscillation sweep
    sirenOsc.frequency.linearRampToValueAtTime(880, audioCtx.currentTime + 0.6);
    sirenOsc.frequency.linearRampToValueAtTime(440, audioCtx.currentTime + 1.2);

    sirenGain.gain.setValueAtTime(0.3, audioCtx.currentTime);

    sirenOsc.connect(sirenGain);
    sirenGain.connect(audioCtx.destination);

    sirenOsc.start();
    isSirenActive = true;

    // Siren frequency loop
    setInterval(() => {
      if (isSirenActive && sirenOsc && audioCtx) {
        sirenOsc.frequency.cancelScheduledValues(audioCtx.currentTime);
        sirenOsc.frequency.setValueAtTime(440, audioCtx.currentTime);
        sirenOsc.frequency.linearRampToValueAtTime(880, audioCtx.currentTime + 0.6);
        sirenOsc.frequency.linearRampToValueAtTime(440, audioCtx.currentTime + 1.2);
      }
    }, 1200);

    const btnSiren = document.getElementById("btnToggleSiren");
    if (btnSiren) btnSiren.innerText = getTranslation("btn_stop_siren");

  } catch (e) {
    console.error("Audio API error:", e);
  }
}

function stopSirenAudio() {
  isSirenActive = false;
  if (sirenOsc) {
    try { sirenOsc.stop(); } catch (e) {}
    sirenOsc = null;
  }
  if (audioCtx) {
    try { audioCtx.close(); } catch (e) {}
    audioCtx = null;
  }
  const btnSiren = document.getElementById("btnToggleSiren");
  if (btnSiren) btnSiren.innerText = getTranslation("btn_sound_siren");
}

function toggleSiren() {
  if (isSirenActive) {
    stopSirenAudio();
  } else {
    triggerSirenAudio();
  }
}

// Utility HTML escape
function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/[&<>"']/g, function(m) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[m];
  });
}
