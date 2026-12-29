import { z } from 'zod';

// Raw measurement values are deliberately not coerced during API validation.
// Malformed measurements are business data quality issues, not fatal parse errors.
export const PatientSchema = z.object({
  patient_id: z.string().min(1),
  blood_pressure: z.unknown().optional(),
  temperature: z.unknown().optional(),
  age: z.unknown().optional(),
}).passthrough();
export type Patient = z.infer<typeof PatientSchema>;
export type Submission = {
  high_risk_patients: string[];
  fever_patients: string[];
  data_quality_issues: string[];
};
export type Score = { bloodPressure: number; temperature: number; age: number; total: number; issues: string[] };
