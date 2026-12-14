/**
 * MKPA 標準「排版」（2026-12，同 mkpa-tools/_standard/snippets.html 第 10 段一樣）：
 * 數字同單位之間嘅空格（「60 歲」「2026 年 2 月 1 日」「HKD 100,000」）改做不換行空格，唔會拆開兩行。
 * 只改 React 已經 hydrate 咗嘅節點（有 __reactFiber 屬性），未 hydrate 嘅（Suspense 遲啲先接手）留返之後幾輪再改，
 * 否則 SSR 文字對唔上會出 React #418。
 */
const N = " ";
const U = "年月日歲倍萬億個間項次天宗人份頁號元期級組區成類種位條張隻分秒小周星";
const A = new RegExp(`(\\d%?) (?=[${U}%])`, "g");
const D = new RegExp(`(\\d)(?=[${U}])`, "g"); // 數字緊貼單位（「10年」）補返不換行空格
const B = /([年月]) ?(?=\d)/g;
const C = /(HKD|USD|RMB|CNY|HK\$|US\$|第|約|共|每|逾|滿) (?=[\d$])/g;
const T = /\d ?[一-鿿%]|[年月] ?\d|(HKD|USD|RMB|CNY|HK\$|US\$|第|約|共|每|逾|滿) [\d$]/;
const hydrated = (el: Element) => Object.keys(el).some((k) => k.startsWith("__reactFiber"));
const SKIP: Record<string, 1> = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, CODE: 1, PRE: 1, NOSCRIPT: 1 };

export function keepUnits(root: Node = document.body): void {
  // 60 字以內嘅短段落平均分行（mkpa.css .mk-balance）；只改已 hydrate 嘅，免 React class 對唔上
  document.querySelectorAll("p:not(.mk-balance)").forEach((p) => {
    if (hydrated(p) && (p.textContent ?? "").trim().length <= 60) p.classList.add("mk-balance");
  });
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let n: Node | null;
  while ((n = w.nextNode())) {
    const v = n.nodeValue ?? "";
    const p = n.parentElement;
    if (!T.test(v) || !p || SKIP[p.nodeName] || p.isContentEditable || !hydrated(p)) continue;
    const x = v.replace(A, `$1${N}`).replace(D, `$1${N}`).replace(B, `$1${N}`).replace(C, `$1${N}`);
    if (x !== v) n.nodeValue = x;
  }
}

export function installKeepUnits(): () => void {
  let q = 0;
  keepUnits();
  // 頭幾秒再行幾次，接住遲 hydrate 嘅部分
  const timers = [500, 1500, 4000, 10000].map((t) => window.setTimeout(() => keepUnits(), t));
  const mo = new MutationObserver(() => {
    if (!q)
      q = requestAnimationFrame(() => {
        q = 0;
        keepUnits();
      });
  });
  mo.observe(document.body, { childList: true, subtree: true, characterData: true });
  return () => {
    mo.disconnect();
    timers.forEach((t) => window.clearTimeout(t));
    if (q) cancelAnimationFrame(q);
  };
}
