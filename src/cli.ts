#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { validateEnv } from './validator.ts';

interface CliArgs {
  examplePath: string;
  envPath: string;
  strict: boolean;
  json: boolean;
  help: boolean;
}

function parseArgs(argv: string[]): CliArgs {
  const args: CliArgs = {
    examplePath: '.env.example',
    envPath: '.env',
    strict: false,
    json: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === '--example' && argv[i + 1]) {
      args.examplePath = argv[++i];
    } else if (token === '--env' && argv[i + 1]) {
      args.envPath = argv[++i];
    } else if (token === '--strict') {
      args.strict = true;
    } else if (token === '--json') {
      args.json = true;
    } else if (token === '--help' || token === '-h') {
      args.help = true;
    }
  }

  return args;
}

function printHelp(): void {
  console.log(`envguard — validate .env files against .env.example rules

Usage:
  node src/cli.ts [options]

Options:
  --example <path>   Path to schema template file (default: .env.example)
  --env <path>       Path to .env file to validate (default: .env)
  --strict           Fail on unknown keys not declared in the example file
  --json             Output structured JSON report
  -h, --help         Show this help message`);
}

function main(): void {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    printHelp();
    process.exit(0);
  }

  const exampleContent = readFileSync(resolve(args.examplePath), 'utf8');
  const envContent = readFileSync(resolve(args.envPath), 'utf8');
  const report = validateEnv(exampleContent, envContent, { strict: args.strict });

  if (args.json) {
    console.log(JSON.stringify(report, null, 2));
  } else if (report.valid) {
    console.log(`OK: ${report.checkedKeys} schema key(s) validated with 0 issues.`);
  } else {
    console.error(`FAIL: ${report.issues.length} issue(s) found across ${report.checkedKeys} schema key(s):`);
    for (const issue of report.issues) {
      console.error(`  - [${issue.kind}] ${issue.message}`);
    }
  }

  process.exit(report.valid ? 0 : 1);
}

main();
