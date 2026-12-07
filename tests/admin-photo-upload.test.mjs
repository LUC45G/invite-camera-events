import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync, readdirSync } from 'node:fs';
import sharp from 'sharp';
import { PGlite } from '@electric-sql/pglite';
import { state, request } from './helpers/setup-environment.mjs';

const upload = await import('../app/api/admin/photos/upload/route.ts');
const setup = await import('../app/api/admin/setup/route.ts');
const gallery = await import('../app/api/photos/route.ts');
const moderation = await import('../app/api/admin/photos/route.ts');
const { adminPhotoError, MAX_ADMIN_PHOTO_BYTES } = await import('../lib/admin-upload.ts');
const db = new PGlite();
let image;
const input = { name: 'Precarga', starts_at: '2027-11-05T20:00:00-03:00', reveal_at: '2027-11-07T12:00:00-03:00', access_mode: 'invitations', max_photos_per_session: 24, families: [{ name: 'Familia', max_photos: 24 }] };
function photoRequest(file = new File([image], 'photo.png', { type: 'image/png' })) {
  const form = new FormData();
  form.set('file', file);
  form.set('slug', 'foreign-event'); // Client input cannot choose the destination event.
  return new Request('http://local/api/admin/photos/upload', { method: 'POST', body: form });
}
test.before(async () => {
  state.db = db;
  await db.exec(readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8').replace('CREATE EXTENSION IF NOT EXISTS "pgcrypto";', ''));
  for (const file of readdirSync(new URL('../db/migrations/', import.meta.url)).filter(f => f.endsWith('.sql')).sort()) await db.exec(readFileSync(new URL('../db/migrations/' + file, import.meta.url), 'utf8'));
  image = await sharp({ create: { width: 16, height: 16, channels: 3, background: '#ffffff' } }).png().toBuffer();
});
test.beforeEach(async () => {
  await db.exec('TRUNCATE events CASCADE');
  Object.assign(state, { admin: true, queries: [], broadcasts: [], uploadCalls: [], cloudCalls: [], resourceError: null, uploadError: null, cloudResult: null, serverScore: 0.1 });
  assert.equal((await setup.PUT(request(input))).status, 201);
  state.queries = [];
});
test.after(() => db.close());

test('admin authentication, installation identity and setup/deletion are required before uploading', async () => {
  state.admin = false;
  assert.equal((await upload.POST(photoRequest())).status, 401);
  assert.equal(state.queries.length, 0);
  state.admin = true;
  for (const update of ["setup_complete = false", "setup_complete = true, deletion_pending = true", "deletion_pending = false, deployment_id = 'other-installation'"]) {
    await db.exec('UPDATE events SET ' + update);
    assert.equal((await upload.POST(photoRequest())).status, 404);
  }
  assert.equal(state.uploadCalls.length, 0);
});

test('both access modes use their existing folder and autoapprove regardless of NSFW or upload window', async () => {
  for (const mode of ['invitations', 'public_qr']) {
    await db.exec('TRUNCATE events CASCADE');
    const modeInput = { ...input, access_mode: mode };
    if (mode === 'public_qr') delete modeInput.families;
    assert.equal((await setup.PUT(request(modeInput))).status, 201);
    await db.exec('UPDATE events SET upload_open = false');
    for (const score of [0, 0.95, null]) {
      state.serverScore = score;
      const response = await upload.POST(photoRequest());
      assert.equal(response.status, 200);
      const result = await response.json();
      assert.equal(result.nsfwScore, score);
      const [photo] = (await db.query('SELECT * FROM photos WHERE id = $1', [result.id])).rows;
      assert.equal(photo.status, 'approved');
      assert.equal(photo.nsfw_score, score);
      assert.equal(photo.test_run_id, null);
      assert.equal(photo.authorization_id, null);
      assert.equal(photo.upload_session_id, null);
      assert.equal(photo.table_qr_id, null);
      assert.ok(photo.cloudinary_public_id.startsWith(`weddings/nuestra-boda/${mode === 'public_qr' ? 'public' : 'table'}/upload-`));
      assert.equal(state.uploadCalls.at(-1).overwrite, false);
      assert.equal(state.broadcasts.at(-1).id, photo.id);
    }
    assert.equal((await db.query('SELECT count(*)::int AS n FROM upload_sessions')).rows[0].n, 0);
    assert.equal((await db.query('SELECT count(*)::int AS n FROM upload_authorizations')).rows[0].n, 0);
    if (mode === 'invitations') assert.equal((await db.query('SELECT legacy_photo_count FROM table_qrs')).rows[0].legacy_photo_count, 0);
    const response = await gallery.GET(new Request('http://local/api/photos?slug=nuestra-boda'));
    assert.equal((await response.json()).photos.length, 3);
  }
});

test('validates file size, decoded format and multipart body before Cloudinary, including chunked requests', async () => {
  assert.equal(adminPhotoError({ size: MAX_ADMIN_PHOTO_BYTES, type: 'image/jpeg' }), null);
  assert.ok(adminPhotoError({ size: MAX_ADMIN_PHOTO_BYTES + 1, type: 'image/jpeg' }));
  for (const file of [new File([], 'empty.png', { type: 'image/png' }), new File(['<svg/>'], 'x.svg', { type: 'image/svg+xml' }), new File(['not a PNG'], 'fake.png', { type: 'image/png' }), new File([new Uint8Array(MAX_ADMIN_PHOTO_BYTES + 1)], 'large.png', { type: 'image/png' })]) {
    assert.ok([400, 413].includes((await upload.POST(photoRequest(file))).status));
  }
  const body = new ReadableStream({ start(controller) { controller.enqueue(new Uint8Array(MAX_ADMIN_PHOTO_BYTES + 65537)); controller.close(); } });
  assert.equal((await upload.POST(new Request('http://local/api', { method: 'POST', body, duplex: 'half' }))).status, 413);
  assert.equal(state.uploadCalls.length, 0);
});

test('cloud errors and resource verification failures do not insert or broadcast and clean up the resource', async () => {
  for (const error of ['uploadError', 'resourceError']) {
    state[error] = new Error('test failure');
    assert.equal((await upload.POST(photoRequest())).status, 502);
    state[error] = null;
  }
  assert.equal(state.cloudCalls.length, 2);
  assert.equal(state.broadcasts.length, 0);
  assert.equal((await db.query('SELECT count(*)::int AS n FROM photos')).rows[0].n, 0);
});

test('SQL failure cleans up the upload and reports cleanup failures with its resource ID', async () => {
  await db.exec("CREATE FUNCTION fail_admin_insert() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'insert failed'; END $$; CREATE TRIGGER fail_admin_insert BEFORE INSERT ON photos FOR EACH ROW EXECUTE FUNCTION fail_admin_insert();");
  const original = console.error;
  const logs = [];
  console.error = (...args) => logs.push(args.join(' '));
  try {
    assert.equal((await upload.POST(photoRequest())).status, 502);
    state.cloudResult = new Error('cleanup failed');
    assert.equal((await upload.POST(photoRequest())).status, 502);
    assert.equal(state.cloudCalls.length, 2);
    assert.match(logs[0], /weddings\/nuestra-boda\/table\/upload-/);
    assert.equal(state.broadcasts.length, 0);
  } finally {
    console.error = original;
    await db.exec('DROP TRIGGER fail_admin_insert ON photos; DROP FUNCTION fail_admin_insert();');
  }
});

test('preloaded photos leave the live list when rejected and are removed from Cloudinary on deletion', async () => {
  const { id } = await (await upload.POST(photoRequest())).json();
  assert.equal((await moderation.POST(request({ id, action: 'reject' }))).status, 200);
  assert.equal((await (await gallery.GET(new Request('http://local/api/photos?slug=nuestra-boda'))).json()).photos.length, 0);
  assert.equal((await moderation.POST(request({ id, action: 'delete' }))).status, 200);
  assert.equal(state.cloudCalls.length, 1);
  assert.equal((await db.query('SELECT count(*)::int AS n FROM photos')).rows[0].n, 0);
});
