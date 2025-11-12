const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');
const { exec } = require('child_process');
const axios = require('axios');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 3000;
const DB_PATH = process.env.DB_PATH || path.join(process.cwd(), 'data', 'test-results.db');
const PLAYWRIGHT_SERVICE = process.env.PLAYWRIGHT_SERVICE || 'http://localhost:3001';

// Ensure data directory exists
const dataDir = path.dirname(DB_PATH);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Initialize database
const db = new sqlite3.Database(DB_PATH, (err) => {
  if (err) {
    console.error('Error opening database:', err);
  } else {
    console.log('Connected to SQLite database');
    initializeDatabase();
  }
});

function initializeDatabase() {
  db.serialize(() => {
    db.run(`
      CREATE TABLE IF NOT EXISTS test_results (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        timestamp TEXT NOT NULL,
        test_id TEXT,
        title TEXT,
        status TEXT,
        duration REAL,
        error TEXT,
        screenshot TEXT,
        video TEXT,
        accessibility TEXT,
        performance TEXT,
        metadata TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    db.run(`
      CREATE TABLE IF NOT EXISTS test_suites (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        timestamp TEXT NOT NULL,
        total INTEGER,
        passed INTEGER,
        failed INTEGER,
        skipped INTEGER,
        duration REAL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    db.run(`
      CREATE TABLE IF NOT EXISTS performance_results (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        timestamp TEXT NOT NULL,
        test_type TEXT,
        ui_metrics TEXT,
        backend_metrics TEXT,
        combined_report TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    db.run(`
      CREATE TABLE IF NOT EXISTS healing_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        timestamp TEXT NOT NULL,
        error_type TEXT,
        strategy TEXT,
        success INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    db.run(`
      CREATE TABLE IF NOT EXISTS test_executions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        timestamp TEXT NOT NULL,
        command TEXT,
        status TEXT,
        output TEXT,
        error TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);
  });
}

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// API Routes
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    services: {
      dashboard: 'running',
      playwright: checkPlaywrightService(),
      ml: checkMLService()
    }
  });
});

// Test Execution API
app.post('/api/tests/run', async (req, res) => {
  const { command, options = {} } = req.body;
  
  const executionId = Date.now().toString();
  const timestamp = new Date().toISOString();
  
  // Save execution record
  db.run(
    'INSERT INTO test_executions (timestamp, command, status) VALUES (?, ?, ?)',
    [timestamp, command || 'playwright test', 'running'],
    function(err) {
      if (err) {
        console.error('Error saving execution:', err);
      }
    }
  );
  
  // Emit start event
  io.emit('test-execution-started', { executionId, command, timestamp });
  
  // Execute test command
  const testCommand = command || 'npx playwright test';
  const fullCommand = options.docker 
    ? `docker-compose exec playwright ${testCommand}`
    : testCommand;
  
  exec(fullCommand, { 
    cwd: process.cwd(),
    maxBuffer: 10 * 1024 * 1024 // 10MB
  }, (error, stdout, stderr) => {
    const status = error ? 'failed' : 'completed';
    const output = stdout + stderr;
    
    // Update execution record
    db.run(
      'UPDATE test_executions SET status = ?, output = ?, error = ? WHERE timestamp = ?',
      [status, output, error ? error.message : null, timestamp],
      (err) => {
        if (err) console.error('Error updating execution:', err);
      }
    );
    
    // Emit completion event
    io.emit('test-execution-completed', {
      executionId,
      status,
      output,
      error: error ? error.message : null,
      timestamp: new Date().toISOString()
    });
    
    if (!res.headersSent) {
      res.json({
        executionId,
        status,
        output: output.substring(0, 1000), // Limit response size
        timestamp: new Date().toISOString()
      });
    }
  });
  
  // Set timeout for response
  setTimeout(() => {
    if (!res.headersSent) {
      res.json({
        executionId,
        status: 'running',
        message: 'Test execution started. Check dashboard for progress.',
        timestamp: new Date().toISOString()
      });
    }
  }, 1000);
});

app.get('/api/tests/executions', (req, res) => {
  const limit = parseInt(req.query.limit) || 50;
  db.all(
    'SELECT * FROM test_executions ORDER BY created_at DESC LIMIT ?',
    [limit],
    (err, rows) => {
      if (err) {
        res.status(500).json({ error: err.message });
      } else {
        res.json(rows);
      }
    }
  );
});

// Get all test results
app.get('/api/results', (req, res) => {
  const limit = parseInt(req.query.limit) || 100;
  const offset = parseInt(req.query.offset) || 0;
  
  db.all(
    'SELECT * FROM test_results ORDER BY created_at DESC LIMIT ? OFFSET ?',
    [limit, offset],
    (err, rows) => {
      if (err) {
        res.status(500).json({ error: err.message });
      } else {
        res.json(rows);
      }
    }
  );
});

// Save test results
app.post('/api/results', (req, res) => {
  const data = req.body;
  
  if (data.results && Array.isArray(data.results)) {
    const stmt = db.prepare(`
      INSERT INTO test_results 
      (timestamp, test_id, title, status, duration, error, screenshot, video, accessibility, performance, metadata)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    data.results.forEach(result => {
      stmt.run(
        result.timestamp,
        result.testId,
        result.title,
        result.status,
        result.duration,
        result.error || null,
        result.screenshot || null,
        result.video || null,
        result.accessibility ? JSON.stringify(result.accessibility) : null,
        result.performance ? JSON.stringify(result.performance) : null,
        result.metadata ? JSON.stringify(result.metadata) : null
      );
    });
    
    stmt.finalize((err) => {
      if (err) {
        res.status(500).json({ error: err.message });
      } else {
        if (data.summary) {
          db.run(
            'INSERT INTO test_suites (name, timestamp, total, passed, failed, skipped, duration) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [
              'Test Run',
              data.timestamp,
              data.summary.total,
              data.summary.passed,
              data.summary.failed,
              data.summary.skipped,
              data.summary.duration
            ]
          );
        }
        
        io.emit('new-results', data);
        res.json({ success: true, inserted: data.results.length });
      }
    });
  } else {
    res.status(400).json({ error: 'Invalid data format' });
  }
});

// Get test statistics
app.get('/api/stats', (req, res) => {
  db.all(`
    SELECT 
      COUNT(*) as total,
      SUM(CASE WHEN status = 'passed' THEN 1 ELSE 0 END) as passed,
      SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failed,
      SUM(CASE WHEN status = 'skipped' THEN 1 ELSE 0 END) as skipped,
      AVG(duration) as avg_duration
    FROM test_results
  `, (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      res.json(rows[0] || {});
    }
  });
});

// Get performance results
app.get('/api/performance', (req, res) => {
  db.all(
    'SELECT * FROM performance_results ORDER BY created_at DESC LIMIT 50',
    (err, rows) => {
      if (err) {
        res.status(500).json({ error: err.message });
      } else {
        res.json(rows);
      }
    }
  );
});

// Save performance results
app.post('/api/performance-results', (req, res) => {
  const data = req.body;
  
  db.run(
    'INSERT INTO performance_results (timestamp, test_type, ui_metrics, backend_metrics, combined_report) VALUES (?, ?, ?, ?, ?)',
    [
      data.timestamp,
      data.testType,
      data.uiPerformance ? JSON.stringify(data.uiPerformance) : null,
      data.backendPerformance ? JSON.stringify(data.backendPerformance) : null,
      JSON.stringify(data)
    ],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
      } else {
        io.emit('new-performance-results', data);
        res.json({ success: true, id: this.lastID });
      }
    }
  );
});

// Get healing statistics
app.get('/api/healing-stats', (req, res) => {
  db.all(`
    SELECT 
      error_type,
      COUNT(*) as total,
      SUM(CASE WHEN success = 1 THEN 1 ELSE 0 END) as successful
    FROM healing_history
    GROUP BY error_type
  `, (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      res.json(rows);
    }
  });
});

// Service health checks
function checkPlaywrightService() {
  // Check if playwright container is running
  return 'unknown';
}

function checkMLService() {
  // Check if ML service is running
  return 'unknown';
}

// Socket.io connection
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
  
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

// Serve dashboard
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

server.listen(PORT, () => {
  console.log(`Dashboard server running on http://localhost:${PORT}`);
  console.log(`Playwright service: ${PLAYWRIGHT_SERVICE}`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  db.close((err) => {
    if (err) {
      console.error('Error closing database:', err);
    } else {
      console.log('Database connection closed');
    }
    process.exit(0);
  });
});

