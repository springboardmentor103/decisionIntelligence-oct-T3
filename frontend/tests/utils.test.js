import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import {
  hasErrors,
  isValidEmail,
  LIMITS,
  validateComment,
  validateDecision,
  validateFeedback,
  validateLogin,
  validateRegistration,
  validateReportReason,
  validateVoteSelection,
} from '../src/utils/validation.js';
import {
  clearAuthStorage,
  getStoredToken,
  getStoredUser,
  safeGetItem,
  safeParseJSON,
  safeSetItem,
} from '../src/utils/storage.js';
import {
  getApiErrorMessage,
  isConflictError,
  isNotFoundError,
  isUnauthorizedError,
  toSafeArray,
  toSafeString,
} from '../src/utils/errors.js';

// Minimal in-memory Web Storage implementation so the storage helpers can be
// exercised without a browser.
const createMemoryStorage = () => {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => {
      store.set(key, String(value));
    },
    removeItem: (key) => {
      store.delete(key);
    },
    clear: () => {
      store.clear();
    },
  };
};

globalThis.window = { localStorage: createMemoryStorage() };

beforeEach(() => {
  globalThis.window.localStorage = createMemoryStorage();
});

test('hasErrors detects nested validation errors', () => {
  assert.equal(hasErrors({}), false);
  assert.equal(hasErrors({ email: '' }), false);
  assert.equal(hasErrors({ email: 'Required.' }), true);
  assert.equal(hasErrors({ optionErrors: { 0: 'Duplicate.' } }), true);
});

test('isValidEmail accepts normal addresses and rejects malformed ones', () => {
  assert.equal(isValidEmail('user@example.com'), true);
  assert.equal(isValidEmail('  user@example.com  '), true);
  assert.equal(isValidEmail('user@example'), false);
  assert.equal(isValidEmail('user@@example.com'), false);
  assert.equal(isValidEmail(''), false);
});

test('validateLogin requires a valid email and a password', () => {
  const errors = validateLogin({ email: '', password: '' });
  assert.ok(errors.email);
  assert.ok(errors.password);

  assert.equal(
    hasErrors(validateLogin({ email: 'user@example.com', password: 'secret' })),
    false
  );
});

test('validateRegistration rejects mismatched passwords and short names', () => {
  const errors = validateRegistration({
    name: 'A',
    email: 'user@example.com',
    password: 'short',
    confirmPassword: 'different',
  });

  assert.ok(errors.name);
  assert.ok(errors.password);
  assert.equal(errors.confirmPassword, 'Passwords do not match.');
});

test('validateDecision enforces title, options, duplicates, and deadline', () => {
  const tooShort = validateDecision({
    title: 'abc',
    category: 'Technology',
    choiceType: 'SINGLE',
    options: [{ text: 'One' }, { text: 'Two' }],
  });
  assert.ok(tooShort.title);

  const duplicateOptions = validateDecision({
    title: 'A valid decision title',
    category: 'Technology',
    choiceType: 'SINGLE',
    options: [{ text: 'Same' }, { text: ' same ' }],
  });
  assert.ok(duplicateOptions.optionErrors);

  const tooFewOptions = validateDecision({
    title: 'A valid decision title',
    category: 'Technology',
    choiceType: 'SINGLE',
    options: [{ text: 'Only one' }],
  });
  assert.ok(tooFewOptions.options);

  const pastDeadline = validateDecision({
    title: 'A valid decision title',
    category: 'Technology',
    choiceType: 'SINGLE',
    deadline: '2000-01-01T00:00',
    options: [{ text: 'One' }, { text: 'Two' }],
  });
  assert.equal(pastDeadline.deadline, 'The deadline must be in the future.');

  const valid = validateDecision({
    title: 'A valid decision title',
    category: 'Technology',
    choiceType: 'MULTIPLE',
    options: [{ text: 'One' }, { text: 'Two' }],
  });
  assert.equal(hasErrors(valid), false);
});

test('validateVoteSelection enforces single/multiple choice and availability', () => {
  assert.ok(validateVoteSelection([]));
  assert.ok(validateVoteSelection([1, 2], { choiceType: 'SINGLE' }));
  assert.equal(
    validateVoteSelection([1, 2], { choiceType: 'MULTIPLE' }),
    ''
  );
  assert.equal(
    validateVoteSelection([3], {
      choiceType: 'SINGLE',
      availableOptionIds: [1, 2],
    }),
    'One of your selections is no longer available. Refresh and try again.'
  );
});

test('validateComment and validateReportReason enforce length limits', () => {
  assert.equal(validateComment('   '), 'Comment cannot be empty.');
  assert.ok(validateComment('x'.repeat(LIMITS.commentMax + 1)));
  assert.equal(validateComment('Hello'), '');

  assert.ok(validateReportReason(''));
  assert.ok(validateReportReason('bad'));
  assert.equal(validateReportReason('This is spam content'), '');
});

test('validateFeedback validates rating and message', () => {
  const errors = validateFeedback({ rating: 0, message: 'bad' });
  assert.ok(errors.rating);
  assert.ok(errors.message);

  const valid = validateFeedback({ rating: 4, message: 'Great experience!' });
  assert.equal(hasErrors(valid), false);
});

test('safeParseJSON returns fallbacks for malformed input', () => {
  assert.deepEqual(safeParseJSON('{"a":1}'), { a: 1 });
  assert.deepEqual(safeParseJSON('{not json', { safe: true }), { safe: true });
  assert.equal(safeParseJSON('', 'fallback'), 'fallback');
  assert.deepEqual(safeParseJSON({ a: 1 }), { a: 1 });
});

test('storage helpers round-trip values and survive malformed user data', () => {
  assert.equal(safeSetItem('token', '  abc.def  '), true);
  assert.equal(safeGetItem('token'), '  abc.def  ');
  assert.equal(getStoredToken(), 'abc.def');

  globalThis.window.localStorage.setItem('user', '{broken json');
  assert.deepEqual(getStoredUser(), {});

  globalThis.window.localStorage.setItem('user', '["not", "an", "object"]');
  assert.deepEqual(getStoredUser(), {});

  globalThis.window.localStorage.setItem('user', '{"name":"Ada"}');
  assert.deepEqual(getStoredUser(), { name: 'Ada' });

  clearAuthStorage();
  assert.equal(getStoredToken(), null);
  assert.deepEqual(getStoredUser(), {});
});

test('storage helpers do not throw when storage access is denied', () => {
  globalThis.window.localStorage = {
    getItem: () => {
      throw new Error('denied');
    },
    setItem: () => {
      throw new Error('denied');
    },
    removeItem: () => {
      throw new Error('denied');
    },
  };

  assert.equal(safeGetItem('token', 'fallback'), 'fallback');
  assert.equal(safeSetItem('token', 'value'), false);
  assert.equal(getStoredToken(), null);
  assert.deepEqual(getStoredUser(), {});
  assert.doesNotThrow(() => clearAuthStorage());
});

test('getApiErrorMessage extracts safe messages from varied error shapes', () => {
  assert.equal(
    getApiErrorMessage({ response: { data: { message: 'Bad request' } } }),
    'Bad request'
  );
  assert.equal(
    getApiErrorMessage({ response: { data: { error: 'Conflict' } } }),
    'Conflict'
  );
  assert.equal(getApiErrorMessage({ response: { data: 'Plain text' } }), 'Plain text');
  assert.equal(getApiErrorMessage({ code: 'ECONNABORTED' }), 'The request timed out. Please check your connection and try again.');
  assert.equal(
    getApiErrorMessage({ message: 'Network Error' }),
    'Unable to reach the server. Please check your connection and try again.'
  );
  assert.equal(getApiErrorMessage(null, 'Fallback'), 'Fallback');
  assert.equal(getApiErrorMessage('Direct message'), 'Direct message');
});

test('isUnauthorizedError and isConflictError detect status codes', () => {
  assert.equal(isUnauthorizedError({ response: { status: 401 } }), true);
  assert.equal(isUnauthorizedError({ response: { status: 403 } }), false);
  assert.equal(isConflictError({ response: { status: 409 } }), true);
  assert.equal(isConflictError({}), false);
});

test('isNotFoundError detects only 404 responses', () => {
  assert.equal(isNotFoundError({ response: { status: 404 } }), true);
  assert.equal(isNotFoundError({ response: { status: 403 } }), false);
  assert.equal(isNotFoundError({ response: { status: 500 } }), false);
  assert.equal(isNotFoundError({}), false);
  assert.equal(isNotFoundError(null), false);
});

test('toSafeArray and toSafeString coerce defensively', () => {
  assert.deepEqual(toSafeArray([1, 2]), [1, 2]);
  assert.deepEqual(toSafeArray(null), []);
  assert.deepEqual(toSafeArray({ length: 1 }), []);
  assert.equal(toSafeString('x'), 'x');
  assert.equal(toSafeString(null), '');
  assert.equal(toSafeString(42), '42');
});
