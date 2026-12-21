import test from 'node:test';
import assert from 'node:assert/strict';
import { createSession, credentialsAreValid, getSession, sessionCookie } from '../server/auth.js';
import { defaultContent, migrateContent, validateContent } from '../server/content.js';
import contentHandler from '../api/content.js';

test('accepts both Academy One admin emails with the requested password', () => {
  assert.equal(credentialsAreValid('operations@academyone.com.au', 'admin'), true);
  assert.equal(credentialsAreValid('ADMIN@academyone.com.au', 'admin'), true);
  assert.equal(credentialsAreValid('someone@example.com', 'admin'), false);
  assert.equal(credentialsAreValid('operations@academyone.com.au', 'wrong'), false);
});

test('rejects production login when secure credentials are not configured', () => {
  const previous = {
    vercel: process.env.VERCEL,
    password: process.env.ADMIN_PASSWORD,
    secret: process.env.ADMIN_SESSION_SECRET
  };
  process.env.VERCEL = '1';
  delete process.env.ADMIN_PASSWORD;
  delete process.env.ADMIN_SESSION_SECRET;
  try {
    assert.equal(credentialsAreValid('operations@academyone.com.au', 'admin'), false);
  } finally {
    if (previous.vercel === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = previous.vercel;
    if (previous.password === undefined) delete process.env.ADMIN_PASSWORD;
    else process.env.ADMIN_PASSWORD = previous.password;
    if (previous.secret === undefined) delete process.env.ADMIN_SESSION_SECRET;
    else process.env.ADMIN_SESSION_SECRET = previous.secret;
  }
});

test('creates and verifies a signed session cookie', () => {
  const loginRequest = new Request('https://academyone.example/api/login');
  const cookie = sessionCookie(createSession('operations@academyone.com.au'), loginRequest).split(';')[0];
  const request = new Request('https://academyone.example/api/session', { headers: { cookie } });
  assert.equal(getSession(request)?.email, 'operations@academyone.com.au');
});

test('validates bilingual tutors and prices', () => {
  const valid = validateContent(defaultContent);
  assert.equal(valid.tutors.length, 16);
  assert.equal(valid.tutors.at(-1).en.name, 'Ryan Mach');
  assert.equal(valid.tutors.at(-1).group, 'humanities');
  assert.equal(valid.groupClasses.english, 75);
  assert.throws(() => validateContent({ ...defaultContent, groupClasses: { english: -1, mathematics: 85 } }), /greater than 0/);
  const missingChineseName = structuredClone(defaultContent);
  missingChineseName.tutors[0].zh.name = '';
  assert.throws(() => validateContent(missingChineseName), /name is required/);
});

test('allows new tutors and editable pricing rows', () => {
  const input = structuredClone(defaultContent);
  input.tutors.push({
    id: 'new-tutor',
    group: 'maths',
    hidden: false,
    en: { name: 'New Tutor' },
    zh: { name: '新导师' }
  });
  input.pricing.english.push({ id: 'new-rate', labelEn: 'New Tutor', labelZh: '新导师', values: [90, 100] });
  const valid = validateContent(input);
  assert.equal(valid.tutors.at(-1).en.name, 'New Tutor');
  assert.equal(valid.tutors.at(-1).group, 'maths');
  assert.deepEqual(valid.pricing.english.at(-1).values, [90, 100]);
  input.tutors.at(-1).group = 'humanities';
  assert.equal(validateContent(input).tutors.at(-1).group, 'humanities');
});

test('migrates the previous visibility and fixed-price format', () => {
  const legacy = {
    removedTutors: ['Kevin'],
    pricing: Object.fromEntries(Object.entries(defaultContent.pricing).map(([subject, rows]) => [
      subject,
      rows.map((row) => ({ key: row.id, values: row.values }))
    ])),
    groupClasses: defaultContent.groupClasses,
    updatedAt: null
  };
  const migrated = validateContent(legacy);
  assert.equal(migrated.tutors.find((tutor) => tutor.en.name === 'Kevin Zhang').hidden, true);
  assert.equal(migrated.pricing.english[0].labelEn, 'Academic Tutor');
  assert.equal(migrated.pricing.humanitiesScience[0].labelEn, 'Senior Tutor');
  assert.deepEqual(migrated.pricing.economicsBusiness[0].values, [null, 110]);
});

test('adds tutors introduced after content was last saved without touching saved edits', () => {
  const saved = structuredClone(defaultContent);
  saved.tutors = saved.tutors.filter((tutor) => tutor.id !== 'ryan');
  saved.tutors[0].hidden = true;
  saved.tutors.push({ id: 'tutor-added-in-admin', group: 'maths', hidden: false, en: { name: 'Admin Tutor' }, zh: { name: '后台导师' } });
  const valid = validateContent(saved);
  assert.equal(valid.tutors.length, 17);
  assert.equal(valid.tutors[0].hidden, true);
  assert.equal(valid.tutors.at(-2).id, 'tutor-added-in-admin');
  assert.equal(valid.tutors.at(-1).id, 'ryan');
  assert.equal(validateContent(valid).tutors.length, 17);
});

test('adds the Economics & Business Studies table to content saved before it existed', () => {
  const saved = structuredClone(defaultContent);
  delete saved.pricing.economicsBusiness;
  const valid = validateContent(saved);
  assert.deepEqual(valid.pricing.economicsBusiness, [
    { id: 'senior', labelEn: 'Senior Tutor', labelZh: '资深导师 Senior Tutor', values: [null, 110] }
  ]);
});

test('migrates four-value pricing rows to entire-term rates', () => {
  const input = structuredClone(defaultContent);
  input.pricing.english[0].values = [95, 105, 125, 135];
  const valid = validateContent(input);
  assert.deepEqual(valid.pricing.english[0].values, [95, 105]);
});

test('content endpoint blocks unauthenticated writes', async () => {
  const request = new Request('https://academyone.example/api/content', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(defaultContent)
  });
  const response = await contentHandler.fetch(request);
  assert.equal(response.status, 401);
});

test('migrates content saved before the 2027 information pack', () => {
  const saved = structuredClone(defaultContent);
  saved.version = 3;
  saved.tutors = saved.tutors.filter((tutor) => !['amber', 'ryan-you'].includes(tutor.id)).reverse();
  const kevin = saved.tutors.find((tutor) => tutor.id === 'kevin');
  kevin.en = { name: 'Kevin Z', role: 'Tutor in Charge', bio: 'Old biography', result: 'Old result' };
  saved.tutors.find((tutor) => tutor.id === 'joshua').hidden = false;
  saved.pricing.english[0].values = [95, 105];
  saved.pricing.humanitiesScience = [{ id: 'junior', labelEn: 'Junior Tutor', labelZh: '初级导师', values: [85, 95] }];
  saved.tutors.push({ id: 'tutor-added-in-admin', group: 'maths', hidden: false, en: { name: 'Admin Tutor' }, zh: { name: '后台导师' } });
  const valid = validateContent(migrateContent(saved));
  assert.equal(valid.version, 4);
  assert.deepEqual(valid.tutors.slice(0, 3).map((tutor) => tutor.id), ['kevin', 'dr-yvonne', 'alexander']);
  assert.ok(valid.tutors.some((tutor) => tutor.id === 'amber') && valid.tutors.some((tutor) => tutor.id === 'ryan-you'));
  const migratedKevin = valid.tutors.find((tutor) => tutor.id === 'kevin');
  assert.equal(migratedKevin.en.name, 'Kevin Z');
  assert.equal(migratedKevin.en.role, 'Founder / Senior Tutor');
  assert.match(migratedKevin.en.experience, /founded Academy One/);
  assert.equal(valid.tutors.find((tutor) => tutor.id === 'joshua').hidden, true);
  assert.equal(valid.tutors.at(-1).id, 'tutor-added-in-admin');
  assert.deepEqual(valid.pricing.english[0].values, [100, 110]);
  assert.equal(valid.pricing.english[1].plus, true);
  assert.deepEqual(valid.pricing.humanitiesScience, [{ id: 'senior', labelEn: 'Senior Tutor', labelZh: '资深导师 Senior Tutor', values: [95, 105] }]);
  const edited = structuredClone(valid);
  edited.tutors[0].en.role = 'Edited after migration';
  edited.tutors.find((tutor) => tutor.id === 'joshua').hidden = false;
  edited.pricing.english[0].values = [105, 115];
  const again = validateContent(migrateContent(edited));
  assert.equal(again.tutors[0].en.role, 'Edited after migration');
  assert.equal(again.tutors.find((tutor) => tutor.id === 'joshua').hidden, false);
  assert.deepEqual(again.pricing.english[0].values, [105, 115]);
});
