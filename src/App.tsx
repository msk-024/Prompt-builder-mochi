import { useEffect, useMemo, useState } from "react";
import {
  Check,
  Clapperboard,
  Copy,
  Film,
  History,
  Image as ImageIcon,
  Music,
  RotateCcw,
  Sparkles,
  Trash2,
  Tv,
} from "lucide-react";
import partsJson from "./data/parts.json";
import type {
  Dictionary,
  HistoryItem,
  Option,
  Selection,
  Vars,
} from "./lib/types";
import {
  compose,
  conflictWith,
  missingRequired,
  titleOf,
  usedVariables,
} from "./lib/compose";
import { loadHistory, saveHistory } from "./lib/storage";

const dict = partsJson as Dictionary;

const MODES = [
  { id: "image", label: "画像", icon: ImageIcon, ready: true },
  { id: "video", label: "動画", icon: Film, ready: false },
  { id: "mv", label: "MV", icon: Music, ready: false },
  { id: "cm", label: "CM", icon: Tv, ready: false },
  { id: "anime", label: "アニメ", icon: Clapperboard, ready: false },
] as const;

const INITIAL: Selection = {
  aspect: "4_5",
  content_track: "person_profile",
  count: "count_1",
};

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
  }
}

export default function App() {
  const [selection, setSelection] = useState<Selection>(INITIAL);
  const [vars, setVars] = useState<Vars>({});
  const [note, setNote] = useState("");
  const [history, setHistory] = useState<HistoryItem[]>(() => loadHistory());
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => saveHistory(history), [history]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const missing = missingRequired(dict, selection);
  const variables = usedVariables(dict, selection);
  const result = useMemo(
    () => (missing.length ? null : compose(dict, selection, vars, note)),
    [selection, vars, note, missing.length],
  );

  const toggle = (catId: string, optId: string) => {
    if (selection[catId] === optId) {
      const next = { ...selection };
      delete next[catId];
      setSelection(next);
      return;
    }
    const opt = dict.categories
      .find((c) => c.id === catId)!
      .options.find((o) => o.id === optId)!;
    const next: Selection = { ...selection, [catId]: optId };
    const removed: string[] = [];
    for (const c of dict.categories) {
      if (c.id === catId || !next[c.id]) continue;
      const other = c.options.find((o) => o.id === next[c.id])!;
      if (
        other.conflicts?.includes(optId) ||
        opt.conflicts?.includes(other.id)
      ) {
        removed.push(other.label);
        delete next[c.id];
      }
    }
    setSelection(next);
    if (removed.length)
      setToast(`組み合わせられない「${removed.join("」「")}」を外しました`);
  };

  const handleCopy = async (kind: "full" | "reminder") => {
    if (!result) return;
    await copyText(kind === "full" ? result.full : result.reminder);
    setToast(
      kind === "full"
        ? "初回用をコピーしました"
        : "2枚目以降用をコピーしました",
    );
    if (kind === "full") {
      const key = JSON.stringify({ selection, vars, note: note.trim() });
      setHistory((h) => {
        if (
          h[0] &&
          JSON.stringify({
            selection: h[0].selection,
            vars: h[0].vars,
            note: h[0].note ?? "",
          }) === key
        )
          return h;
        const item: HistoryItem = {
          id: crypto.randomUUID?.() ?? String(Date.now()),
          createdAt: Date.now(),
          title: titleOf(dict, selection),
          selection,
          vars,
          note: note.trim() || undefined,
        };
        return [item, ...h];
      });
    }
  };

  const restore = (item: HistoryItem) => {
    setSelection({ ...INITIAL, ...item.selection });
    setVars(item.vars);
    setNote(item.note ?? "");
    setToast("履歴から復元しました");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const categories = [...dict.categories]
    .filter(
      (c) =>
        !c.tracks ||
        (selection.content_track && c.tracks.includes(selection.content_track)),
    )
    .sort((a, b) => a.order - b.order);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 pb-28 lg:pb-10">
      {/* ヘッダー */}
      <header className="sticky top-0 z-20 border-b border-zinc-800 bg-zinc-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-amber-300" />
            <h1 className="text-lg font-bold tracking-wide">
              プロンプトビルダー
            </h1>
            <span className="text-xs text-zinc-500">部品 v{dict.version}</span>
          </div>
          <nav className="flex gap-1 overflow-x-auto" aria-label="モード">
            {MODES.map(({ id, label, icon: Icon, ready }) => (
              <button
                key={id}
                disabled={!ready}
                title={ready ? undefined : "準備中"}
                className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm transition ${
                  ready
                    ? "bg-amber-300 font-semibold text-zinc-950"
                    : "cursor-not-allowed text-zinc-600"
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
                {!ready && <span className="text-[10px]">準備中</span>}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl gap-6 px-4 py-6 lg:grid-cols-[minmax(0,1fr)_420px]">
        {/* 左：選択フォーム */}
        <section className="space-y-8">
          <div className="flex items-center justify-between">
            <p className="text-sm text-zinc-400">
              各項目から1つずつ選びます。もう一度押すと解除。薄い選択肢は今の選択と組み合わせられず、選ぶとぶつかる方が外れます。
              <span className="text-amber-300">●</span> は必須。
            </p>
            <button
              onClick={() => {
                setSelection(INITIAL);
                setVars({});
                setNote("");
              }}
              className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md px-2 py-1 text-xs text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
            >
              <RotateCcw className="h-3.5 w-3.5" /> リセット
            </button>
          </div>

          {categories.map((cat) => (
            <div key={cat.id}>
              <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-zinc-300">
                {cat.required && <span className="text-amber-300">●</span>}
                {cat.label}
              </h2>
              <div
                className={`grid gap-2 ${
                  cat.id === "aspect"
                    ? "grid-cols-3 sm:grid-cols-6"
                    : "sm:grid-cols-2 xl:grid-cols-3"
                }`}
              >
                {cat.options.map((opt) => (
                  <OptionCard
                    key={opt.id}
                    opt={opt}
                    compact={cat.id === "aspect"}
                    selected={selection[cat.id] === opt.id}
                    blockedBy={
                      selection[cat.id] === opt.id
                        ? null
                        : conflictWith(dict, selection, cat.id, opt)
                    }
                    onClick={() => toggle(cat.id, opt.id)}
                  />
                ))}
              </div>
            </div>
          ))}

          {variables.length > 0 && (
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
              <h2 className="mb-1 text-sm font-semibold text-zinc-300">
                自由入力
              </h2>
              <p className="mb-3 text-xs text-zinc-500">
                空欄なら、薄く表示されている内容でおまかせになります。
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                {variables.map((k) => (
                  <label key={k} className="block">
                    <span className="mb-1 block text-xs text-zinc-400">
                      {dict.variables[k]?.label ?? k}
                    </span>
                    <input
                      value={vars[k] ?? ""}
                      onChange={(e) =>
                        setVars((v) => ({ ...v, [k]: e.target.value }))
                      }
                      placeholder={dict.variables[k]?.default}
                      className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm placeholder:text-zinc-600 focus:border-amber-300 focus:outline-none"
                    />
                  </label>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
            <h2 className="mb-1 text-sm font-semibold text-zinc-300">
              その他の希望（自由記述・任意）
            </h2>
            <p className="mb-3 text-xs text-zinc-500">
              上のどの項目にも当てはまらない希望だけ、短く書いてください。書きすぎるとツールごとに解釈がぶれやすいので要点だけに。
            </p>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="例：右下に小さく日付を入れたい"
              rows={2}
              className="w-full resize-y rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm placeholder:text-zinc-600 focus:border-amber-300 focus:outline-none"
            />
          </div>
        </section>

        {/* 右：プレビューと履歴 */}
        <aside className="space-y-6 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto">
          {result ? (
            <>
              <PreviewBlock
                title="初回用（全文）"
                note="新しいチャットの最初に貼る"
                text={result.full}
                onCopy={() => handleCopy("full")}
                tall
              />
              <PreviewBlock
                title="2枚目以降用（要点）"
                note="同じチャットで続けるときに画像と一緒に送る"
                text={result.reminder}
                onCopy={() => handleCopy("reminder")}
              />
            </>
          ) : (
            <div className="rounded-xl border border-dashed border-zinc-700 p-6 text-sm text-zinc-400">
              <p className="mb-2 font-semibold text-zinc-300">
                あと少しで組み上がります
              </p>
              <p>未選択の必須項目：{missing.map((c) => c.label).join("、")}</p>
            </div>
          )}

          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-zinc-300">
              <History className="h-4 w-4" /> 履歴
              <span className="text-xs font-normal text-zinc-500">
                （初回用をコピーすると保存）
              </span>
            </h2>
            {history.length === 0 ? (
              <p className="text-xs text-zinc-500">まだありません。</p>
            ) : (
              <ul className="space-y-1">
                {history.map((h) => (
                  <li key={h.id} className="group flex items-center gap-2">
                    <button
                      onClick={() => restore(h)}
                      className="flex-1 truncate rounded-md px-2 py-1.5 text-left text-sm hover:bg-zinc-800"
                    >
                      {h.title}
                      <span className="ml-2 text-xs text-zinc-500">
                        {new Date(h.createdAt).toLocaleString("ja-JP", {
                          month: "numeric",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </button>
                    <button
                      onClick={() =>
                        setHistory((list) => list.filter((x) => x.id !== h.id))
                      }
                      className="rounded p-1 text-zinc-600 hover:text-rose-400"
                      aria-label="削除"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </main>

      {/* スマホ用：下部のコピーバー */}
      {result && (
        <div className="fixed inset-x-0 bottom-0 z-20 flex gap-2 border-t border-zinc-800 bg-zinc-950/95 p-3 backdrop-blur lg:hidden">
          <button
            onClick={() => handleCopy("full")}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-amber-300 py-3 text-sm font-semibold text-zinc-950"
          >
            <Copy className="h-4 w-4" /> 初回用
          </button>
          <button
            onClick={() => handleCopy("reminder")}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-zinc-700 py-3 text-sm font-semibold"
          >
            <Copy className="h-4 w-4" /> 2枚目以降
          </button>
        </div>
      )}

      {toast && (
        <div className="fixed left-1/2 top-4 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full bg-emerald-400 px-4 py-2 text-sm font-semibold text-zinc-950 shadow-lg">
          <Check className="h-4 w-4" /> {toast}
        </div>
      )}
    </div>
  );
}

function OptionCard({
  opt,
  selected,
  compact,
  blockedBy,
  onClick,
}: {
  opt: Option;
  selected: boolean;
  compact?: boolean;
  blockedBy: string | null;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      aria-pressed={selected}
      title={blockedBy ? `選ぶと「${blockedBy}」が外れます` : undefined}
      className={`rounded-xl border text-left transition ${
        compact ? "px-2 py-2 text-center" : "flex items-start gap-3 p-3"
      } ${
        selected
          ? "border-amber-300 bg-amber-300/10 ring-1 ring-amber-300"
          : blockedBy
            ? "border-zinc-900 bg-zinc-950 opacity-40 hover:opacity-70"
            : "border-zinc-800 bg-zinc-900/60 hover:border-zinc-600"
      }`}
    >
      {opt.sample && !compact && (
        <div className="relative shrink-0">
          <img
            src={opt.sample}
            alt=""
            className="h-16 w-16 rounded-lg object-cover sm:h-20 sm:w-20"
            loading="lazy"
          />
          {selected && (
            <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-amber-300 text-zinc-950 ring-2 ring-zinc-950">
              <Check className="h-3 w-3" />
            </span>
          )}
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <span
            className={`text-sm font-semibold ${selected ? "text-amber-200" : "text-zinc-100"}`}
          >
            {opt.label}
          </span>
          {selected && !compact && (
            <Check className="h-4 w-4 shrink-0 text-amber-300" />
          )}
        </div>
        <div className="mt-1 flex flex-wrap gap-1">
          {opt.term && (
            <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[11px] text-zinc-400">
              {opt.term}
            </span>
          )}
          {opt.status && opt.status !== "検証済み" && !compact && (
            <span
              className={`rounded px-1.5 py-0.5 text-[11px] ${opt.status === "未検証" ? "text-zinc-500 ring-1 ring-zinc-700" : "bg-sky-900/40 text-sky-300"}`}
            >
              {opt.status}
            </span>
          )}
        </div>
        {opt.desc && !compact && (
          <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
            {opt.desc}
          </p>
        )}
        {blockedBy && !compact && (
          <p className="mt-1.5 text-[11px] text-rose-300">
            選ぶと「{blockedBy}」が外れます
          </p>
        )}
      </div>
    </button>
  );
}

function PreviewBlock({
  title,
  note,
  text,
  onCopy,
  tall,
}: {
  title: string;
  note: string;
  text: string;
  onCopy: () => void;
  tall?: boolean;
}) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/60">
      <div className="flex items-center justify-between gap-2 border-b border-zinc-800 px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold">{title}</h2>
          <p className="text-xs text-zinc-500">{note}</p>
        </div>
        <button
          onClick={onCopy}
          className="flex shrink-0 items-center gap-1.5 rounded-lg bg-amber-300 px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-amber-200"
        >
          <Copy className="h-3.5 w-3.5" /> コピー
        </button>
      </div>
      <pre
        className={`overflow-y-auto whitespace-pre-wrap px-4 py-3 text-xs leading-relaxed text-zinc-300 ${tall ? "max-h-96" : "max-h-56"}`}
      >
        {text}
      </pre>
    </div>
  );
}
