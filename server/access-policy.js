export const ROLE = Object.freeze({
  ADMIN: 'admin',
  PENYALURAN: 'penyaluran',
  SURVEYOR: 'surveyor',
  PENERIMAAN: 'penerimaan',
  KEUANGAN: 'keuangan',
});

const permissions = Object.freeze({
  'master-data:write': [ROLE.ADMIN],
  'mustahik:read': [ROLE.ADMIN, ROLE.PENYALURAN, ROLE.SURVEYOR, ROLE.KEUANGAN],
  'mustahik:write': [ROLE.ADMIN, ROLE.PENYALURAN],
  'mustahik:decision': [ROLE.ADMIN, ROLE.PENYALURAN, ROLE.SURVEYOR],
  'assessment:write': [ROLE.ADMIN, ROLE.PENYALURAN, ROLE.SURVEYOR],
  'mpzis:write': [ROLE.ADMIN, ROLE.PENYALURAN],
  'ppd:write': [ROLE.ADMIN, ROLE.PENYALURAN],
  'finance:write': [ROLE.KEUANGAN],
  'payment:write': [ROLE.KEUANGAN],
  'document:write': [ROLE.ADMIN, ROLE.PENYALURAN, ROLE.SURVEYOR],
  'laporan:export': [ROLE.ADMIN, ROLE.PENYALURAN],
  'audit:read': [ROLE.ADMIN],
  'penerimaan:read': [ROLE.ADMIN, ROLE.PENERIMAAN],
  'penerimaan:write': [ROLE.ADMIN, ROLE.PENERIMAAN],
  'penerimaan:decision': [ROLE.ADMIN, ROLE.PENERIMAAN],
  'penerimaan:export': [ROLE.ADMIN, ROLE.PENERIMAAN],
});

const DIVISIONS = Object.freeze(['penerimaan', 'penyaluran', 'keuangan']);
const LEVEL_CAPABILITIES = Object.freeze({
  staff: ['read', 'create', 'update', 'task:operate'],
  pic: ['read', 'create', 'update', 'review', 'task:coordinate'],
  leader: ['read', 'create', 'update', 'review', 'approve', 'task:coordinate'],
  manager: ['read', 'create', 'update', 'review', 'approve', 'manage', 'task:coordinate'],
  executor: ['read', 'execute'],
  pelaksana: ['read', 'execute'],
  audit: ['read', 'audit:read'],
  pimpinan: ['read', 'report:read'],
  super_admin: ['read', 'create', 'update', 'review', 'approve', 'manage', 'execute', 'audit:read', 'system:manage', 'pii:break_glass'],
});

export function resolveCapabilities(user = {}) {
  const division = normalizeDivision(user.division || user.role);
  const level = normalizeAccessValue(user.level).replace(/[ -]+/g, '_');
  const capabilities = new Set((LEVEL_CAPABILITIES[level] || []).map((capability) => `${division}:${capability}`));
  const rank = { staff: 1, pic: 2, leader: 3, manager: 3, executor: 4, pelaksana: 4, audit: 4, pimpinan: 5, super_admin: 6, admin: 6 }[level] || 1;
  const scoped = (name) => capabilities.add(`${division}:${name}`);
  ['read','task:read'].forEach(scoped);
  if (rank >= 1) ['task:create','task:update','mustahik:read','business:write'].forEach(scoped);
  if (rank >= 2) ['review','task:review','business:review'].forEach(scoped);
  if (rank === 3 || rank === 6) ['approve','funds:read','funds:allocate','funds:commit','funds:reconcile'].forEach(scoped);
  if (rank >= 3) scoped('report:read');
  if (rank === 5) scoped('mustahik:read');
  if (rank >= 4 && (level === 'executor' || level === 'pelaksana')) ['execute','ppd:verify'].forEach(scoped);
  if (rank >= 4 && level === 'audit') ['audit:read'].forEach(scoped);
  if (rank >= 5) scoped('report:read');
  // Capabilities stay division scoped. A division assignment must never mint a
  // global grant that can be replayed against another division's route.
  const parsedCapabilities = typeof user.capabilities === 'string'
    ? (() => { try { return JSON.parse(user.capabilities); } catch { return []; } })()
    : user.capabilities;
  if (Array.isArray(parsedCapabilities)) {
    for (const capability of parsedCapabilities) if (typeof capability === 'string' && /^[a-z_*]+:[a-z_*]+(?::[a-z_*]+)?$/.test(capability)) capabilities.add(capability);
  }
  if (level === 'admin' || level === 'super_admin' || normalizeAccessValue(user.role) === ROLE.ADMIN) {
    for (const scope of DIVISIONS) for (const capability of LEVEL_CAPABILITIES.super_admin) capabilities.add(`${scope}:${capability}`);
    capabilities.add('*:system:manage');
  }
  // Finance has a deliberately narrow Penyaluran read grant for payment review;
  // it does not inherit write, approval, or execution capabilities.
  if (normalizeAccessValue(user.role) === ROLE.KEUANGAN) {
    capabilities.add('penyaluran:read');
    capabilities.add('penyaluran:mustahik:read');
  }
  if (normalizeAccessValue(user.role) === 'audit' || level === 'audit') {
    for (const capability of [...capabilities]) {
      const suffix = capability.split(':').at(-1);
      if (!['read', 'audit:read'].includes(capability) && suffix !== 'read') capabilities.delete(capability);
    }
    for (const scope of DIVISIONS) {
      capabilities.add(`${scope}:read`);
      capabilities.add(`${scope}:audit:read`);
      capabilities.add(`${scope}:report:read`);
    }
    capabilities.add('audit:read');
  } else if (level === 'executor' || level === 'pelaksana') {
    const allowed = new Set(['read', 'execute', 'ppd:verify', 'task:read', `${division}:read`, `${division}:execute`, `${division}:ppd:verify`, `${division}:task:read`]);
    for (const capability of [...capabilities]) if (!allowed.has(capability)) capabilities.delete(capability);
  } else if (level === 'pimpinan' || normalizeAccessValue(user.role) === 'pimpinan') {
    for (const scope of DIVISIONS) {
      capabilities.add(`${scope}:read`);
      capabilities.add(`${scope}:report:read`);
      capabilities.add(`${scope}:mustahik:read`);
    }
    const allowed = new Set([
      'read', 'report:read', 'mustahik:read',
      ...DIVISIONS.flatMap((d) => [`${d}:read`, `${d}:report:read`, `${d}:mustahik:read`]),
    ]);
    for (const capability of [...capabilities]) if (!allowed.has(capability)) capabilities.delete(capability);
  }
  return [...capabilities];
}

function normalizeDivision(value) {
  const normalized = normalizeAccessValue(value);
  if (normalized.includes('penerimaan') || normalized.includes('pengumpulan')) return 'penerimaan';
  if (normalized.includes('keuangan') || normalized.includes('finance')) return 'keuangan';
  return 'penyaluran';
}

export function actorHasCapability(user, capability) {
  const division = normalizeDivision(user?.effective_division || user?.division || user?.role);
  const capabilities = resolveCapabilities(user);
  if (/^(penerimaan|penyaluran|keuangan):/.test(capability)) return capabilities.includes(capability) || capabilities.includes('*:system:manage');
  return capabilities.includes(`${division}:${capability}`) || capabilities.includes('*:system:manage');
}

const REPOSITORY_DEFAULT_JWT_SECRET = 'baznas_tangkot_super_secret_jwt_key_2026';
const EXAMPLE_JWT_SECRET = 'change-me-in-production';
const DEVELOPMENT_JWT_SECRET = 'development-only-jwt-secret';

export function canAccess(role, permission) {
  const normalizedRole = normalizeAccessValue(role);
  return Boolean(normalizedRole && permissions[permission]?.includes(normalizedRole));
}

function normalizeAccessValue(value) {
  return String(value || '').trim().toLowerCase();
}

/** Normalize the representations shared by JWT actors and UI sessions. */
export function normalizeAccessActor(user = {}) {
  const role = normalizeAccessValue(user.role);
  const level = normalizeAccessValue(user.level);
  const division = normalizeAccessValue(user.division);
  const isAdmin = role === ROLE.ADMIN || level === ROLE.ADMIN || level === 'super_admin';
  const isPimpinan = role === 'pimpinan' || level === 'pimpinan';
  const isAudit = role === 'audit' || level === 'audit';
  const isKeuangan = role === ROLE.KEUANGAN || division.includes('keuangan') || division.includes('finance');
  const isPenerimaan = role === ROLE.PENERIMAAN || division.includes('penerimaan') || division.includes('pengumpulan');
  const isPenyaluran = role === ROLE.PENYALURAN || division.includes('penyaluran') || division.includes('pendistribusian');
  return {
    role,
    level,
    division,
    isAdmin,
    isPimpinan,
    isAudit,
    isKeuangan,
    isPenerimaan,
    isPenyaluran,
  };
}

export function actorCanAccess(user, allowedRoles = []) {
  const actor = normalizeAccessActor(user);
  const normalizedAllowed = allowedRoles.map(normalizeAccessValue);
  if (actor.isAdmin) return true;
  if (normalizedAllowed.includes(actor.role) || normalizedAllowed.includes(actor.level)) return true;
  if (normalizedAllowed.includes(ROLE.PENERIMAAN) && actor.isPenerimaan) return true;
  if (normalizedAllowed.includes(ROLE.PENYALURAN) && actor.isPenyaluran) return true;
  if (normalizedAllowed.includes(ROLE.KEUANGAN) && actor.isKeuangan) return true;
  if (normalizedAllowed.includes('audit') && actor.isAudit) return true;
  if (normalizedAllowed.includes('pimpinan') && actor.isPimpinan) return true;
  return false;
}

export function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ success: false, message: 'Tidak terotentikasi' });
  }
  return next();
}

export function requireAnyRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return requireAuth(req, res, next);
    }
    if (actorCanAccess(req.user, allowedRoles)) {
      return next();
    }
    // Allow audit & pimpinan to read operational resources across divisions
    const method = String(req.method || 'GET').toUpperCase();
    const isRead = method === 'GET' || method === 'HEAD';
    const actor = normalizeAccessActor(req.user);
    const touchesOperational = allowedRoles.some((r) => ['penyaluran', 'penerimaan', 'keuangan', 'surveyor'].includes(normalizeAccessValue(r)));
    if (isRead && touchesOperational && (actor.isAudit || actor.isPimpinan)) {
      return next();
    }

    return res.status(403).json({
      success: false,
      message: `Akses dibatasi. Fitur ini memerlukan hak akses divisi: ${allowedRoles.join(', ')}`
    });
  };
}

export function requireProductionSecret({ jwtSecret = process.env.JWT_SECRET, nodeEnv = process.env.NODE_ENV } = {}) {
  const isUnsafeSecret = !jwtSecret ||
    jwtSecret === REPOSITORY_DEFAULT_JWT_SECRET ||
    jwtSecret === EXAMPLE_JWT_SECRET ||
    jwtSecret === DEVELOPMENT_JWT_SECRET;

  if (nodeEnv === 'production' && isUnsafeSecret) {
    throw new Error('JWT_SECRET must be set to a non-example secret in production.');
  }

  return jwtSecret || DEVELOPMENT_JWT_SECRET;
}
