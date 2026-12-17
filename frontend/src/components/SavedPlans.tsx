import { useState } from 'react';
import { baht, plain } from '../format';
import type { PlanSummary } from '../types';

interface Props {
  plans: PlanSummary[] | null; // null = not loaded yet
  error: string;
  openId: number | null;
  busy: boolean;
  onRetry: () => void;
  onOpen: (id: number) => void;
  onDelete: (id: number) => void;
}

export default function SavedPlans({ plans, error, openId, busy, onRetry, onOpen, onDelete }: Props) {
  const [confirmId, setConfirmId] = useState<number | null>(null);

  if (error && !plans) {
    return (
      <div className="alert" role="alert">
        <p>{error}</p>
        <button className="button-quiet" onClick={onRetry}>โหลดใหม่</button>
      </div>
    );
  }
  if (!plans) return <p className="muted" role="status">กำลังโหลดแผน</p>;

  return (
    <>
      {error && <p className="alert" role="alert">{error}</p>}
      {plans.length === 0 && <p className="muted">ยังไม่มีแผน ตั้งชื่อด้านบนเพื่อเก็บแผนแรก</p>}
      <ul className="plans">
        {plans.map((plan) => (
          <li key={plan.id} className={plan.id === openId ? 'open' : undefined}>
            <div className="plan-text">
              <h3>{plan.name}</h3>
              <p>
                เดือนละ {plain(plan.monthly_amount)} บาท {plan.years} ปี ที่ {plain(plan.annual_return_pct)}%
              </p>
            </div>
            <p className="plan-value">{baht(plan.total_value)}</p>
            <div
              className="ratio"
              role="img"
              aria-label={`ลงเอง ${baht(plan.total_principal)} กำไร ${baht(plan.total_profit)}`}
            >
              <span style={{ flexGrow: plan.total_principal }} />
              {plan.total_profit > 0 && <span style={{ flexGrow: plan.total_profit }} />}
            </div>
            <div className="plan-actions">
              {confirmId === plan.id ? (
                <>
                  <button className="button-danger" disabled={busy} onClick={() => onDelete(plan.id)}>
                    ยืนยันลบ
                  </button>
                  <button className="button-quiet" onClick={() => setConfirmId(null)}>เก็บไว้</button>
                </>
              ) : (
                <>
                  <button
                    className="button-quiet"
                    disabled={busy}
                    aria-label={`เปิดดู ${plan.name}`}
                    onClick={() => onOpen(plan.id)}
                  >
                    เปิดดู
                  </button>
                  <button
                    className="button-text"
                    aria-label={`ลบ ${plan.name}`}
                    onClick={() => setConfirmId(plan.id)}
                  >
                    ลบ
                  </button>
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
