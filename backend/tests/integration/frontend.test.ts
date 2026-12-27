import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { Application } from 'express';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

const WEBSITE = 'https://other-site.example';

/** Loads the app again with these environment variables. */
const loadApp = async (env: Record<string, string>): Promise<Application> => {
  Object.entries(env).forEach(([key, value]) => vi.stubEnv(key, value));
  vi.resetModules();
  const { default: app } = await import('../../src/app');
  vi.unstubAllEnvs();
  return app;
};

describe('serving the website from the backend', () => {
  let dir: string;
  let app: Application;

  beforeAll(async () => {
    dir = mkdtempSync(path.join(tmpdir(), 'planora-site-'));
    mkdirSync(path.join(dir, 'assets'));
    writeFileSync(path.join(dir, 'index.html'), '<title>Planora</title>');
    writeFileSync(path.join(dir, 'assets', 'app-123.js'), 'console.log(1)');
    app = await loadApp({ FRONTEND_DIR: dir, NODE_ENV: 'production' });
  }, 60_000);

  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it.each(['/', '/login', '/projects/5'])('GET %s returns the page', async (url) => {
    const res = await request(app).get(url);

    expect(res.status).toBe(200);
    expect(res.text).toContain('<title>Planora</title>');
    expect(res.headers['cache-control']).toBe('no-cache');
  });

  it('serves built files with long caching, and 404 for missing ones', async () => {
    const found = await request(app).get('/assets/app-123.js');
    expect(found.status).toBe(200);
    expect(found.headers['cache-control']).toContain('immutable');

    expect((await request(app).get('/assets/old-999.js')).status).toBe(404);
  });

  it('still answers unknown API addresses with a JSON 404', async () => {
    const res = await request(app).get('/api/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  it('in production, does not allow other websites to call the API', async () => {
    const res = await request(app).get('/api/health').set('Origin', WEBSITE);

    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });
});

describe('CORS_ORIGIN', () => {
  it('allows only the listed websites', async () => {
    const app = await loadApp({ NODE_ENV: 'production', CORS_ORIGIN: `https://planora.example, ${WEBSITE}` });

    const allowed = await request(app).get('/api/health').set('Origin', WEBSITE);
    expect(allowed.headers['access-control-allow-origin']).toBe(WEBSITE);

    const refused = await request(app).get('/api/health').set('Origin', 'https://evil.example');
    expect(refused.headers['access-control-allow-origin']).toBeUndefined();
  }, 60_000);

  it('allows any website during development', async () => {
    const app = await loadApp({ NODE_ENV: 'development' });

    const res = await request(app).get('/api/health').set('Origin', WEBSITE);
    expect(res.headers['access-control-allow-origin']).toBe(WEBSITE);
  }, 60_000);
});
