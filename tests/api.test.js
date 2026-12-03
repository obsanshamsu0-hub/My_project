const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const { PassThrough } = require('node:stream');
const { createApp } = require('../server');

let app;
let db;
let tempDir;

function invokeApp(method, urlPath, { headers = {}, body = null } = {}) {
  return new Promise((resolve, reject) => {
    const socket = new PassThrough();
    socket.resume();
    const req = new http.IncomingMessage(socket);
    req.method = method.toUpperCase();
    req.url = urlPath;
    req.headers = { host: 'localhost', ...headers };

    let payloadBuf = null;
    if (body !== null && body !== undefined) {
      if (Buffer.isBuffer(body)) {
        payloadBuf = body;
      } else if (typeof body === 'object') {
        payloadBuf = Buffer.from(JSON.stringify(body), 'utf8');
        if (!req.headers['content-type']) {
          req.headers['content-type'] = 'application/json';
        }
      } else {
        payloadBuf = Buffer.from(String(body), 'utf8');
      }
      req.headers['content-length'] = String(payloadBuf.length);
    }

    const res = new http.ServerResponse(req);
    const chunks = [];

    res.write = (chunk, encoding, cb) => {
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, encoding));
      if (typeof encoding === 'function') encoding();
      else if (typeof cb === 'function') cb();
      return true;
    };

    res.end = (chunk, encoding, cb) => {
      if (typeof chunk === 'function') {
        cb = chunk;
        chunk = null;
      }
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, encoding));
      if (typeof encoding === 'function') encoding();
      else if (typeof cb === 'function') cb();

      const text = Buffer.concat(chunks).toString('utf8');
      let json = null;
      try {
        json = JSON.parse(text);
      } catch {
        json = null;
      }
      resolve({ status: res.statusCode, headers: res.getHeaders(), text, json });
      return res;
    };

    app.handle(req, res, (err) => {
      if (err) reject(err);
    });

    if (payloadBuf) {
      req.push(payloadBuf);
    }
    req.push(null);
  });
}

test.before(() => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'roadmind-test-'));
  const dbPath = path.join(tempDir, 'test.sqlite');
  const uploadsDir = path.join(tempDir, 'uploads');
  ({ app, db } = createApp({ dbPath, uploadsDir }));
});

test.after(() => {
  if (db) {
    db.close();
  }
  if (tempDir && fs.existsSync(tempDir)) {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('GET /api/health returns ONLINE and seeded report count', async () => {
  const res = await invokeApp('GET', '/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.json.status, 'ONLINE');
  assert.equal(res.json.pilotCity, 'Jimma');
  assert.ok(res.json.reportsCount >= 42);
});

test('GET /api/dashboard returns KPIs, distributions, neighborhoods, and priorities', async () => {
  const res = await invokeApp('GET', '/api/dashboard');
  assert.equal(res.status, 200);
  const data = res.json;
  assert.ok(data.kpis.totalReports >= 42);
  assert.equal(data.damageDistribution.length, 5);
  assert.ok(data.neighborhoods.some((n) => n.name === 'Hermata Merkato'));
  assert.ok(data.topPriorities.length >= 3);
  assert.ok(data.recentReports.length >= 5);
});

test('POST /api/ai/analyze classifies road damage and generates bounding boxes', async () => {
  const res = await invokeApp('POST', '/api/ai/analyze', {
    body: {
      roadName: 'Jimma–Agaro Hwy Km 4.0',
      trafficVolume: 'High',
      notes: 'Deep pothole near bus stop',
      presetKey: 'pothole',
    },
  });
  assert.equal(res.status, 200);
  assert.equal(res.json.success, true);
  assert.equal(res.json.analysis.damageType, 'Potholes');
  assert.equal(res.json.analysis.severity, 'High');
  assert.ok(res.json.analysis.boundingBoxes.length >= 1);
  assert.ok(res.json.analysis.recommendationLocalized.en);
  assert.ok(res.json.analysis.recommendationLocalized.am);
  assert.ok(res.json.analysis.recommendationLocalized.om);
});

test('Full report lifecycle: Citizen submit -> Verify -> Dispatch Work Order -> Complete Repair', async () => {
  // 1. Citizen submission
  const citRes = await invokeApp('POST', '/api/citizen/reports', {
    body: {
      road_name: 'Awetu Park Crossing',
      neighborhood_id: 'hermata-merkato',
      reporter_name: 'Chala K.',
      notes: 'Blocked drainage culvert causing subsidence',
      presetKey: 'drainage',
    },
  });
  assert.equal(citRes.status, 201);
  const reportId = citRes.json.trackingId;
  assert.ok(reportId.startsWith('RM-JM-'));

  // 2. Verify report
  const patchRes = await invokeApp('PATCH', `/api/reports/${reportId}`, {
    body: { status: 'Verified' },
  });
  assert.equal(patchRes.status, 200);
  assert.equal(patchRes.json.report.status, 'Verified');

  // 3. Dispatch work order
  const woRes = await invokeApp('POST', '/api/work-orders', {
    body: {
      report_id: reportId,
      inspector_id: 'insp-1',
      crew_name: 'Bridge & Drainage Unit',
      scheduled_date: '2026-12-03',
      budget_etb: 145000,
      priority_level: 'Urgent',
    },
  });
  assert.equal(woRes.status, 201);
  const woId = woRes.json.workOrder.id;

  const getRepRes = await invokeApp('GET', `/api/reports/${reportId}`);
  assert.equal(getRepRes.json.report.status, 'Crew Assigned');

  // 4. Complete work order -> marks report Repaired
  const compRes = await invokeApp('PATCH', `/api/work-orders/${woId}`, {
    body: { status: 'Completed' },
  });
  assert.equal(compRes.status, 200);

  const finalRepRes = await invokeApp('GET', `/api/reports/${reportId}`);
  assert.equal(finalRepRes.json.report.status, 'Repaired');
});

test('GET /api/reports/export?format=csv returns CSV attachment', async () => {
  const res = await invokeApp('GET', '/api/reports/export?format=csv');
  assert.equal(res.status, 200);
  assert.ok(res.text.includes('RM-JM-4092'));
  assert.ok(res.text.includes('Hermata Merkato'));
});

test('PUT /api/settings updates thresholds, language, and recalculates severities', async () => {
  const res = await invokeApp('PUT', '/api/settings', {
    body: {
      activeCity: 'Jimma (Pilot)',
      language: 'om',
      highSeverityThreshold: 82,
      mediumSeverityThreshold: 50,
      drainageRiskFactor: 1.3,
    },
  });
  assert.equal(res.status, 200);
  assert.equal(res.json.settings.language, 'om');
  assert.equal(res.json.settings.highSeverityThreshold, 82);
  assert.equal(res.json.settings.drainageRiskFactor, 1.3);
});

test('GET / serves the RoadMind Ethiopia frontend HTML', async () => {
  const res = await invokeApp('GET', '/');
  assert.equal(res.status, 200);
  assert.ok(res.text.includes('Municipal Admin Dashboard — RoadMind Ethiopia'));
  assert.ok(res.text.includes('Municipal Infrastructure Command'));
});

test('GET /api/analytics and /api/inspectors return structured intelligence', async () => {
  const [analyticsRes, inspectorsRes] = await Promise.all([
    invokeApp('GET', '/api/analytics'),
    invokeApp('GET', '/api/inspectors'),
  ]);
  assert.equal(analyticsRes.status, 200);
  assert.ok(analyticsRes.json.totalEstimatedBudgetEtb > 0);
  assert.equal(analyticsRes.json.byNeighborhood.length, 5);

  assert.equal(inspectorsRes.status, 200);
  assert.ok(inspectorsRes.json.inspectors.length >= 6);
});

test('POST /api/reports, filter search, and DELETE /api/reports/:id', async () => {
  const createRes = await invokeApp('POST', '/api/reports', {
    body: {
      road_name: 'Jiren Test Bypass Km 1.2',
      neighborhood_id: 'jiren-kebele',
      damage_type: 'Potholes',
      severity: 'High',
      traffic_volume: 'High',
    },
  });
  assert.equal(createRes.status, 201);
  const id = createRes.json.report.id;

  const filterRes = await invokeApp('GET', '/api/reports?search=Jiren%20Test%20Bypass&severity=High');
  assert.equal(filterRes.status, 200);
  assert.ok(filterRes.json.reports.some((r) => r.id === id));

  const delRes = await invokeApp('DELETE', `/api/reports/${id}`);
  assert.equal(delRes.status, 200);
  assert.equal(delRes.json.deletedId, id);
});
