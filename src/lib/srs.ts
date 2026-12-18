// Lặp lại ngắt quãng (spaced repetition) dựa trên đường cong lãng quên Ebbinghaus.
//
// Ý tưởng: trí nhớ về một từ giảm dần theo thời gian, xấp xỉ R(t) = e^(-t/S), trong đó S là
// "độ bền" của trí nhớ. Mỗi lần ôn đúng lúc sắp quên, S tăng lên nên lần ôn sau được giãn xa hơn
// (1 ngày → 3 ngày → 1 tuần → 3 tuần…). Thuật toán dưới đây là biến thể SM-2 (giống Anki):
//   - Thẻ mới đi qua các bước học ngắn (1 phút, 10 phút) rồi "tốt nghiệp" sang lịch ôn theo ngày.
//   - Khi ôn, khoảng cách mới = khoảng cách cũ × hệ số dễ (ease, mặc định 2,5).
//   - Quên (bấm "Quên") thì hệ số dễ giảm, khoảng cách bị rút ngắn và thẻ quay lại bước học lại.
// Lịch được tính sao cho lúc thẻ đến hạn, xác suất còn nhớ ≈ 90%.

export type Grade = 1 | 2 | 3 | 4;
export type Phase = 'learning' | 'review' | 'relearning';

export const GRADE_LABEL: Record<Grade, string> = { 1: 'Quên', 2: 'Khó', 3: 'Nhớ', 4: 'Dễ' };

export interface SrsState {
  phase: Phase;
  /** Vị trí trong các bước học / học lại */
  step: number;
  /** Khoảng cách ôn hiện tại, tính bằng ngày (giữ nguyên khi đang học lại) */
  interval: number;
  ease: number;
  /** Thời điểm đến hạn (epoch ms) */
  due: number;
  reps: number;
  lapses: number;
  lastReview: number;
}

export const SRS_CONFIG = {
  /** phút */
  learningSteps: [1, 10],
  /** phút */
  relearningSteps: [10],
  /** ngày */
  graduatingInterval: 1,
  /** ngày */
  easyInterval: 4,
  /** ngày: câu hỏi trả lời đúng ngay lần đầu */
  firstCorrectInterval: 2,
  startEase: 2.5,
  minEase: 1.3,
  hardFactor: 1.2,
  easyBonus: 1.3,
  /** Sau khi quên, khoảng cách mới = 30% khoảng cách cũ (tối thiểu 1 ngày) */
  lapseFactor: 0.3,
  maxInterval: 365,
  targetRetention: 0.9,
  /** Giờ trong ngày mà thẻ ôn theo ngày đến hạn */
  dayStartsAtHour: 4,
} as const;

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

export type Fuzz = (intervalDays: number) => number;

/** Xáo nhẹ ±5% để các thẻ học cùng ngày không dồn đến hạn cùng một ngày. */
export const randomFuzz: Fuzz = days => {
  if (days < 3) return Math.round(days);
  const spread = Math.max(1, Math.round(days * 0.05));
  return Math.round(days) + Math.floor(Math.random() * (2 * spread + 1)) - spread;
};

export const noFuzz: Fuzz = days => Math.round(days);

/** Đến hạn vào {dayStartsAtHour} giờ sáng của ngày thứ `days` kể từ hôm nay. */
export function dueAfterDays(now: number, days: number): number {
  const d = new Date(now);
  d.setHours(SRS_CONFIG.dayStartsAtHour, 0, 0, 0);
  if (d.getTime() > now) d.setDate(d.getDate() - 1);
  d.setDate(d.getDate() + days);
  return d.getTime();
}

function newState(now: number): SrsState {
  return {
    phase: 'learning',
    step: 0,
    interval: 0,
    ease: SRS_CONFIG.startEase,
    due: now,
    reps: 0,
    lapses: 0,
    lastReview: now,
  };
}

function graduate(s: SrsState, days: number, now: number, fuzz: Fuzz): SrsState {
  const interval = Math.min(SRS_CONFIG.maxInterval, Math.max(1, fuzz(days)));
  return { ...s, phase: 'review', step: 0, interval, due: dueAfterDays(now, interval) };
}

/** Tính trạng thái mới sau khi chấm một thẻ. `prev` undefined = thẻ mới. */
export function schedule(prev: SrsState | undefined, grade: Grade, now: number, fuzz: Fuzz = randomFuzz): SrsState {
  const base = prev ?? newState(now);
  const s: SrsState = { ...base, reps: base.reps + 1, lastReview: now };

  if (s.phase === 'learning' || s.phase === 'relearning') {
    const steps: readonly number[] =
      s.phase === 'learning' ? SRS_CONFIG.learningSteps : SRS_CONFIG.relearningSteps;
    const step = Math.min(s.step, steps.length - 1);
    if (grade === 1) {
      return { ...s, step: 0, due: now + steps[0] * MINUTE };
    }
    if (grade === 2) {
      const cur = steps[step];
      const next = steps[step + 1] ?? cur * 2;
      return { ...s, step, due: now + ((cur + next) / 2) * MINUTE };
    }
    if (grade === 3) {
      if (step + 1 < steps.length) {
        return { ...s, step: step + 1, due: now + steps[step + 1] * MINUTE };
      }
      const days = s.phase === 'learning' ? SRS_CONFIG.graduatingInterval : Math.max(1, s.interval);
      return graduate(s, days, now, noFuzz);
    }
    const days = s.phase === 'learning' ? SRS_CONFIG.easyInterval : Math.max(1, s.interval) + 1;
    return graduate(s, days, now, noFuzz);
  }

  // phase === 'review'
  const elapsedDays = Math.max(0, (now - base.lastReview) / DAY);
  const overdue = Math.max(0, elapsedDays - s.interval);

  if (grade === 1) {
    return {
      ...s,
      phase: 'relearning',
      step: 0,
      lapses: s.lapses + 1,
      ease: Math.max(SRS_CONFIG.minEase, s.ease - 0.2),
      interval: Math.max(1, Math.round(s.interval * SRS_CONFIG.lapseFactor)),
      due: now + SRS_CONFIG.relearningSteps[0] * MINUTE,
    };
  }

  let ease = s.ease;
  let days: number;
  if (grade === 2) {
    days = Math.max(s.interval + 1, s.interval * SRS_CONFIG.hardFactor);
    ease = Math.max(SRS_CONFIG.minEase, ease - 0.15);
  } else if (grade === 3) {
    days = Math.max(s.interval + 1, (s.interval + overdue / 2) * ease);
  } else {
    days = Math.max(s.interval + 1, (s.interval + overdue) * ease * SRS_CONFIG.easyBonus);
    ease = ease + 0.15;
  }
  const interval = Math.min(SRS_CONFIG.maxInterval, Math.max(1, fuzz(days)));
  return { ...s, ease, interval, due: dueAfterDays(now, interval) };
}

/**
 * Câu hỏi bài tập (kiểu Duolingo): đúng ngay lần đầu thì hẹn ôn sau 2 ngày;
 * sai thì vào hàng "ôn câu sai" sau 10 phút và phải đúng lại mới được giãn lịch.
 */
export function scheduleAnswer(
  prev: SrsState | undefined,
  correct: boolean,
  now: number,
  fuzz: Fuzz = randomFuzz,
): SrsState {
  if (!prev) {
    const s = { ...newState(now), reps: 1 };
    if (correct) return graduate(s, SRS_CONFIG.firstCorrectInterval, now, noFuzz);
    return { ...s, step: 0, lapses: 1, due: now + SRS_CONFIG.relearningSteps[0] * MINUTE };
  }
  return schedule(prev, correct ? 3 : 1, now, fuzz);
}

/** Xác suất còn nhớ ước tính tại thời điểm `now` (0..1), theo đường cong lãng quên. */
export function retrievability(state: SrsState | undefined, now: number): number {
  if (!state) return 0;
  const elapsed = Math.max(0, now - state.lastReview) / DAY;
  const stability =
    state.phase === 'review' ? state.interval : Math.max(state.due - state.lastReview, MINUTE) / DAY;
  return Math.exp((Math.log(SRS_CONFIG.targetRetention) * elapsed) / Math.max(stability, 1 / 1440));
}

export function isDue(state: SrsState | undefined, now: number): boolean {
  return !!state && state.due <= now;
}

/** Khoảng thời gian tới lần ôn tiếp theo cho từng mức chấm, để hiện trên nút. */
export function previewIntervals(prev: SrsState | undefined, now: number): Record<Grade, number> {
  const out = {} as Record<Grade, number>;
  for (const g of [1, 2, 3, 4] as Grade[]) out[g] = schedule(prev, g, now, noFuzz).due - now;
  return out;
}

export function formatDuration(ms: number): string {
  const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1).replace('.', ','));
  if (ms < HOUR) return `${Math.max(1, Math.round(ms / MINUTE))} phút`;
  if (ms < DAY - HOUR) return `${Math.round(ms / HOUR)} giờ`;
  const days = Math.round(ms / DAY);
  if (days < 30) return `${Math.max(1, days)} ngày`;
  if (days < 365) return `${fmt(Math.round((days / 30) * 10) / 10)} tháng`;
  return `${fmt(Math.round((days / 365) * 10) / 10)} năm`;
}

export function phaseLabel(state: SrsState | undefined): string {
  if (!state) return 'Mới';
  if (state.phase === 'learning') return 'Đang học';
  if (state.phase === 'relearning') return 'Học lại';
  return 'Đang ôn';
}
