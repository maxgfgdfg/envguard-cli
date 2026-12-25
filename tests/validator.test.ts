import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseEnv } from '../src/parser.ts';
import { validateEnv } from '../src/validator.ts';

describe('envguard parser', () => {
  it('parses directives, comments, exports, and quoted values', () => {
    const sample = `
# @type:port
export PORT="8080"

# @optional @type:url
WEBHOOK_URL='https://example.com/hook'
`;
    const parsed = parseEnv(sample);
    assert.equal(parsed.entries.get('PORT'), '8080');
    assert.equal(parsed.entries.get('WEBHOOK_URL'), 'https://example.com/hook');
    assert.equal(parsed.rules[0].type, 'port');
    assert.equal(parsed.rules[0].optional, false);
    assert.equal(parsed.rules[1].type, 'url');
    assert.equal(parsed.rules[1].optional, true);
  });
});

describe('envguard validator', () => {
  const schema = `
# @type:port
PORT=3000
# @type:url
DATABASE_URL=postgres://localhost:5432/app
# @type:boolean
DEBUG=false
# @type:number @optional
MAX_WORKERS=4
SECRET_TOKEN=changeme
`;

  it('passes a valid env file with omitted optional key', () => {
    const env = `
PORT=4000
DATABASE_URL=https://api.example.com
DEBUG=true
SECRET_TOKEN=xyz123
`;
    const report = validateEnv(schema, env);
    assert.equal(report.valid, true);
    assert.equal(report.checkedKeys, 5);
    assert.equal(report.issues.length, 0);
  });

  it('reports missing, empty, and invalid typed values', () => {
    const env = `
PORT=99999
DATABASE_URL=not-a-url
DEBUG=maybe
MAX_WORKERS=abc
`;
    const report = validateEnv(schema, env);
    assert.equal(report.valid, false);
    const byKey = new Map(report.issues.map((i) => [i.key, i.kind]));
    assert.equal(byKey.get('PORT'), 'invalid_type');
    assert.equal(byKey.get('DATABASE_URL'), 'invalid_type');
    assert.equal(byKey.get('DEBUG'), 'invalid_type');
    assert.equal(byKey.get('MAX_WORKERS'), 'invalid_type');
    assert.equal(byKey.get('SECRET_TOKEN'), 'missing');
  });

  it('flags unknown keys only when strict mode is enabled', () => {
    const env = `
PORT=3000
DATABASE_URL=postgres://localhost:5432/app
DEBUG=0
SECRET_TOKEN=ok
EXTRA_KEY=surprise
`;
    assert.equal(validateEnv(schema, env, { strict: false }).valid, true);
    const strictReport = validateEnv(schema, env, { strict: true });
    assert.equal(strictReport.valid, false);
    assert.equal(strictReport.issues[0].kind, 'unknown');
    assert.equal(strictReport.issues[0].key, 'EXTRA_KEY');
  });
});
