import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import './helpers/setup-environment.mjs';
const { AdminQuickLinks } = await import('../components/AdminQuickLinks.tsx');

test('quick links use same-origin single-event aliases, new tabs and keep the landing even for public QR events', () => {
  for (const accessMode of ['invitations', 'public_qr']) {
    const html = renderToStaticMarkup(createElement(AdminQuickLinks, { accessMode, publicToken: 'public & token' }));
    const destinations = [...html.matchAll(/href="([^"]*)"/g)].map(match => match[1]);
    assert.deepEqual(destinations, ['/live', '/galeria', '/', accessMode === 'public_qr' ? '/upload?qr=public%20%26%20token' : '/upload']);
    assert.equal((html.match(/target="_blank" rel="noopener noreferrer"/g) ?? []).length, 4);
    assert.equal((html.match(/abre en otra pestaña/g) ?? []).length, 4);
    assert.ok(html.includes('aria-label="Páginas del evento"'));
    assert.ok(html.includes('aria-expanded="true"'));
    assert.equal(html.includes('se requiere el QR de una familia'), accessMode === 'invitations');
  }
});

test('missing public token falls back to the QR entry page without inventing an authorization', () => {
  const html = renderToStaticMarkup(createElement(AdminQuickLinks, { accessMode: 'public_qr', publicToken: null }));
  assert.ok(html.includes('href="/upload"'));
  assert.ok(!html.includes('?qr='));
});
