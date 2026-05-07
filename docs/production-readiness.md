# Production Readiness

This repository is a full-stack portfolio and job-search workspace. The current production baseline focuses on making build-time guardrails honest and repeatable before larger feature work.

## Enforced Gates

- `npm run prisma:generate` generates the Prisma client from `prisma/schema.prisma`.
- `npm run build:warm` typechecks the job-cache warming script.
- `npm run typecheck` runs full application TypeScript checking with `tsc --noEmit`.
- `npm run build` compiles the Next.js app with TypeScript validation enabled.

CI runs Prisma generation, full typecheck, and production build for pull requests into `main` and pushes to `codex/**` branches.

## Fixed Baseline

- Removed duplicate Next config files.
- Removed build settings that ignored TypeScript errors.
- Added an explicit `typecheck` script.
- Fixed TypeScript failures in document storage, job applications, portfolio export sharing, profile form validation, chat messages, job search display types, PDF parsing declarations, and Stripe client configuration.

## Known Lint Debt

The repo still has legacy lint warnings, mostly:

- broad `any` usage in API routes and older components
- unescaped text in JSX
- unused imports/state in older UI surfaces
- a few raw `<img>` elements that should become `next/image`

Those are warnings now rather than build-blocking errors. The next production-hardening pass should retire these warnings feature area by feature area, starting with shared `src/lib/*` modules and API routes.

## Next Ownership Pass

1. Add tests for shared auth, session, rate-limit, and API response helpers.
2. Add environment validation for required production secrets.
3. Replace legacy `any` types in API route request/response boundaries.
4. Add a flagship Resume ATS case-study page and link it from the homepage.
5. Add smoke tests for authenticated dashboard and document workflows.
