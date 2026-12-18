import type { DcaInput, DcaResult, PlanDetail, PlanSummary } from './types';

export class ApiError extends Error {
  constructor(
    readonly status: number, // 0 = the request never reached the server
    readonly fields: Record<string, string> = {},
  ) {
    super(`API error ${status}`);
  }
}

async function request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0);
  }
  if (!res.ok) {
    // A proxy error has no JSON body, so fall back to an empty object.
    const data = await res.json().catch(() => ({}));
    throw new ApiError(res.status, data?.error?.fields);
  }
  return res.status === 204 ? (undefined as T) : res.json();
}

export const calculate = (input: DcaInput) => request<DcaResult>('/calculate', 'POST', input);
export const listPlans = () => request<PlanSummary[]>('/plans');
export const getPlan = (id: number) => request<PlanDetail>(`/plans/${id}`);
export const createPlan = (name: string, input: DcaInput) =>
  request<PlanDetail>('/plans', 'POST', { name, ...input });
export const deletePlan = (id: number) => request<void>(`/plans/${id}`, 'DELETE');

export function describeError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 400) return 'ข้อมูลไม่ถูกต้อง ตรวจช่องที่กรอกแล้วลองใหม่';
    if (error.status === 404) return 'ไม่พบแผนนี้ อาจถูกลบไปแล้ว';
    if (error.status === 409) return 'ที่เก็บแผนเต็มแล้ว (1,000 แผน) ลบแผนที่ไม่ใช้ก่อนแล้วลองใหม่';
  }
  return 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ ข้อมูลที่กรอกยังอยู่ ลองใหม่อีกครั้ง';
}
