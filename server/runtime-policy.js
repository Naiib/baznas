export function requiresPostgres(env = process.env) {
  return env.NODE_ENV === 'production';
}

export function allowsDemoSeed(env = process.env) {
  if (env.ALLOW_DEMO_SEED === 'true' || env.FORCE_DEMO_SEED === 'true') return true;
  return !requiresPostgres(env);
}
