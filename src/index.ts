import 'dotenv/config';
import { writeFile } from 'node:fs/promises';
import { HealthcareApiClient } from './api.js';
import { analyze } from './scoring.js';

async function main() {
  const apiKey = process.env.HEALTHCARE_API_KEY;
  const baseUrl = process.env.HEALTHCARE_BASE_URL;
  if (!apiKey || !baseUrl) throw new Error('Configure HEALTHCARE_API_KEY and HEALTHCARE_BASE_URL in .env');
  const pageSize = Number(process.env.PAGE_SIZE ?? '10');
  const client = new HealthcareApiClient(baseUrl, apiKey);
  const patients = await client.patients(pageSize);
  const payload = analyze(patients);
  await writeFile('assessment-output.json', JSON.stringify(payload, null, 2) + '\n');
  console.log(`Processed ${patients.length} records. Results saved to assessment-output.json.`);
  console.log(`High risk: ${payload.high_risk_patients.length}; fever: ${payload.fever_patients.length}; data issues: ${payload.data_quality_issues.length}`);
  if (process.argv.includes('--submit')) {
    if (!process.argv.includes('--confirm-submission')) throw new Error('Submission requires both --submit and --confirm-submission. Review assessment-output.json first.');
    const response = await client.submit(payload);
    console.log('Submission response:', JSON.stringify(response));
  } else console.log('Dry run only; no submission was made.');
}
main().catch(error => { console.error(error instanceof Error ? error.message : String(error)); process.exitCode = 1; });
