# プロンプトビルダー（自分用）

部品辞書（`src/data/parts.json`）から1項目1つずつ選んで、ChatGPTなどの画像生成AI向けプロンプトを組み立てるアプリ。フロントエンドだけで動き、APIキーは不要。

## 使い方

```bash
npm install
npm run dev      # 開発
npm run build    # 本番ビルド（dist/）→ Vercel にそのまま置ける
SINGLE=1 npx vite build --outDir dist-single   # 1ファイルのHTMLに書き出す
```

## 部品を足すとき

`src/data/parts.json` だけを編集する。コードの変更は不要。

- `label`：画面に出すふつうの言葉
- `term`：デザイン用語（画面には小さく表示、AIにはこちらを渡す）
- `desc`：一言説明
- `text`：プロンプト本文。`{{変数}}` を入れると自由入力欄が自動で出る
- `forbid`：禁止事項（自動で集約）
- `check`：出力前セルフチェック（自動で集約）
- `sample`：見本画像のパス（`public/samples/` に置いて `/samples/xxx.jpg` と書く）

## 構成

- `src/lib/compose.ts`：組み立てロジック（初回用・2枚目以降用）
- `src/lib/storage.ts`：履歴（localStorage）
- `src/App.tsx`：画面

## 今後

- 動画・MV・CM・アニメ・LP のモード（タブは「準備中」で配置済み）
- 矛盾する組み合わせを選べなくするルール
