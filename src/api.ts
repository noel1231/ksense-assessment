import { z } from 'zod';
import { PatientSchema, type Patient, type Submission } from './domain.js';

// The PDF shows data[] and camelCase pagination metadata.
const PageSchema = z.object({
  data: z.array(PatientSchema),
  pagination: z.object({
    page: z.number().optional(),
    limit: z.number().optional(),
    total: z.number().optional(),
    totalPages: z.number().optional(),
    hasNext: z.boolean().optional(),
  }).optional(),
}).passthrough();

const pause = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));
export class HealthcareApiClient {
  constructor(private readonly baseUrl: string, private readonly apiKey: string, private readonly fetcher: typeof fetch = fetch) {}

  private async request(path: string, init: RequestInit = {}, retryable = true): Promise<unknown> {
    const url = new URL(path.replace(/^\//, ''), this.baseUrl.replace(/\/$/, '') + '/');
    const maxAttempts = retryable ? 5 : 1;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      let response: Response;
      try {
        response = await this.fetcher(url, {
          ...init, signal: AbortSignal.timeout(15000),
          headers: { 'x-api-key': this.apiKey, 'Content-Type': 'application/json', ...init.headers },
        });
      } catch (error) {
        if (attempt === maxAttempts - 1) throw error;
        await pause(Math.min(8000, 500 * 2 ** attempt));
        continue;
      }
      if (response.ok) return response.json();
      if (![429, 500, 502, 503, 504].includes(response.status) || attempt === maxAttempts - 1) {
        throw new Error(`API HTTP ${response.status}: ${init.method ?? 'GET'} ${url.pathname}`);
      }
      const retryAfter = response.headers.get('retry-after');
      const numericSeconds = retryAfter && /^\d+$/.test(retryAfter) ? Number(retryAfter) : null;
      await pause(numericSeconds !== null ? Math.min(30000, numericSeconds * 1000) : Math.min(8000, 500 * 2 ** attempt + Math.random() * 200));
    }
    throw new Error('Request retries exhausted');
  }

  async patients(pageSize = 10): Promise<Patient[]> {
    if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 20) throw new Error('Page size must be 1..20');
    const patients: Patient[] = [];
    for (let page = 1; page <= 1000; page++) {
      const response = PageSchema.parse(await this.request(`patients?page=${page}&limit=${pageSize}`));
      patients.push(...response.data);
      const meta = response.pagination;
      if (meta?.hasNext === false || (meta?.totalPages !== undefined && page >= meta.totalPages) || (meta?.total !== undefined && patients.length >= meta.total)) return patients;
      // Without metadata, a short page is the only safe stop condition.
      if (!meta && response.data.length < pageSize) return patients;
      if (response.data.length === 0) return patients;
    }
    throw new Error('Pagination safety limit reached');
  }

  async submit(payload: Submission): Promise<unknown> {
    // Never automatically retry POST: the assessment permits only 3 submissions.
    return this.request('submit-assessment', { method: 'POST', body: JSON.stringify(payload) }, false);
  }
}
