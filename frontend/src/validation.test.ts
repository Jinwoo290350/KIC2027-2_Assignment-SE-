import { describe, expect, it } from 'vitest';
import { parseNumber, validate } from './validation';

const valid = { initial_amount: '10,000', monthly_amount: '5,000', years: '10', annual_return_pct: '8' };

describe('validate', () => {
  it('accepts valid input and strips commas', () => {
    expect(validate(valid)).toEqual({
      input: { initial_amount: 10000, monthly_amount: 5000, years: 10, annual_return_pct: 8 },
      errors: {},
    });
  });

  it('treats an empty lump sum as 0', () => {
    const { input, errors } = validate({ ...valid, initial_amount: '' });
    expect(input.initial_amount).toBe(0);
    expect(errors).toEqual({});
  });

  it('allows a 0% return', () => {
    expect(validate({ ...valid, annual_return_pct: '0' }).errors).toEqual({});
  });

  it.each([
    ['initial_amount', '-1'],
    ['monthly_amount', '0'],
    ['monthly_amount', ''],
    ['monthly_amount', 'abc'],
    ['monthly_amount', '100000001'],
    ['years', '2.5'],
    ['years', '0'],
    ['years', '51'],
    ['annual_return_pct', '-1'],
    ['annual_return_pct', '101'],
  ])('rejects %s = "%s"', (field, value) => {
    expect(Object.keys(validate({ ...valid, [field]: value }).errors)).toEqual([field]);
  });
});

it.each(['', 'abc', '1e5', 'Infinity', '5 baht', '1.2.3'])('parseNumber rejects "%s"', (text) => {
  expect(parseNumber(text)).toBeNaN();
});
