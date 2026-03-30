# Messages API (NestJS + DynamoDB)

REST API for **creating**, **querying**, and **updating** messages, built with **NestJS**, **AWS SDK v3 (DynamoDB)**, **JWT** authentication, **Winston** logging, and **Swagger** documentation.

## Requirements (case)

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/messages` | Create message |
| `GET` | `/messages/:id` | Get by ID |
| `GET` | `/messages?sender=...` | List by sender |
| `PATCH` | `/messages/:id/status` | Update status (`sent`, `received`, `read`) |
| `GET` | `/messages?startDate=...&endDate=...` | List by period (ISO 8601) |

**Bonus:** JWT (`/auth/register`, `/auth/login`), DynamoDB (local via Docker), Winston logs, automated tests, architecture notes below.

## Quick start

### 1. DynamoDB Local

```bash
docker compose up -d dynamodb-local
```

Optional UI (admin) on [http://localhost:8001](http://localhost:8001):

```bash
docker compose up -d
```

### 2. Environment

```bash
cp .env.example .env
# adjust if needed
```

### 3. Install & run

```bash
npm install
npm run start:dev
```

- API: [http://localhost:3000](http://localhost:3000)  
- Swagger: [http://localhost:3000/api/docs](http://localhost:3000/api/docs)

On startup, the app **creates** `Messages` and `Users` tables in DynamoDB Local if they do not exist (idempotent).

## API usage

1. **Register** (returns JWT):

```http
POST /auth/register
Content-Type: application/json

{ "username": "alice", "password": "password123" }
```

2. **Call messages** with header:

`Authorization: Bearer <access_token>`

3. **Create message**

```http
POST /messages
Authorization: Bearer <token>
Content-Type: application/json

{ "content": "Hello", "sender": "alice" }
```

`sentAt` is set server-side; initial `status` is `sent`.

4. **Query**

- By sender: `GET /messages?sender=alice`
- By period: `GET /messages?startDate=2025-01-01T00:00:00.000Z&endDate=2025-12-31T23:59:59.999Z`
- Combined: same query params together (uses `SenderIndex` with `sentAt` range)

5. **Update status**

```http
PATCH /messages/<id>/status
Authorization: Bearer <token>
Content-Type: application/json

{ "status": "read" }
```

## Architecture

```mermaid
flowchart LR
  Client[Client] --> API[NestJS_HTTP]
  API --> Auth[JWT_Guard]
  Auth --> MsgCtrl[MessagesController]
  Auth --> AuthCtrl[AuthController]
  MsgCtrl --> MsgSvc[MessagesService]
  AuthCtrl --> AuthSvc[AuthService]
  MsgSvc --> MsgRepo[MessagesRepository]
  AuthSvc --> UserRepo[UsersRepository]
  MsgRepo --> DDB[(DynamoDB_Local)]
  UserRepo --> DDB
  API --> Log[Winston]
```

### DynamoDB model

**Table `Messages`**

| Attribute | Role |
|-----------|------|
| `id` (PK) | UUID |
| `content`, `sender`, `sentAt`, `status` | Attributes |
| `dateIndexKey` | Constant `ALL` for date-range GSI |

**GSI**

- `SenderIndex`: PK `sender`, SK `sentAt` — by sender and sender + time range  
- `DateIndex`: PK `dateIndexKey`, SK `sentAt` — global time range  

**Table `Users`**

- PK `id`; GSI `UsernameIndex` on `username` for login lookup  

### Technical decisions

- **Repository layer** keeps DynamoDB details out of services (easier to test and swap storage).
- **DTOs + `ValidationPipe`** (global) for input validation and future OpenAPI stability.
- **`ConfigModule`** for 12-factor style configuration; `.env.example` documents variables.
- **JWT** on message routes only; auth routes stay public — ready for a SPA with Bearer tokens.
- **CORS** enabled (`CORS_ORIGIN` optional comma-separated list).
- **Winston** via `nest-winston` + HTTP timing interceptor + global exception filter for consistent errors and logs.

## Flowchart (draw.io)

Import [`docs/api-flow.drawio`](docs/api-flow.drawio) in [diagrams.net](https://app.diagrams.net/) (formerly draw.io) to view or edit the API flow.

## Tests

**Unit** (no Docker):

```bash
npm test
```

**E2E** (needs DynamoDB Local on `DYNAMODB_ENDPOINT`, default `http://127.0.0.1:8000`):

```bash
docker compose up -d dynamodb-local
npm run test:e2e
```

E2E uses `NODE_OPTIONS=--experimental-vm-modules` for **Jest + AWS SDK v3** compatibility. Defaults are set in [`test/e2e-setup.js`](test/e2e-setup.js).

## Scripts

| Script | Purpose |
|--------|---------|
| `npm run start:dev` | Watch mode |
| `npm run build` | Compile to `dist/` |
| `npm run start:prod` | Run compiled app |
| `npm test` | Unit tests |
| `npm run test:e2e` | E2E tests |
| `npm run lint` | ESLint |

## License

MIT — see [LICENSE](LICENSE).
