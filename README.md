# JobPilot Portfolio

Production portfolio and job-search workspace built with Next.js. The app combines a personal portfolio, AI-assisted resume and cover-letter tooling, job discovery, application tracking, document storage, analytics, and an experimental browser extension.

## What It Does

- Presents a developer portfolio with projects, skills, resume, blog, and contact sections.
- Provides authenticated user flows for registration, login, profiles, and dashboards.
- Tracks job applications, statuses, documents, and user activity.
- Generates tailored resumes and cover letters with LLM providers.
- Integrates job search, cached job warming, Stripe checkout, file storage, and email flows.
- Ships Docker and EC2 deployment configuration for self-hosting.

## Tech Stack

- Next.js 15, React 19, TypeScript
- Prisma with SQL migrations
- OpenAI and Groq SDKs for AI assistance
- AWS S3-compatible storage for resume/document assets
- Stripe, EmailJS, Nodemailer, Upstash Redis, ioredis
- Docker, Docker Compose, GitHub Actions, EC2 deployment

## Repository Structure

```text
src/app/                 Next.js app routes and API endpoints
src/components/          Portfolio, dashboard, tracker, and shared UI
src/lib/                 Auth, storage, AI, analytics, cache, validation, DB helpers
src/config/              External job and EmailJS configuration
prisma/                  Schema, seed script, and database migrations
scripts/                 Operational scripts such as job-cache warming
docker/                  Entrypoint and cron assets for container deployment
jobpilot-extension/      Browser extension prototype
public/                  Static assets, media, resume files, and verification files
```

## Getting Started

```bash
npm install
cp env.example .env.local
npm run prisma:generate
npm run migrate:deploy
npm run dev
```

Open `http://localhost:3000`.

## Environment

Start from `env.example`. Important groups:

- `DATABASE_URL` for Prisma.
- `OPENAI_API_KEY` and/or Groq configuration for AI routes.
- `AWS_*` values for document/resume storage.
- `NEXT_PUBLIC_EMAILJS_*` values for client-side confirmation email support.
- `TURNSTILE_*` values for human verification.
- `STRIPE_*` values for checkout flows.

Do not commit real secrets. Keep local values in `.env.local` or deployment secrets.

## Useful Commands

```bash
npm run dev              # start local development
npm run typecheck        # run full application TypeScript validation
npm run build            # typecheck warm scripts and build Next.js
npm run start            # run the production server
npm run migrate:deploy   # apply Prisma migrations
npm run prisma:generate  # generate Prisma client
npm run warm:jobs        # warm cached job data after build
```

## Production Readiness

See [Production Readiness](docs/production-readiness.md) for the current build gates, fixed baseline, known lint debt, and next hardening pass.

## Deployment

The repository includes:

- `Dockerfile` and `docker-compose.prod.yml` for containerized production.
- `.github/workflows/deploy.yml` for building and pushing a Docker image, then deploying to EC2.
- `docker/cron/warm-jobs.cron` for periodic job-cache warming.

Required GitHub Actions secrets:

- `DOCKERHUB_USER`
- `DOCKERHUB_TOKEN`
- `EC2_HOST`
- `EC2_SSH_KEY`

## Maintenance Notes

- Keep `env.example` aligned whenever environment variables change.
- Run `npm run build` before deployment changes.
- Prefer small PRs with explicit titles and descriptions.
- Add tests around shared `src/lib/*` behavior before expanding AI, auth, payments, or storage flows.
