# Sound Visualizer - プロジェクトコンテキスト

このドキュメントは、プロジェクトの要件、設計決定、現在の実装状況をまとめたものです。
環境を移行する際や、開発を再開する際の参考としてください。

---

## 📋 プロジェクト概要

### 目的
PCで再生される音声をリアルタイムで分析・可視化するソフトウェアを開発する。
音楽や配信を聴く際に使用することを想定。

### 主要機能
1. **周波数ごとの音圧レベルの可視化**（スペクトラムアナライザー）
2. **音の傾向をタグとしてリアルタイム表示**（ドンシャリ、フラット、カマボコなど）

---

## 🎯 音傾向タグの定義（7種類）

| タグ名 | 日本語 | 説明 | 周波数特性 |
|--------|--------|------|-----------|
| `donshari` | ドンシャリ | V字型カーブ | 低音・高音強調、中音控えめ |
| `flat` | フラット | 水平線 | 全帯域均一 |
| `kamaboko` | カマボコ | 山型カーブ | 中音強調、低高音控えめ |
| `wshape` | W字型 | W字カーブ | 複数ピーク（低・中・高） |
| `highrise` | ハイ上がり | 右上がり | 高音域のみ強調 |
| `lowrise` | ロー上がり | 左上がり | 低音域のみ強調 |
| `midscoop` | 中抜け | U字カーブ | 中音域が特に弱い |

---

## 📊 周波数帯域分割（6帯域）

| 帯域名 | 英語キー | 周波数範囲 | 説明 |
|--------|----------|-----------|------|
| サブベース | `subBass` | 20-60Hz | 超低音域 |
| 低音 | `bass` | 60-250Hz | ベース音域 |
| 低中音 | `lowMid` | 250-500Hz | ローミッド |
| 中音 | `mid` | 500Hz-2kHz | ボーカル・楽器の主要帯域 |
| 高中音 | `highMid` | 2kHz-6kHz | ハイミッド |
| 高音 | `treble` | 6kHz-20kHz | トレブル |

---

## 🛠️ 技術スタック

| カテゴリ | 技術 | バージョン | 備考 |
|---------|------|-----------|------|
| パッケージマネージャー | **Bun** | latest | 高速、モダン |
| UIフレームワーク | **Svelte 5** | ^5.14.1 | Runes ($state, $derived, $props, $effect) |
| ビルドツール | **Vite** | ^6.0.3 | 高速HMR |
| CSSフレームワーク | **Tailwind CSS v4** | ^4.0.0 | @tailwindcss/vite プラグイン |
| UIコンポーネント | **shadcn-svelte風** | 自作 | Button, Card, Badge, Select |
| 音声処理 | **Web Audio API** | ブラウザ標準 | FFT分析 |
| 音声キャプチャ | **getDisplayMedia** | ブラウザ標準 | システム音声取得 |
| 3D描画（Phase 2） | **Threlte** | 未導入 | Three.js for Svelte |
| 国際化（将来） | **svelte-i18n** | 未導入 | 多言語対応予定 |

---

## 📈 開発フェーズ

### Phase 1: MVP（最小限動作版）✅ 完了

| タスク | 状態 |
|--------|------|
| 1. プロジェクトセットアップ（Vite + Svelte 5 + TypeScript） | ✅ |
| 2. Tailwind CSS v4 + shadcn-svelte風コンポーネント | ✅ |
| 3. 基本UIレイアウト（Header, Controls, Cards） | ✅ |
| 4. 音声キャプチャ（getDisplayMedia） | ✅ |
| 5. FFT分析エンジン（Web Audio API） | ✅ |
| 6. 2Dスペクトラム表示（Canvas） | ✅ |
| 7. 6帯域周波数パワー計算 | ✅ |
| 8. 7種類の音傾向タグ検出・表示 | ✅ |
| 9. 日本語文字列外部化（i18n/ja.json） | ✅ |
| 10. bunへの移行 | ✅ |

### Phase 2: 3D可視化 + 機能拡張（未着手）

- [ ] Threlte (Three.js) による3Dスペクトラム表示
- [ ] スペクトログラム表示（ウォーターフォール/時間軸）
- [ ] レベルメーター（RMS/ピーク表示）
- [ ] スナップショット機能（画像保存）

### Phase 3: UX改善 + 追加機能（未着手）

- [ ] キーボードショートカット
- [ ] オシロスコープ表示（波形）
- [ ] 録音・保存機能
- [ ] 設定カスタマイズ（表示色など）

### Phase 4: 発展（オプション）

- [ ] Electron化（デスクトップアプリ）
- [ ] 多言語対応（svelte-i18n）
- [ ] WASAPI loopback対応（Electron版）

---

## 📂 プロジェクト構造

```
sound-visualizer/
├── README.md              # プロジェクト概要
├── CONTEXT.md             # このファイル
├── package.json           # bun対応
├── bun.lockb              # bunロックファイル
├── vite.config.ts         # Vite設定
├── svelte.config.js       # Svelte設定
├── tsconfig.json          # TypeScript設定
├── index.html             # エントリーHTML
│
├── public/
│   └── favicon.svg        # スペクトラムアイコン
│
└── src/
    ├── App.svelte         # メインアプリケーション
    ├── main.ts            # エントリーポイント
    │
    ├── i18n/
    │   └── ja.json        # 日本語文字列
    │
    ├── lib/
    │   ├── audio/
    │   │   ├── AudioCapture.ts    # getDisplayMediaラッパー
    │   │   ├── AudioAnalyzer.ts   # FFT分析エンジン
    │   │   └── TagDetector.ts     # 音傾向タグ検出
    │   │
    │   ├── components/
    │   │   ├── Header.svelte      # ヘッダー（Snippet props）
    │   │   ├── Controls.svelte    # 開始/停止ボタン
    │   │   ├── TagDisplay.svelte  # タグ表示
    │   │   ├── BandLevels.svelte  # 6帯域レベル表示
    │   │   └── ui/                # shadcn-svelte風
    │   │       ├── button/
    │   │       ├── card/
    │   │       ├── badge/
    │   │       ├── select/
    │   │       └── index.ts
    │   │
    │   ├── stores/
    │   │   ├── audioStore.svelte.ts    # 音声キャプチャ状態
    │   │   └── settingsStore.svelte.ts # FFTサイズ等の設定
    │   │
    │   ├── visualizer/
    │   │   └── Spectrum2D.svelte  # 2Dスペクトラム（Canvas）
    │   │
    │   └── utils.ts               # cn()ユーティリティ
    │
    └── styles/
        └── global.css             # Tailwind CSS + カスタム変数
```

---

## 🔑 重要な設計決定

### 1. Svelte 5 Runes
- `$state()` - リアクティブな状態
- `$derived()` - 派生値
- `$props()` - コンポーネントプロパティ
- `$effect()` - 副作用
- `.svelte.ts` ファイルでrunesを使用可能

### 2. Snippet Props パターン
Header.svelteでは`slot`ではなく、Svelte 5のSnippet propsパターンを使用：
```svelte
<!-- 親コンポーネント -->
{#snippet headerActions()}
  <Controls ... />
{/snippet}
<Header actions={headerActions} />

<!-- Header.svelte -->
<script>
  let { actions }: { actions?: Snippet } = $props();
</script>
{#if actions}
  {@render actions()}
{/if}
```

### 3. 音傾向タグの安定化
`StableTagDetector`クラスで移動平均を使用し、タグのちらつきを防止。
履歴サイズ（デフォルト15フレーム）で最頻出タグを返す。

### 4. カラーテーマ
shadcn-svelte互換のHSL形式CSS変数を使用：
```css
:root {
  --background: 0 0% 4%;
  --foreground: 0 0% 98%;
  --primary: 239 84% 67%;
  /* ... */
}
```

---

## 🚀 Mac環境でのセットアップ

```bash
# リポジトリをクローン
git clone <repository-url>
cd sound-visualizer

# bunをインストール（未インストールの場合）
curl -fsSL https://bun.sh/install | bash

# 依存関係をインストール
bun install

# 開発サーバー起動
bun dev

# 型チェック
bun run check
```

---

## 📝 次のステップ

1. **Mac環境でセットアップ** - `bun install && bun dev`
2. **動作確認** - ブラウザで音声キャプチャテスト
3. **Phase 2着手** - 3Dスペクトラム表示（Threlte導入）

---

*最終更新: 2024-12-09*
