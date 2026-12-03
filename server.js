const express = require('express');
const cors = require('cors');
const path = require('path');
const { getDb, createDatabase } = require('./server/db/database');
const { seedDatabase } = require('./server/db/seed');
const { createApiRouter } = require('./server/routes/api');

function createApp({ dbPath, uploadsDir } = {}) {
  const db = dbPath ? createDatabase(dbPath) : getDb();
  seedDatabase(db);

  const app = express();
  const publicDir = path.join(__dirname, 'public');
  const finalUploadsDir = uploadsDir || path.join(publicDir, 'uploads');

  app.use(cors());
  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: true }));

  app.use(express.static(publicDir));
  app.use('/api', createApiRouter(db, finalUploadsDir));

  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) {
      return next();
    }
    res.sendFile(path.join(publicDir, 'index.html'));
  });

  return { app, db };
}

if (require.main === module) {
  const PORT = process.env.PORT || 3001;
  const { app } = createApp();
  app.listen(PORT, () => {
    console.log('=======================================================');
    console.log('RoadMind Ethiopia — Municipal Infrastructure Command');
    console.log(`Server listening on http://localhost:${PORT}`);
    console.log(`REST API Health: http://localhost:${PORT}/api/health`);
    console.log('=======================================================');
  });
}

module.exports = { createApp };
