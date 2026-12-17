// Same rules as backend/app/schemas.py. The backend has the final say.
import type { DcaInput } from './types';

export type FieldName = keyof DcaInput;
export type FormValues = Record<FieldName, string>;
export type FieldErrors = Partial<Record<FieldName, string>>;

const MAX_AMOUNT = 100_000_000;

const RULES: Record<FieldName, { ok: (n: number) => boolean; message: string }> = {
  initial_amount: {
    ok: (n) => n >= 0 && n <= MAX_AMOUNT,
    message: 'ใส่ตัวเลข 0 ถึง 100,000,000',
  },
  monthly_amount: {
    ok: (n) => n > 0 && n <= MAX_AMOUNT,
    message: 'ใส่ตัวเลขมากกว่า 0 ไม่เกิน 100,000,000',
  },
  years: {
    ok: (n) => Number.isInteger(n) && n >= 1 && n <= 50,
    message: 'ใส่จำนวนเต็ม 1 ถึง 50',
  },
  annual_return_pct: {
    ok: (n) => n >= 0 && n <= 100,
    message: 'ใส่ตัวเลข 0 ถึง 100',
  },
};

export const FIELD_NAMES = Object.keys(RULES) as FieldName[];

/** Accepts "5,000" and "7.5". Returns NaN for "", "abc", "1e5" or "5 baht". */
export function parseNumber(text: string): number {
  const clean = text.trim().replace(/,/g, '');
  return /^-?\d+(\.\d+)?$/.test(clean) ? Number(clean) : NaN;
}

export function validate(values: FormValues): { input: DcaInput; errors: FieldErrors } {
  const input = {} as DcaInput;
  const errors: FieldErrors = {};
  for (const name of FIELD_NAMES) {
    // The lump sum is optional, so an empty box means 0.
    const empty = name === 'initial_amount' && values[name].trim() === '';
    const n = empty ? 0 : parseNumber(values[name]);
    input[name] = n;
    if (!RULES[name].ok(n)) errors[name] = RULES[name].message; // NaN fails every rule
  }
  return { input, errors };
}

export const messageFor = (name: FieldName) => RULES[name].message;
