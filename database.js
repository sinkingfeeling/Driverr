const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

const createTables = async () => {
  const createTableQuery = `
    CREATE TABLE IF NOT EXISTS delivery_entries (
      id SERIAL PRIMARY KEY,
      date DATE NOT NULL,
      service VARCHAR(20) NOT NULL CHECK (service IN ('ubereats', 'doordash')),
      base_pay DECIMAL(10, 2) NOT NULL CHECK (base_pay >= 0),
      tips DECIMAL(10, 2) NOT NULL CHECK (tips >= 0),
      total DECIMAL(10, 2) NOT NULL CHECK (total >= 0),
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );
    
    CREATE INDEX IF NOT EXISTS idx_delivery_entries_date ON delivery_entries(date);
    CREATE INDEX IF NOT EXISTS idx_delivery_entries_service ON delivery_entries(service);
    CREATE INDEX IF NOT EXISTS idx_delivery_entries_created_at ON delivery_entries(created_at);
  `;
  
  try {
    await pool.query(createTableQuery);
    console.log('Database tables created successfully');
  } catch (error) {
    console.error('Error creating tables:', error);
    throw error;
  }
};

const testConnection = async () => {
  try {
    const client = await pool.connect();
    const result = await client.query('SELECT NOW()');
    client.release();
    console.log('Database connection test successful:', result.rows[0].now);
    return true;
  } catch (error) {
    console.error('Database connection test failed:', error);
    throw error;
  }
};

const initialize = async () => {
  try {
    await testConnection();
    await createTables();
    console.log('Database initialized successfully');
  } catch (error) {
    console.error('Database initialization failed:', error);
    throw error;
  }
};

const query = async (text, params) => {
  const start = Date.now();
  try {
    const res = await pool.query(text, params);
    const duration = Date.now() - start;
    console.log('Executed query', { text: text.substring(0, 100), duration, rows: res.rowCount });
    return res;
  } catch (error) {
    console.error('Query error:', error);
    throw error;
  }
};

const getClient = async () => {
  return await pool.connect();
};

const close = async () => {
  try {
    await pool.end();
    console.log('Database connection pool closed');
  } catch (error) {
    console.error('Error closing database connection pool:', error);
    throw error;
  }
};

process.on('SIGINT', async () => {
  console.log('Closing database connection pool...');
  await close();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('Closing database connection pool...');
  await close();
  process.exit(0);
});

module.exports = {
  query,
  getClient,
  initialize,
  close,
  pool
};