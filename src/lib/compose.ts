import type { Category, Dictionary, Option, Selection, Vars } from "./types";

const VAR_RE = /\{\{(.+?)\}\}/g;

type Picked = { cat: Category; opt: Option };

/** いま選ばれている「作るもの系統」で有効なカテゴリだけに絞る */
function visibleCategories(dict: Dictionary, selection: Selection): Category[] {
  const track = selection["content_track"];
  return dict.categories.filter(
    (cat) => !cat.tracks || (track && cat.tracks.includes(track)),
  );
}

export function pickedOptions(
  dict: Dictionary,
  selection: Selection,
): Picked[] {
  return visibleCategories(dict, selection)
    .sort((a, b) => a.order - b.order)
    .map((cat) => ({
      cat,
      opt: cat.options.find((o) => o.id === selection[cat.id]),
    }))
    .filter((x): x is Picked => Boolean(x.opt));
}

/** 選択中の部品の本文に出てくる {{変数}} の名前 */
export function usedVariables(
  dict: Dictionary,
  selection: Selection,
): string[] {
  const names = new Set<string>();
  for (const { opt } of pickedOptions(dict, selection)) {
    for (const m of opt.text.matchAll(VAR_RE)) names.add(m[1]);
  }
  return [...names];
}

export function missingRequired(
  dict: Dictionary,
  selection: Selection,
): Category[] {
  const track = selection["content_track"];
  return dict.categories.filter(
    (c) =>
      c.required &&
      (!c.tracks || (track && c.tracks.includes(track))) &&
      !selection[c.id],
  );
}

export function compose(
  dict: Dictionary,
  selection: Selection,
  vars: Vars,
  note?: string,
) {
  const freeNote = note?.trim();
  const fill = (s: string) =>
    s.replace(
      VAR_RE,
      (_, k: string) => vars[k]?.trim() || dict.variables[k]?.default || k,
    );

  const picked = pickedOptions(dict, selection);
  const find = (id: string) => picked.find((x) => x.cat.id === id)?.opt;
  const purpose = picked.find((x) => x.cat.kind === "purpose")!.opt;
  const style = find("style");
  const aspect = find("aspect")!;
  const name = (o: Option) => o.term || o.label;

  const forbid = [
    ...new Set([
      ...picked.flatMap((x) => x.opt.forbid ?? []),
      ...dict.common.forbid,
    ]),
  ];
  const checks = picked
    .map((x) => x.opt.check)
    .filter((c): c is string => Boolean(c));

  const full = [
    `あなたは${purpose.role}です。`,
    "",
    "【最重要コンセプト】",
    `これは「${purpose.not}」ではありません。${style ? name(style) + "で表現した、" : ""}${name(purpose)}です。`,
    ...(dict.common.priority ? [dict.common.priority] : []),
    "",
    ...picked
      .filter((x) => x.cat.id !== "aspect" && x.cat.id !== "content_track")
      .flatMap((x) => [`【${x.cat.label}】`, fill(x.opt.text), ""]),
    ...(freeNote ? ["【その他の希望】", freeNote, ""] : []),
    "【比率】",
    fill(aspect.text),
    "",
    "【禁止事項】",
    ...forbid.map((f) => `・${f}`),
    "",
    "【出力前セルフチェック】",
    "出力前に内部で確認し、満たしていなければ直してから出力してください。",
    ...checks.map((c, i) => `${i + 1}. ${c}`),
    "",
    dict.common.closing,
  ].join("\n");

  // 2枚目以降用：崩れやすい「表現」の禁止事項を先頭に
  const reminderForbid = [
    ...new Set([...(style?.forbid ?? []), ...forbid]),
  ].slice(0, 6);
  const reminder = [
    dict.common.reminder_head,
    ...picked.map(
      (x) =>
        `・${x.cat.label}：${name(x.opt)}${x.opt.desc ? `（${x.opt.desc}）` : ""}`,
    ),
    ...(freeNote ? [`・その他の希望：${freeNote}`] : []),
    `・禁止：${reminderForbid.join("、")}`,
  ].join("\n");

  return { full, reminder };
}

export function titleOf(dict: Dictionary, selection: Selection): string {
  const p = pickedOptions(dict, selection);
  const style = p.find((x) => x.cat.id === "style")?.opt.label;
  const purpose = p.find((x) => x.cat.kind === "purpose")?.opt.label;
  return [style, purpose].filter(Boolean).join(" × ") || "無題";
}

/** その選択肢が、いま選ばれている他の項目とぶつかるなら、相手のラベルを返す */
export function conflictWith(
  dict: Dictionary,
  selection: Selection,
  catId: string,
  opt: Option,
): string | null {
  for (const { cat, opt: sel } of pickedOptions(dict, selection)) {
    if (cat.id === catId) continue;
    if (sel.conflicts?.includes(opt.id) || opt.conflicts?.includes(sel.id))
      return sel.label;
  }
  return null;
}
