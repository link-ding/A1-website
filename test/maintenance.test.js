import assert from 'node:assert/strict';
import test from 'node:test';
import middleware from '../middleware.js';
import { isMaintenanceOn, shouldServeMaintenance, retryAfterSeconds } from '../server/maintenance.js';

function withEnv(values, fn) {
  const saved = {};
  for (const key of Object.keys(values)) {
    saved[key] = process.env[key];
    if (values[key] === undefined) delete process.env[key];
    else process.env[key] = values[key];
  }
  try { return fn(); } finally {
    for (const key of Object.keys(saved)) {
      if (saved[key] === undefined) delete process.env[key];
      else process.env[key] = saved[key];
    }
  }
}

const request = (path, method = 'GET') => new Request(`https://academyone.com.au${path}`, { method });
// next() from @vercel/functions marks a pass-through with this header.
const passesThrough = (response) => response.headers.get('x-middleware-next') === '1';

test('maintenance switch only turns on for explicit values', () => {
  for (const value of ['on', 'ON', 'true', '1', 'yes', ' on ']) assert.equal(isMaintenanceOn(value), true, value);
  for (const value of [undefined, '', 'off', 'false', '0', 'no']) assert.equal(isMaintenanceOn(value), false, String(value));
});

test('pages get the maintenance page; admin, API and static files do not', () => {
  for (const path of ['/', '/pricing', '/contact/', '/tutors/kevin/', '/zh/tutors/', '/credit', '/index.html', '/does-not-exist'])
    assert.equal(shouldServeMaintenance(path), true, path);
  for (const path of ['/admin', '/admin.html', '/api/content', '/api/login', '/robots.txt', '/sitemap.xml', '/admin.js', '/assets/academy-one-crest.png', '/data/content.json'])
    assert.equal(shouldServeMaintenance(path), false, path);
});

test('with the switch off, every request passes through', () => {
  withEnv({ MAINTENANCE_MODE: undefined }, () => {
    for (const path of ['/', '/pricing', '/admin', '/api/content'])
      assert.ok(passesThrough(middleware(request(path))), path);
  });
});

test('with the switch on, pages return a 503 with Retry-After and no caching', async () => {
  await withEnv({ MAINTENANCE_MODE: 'on', MAINTENANCE_RETRY_AFTER: undefined }, async () => {
    const response = middleware(request('/pricing'));
    assert.equal(response.status, 503);
    assert.equal(response.headers.get('Retry-After'), '172800');
    assert.equal(response.headers.get('Cache-Control'), 'no-store');
    const html = await response.text();
    assert.match(html, /We'll be back shortly\./);
    assert.match(html, /网站正在更新，很快回来。/);
    assert.match(html, /mailto:operations@academyone\.com\.au/);
    assert.match(html, /Suite 1, Level 11, 815 Pacific Highway/);

    assert.equal(middleware(request('/', 'HEAD')).body, null);
    for (const path of ['/admin', '/api/content', '/robots.txt', '/admin.js'])
      assert.ok(passesThrough(middleware(request(path))), path);
  });
});

test('Retry-After can be overridden and falls back to two days', () => {
  assert.equal(retryAfterSeconds('3600'), 3600);
  assert.equal(retryAfterSeconds(undefined), 172800);
  assert.equal(retryAfterSeconds('soon'), 172800);
  withEnv({ MAINTENANCE_MODE: 'on', MAINTENANCE_RETRY_AFTER: '7200' }, () => {
    assert.equal(middleware(request('/')).headers.get('Retry-After'), '7200');
  });
});
