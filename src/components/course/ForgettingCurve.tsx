// Minh hoạ đường cong lãng quên: không ôn thì trí nhớ tụt nhanh; ôn đúng lúc sắp quên thì
// mỗi lần ôn trí nhớ bền hơn, đường cong thoải dần và lần ôn sau được giãn xa hơn.

const W = 340;
const H = 150;
const PAD = { l: 30, r: 10, t: 12, b: 26 };
const DAYS = 30;
const REVIEWS = [1, 3, 8, 20];

const x = (day: number) => PAD.l + (day / DAYS) * (W - PAD.l - PAD.r);
const y = (r: number) => PAD.t + (1 - r) * (H - PAD.t - PAD.b);

const C = {
  grid: 'rgb(var(--c-line))',
  label: 'rgb(var(--c-faint))',
  noReview: 'rgb(var(--c-bad))',
  review: 'rgb(var(--c-primary))',
};

function curve(start: number, end: number, stability: number) {
  const pts: string[] = [];
  for (let d = start; d <= end + 1e-9; d += 0.25) {
    pts.push(`${x(d).toFixed(1)},${y(Math.exp((Math.log(0.9) * (d - start)) / stability)).toFixed(1)}`);
  }
  return pts.join(' ');
}

export function ForgettingCurve() {
  const noReview = curve(0, DAYS, 0.4);
  const segments: string[] = [];
  let start = 0;
  let stability = 1;
  for (const r of [...REVIEWS, DAYS]) {
    segments.push(curve(start, r, stability));
    start = r;
    stability = stability * 2.5;
  }

  return (
    <figure className="panel p-4">
      <figcaption className="mb-2 text-sm font-bold text-ink">Đường cong lãng quên</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Đường cong lãng quên khi có và không có ôn tập">
        {[0, 0.5, 1].map(r => (
          <g key={r}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(r)} y2={y(r)} stroke={C.grid} strokeDasharray={r === 0 ? undefined : '2 4'} />
            <text x={PAD.l - 6} y={y(r) + 3} textAnchor="end" fontSize="9" fill={C.label}>
              {Math.round(r * 100)}%
            </text>
          </g>
        ))}
        {[0, 10, 20, 30].map(d => (
          <text key={d} x={x(d)} y={H - 8} textAnchor="middle" fontSize="9" fill={C.label}>
            {d === 0 ? 'hôm nay' : `${d} ngày`}
          </text>
        ))}
        <polyline points={noReview} fill="none" stroke={C.noReview} strokeOpacity="0.7" strokeWidth="1.5" strokeDasharray="4 3" />
        {segments.map((pts, i) => (
          <polyline key={i} points={pts} fill="none" stroke={C.review} strokeWidth="2" />
        ))}
        {REVIEWS.map(d => (
          <g key={d}>
            <line x1={x(d)} x2={x(d)} y1={y(0.9)} y2={y(1)} stroke={C.review} strokeWidth="2" />
            <circle cx={x(d)} cy={y(1)} r="3" fill={C.review} />
          </g>
        ))}
      </svg>
      <div className="mt-2 space-y-1 text-xs leading-relaxed text-muted">
        <p>
          <span className="font-semibold text-bad">Nét đứt:</span> học một lần rồi để đó, vài ngày sau gần như quên sạch.{' '}
          <span className="font-semibold text-primary">Nét liền:</span> ôn lại đúng lúc sắp quên (chấm tròn). Mỗi lần ôn, trí
          nhớ bền hơn nên lần ôn sau được giãn xa hơn: 1 → 3 → 8 → 20 ngày.
        </p>
        <p>App tự tính lịch đó cho từng thẻ dựa trên việc bạn bấm Quên / Khó / Nhớ / Dễ.</p>
      </div>
    </figure>
  );
}
