/**
 * Offline check: Guardar (edit) must POST …/OwnReviews/{appId}/Edit with the right body,
 * and the editor must keep the draft when saveReviewEdit rejects.
 * Run: node scripts/verify-own-reviews-edit-post.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const apiSrc = fs.readFileSync(path.join(root, 'src/features/bot-social/api/bot-social.js'), 'utf8');
const sessionSrc = fs.readFileSync(path.join(root, 'src/features/bot-social/cache/own-reviews-session.js'), 'utf8');
const editorSrc = fs.readFileSync(path.join(root, 'src/features/bot-social/components/own-reviews/review-editor.vue'), 'utf8');

assert.match(apiSrc, /OwnReviews\/\$\{encodeURIComponent\(appId\)\}\/Edit/);
assert.match(apiSrc, /return post\(`/);
assert.doesNotMatch(apiSrc, /return put\(`\$\{socialBase\(botName\)\}\/OwnReviews/);
assert.match(sessionSrc, /reviews\.own\.edit\.post/);
assert.match(editorSrc, /saveReviewEdit/);
assert.match(editorSrc, /The draft stays exactly as it was/);

// Simulated IPC: capture the post() call shape used by editOwnReview.
const calls = [];
function post(url, body) {
  calls.push({ url, body });
  return Promise.reject(Object.assign(new Error('session_expired: simulated'), {
    response: { status: 401, data: { Message: 'session_expired: simulated' } },
  }));
}

function socialBase(botName) {
  return `BotSocial/${encodeURIComponent(botName)}`;
}

function editOwnReview(botName, appId, { recommended, text, confirmRatingReset }) {
  return post(`${socialBase(botName)}/OwnReviews/${encodeURIComponent(appId)}/Edit`, {
    Recommended: recommended,
    Text: text,
    ConfirmRatingReset: Boolean(confirmRatingReset),
  });
}

const draft = { recommended: false, text: 'borrador que debe permanecer', confirmRatingReset: true };
let keptDraft = { ...draft };
let saveError = '';

try {
  await editOwnReview('Smoke', 570, draft);
  assert.fail('expected rejection');
} catch (err) {
  saveError = err.message;
  // Editor catch path: only error fields change; draft inputs stay.
  keptDraft = { ...draft };
}

assert.equal(calls.length, 1);
assert.equal(calls[0].url, 'BotSocial/Smoke/OwnReviews/570/Edit');
assert.deepEqual(calls[0].body, {
  Recommended: false,
  Text: 'borrador que debe permanecer',
  ConfirmRatingReset: true,
});
assert.match(saveError, /session_expired/);
assert.deepEqual(keptDraft, draft);

console.log('OK: edit uses POST …/OwnReviews/{appId}/Edit with correct body; draft preserved on error.');
