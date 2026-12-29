import { describe, expect, it, vi } from 'vitest';
import { HealthcareApiClient } from '../src/api.js';
const ok = (data: unknown) => new Response(JSON.stringify(data), {status:200});
describe('API client', () => {
  it('follows camelCase hasNext and uses /api without duplication', async () => {
    const fetcher = vi.fn().mockResolvedValueOnce(ok({data:[{patient_id:'DEM0001'}],pagination:{page:1,hasNext:true,totalPages:2}})).mockResolvedValueOnce(ok({data:[{patient_id:'DEM0002'}],pagination:{page:2,hasNext:false,totalPages:2}}));
    const client = new HealthcareApiClient('https://example.test/api','secret',fetcher as typeof fetch);
    expect(await client.patients(10)).toHaveLength(2);
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(String(fetcher.mock.calls[0][0])).toBe('https://example.test/api/patients?page=1&limit=10');
    expect(fetcher.mock.calls[0][1].headers['x-api-key']).toBe('secret');
  });
  it('does not retry authentication errors', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response('',{status:401}));
    await expect(new HealthcareApiClient('https://example.test/api','key',fetcher as typeof fetch).patients()).rejects.toThrow('401');
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it('does not retry submissions after a 503', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response('',{status:503}));
    await expect(new HealthcareApiClient('https://example.test/api','key',fetcher as typeof fetch).submit({high_risk_patients:[],fever_patients:[],data_quality_issues:[]})).rejects.toThrow('503');
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it('retries transient GET failures', async () => {
    const fetcher = vi.fn().mockResolvedValueOnce(new Response('',{status:503})).mockResolvedValueOnce(ok({data:[],pagination:{hasNext:false}}));
    const client = new HealthcareApiClient('https://example.test/api','key',fetcher as typeof fetch);
    expect(await client.patients()).toEqual([]);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
});
