import { useMemo, useState } from "react";
import { CartesianGrid, Customized, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { endLabelSpace, endLabels } from "@/components/charts/end-labels";
import { Card } from "@/components/ui/card";
import { catalogMeta, categoryCalendarPaths, sleeveCalendarPaths, type PathSeries, asOfZh } from "@/lib/mpf/catalog";
import { ReturnCell } from "@/components/funds/return-cell";
import { cn } from "@/lib/utils";

// MKPA 分類色盤：基金類別按次序 1–5
const CAT_COLORS: Record<string, string> = {
  equity: "#3072D4",
  mixed: "#D86F35",
  bond: "#953CB3",
  money: "#158E92",
  guaranteed: "#C29323",
};

// MKPA 分類色盤：地區按次序；大中華用中國嘅深色；環球用中性色（7）。指數圖用返同一套。
const DASHED = new Set(["greater-china"]);
// 線尾標籤用短名（「美國股票」→「美國」），手機先唔會將圖壓到好窄
const endName = (s: { zh: string; en: string }, zh: boolean) => (zh ? s.zh.replace(/股票$/, "") : s.en.replace(/ equity$/i, ""));

export const SLEEVE_COLORS: Record<string, string> = {
  us: "#3072D4",
  hk: "#D86F35",
  china: "#953CB3",
  "greater-china": "#953CB3", // 同中國一樣紫色，用虛線分（唔好加第 9 隻色）
  asia: "#158E92",
  europe: "#CD486B",
  japan: "#C29323",
  korea: "#845C4A",
  global: "#6F7377",
};

function chartRows(series: PathSeries[], mode: "nav" | "ret") {
  if (mode === "nav") {
    const years = series[0]?.nav.map((p) => p.year) ?? [];
    return years.map((year) => {
      const row: Record<string, number | string | null> = { year };
      for (const s of series) {
        row[s.id] = s.nav.find((p) => p.year === year)?.nav ?? null;
      }
      return row;
    });
  }
  const years = series[0]?.rets.map((p) => p.year) ?? [];
  return years.map((year) => {
    const row: Record<string, number | string | null> = { year };
    for (const s of series) {
      row[s.id] = s.rets.find((p) => p.year === year)?.ret ?? null;
    }
    return row;
  });
}

export function CategoryPathChart({ zh }: { zh: boolean }) {
  const [group, setGroup] = useState<"category" | "region">("category");
  const [mode, setMode] = useState<"nav" | "ret">("nav");
  const series = useMemo(
    () => (group === "category" ? categoryCalendarPaths() : sleeveCalendarPaths()),
    [group],
  );
  const data = useMemo(() => chartRows(series, mode), [series, mode]);
  const colors = group === "category" ? CAT_COLORS : SLEEVE_COLORS;
  const yDomain = useMemo((): [number, number] | undefined => {
    if (mode !== "nav") return undefined;
    const vals = series.flatMap((s) => s.nav.map((p) => p.nav)).filter((n): n is number => n != null);
    const top = Math.max(150, Math.ceil(Math.max(...vals) / 10) * 10);
    return [50, top];
  }, [mode, series]);

  return (
    <Card>
      <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="font-display text-lg">{zh ? "類別走勢（曆年中位）" : "Category path (calendar median)"}</h2>
          <p className="mt-1 w-full text-xs leading-relaxed text-muted">
            {zh
              ? "折線是積金局曆年中位（2021–2025），2020 年底＝100。積金局尚未公布 2026 全年，故線不會畫到 2026。下方市場指數圖才更新至近日。"
              : "The line is MPFA calendar medians 2021–2025 (end-2020 = 100). 2026 is not a published calendar year yet. The market-index chart below runs to recent dates."}
          </p>
        </div>
        <div className="flex flex-col items-stretch gap-1 sm:items-end">
          <div className="inline-flex rounded-lg bg-tint-sky p-1">
            {(
              [
                ["category", zh ? "類別" : "Type"],
                ["region", zh ? "地區" : "Region"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setGroup(id)}
                className={cn("h-8 rounded-md px-2.5 text-xs", group === id ? "bg-white text-fg shadow-sm" : "text-muted")}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="inline-flex rounded-lg bg-tint-sky p-1">
            {(
              [
                ["nav", zh ? "累積（100 起）" : "Growth of 100"],
                ["ret", zh ? "每年回報" : "Calendar year"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setMode(id)}
                className={cn("h-8 rounded-md px-2.5 text-xs", mode === id ? "bg-white text-fg shadow-sm" : "text-muted")}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="h-60 min-w-0 sm:h-72">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: endLabelSpace(series.map((s) => endName(s, zh))), left: 0, bottom: 0 }}>
            <CartesianGrid stroke="var(--color-border)" vertical={false} />
            <XAxis dataKey="year" tick={{ fontSize: 12, fill: "var(--color-muted)" }} />
            <YAxis
              width={44}
              domain={yDomain}
              allowDataOverflow={false}
              tick={{ fontSize: 12, fill: "var(--color-muted)" }}
              tickFormatter={(v: number) => (mode === "nav" ? String(Math.round(v)) : `${v}`)}
            />
            <Tooltip
              formatter={(v: number, name: string) => {
                const s = series.find((x) => x.id === name);
                const label = s ? (zh ? s.zh : s.en) : name;
                return [mode === "nav" ? v.toFixed(1) : `${v.toFixed(1)}%`, label];
              }}
              contentStyle={{ background: "var(--color-card)", border: "1px solid var(--color-border)", fontSize: 12 }}
            />
            <Legend
              formatter={(id: string) => {
                const s = series.find((x) => x.id === id);
                return s ? (zh ? s.zh : s.en) : id;
              }}
              wrapperStyle={{ fontSize: 12 }}
            />
            {series.map((s) => (
              <Line
                key={s.id}
                type="monotone"
                dataKey={s.id}
                stroke={colors[s.id] ?? "#6F7377"}
                strokeWidth={s.id === "equity" || s.id === "us" ? 2.4 : 1.7}
                strokeDasharray={DASHED.has(s.id) ? "6 4" : undefined}
                dot={{ r: 3 }}
                connectNulls
              />
            ))}
            <Customized
              component={endLabels(
                Object.fromEntries(series.map((s) => [s.id, endName(s, zh)])),
                colors,
              )}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[520px] text-sm">
          <thead>
            <tr className="border-b border-border text-xs text-muted">
              <th className="py-1.5 pr-3 text-left font-medium">{zh ? "組別" : "Group"}</th>
              <th className="py-1.5 px-2 text-right font-medium">{zh ? "5年年化" : "5Y p.a."}</th>
              <th className="py-1.5 px-2 text-right font-medium">{zh ? "10年年化" : "10Y p.a."}</th>
              <th className="py-1.5 pl-2 text-right font-medium">{zh ? "成立至今" : "Since launch"}</th>
            </tr>
          </thead>
          <tbody>
            {series.map((s) => (
              <tr key={s.id} className="border-b border-border/60 last:border-0">
                <td className="py-1.5 pr-3">
                  {DASHED.has(s.id) ? (
                    <span className="mr-2 inline-block w-3 align-middle" style={{ borderTop: `2px dashed ${colors[s.id]}` }} />
                  ) : (
                    <span className="mr-2 inline-block size-2 rounded-full" style={{ background: colors[s.id] }} />
                  )}
                  {zh ? s.zh : s.en}
                </td>
                <td className="py-1.5 px-2 text-right">
                  <ReturnCell value={s.ret5y} />
                </td>
                <td className="py-1.5 px-2 text-right">
                  <ReturnCell value={s.ret10y} />
                </td>
                <td className="py-1.5 pl-2 text-right">
                  <ReturnCell value={s.retSince} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 text-xs leading-relaxed text-subtle">
          {zh
            ? `5 年、10 年、成立至今：積金局年化中位，截至 ${asOfZh}。沒有官方「年初至今」。成立至今每檔起步日不同。`
            : `5Y, 10Y and since launch: official annualized medians as of ${catalogMeta.asOf}. No official YTD. Since-launch start dates differ by fund.`}
        </p>
      </div>
    </Card>
  );
}
