import pkg from 'pg';
import { env } from './env.js';

const { Pool } = pkg;
const EXAMPLE_ENCLOSURE_KEYS = ['aviario', 'felinos', 'vivario'];

const pool = new Pool({
  host: env.postgresHost,
  port: env.postgresPort,
  user: env.postgresUser,
  password: env.postgresPassword,
  database: env.postgresDatabase,
  ssl: env.postgresSsl ? { rejectUnauthorized: false } : false,
});

pool.on('error', (err) => {
  console.error('Unexpected error on idle client', err);
});

export const query = (text, params) => pool.query(text, params);

export const checkDatabaseConnection = async () => {
  try {
    const result = await pool.query('SELECT NOW()');
    console.log('✅ Database connected:', result.rows[0]);
    return true;
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    throw error;
  }
};

export const ensureDatabaseSchema = async () => {
  await pool.query(`
    ALTER TABLE species
      ADD COLUMN IF NOT EXISTS category VARCHAR(50),
      ADD COLUMN IF NOT EXISTS enclosure_id VARCHAR(100),
      ADD COLUMN IF NOT EXISTS translation_cache JSONB;

    ALTER TABLE species
      ADD COLUMN IF NOT EXISTS is_visible_to_public BOOLEAN NOT NULL DEFAULT TRUE,
      ADD COLUMN IF NOT EXISTS media_images JSONB NOT NULL DEFAULT '[]',
      ADD COLUMN IF NOT EXISTS media_videos JSONB NOT NULL DEFAULT '[]',
      ADD COLUMN IF NOT EXISTS lsm_video_url TEXT;

    ALTER TABLE admin_users
      ADD COLUMN IF NOT EXISTS name VARCHAR(150),
      ADD COLUMN IF NOT EXISTS role VARCHAR(30) NOT NULL DEFAULT 'superadmin',
      ADD COLUMN IF NOT EXISTS enclosure_id VARCHAR(100);

    ALTER TABLE species
      ALTER COLUMN image_url TYPE TEXT;

    ALTER TABLE species
      ALTER COLUMN habitat TYPE VARCHAR(1000),
      ALTER COLUMN diet TYPE VARCHAR(1000),
      ALTER COLUMN lifespan TYPE VARCHAR(1000),
      ALTER COLUMN size TYPE VARCHAR(1000),
      ALTER COLUMN weight TYPE VARCHAR(1000),
      ALTER COLUMN activity TYPE VARCHAR(1000),
      ALTER COLUMN distribution TYPE VARCHAR(1000);

    CREATE TABLE IF NOT EXISTS enclosures (
      id VARCHAR(100) PRIMARY KEY,
      name VARCHAR(150) NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      color VARCHAR(50) NOT NULL DEFAULT 'bg-emerald-600',
      icon VARCHAR(100) NOT NULL DEFAULT 'Vivario',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS password_reset_tokens (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
      token_hash VARCHAR(64) NOT NULL,
      expires_at TIMESTAMP NOT NULL,
      used_at TIMESTAMP,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS site_visits (
      id SERIAL PRIMARY KEY,
      visitor_id VARCHAR(100),
      path VARCHAR(255) DEFAULT '/',
      timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      ip_hash VARCHAR(64),
      user_agent_hash VARCHAR(64)
    );

    CREATE INDEX IF NOT EXISTS idx_species_visits_ts ON species_visits(timestamp);
    CREATE INDEX IF NOT EXISTS idx_species_visits_via ON species_visits(accessed_via);
    CREATE INDEX IF NOT EXISTS idx_site_visits_ts ON site_visits(timestamp);

    INSERT INTO site_visits (visitor_id, path, timestamp, ip_hash, user_agent_hash)
    SELECT DISTINCT ON (COALESCE(ip_hash, id::text), DATE(timestamp))
      visitor_id,
      '/especies/' || species_id,
      timestamp,
      ip_hash,
      user_agent_hash
    FROM species_visits
    WHERE NOT EXISTS (SELECT 1 FROM site_visits)
    ORDER BY COALESCE(ip_hash, id::text), DATE(timestamp), timestamp ASC;

    UPDATE species AS s
    SET enclosure_id = registered.id
    FROM enclosures AS legacy
    JOIN enclosures AS registered
      ON LOWER(registered.id) = LOWER(legacy.id)
     AND registered.id <> legacy.id
    WHERE s.enclosure_id = legacy.id;

    UPDATE admin_users AS u
    SET enclosure_id = registered.id
    FROM enclosures AS legacy
    JOIN enclosures AS registered
      ON LOWER(registered.id) = LOWER(legacy.id)
     AND registered.id <> legacy.id
    WHERE u.enclosure_id = legacy.id;

    DELETE FROM enclosures AS legacy
    WHERE LOWER(legacy.id) IN ('felinos', 'vivario', 'aviario', 'nocturnario', 'herpetario', 'acuario', 'mariposario')
      AND EXISTS (
        SELECT 1
        FROM enclosures AS registered
        WHERE LOWER(registered.id) = LOWER(legacy.id)
          AND registered.id <> legacy.id
      );

  `);

  await pool.query(
    `UPDATE species
     SET enclosure_id = NULL
     WHERE LOWER(TRIM(enclosure_id)) = ANY($1::text[])`,
    [EXAMPLE_ENCLOSURE_KEYS]
  );
  await pool.query(
    `UPDATE admin_users
     SET enclosure_id = NULL, role = 'superadmin'
     WHERE LOWER(TRIM(enclosure_id)) = ANY($1::text[])`,
    [EXAMPLE_ENCLOSURE_KEYS]
  );
  await pool.query(
    `DELETE FROM enclosures
     WHERE LOWER(TRIM(id)) = ANY($1::text[])
        OR LOWER(TRIM(name)) = ANY($1::text[])`,
    [EXAMPLE_ENCLOSURE_KEYS]
  );
};

export const getPool = () => pool;
