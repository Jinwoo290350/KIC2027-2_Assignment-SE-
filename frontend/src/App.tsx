import { type SubmitEvent, useCallback, useEffect, useState } from 'react';
import * as api from './api';
import CalculatorForm from './components/CalculatorForm';
import GrowthChart from './components/GrowthChart';
import SavedPlans from './components/SavedPlans';
import Summary from './components/Summary';
import YearlyTable from './components/YearlyTable';
import { plain } from './format';
import type { DcaInput, DcaResult, PlanSummary } from './types';
import { FIELD_NAMES, type FieldErrors, type FormValues, messageFor, validate } from './validation';

const DEFAULTS: DcaInput = {
  initial_amount: 10_000,
  monthly_amount: 5_000,
  years: 10,
  annual_return_pct: 8,
};

const toForm = (input: DcaInput) =>
  Object.fromEntries(FIELD_NAMES.map((name) => [name, plain(input[name])])) as FormValues;

/** What the chart shows. `input` is kept so that saving always matches the chart. */
interface View {
  input: DcaInput;
  result: DcaResult;
  plan: { id: number; name: string } | null;
}

export default function App() {
  const [values, setValues] = useState<FormValues>(() => toForm(DEFAULTS));
  const [serverErrors, setServerErrors] = useState<FieldErrors>({});
  const [view, setView] = useState<View | null>(null);
  const [calcBusy, setCalcBusy] = useState(true); // the first calculation starts on load
  const [calcError, setCalcError] = useState('');

  const [plans, setPlans] = useState<PlanSummary[] | null>(null);
  const [plansError, setPlansError] = useState('');
  const [planBusy, setPlanBusy] = useState(false);

  const [name, setName] = useState('');
  const [saveNote, setSaveNote] = useState<{ ok: boolean; text: string } | null>(null);

  const runCalculation = useCallback(async (input: DcaInput) => {
    setCalcBusy(true);
    setCalcError('');
    setServerErrors({});
    try {
      setView({ input, result: await api.calculate(input), plan: null });
      setSaveNote(null);
    } catch (error) {
      setCalcError(api.describeError(error));
      if (error instanceof api.ApiError) {
        const bad = FIELD_NAMES.filter((field) => field in error.fields);
        setServerErrors(Object.fromEntries(bad.map((field) => [field, messageFor(field)])));
      }
    } finally {
      setCalcBusy(false);
    }
  }, []);

  const loadPlans = useCallback(async () => {
    setPlansError('');
    try {
      setPlans(await api.listPlans());
    } catch (error) {
      setPlansError(api.describeError(error));
    }
  }, []);

  useEffect(() => {
    void runCalculation(DEFAULTS);
    void loadPlans();
  }, [runCalculation, loadPlans]);

  async function savePlan(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!view) return;
    const cleanName = name.trim();
    if (!cleanName) {
      setSaveNote({ ok: false, text: 'ตั้งชื่อแผนก่อนบันทึก' });
      return;
    }
    setPlanBusy(true);
    setSaveNote(null);
    try {
      const plan = await api.createPlan(cleanName, view.input);
      setView({ input: view.input, result: plan, plan });
      setName('');
      setSaveNote({ ok: true, text: `บันทึก ${plan.name} แล้ว` });
      await loadPlans();
    } catch (error) {
      setSaveNote({ ok: false, text: api.describeError(error) });
    } finally {
      setPlanBusy(false);
    }
  }

  async function openPlan(id: number) {
    setPlanBusy(true);
    setPlansError('');
    try {
      const plan = await api.getPlan(id);
      const input = Object.fromEntries(FIELD_NAMES.map((f) => [f, plan[f]])) as unknown as DcaInput;
      setView({ input, result: plan, plan });
      setValues(toForm(input));
      setServerErrors({});
      setCalcError('');
      setSaveNote(null);
      window.scrollTo({ top: 0 });
    } catch (error) {
      await loadPlans(); // the plan may be gone, so refresh the list first
      setPlansError(api.describeError(error));
    } finally {
      setPlanBusy(false);
    }
  }

  async function removePlan(id: number) {
    setPlanBusy(true);
    setPlansError('');
    try {
      await api.deletePlan(id);
      if (view?.plan?.id === id) setView({ ...view, plan: null });
      setSaveNote(null);
      await loadPlans();
    } catch (error) {
      await loadPlans();
      setPlansError(api.describeError(error));
    } finally {
      setPlanBusy(false);
    }
  }

  const { input: typed } = validate(values);
  const edited = view !== null && FIELD_NAMES.some((field) => typed[field] !== view.input[field]);

  return (
    <>
      <header className="top">
        <nav>
          <span className="brand">DCA Planner</span>
          <a href="#plans">แผนที่บันทึกไว้</a>
        </nav>
        <CalculatorForm
          values={values}
          serverErrors={serverErrors}
          busy={calcBusy}
          disabled={calcBusy || planBusy}
          onChange={(next) => {
            setValues(next);
            setServerErrors({});
          }}
          onSubmit={runCalculation}
        />
        {calcError && <p className="top-alert" role="alert">{calcError}</p>}
        <p className="assumption">
          {edited && !calcError
            ? 'ตัวเลขเปลี่ยนแล้ว กดคำนวณเพื่ออัปเดตกราฟ'
            : 'คิดแบบลงเงินทุกสิ้นเดือนและทบต้นรายเดือน เป็นการประมาณการ ผลตอบแทนจริงขึ้นลงได้ทุกปี'}
        </p>
      </header>

      <section className="results" aria-label="ผลลัพธ์" aria-busy={calcBusy}>
        {view ? (
          <>
            <Summary input={view.input} result={view.result} planName={view.plan?.name} />
            <GrowthChart key={JSON.stringify(view.input)} input={view.input} result={view.result} />
          </>
        ) : (
          <h1 role="status">{calcBusy ? 'กำลังคำนวณ' : 'ยังแสดงผลไม่ได้'}</h1>
        )}
      </section>

      <main>
        <section>
          <h2>ตัวเลขรายปี</h2>
          {view ? (
            <YearlyTable rows={view.result.yearly_breakdown} />
          ) : (
            <p className="muted">ตารางจะขึ้นหลังคำนวณสำเร็จ</p>
          )}
        </section>

        <section id="plans">
          <h2>แผนที่บันทึกไว้</h2>
          <form className="save" onSubmit={savePlan} noValidate>
            <label htmlFor="plan-name">ตั้งชื่อแผนที่แสดงอยู่</label>
            <div>
              <input
                id="plan-name"
                value={name}
                maxLength={100}
                autoComplete="off"
                placeholder="เช่น เงินดาวน์บ้าน"
                onChange={(e) => {
                  setName(e.target.value);
                  setSaveNote(null);
                }}
                aria-invalid={saveNote?.ok === false}
                aria-describedby="save-note"
              />
              <button className="button-green" type="submit" disabled={!view || planBusy || calcBusy}>
                บันทึกแผน
              </button>
            </div>
            <p id="save-note" role="status" className={saveNote?.ok ? 'note ok' : 'note error'}>
              {saveNote?.text}
            </p>
          </form>
          <SavedPlans
            plans={plans}
            error={plansError}
            openId={view?.plan?.id ?? null}
            busy={planBusy || calcBusy}
            onRetry={loadPlans}
            onOpen={openPlan}
            onDelete={removePlan}
          />
        </section>
      </main>
    </>
  );
}
