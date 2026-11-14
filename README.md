# DecisionHub

Collaborative decision-making and polling platform.

- Backend: `backend/backend` (Spring Boot 4, Java 17, JPA, H2, Spring Security, JWT)
- Frontend: `frontend` (React 19, Vite, Tailwind 4, Axios)

## Backend

The backend runs with the **`dev` profile by default** for local development.
It uses a file-based H2 database and enables the H2 console. Users register
through the API; no demo users or polls are created automatically.

### Local development

Run from `backend/backend`:

```bash
./mvnw spring-boot:run
```

On Windows PowerShell:

```powershell
.\mvnw.cmd spring-boot:run
```

The development profile supplies a development-only JWT secret unless
`APP_JWT_SECRET` is set. The H2 console is available at
`http://localhost:8080/h2-console`. Use the resolved JDBC URL
`jdbc:h2:file:<backend-directory>/data/decisionhub_db;AUTO_SERVER=TRUE`,
username `sa`, and a blank password. The database directory is anchored to the
backend project (or packaged application directory) rather than the shell's
working directory, and is ignored by Git. Accounts and decision data persist
across restarts and launches from different directories.

### Production

Activate the `prod` profile and set `APP_JWT_SECRET` to a strong value of at
least 32 characters before starting:

```bash
SPRING_PROFILES_ACTIVE=prod APP_JWT_SECRET=<32+ character secret> ./mvnw spring-boot:run
```

The API listens on `http://localhost:8080`. JWT secrets are validated at
startup and must be at least 32 characters.

### Environment variables

| Variable | Purpose | Default |
| --- | --- | --- |
| `APP_JWT_SECRET` | HMAC secret used to sign JWTs. Must be at least 32 characters. | Development-only fallback; set explicitly in production. |
| `SPRING_PROFILES_ACTIVE` | Use `prod` outside local development. | `dev` |

The authenticated Decision Boards API is available under `/api/decisions` and
`/api/options`; poll and voting endpoints are under `/api/polls`. The React app
provides the Decision Boards dashboard and poll detail/voting pages.

### Tests

```bash
./mvnw test
```

The `test` profile supplies its own JWT secret, so tests do not need
`APP_JWT_SECRET`.

## Frontend

Run from `frontend`:

```bash
npm install
npm run dev
```

The app runs on `http://localhost:5173` and talks to the backend at
`http://localhost:8080/api`. For local demo, open `http://localhost:5173` (the
backend CORS config expects allowed origins).

```bash
npm run build
npm run lint
```
