const express = require('express');
const healingService = require('./healing-service');

const app = express();
app.use(express.json());

app.post('/api/heal', async (req, res) => {
  try {
    const { error, context } = req.body;
    const result = await healingService.analyzeAndHeal(null, error, context);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/healing-stats', (req, res) => {
  const fs = require('fs');
  const path = require('path');
  const historyPath = path.join(process.cwd(), 'src', 'ml', 'data', 'healing-history.json');
  
  if (fs.existsSync(historyPath)) {
    const history = JSON.parse(fs.readFileSync(historyPath, 'utf-8'));
    const stats = {
      total: history.length,
      successful: history.filter(h => h.success).length,
      failed: history.filter(h => !h.success).length,
      byType: {},
    };
    
    history.forEach(h => {
      const type = h.analysis.errorType;
      if (!stats.byType[type]) {
        stats.byType[type] = { total: 0, successful: 0 };
      }
      stats.byType[type].total++;
      if (h.success) stats.byType[type].successful++;
    });
    
    res.json(stats);
  } else {
    res.json({ total: 0, successful: 0, failed: 0, byType: {} });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`ML Healing Service running on port ${PORT}`);
});

