const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const path = require('path');
require('dotenv').config();

const db = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
}));

app.use(compression());
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/entries', async (req, res) => {
  try {
    const result = await db.query(
      'SELECT * FROM delivery_entries ORDER BY date DESC, created_at DESC'
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching entries:', error);
    res.status(500).json({ error: 'Failed to fetch entries' });
  }
});

app.post('/api/entries', async (req, res) => {
  try {
    const { date, service, basePay, tips } = req.body;
    
    if (!date || !service || basePay === undefined || tips === undefined) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const total = parseFloat(basePay) + parseFloat(tips);
    
    const result = await db.query(
      'INSERT INTO delivery_entries (date, service, base_pay, tips, total) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [date, service, parseFloat(basePay), parseFloat(tips), total]
    );
    
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error creating entry:', error);
    res.status(500).json({ error: 'Failed to create entry' });
  }
});

app.get('/api/entries/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.query('SELECT * FROM delivery_entries WHERE id = $1', [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Entry not found' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error fetching entry:', error);
    res.status(500).json({ error: 'Failed to fetch entry' });
  }
});

app.put('/api/entries/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { date, service, basePay, tips } = req.body;
    
    if (!date || !service || basePay === undefined || tips === undefined) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const total = parseFloat(basePay) + parseFloat(tips);
    
    const result = await db.query(
      'UPDATE delivery_entries SET date = $1, service = $2, base_pay = $3, tips = $4, total = $5, updated_at = CURRENT_TIMESTAMP WHERE id = $6 RETURNING *',
      [date, service, parseFloat(basePay), parseFloat(tips), total, id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Entry not found' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updating entry:', error);
    res.status(500).json({ error: 'Failed to update entry' });
  }
});

app.delete('/api/entries/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.query('DELETE FROM delivery_entries WHERE id = $1 RETURNING *', [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Entry not found' });
    }
    
    res.json({ message: 'Entry deleted successfully' });
  } catch (error) {
    console.error('Error deleting entry:', error);
    res.status(500).json({ error: 'Failed to delete entry' });
  }
});

app.get('/api/stats', async (req, res) => {
  try {
    const result = await db.query(`
      SELECT 
        service,
        COUNT(*) as count,
        SUM(base_pay) as total_base_pay,
        SUM(tips) as total_tips,
        SUM(total) as total_earnings,
        AVG(total) as avg_per_delivery
      FROM delivery_entries 
      GROUP BY service
    `);
    
    const stats = {};
    result.rows.forEach(row => {
      stats[row.service] = {
        count: parseInt(row.count),
        totalBasePay: parseFloat(row.total_base_pay || 0),
        totalTips: parseFloat(row.total_tips || 0),
        totalEarnings: parseFloat(row.total_earnings || 0),
        avgPerDelivery: parseFloat(row.avg_per_delivery || 0)
      };
    });
    
    res.json(stats);
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

app.get('/api/export', async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM delivery_entries ORDER BY date DESC');
    
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename="delivery-data.json"');
    res.json(result.rows);
  } catch (error) {
    console.error('Error exporting data:', error);
    res.status(500).json({ error: 'Failed to export data' });
  }
});

app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const startServer = async () => {
  try {
    await db.initialize();
    console.log('Database connected successfully');
    
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Server is running on port ${PORT}`);
      console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully');
  await db.close();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, shutting down gracefully');
  await db.close();
  process.exit(0);
});

startServer();