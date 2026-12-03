const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { analyzeRoadImage, computePriorityScore } = require('../services/aiAnalyzer');

const DAMAGE_TYPE_TO_LABEL = {
  'Potholes': 'Deep Pothole',
  'Alligator Cracking': 'Alligator Cracking',
  'Longitudinal & Transverse Cracks': 'Longitudinal Crack',
  'Edge Erosion & Rutting': 'Edge Erosion',
  'Drainage & Manhole Subsidence': 'Drainage Subsidence',
};

const ALL_DAMAGE_TYPES = [
  'Potholes',
  'Alligator Cracking',
  'Longitudinal & Transverse Cracks',
  'Edge Erosion & Rutting',
  'Drainage & Manhole Subsidence',
];

function getSettingsMap(db) {
  const rows = db.prepare('SELECT key, value FROM settings').all();
  const map = {};
  for (const row of rows) {
    try {
      map[row.key] = JSON.parse(row.value);
    } catch {
      map[row.key] = row.value;
    }
  }
  return map;
}

function generateReportId(db) {
  const rows = db.prepare("SELECT id FROM reports WHERE id LIKE 'RM-JM-%'").all();
  let maxNum = 4092;
  for (const r of rows) {
    const num = parseInt(r.id.replace('RM-JM-', ''), 10);
    if (!Number.isNaN(num) && num > maxNum) maxNum = num;
  }
  return `RM-JM-${maxNum + 1}`;
}

function generateWorkOrderId(db) {
  const rows = db.prepare("SELECT id FROM work_orders WHERE id LIKE 'WO-JM-%'").all();
  let maxNum = 204;
  for (const r of rows) {
    const num = parseInt(r.id.replace('WO-JM-', ''), 10);
    if (!Number.isNaN(num) && num > maxNum) maxNum = num;
  }
  return `WO-JM-${maxNum + 1}`;
}

function formatReportRow(row) {
  if (!row) return null;
  let boundingBoxes = [];
  try {
    boundingBoxes = JSON.parse(row.bbox_json || '[]');
  } catch {
    boundingBoxes = [];
  }
  return {
    ...row,
    boundingBoxes,
  };
}

function createApiRouter(db, uploadsDir) {
  const router = express.Router();

  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadsDir),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '.jpg').replace(/[^a-zA-Z0-9.]/g, '') || '.jpg';
      cb(null, `road-${Date.now()}-${Math.floor(Math.random() * 1000)}${ext}`);
    },
  });

  const upload = multer({
    storage,
    limits: { fileSize: 10 * 1024 * 1024 },
  });

  // Health Check
  router.get('/health', (_req, res) => {
    const count = db.prepare('SELECT COUNT(*) AS count FROM reports').get().count;
    res.json({
      status: 'ONLINE',
      service: 'RoadMind Ethiopia Municipal API',
      pilotCity: 'Jimma',
      reportsCount: count,
      timestamp: new Date().toISOString(),
    });
  });

  // Dashboard Overview
  router.get('/dashboard', (_req, res) => {
    const reports = db.prepare('SELECT * FROM reports ORDER BY created_at DESC').all();
    const neighborhoods = db.prepare('SELECT * FROM neighborhoods ORDER BY name ASC').all();
    const inspectors = db.prepare('SELECT * FROM inspectors').all();
    const workOrders = db.prepare('SELECT * FROM work_orders').all();
    const settings = getSettingsMap(db);

    const totalReports = reports.length;
    const aiDetectionsList = reports.filter((r) => r.ai_confidence >= 80);
    const aiDetections = aiDetectionsList.length;
    const avgConfidence = aiDetections
      ? Number((aiDetectionsList.reduce((acc, r) => acc + r.ai_confidence, 0) / aiDetections).toFixed(1))
      : 0;

    const highSeverityCases = reports.filter((r) => r.severity === 'High').length;
    const urgentCrewRequired = reports.filter((r) => r.severity === 'High' && r.status !== 'Repaired' && r.status !== 'In Progress').length;
    const pendingMaintenance = reports.filter((r) => r.status !== 'Repaired').length;
    const scheduledWorkOrders = workOrders.filter((w) => w.status === 'Scheduled' || w.status === 'In Progress').length;
    const repairedLocations = reports.filter((r) => r.status === 'Repaired').length;
    const resolutionRate = totalReports ? Number(((repairedLocations / totalReports) * 100).toFixed(1)) : 0;

    const uniqueReporters = new Set(reports.map((r) => r.reporter_name)).size;
    const activeReporters = uniqueReporters + inspectors.length;

    const damageDistribution = ALL_DAMAGE_TYPES.map((type) => {
      const count = reports.filter((r) => r.damage_type === type).length;
      const percentage = totalReports ? Number(((count / totalReports) * 100).toFixed(1)) : 0;
      return { type, count, percentage };
    });

    const lowCount = reports.filter((r) => r.severity === 'Low').length;
    const medCount = reports.filter((r) => r.severity === 'Medium').length;
    const highCount = highSeverityCases;
    const pct = (c) => (totalReports ? Math.round((c / totalReports) * 100) : 0);

    const severityDistribution = {
      total: totalReports,
      Low: { count: lowCount, percentage: pct(lowCount) },
      Medium: { count: medCount, percentage: pct(medCount) },
      High: { count: highCount, percentage: pct(highCount) },
    };

    const neighborhoodStats = neighborhoods
      .map((n) => {
        const items = reports.filter((r) => r.neighborhood_id === n.id);
        const highRisk = items.filter((r) => r.severity === 'High' && r.status !== 'Repaired').length;
        return {
          ...n,
          totalCases: items.length,
          highRiskCases: highRisk,
          repairedCases: items.filter((r) => r.status === 'Repaired').length,
        };
      })
      .sort((a, b) => b.totalCases - a.totalCases);

    const topPriorities = reports
      .filter((r) => r.status !== 'Repaired')
      .sort((a, b) => b.priority_score - a.priority_score)
      .slice(0, 5)
      .map(formatReportRow);

    const recentReports = reports.slice(0, 10).map(formatReportRow);

    res.json({
      kpis: {
        totalReports,
        aiDetections,
        avgConfidence,
        highSeverityCases,
        urgentCrewRequired,
        pendingMaintenance,
        scheduledThisWeek: scheduledWorkOrders,
        repairedLocations,
        resolutionRate,
        activeReporters,
        inspectorsCount: inspectors.length,
        pendingVerificationCount: reports.filter((r) => r.status === 'Pending Verification').length,
      },
      damageDistribution,
      severityDistribution,
      neighborhoods: neighborhoodStats,
      topPriorities,
      recentReports,
      settings,
    });
  });

  // List Reports with Filters & Search
  router.get('/reports', (req, res) => {
    const { search = '', severity = '', status = '', neighborhood = '', damageType = '', sort = 'newest' } = req.query;
    const conditions = [];
    const params = [];

    if (search.trim()) {
      const q = `%${search.trim().toLowerCase()}%`;
      conditions.push('(LOWER(id) LIKE ? OR LOWER(road_name) LIKE ? OR LOWER(neighborhood_name) LIKE ? OR LOWER(damage_label) LIKE ?)');
      params.push(q, q, q, q);
    }
    if (severity && severity !== 'All') {
      conditions.push('severity = ?');
      params.push(severity);
    }
    if (status && status !== 'All') {
      conditions.push('status = ?');
      params.push(status);
    }
    if (neighborhood && neighborhood !== 'All') {
      conditions.push('(neighborhood_id = ? OR neighborhood_name = ?)');
      params.push(neighborhood, neighborhood);
    }
    if (damageType && damageType !== 'All') {
      conditions.push('damage_type = ?');
      params.push(damageType);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const orderClause =
      sort === 'priority'
        ? 'ORDER BY priority_score DESC, created_at DESC'
        : sort === 'severity'
          ? 'ORDER BY severity_score DESC, created_at DESC'
          : 'ORDER BY created_at DESC';

    const rows = db.prepare(`SELECT * FROM reports ${whereClause} ${orderClause}`).all(...params);
    res.json({
      total: rows.length,
      reports: rows.map(formatReportRow),
    });
  });

  // Export Reports (CSV or JSON)
  router.get('/reports/export', (req, res) => {
    const format = (req.query.format || 'csv').toLowerCase();
    const rows = db.prepare('SELECT * FROM reports ORDER BY priority_score DESC, created_at DESC').all();

    if (format === 'json') {
      res.setHeader('Content-Disposition', 'attachment; filename="roadmind-jimma-reports.json"');
      return res.json(rows.map(formatReportRow));
    }

    const headers = [
      'id', 'road_name', 'neighborhood_name', 'damage_type', 'damage_label',
      'severity', 'severity_score', 'ai_confidence', 'status', 'source',
      'priority_score', 'estimated_area_m2', 'estimated_cost_etb', 'lat', 'lng', 'created_at',
    ];
    const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const csvLines = [
      headers.join(','),
      ...rows.map((r) => headers.map((h) => escapeCsv(r[h])).join(',')),
    ];
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="roadmind-jimma-reports.csv"');
    return res.send(csvLines.join('\n'));
  });

  // Single Report Details
  router.get('/reports/:id', (req, res) => {
    const report = db.prepare('SELECT * FROM reports WHERE id = ?').get(req.params.id);
    if (!report) {
      return res.status(404).json({ error: 'Report not found' });
    }
    const events = db.prepare('SELECT * FROM report_events WHERE report_id = ? ORDER BY created_at ASC, id ASC').all(report.id);
    const workOrders = db.prepare(`
      SELECT wo.*, i.name AS inspector_name, i.initials AS inspector_initials
      FROM work_orders wo
      LEFT JOIN inspectors i ON wo.inspector_id = i.id
      WHERE wo.report_id = ?
      ORDER BY wo.created_at DESC
    `).all(report.id);

    res.json({
      report: formatReportRow(report),
      events,
      workOrders,
    });
  });

  // Create Report
  router.post('/reports', (req, res) => {
    const {
      road_name,
      neighborhood_id = 'hermata-merkato',
      damage_type = 'Potholes',
      damage_label,
      severity = 'Medium',
      severity_score,
      ai_confidence = 91.5,
      status = 'Pending Verification',
      source = 'Inspector',
      traffic_volume = 'Medium',
      estimated_area_m2 = 8.0,
      estimated_cost_etb = 85000,
      lat,
      lng,
      image_url = null,
      boundingBoxes = [],
      notes = '',
      reporter_name = 'Eng. Abebe Tadesse',
      inspector_id = 'insp-1',
    } = req.body;

    if (!road_name || !String(road_name).trim()) {
      return res.status(400).json({ error: 'road_name is required' });
    }

    const neighborhood = db.prepare('SELECT * FROM neighborhoods WHERE id = ?').get(neighborhood_id)
      || db.prepare('SELECT * FROM neighborhoods LIMIT 1').get();

    const settings = getSettingsMap(db);
    const computedSeverityScore = Number(
      severity_score ?? (severity === 'High' ? 88 : severity === 'Medium' ? 65 : 35)
    );
    const priorityScore = computePriorityScore({
      severityScore: computedSeverityScore,
      trafficVolume: traffic_volume,
      citizenReportsCount: 1,
      drainageRiskFactor: Number(settings.drainageRiskFactor ?? 1.15),
      damageType: damage_type,
    });

    const id = generateReportId(db);
    const now = new Date().toISOString();
    const label = damage_label || DAMAGE_TYPE_TO_LABEL[damage_type] || 'Deep Pothole';
    const finalLat = Number(lat ?? (neighborhood.center_lat + (Math.random() - 0.5) * 0.004).toFixed(5));
    const finalLng = Number(lng ?? (neighborhood.center_lng + (Math.random() - 0.5) * 0.004).toFixed(5));
    const boxes = Array.isArray(boundingBoxes) && boundingBoxes.length
      ? boundingBoxes
      : [{ x: 24, y: 36, width: 38, height: 28, label, confidence: Number(ai_confidence) }];

    db.prepare(`
      INSERT INTO reports (
        id, road_name, neighborhood_id, neighborhood_name, damage_type, damage_label,
        severity, severity_score, ai_confidence, status, source, citizen_reports_count,
        traffic_volume, priority_score, estimated_area_m2, estimated_cost_etb,
        lat, lng, image_url, bbox_json, notes, reporter_name, inspector_id,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, String(road_name).trim(), neighborhood.id, neighborhood.name, damage_type, label,
      severity, computedSeverityScore, Number(ai_confidence), status, source, 1,
      traffic_volume, priorityScore, Number(estimated_area_m2), Number(estimated_cost_etb),
      finalLat, finalLng, image_url, JSON.stringify(boxes), notes, reporter_name, inspector_id,
      now, now
    );

    db.prepare(`
      INSERT INTO report_events (report_id, actor, action, details, created_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(id, reporter_name, 'Report Created', `${source} logged ${label} (${severity})`, now);

    const created = db.prepare('SELECT * FROM reports WHERE id = ?').get(id);
    res.status(201).json({ success: true, report: formatReportRow(created) });
  });

  // Update Report (Status / Severity / Inspector / Notes)
  router.patch('/reports/:id', (req, res) => {
    const existing = db.prepare('SELECT * FROM reports WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Report not found' });
    }

    const { status, severity, inspector_id, notes, actor = 'Eng. Abebe Tadesse' } = req.body;
    const nextStatus = status || existing.status;
    const nextSeverity = severity || existing.severity;
    const nextInspector = inspector_id !== undefined ? inspector_id : existing.inspector_id;
    const nextNotes = notes !== undefined ? notes : existing.notes;
    const nextSeverityScore =
      severity && severity !== existing.severity
        ? severity === 'High' ? 88 : severity === 'Medium' ? 65 : 35
        : existing.severity_score;

    const settings = getSettingsMap(db);
    const nextPriority = computePriorityScore({
      severityScore: nextSeverityScore,
      trafficVolume: existing.traffic_volume,
      citizenReportsCount: existing.citizen_reports_count,
      drainageRiskFactor: Number(settings.drainageRiskFactor ?? 1.15),
      damageType: existing.damage_type,
    });

    const now = new Date().toISOString();
    db.prepare(`
      UPDATE reports
      SET status = ?, severity = ?, severity_score = ?, priority_score = ?,
          inspector_id = ?, notes = ?, updated_at = ?
      WHERE id = ?
    `).run(nextStatus, nextSeverity, nextSeverityScore, nextPriority, nextInspector, nextNotes, now, existing.id);

    const changes = [];
    if (nextStatus !== existing.status) changes.push(`Status: ${existing.status} -> ${nextStatus}`);
    if (nextSeverity !== existing.severity) changes.push(`Severity: ${existing.severity} -> ${nextSeverity}`);
    if (nextInspector !== existing.inspector_id) changes.push(`Inspector updated`);

    if (changes.length) {
      db.prepare(`
        INSERT INTO report_events (report_id, actor, action, details, created_at)
        VALUES (?, ?, ?, ?, ?)
      `).run(existing.id, actor, nextStatus !== existing.status ? nextStatus : 'Report Updated', changes.join(' • '), now);
    }

    if (nextStatus === 'Verified' || nextStatus === 'Repaired') {
      if (nextInspector) {
        db.prepare('UPDATE inspectors SET completed_inspections = completed_inspections + 1 WHERE id = ?').run(nextInspector);
      }
    }

    const updated = db.prepare('SELECT * FROM reports WHERE id = ?').get(existing.id);
    res.json({ success: true, report: formatReportRow(updated) });
  });

  // Delete Report
  router.delete('/reports/:id', (req, res) => {
    const existing = db.prepare('SELECT id FROM reports WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Report not found' });
    }
    db.prepare('DELETE FROM reports WHERE id = ?').run(req.params.id);
    res.json({ success: true, deletedId: req.params.id });
  });

  // AI Road Image Detection Endpoint
  router.post('/ai/analyze', upload.single('image'), (req, res) => {
    const { roadName = '', notes = '', trafficVolume = 'High', presetKey = '' } = req.body;
    const settings = getSettingsMap(db);

    let buffer = null;
    let filename = '';
    let imageUrl = null;

    if (req.file) {
      filename = req.file.originalname || req.file.filename;
      imageUrl = `/uploads/${req.file.filename}`;
      try {
        buffer = fs.readFileSync(req.file.path);
      } catch {
        buffer = null;
      }
    }

    const analysis = analyzeRoadImage({
      buffer,
      filename,
      notes,
      roadName,
      trafficVolume,
      presetKey,
      settings,
    });

    res.json({
      success: true,
      imageUrl,
      analysis,
    });
  });

  // Citizen Mobile App Submission Endpoint (Runs AI triage + saves report)
  router.post('/citizen/reports', upload.single('image'), (req, res) => {
    const {
      road_name,
      neighborhood_id = 'hermata-merkato',
      notes = '',
      reporter_name = 'Jimma Resident',
      lat,
      lng,
      presetKey = '',
    } = req.body;

    if (!road_name || !String(road_name).trim()) {
      return res.status(400).json({ error: 'Road location or landmark is required' });
    }

    const settings = getSettingsMap(db);
    let buffer = null;
    let filename = '';
    let imageUrl = null;

    if (req.file) {
      filename = req.file.originalname || req.file.filename;
      imageUrl = `/uploads/${req.file.filename}`;
      try {
        buffer = fs.readFileSync(req.file.path);
      } catch {
        buffer = null;
      }
    }

    const analysis = analyzeRoadImage({
      buffer,
      filename,
      notes,
      roadName: road_name,
      trafficVolume: 'High',
      presetKey,
      settings,
    });

    const neighborhood = db.prepare('SELECT * FROM neighborhoods WHERE id = ?').get(neighborhood_id)
      || db.prepare('SELECT * FROM neighborhoods LIMIT 1').get();

    const id = generateReportId(db);
    const now = new Date().toISOString();
    const finalLat = Number(lat || (neighborhood.center_lat + (Math.random() - 0.5) * 0.004).toFixed(5));
    const finalLng = Number(lng || (neighborhood.center_lng + (Math.random() - 0.5) * 0.004).toFixed(5));
    const autoVerified = analysis.aiConfidence >= Number(settings.aiAutoVerifyThreshold ?? 96);
    const initialStatus = autoVerified ? 'Verified' : 'Pending Verification';

    db.prepare(`
      INSERT INTO reports (
        id, road_name, neighborhood_id, neighborhood_name, damage_type, damage_label,
        severity, severity_score, ai_confidence, status, source, citizen_reports_count,
        traffic_volume, priority_score, estimated_area_m2, estimated_cost_etb,
        lat, lng, image_url, bbox_json, notes, reporter_name, inspector_id,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, String(road_name).trim(), neighborhood.id, neighborhood.name,
      analysis.damageType, analysis.damageLabel, analysis.severity, analysis.severityScore,
      analysis.aiConfidence, initialStatus, 'Citizen App', 1, 'High',
      analysis.priorityScore, analysis.estimatedAreaM2, analysis.estimatedCostEtb,
      finalLat, finalLng, imageUrl, JSON.stringify(analysis.boundingBoxes),
      notes || analysis.recommendation, reporter_name, 'insp-1', now, now
    );

    db.prepare(`
      INSERT INTO report_events (report_id, actor, action, details, created_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(id, reporter_name, 'Citizen App Submission', `AI triaged as ${analysis.damageLabel} (${analysis.severity}, ${analysis.aiConfidence}%)`, now);

    const created = db.prepare('SELECT * FROM reports WHERE id = ?').get(id);
    res.status(201).json({
      success: true,
      trackingId: id,
      report: formatReportRow(created),
      analysis,
    });
  });

  // Citizen Report Tracking Lookup
  router.get('/citizen/reports/:id', (req, res) => {
    const report = db.prepare('SELECT * FROM reports WHERE UPPER(id) = UPPER(?)').get(req.params.id.trim());
    if (!report) {
      return res.status(404).json({ error: 'Tracking ID not found' });
    }
    const events = db.prepare('SELECT * FROM report_events WHERE report_id = ? ORDER BY created_at ASC').all(report.id);
    res.json({ report: formatReportRow(report), events });
  });

  // Work Orders & Maintenance Dispatch
  router.get('/work-orders', (_req, res) => {
    const workOrders = db.prepare(`
      SELECT wo.*, r.road_name, r.neighborhood_name, r.damage_label, r.severity, r.priority_score,
             i.name AS inspector_name, i.initials AS inspector_initials
      FROM work_orders wo
      JOIN reports r ON wo.report_id = r.id
      LEFT JOIN inspectors i ON wo.inspector_id = i.id
      ORDER BY wo.created_at DESC
    `).all();
    res.json({ workOrders });
  });

  router.post('/work-orders', (req, res) => {
    const {
      report_id,
      inspector_id = 'insp-1',
      crew_name = 'Alpha Asphalt Unit A',
      scheduled_date,
      budget_etb,
      priority_level = 'Urgent',
      notes = '',
    } = req.body;

    const report = db.prepare('SELECT * FROM reports WHERE id = ?').get(report_id);
    if (!report) {
      return res.status(404).json({ error: 'Target report not found' });
    }

    const id = generateWorkOrderId(db);
    const now = new Date().toISOString();
    const sched = scheduled_date || now.slice(0, 10);
    const finalBudget = Number(budget_etb || report.estimated_cost_etb || 120000);

    db.prepare(`
      INSERT INTO work_orders (id, report_id, inspector_id, crew_name, scheduled_date, budget_etb, priority_level, status, notes, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'Scheduled', ?, ?)
    `).run(id, report.id, inspector_id, crew_name, sched, finalBudget, priority_level, notes, now);

    db.prepare(`
      UPDATE reports SET status = 'Crew Assigned', inspector_id = ?, updated_at = ? WHERE id = ?
    `).run(inspector_id, now, report.id);

    db.prepare(`UPDATE inspectors SET status = 'On Dispatch' WHERE id = ?`).run(inspector_id);

    db.prepare(`
      INSERT INTO report_events (report_id, actor, action, details, created_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(report.id, 'Eng. Abebe Tadesse', 'Work Order Dispatched', `${id} assigned to ${crew_name} for ${sched} (${finalBudget.toLocaleString()} ETB)`, now);

    const created = db.prepare('SELECT * FROM work_orders WHERE id = ?').get(id);
    res.status(201).json({ success: true, workOrder: created });
  });

  router.patch('/work-orders/:id', (req, res) => {
    const wo = db.prepare('SELECT * FROM work_orders WHERE id = ?').get(req.params.id);
    if (!wo) {
      return res.status(404).json({ error: 'Work order not found' });
    }
    const { status } = req.body;
    const now = new Date().toISOString();
    db.prepare('UPDATE work_orders SET status = ? WHERE id = ?').run(status, wo.id);

    if (status === 'In Progress') {
      db.prepare("UPDATE reports SET status = 'In Progress', updated_at = ? WHERE id = ?").run(now, wo.report_id);
    } else if (status === 'Completed') {
      db.prepare("UPDATE reports SET status = 'Repaired', updated_at = ? WHERE id = ?").run(now, wo.report_id);
      db.prepare("UPDATE inspectors SET status = 'Active Field', completed_inspections = completed_inspections + 1 WHERE id = ?").run(wo.inspector_id);
    }

    db.prepare(`
      INSERT INTO report_events (report_id, actor, action, details, created_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(wo.report_id, wo.crew_name, `Work Order ${status}`, `${wo.id} marked ${status}`, now);

    res.json({ success: true, workOrder: db.prepare('SELECT * FROM work_orders WHERE id = ?').get(wo.id) });
  });

  // Inspectors
  router.get('/inspectors', (_req, res) => {
    const inspectors = db.prepare('SELECT * FROM inspectors ORDER BY completed_inspections DESC').all();
    const reports = db.prepare('SELECT id, inspector_id, status, severity FROM reports').all();

    const enriched = inspectors.map((ins) => {
      const assigned = reports.filter((r) => r.inspector_id === ins.id && r.status !== 'Repaired');
      return {
        ...ins,
        activeAssignments: assigned.length,
        urgentAssignments: assigned.filter((r) => r.severity === 'High').length,
      };
    });

    res.json({ inspectors: enriched });
  });

  // Analytics & Cost Intelligence
  router.get('/analytics', (_req, res) => {
    const reports = db.prepare('SELECT * FROM reports').all();
    const workOrders = db.prepare('SELECT * FROM work_orders').all();
    const neighborhoods = db.prepare('SELECT * FROM neighborhoods').all();

    const totalEstimatedBudgetEtb = reports
      .filter((r) => r.status !== 'Repaired')
      .reduce((sum, r) => sum + r.estimated_cost_etb, 0);

    const allocatedWorkOrderBudgetEtb = workOrders
      .filter((w) => w.status !== 'Completed')
      .reduce((sum, w) => sum + w.budget_etb, 0);

    const totalDamagedAreaM2 = Number(
      reports.filter((r) => r.status !== 'Repaired').reduce((sum, r) => sum + r.estimated_area_m2, 0).toFixed(1)
    );

    const byNeighborhood = neighborhoods.map((n) => {
      const items = reports.filter((r) => r.neighborhood_id === n.id);
      return {
        id: n.id,
        name: n.name,
        total: items.length,
        high: items.filter((r) => r.severity === 'High').length,
        medium: items.filter((r) => r.severity === 'Medium').length,
        low: items.filter((r) => r.severity === 'Low').length,
        repaired: items.filter((r) => r.status === 'Repaired').length,
        estimatedCostEtb: items.filter((r) => r.status !== 'Repaired').reduce((s, r) => s + r.estimated_cost_etb, 0),
      };
    });

    const weeklySeries = [
      { week: 'W1', detected: 12, repaired: 7 },
      { week: 'W2', detected: 15, repaired: 9 },
      { week: 'W3', detected: 11, repaired: 10 },
      { week: 'W4', detected: reports.length > 35 ? 14 : 9, repaired: reports.filter((r) => r.status === 'Repaired').length },
    ];

    res.json({
      totalEstimatedBudgetEtb,
      allocatedWorkOrderBudgetEtb,
      totalDamagedAreaM2,
      byNeighborhood,
      weeklySeries,
    });
  });

  // Settings
  router.get('/settings', (_req, res) => {
    res.json({ settings: getSettingsMap(db) });
  });

  router.put('/settings', (req, res) => {
    const updates = req.body || {};
    const upsert = db.prepare(`
      INSERT INTO settings (key, value) VALUES (?, ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value
    `);

    for (const [k, v] of Object.entries(updates)) {
      upsert.run(k, JSON.stringify(v));
    }

    // Recompute severities & priorities if thresholds changed
    const settings = getSettingsMap(db);
    const highT = Number(settings.highSeverityThreshold ?? 80);
    const medT = Number(settings.mediumSeverityThreshold ?? 50);
    const drainageFactor = Number(settings.drainageRiskFactor ?? 1.15);

    const allReports = db.prepare('SELECT * FROM reports').all();
    const updateStmt = db.prepare('UPDATE reports SET severity = ?, priority_score = ? WHERE id = ?');
    for (const r of allReports) {
      const nextSeverity = r.severity_score >= highT ? 'High' : r.severity_score >= medT ? 'Medium' : 'Low';
      const nextPriority = computePriorityScore({
        severityScore: r.severity_score,
        trafficVolume: r.traffic_volume,
        citizenReportsCount: r.citizen_reports_count,
        drainageRiskFactor: drainageFactor,
        damageType: r.damage_type,
      });
      updateStmt.run(nextSeverity, nextPriority, r.id);
    }

    res.json({ success: true, settings });
  });

  return router;
}

module.exports = { createApiRouter };
