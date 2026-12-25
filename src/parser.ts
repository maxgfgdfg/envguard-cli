export type EnvValueType = 'string' | 'number' | 'port' | 'url' | 'boolean';

export interface EnvRule {
  key: string;
  defaultValue: string;
  type: EnvValueType;
  optional: boolean;
  line: number;
}

export interface ParsedEnvFile {
  entries: Map<string, string>;
  rules: EnvRule[];
}

const VALID_TYPES = new Set<EnvValueType>(['string', 'number', 'port', 'url', 'boolean']);

function unquote(value: string): string {
  const trimmed = value.trim();
  if (trimmed.length >= 2) {
    const first = trimmed[0];
    const last = trimmed[trimmed.length - 1];
    if ((first === '"' && last === '"') || (first === "'" && last === "'")) {
      return trimmed.slice(1, -1);
    }
  }
  return trimmed;
}

function parseDirectives(commentLines: string[]): { type: EnvValueType; optional: boolean } {
  let type: EnvValueType = 'string';
  let optional = false;

  for (const comment of commentLines) {
    const typeMatch = /@type:([a-z]+)/i.exec(comment);
    if (typeMatch) {
      const candidate = typeMatch[1].toLowerCase() as EnvValueType;
      if (VALID_TYPES.has(candidate)) {
        type = candidate;
      }
    }
    if (/@optional\b/i.test(comment)) {
      optional = true;
    }
  }

  return { type, optional };
}

export function parseEnv(content: string): ParsedEnvFile {
  const entries = new Map<string, string>();
  const rules: EnvRule[] = [];
  const lines = content.split(/\r?\n/);
  let pendingComments: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (trimmed === '') {
      pendingComments = [];
      continue;
    }

    if (trimmed.startsWith('#')) {
      pendingComments.push(trimmed);
      continue;
    }

    const eqIndex = rawLine.indexOf('=');
    if (eqIndex === -1) {
      pendingComments = [];
      continue;
    }

    const key = rawLine.slice(0, eqIndex).replace(/^export\s+/, '').trim();
    const rhs = rawLine.slice(eqIndex + 1);

    let inlineComment = '';
    let valuePart = rhs;
    const inlineMatch = /\s+#(.*)$/.exec(rhs);
    if (inlineMatch && !((rhs.trim().startsWith('"') && rhs.trim().endsWith('"')) || (rhs.trim().startsWith("'") && rhs.trim().endsWith("'")))) {
      valuePart = rhs.slice(0, inlineMatch.index);
      inlineComment = `#${inlineMatch[1]}`;
    }

    const value = unquote(valuePart);
    const directives = parseDirectives(inlineComment ? [...pendingComments, inlineComment] : pendingComments);

    entries.set(key, value);
    rules.push({
      key,
      defaultValue: value,
      type: directives.type,
      optional: directives.optional,
      line: i + 1,
    });

    pendingComments = [];
  }

  return { entries, rules };
}
