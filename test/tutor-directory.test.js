import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';

for (const language of ['en', 'zh']) {
  test(`${language} tutor directory renders saved profiles and excludes hidden tutors`, async () => {
    const script = await readFile(new URL('../assets/seo-pages.js', import.meta.url), 'utf8');
    const directory = { innerHTML: 'old profiles' };
    const profile = { name: 'Dr New Tutor', role: 'Senior', tag: 'Maths', subject: 'Updated subject', hook: '<img onerror="bad">', qual: 'Updated qualification', bio: 'Updated biography', result: 'Updated results' };
    const calls = [];
    runInNewContext(script, {
      document: {
        documentElement: { lang: language },
        querySelector: selector => selector === '.directory' ? directory : null,
        querySelectorAll: () => []
      },
      window: {}, navigator: {}, localStorage: { getItem: () => language },
      location: { pathname: '/tutors/' }, console,
      fetch: async (url, options) => {
        calls.push({ url, options });
        return { ok: true, json: async () => ({ tutors: [
          { id: 'new-tutor', hidden: false, en: profile, zh: { ...profile, name: '新导师', bio: '更新简介' } },
          { id: 'hidden-tutor', hidden: true, en: profile, zh: profile }
        ] }) };
      }
    });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(calls[0].url, '/api/content');
    assert.equal(calls[0].options.cache, 'no-store');
    assert.match(directory.innerHTML, /id="new-tutor"/);
    assert.doesNotMatch(directory.innerHTML, /hidden-tutor|old profiles|<img/);
    assert.match(directory.innerHTML, /&lt;img/);
    assert.match(directory.innerHTML, language === 'en' ? /<h2>New<\/h2>/ : /<h2>新导师<\/h2>/);
    assert.match(directory.innerHTML, language === 'en' ? /href="\/tutors\/new\/"/ : /href="\/zh\/tutors\/new\/"/);
  });
}

for (const language of ['en', 'zh']) {
  test(`${language} tutor profile template fills a saved tutor from the URL slug`, async () => {
    const script = await readFile(new URL('../assets/seo-pages.js', import.meta.url), 'utf8');
    const fields = {};
    const field = name => (fields[name] ||= { textContent: '' });
    const profileSection = { dataset: {}, hidden: false, hasAttribute: name => name === 'data-tutor-template' };
    const profile = { name: 'Dr New Tutor', role: 'Senior', tag: 'Maths', subject: 'Maths 7–12', hook: 'Hook', qual: 'PhD', bio: 'Biography', result: 'Results' };
    let replaced;
    runInNewContext(script, {
      document: {
        documentElement: { lang: language },
        title: '',
        querySelector: selector => selector === '.tutor-profile' ? profileSection : null,
        querySelectorAll: selector => {
          const match = selector.match(/^\[data-field="(\w+)"\]$/);
          return match ? [field(match[1])] : [];
        }
      },
      window: {}, navigator: {}, localStorage: { getItem: () => language },
      location: { pathname: language === 'en' ? '/tutors/new/' : '/zh/tutors/new/', replace: url => { replaced = url; } }, console,
      fetch: async () => ({ ok: true, json: async () => ({ tutors: [
        { id: 'other', hidden: false, en: { ...profile, name: 'Other' }, zh: profile },
        { id: 'new-tutor', hidden: false, en: profile, zh: { ...profile, bio: '中文简介' } }
      ] }) })
    });
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(replaced, undefined);
    assert.equal(fields.name.textContent, 'New');
    assert.equal(fields.bio.textContent, language === 'en' ? 'Biography' : '中文简介');
    assert.equal(profileSection.hidden, false);
  });
}

test('every visible tutor has English and Chinese profile pages linked from the directory', async () => {
  const content = JSON.parse(await readFile(new URL('../data/default-content.json', import.meta.url), 'utf8'));
  const directory = await readFile(new URL('../tutors/index.html', import.meta.url), 'utf8');
  const sitemap = await readFile(new URL('../sitemap.xml', import.meta.url), 'utf8');
  const kevin = await readFile(new URL('../tutors/kevin/index.html', import.meta.url), 'utf8');
  assert.match(kevin, /<h1 data-field="name">Kevin<\/h1>/);
  assert.match(kevin, /data-tutor-id="kevin"/);
  assert.match(kevin, /<link rel="canonical" href="https:\/\/academyone\.com\.au\/tutors\/kevin\/">/);
  assert.match(kevin, /hreflang="zh-Hans-AU" href="https:\/\/academyone\.com\.au\/zh\/tutors\/kevin\/"/);
  assert.doesNotMatch(kevin, /Kevin Zhang/);
  for (const tutor of content.tutors.filter(tutor => !tutor.hidden)) {
    const slug = tutor.en.name.replace(/^Dr\s+/i, '').trim().split(/\s+/)[0].toLowerCase();
    assert.match(directory, new RegExp(`href="/tutors/${slug}/"`));
    assert.match(sitemap, new RegExp(`/tutors/${slug}/</loc>`));
    assert.match(sitemap, new RegExp(`/zh/tutors/${slug}/</loc>`));
    await readFile(new URL(`../tutors/${slug}/index.html`, import.meta.url), 'utf8');
    await readFile(new URL(`../zh/tutors/${slug}/index.html`, import.meta.url), 'utf8');
  }
});
