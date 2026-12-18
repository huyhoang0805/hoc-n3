import { describe, expect, it } from 'vitest';
import {
  DAY,
  MINUTE,
  SRS_CONFIG,
  dueAfterDays,
  formatDuration,
  noFuzz,
  retrievability,
  schedule,
  scheduleAnswer,
  type SrsState,
} from './srs';

// 10:00 sáng giờ địa phương, để "4 giờ sáng hôm sau" không phụ thuộc múi giờ máy chạy test
const NOW = new Date(2026, 11, 18, 10, 0, 0).getTime();

describe('schedule — thẻ mới', () => {
  it('Nhớ: đi qua các bước 1 phút → 10 phút → 1 ngày', () => {
    const s1 = schedule(undefined, 3, NOW, noFuzz);
    expect(s1.phase).toBe('learning');
    expect(s1.due - NOW).toBe(10 * MINUTE);

    const s2 = schedule(s1, 3, NOW + 10 * MINUTE, noFuzz);
    expect(s2.phase).toBe('review');
    expect(s2.interval).toBe(SRS_CONFIG.graduatingInterval);
    expect(s2.due).toBe(dueAfterDays(NOW + 10 * MINUTE, 1));
  });

  it('Quên: quay lại bước đầu, đến hạn sau 1 phút', () => {
    const s = schedule(undefined, 1, NOW, noFuzz);
    expect(s.step).toBe(0);
    expect(s.due - NOW).toBe(1 * MINUTE);
  });

  it('Dễ: tốt nghiệp ngay với 4 ngày', () => {
    const s = schedule(undefined, 4, NOW, noFuzz);
    expect(s.phase).toBe('review');
    expect(s.interval).toBe(SRS_CONFIG.easyInterval);
  });
});

describe('schedule — đang ôn', () => {
  const review = (interval: number, ease = 2.5): SrsState => ({
    phase: 'review',
    step: 0,
    interval,
    ease,
    due: NOW,
    reps: 3,
    lapses: 0,
    lastReview: NOW - interval * DAY,
  });

  it('Nhớ: khoảng cách nhân với hệ số dễ', () => {
    const s = schedule(review(4), 3, NOW, noFuzz);
    expect(s.interval).toBe(10);
    expect(s.ease).toBe(2.5);
  });

  it('khoảng cách luôn tăng ít nhất 1 ngày', () => {
    const s = schedule(review(1, 1.3), 2, NOW, noFuzz);
    expect(s.interval).toBe(2);
  });

  it('Quên: giảm hệ số dễ, rút ngắn khoảng cách, vào bước học lại 10 phút', () => {
    const s = schedule(review(20), 1, NOW, noFuzz);
    expect(s.phase).toBe('relearning');
    expect(s.lapses).toBe(1);
    expect(s.ease).toBeCloseTo(2.3);
    expect(s.interval).toBe(6);
    expect(s.due - NOW).toBe(10 * MINUTE);

    const back = schedule(s, 3, NOW + 10 * MINUTE, noFuzz);
    expect(back.phase).toBe('review');
    expect(back.interval).toBe(6);
  });

  it('không vượt quá 365 ngày', () => {
    expect(schedule(review(300), 4, NOW, noFuzz).interval).toBe(SRS_CONFIG.maxInterval);
  });
});

describe('scheduleAnswer — câu hỏi kiểu Duolingo', () => {
  it('đúng ngay lần đầu: ôn lại sau 2 ngày', () => {
    const s = scheduleAnswer(undefined, true, NOW, noFuzz);
    expect(s.phase).toBe('review');
    expect(s.interval).toBe(2);
  });

  it('sai: vào hàng câu sai sau 10 phút, cần đúng 2 lần để giãn lịch', () => {
    const wrong = scheduleAnswer(undefined, false, NOW, noFuzz);
    expect(wrong.phase).toBe('learning');
    expect(wrong.due - NOW).toBe(10 * MINUTE);

    const once = scheduleAnswer(wrong, true, NOW + 10 * MINUTE, noFuzz);
    expect(once.phase).toBe('learning');
    const twice = scheduleAnswer(once, true, NOW + 20 * MINUTE, noFuzz);
    expect(twice.phase).toBe('review');
  });
});

describe('retrievability — đường cong lãng quên', () => {
  it('còn 90% đúng lúc đến hạn, giảm dần sau đó', () => {
    const s = schedule(undefined, 4, NOW, noFuzz);
    const atDue = retrievability(s, s.lastReview + s.interval * DAY);
    expect(atDue).toBeCloseTo(0.9, 5);
    expect(retrievability(s, s.lastReview + 2 * s.interval * DAY)).toBeCloseTo(0.81, 5);
    expect(retrievability(s, s.lastReview)).toBe(1);
  });

  it('thẻ chưa học có độ nhớ 0', () => {
    expect(retrievability(undefined, NOW)).toBe(0);
  });
});

describe('dueAfterDays', () => {
  it('đến hạn lúc 4 giờ sáng', () => {
    const due = new Date(dueAfterDays(NOW, 3));
    expect(due.getHours()).toBe(4);
    expect(due.getDate()).toBe(21);
  });

  it('trước 4 giờ sáng vẫn tính là ngày hôm trước', () => {
    const lateNight = new Date(2026, 11, 19, 2, 0, 0).getTime();
    expect(new Date(dueAfterDays(lateNight, 1)).getDate()).toBe(19);
  });
});

describe('formatDuration', () => {
  it('hiển thị phút, ngày, tháng', () => {
    expect(formatDuration(10 * MINUTE)).toBe('10 phút');
    expect(formatDuration(3 * DAY)).toBe('3 ngày');
    expect(formatDuration(45 * DAY)).toBe('1,5 tháng');
  });
});
