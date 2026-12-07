/* Tekstur kanvas layar monitor/laptop untuk "Hacker Gagal" (dipakai di <Tex basic>, tidak kena tone-mapping). */
type Draw = (c: CanvasRenderingContext2D, w: number, h: number) => void;
const rr = (n: number) => { const x = Math.sin(n * 91.7 + 13.3) * 43758.5453; return x - Math.floor(x); };

const scan = (c: CanvasRenderingContext2D, w: number, h: number, a = 0.18) => {
  c.fillStyle = `rgba(0,0,0,${a})`;
  for (let y = 0; y < h; y += 4) c.fillRect(0, y, w, 2);
};

/** Layar merah ACCESS DENIED + hitungan GAGAL n (running gag) */
export const drawDenied = (n: number): Draw => (c, w, h) => {
  c.fillStyle = "#3a0508"; c.fillRect(0, 0, w, h);
  const g = c.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.7);
  g.addColorStop(0, "rgba(255,40,40,0.55)"); g.addColorStop(1, "rgba(60,0,0,0)");
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.strokeStyle = "#ff3b3b"; c.lineWidth = Math.max(6, h * 0.025); c.strokeRect(10, 10, w - 20, h - 20);
  c.fillStyle = "#ff4747"; c.textAlign = "center"; c.textBaseline = "middle";
  c.font = `900 ${Math.round(h * 0.2)}px Impact, Inter, sans-serif`; c.fillText("ACCESS", w / 2, h * 0.3);
  c.fillText("DENIED", w / 2, h * 0.52);
  c.font = `800 ${Math.round(h * 0.09)}px Inter, sans-serif`; c.fillStyle = "#ffd9d9";
  c.fillText(`GAGAL: ${n}`, w / 2, h * 0.78);
  c.font = `600 ${Math.round(h * 0.05)}px monospace`; c.fillStyle = "#ff9a9a";
  c.fillText("password salah. coba lagi? (y/n)", w / 2, h * 0.9);
  scan(c, w, h);
};

/** Terminal hijau penuh kode (layar samping) */
export const drawTerminal = (seed: number): Draw => (c, w, h) => {
  c.fillStyle = "#04140a"; c.fillRect(0, 0, w, h);
  c.font = `${Math.round(h * 0.045)}px monospace`; c.textAlign = "left"; c.textBaseline = "top";
  const words = ["sudo", "ping", "wifi", "root", "0xFF", "hack", "nmap", "pass", "ssh", "sudo", "cat", "ls -la", "exit"];
  for (let i = 0; i < 22; i++) {
    const y = 8 + i * h * 0.046; const len = 2 + Math.floor(rr(seed + i) * 4);
    c.fillStyle = i % 5 === 0 ? "#6dffb0" : "#1fcf6a";
    let line = i % 7 === 3 ? "> " : "$ ";
    for (let k = 0; k < len; k++) line += words[Math.floor(rr(seed * 3 + i * 7 + k) * words.length)] + " ";
    c.fillText(line, 12, y);
  }
  scan(c, w, h);
};

/** Daftar wifi tetangga */
export const drawWifi = (c: CanvasRenderingContext2D, w: number, h: number) => {
  c.fillStyle = "#0a1220"; c.fillRect(0, 0, w, h);
  c.fillStyle = "#9ec8ff"; c.font = `800 ${Math.round(h * 0.07)}px Inter, sans-serif`; c.textAlign = "left"; c.textBaseline = "middle";
  c.fillText("Jaringan tersedia", 18, h * 0.09);
  const rows: [string, number, boolean][] = [["WIFI_BU_TINI", 4, true], ["Warung_Pak_Eko", 3, false], ["Indihome_8F2A", 2, true], ["Wifi_Tetangga_2", 1, false], ["Kos_Putra_Lt2", 3, true]];
  rows.forEach(([n, bars, lock], i) => {
    const y = h * (0.24 + i * 0.15);
    c.fillStyle = i === 0 ? "rgba(255,210,80,0.28)" : "rgba(255,255,255,0.06)"; c.fillRect(10, y - h * 0.06, w - 20, h * 0.12);
    if (i === 0) { c.strokeStyle = "#ffd250"; c.lineWidth = 4; c.strokeRect(10, y - h * 0.06, w - 20, h * 0.12); }
    c.fillStyle = "#fff"; c.font = `700 ${Math.round(h * 0.062)}px Inter, sans-serif`; c.fillText(n, 28, y);
    for (let b = 0; b < 4; b++) { c.fillStyle = b < bars ? "#5fe38a" : "#2c3a4a"; c.fillRect(w - 120 + b * 22, y + 12 - (b + 1) * 9, 14, (b + 1) * 9); }
    if (lock) { c.fillStyle = "#ffcf5a"; c.fillRect(w - 168, y - 6, 22, 16); c.strokeStyle = "#ffcf5a"; c.lineWidth = 4; c.beginPath(); c.arc(w - 157, y - 6, 8, Math.PI, 0); c.stroke(); }
  });
  scan(c, w, h, 0.1);
};

/** "Alat hacker canggih" yang ternyata minta langganan */
export const drawLangganan: Draw = (c, w, h) => {
  c.fillStyle = "#171a2c"; c.fillRect(0, 0, w, h);
  c.fillStyle = "#7a5cff"; c.fillRect(0, 0, w, h * 0.16);
  c.fillStyle = "#fff"; c.font = `900 ${Math.round(h * 0.09)}px Inter, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle";
  c.fillText("HackerPro 3000", w / 2, h * 0.085);
  c.fillStyle = "#ffd250"; c.font = `900 ${Math.round(h * 0.2)}px Inter, sans-serif`; c.fillText("Rp 99.000", w / 2, h * 0.43);
  c.fillStyle = "#cfd3ff"; c.font = `700 ${Math.round(h * 0.07)}px Inter, sans-serif`; c.fillText("per bulan, otomatis diperpanjang", w / 2, h * 0.6);
  c.fillStyle = "#2fcf72"; c.fillRect(w * 0.18, h * 0.72, w * 0.64, h * 0.17);
  c.fillStyle = "#06240f"; c.font = `900 ${Math.round(h * 0.085)}px Inter, sans-serif`; c.fillText("LANGGANAN SEKARANG", w / 2, h * 0.805);
  scan(c, w, h, 0.08);
};

/** Layar laptop buffering (wifi lemot) dengan persen */
export const drawBuffering = (pct: number): Draw => (c, w, h) => {
  c.fillStyle = "#0b0d14"; c.fillRect(0, 0, w, h);
  c.strokeStyle = "#e8e8f0"; c.lineWidth = Math.max(8, h * 0.04);
  c.beginPath(); c.arc(w / 2, h * 0.42, h * 0.2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 1.5); c.stroke();
  c.fillStyle = "#e8e8f0"; c.font = `800 ${Math.round(h * 0.11)}px Inter, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle";
  c.fillText(`${pct}%`, w / 2, h * 0.42);
  c.font = `600 ${Math.round(h * 0.07)}px Inter, sans-serif`; c.fillStyle = "#9aa0b8"; c.fillText("memuat… sangat lambat", w / 2, h * 0.8);
};


/** Layar login wifi: password terketik per karakter → "memeriksa…" → ACCESS DENIED (dipakai pada semua percobaan) */
export type LoginPhase = "ketik" | "cek" | "denied" | "unduh" | "langganan" | "wa" | "wifi";
export type LoginInfo = { typed: string; phase: LoginPhase; n: number; p?: number; cur?: boolean };
export const drawLogin = (o: LoginInfo): Draw => (c, w, h) => {
  if (o.phase === "wifi") return drawWifi(c, w, h);
  if (o.phase === "langganan") return drawLangganan(c, w, h);
  if (o.phase === "denied") {
    drawDenied(o.n)(c, w, h);
    if (o.typed) {
      c.fillStyle = "#3a0508"; c.fillRect(w * 0.1, h * 0.84, w * 0.8, h * 0.14); c.strokeStyle = "#ff3b3b"; c.lineWidth = 4; c.strokeRect(w * 0.1, h * 0.84, w * 0.8, h * 0.14);
      c.font = `700 ${Math.round(h * 0.075)}px monospace`; c.fillStyle = "#ffb0b0"; c.textAlign = "center"; c.textBaseline = "middle";
      c.fillText(`"${o.typed}"  ✗`, w / 2, h * 0.895);
    }
    return;
  }
  c.fillStyle = "#0a1020"; c.fillRect(0, 0, w, h);
  c.fillStyle = "#18233f"; c.fillRect(0, 0, w, h * 0.17);
  c.fillStyle = "#9ec8ff"; c.font = `800 ${Math.round(h * 0.085)}px Inter, sans-serif`; c.textAlign = "left"; c.textBaseline = "middle";
  c.fillText("WIFI_BU_TINI", w * 0.13, h * 0.085);
  c.fillStyle = "#ffcf5a"; c.fillRect(w * 0.84, h * 0.075, w * 0.04, h * 0.055); c.strokeStyle = "#ffcf5a"; c.lineWidth = 5; c.beginPath(); c.arc(w * 0.86, h * 0.075, w * 0.016, Math.PI, 0); c.stroke();
  if (o.phase === "unduh") {
    c.fillStyle = "#e8ecff"; c.font = `800 ${Math.round(h * 0.075)}px Inter, sans-serif`; c.textAlign = "center";
    c.fillText("Mengunduh HackerPro 3000…", w / 2, h * 0.38);
    c.fillStyle = "#26304f"; c.fillRect(w * 0.1, h * 0.52, w * 0.8, h * 0.14);
    c.fillStyle = "#5fe38a"; c.fillRect(w * 0.1, h * 0.52, w * 0.8 * (o.p ?? 0), h * 0.14);
    c.fillStyle = "#fff"; c.font = `900 ${Math.round(h * 0.1)}px monospace`; c.fillText(`${Math.round((o.p ?? 0) * 100)}%`, w / 2, h * 0.82);
    scan(c, w, h, 0.1); return;
  }
  if (o.phase === "wa") {
    c.fillStyle = "#1f6f5c"; c.fillRect(w * 0.13, h * 0.26, w * 0.74, h * 0.1);
    c.fillStyle = "#fff"; c.font = `800 ${Math.round(h * 0.065)}px Inter, sans-serif`; c.textAlign = "left"; c.fillText("Grup Keluarga Besar", w * 0.16, h * 0.31);
    c.fillStyle = "#cdeea8"; c.fillRect(w * 0.3, h * 0.42, w * 0.57, h * 0.17);
    c.fillStyle = "#222"; c.font = `800 ${Math.round(h * 0.09)}px monospace`; c.textAlign = "center"; c.fillText(o.typed, w * 0.62, h * 0.505);
    c.fillStyle = "#7dff9a"; c.font = `800 ${Math.round(h * 0.065)}px Inter, sans-serif`; c.fillText("✓✓ terkirim ke SEMUA anggota grup", w / 2, h * 0.8);
    scan(c, w, h, 0.08); return;
  }
  c.fillStyle = "#c8d4f0"; c.font = `700 ${Math.round(h * 0.075)}px Inter, sans-serif`; c.textAlign = "left";
  c.fillText("Masukkan password:", w * 0.13, h * 0.33);
  c.fillStyle = "#050914"; c.fillRect(w * 0.13, h * 0.42, w * 0.74, h * 0.22);
  c.strokeStyle = o.phase === "cek" ? "#ffd250" : "#6aa8ff"; c.lineWidth = 6; c.strokeRect(w * 0.13, h * 0.42, w * 0.74, h * 0.22);
  c.fillStyle = "#7dffb0"; c.font = `900 ${Math.round(h * 0.14)}px monospace`; c.textBaseline = "middle";
  c.fillText(o.typed + (o.cur && o.phase === "ketik" ? "_" : ""), w * 0.16, h * 0.535);
  c.textAlign = "center"; c.font = `700 ${Math.round(h * 0.065)}px Inter, sans-serif`;
  if (o.phase === "cek") { c.fillStyle = "#ffd250"; c.fillText("memeriksa…", w / 2, h * 0.8); }
  else { c.fillStyle = "#6f7ea8"; c.fillText("tekan ENTER untuk masuk", w / 2, h * 0.8); }
  scan(c, w, h, 0.1);
};
