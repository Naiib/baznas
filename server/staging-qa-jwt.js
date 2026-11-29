import jwt from 'jsonwebtoken';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';

export const QA_PASSWORD_HASH = '$2b$10$YQjLasHbeMCEY..YmDL5M.zdpKAyVbGqEd4w3rrwFFMJVxdMoKpFy'; // 'StagingQaPassword123!'

export const STAGING_QA_PROFILES = Object.freeze({
  'super-admin': Object.freeze({
    id: 9101,
    name: 'QA Super Admin',
    email: 'qa-super-admin@baznas.test',
    role: 'admin',
    level: 'super_admin',
    division: 'IT',
    capabilities: Object.freeze(['*:system:manage']),
  }),
  pimpinan: Object.freeze({
    id: 9102,
    name: 'QA Pimpinan',
    email: 'qa-pimpinan@baznas.test',
    role: 'pimpinan',
    level: 'pimpinan',
    division: 'Pimpinan',
    capabilities: Object.freeze([]),
  }),
  'manager-keuangan-manage': Object.freeze({
    id: 9103,
    name: 'QA Manager Keuangan',
    email: 'qa-manager-keuangan-manage@baznas.test',
    role: 'keuangan',
    level: 'manager',
    division: 'Keuangan',
    capabilities: Object.freeze(['keuangan:system:manage']),
  }),
  'manager-keuangan-no-manage': Object.freeze({
    id: 9104,
    name: 'QA Manager Keuangan Tanpa Manage',
    email: 'qa-manager-keuangan-no-manage@baznas.test',
    role: 'keuangan',
    level: 'manager',
    division: 'Keuangan',
    capabilities: Object.freeze([]),
  }),
  staff: Object.freeze({
    id: 9105,
    name: 'QA Staff',
    email: 'qa-staff@baznas.test',
    role: 'penyaluran',
    level: 'staff',
    division: 'Penyaluran',
    capabilities: Object.freeze([]),
  }),
  pic: Object.freeze({
    id: 9106,
    name: 'QA PIC',
    email: 'qa-pic@baznas.test',
    role: 'penyaluran',
    level: 'pic',
    division: 'Penyaluran',
    capabilities: Object.freeze([]),
  }),
  'manager-non-keuangan': Object.freeze({
    id: 9107,
    name: 'QA Manager Penyaluran',
    email: 'qa-manager-non-keuangan@baznas.test',
    role: 'penyaluran',
    level: 'manager',
    division: 'Penyaluran',
    capabilities: Object.freeze([]),
  }),
  audit: Object.freeze({
    id: 9108,
    name: 'QA Audit',
    email: 'qa-audit@baznas.test',
    role: 'audit',
    level: 'audit',
    division: 'Audit',
    capabilities: Object.freeze([]),
  }),
});

export function createStagingQaToken(profileName, {
  secret = process.env.STAGING_QA_JWT_SECRET,
  nodeEnv = process.env.NODE_ENV,
  jti,
  id,
  withJti = false,
  expiresIn = '10m',
} = {}) {
  if (nodeEnv === 'production') throw new Error('Staging QA JWT helper cannot run in production.');
  if (typeof secret !== 'string' || secret.trim().length < 32) {
    throw new Error('Set STAGING_QA_JWT_SECRET explicitly to a test-only secret of at least 32 characters.');
  }
  const profile = STAGING_QA_PROFILES[profileName];
  if (!profile) throw new Error(`Unknown staging QA profile: ${profileName}`);

  const payload = {
    id: id !== undefined ? id : profile.id,
    name: profile.name,
    email: profile.email,
    role: profile.role,
    level: profile.level,
    division: profile.division,
    capabilities: [...(profile.capabilities || [])],
  };

  const effectiveJti = jti || (withJti ? randomUUID() : undefined);
  if (effectiveJti) {
    payload.jti = effectiveJti;
  }

  return jwt.sign(payload, secret, { algorithm: 'HS256', expiresIn });
}

export async function assertSafeDisposableDatabase(db, { nodeEnv = process.env.NODE_ENV } = {}) {
  if (nodeEnv === 'production') {
    throw new Error('Staging QA database operations are forbidden in production.');
  }
  if (!db) {
    throw new Error('Database instance is required for staging QA operations.');
  }

  if (db.isPg) {
    let currentDb = '';
    try {
      const res = await db.query('SELECT current_database() AS db_name');
      currentDb = String(res?.rows?.[0]?.db_name || '').trim();
    } catch (err) {
      throw new Error(`Failed to verify PostgreSQL database name for staging safety: ${err.message}`);
    }

    if (currentDb.toLowerCase() === 'baznas_db' || !/_test$/i.test(currentDb)) {
      throw new Error(`Staging QA operations are strictly forbidden on database "${currentDb}". Only disposable *_test databases are allowed.`);
    }
  } else {
    const filename = String(db.sqliteDb?.config?.filename || db.filename || '').trim();
    if (filename.includes('baznas_demo.db')) {
      throw new Error('Staging QA operations cannot target baznas_demo.db.');
    }
  }
}

async function ensureTables(db) {
  if (db.isPg) {
    await db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        role VARCHAR(50) NOT NULL DEFAULT 'penyaluran',
        division VARCHAR(100) DEFAULT 'Divisi Penyaluran',
        level VARCHAR(20) NOT NULL DEFAULT 'staff',
        capabilities JSONB NOT NULL DEFAULT '[]'::jsonb,
        avatar VARCHAR(255),
        is_active BOOLEAN DEFAULT TRUE,
        last_login TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS auth_sessions (
        jti VARCHAR(100) PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        expires_at TIMESTAMPTZ NOT NULL,
        revoked_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );
    `);
  } else {
    await db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        role VARCHAR(50) NOT NULL DEFAULT 'penyaluran',
        division VARCHAR(100) DEFAULT 'Divisi Penyaluran',
        level VARCHAR(20) NOT NULL DEFAULT 'staff',
        capabilities TEXT NOT NULL DEFAULT '[]',
        avatar VARCHAR(255),
        is_active BOOLEAN DEFAULT TRUE,
        last_login TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS auth_sessions (
        jti VARCHAR(100) PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        expires_at TIMESTAMP NOT NULL,
        revoked_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
  }
}

export async function seedStagingQaUsers(db, { nodeEnv = process.env.NODE_ENV } = {}) {
  await assertSafeDisposableDatabase(db, { nodeEnv });
  await ensureTables(db);

  for (const profile of Object.values(STAGING_QA_PROFILES)) {
    await db.run('DELETE FROM auth_sessions WHERE user_id = $1', [profile.id]);
    await db.run('DELETE FROM users WHERE id = $1 OR LOWER(email) = LOWER($2)', [profile.id, profile.email]);
    await db.run(
      `INSERT INTO users (id, name, email, password_hash, role, division, level, capabilities, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8${db.isPg ? '::jsonb' : ''}, TRUE)`,
      [
        profile.id,
        profile.name,
        profile.email,
        QA_PASSWORD_HASH,
        profile.role,
        profile.division,
        profile.level,
        JSON.stringify(profile.capabilities || []),
      ]
    );
  }
}

export async function seedStagingQaSessions(db, {
  secret = process.env.STAGING_QA_JWT_SECRET || (process.env.NODE_ENV !== 'production' ? process.env.JWT_SECRET : undefined),
  nodeEnv = process.env.NODE_ENV,
  expiresInSeconds = 24 * 3600,
} = {}) {
  await assertSafeDisposableDatabase(db, { nodeEnv });
  await ensureTables(db);
  await seedStagingQaUsers(db, { nodeEnv });

  if (typeof secret !== 'string' || secret.trim().length < 32) {
    throw new Error('Set STAGING_QA_JWT_SECRET explicitly to a test-only secret of at least 32 characters.');
  }

  const sessions = {};
  for (const [profileKey, profile] of Object.entries(STAGING_QA_PROFILES)) {
    const jti = randomUUID();
    const expiresAt = new Date(Date.now() + expiresInSeconds * 1000).toISOString().replace('T', ' ').replace(/\..*$/, '');

    await db.run(
      `INSERT INTO auth_sessions (jti, user_id, expires_at) VALUES ($1, $2, $3)`,
      [jti, profile.id, expiresAt]
    );

    const tokenPayload = {
      id: profile.id,
      email: profile.email,
      name: profile.name,
      role: profile.role,
      division: profile.division,
      level: profile.level,
      capabilities: [...(profile.capabilities || [])],
      jti,
    };

    const token = jwt.sign(tokenPayload, secret, { algorithm: 'HS256', expiresIn: `${expiresInSeconds}s` });

    sessions[profileKey] = {
      profile: profileKey,
      token,
      jti,
      user: tokenPayload,
      expiresAt,
    };
  }

  return sessions;
}

export async function createStagingQaSession(db, profileName, {
  secret = process.env.STAGING_QA_JWT_SECRET || (process.env.NODE_ENV !== 'production' ? process.env.JWT_SECRET : undefined),
  nodeEnv = process.env.NODE_ENV,
  expiresInSeconds = 24 * 3600,
} = {}) {
  await assertSafeDisposableDatabase(db, { nodeEnv });
  await ensureTables(db);

  const profile = STAGING_QA_PROFILES[profileName];
  if (!profile) throw new Error(`Unknown staging QA profile: ${profileName}`);

  if (typeof secret !== 'string' || secret.trim().length < 32) {
    throw new Error('Set STAGING_QA_JWT_SECRET explicitly to a test-only secret of at least 32 characters.');
  }

  await db.run('DELETE FROM auth_sessions WHERE user_id = $1', [profile.id]);
  await db.run('DELETE FROM users WHERE id = $1 OR LOWER(email) = LOWER($2)', [profile.id, profile.email]);
  await db.run(
    `INSERT INTO users (id, name, email, password_hash, role, division, level, capabilities, is_active)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8${db.isPg ? '::jsonb' : ''}, TRUE)`,
    [
      profile.id,
      profile.name,
      profile.email,
      QA_PASSWORD_HASH,
      profile.role,
      profile.division,
      profile.level,
      JSON.stringify(profile.capabilities || []),
    ]
  );

  const jti = randomUUID();
  const expiresAt = new Date(Date.now() + expiresInSeconds * 1000).toISOString().replace('T', ' ').replace(/\..*$/, '');
  await db.run(
    `INSERT INTO auth_sessions (jti, user_id, expires_at) VALUES ($1, $2, $3)`,
    [jti, profile.id, expiresAt]
  );

  const tokenPayload = {
    id: profile.id,
    email: profile.email,
    name: profile.name,
    role: profile.role,
    division: profile.division,
    level: profile.level,
    capabilities: [...(profile.capabilities || [])],
    jti,
  };

  const token = jwt.sign(tokenPayload, secret, { algorithm: 'HS256', expiresIn: `${expiresInSeconds}s` });

  return {
    profile: profileName,
    token,
    jti,
    user: tokenPayload,
    expiresAt,
  };
}

export async function revokeStagingQaSession(db, jti, userId, { nodeEnv = process.env.NODE_ENV } = {}) {
  await assertSafeDisposableDatabase(db, { nodeEnv });
  await db.run(
    `UPDATE auth_sessions SET revoked_at = CURRENT_TIMESTAMP WHERE jti = $1 AND user_id = $2 AND revoked_at IS NULL`,
    [jti, userId]
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = process.argv[2];
  if (arg === '--list') {
    console.log(Object.keys(STAGING_QA_PROFILES).join('\n'));
  } else if (arg === '--seed-json') {
    const { getDb } = await import('./db.js');
    const db = await getDb();
    try {
      const sessions = await seedStagingQaSessions(db);
      console.log(JSON.stringify(sessions, null, 2));
    } finally {
      if (db.sqliteDb) await db.sqliteDb.close();
    }
  } else if (arg) {
    try {
      console.log(createStagingQaToken(arg));
    } catch (error) {
      console.error(error.message);
      process.exitCode = 1;
    }
  }
}
