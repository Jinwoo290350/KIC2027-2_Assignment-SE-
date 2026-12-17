export interface DcaInput {
  initial_amount: number;
  monthly_amount: number;
  years: number;
  annual_return_pct: number;
}

export interface YearRow {
  year: number;
  principal: number;
  profit: number;
  value: number;
}

/** The same plan at a lower and a higher return, one value per year. */
export interface DcaRange {
  low_return_pct: number;
  high_return_pct: number;
  low_values: number[];
  high_values: number[];
}

export interface DcaResult {
  total_principal: number;
  total_profit: number;
  total_value: number;
  yearly_breakdown: YearRow[];
  range: DcaRange;
}

export interface PlanSummary extends DcaInput, Omit<DcaResult, 'yearly_breakdown' | 'range'> {
  id: number;
  name: string;
  created_at: string;
}

export type PlanDetail = PlanSummary & DcaResult;
