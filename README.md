# Healthcare API Assessment

A small, testable TypeScript CLI for the fictional DemoMed Healthcare API assessment. It fetches paginated patient records, computes rubric-based scores, creates three alert lists, and optionally submits them.

## Setup

Requires Node.js >=22.12.0. Run `npm install`. Copy `.env.example` to `.env` and set `HEALTHCARE_API_KEY` privately. Never commit secrets.

## Run

- `npm run typecheck` checks types.
- `npm test` runs mocked unit and API tests.
- `npm run assess` fetches patient records and writes `assessment-output.json` (dry run).
- `npm run assess -- --submit --confirm-submission` **sends a real POST**. Inspect output first; the assessment allows only 3 submission attempts.

## Scoring rules

- Blood pressure: normal (<120 AND <80) = 0; elevated (120-129 AND <80) = 1; stage 1 (130-139 OR 80-89) = 2; stage 2 (>=140 OR >=90) = 3. Use the higher of systolic and diastolic stages.
- Temperature in Fahrenheit: <=99.5 = 0; 99.6-100.9 = 1; >=101 = 2.
- Age: <40 = 0; 40-65 inclusive = 1; >65 = 2.
- Missing or malformed BP, temperature or age: 0 for that category and mark patient as a data-quality issue.
- High risk: total score >=4. Fever: temperature >=99.6 F. Data quality: any missing/malformed field.

The implementation interprets age as a nonnegative integer and blood pressure as two positive integer readings. Temperature accepts finite numeric strings or numbers. The PDF does not specify behavior for physically implausible but numeric readings, or fractional values between displayed one-decimal temperature bands; these are treated according to the numeric comparisons above. Confirm with the evaluator if relevant.

## API behavior

Base URL is `https://assessment.ksensetech.com/api`. The CLI uses `GET patients?page=N&limit=10` and `POST submit-assessment` relative to this base, with the `x-api-key` header. Pages use `data` and `pagination.hasNext` / `pagination.totalPages`. GET requests retry 429 and transient 5xx errors with bounded backoff. POST is never automatically retried to avoid consuming extra attempts.

## Architecture

- `src/domain.ts`: patient and submission contracts.
- `src/scoring.ts`: pure scoring and alert classification.
- `src/api.ts`: pagination, HTTP, authentication, retries.
- `src/index.ts`: dry-run CLI and explicitly confirmed submission.

## How I verified this

Automated tests exercise BP stages at 119/120/129/130/139/140 systolic and 79/80/89/90 diastolic, mixed-stage readings, temperature 99.5/99.6/100.9/101, ages 39/40/65/66, missing and malformed values, list generation, pagination, authentication failure, GET retry and POST no-retry behavior. Run `npm test` and `npm run typecheck` to reproduce. **Do not claim a live API verification until you have actually run it.**

Manual verification recommended before submission: inspect the generated JSON, compare patient counts to pagination totals, spot-check several patient scores and inspect data-quality flags. With more time, add fixtures based on actual inconsistent API responses, test 429 Retry-After using fake timers, and test network timeouts and alternate response shapes.

## AI usage

Microsoft Copilot was used to generate and revise the project structure, implementation and tests. An earlier generated version incorrectly assumed snake_case pagination keys (`has_next`, `total_pages`) and used a URL join that could duplicate `/api`; the PDF's camelCase response and base URL exposed these mistakes. The revised version uses `hasNext`/`totalPages` and resolves paths relative to the `/api/` base. The developer should independently run tests and review results before submission.
