import { describe, expect, it } from 'vitest';
import { scoreBloodPressure, scoreTemperature, scoreAge, scorePatient, analyze } from '../src/scoring.js';
const p = (overrides: Record<string, unknown> = {}) => ({ patient_id: 'DEM0001', blood_pressure: '110/70', temperature: 98.6, age: 30, ...overrides });
describe('blood pressure rubric', () => {
  it.each([
    ['119/79',0],['120/79',1],['129/79',1],['130/79',2],['139/79',2],['140/79',3],
    ['110/80',2],['110/89',2],['110/90',3],['120/80',2],['140/70',3],['125/95',3],
    ['150/',null],['/90',null],['INVALID',null],['N/A',null],['',null],[null,null],[undefined,null]
  ])('%s -> %s', (value, score) => expect(scoreBloodPressure(value)).toBe(score));
});
describe('temperature rubric', () => {
  it.each([[99.5,0],[99.6,1],[100.9,1],[101,2],[102,2],['TEMP_ERROR',null],['invalid',null],['',null],[null,null],[undefined,null]])('%s -> %s', (value, score) => expect(scoreTemperature(value)).toBe(score));
});
describe('age rubric', () => {
  it.each([[39,0],[40,1],[65,1],[66,2],['fifty-three',null],['unknown',null],['',null],[null,null],[undefined,null]])('%s -> %s', (value, score) => expect(scoreAge(value)).toBe(score));
});
describe('classification and data quality', () => {
  it('sums independent scores', () => expect(scorePatient(p({blood_pressure:'145/90',temperature:101,age:66})).total).toBe(7));
  it('invalid values score zero and create issues', () => expect(scorePatient(p({blood_pressure:'150/',temperature:'TEMP_ERROR',age:'unknown'}))).toMatchObject({total:0,issues:['blood_pressure','temperature','age']}));
  it('builds all required lists', () => expect(analyze([p({blood_pressure:'145/90',temperature:101,age:66}),{...p({patient_id:'DEM0002'}),blood_pressure:'N/A'}])).toEqual({high_risk_patients:['DEM0001'],fever_patients:['DEM0001'],data_quality_issues:['DEM0002']}));
  it('rejects duplicates', () => expect(() => analyze([p(),p()])).toThrow('Duplicate'));
});
