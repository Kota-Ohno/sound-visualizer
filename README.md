# 🎵 Sound Visualizer

PCで再生される音声をリアルタイムで分析・可視化するソフトウェアです。

## ✨ 機能

### 可視化モード
- **2D Spectrum**: 標準的なバーグラフ表示
- **3D Spectrum**: Three.jsを使用した立体的なスペクトラム表示
- **Circular**: 放射状に広がるサイバーテイストな円形ビジュアライザー
- **Spectrogram**: 時間経過と共に周波数を記録するウォーターフォール表示

### 没入型背景エフェクト
- **Audio Reactive**: 低音（Bass）と高音（Treble）に反応して背景パーティクルが躍動
- **Dynamic Lightning**: 強力な低音ビートに合わせてネオンの稲妻が発生
- **Glassmorphism UI**: 背景が透ける美しい磨りガラスデザイン

### その他機能
- **録画機能 (REC)**: ビジュアライザーの映像をワンクリックで録画・保存
- **音傾向タグ検出**: ドンシャリ、カマボコなどを自動判定
- **6帯域レベル表示**: サブベース〜高音までのパワーバランスを表示

### 音傾向タグ検出
7種類の音の特性をリアルタイムで検出・表示：

| タグ | 説明 | 周波数特性 |
|------|------|-----------|
| ドンシャリ | V字型カーブ | 低音・高音強調、中音控えめ |
| フラット | 水平線 | 全帯域均一 |
| カマボコ | 山型カーブ | 中音強調、低高音控えめ |
| W字型 | W字カーブ | 3ピーク検出 |
| ハイ上がり | 右上がり | 高音域のみ強調 |
| ロー上がり | 左上がり | 低音域のみ強調 |
| 中抜け | U字カーブ | 中音域が特に弱い |

## 🛠️ 技術スタック

- **Bun** - パッケージマネージャー＆ランタイム
- **Svelte 5** - UIフレームワーク（Runes使用）
- **Vite** - ビルドツール
- **Tailwind CSS v4** - スタイリング
- **shadcn-svelte** - UIコンポーネント
- **Three.js (Threlte)** - 3Dグラフィックス
- **Web Audio API** - FFT分析
- **Canvas API** - 高速な2D描画
- **getDisplayMedia API** - システム音声キャプチャ

## 🚀 開発環境セットアップ

```bash
# 依存関係のインストール
bun install

# 開発サーバー起動
bun dev

# ビルド
bun run build

# 型チェック
bun run check
```

## 📖 使い方

1. 「分析開始」ボタンをクリック
2. 共有ダイアログで「システム音声も共有」を有効にして画面を選択
3. **可視化モード切替**: 2D / 3D / Circular / Spectrogram ボタンで表示を切り替え
4. **REC**: 右上のRECボタンで現在のビジュアライザーを録画できます

> ⚠️ **注意**: ブラウザの制限により、音声をキャプチャするには画面共有ダイアログで「システム音声を共有」を有効にする必要があります。

## 📂 プロジェクト構造

```
src/
├── App.svelte           # メインアプリケーション
├── main.ts              # エントリーポイント
├── i18n/
│   └── ja.json          # 日本語文字列
├── lib/
│   ├── audio/           # 音声分析ロジック
│   │   ├── AudioCapture.ts   # システム音声キャプチャ
│   │   ├── AudioAnalyzer.ts  # FFT分析エンジン
│   │   └── TagDetector.ts    # 音傾向タグ検出
│   ├── components/      # UIコンポーネント (Header, Controls, etc.)
│   │   ├── Header.svelte
│   │   ├── Controls.svelte
│   │   ├── TagDisplay.svelte
│   │   ├── BandLevels.svelte
│   │   └── ui/              # shadcn-svelteコンポーネント
│   ├── stores/          # 状態管理 (Runes)
│   │   ├── audioStore.svelte.ts    # 音声状態管理
│   │   └── settingsStore.svelte.ts # 設定管理
│   └── visualizer/      # ビジュアライザー
│       ├── Spectrum2D.svelte # 2Dスペクトラム表示
│       ├── Spectrum3D.svelte
│       ├── SpectrumCircular.svelte  # NEW
│       ├── Spectrogram.svelte
│       └── colormap.ts
└── styles/              # Global CSS & Tailwind
    └── global.css       # グローバルスタイル
```

## 🗺️ ロードマップ

### Phase 1 (完了) ✅
- [x] 基本的なプロジェクトセットアップ
- [x] システム音声キャプチャ
- [x] FFT分析エンジン
- [x] 2Dスペクトラム表示
- [x] 音傾向タグ検出

### Phase 2 (完了) ✅
- [x] Threlte (Three.js) による3Dスペクトラム表示
- [x] スペクトログラム表示
- [x] レベルメーター
- [x] 録画機能 (REC)

### Phase 3 (完了) ✅
- [x] オーディオリアクティブ背景
- [x] Circularビジュアライザー
- [x] グラスモーフィズムUI刷新

### Future
- [ ] キーボードショートカット
- [ ] オシロスコープ表示
- [ ] Electron化
- [ ] 多言語対応

## 📄 ライセンス

MIT
