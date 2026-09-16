# 🌋 GEOVISION AI: Landslide & Earthquake Early Warning System

> **Smart India Hackathon 2026 (SIH26001)** — *AI-Based Early Warning and Landslide Risk Monitoring System in North Eastern Region (NER)*  
> **Theme:** Disaster Management | **Category:** Software | **Team:** GEOVISION

---

## 📌 Project Overview

**GEOVISION** is an AI-powered early warning and disaster response web platform engineered for high-risk corridors across North East India (e.g. NH-44, Meghalaya, Sikkim, Mizoram, Nagaland, Assam, Manipur, Tripura, Arunachal Pradesh).

It combines IoT telemetry, spatial-temporal graph neural networks (ST-GNN), satellite radar displacement data, crowd-sourced citizen hazard reporting, and multi-channel SOS alert dispatch to provide a **6–12 hour lead time prior to slope failure**.

![GEOVISION Interface](UI.png)

---

## ✨ Key Features

- **🎨 Atmospheric Design (Inspired by UI.png)**: Ultra-sleek dark theme with misty mountain backdrop, glassmorphism overlays, and responsive typography (`Outfit` & `Inter`).
- **🌐 Dynamic Multi-Language Engine (6 Languages)**: Instant dynamic UI translation without page reload across **English**, **Hindi (हिंदी)**, **Assamese (অসমীয়া)**, **Bengali (বাংলা)**, **Manipuri (মৈতৈলোন)**, and **Bodo/Khasi (বড়ো)**.
- **📡 Real-Time IoT & Seismic Telemetry**: Live sensor telemetry simulator tracking Pore Water Pressure ($kPa$), Ground Tilt Angle ($\deg$), 24h Rain ($mm$), Seismic Acceleration ($g$), ST-GNN Safety Index ($F_s$), and lead-time countdowns.
- **🚨 1-Touch SOS Emergency System**: Instant emergency distress trigger with auto-GPS location capture, synthesized Web Audio alarm siren, and dispatch logging to NDRF, SDMA, and BRO control rooms.
- **📝 Community Incident Reporting Hub**: Persistent SQLite database storing citizen-reported disasters (Landslides, Rockfalls, Earthquakes, Mudflows, Road Blockages). Incident wall + interactive Leaflet GIS map with verification badges.
- **🛰️ ISRO & Sentinel InSAR Radar Fusion**: Integration of spaceborne synthetic aperture radar displacement data for millimeter-level slope movement detection.

---

## ⚡ Quick Start Guide

### Prerequisites
- **Python 3.6+** installed on your system.
- Zero npm/pip external dependencies required (uses standard library `http.server` & `sqlite3`).

### Running the Application

1. Clone or download this repository:
   ```bash
   git clone <YOUR_GITHUB_REPO_URL>
   cd SIH
   ```

2. Start the backend REST server:
   ```bash
   python server.py
   ```

3. Open your browser and navigate to:
   ```
   http://localhost:8080
   ```

---

## 📂 Project Architecture

```
SIH/
├── server.py                        # Python REST API Server & SQLite DB Engine
├── disaster_reports.db              # Persistent SQLite Database
├── PROJECT_SUMMARY_AND_INSTRUCTIONS.txt  # Detailed documentation guide
├── README.md                        # Project GitHub README
├── UI.png                           # Reference UI Mockup Design
├── SIH2026-IDEA-Presentation-Format.pptx # Original SIH Presentation
└── public/                          # Frontend SPA Web Application
    ├── index.html                   # HTML structure
    ├── css/
    │   └── style.css                # CSS custom glassmorphism styles
    └── js/
        ├── i18n.js                  # Multi-language translation engine
        ├── api.js                   # REST API wrapper client
        └── app.js                   # Leaflet map & interactive logic
```

---

## 🔌 REST API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/reports` | Fetch all user disaster reports from SQLite DB |
| `POST` | `/api/reports` | Submit a new community disaster report |
| `POST` | `/api/reports/:id/verify` | Upvote / verify a community report |
| `GET` | `/api/sensors` | Fetch live IoT station telemetry readings |
| `POST` | `/api/sos` | Log an emergency SOS distress alert |
| `GET` | `/api/stats` | Fetch real-time system summary statistics |

---

## 🏆 SIH 2026 Problem Statement Details

- **Problem Statement ID:** SIH26001
- **Title:** AI-Based Early Warning and Landslide Risk Monitoring System in NER
- **Team Name:** GEOVISION
- **Theme:** Disaster Management
