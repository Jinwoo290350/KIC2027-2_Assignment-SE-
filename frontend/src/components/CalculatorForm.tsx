import { type SubmitEvent, useState } from 'react';
import { plain } from '../format';
import type { DcaInput } from '../types';
import {
  FIELD_NAMES,
  type FieldErrors,
  type FieldName,
  type FormValues,
  parseNumber,
  validate,
} from '../validation';

const FIELDS: Record<FieldName, { label: string; unit: string; hint: string }> = {
  initial_amount: { label: 'เงินก้อนแรก', unit: 'บาท', hint: 'ไม่มีก็เว้นว่างได้' },
  monthly_amount: { label: 'ลงทุนเดือนละ', unit: 'บาท', hint: 'เท่ากันทุกเดือน' },
  years: { label: 'ระยะเวลา', unit: 'ปี', hint: '1 ถึง 50 ปี' },
  annual_return_pct: { label: 'ผลตอบแทนต่อปี', unit: '%', hint: 'ค่าที่คาดไว้ 0 ถึง 100' },
};

interface Props {
  values: FormValues;
  serverErrors: FieldErrors;
  busy: boolean;
  disabled: boolean;
  onChange: (values: FormValues) => void;
  onSubmit: (input: DcaInput) => void;
}

export default function CalculatorForm({ values, serverErrors, busy, disabled, onChange, onSubmit }: Props) {
  // Only complain about a field once the user has left it or tried to submit.
  const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>({});
  const { input, errors } = validate(values);

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const firstBad = FIELD_NAMES.find((name) => errors[name]);
    if (firstBad) {
      setTouched(Object.fromEntries(FIELD_NAMES.map((name) => [name, true])));
      document.getElementById(firstBad)?.focus();
      return;
    }
    onSubmit(input);
  }

  function handleBlur(name: FieldName) {
    setTouched({ ...touched, [name]: true });
    const n = parseNumber(values[name]);
    if (!Number.isNaN(n) && !errors[name]) onChange({ ...values, [name]: plain(n) });
  }

  return (
    <form className="calculator" onSubmit={handleSubmit} noValidate>
      {FIELD_NAMES.map((name) => {
        const { label, unit, hint } = FIELDS[name];
        const error = (touched[name] && errors[name]) || serverErrors[name];
        return (
          <div className="field" key={name}>
            <label htmlFor={name}>{label}</label>
            <div className={error ? 'input-box invalid' : 'input-box'}>
              <input
                id={name}
                inputMode="decimal"
                autoComplete="off"
                value={values[name]}
                onChange={(e) => onChange({ ...values, [name]: e.target.value })}
                onBlur={() => handleBlur(name)}
                aria-invalid={Boolean(error)}
                aria-describedby={`${name}-note`}
              />
              <span>{unit}</span>
            </div>
            <p id={`${name}-note`} className={error ? 'note error' : 'note'}>
              {error || hint}
            </p>
          </div>
        );
      })}
      <button className="button-gold" type="submit" disabled={disabled}>
        {busy ? 'กำลังคำนวณ' : 'คำนวณ'}
      </button>
    </form>
  );
}
