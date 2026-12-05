"use client";

import * as THREE from "three";

/* Procedural canvas PBR-style maps (colour + roughness detail).
   No external assets: deterministic seeded drawing so renders are stable. */

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeTexture(
  size: number,
  draw: (ctx: CanvasRenderingContext2D, s: number) => void,
  repeat: [number, number] = [1, 1],
): THREE.Texture {
  if (typeof document === "undefined") return new THREE.Texture();
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.Texture();
  draw(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function speckle(ctx: CanvasRenderingContext2D, s: number, rand: () => number, count: number, alpha: number) {
  for (let i = 0; i < count; i++) {
    const v = rand();
    ctx.fillStyle = v > 0.5 ? `rgba(255,252,244,${alpha * rand()})` : `rgba(38,34,26,${alpha * rand()})`;
    ctx.fillRect(rand() * s, rand() * s, 1 + rand() * 2.4, 1 + rand() * 2.4);
  }
}

export const plasterTex = makeTexture(
  512,
  (ctx, s) => {
    const rand = rng(11);
    ctx.fillStyle = "#ded6c6";
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 26; i++) {
      ctx.fillStyle = `rgba(168,156,130,${0.04 + rand() * 0.05})`;
      ctx.beginPath();
      ctx.ellipse(rand() * s, rand() * s, 30 + rand() * 90, 18 + rand() * 50, rand() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    speckle(ctx, s, rand, 9000, 0.1);
  },
  [4, 1.6],
);

export const concreteTex = makeTexture(
  512,
  (ctx, s) => {
    const rand = rng(23);
    ctx.fillStyle = "#c6bfae";
    ctx.fillRect(0, 0, s, s);
    speckle(ctx, s, rand, 12000, 0.14);
    ctx.strokeStyle = "rgba(96,90,76,0.28)";
    ctx.lineWidth = 2;
    for (let y = 128; y < s; y += 128) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(s, y);
      ctx.stroke();
    }
    for (let x = 170; x < s; x += 170) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, s);
      ctx.stroke();
    }
    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = `rgba(110,102,86,${0.05 + rand() * 0.06})`;
      ctx.beginPath();
      ctx.ellipse(rand() * s, rand() * s, 20 + rand() * 60, 10 + rand() * 26, rand() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  },
  [6, 4],
);

export const tileTex = makeTexture(
  512,
  (ctx, s) => {
    const rand = rng(37);
    const tile = s / 4;
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) {
        const tone = 205 + Math.floor(rand() * 26);
        ctx.fillStyle = `rgb(${tone},${tone - 7},${tone - 26})`;
        ctx.fillRect(i * tile, j * tile, tile, tile);
        const grad = ctx.createLinearGradient(i * tile, j * tile, (i + 1) * tile, (j + 1) * tile);
        grad.addColorStop(0, "rgba(255,255,255,0.10)");
        grad.addColorStop(0.5, "rgba(255,255,255,0)");
        grad.addColorStop(1, "rgba(70,60,44,0.08)");
        ctx.fillStyle = grad;
        ctx.fillRect(i * tile, j * tile, tile, tile);
      }
    }
    speckle(ctx, s, rand, 2600, 0.06);
    ctx.strokeStyle = "#a79a82";
    ctx.lineWidth = 4;
    for (let k = 0; k <= 4; k++) {
      ctx.beginPath();
      ctx.moveTo(k * tile, 0);
      ctx.lineTo(k * tile, s);
      ctx.moveTo(0, k * tile);
      ctx.lineTo(s, k * tile);
      ctx.stroke();
    }
  },
  [10, 7],
);

export const asphaltTex = makeTexture(
  512,
  (ctx, s) => {
    const rand = rng(53);
    ctx.fillStyle = "#45494d";
    ctx.fillRect(0, 0, s, s);
    speckle(ctx, s, rand, 16000, 0.16);
    for (let i = 0; i < 10; i++) {
      ctx.fillStyle = `rgba(28,30,33,${0.05 + rand() * 0.08})`;
      ctx.beginPath();
      ctx.ellipse(rand() * s, rand() * s, 30 + rand() * 80, 14 + rand() * 30, rand() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  },
  [14, 3],
);

export const woodTex = makeTexture(
  512,
  (ctx, s) => {
    const rand = rng(71);
    const plank = s / 6;
    for (let p = 0; p < 6; p++) {
      const base = 138 + Math.floor(rand() * 30);
      ctx.fillStyle = `rgb(${base},${base - 38},${base - 78})`;
      ctx.fillRect(0, p * plank, s, plank);
      for (let g = 0; g < 26; g++) {
        ctx.strokeStyle = `rgba(84,54,28,${0.08 + rand() * 0.14})`;
        ctx.lineWidth = 1 + rand() * 1.6;
        ctx.beginPath();
        const y = p * plank + rand() * plank;
        ctx.moveTo(0, y);
        for (let x = 0; x <= s; x += 32) {
          ctx.lineTo(x, y + Math.sin(x * 0.02 + g) * 2.4 + (rand() - 0.5) * 2);
        }
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(60,38,20,0.55)";
      ctx.fillRect(0, p * plank, s, 2);
    }
  },
  [3, 2],
);

export const leafTex = makeTexture(
  512,
  (ctx, s) => {
    const rand = rng(97);
    ctx.fillStyle = "#5d6e47";
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 5200; i++) {
      const tones = ["#4c5e3a", "#6d8053", "#7d8f5e", "#42552f", "#8a9c6c"];
      ctx.fillStyle = tones[Math.floor(rand() * tones.length)];
      ctx.save();
      ctx.translate(rand() * s, rand() * s);
      ctx.rotate(rand() * Math.PI);
      ctx.beginPath();
      ctx.ellipse(0, 0, 4 + rand() * 7, 2 + rand() * 3.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  },
  [6, 4],
);

export const signTex = (() => {
  if (typeof document === "undefined") return new THREE.Texture();
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 160;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.Texture();
  ctx.fillStyle = "#22261f";
  ctx.fillRect(0, 0, 1024, 160);
  ctx.strokeStyle = "rgba(233,229,219,0.35)";
  ctx.lineWidth = 3;
  ctx.strokeRect(10, 10, 1004, 140);
  ctx.fillStyle = "#ece7da";
  ctx.font = "600 58px Georgia, serif";
  ctx.textBaseline = "middle";
  ctx.fillText("BRIGHTLIFE", 42, 66);
  ctx.fillStyle = "#d2905a";
  ctx.font = "500 27px monospace";
  ctx.fillText("ENGINEERING WORKS · CHENNAI", 44, 118);
  ctx.fillStyle = "#ece7da";
  ctx.font = "500 24px monospace";
  ctx.textAlign = "right";
  ctx.fillText("EST. 2018", 982, 118);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
})();

export function facadeTex(seed: number, base: string, floors: number, cols: number): THREE.Texture {
  return makeTexture(
    512,
    (ctx, s) => {
      const rand = rng(seed);
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, s, s);
      speckle(ctx, s, rand, 5000, 0.08);
      const top = 34;
      const bottom = s - 46;
      const fh = (bottom - top) / floors;
      const cw = s / cols;
      for (let f = 0; f < floors; f++) {
        for (let c = 0; c < cols; c++) {
          const lit = rand();
          ctx.fillStyle = lit > 0.82 ? "#7d8b8c" : lit > 0.55 ? "#3d4a50" : "#232d33";
          const x = c * cw + cw * 0.18;
          const y = top + f * fh + fh * 0.18;
          ctx.fillRect(x, y, cw * 0.64, fh * 0.62);
          ctx.fillStyle = "rgba(235,240,242,0.20)";
          ctx.fillRect(x, y, cw * 0.64, fh * 0.12);
        }
      }
      ctx.fillStyle = "rgba(30,32,30,0.55)";
      ctx.fillRect(0, s - 38, s, 38);
    },
    [1, 1],
  );
}
