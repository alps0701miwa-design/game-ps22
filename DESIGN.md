---
version: "1.0"
name: "1986 — PS2 Survival Horror UI"
description: "ゲーム「1986」専用のUIデザインシステム。曇天の雪とコンクリートの灰色、くすんだソ連団地の緑、路面電車の窓から漏れる暖色の明かりのみを基準にし、PS2時代の暗く地味で読みやすいメニュー・HUDを定義する。"

colors:
  # Snow & Concrete Grays (基調：雪とコンクリートの灰色)
  bg-void: "#090b0a"
  bg-overlay: "rgba(9, 11, 10, 0.88)"
  bg-panel: "rgba(15, 18, 16, 0.92)"
  bg-surface: "#171b19"
  bg-surface-hover: "#232926"
  line-subtle: "#323a36"
  line-strong: "#616c66"
  ink-primary: "#dfe3df"
  ink-secondary: "#adb5af"
  ink-muted: "#8c9690"

  # Weathered Soviet Danchi Green (くすんだ緑：記録済・安全・選択補助)
  sage-line: "#5c7563"
  sage-bg: "rgba(56, 74, 61, 0.42)"
  sage-ink: "#b9cfba"

  # Warm Tram Window Light (電車の窓の暖色：目的・強調・乗車・選択枠)
  amber-line: "#917549"
  amber-bg: "rgba(136, 104, 54, 0.24)"
  amber-ink: "#e0c286"

  # Muted Rust Alert (控えめな錆赤：上書き確認・閉じる・記録インジケーターのみ)
  rust-line: "#864840"
  rust-bg: "rgba(122, 54, 46, 0.28)"
  rust-ink: "#e0b2aa"

  # Floorplan Map Paper (避難経路図キャンバス専用)
  map-paper: "#d8cfb4"
  map-border: "#787056"

typography:
  display:
    fontFamily: 'Georgia, "Yu Mincho", "MS PMincho", serif'
    fontSize: "clamp(38px, 7.5vw, 56px)"
    fontWeight: 400
    lineHeight: 1.05
    letterSpacing: "0.26em"
  heading:
    fontFamily: 'Georgia, "Yu Mincho", "MS PMincho", serif'
    fontSize: "18px"
    fontWeight: 400
    lineHeight: 1.3
    letterSpacing: "0.08em"
  dialogue:
    fontFamily: '"Yu Mincho", "MS PMincho", Georgia, serif'
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.72
    letterSpacing: "0.02em"
  ui:
    fontFamily: '"Yu Gothic UI", "Hiragino Kaku Gothic ProN", "Meiryo", sans-serif'
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.45
    letterSpacing: "0.04em"
  data:
    fontFamily: '"Consolas", "SFMono-Regular", monospace'
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.35
    letterSpacing: "0.06em"
    fontVariantNumeric: "tabular-nums"

spacing:
  base: "4px"
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  hud-edge-x: "18px"
  hud-edge-y: "14px"
  mobile-edge-x: "10px"
  mobile-edge-y: "6px"

borders:
  panel: "1px solid var(--line-strong)"
  subtle: "1px solid var(--line-subtle)"
  modal: "1px solid var(--amber-line)"
  radius-panel: "0px"
  radius-button: "0px"
  radius-card: "0px"
  radius-touch-thumb: "50%"

elevation:
  panel: "0 8px 24px rgba(0, 0, 0, 0.55)"
  modal: "0 16px 40px rgba(0, 0, 0, 0.72)"
  glow: "none"
---

# DESIGN.md — ゲーム「1986」UI デザインシステム

## 1. コンセプト（PS2 時代の静かで硬質なメニュー）
- 曇天の雪景色・コンクリート団地・くすんだ緑の共用部・路面電車の窓から滲む暖色の明かりという 3D 世界の色調をそのまま UI に写す。
- 派手な光彩（グロー）・グラデーション・ガラス風のぼかし・過剰な角丸を排し、**暗く地味で一目で読める** PS2 サバイバルホラー期の平面 UI を目指す。
- HUD・マップ・メニュー・タイトル画面の表記は日本語を維持する（3D 空間内の看板はロシア語のみ）。

## 2. カラーパレットと役割
新しい色（紫・ネオンブルー・蛍光グリーン等）は追加しない。

| トークン | 値 | 用途 |
|---|---|---|
| `--bg-void` | `#090b0a` | フェード暗転・極暗背景 |
| `--bg-overlay` | `rgba(9, 11, 10, 0.88)` | タイトル・確認・マップ背面の暗幕（ぼかし無し） |
| `--bg-panel` | `rgba(15, 18, 16, 0.92)` | HUD 情報枠・バナー・字幕ボックス |
| `--bg-surface` | `#171b19` | マップ枠・キャラ選択枠・ボタン通常面 |
| `--bg-surface-hover` | `#232926` | ホバー時のボタン・カード面 |
| `--line-subtle` | `#323a36` | 区切り線・内枠の 1px 罫線 |
| `--line-strong` | `#616c66` | パネル外枠・通常ボタン枠 |
| `--ink-primary` | `#dfe3df` | 主本文・現在地・タイトル（コントラスト ≥ 12:1） |
| `--ink-secondary` | `#adb5af` | 補助ラベル・操作説明（コントラスト ≥ 7.2:1） |
| `--ink-muted` | `#8c9690` | 補足・ヒント・区切り（コントラスト ≥ 5.0:1） |
| `--sage-line` / `--sage-bg` / `--sage-ink` | `#5c7563` / `rgba(56,74,61,0.42)` / `#b9cfba` | くすんだ緑：記録済・ガイガー通常・安全状態 |
| `--amber-line` / `--amber-bg` / `--amber-ink` | `#917549` / `rgba(136,104,54,0.24)` / `#e0c286` | 暖色の明かり：目的・選択中キャラ・路面電車・高線量・フォーカス |
| `--rust-line` / `--rust-bg` / `--rust-ink` | `#864840` / `rgba(122,54,46,0.28)` / `#e0b2aa` | 控えめな錆赤：上書き確認・閉じるボタン・録画ドット（静止） |
| `--map-paper` / `--map-border` | `#d8cfb4` / `#787056` | 避難経路図キャンバスの紙面・枠線のみ |

## 3. タイポグラフィ
- **タイトル・見出し**: `Georgia, "Yu Mincho", "MS PMincho", serif` — 静かな活版見出し。色付き文字光彩は使わない。
- **調査テキスト（字幕）**: `"Yu Mincho", "MS PMincho", Georgia, serif`（PC `15px` / スマホ横 `12.5px`、`line-height: 1.72`）。
- **UI・ラベル・ボタン**: `"Yu Gothic UI", "Hiragino Kaku Gothic ProN", "Meiryo", sans-serif` — PC 最小 **11px**、標準 **12〜13px**。
- **数値・座標・線量**: `"Consolas", "SFMono-Regular", monospace` + `font-variant-numeric: tabular-nums`（`µSv/h`、調査数 `0 / 34`、距離 `2.50 km`、階数 LED）。

## 4. 罫線・角丸・影・余白
- **角丸**: パネル・ボタン・カード・タブ・バッジ・プロンプト・トーストはすべて **`0px`（直角）**。タッチ操作の仮想スティックと丸型 `RUN` ボタンのみ操作性のため `50%`。
- **線の太さ**: すべて **`1px` の全周罫線** を基本とする。角丸枠の片側だけに太い色線（`border-left: 3px` 等）を付ける装飾は使わない。
- **影**: 色付き発光（`0 0 16px` 等のゼロオフセット・ハロー）は禁止。必要最小限の無彩色ドロップシャドウ（`0 8px 24px rgba(0,0,0,0.55)`）のみ。
- **cards の入れ子禁止**: タイトル画面のキャラ選択は外枠セクションを持たず、余白と各キャラ 1 枚の `1px` 枠で整理する。
- **見出し直上の装飾ラベル（eyebrow / kicker）は置かない**。
- **余白**: `4px` グリッド（`4 / 8 / 12 / 16 / 24px`）。要素間は 8〜12px、セクション区切りは 16〜24px。

## 5. アイコンルール（Lucide 線画）
- 絵文字・Unicode 記号（`✕` 等）をアイコン代わりに使わない。
- すべて **Lucide 準拠の単色線画 SVG**（`viewBox="0 0 24 24"`, `fill="none"`, `stroke="currentColor"`, `stroke-width="1.75"`, `stroke-linecap="square"`, `stroke-linejoin="miter"`）をインライン／CSS Data URI として内蔵し、外部 CDN に依存しない。
- サイズは UI ボタンで `13px〜14px`、見出し補助で `14px〜16px` に統一する。

## 6. レスポンシブ（スマホ横画面 `844×390` / `667×375`）
- 上部左右（現在地・目的 ／ 線量・調査数 `0 / 34`）が重ならないよう `max-width` を制限し、十分な余白を確保する。
- タッチ補助ボタン群（`.touch-utils`）は右上ゲージ直下の 2 列グリッドに収め、文字が潰れない最小フォント（`9.5px〜10px`）とタップ余白を確保する。
- マップモーダル・タイトル画面・確認モーダルは `max-height: 94vh` 内に収まり、下部操作欄や凡例が重ならないこと。

## 7. 状態とアクセシビリティ
- `:focus-visible` に `1px solid var(--amber-ink)`（`outline-offset: 2px`）を設定。
- `::selection` とスクロールバーをパレット色（`--bg-surface` / `--line-strong` / `--amber-bg`）で統一。
- 録画ドット等の無意味な無限点滅アニメーションは置かず、`prefers-reduced-motion: reduce` にも対応する。
- ボタンの `disabled` 状態はコントラストを保ったまま明確に判別可能（`opacity: 0.42`）にする。
