/**
 * Zero-dependency HTML5 Canvas generator for crisp WhatsApp-ready
 * 1200x630 train snapshot cards (PNG download).
 * Works cleanly with Tailwind v4 oklch colors and embeds local train photos.
 */
import { getCategoryPhoto } from "./trainPhotos.js";

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawCoverImage(ctx, img, x, y, w, h) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;
  const scale = Math.max(w / iw, h / ih);
  const sw = w / scale;
  const sh = h / scale;
  const sx = (iw - sw) / 2;
  const sy = (ih - sh) / 2;
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function truncateText(ctx, text, maxWidth) {
  const str = String(text || "");
  if (ctx.measureText(str).width <= maxWidth) return str;
  let out = str;
  while (out.length > 0 && ctx.measureText(out + "…").width > maxWidth) {
    out = out.slice(0, -1);
  }
  return out + "…";
}

/**
 * Generate and download a 1200x630 PNG snapshot card.
 */
export async function downloadTrainSnapshot({
  kind = "LIVE STATUS",
  trainNumber = "",
  trainName = "Indian Railways Train",
  route = "",
  stats = [],
  highlight = "",
  accent = "#6366f1",
  filename = "",
}) {
  const W = 1200;
  const H = 630;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  // Base dark sapphire canvas
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#090d16");
  bg.addColorStop(0.55, "#0e1424");
  bg.addColorStop(1, "#111827");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle top train photo banner
  const photoUrl = getCategoryPhoto(trainName);
  const photo = await loadImage(photoUrl);
  if (photo) {
    ctx.save();
    ctx.globalAlpha = 0.38;
    drawCoverImage(ctx, photo, 0, 0, W, 310);
    ctx.restore();
  }

  const scrim = ctx.createLinearGradient(0, 0, 0, 340);
  scrim.addColorStop(0, "rgba(9, 13, 22, 0.45)");
  scrim.addColorStop(0.75, "rgba(9, 13, 22, 0.9)");
  scrim.addColorStop(1, "rgba(9, 13, 22, 1)");
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, W, 340);

  // Accent glow
  const glow = ctx.createRadialGradient(W - 140, 80, 10, W - 140, 80, 360);
  glow.addColorStop(0, accent + "44");
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Outer rounded frame
  ctx.strokeStyle = "rgba(255,255,255,0.12)";
  ctx.lineWidth = 2;
  roundRect(ctx, 28, 28, W - 56, H - 56, 30);
  ctx.stroke();

  // Brand top-left
  ctx.fillStyle = accent;
  roundRect(ctx, 64, 64, 152, 36, 18);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 15px 'JetBrains Mono', monospace";
  ctx.fillText(kind.toUpperCase().slice(0, 14), 82, 87);

  // Brand wordmark top-right
  ctx.textAlign = "right";
  ctx.fillStyle = "#f8fafc";
  ctx.font = "800 26px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.fillText("Railo", W - 68, 90);
  ctx.fillStyle = "rgba(226,232,240,0.65)";
  ctx.font = "500 12px 'JetBrains Mono', monospace";
  ctx.fillText("INDIAN RAILWAYS TRACKER", W - 68, 112);
  ctx.textAlign = "left";

  // Train number badge
  if (trainNumber) {
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    roundRect(ctx, 64, 134, 128, 42, 12);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 1.5;
    roundRect(ctx, 64, 134, 128, 42, 12);
    ctx.stroke();
    ctx.fillStyle = "#fcd34d";
    ctx.font = "800 22px 'JetBrains Mono', monospace";
    ctx.fillText(`#${trainNumber}`, 84, 162);
  }

  // Train title
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 44px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.fillText(truncateText(ctx, trainName, W - 140), 64, 232);

  // Route subtitle
  if (route) {
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "600 22px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText(truncateText(ctx, route, W - 140), 64, 274);
  }

  // Divider line
  ctx.strokeStyle = "rgba(255,255,255,0.1)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(64, 312);
  ctx.lineTo(W - 64, 312);
  ctx.stroke();

  // Stats grid (up to 4 cards)
  const items = stats.slice(0, 4);
  if (items.length > 0) {
    const gap = 22;
    const cardW = (W - 128 - gap * (items.length - 1)) / items.length;
    items.forEach((item, i) => {
      const cx = 64 + i * (cardW + gap);
      const cy = 342;
      const ch = 128;

      ctx.fillStyle = "rgba(255,255,255,0.06)";
      roundRect(ctx, cx, cy, cardW, ch, 20);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.12)";
      ctx.lineWidth = 1.5;
      roundRect(ctx, cx, cy, cardW, ch, 20);
      ctx.stroke();

      ctx.fillStyle = "#94a3b8";
      ctx.font = "700 13px 'JetBrains Mono', monospace";
      ctx.fillText(truncateText(ctx, String(item.label || "").toUpperCase(), cardW - 36), cx + 22, cy + 40);

      ctx.fillStyle = item.color || "#f8fafc";
      ctx.font = "800 30px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.fillText(truncateText(ctx, String(item.value || "—"), cardW - 36), cx + 22, cy + 88);

      if (item.sub) {
        ctx.fillStyle = "#94a3b8";
        ctx.font = "500 13px 'JetBrains Mono', monospace";
        ctx.fillText(truncateText(ctx, item.sub, cardW - 36), cx + 22, cy + 112);
      }
    });
  }

  // Highlight / Coach / Summary strip
  if (highlight) {
    ctx.fillStyle = "rgba(99, 102, 241, 0.14)";
    roundRect(ctx, 64, 496, W - 128, 52, 14);
    ctx.fill();
    ctx.strokeStyle = "rgba(129, 140, 248, 0.35)";
    ctx.lineWidth = 1.5;
    roundRect(ctx, 64, 496, W - 128, 52, 14);
    ctx.stroke();
    ctx.fillStyle = "#e0e7ff";
    ctx.font = "600 17px 'JetBrains Mono', monospace";
    ctx.fillText(truncateText(ctx, highlight, W - 172), 86, 528);
  }

  // Timestamp footer
  const stamp = new Date().toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  ctx.fillStyle = "#64748b";
  ctx.font = "500 13px 'JetBrains Mono', monospace";
  ctx.fillText(`Generated ${stamp} IST`, 64, H - 46);
  ctx.textAlign = "right";
  ctx.fillText("Shareable Snapshot • Railo", W - 64, H - 46);

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) return;

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download =
    filename ||
    `railo-${trainNumber || "train"}-${kind.toLowerCase().replace(/\s+/g, "-")}.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
