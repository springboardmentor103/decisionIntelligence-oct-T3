# DecisionHub

Collaborative decision-making and polling platform.

- Backend: `backend/backend` (Spring Boot 4, Java 17, JPA, H2, Spring Security, JWT)
- Frontend: `frontend` (React 19, Vite, Tailwind 4, Axios)

## Backend

The backend runs with the **`prod` profile by default**. The `prod` profile
requires a JWT secret and does not seed demo data or enable the H2 console.

### Local development (dev profile)

Run from `backend/backend`:

```bash
SPRING_PROFILES_ACTIVE=dev APP_JWT_SECRET=<32+ character local value> ./mvnw spring-boot:run
```

On Windows PowerShell:

```powershell
$env:SPRING_PROFILES_ACTIVE="dev"; $env:APP_JWT_SECRET="<32+ character local value>"; .\mvnw.cmd spring-boot:run
```

The `dev` profile supplies a development-only JWT secret (or uses
`APP_JWT_SECRET` when set), seeds demo data, and enables the H2 web console at
`http://localhost:8080/h2-console`.

### Production (default profile)

Set `APP_JWT_SECRET` to a value of at least 32 characters before starting:

```bash
APP_JWT_SECRET=<32+ character secret> ./mvnw spring-boot:run
```

The API listens on `http://localhost:8080`. The application fails fast at
startup if `APP_JWT_SECRET` is missing, blank, or shorter than 32 characters.

### Environment variables

| Variable | Purpose | Default |
| --- | --- | --- |
| `APP_JWT_SECRET` | HMAC secret used to sign JWTs. Must be at least 32 characters. Required outside `dev`. | No default in `prod`; the `dev` profile has a development-only default. |
| `SPRING_PROFILES_ACTIVE` | `dev` for local development. | `prod` (via `spring.profiles.default`) |

### Demo login (dev seed)

- Email: `demo@decisionhub.com`
- Password: defined by `DEMO_PASSWORD` in `DataSeeder`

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
