import { baht } from '../format';
import type { YearRow } from '../types';

export default function YearlyTable({ rows }: { rows: YearRow[] }) {
  return (
    <div className="table-scroll" tabIndex={0} role="region" aria-label="ตารางรายปี">
      <table>
        <thead>
          <tr>
            <th scope="col">ปีที่</th>
            <th scope="col">ลงเอง</th>
            <th scope="col">กำไร</th>
            <th scope="col">มูลค่ารวม</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.year}>
              <th scope="row">{row.year}</th>
              <td>{baht(row.principal)}</td>
              <td>{baht(row.profit)}</td>
              <td className="total">{baht(row.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
