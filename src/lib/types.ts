export type Option = {
  id: string;
  label: string; // 画面に出すふつうの言葉
  term?: string; // デザイン用語（小さく表示、AIにはこちらを渡す）
  desc?: string;
  text: string; // プロンプト本文（{{変数}} 可）
  role?: string; // 用途系（kind:'purpose'）のみ
  not?: string; // 用途系（kind:'purpose'）のみ：「これは◯◯ではない」
  forbid?: string[];
  check?: string;
  sample?: string | null; // 見本画像のパスまたはURL
  status?: "検証済み" | "一部検証" | "未検証";
  sources?: string[]; // 元にしたプロンプト（Obsidianのノート名）
  conflicts?: string[]; // 同時に選べない選択肢の id（双方向）
};

export type Category = {
  id: string;
  label: string;
  required: boolean;
  order: number;
  options: Option[];
  tracks?: string[]; // 指定した作るもの系統でだけ表示（省略時は全系統で共通）
  kind?: "purpose"; // compose.ts が「用途（作るもの）」として扱うカテゴリの印
};

export type Dictionary = {
  version: number;
  updated: string;
  variables: Record<string, { label: string; default: string }>;
  categories: Category[];
  common: {
    forbid: string[];
    closing: string;
    reminder_head: string;
    priority?: string;
  };
};

export type Selection = Record<string, string>; // categoryId -> optionId
export type Vars = Record<string, string>;

export type HistoryItem = {
  id: string;
  createdAt: number;
  title: string;
  selection: Selection;
  vars: Vars;
  note?: string; // どの部品にも当てはまらない自由記述（任意）
};
