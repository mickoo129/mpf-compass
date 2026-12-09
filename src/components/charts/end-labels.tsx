/**
 * 線尾直接寫名（MKPA 標準「圖表」：兩條以上嘅線會交叉就線尾寫名，唔好淨靠顏色）。
 * 用法：<Customized component={endLabels(names, colors)} />，再喺 LineChart margin.right 留 endLabelSpace(names) 位。
 */
type Pt = { x?: number | null; y?: number | null };
type Item = { item?: { props?: { dataKey?: string; hide?: boolean } }; props?: { points?: Pt[] } };

export function endLabelSpace(names: string[]): number {
  return Math.max(0, ...names.map((n) => n.length)) * 12 + 22;
}

export function endLabels(names: Record<string, string>, colors: Record<string, string>) {
  return function EndLabels(props: { formattedGraphicalItems?: Item[] }) {
    const ends = (props.formattedGraphicalItems ?? [])
      .map((it) => {
        const key = it.item?.props?.dataKey;
        if (!key || it.item?.props?.hide) return null;
        const pts = (it.props?.points ?? []).filter((p) => p.x != null && p.y != null);
        const last = pts[pts.length - 1];
        return last ? { key, x: last.x as number, y: last.y as number } : null;
      })
      .filter((e): e is { key: string; x: number; y: number } => e != null)
      .sort((a, b) => a.y - b.y);
    const placed: number[] = [];
    return (
      <g aria-hidden="true">
        {ends.map((e) => {
          let y = e.y;
          for (const q of placed) if (Math.abs(q - y) < 15) y = q + 15;
          placed.push(y);
          return (
            <g key={e.key}>
              <rect x={e.x + 7} y={y - 4} width={8} height={8} rx={2} fill={colors[e.key] ?? "#6F7377"} />
              <text x={e.x + 19} y={y + 4} fontSize={12} fontWeight={600} fill="var(--color-fg, #1D2B2A)">
                {names[e.key] ?? e.key}
              </text>
            </g>
          );
        })}
      </g>
    );
  };
}
