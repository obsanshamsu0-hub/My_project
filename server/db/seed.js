function seedDatabase(db) {
  const existingCount = db.prepare('SELECT COUNT(*) AS count FROM reports').get().count;
  if (existingCount > 0) {
    return;
  }

  const neighborhoods = [
    {
      id: 'hermata-merkato',
      name: 'Hermata Merkato',
      description: 'Commercial transit hub',
      corridor_type: 'Arterial Commercial',
      center_lat: 7.6742,
      center_lng: 36.8344,
    },
    {
      id: 'bosa-addis-ketema',
      name: 'Bosa Addis Ketema',
      description: 'University corridor',
      corridor_type: 'Institutional Arterial',
      center_lat: 7.6815,
      center_lng: 36.8512,
    },
    {
      id: 'mendera-kochi',
      name: 'Mendera Kochi',
      description: 'Heavy freight route',
      corridor_type: 'Freight & Bypass',
      center_lat: 7.6658,
      center_lng: 36.8428,
    },
    {
      id: 'jiren-kebele',
      name: 'Jiren Kebele',
      description: 'Hillside drainage stress',
      corridor_type: 'Hillside Collector',
      center_lat: 7.6892,
      center_lng: 36.8601,
    },
    {
      id: 'ginjo-guduru',
      name: 'Ginjo Guduru',
      description: 'Residential & school feeder',
      corridor_type: 'Urban Secondary',
      center_lat: 7.6788,
      center_lng: 36.8265,
    },
  ];

  const insertNeighborhood = db.prepare(`
    INSERT INTO neighborhoods (id, name, description, corridor_type, center_lat, center_lng)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  for (const n of neighborhoods) {
    insertNeighborhood.run(n.id, n.name, n.description, n.corridor_type, n.center_lat, n.center_lng);
  }

  const inspectors = [
    {
      id: 'insp-1',
      name: 'Eng. Abebe Tadesse',
      role: 'Chief Municipal Road Engineer',
      initials: 'AT',
      phone: '+251 91 712 4401',
      assigned_kebele: 'Hermata Merkato',
      status: 'Active Field',
      completed_inspections: 48,
    },
    {
      id: 'insp-2',
      name: 'Eng. Tigist Bekele',
      role: 'Pavement & Structural Inspector',
      initials: 'TB',
      phone: '+251 91 785 2219',
      assigned_kebele: 'Bosa Addis Ketema',
      status: 'On Dispatch',
      completed_inspections: 39,
    },
    {
      id: 'insp-3',
      name: 'Eng. Dawit Megersa',
      role: 'Drainage & Hydrology Specialist',
      initials: 'DM',
      phone: '+251 92 204 8810',
      assigned_kebele: 'Jiren Kebele',
      status: 'Active Field',
      completed_inspections: 34,
    },
    {
      id: 'insp-4',
      name: 'Eng. Chaltu Gemechu',
      role: 'Field AI Verification Officer',
      initials: 'CG',
      phone: '+251 91 334 9072',
      assigned_kebele: 'Mendera Kochi',
      status: 'Available',
      completed_inspections: 42,
    },
    {
      id: 'insp-5',
      name: 'Eng. Yosef Alemayehu',
      role: 'Asphalt Rehabilitation Lead',
      initials: 'YA',
      phone: '+251 91 552 1094',
      assigned_kebele: 'Ginjo Guduru',
      status: 'On Dispatch',
      completed_inspections: 29,
    },
    {
      id: 'insp-6',
      name: 'Eng. Hana Girma',
      role: 'GIS & Corridor Survey Lead',
      initials: 'HG',
      phone: '+251 91 640 7731',
      assigned_kebele: 'Hermata Merkato',
      status: 'Available',
      completed_inspections: 31,
    },
  ];

  const insertInspector = db.prepare(`
    INSERT INTO inspectors (id, name, role, initials, phone, assigned_kebele, status, completed_inspections)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const ins of inspectors) {
    insertInspector.run(
      ins.id,
      ins.name,
      ins.role,
      ins.initials,
      ins.phone,
      ins.assigned_kebele,
      ins.status,
      ins.completed_inspections
    );
  }

  const DAMAGE_MAP = {
    'Deep Pothole': 'Potholes',
    'Pothole Cluster': 'Potholes',
    'Alligator Cracking': 'Alligator Cracking',
    'Longitudinal Crack': 'Longitudinal & Transverse Cracks',
    'Transverse Crack': 'Longitudinal & Transverse Cracks',
    'Edge Erosion': 'Edge Erosion & Rutting',
    'Wheel-Track Rutting': 'Edge Erosion & Rutting',
    'Drainage Subsidence': 'Drainage & Manhole Subsidence',
    'Manhole Collapse': 'Drainage & Manhole Subsidence',
  };

  const NEIGHBORHOOD_META = Object.fromEntries(neighborhoods.map((n) => [n.id, n]));

  const seedReports = [
    ['RM-JM-4092', 'Jimma–Agaro Hwy Km 2.4', 'hermata-merkato', 'Deep Pothole', 'High', 94.5, 96.4, 'Crew Assigned', 'AI Camera', 19, 'High', 96, 14.8, 185000, 7.6748, 36.8339, 'Deep cratering near heavy minibus stop; urgent cold-mix patching required.', 'Dashcam Unit #04', 'insp-1'],
    ['RM-JM-4091', 'University Main Gate Rd', 'bosa-addis-ketema', 'Alligator Cracking', 'Medium', 67.2, 91.8, 'Pending Verification', 'Citizen App', 8, 'High', 78, 22.0, 142000, 7.6819, 36.8518, 'Interconnected fatigue cracking across inbound lane near Jimma University gate.', 'Bekele K. (Resident)', 'insp-2'],
    ['RM-JM-4090', 'Hermata Merkato Bus Terminal Approach', 'hermata-merkato', 'Alligator Cracking', 'High', 90.2, 94.1, 'Verified', 'AI Camera', 14, 'High', 91, 31.5, 265000, 7.6736, 36.8351, 'Severe surface fatigue under axle loads at main terminal entry.', 'Mobile Patrol Cam #02', 'insp-1'],
    ['RM-JM-4089', 'Bosa Addis Ketema — Hospital Junction', 'bosa-addis-ketema', 'Drainage Subsidence', 'Medium', 74.0, 89.8, 'Pending Verification', 'Citizen App', 11, 'High', 84, 9.6, 128000, 7.6803, 36.8495, 'Stormwater culvert settlement creating standing runoff pool.', 'Dr. Meron S.', 'insp-2'],
    ['RM-JM-4088', 'Ginjo Guduru Secondary St', 'ginjo-guduru', 'Longitudinal Crack', 'Low', 34.0, 88.5, 'Repaired', 'Inspector', 3, 'Low', 38, 6.2, 24000, 7.6791, 36.8262, 'Crack sealing completed using bitumen emulsion.', 'Eng. Yosef Alemayehu', 'insp-5'],
    ['RM-JM-4087', 'Mendera Kochi Freight Weighbridge Rd', 'mendera-kochi', 'Deep Pothole', 'High', 89.0, 95.2, 'Crew Assigned', 'AI Camera', 12, 'High', 89, 11.4, 160000, 7.6651, 36.8435, 'Heavy coffee truck axle damage along eastbound shoulder.', 'Dashcam Unit #01', 'insp-4'],
    ['RM-JM-4086', 'Abba Jifar Palace Access Ave', 'jiren-kebele', 'Edge Erosion', 'Medium', 64.5, 87.6, 'Verified', 'Inspector', 5, 'Medium', 71, 18.0, 96000, 7.6904, 36.8615, 'Hillside runoff undermining unkerbed asphalt edge.', 'Eng. Dawit Megersa', 'insp-3'],
    ['RM-JM-4085', 'Merkato Spice Market Spine', 'hermata-merkato', 'Pothole Cluster', 'High', 87.4, 93.7, 'In Progress', 'Citizen App', 16, 'High', 88, 13.2, 152000, 7.6745, 36.8348, 'Three adjacent potholes obstructing bajajs and delivery vans.', 'Feyisa T.', 'insp-1'],
    ['RM-JM-4084', 'Kochi Coffee Warehouse Connector', 'mendera-kochi', 'Wheel-Track Rutting', 'High', 85.0, 92.4, 'Pending Verification', 'AI Camera', 9, 'High', 86, 28.0, 210000, 7.6664, 36.8419, 'Deep rutting from laden freight trailers; pooling risk.', 'Dashcam Unit #03', 'insp-4'],
    ['RM-JM-4083', 'Jimma Stadium Perimeter Loop', 'bosa-addis-ketema', 'Longitudinal Crack', 'Low', 29.5, 90.1, 'Repaired', 'AI Camera', 2, 'Medium', 34, 8.4, 28000, 7.6828, 36.8479, 'Preventive crack sealing completed ahead of rainy season.', 'Dashcam Unit #02', 'insp-2'],
    ['RM-JM-4082', 'Awetu River Bridge West Approach', 'hermata-merkato', 'Drainage Subsidence', 'High', 86.2, 94.8, 'Crew Assigned', 'Inspector', 15, 'High', 90, 10.5, 195000, 7.6721, 36.8374, 'Bridge approach apron settlement; sub-base washout detected.', 'Eng. Abebe Tadesse', 'insp-1'],
    ['RM-JM-4081', 'Jiren Hillside Switchback Km 1.1', 'jiren-kebele', 'Edge Erosion', 'Medium', 61.0, 86.4, 'Pending Verification', 'Citizen App', 6, 'Low', 63, 15.2, 82000, 7.6881, 36.8588, 'Shoulder gravel loss encroaching onto carriageway.', 'Sora B.', 'insp-3'],
    ['RM-JM-4080', 'Ginjo Primary School Crosswalk', 'ginjo-guduru', 'Deep Pothole', 'Medium', 69.8, 92.1, 'Verified', 'Citizen App', 10, 'Medium', 76, 4.9, 54000, 7.6780, 36.8278, 'Pothole near pedestrian crossing; hazard during school hours.', 'Kebede M.', 'insp-5'],
    ['RM-JM-4079', 'Bosa Kitto Airport Link Rd', 'bosa-addis-ketema', 'Transverse Crack', 'Low', 36.4, 89.2, 'Repaired', 'AI Camera', 2, 'Medium', 35, 7.0, 26000, 7.6762, 36.8490, 'Thermal transverse joints sealed.', 'Dashcam Unit #04', 'insp-2'],
    ['RM-JM-4078', 'Merkato Old Post Office Roundabout', 'hermata-merkato', 'Alligator Cracking', 'High', 84.3, 93.0, 'In Progress', 'AI Camera', 13, 'High', 85, 24.5, 230000, 7.6754, 36.8330, 'Circular pavement failure under turning buses.', 'Dashcam Unit #01', 'insp-6'],
    ['RM-JM-4077', 'Mendera Kochi Fuel Depot Lane', 'mendera-kochi', 'Pothole Cluster', 'Medium', 66.0, 91.5, 'Crew Assigned', 'Inspector', 7, 'High', 74, 10.2, 110000, 7.6642, 36.8448, 'Clustered base depressions near fuel depot exit.', 'Eng. Chaltu Gemechu', 'insp-4'],
    ['RM-JM-4076', 'Jiren Spring Reservoir Access', 'jiren-kebele', 'Drainage Subsidence', 'Medium', 59.5, 88.0, 'Pending Verification', 'Citizen App', 4, 'Low', 58, 7.8, 74000, 7.6911, 36.8576, 'Blocked side ditch causing sub-base softening.', 'Tadesse G.', 'insp-3'],
    ['RM-JM-4075', 'Ginjo Health Center Frontage', 'ginjo-guduru', 'Longitudinal Crack', 'Low', 28.0, 90.4, 'Repaired', 'Inspector', 2, 'Low', 29, 5.5, 19000, 7.6799, 36.8251, 'Minor surface sealing finished.', 'Eng. Yosef Alemayehu', 'insp-5'],
    ['RM-JM-4074', 'Hermata Bank Street Corridor', 'hermata-merkato', 'Manhole Collapse', 'High', 91.0, 95.9, 'Crew Assigned', 'Citizen App', 17, 'High', 92, 3.6, 145000, 7.6749, 36.8362, 'Collapsed storm manhole cover frame; steel barrier placed.', 'Almaz D.', 'insp-1'],
    ['RM-JM-4073', 'Bosa Technology Faculty Rd', 'bosa-addis-ketema', 'Alligator Cracking', 'Medium', 62.4, 91.0, 'Verified', 'AI Camera', 6, 'Medium', 67, 16.5, 118000, 7.6836, 36.8531, 'Progressive alligator cracking along bus bay.', 'Dashcam Unit #02', 'insp-2'],
    ['RM-JM-4072', 'Mendera Kochi Quarry Spur', 'mendera-kochi', 'Deep Pothole', 'High', 88.2, 94.4, 'Pending Verification', 'AI Camera', 8, 'High', 83, 12.1, 148000, 7.6634, 36.8409, 'Heavy aggregate truck impacts creating deep depressions.', 'Dashcam Unit #03', 'insp-4'],
    ['RM-JM-4071', 'Ginjo Timber Market Rd', 'ginjo-guduru', 'Edge Erosion', 'Low', 39.2, 87.1, 'Repaired', 'Inspector', 3, 'Low', 40, 9.0, 38000, 7.6772, 36.8289, 'Shoulder compacted and patched.', 'Eng. Yosef Alemayehu', 'insp-5'],
    ['RM-JM-4070', 'Jiren Ridge Panorama Rd', 'jiren-kebele', 'Transverse Crack', 'Low', 31.8, 89.7, 'Verified', 'AI Camera', 2, 'Low', 32, 6.4, 22000, 7.6875, 36.8622, 'Low-severity thermal cracking monitored for rainy season.', 'Dashcam Unit #04', 'insp-3'],
    ['RM-JM-4069', 'Hermata Central Taxi Rank', 'hermata-merkato', 'Deep Pothole', 'Medium', 71.0, 93.2, 'In Progress', 'Citizen App', 9, 'High', 79, 7.2, 88000, 7.6731, 36.8336, 'Asphalt milling crew on site.', 'Birhanu A.', 'insp-6'],
    ['RM-JM-4068', 'Bosa Addis Ketema Ring Rd East', 'bosa-addis-ketema', 'Wheel-Track Rutting', 'Low', 41.0, 88.9, 'Repaired', 'Inspector', 3, 'Medium', 42, 14.0, 64000, 7.6808, 36.8544, 'Surface leveling overlay applied.', 'Eng. Tigist Bekele', 'insp-2'],
    ['RM-JM-4067', 'Mendera Kochi Agro-Processing Gate', 'mendera-kochi', 'Alligator Cracking', 'Medium', 65.1, 90.8, 'Verified', 'AI Camera', 5, 'Medium', 68, 19.3, 134000, 7.6672, 36.8452, 'Moderate cracking along truck staging lane.', 'Dashcam Unit #01', 'insp-4'],
    ['RM-JM-4066', 'Jiren Mosque Approach', 'jiren-kebele', 'Pothole Cluster', 'Low', 37.5, 91.2, 'Repaired', 'Citizen App', 4, 'Low', 36, 4.4, 31000, 7.6899, 36.8594, 'Patched by rapid response crew.', 'Mekonnen L.', 'insp-3'],
    ['RM-JM-4065', 'Ginjo Cooperative Mill St', 'ginjo-guduru', 'Alligator Cracking', 'Low', 40.5, 87.9, 'Repaired', 'Inspector', 2, 'Low', 39, 11.0, 48000, 7.6795, 36.8240, 'Slurry seal rehabilitation completed.', 'Eng. Yosef Alemayehu', 'insp-5'],
    ['RM-JM-4064', 'Hermata–Saris Arterial Km 0.8', 'hermata-merkato', 'Longitudinal Crack', 'Medium', 56.0, 92.6, 'Pending Verification', 'AI Camera', 5, 'High', 66, 15.6, 72000, 7.6758, 36.8359, 'Centerline joint separation widening after rains.', 'Dashcam Unit #02', 'insp-6'],
    ['RM-JM-4063', 'Bosa Youth Center Ave', 'bosa-addis-ketema', 'Deep Pothole', 'Low', 35.0, 90.0, 'Repaired', 'Citizen App', 3, 'Low', 33, 3.1, 21000, 7.6822, 36.8501, 'Cold-patch repair verified.', 'Selamawit H.', 'insp-2'],
    ['RM-JM-4062', 'Mendera Kochi Dry Port Connector', 'mendera-kochi', 'Edge Erosion', 'Medium', 63.8, 89.4, 'Crew Assigned', 'AI Camera', 6, 'High', 72, 16.0, 104000, 7.6649, 36.8415, 'Shoulders degraded by turning heavy trucks.', 'Dashcam Unit #03', 'insp-4'],
    ['RM-JM-4061', 'Jiren Botanical Trail Feeder', 'jiren-kebele', 'Longitudinal Crack', 'Low', 26.5, 86.8, 'Repaired', 'Inspector', 1, 'Low', 25, 4.8, 16000, 7.6869, 36.8610, 'Routine maintenance completed.', 'Eng. Dawit Megersa', 'insp-3'],
    ['RM-JM-4060', 'Hermata Fire Station Exit', 'hermata-merkato', 'Pothole Cluster', 'Medium', 68.4, 93.8, 'Verified', 'Inspector', 7, 'High', 77, 6.5, 76000, 7.6739, 36.8325, 'Rapid patching requested to keep emergency exit smooth.', 'Eng. Hana Girma', 'insp-6'],
    ['RM-JM-4059', 'Ginjo Water Tower Loop', 'ginjo-guduru', 'Drainage Subsidence', 'Low', 38.0, 88.2, 'Repaired', 'Citizen App', 2, 'Low', 37, 5.0, 39000, 7.6768, 36.8270, 'Catch basin grate reset.', 'Girma W.', 'insp-5'],
    ['RM-JM-4058', 'Bosa Teaching Hospital Back Gate', 'bosa-addis-ketema', 'Pothole Cluster', 'Low', 33.2, 91.6, 'Repaired', 'AI Camera', 3, 'Medium', 34, 4.2, 29000, 7.6797, 36.8524, 'Ambulance access restored.', 'Dashcam Unit #04', 'insp-2'],
    ['RM-JM-4057', 'Mendera Kochi Grain Silo St', 'mendera-kochi', 'Longitudinal Crack', 'Low', 30.4, 89.0, 'Repaired', 'Inspector', 2, 'Medium', 31, 9.5, 32000, 7.6669, 36.8439, 'Joints routed and sealed.', 'Eng. Chaltu Gemechu', 'insp-4'],
    ['RM-JM-4056', 'Hermata Merkato Grain Alley', 'hermata-merkato', 'Alligator Cracking', 'Low', 42.0, 90.5, 'Repaired', 'AI Camera', 4, 'Medium', 43, 12.6, 58000, 7.6741, 36.8368, 'Resurfaced 12m strip.', 'Dashcam Unit #01', 'insp-1'],
    ['RM-JM-4055', 'Jiren Terrace Collector', 'jiren-kebele', 'Deep Pothole', 'Low', 36.8, 87.5, 'Repaired', 'Citizen App', 2, 'Low', 35, 2.9, 19500, 7.6887, 36.8582, 'Single pothole filled.', 'Abdi R.', 'insp-3'],
    ['RM-JM-4054', 'Ginjo Community Clinic Rd', 'ginjo-guduru', 'Transverse Crack', 'Low', 29.0, 88.8, 'Repaired', 'Inspector', 1, 'Low', 28, 5.1, 18000, 7.6785, 36.8256, 'Sealed during preventive sweep.', 'Eng. Yosef Alemayehu', 'insp-5'],
    ['RM-JM-4053', 'Bosa Dormitory Avenue', 'bosa-addis-ketema', 'Edge Erosion', 'Low', 34.5, 89.9, 'Repaired', 'AI Camera', 3, 'Medium', 36, 7.4, 34000, 7.6831, 36.8508, 'Concrete curb edge stabilized.', 'Dashcam Unit #02', 'insp-2'],
    ['RM-JM-4052', 'Mendera Kochi Substation Rd', 'mendera-kochi', 'Deep Pothole', 'Medium', 60.2, 92.3, 'Pending Verification', 'AI Camera', 5, 'Medium', 64, 5.8, 68000, 7.6654, 36.8422, 'Edge pothole forming near transformer compound.', 'Dashcam Unit #03', 'insp-4'],
    ['RM-JM-4051', 'Hermata Stadium North Approach', 'hermata-merkato', 'Longitudinal Crack', 'Low', 32.0, 91.1, 'Repaired', 'Inspector', 2, 'Medium', 30, 8.0, 27000, 7.6750, 36.8341, 'Sealed and verified.', 'Eng. Hana Girma', 'insp-6'],
  ];

  const insertReport = db.prepare(`
    INSERT INTO reports (
      id, road_name, neighborhood_id, neighborhood_name, damage_type, damage_label,
      severity, severity_score, ai_confidence, status, source, citizen_reports_count,
      traffic_volume, priority_score, estimated_area_m2, estimated_cost_etb,
      lat, lng, image_url, bbox_json, notes, reporter_name, inspector_id,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertEvent = db.prepare(`
    INSERT INTO report_events (report_id, actor, action, details, created_at)
    VALUES (?, ?, ?, ?, ?)
  `);

  const now = new Date('2026-11-30T18:00:00.000Z').getTime();

  seedReports.forEach((r, idx) => {
    const [
      id, roadName, neighborhoodId, damageLabel, severity, severityScore,
      aiConfidence, status, source, citizenCount, trafficVolume, priorityScore,
      areaM2, costEtb, lat, lng, notes, reporterName, inspectorId
    ] = r;

    const damageType = DAMAGE_MAP[damageLabel] || 'Potholes';
    const neighborhoodName = NEIGHBORHOOD_META[neighborhoodId].name;
    const createdAt = new Date(now - idx * 6 * 3600 * 1000).toISOString();
    const updatedAt = new Date(now - Math.max(0, idx - 1) * 3 * 3600 * 1000).toISOString();
    const bboxes = [
      {
        x: 24 + (idx % 4) * 5,
        y: 34 + (idx % 3) * 6,
        width: 32 + (idx % 3) * 8,
        height: 24 + (idx % 2) * 10,
        label: damageLabel,
        confidence: aiConfidence,
      },
    ];

    insertReport.run(
      id, roadName, neighborhoodId, neighborhoodName, damageType, damageLabel,
      severity, severityScore, aiConfidence, status, source, citizenCount,
      trafficVolume, priorityScore, areaM2, costEtb,
      lat, lng, null, JSON.stringify(bboxes), notes, reporterName, inspectorId,
      createdAt, updatedAt
    );

    insertEvent.run(id, reporterName, 'Report Submitted', `Initial ${source} submission (${damageLabel})`, createdAt);
    if (status !== 'Pending Verification') {
      insertEvent.run(id, 'RoadMind AI + Inspector', 'Verified', `AI confidence ${aiConfidence}% confirmed`, updatedAt);
    }
    if (status === 'Crew Assigned' || status === 'In Progress' || status === 'Repaired') {
      insertEvent.run(id, 'Eng. Abebe Tadesse', 'Crew Dispatched', `Assigned municipal maintenance team`, updatedAt);
    }
    if (status === 'Repaired') {
      insertEvent.run(id, 'Jimma Rapid Patch Crew', 'Repair Completed', `Site closed and verified safe for traffic`, updatedAt);
    }
  });

  const workOrders = [
    ['WO-JM-204', 'RM-JM-4092', 'insp-1', 'Alpha Asphalt Unit A', '2026-12-01', 185000, 'Urgent', 'Scheduled', 'Cold-mix asphalt & base compaction at Km 2.4'],
    ['WO-JM-203', 'RM-JM-4087', 'insp-4', 'Freight Corridor Crew B', '2026-12-01', 160000, 'Urgent', 'Scheduled', 'Night shift patching to avoid coffee freight congestion'],
    ['WO-JM-202', 'RM-JM-4085', 'insp-1', 'Merkato Rapid Response', '2026-11-30', 152000, 'High', 'In Progress', 'Excavation and priming underway'],
    ['WO-JM-201', 'RM-JM-4082', 'insp-1', 'Bridge & Drainage Unit', '2026-12-02', 195000, 'Urgent', 'Scheduled', 'Stabilize west bridge approach sub-base'],
    ['WO-JM-200', 'RM-JM-4078', 'insp-6', 'Alpha Asphalt Unit A', '2026-11-30', 230000, 'High', 'In Progress', 'Milling damaged roundabout asphalt'],
    ['WO-JM-199', 'RM-JM-4074', 'insp-1', 'Stormwater & Civil Crew', '2026-12-01', 145000, 'Urgent', 'Scheduled', 'Replace cast-iron manhole frame and concrete collar'],
    ['WO-JM-198', 'RM-JM-4069', 'insp-6', 'Merkato Rapid Response', '2026-11-30', 88000, 'Medium', 'In Progress', 'Hot-mix resurfacing at taxi rank'],
    ['WO-JM-197', 'RM-JM-4088', 'insp-5', 'Preventive Seal Crew C', '2026-11-28', 24000, 'Low', 'Completed', 'Bitumen crack seal completed'],
  ];

  const insertWorkOrder = db.prepare(`
    INSERT INTO work_orders (id, report_id, inspector_id, crew_name, scheduled_date, budget_etb, priority_level, status, notes, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  workOrders.forEach((wo, i) => {
    insertWorkOrder.run(
      wo[0], wo[1], wo[2], wo[3], wo[4], wo[5], wo[6], wo[7], wo[8],
      new Date(now - i * 12 * 3600 * 1000).toISOString()
    );
  });

  const defaultSettings = {
    activeCity: 'Jimma (Pilot)',
    language: 'en',
    pilotNodes: ['Jimma (Active)', 'Addis Ababa (Preview)', 'Adama (Preview)', 'Hawassa (Preview)', 'Bahir Dar (Preview)'],
    aiAutoVerifyThreshold: 92,
    highSeverityThreshold: 80,
    mediumSeverityThreshold: 50,
    trafficWeightPct: 35,
    drainageRiskFactor: 1.25,
    autoDispatchUrgent: false,
  };

  const insertSetting = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)');
  for (const [k, v] of Object.entries(defaultSettings)) {
    insertSetting.run(k, JSON.stringify(v));
  }
}

module.exports = { seedDatabase };
