import { parseEnv } from './parser.ts';
import type { EnvValueType } from './parser.ts';

export type IssueKind = 'missing' | 'empty' | 'invalid_type' | 'unknown';

export interface ValidationIssue {
  key: string;
  kind: IssueKind;
  message: string;
  expectedType?: EnvValueType;
}

export interface ValidationReport {
  valid: boolean;
  checkedKeys: number;
  issues: ValidationIssue[];
}

export interface ValidateOptions {
  strict?: boolean;
}

function checkValueType(value: string, expectedType: EnvValueType): boolean {
  switch (expectedType) {
    case 'string':
      return value.length > 0;
    case 'number':
      return value !== '' && Number.isFinite(Number(value));
    case 'port': {
      if (!/^\d+$/.test(value)) return false;
      const num = Number(value);
      return Number.isInteger(num) && num >= 1 && num <= 65535;
    }
    case 'url': {
      try {
        const parsed = new URL(value);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:' || parsed.protocol === 'postgres:' || parsed.protocol === 'postgresql:' || parsed.protocol === 'redis:';
      } catch {
        return false;
      }
    }
    case 'boolean':
      return ['true', 'false', '1', '0', 'yes', 'no'].includes(value.toLowerCase());
  }
}

export function validateEnv(exampleContent: string, envContent: string, options: ValidateOptions = {}): ValidationReport {
  const schema = parseEnv(exampleContent);
  const actual = parseEnv(envContent);
  const issues: ValidationIssue[] = [];
  const knownKeys = new Set<string>();

  for (const rule of schema.rules) {
    knownKeys.add(rule.key);
    const hasKey = actual.entries.has(rule.key);
    const value = actual.entries.get(rule.key) ?? '';

    if (!hasKey) {
      if (!rule.optional) {
        issues.push({
          key: rule.key,
          kind: 'missing',
          message: `Missing required variable "${rule.key}"`,
          expectedType: rule.type,
        });
      }
      continue;
    }

    if (value === '') {
      if (!rule.optional) {
        issues.push({
          key: rule.key,
          kind: 'empty',
          message: `Required variable "${rule.key}" is empty`,
          expectedType: rule.type,
        });
      }
      continue;
    }

    if (!checkValueType(value, rule.type)) {
      issues.push({
        key: rule.key,
        kind: 'invalid_type',
        message: `Variable "${rule.key}" failed "${rule.type}" validation (got "${value}")`,
        expectedType: rule.type,
      });
    }
  }

  if (options.strict) {
    for (const key of actual.entries.keys()) {
      if (!knownKeys.has(key)) {
        issues.push({
          key,
          kind: 'unknown',
          message: `Unknown variable "${key}" is not declared in schema`,
        });
      }
    }
  }

  return {
    valid: issues.length === 0,
    checkedKeys: schema.rules.length,
    issues,
  };
}
