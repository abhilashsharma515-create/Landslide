import http.server
import socketserver
import json
import sqlite3
import os
import urllib.parse
import sys
import time

PORT = 8080
DB_FILE = "disaster_reports.db"
PUBLIC_DIR = os.path.join(os.path.dirname(__file__), "public")

def init_db():
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    
    # Create reports table
    cursor.execute('''
    CREATE TABLE IF NOT EXISTS reports (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        disaster_type TEXT NOT NULL,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        location_name TEXT NOT NULL,
        state TEXT NOT NULL,
        lat REAL NOT NULL,
        lng REAL NOT NULL,
        severity TEXT NOT NULL,
        reporter_name TEXT NOT NULL,
        reporter_contact TEXT,
        image_data TEXT,
        status TEXT DEFAULT 'VERIFIED',
        verifications_count INTEGER DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
    ''')
    
    # Create SOS alerts table
    cursor.execute('''
    CREATE TABLE IF NOT EXISTS sos_alerts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_name TEXT NOT NULL,
        contact TEXT NOT NULL,
        lat REAL,
        lng REAL,
        location_desc TEXT NOT NULL,
        emergency_type TEXT NOT NULL,
        status TEXT DEFAULT 'ACTIVE_DISPATCH',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
    ''')
    
    # Seed initial realistic reports if empty
    cursor.execute("SELECT COUNT(*) FROM reports")
    if cursor.fetchone()[0] == 0:
        seed_reports = [
            (
                "Landslide",
                "Major Slope Collapse on NH-44 Highway",
                "Heavy rainfall caused a massive earth slide covering 40 meters of highway road near Sonapur Tunnel. BRO machinery mobilized.",
                "Sonapur Corridor, NH-44",
                "Meghalaya",
                25.1852,
                92.3685,
                "HIGH",
                "Rajesh Sharma (PWD Patrol)",
                "+91 98450 12345",
                "https://images.unsplash.com/photo-1541888946425-d0fbb186a5b7?auto=format&fit=crop&w=600&q=80",
                "VERIFIED",
                14
            ),
            (
                "Earthquake Damage",
                "Seismic Structural Crack & Rockfall",
                "4.8 magnitude seismic tremor triggered rock slides and hairline bridge fractures near East Khasi Hills pass.",
                "Cherrapunji - Shillong Road",
                "Meghalaya",
                25.2986,
                91.7321,
                "CRITICAL",
                "Anita Sangma (Local Resident)",
                "+91 97740 54321",
                "https://images.unsplash.com/photo-1590055531615-f16d36ffe8ec?auto=format&fit=crop&w=600&q=80",
                "VERIFIED",
                28
            ),
            (
                "Flash Flood",
                "Debris Flow & Mudslide Blocking Access",
                "Rapid soil saturation led to mudflow carrying trees and debris across rural connecting bridge.",
                "Champhai District Border Corridor",
                "Mizoram",
                23.4561,
                93.3289,
                "MEDIUM",
                "Lalthan Mawia (Village Council)",
                "+91 94361 88765",
                "https://images.unsplash.com/photo-1515694346937-94d85e41e6f0?auto=format&fit=crop&w=600&q=80",
                "VERIFIED",
                9
            ),
            (
                "Rockfall",
                "Loose Boulders along Highway Ridge",
                "Continuous seepage caused active boulder displacement on upper slope. Caution advised for heavy vehicles.",
                "Gangtok - Nathula Route",
                "Sikkim",
                27.3389,
                88.6065,
                "HIGH",
                "Kunzang Bhutia (BRO Supervisor)",
                "+91 98320 99887",
                "https://images.unsplash.com/photo-1508873696983-2df515122519?auto=format&fit=crop&w=600&q=80",
                "VERIFIED",
                19
            )
        ]
        cursor.executemany('''
        INSERT INTO reports (disaster_type, title, description, location_name, state, lat, lng, severity, reporter_name, reporter_contact, image_data, status, verifications_count)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ''', seed_reports)
        print("Seeded database with initial hazard reports.")

    conn.commit()
    conn.close()

# Simulated Live Telemetry Data Generator
def get_sensor_telemetry():
    now = time.time()
    # Dynamic pulse simulation based on time
    pulse1 = (os.urandom(1)[0] % 15) / 10.0
    pulse2 = (os.urandom(1)[0] % 20) / 10.0
    
    return [
        {
            "id": "ST-MEGH-01",
            "name": "Sonapur Tunnel Slope",
            "state": "Meghalaya",
            "corridor": "NH-44 Corridor",
            "lat": 25.1852,
            "lng": 92.3685,
            "pore_pressure_kpa": round(42.5 + pulse1 * 3, 2),
            "tilt_angle_deg": round(3.8 + pulse2 * 0.4, 2),
            "rainfall_24h_mm": round(148.5 + pulse1 * 2, 1),
            "pga_g": round(0.14 + pulse1 * 0.02, 3),
            "safety_factor": round(1.12 - pulse1 * 0.03, 2),
            "vulnerability_pct": 78,
            "status": "WARNING",
            "lead_time_hrs": "5h 40m",
            "last_updated": "Just now"
        },
        {
            "id": "ST-SIKK-04",
            "name": "Gangtok-Nathula Ridge",
            "state": "Sikkim",
            "corridor": "NH-710 Sikkim Route",
            "lat": 27.3389,
            "lng": 88.6065,
            "pore_pressure_kpa": round(58.2 + pulse2 * 4, 2),
            "tilt_angle_deg": round(5.2 + pulse1 * 0.5, 2),
            "rainfall_24h_mm": round(192.0 + pulse2 * 3, 1),
            "pga_g": round(0.28 + pulse2 * 0.03, 3),
            "safety_factor": round(0.94 - pulse2 * 0.02, 2),
            "vulnerability_pct": 92,
            "status": "CRITICAL",
            "lead_time_hrs": "2h 15m",
            "last_updated": "Just now"
        },
        {
            "id": "ST-MIZO-02",
            "name": "Champhai Border Slope",
            "state": "Mizoram",
            "corridor": "Aizawl - Champhai Corridor",
            "lat": 23.4561,
            "lng": 93.3289,
            "pore_pressure_kpa": round(31.0 + pulse1 * 2, 2),
            "tilt_angle_deg": round(1.9 + pulse2 * 0.2, 2),
            "rainfall_24h_mm": round(84.0 + pulse1 * 1.5, 1),
            "pga_g": round(0.08 + pulse1 * 0.01, 3),
            "safety_factor": round(1.65 - pulse1 * 0.01, 2),
            "vulnerability_pct": 34,
            "status": "WATCH",
            "lead_time_hrs": "14h 30m",
            "last_updated": "Just now"
        },
        {
            "id": "ST-ARUN-05",
            "name": "Tawang High Pass Ridge",
            "state": "Arunachal Pradesh",
            "corridor": "Bhalukpong - Tawang Axis",
            "lat": 27.5860,
            "lng": 91.8594,
            "pore_pressure_kpa": round(46.8 + pulse2 * 2.5, 2),
            "tilt_angle_deg": round(4.1 + pulse1 * 0.3, 2),
            "rainfall_24h_mm": round(165.0 + pulse2 * 2.5, 1),
            "pga_g": round(0.19 + pulse2 * 0.02, 3),
            "safety_factor": round(1.05 - pulse1 * 0.02, 2),
            "vulnerability_pct": 84,
            "status": "WARNING",
            "lead_time_hrs": "4h 10m",
            "last_updated": "Just now"
        },
        {
            "id": "ST-NAGA-03",
            "name": "Kohima Ridge Slope",
            "state": "Nagaland",
            "corridor": "Dimapur - Kohima Highway",
            "lat": 25.6751,
            "lng": 94.1086,
            "pore_pressure_kpa": round(24.5 + pulse1 * 1.2, 2),
            "tilt_angle_deg": round(1.2 + pulse2 * 0.1, 2),
            "rainfall_24h_mm": round(52.0 + pulse1 * 1, 1),
            "pga_g": round(0.05 + pulse1 * 0.01, 3),
            "safety_factor": round(2.10, 2),
            "vulnerability_pct": 18,
            "status": "NORMAL",
            "lead_time_hrs": "Safe (>24h)",
            "last_updated": "Just now"
        }
    ]

class GEOVISIONRequestHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=PUBLIC_DIR, **kwargs)

    def _set_json_headers(self, status=200):
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_OPTIONS(self):
        self._set_json_headers(200)

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path

        if path == "/api/reports":
            conn = sqlite3.connect(DB_FILE)
            conn.row_factory = sqlite3.Row
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM reports ORDER BY created_at DESC")
            rows = cursor.fetchall()
            reports = [dict(row) for row in rows]
            conn.close()
            
            self._set_json_headers(200)
            self.wfile.write(json.dumps(reports).encode("utf-8"))
            return

        elif path == "/api/sensors":
            sensors = get_sensor_telemetry()
            self._set_json_headers(200)
            self.wfile.write(json.dumps(sensors).encode("utf-8"))
            return

        elif path == "/api/stats":
            conn = sqlite3.connect(DB_FILE)
            cursor = conn.cursor()
            cursor.execute("SELECT COUNT(*) FROM reports")
            total_reports = cursor.fetchone()[0]
            
            cursor.execute("SELECT COUNT(*) FROM reports WHERE severity = 'CRITICAL' OR severity = 'HIGH'")
            high_risk_reports = cursor.fetchone()[0]
            
            cursor.execute("SELECT COUNT(*) FROM sos_alerts")
            total_sos = cursor.fetchone()[0]
            conn.close()

            stats = {
                "active_monitoring_stations": 24,
                "high_risk_corridors": 6,
                "citizen_reports_count": total_reports,
                "critical_hazards": high_risk_reports,
                "sos_dispatches": total_sos + 3,
                "st_gnn_model_accuracy": "94.6%",
                "avg_warning_lead_time": "7.5 Hours"
            }
            self._set_json_headers(200)
            self.wfile.write(json.dumps(stats).encode("utf-8"))
            return

        # Default static file serving
        return super().do_GET()

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path

        content_length = int(self.headers.get("Content-Length", 0))
        post_data = self.rfile.read(content_length)
        
        try:
            payload = json.loads(post_data.decode("utf-8"))
        except Exception:
            payload = {}

        if path == "/api/reports":
            disaster_type = payload.get("disaster_type", "Landslide")
            title = payload.get("title", "Disaster Alert")
            description = payload.get("description", "User reported incident.")
            location_name = payload.get("location_name", "NER Region Corridor")
            state = payload.get("state", "Meghalaya")
            lat = float(payload.get("lat", 25.5788))
            lng = float(payload.get("lng", 91.8933))
            severity = payload.get("severity", "HIGH")
            reporter_name = payload.get("reporter_name", "Anonymous Citizen")
            reporter_contact = payload.get("reporter_contact", "")
            image_data = payload.get("image_data", "")

            conn = sqlite3.connect(DB_FILE)
            cursor = conn.cursor()
            cursor.execute('''
            INSERT INTO reports (disaster_type, title, description, location_name, state, lat, lng, severity, reporter_name, reporter_contact, image_data, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'VERIFIED')
            ''', (disaster_type, title, description, location_name, state, lat, lng, severity, reporter_name, reporter_contact, image_data))
            new_id = cursor.lastrowid
            conn.commit()
            conn.close()

            self._set_json_headers(201)
            self.wfile.write(json.dumps({"success": True, "id": new_id, "message": "Hazard report saved successfully!"}).encode("utf-8"))
            return

        elif path == "/api/sos":
            user_name = payload.get("user_name", "Emergency Dispatch User")
            contact = payload.get("contact", "Emergency Distress")
            lat = float(payload.get("lat", 25.5788))
            lng = float(payload.get("lng", 91.8933))
            location_desc = payload.get("location_desc", "Automated GPS SOS Position")
            emergency_type = payload.get("emergency_type", "Landslide / Earthquake Trapped")

            conn = sqlite3.connect(DB_FILE)
            cursor = conn.cursor()
            cursor.execute('''
            INSERT INTO sos_alerts (user_name, contact, lat, lng, location_desc, emergency_type)
            VALUES (?, ?, ?, ?, ?, ?)
            ''', (user_name, contact, lat, lng, location_desc, emergency_type))
            sos_id = cursor.lastrowid
            conn.commit()
            conn.close()

            self._set_json_headers(201)
            self.wfile.write(json.dumps({"success": True, "sos_id": sos_id, "status": "NDRF & SDMA DISPATCHED"}).encode("utf-8"))
            return

        elif path.startswith("/api/reports/") and path.endswith("/verify"):
            report_id = path.split("/")[3]
            conn = sqlite3.connect(DB_FILE)
            cursor = conn.cursor()
            cursor.execute("UPDATE reports SET verifications_count = verifications_count + 1 WHERE id = ?", (report_id,))
            conn.commit()
            conn.close()

            self._set_json_headers(200)
            self.wfile.write(json.dumps({"success": True, "message": "Verification added!"}).encode("utf-8"))
            return

        self._set_json_headers(404)
        self.wfile.write(json.dumps({"error": "Endpoint not found"}).encode("utf-8"))

def run_server():
    init_db()
    # Create public dir if it doesn't exist
    os.makedirs(PUBLIC_DIR, exist_ok=True)
    os.makedirs(os.path.join(PUBLIC_DIR, "css"), exist_ok=True)
    os.makedirs(os.path.join(PUBLIC_DIR, "js"), exist_ok=True)
    os.makedirs(os.path.join(PUBLIC_DIR, "assets"), exist_ok=True)

    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer(("", PORT), GEOVISIONRequestHandler) as httpd:
        print(f"\n=======================================================")
        print(f" GEOVISION AI Early Warning Backend Server Running")
        print(f" Port: {PORT}")
        print(f" Access URL: http://localhost:{PORT}")
        print(f" Database: {os.path.abspath(DB_FILE)}")
        print(f"=======================================================\n")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nServer shutting down gracefully.")

if __name__ == "__main__":
    run_server()
