# Port conflicts: feature/voting-module -> feature/voting-module-from-develop

Base: `origin/develop` @ `3c9dc6a`. Source (backup, untouched): `feature/voting-module` @ `4a13cbb`.

This branch ports the voting-module work onto `origin/develop` as new commits (not cherry-picked SHAs). `forntend/`, `docs/schema.md`, and `backend/index.js` were left as on `develop` (outside ported scope / hard rules).

## OVERLAP files (merged by hand)

| File | What changed | Why |
|---|---|---|
| `backend/.../com/infosys/AuthController.java` (develop path) → `backend/.../com/infosys/backend/AuthController.java` | Moved to correct package directory (`com.infosys.backend`); replaced plain-text password comparison + hardcoded `active-jwt-token-xyz` with `PasswordEncoder` + real `JwtUtils`; added basic input validation. Removed misplaced `com/infosys/AuthController.java`. | Real hashing/signed tokens required. **Endpoint paths and response shapes preserved:** `POST /api/auth/register` → `{message}`, `POST /api/auth/login` → `{token,user:{name,email}}`. |
| `backend/.../backend/SecurityConfig.java` | Added `JwtAuthenticationFilter`, stateless session, BCrypt `PasswordEncoder`, JSON 401 entry point; kept develop-compatible broad CORS origin patterns. | Voting endpoints must be authenticated; auth endpoints remain public. |
| `backend/.../backend/BackendApplication.java` | Added `@ConfigurationPropertiesScan`. | Required for `JwtProperties` (fail-fast JWT secret validation). |
| `backend/.../application.properties` | Removed hardcoded JWT secret; set `app.jwt.secret=${APP_JWT_SECRET}` (no default), `spring.profiles.default=prod`, `spring.h2.console.enabled=false`. Kept H2/JPA/server settings. | Fail-fast secret requirement and prod-default profile; dev defaults in `application-dev.properties`. |
| `backend/.../BackendApplicationTests.java` | Added `@ActiveProfiles("test")`. | Context loads under prod default via test JWT secret in `application-test.properties`. |
| `backend/backend/pom.xml` | Added `jjwt-api`, `jjwt-impl` (runtime), `jjwt-jackson` (runtime) 0.12.6. Kept develop deps/layout. | Required for `JwtUtils`. |
| `frontend/src/services/api.js` | Kept develop axios instance/interceptor and auth exports; added `getPolls`, `getPoll`, `submitVote`, `getResults`. | Voting page/dashboard need poll/vote API calls. |
| `frontend/src/App.jsx` | Added `Route path="/polls/:id" element={<Poll />}`. Kept existing routes/fallbacks. | Exposes the poll page. |
| `frontend/src/pages/Login.jsx` | Removed demo-token fallback (catch stored `demo-jwt-token-active` and navigated; non-ok also set demo token). Uses real `loginUser` API and shows backend error messages. **Layout, structure, styling, and fields preserved.** | Real authentication required; fake tokens cannot access secured poll endpoints. |
| `frontend/src/pages/Register.jsx` | Removed mock fallback (`registered_user` localStorage + navigate on error). Uses real `registerUser` API and shows errors. **Layout preserved.** | Real registration/auth flow required. |
| `frontend/src/pages/Dashboard.jsx` | Kept develop header, notifications UI, filters, and logout. Added minimal "Open decisions" poll list via `getPolls()` with links to `/polls/:id`. | Makes voting reachable without changing existing dashboard behavior. |
| `frontend/package-lock.json` | Left as develop's version (dependency set unchanged). | Minimize unrelated churn; reconciled if verification requires it. |
| `README.md` | Kept project identity; added run instructions including `SPRING_PROFILES_ACTIVE=dev` and `APP_JWT_SECRET` steps, prod-default behavior, demo login, and test/build commands. | Constraint: document dev profile opt-in and `APP_JWT_SECRET`. |
| `.gitignore` | Added root ignore rules (`target/`, `node_modules/`, `dist/`, `*.log`, `scratch/`, `.DS_Store`). | Develop had no root `.gitignore`; `scratch/` and build artifacts must not be committed. |

## SecurityConfig paths (develop behavior preserved as specified)

- **Authenticated (voting module):** `/api/polls/**`, `/api/votes/**`
- **Permit all (kept):** `/api/auth/**`, `/h2-console/**` (H2 console only enabled/usable in dev config), and **every other path** via `anyRequest().permitAll()` — matching develop's previous "everything else" behavior.

## Not ported / left untouched

- `forntend/` — untouched (hard rule).
- `backend/index.js` — left as on `develop`.
- `docs/schema.md` — left as on `develop`.

## VOTING-ONLY files copied

New voting entities/repositories, `VoteService`/controllers/DTOs, `JwtUtils`/`JwtAuthenticationFilter`/`JwtProperties`/`UserPrincipal`, `GlobalExceptionHandler`/`ApiException`, `DataSeeder` (dev-only), `application-dev.properties`, integration tests + `application-test.properties`, and frontend `Poll.jsx`, `PollCard.jsx`, `VotingOptions.jsx`.
