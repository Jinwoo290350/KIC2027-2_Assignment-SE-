import type { CSSProperties } from 'react';
import { baht, plain } from '../format';
import type { DcaInput, DcaResult } from '../types';

interface Props {
  input: DcaInput;
  result: DcaResult;
  planName?: string;
}

export default function Summary({ input, result, planName }: Props) {
  const { total_principal, total_profit, total_value, yearly_breakdown, range } = result;
  const total = baht(total_value);
  const fit = { '--fit': Math.min(1, 9 / total.length) } as CSSProperties; // long numbers shrink
  const share = Math.round((total_principal / total_value) * 100);
  const tipping = yearly_breakdown.find((row) => row.profit > row.principal);

  return (
    <div className="summary" aria-live="polite">
      {planName && <p className="plan-name">{planName}</p>}
      <h1>
        ครบ {input.years} ปี พอร์ตจะมีมูลค่าประมาณ
        <span className="big-number" style={fit}>{total} <small>บาท</small></span>
      </h1>
      <p className="range-text">
        ถ้าผลตอบแทนจริงอยู่ที่ {plain(range.low_return_pct)}% ถึง {plain(range.high_return_pct)}% จะได้{' '}
        <b>{baht(range.low_values[input.years - 1])}</b> ถึง <b>{baht(range.high_values[input.years - 1])}</b> บาท
      </p>

      <div className="split" aria-hidden="true">
        <span className="principal" style={{ flexGrow: total_principal }} />
        {total_profit > 0 && <span className="value" style={{ flexGrow: total_profit }} />}
      </div>
      <dl>
        <div>
          <dt><i className="key principal" />เงินที่ลงเอง {share}%</dt>
          <dd>{baht(total_principal)}</dd>
        </div>
        <div>
          <dt><i className="key value" />กำไรทบต้น {100 - share}%</dt>
          <dd>{baht(total_profit)}</dd>
        </div>
      </dl>
      <p className="insight">
        {tipping
          ? `กำไรสะสมแซงเงินที่ลงเองในปีที่ ${tipping.year}`
          : 'ในช่วงนี้มูลค่าส่วนใหญ่ยังมาจากเงินที่ลงเอง'}
      </p>
    </div>
  );
}
