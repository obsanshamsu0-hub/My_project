const path = require('path');
const fs = require('fs');
const { DatabaseSync } = require('node:sqlite');

const DATA_DIR = path.join(__dirname, '..', '..', 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

let dbInstance = null;

function createDatabase(dbPath = path.join(DATA_DIR, 'roadmind.sqlite')) {
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS neighborhoods (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      corridor_type TEXT NOT NULL,
      center_lat REAL NOT NULL,
      center_lng REAL NOT NULL
    );

    CREATE TABLE IF NOT EXISTS inspectors (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      initials TEXT NOT NULL,
      phone TEXT NOT NULL,
      assigned_kebele TEXT NOT NULL,
      status TEXT NOT NULL,
      completed_inspections INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS reports (
      id TEXT PRIMARY KEY,
      road_name TEXT NOT NULL,
      neighborhood_id TEXT NOT NULL,
      neighborhood_name TEXT NOT NULL,
      damage_type TEXT NOT NULL,
      damage_label TEXT NOT NULL,
      severity TEXT NOT NULL CHECK(severity IN ('High', 'Medium', 'Low')),
      severity_score REAL NOT NULL,
      ai_confidence REAL NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('Pending Verification', 'Verified', 'Crew Assigned', 'In Progress', 'Repaired')),
      source TEXT NOT NULL,
      citizen_reports_count INTEGER NOT NULL DEFAULT 1,
      traffic_volume TEXT NOT NULL CHECK(traffic_volume IN ('High', 'Medium', 'Low')),
      priority_score INTEGER NOT NULL,
      estimated_area_m2 REAL NOT NULL,
      estimated_cost_etb INTEGER NOT NULL,
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      image_url TEXT,
      bbox_json TEXT NOT NULL,
      notes TEXT,
      reporter_name TEXT NOT NULL,
      inspector_id TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS work_orders (
      id TEXT PRIMARY KEY,
      report_id TEXT NOT NULL,
      inspector_id TEXT NOT NULL,
      crew_name TEXT NOT NULL,
      scheduled_date TEXT NOT NULL,
      budget_etb INTEGER NOT NULL,
      priority_level TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('Scheduled', 'In Progress', 'Completed')),
      notes TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (report_id) REFERENCES reports(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS report_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      report_id TEXT NOT NULL,
      actor TEXT NOT NULL,
      action TEXT NOT NULL,
      details TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (report_id) REFERENCES reports(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  return db;
}

function getDb() {
  if (!dbInstance) {
    dbInstance = createDatabase();
  }
  return dbInstance;
}

module.exports = {
  createDatabase,
  getDb,
};
