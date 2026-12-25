# envguard-cli

**English** · [Русский](#русский)

Zero-dependency CLI and TypeScript library for validating `.env` files against annotated `.env.example` schemas in CI/CD pipelines.

## Why

Broken deployments often come from a missing environment variable, a typo in a port, or an invalid URL. `envguard-cli` reads inline annotations from your existing `.env.example`, so you don't need a separate YAML or JSON config.

## Schema Annotations

Add comment annotations directly above or inline with keys in `.env.example`:

```dotenv
# @type:port
PORT=3000

# @type:url
DATABASE_URL=postgres://localhost:5432/app

# @type:boolean
ENABLE_METRICS=true

# @type:number @optional
RETRY_LIMIT=3

API_KEY=replace-me
```

Supported rules:
- `@type:string` *(default)*
- `@type:number`
- `@type:port` (`1`–`65535`)
- `@type:url` (`http:`, `https:`, `postgres:`, `postgresql:`, `redis:`)
- `@type:boolean` (`true`, `false`, `1`, `0`, `yes`, `no`)
- `@optional` (allow key to be omitted or empty)

## Usage

Requires Node.js >= 22.18.

```bash
node src/cli.ts --example examples/.env.example --env examples/.env.valid
```

### Flags

| Flag | Default | Description |
| :--- | :--- | :--- |
| `--example <path>` | `.env.example` | Path to schema template |
| `--env <path>` | `.env` | Path to `.env` file to validate |
| `--strict` | `false` | Fail when unknown keys exist in `.env` |
| `--json` | `false` | Emit structured JSON report |
| `-h, --help` | — | Show help |

### Exit Codes

- `0`: all checks passed
- `1`: one or more validation issues found

## CI Example

```yaml
- name: Validate env config
  run: node src/cli.ts --example .env.example --env .env --strict
```

## Tests

```bash
npm test
```

## License

MIT

---

## Русский

[English](#envguard-cli) · **Русский**

CLI и TypeScript-библиотека без зависимостей для проверки `.env` файлов по аннотациям в `.env.example`.

### Зачем нужно

Сломанные деплои часто случаются из-за забытой переменной окружения, опечатки в порту или кривого URL. `envguard-cli` читает правила из комментариев в существующем `.env.example`, так что отдельные YAML или JSON конфиги не нужны.

### Аннотации схемы

- `@type:string` *(по умолчанию)*
- `@type:number`
- `@type:port` (`1`–`65535`)
- `@type:url` (`http:`, `https:`, `postgres:`, `postgresql:`, `redis:`)
- `@type:boolean` (`true`, `false`, `1`, `0`, `yes`, `no`)
- `@optional`: разрешает пропустить ключ или оставить значение пустым

### Использование

Требуется Node.js >= 22.18.

```bash
node src/cli.ts --example examples/.env.example --env examples/.env.valid
```

| Флаг | По умолчанию | Описание |
| :--- | :--- | :--- |
| `--example <path>` | `.env.example` | Путь к шаблону со схемой |
| `--env <path>` | `.env` | Путь к проверяемому `.env` |
| `--strict` | `false` | Падать при лишних ключах, не описанных в шаблоне |
| `--json` | `false` | Вывод отчёта в формате JSON |
| `-h, --help` | — | Справка |

Коды завершения: `0` — ошибок нет, `1` — найдены проблемы валидации.

### Тесты

```bash
npm test
```

### Лицензия

MIT
