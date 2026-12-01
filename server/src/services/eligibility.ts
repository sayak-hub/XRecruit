import { db } from '../db/connection.js';

export interface EligibilityResult { eligible: boolean; reasons: string[] }

export function checkEligibility(drive: any, studentId: number): EligibilityResult {
  const p = db.prepare('SELECT * FROM student_profiles WHERE user_id = ?').get(studentId) as any;
  const reasons: string[] = [];
  if (!p) return { eligible: false, reasons: ['Complete your profile before applying.'] };
  const streams: string[] = JSON.parse(drive.streams);
  const campuses: string[] = JSON.parse(drive.campuses);
  if (streams.length && !streams.includes(p.stream)) reasons.push(`Open to ${streams.join(', ')} students. You are in ${p.stream}.`);
  if (campuses.length && !campuses.includes(p.campus)) reasons.push(`Open to ${campuses.join(', ')} campus. You are at ${p.campus}.`);
  if (p.cgpa < drive.min_cgpa) reasons.push(`Minimum CGPA is ${drive.min_cgpa}. Yours is ${p.cgpa}.`);
  if (p.work_exp_months < drive.min_work_exp_months) reasons.push(`Needs ${drive.min_work_exp_months} months of work experience. You have ${p.work_exp_months}.`);
  return { eligible: reasons.length === 0, reasons };
}
