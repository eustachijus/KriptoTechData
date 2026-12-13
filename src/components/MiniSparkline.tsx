interface MiniSparklineProps {
  data: number[];
  isNegative: boolean;
  width?: number;
  height?: number;
}

export function MiniSparkline({
  data,
  isNegative,
  width = 88,
  height = 28,
}: MiniSparklineProps) {
  if (!data || data.length < 2) {
    return <div style={{ width, height }} className="opacity-30" />;
  }

  // Downsample to ~36 points for razor-sharp rendering
  const step = Math.max(1, Math.floor(data.length / 36));
  const sampled: number[] = [];
  for (let i = 0; i < data.length; i += step) {
    sampled.push(data[i]);
  }
  if (sampled[sampled.length - 1] !== data[data.length - 1]) {
    sampled.push(data[data.length - 1]);
  }

  const min = Math.min(...sampled);
  const max = Math.max(...sampled);
  const range = max - min || 1;
  const pad = 2;

  const points = sampled
    .map((val, idx) => {
      const x = pad + (idx / (sampled.length - 1)) * (width - pad * 2);
      const y = height - pad - ((val - min) / range) * (height - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const mean = sampled.reduce((a, b) => a + b, 0) / sampled.length;
  const meanY = height - pad - ((mean - min) / range) * (height - pad * 2);

  const strokeColor = isNegative ? '#e11d48' : '#16a34a';

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="overflow-visible shrink-0"
      aria-hidden="true"
    >
      <line
        x1={pad}
        y1={meanY}
        x2={width - pad}
        y2={meanY}
        stroke="currentColor"
        strokeOpacity={0.18}
        strokeDasharray="2 2"
        strokeWidth={1}
      />
      <polyline
        fill="none"
        stroke={strokeColor}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
}
