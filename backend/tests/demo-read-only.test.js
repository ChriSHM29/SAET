const test = require('node:test');
const assert = require('node:assert/strict');
const { demoReadOnly } = require('../middleware/demo-read-only');

const execute = (method, path) => {
  let nextCalled = false;
  let statusCode;
  let body;
  const req = { method, path };
  const res = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(payload) {
      body = payload;
      return this;
    }
  };
  demoReadOnly(req, res, () => { nextCalled = true; });
  return { nextCalled, statusCode, body };
};

test.beforeEach(() => {
  process.env.APP_DEMO_READ_ONLY = 'true';
});

test.after(() => {
  delete process.env.APP_DEMO_READ_ONLY;
});

test('permite consultas, login y verificación QR en la demo', () => {
  assert.equal(execute('GET', '/api/operators').nextCalled, true);
  assert.equal(execute('POST', '/api/auth/login').nextCalled, true);
  assert.equal(execute('POST', '/api/qr/verify').nextCalled, true);
});

test('rechaza operaciones que modifican datos', () => {
  for (const [method, path] of [
    ['POST', '/api/operators'],
    ['PUT', '/api/operators/1'],
    ['PATCH', '/api/operators/1/status'],
    ['DELETE', '/api/operators/1'],
    ['POST', '/api/qr/generate'],
    ['POST', '/api/auth/change-password']
  ]) {
    const result = execute(method, path);
    assert.equal(result.statusCode, 403);
    assert.equal(result.body.code, 'DEMO_READ_ONLY');
    assert.equal(result.nextCalled, false);
  }
});

test('mantiene las escrituras disponibles cuando el modo demo está desactivado', () => {
  process.env.APP_DEMO_READ_ONLY = 'false';
  assert.equal(execute('DELETE', '/api/operators/1').nextCalled, true);
});
