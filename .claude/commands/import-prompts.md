---
description: Obsidian のプロンプトを仕分けし、画像用を部品辞書に取り込む
argument-hint: [triage | decompose <件数> | status]
---

CLAUDE.md の方針とルールに従って、Obsidian のプロンプトを部品辞書に取り込む。
引数：$ARGUMENTS（省略時は triage）

## 共通
- 元のプロンプトは CLAUDE.md の `PROMPTS_DIR`。未設定なら、パスを本人に聞いて止まる
- **Obsidian のファイルは読むだけ。書き換え・移動・削除はしない**
- 進み具合は `prompts/index.json` で管理する。1ファイル1エントリ：
  `{ "path": PROMPTS_DIR からの相対パス, "title": ノート名, "genre": "画像|動画|MV|CM|アニメ|LP|文章|その他", "summary": 一行要約, "mtime": 更新日時, "state": "未処理|分解済み|保留|対象外", "parts": [追加・改良した選択肢の id] }`

## triage（仕分け）
1. `PROMPTS_DIR` の .md を列挙し、`prompts/index.json` と照合する
2. 新しいファイルと、mtime が変わったファイルだけを読む
3. それぞれに genre と一行要約をつけ、state は画像なら「未処理」、それ以外は「保留」にする
4. 最後に、ジャンル別の件数と、新規・変更の件数を報告する。**辞書はまだ触らない**

## decompose <件数>（分解して辞書へ）
1. state が「未処理」の画像プロンプトを、指定件数（既定10）だけ選ぶ
2. 1本ずつ、CLAUDE.md の「辞書を育てるときのルール」に従って部品に分ける
   - 既存の選択肢と同じ内容なら、新しく作らず本文を改良し、`sources` を足す
   - 新しい選択肢は `status: "未検証"`、`sample: null`
   - 1項目の選択肢が8個を超えそうなら、追加せずに報告に「要相談」として挙げる
   - 新しい項目（カテゴリ）が必要そうなら、追加せずに「要相談」として挙げる
3. `conflicts` を見直す
4. `version` と `updated` を上げ、`npm run build` が通ることを確認する
5. `prompts/index.json` の state を「分解済み」にし、parts を記録する
6. 報告：足した選択肢／改良した選択肢／要相談、を短く一覧にする。試すとよい組み合わせを1つ提案する

## status
`prompts/index.json` から、ジャンル別・state 別の件数と、未検証の選択肢の数を報告する。
