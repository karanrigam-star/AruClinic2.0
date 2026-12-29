# AruClinic 2.0 deployment

**Security status: Not production-ready until the draft security PR is reviewed and tested.**

## Single-service deployment (Render web service)
- Repository: `karanrigam-star/AruClinic2.0`.
- Runtime: Docker, using root `Dockerfile`; Docker builds the React frontend and packages it inside the Spring Boot JAR.
- The React frontend and REST API share the same HTTPS origin. Production Vite `VITE_API_URL` is built as `/api`.
- Branch: merge reviewed, passing changes to `main` only after validation.
- Health endpoint: `/actuator/health` (verify actuator exposure before enabling health checks).
- Render injects `PORT`; Spring Boot binds to this port.

### Required secret environment variables
- `ARUCLINIC_JWT_SECRET`: unique high-entropy secret (64+ random bytes suggested). Rotate the previously committed key.
- `SPRING_DATASOURCE_URL`: valid production MySQL JDBC URL with TLS configured for the target provider.
- `SPRING_DATASOURCE_USERNAME` and `SPRING_DATASOURCE_PASSWORD`.
- `ARUCLINIC_CORS_ALLOWED_ORIGINS`: comma-separated exact frontend origin(s), using HTTPS.
- `BREVO_API_KEY` / mail configuration as needed.

Optional: `ARUCLINIC_BOOTSTRAP_ADMIN_EMAIL` and `ARUCLINIC_BOOTSTRAP_ADMIN_PASSWORD` for one-time creation of an absent admin. Remove both after provisioning. Existing admin passwords are never reset on boot.

## Single-origin frontend
- The Docker multi-stage build compiles `frontend/` into Spring Boot's `static/` assets.
- A separate Render static site is not needed for the basic single-service deployment.
- Configure `VITE_UPI_VPA` at build time only after verifying that this is the clinic's payment address. Until configured, the UPI UI defaults to disabled.
- Future client-side routes may require an explicit Spring SPA fallback route.

## Release blockers
1. Run `mvn test` and `cd frontend && npm ci && npm run build` successfully.
2. Enforce object-level authorization for patient/doctor records; URL ID knowledge must not grant access.
3. Complete trustworthy UPI payment provider verification before enabling automatic paid status.
4. Replace any exposed historical secrets and change any credential previously committed in plaintext.
5. Inspect current Render service configuration, DB backup/recovery, migrations, HTTPS and logging before merging.
6. Use synthetic data until independent security verification passes.
