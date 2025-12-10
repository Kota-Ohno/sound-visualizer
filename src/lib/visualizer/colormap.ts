/**
 * 値(0.0 - 1.0)をRGBカラー文字列に変換する
 * Turboカラーマップに似たレインボーカラーを生成
 */
export function getHeatmapColor(value: number): string {
    // 値をクリップ
    const v = Math.max(0, Math.min(1, value));

    // 0.0 (黒/青) -> 0.5 (緑/黄) -> 1.0 (赤/白)

    // シンプルな実装: HSLを使用
    // 240(青) -> 0(赤) へ色相を回転
    // ただし、低レベルは黒っぽくする

    if (v < 0.05) {
        // ノイズフロア付近は黒〜深い青
        const lightness = v * 200; // 0 -> 10%
        return `hsl(240, 100%, ${lightness}%)`;
    }

    // 0.05以上: 青(240) -> 赤(0)
    // 色相: 240 -> 0
    const hue = 240 - (v - 0.05) * (240 / 0.95);

    // 輝度: 0.8以上で白に近づける
    let lightness = 50;
    let saturation = 100;

    if (v > 0.8) {
        // ハイライト（白飛び表現）
        saturation = 100 - (v - 0.8) * 500; // 100 -> 0
        lightness = 50 + (v - 0.8) * 250;   // 50 -> 100
    }

    return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
}

/**
 * RGB配列 [r, g, b] を返すバージョン（Canvas Pixel操作用）
 */
export function getHeatmapRGB(value: number): [number, number, number] {
    // 簡易的なRGB計算（高速化のためHSL変換を近似）
    // Turbo Colormapの近似が望ましいが、ここでは簡易実装
    const v = Math.max(0, Math.min(1, value));

    let r = 0, g = 0, b = 0;

    if (v < 0.1) { // 黒 -> 青
        b = v * 10 * 255;
    } else if (v < 0.35) { // 青 -> シアン
        b = 255;
        g = (v - 0.1) * 4 * 255;
    } else if (v < 0.6) { // シアン -> 緑 -> 黄
        const t = (v - 0.35) * 4;
        b = (1 - t) * 255;
        g = 255;
        r = t * 255;
    } else if (v < 0.85) { // 黄 -> 赤
        const t = (v - 0.6) * 4;
        g = (1 - t) * 255;
        r = 255;
    } else { // 赤 -> 白
        const t = (v - 0.85) * 6.6;
        r = 255;
        g = t * 255;
        b = t * 255;
    }

    return [Math.floor(r), Math.floor(g), Math.floor(b)];
}
