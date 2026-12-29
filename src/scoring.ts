import type { Patient, Score, Submission } from './domain.js';

// A strictly numeric value: reject booleans, whitespace-only strings, partial parses, etc.
function numeric(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value !== 'string' || !value.trim()) return null;
  if (!/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(value.trim())) return null;
  const n = Number(value.trim());
  return Number.isFinite(n) ? n : null;
}

export function scoreBloodPressure(value: unknown): number | null {
  if (typeof value !== 'string') return null;
  const match = /^\s*(\d+)\s*\/\s*(\d+)\s*$/.exec(value);
  if (!match) return null;
  const systolic = Number(match[1]);
  const diastolic = Number(match[2]);
  if (systolic <= 0 || diastolic <= 0) return null;
  if (systolic >= 140 || diastolic >= 90) return 3;
  if (systolic >= 130 || diastolic >= 80) return 2;
  if (systolic >= 120) return 1;
  return 0;
}

export function scoreTemperature(value: unknown): number | null {
  const n = numeric(value);
  if (n === null) return null;
  if (n >= 101) return 2;
  if (n >= 99.6) return 1;
  return 0;
}

export function scoreAge(value: unknown): number | null {
  const n = numeric(value);
  if (n === null || !Number.isInteger(n) || n < 0) return null;
  if (n > 65) return 2;
  if (n >= 40) return 1;
  return 0;
}

export function scorePatient(patient: Patient): Score {
  const bp = scoreBloodPressure(patient.blood_pressure);
  const temp = scoreTemperature(patient.temperature);
  const age = scoreAge(patient.age);
  const issues: string[] = [];
  if (bp === null) issues.push('blood_pressure');
  if (temp === null) issues.push('temperature');
  if (age === null) issues.push('age');
  const bloodPressure = bp ?? 0, temperature = temp ?? 0, ageScore = age ?? 0;
  return { bloodPressure, temperature, age: ageScore, total: bloodPressure + temperature + ageScore, issues };
}

export function analyze(patients: Patient[]): Submission {
  const output: Submission = { high_risk_patients: [], fever_patients: [], data_quality_issues: [] };
  const seen = new Set<string>();
  for (const patient of patients) {
    if (seen.has(patient.patient_id)) throw new Error(`Duplicate patient ID: ${patient.patient_id}`);
    seen.add(patient.patient_id);
    const score = scorePatient(patient);
    if (score.total >= 4) output.high_risk_patients.push(patient.patient_id);
    if (scoreTemperature(patient.temperature) !== null && numeric(patient.temperature)! >= 99.6) output.fever_patients.push(patient.patient_id);
    if (score.issues.length) output.data_quality_issues.push(patient.patient_id);
  }
  return output;
}
