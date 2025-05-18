// Tiny terminal histogram renderer. No deps — we don't need much.

const BLOCKS = ["▁", "▂", "▃", "▄", "▅", "▆", "▇", "█"];

export interface Bin {
  label: string;
  value: number;
}

export interface HistogramOpts {
  width?: number;
  emphasizeIndex?: number; // typically the bin containing the active price
}

export function renderHistogram(bins: Bin[], opts: HistogramOpts = {}): string {
  if (bins.length === 0) return "(no data)";
  const max = Math.max(...bins.map((b) => b.value), 0);
  if (max === 0) return "(all zero)";
  const width = opts.width ?? 40;

  const rows: string[] = [];
  const labelWidth = Math.max(...bins.map((b) => b.label.length));

  for (let i = 0; i < bins.length; i++) {
    const b = bins[i];
    const ratio = b.value / max;
    const filled = Math.round(ratio * width);
    let bar = "";
    for (let j = 0; j < filled; j++) bar += BLOCKS[7];
    // partial block at the end
    const fractional = ratio * width - filled;
    if (fractional > 0 && filled < width) {
      bar += BLOCKS[Math.min(7, Math.floor(fractional * 8))];
    }
    const marker = i === opts.emphasizeIndex ? " <" : "";
    rows.push(`${b.label.padStart(labelWidth)} │ ${bar}${marker}`);
  }
  return rows.join("\n");
}
