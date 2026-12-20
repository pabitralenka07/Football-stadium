import * as THREE from 'three';

/**
 * Generates a crisp football pitch texture with deep mowed grass stripes
 * and FIFA-proportioned markings (105m x 68m aspect).
 */
export function createPitchTexture(): THREE.CanvasTexture {
  const width = 1024;
  const height = 1536;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Deep vivid mowed grass stripes (avoiding washed-out yellow-lime)
  const stripeCount = 18;
  const stripeH = height / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#1e6e2e' : '#267d37';
    ctx.fillRect(0, i * stripeH, width, stripeH + 1);
  }

  // Subtle organic turf grain
  ctx.fillStyle = 'rgba(255, 255, 255, 0.022)';
  for (let i = 0; i < 4500; i++) {
    const gx = (i * 197) % width;
    const gy = (i * 353) % height;
    ctx.fillRect(gx, gy, 2, 2);
  }

  // Pitch markings (margin represents outer grass runoff)
  const padX = 52;
  const padY = 58;
  const pw = width - padX * 2;
  const ph = height - padY * 2;

  ctx.strokeStyle = 'rgba(246, 250, 246, 0.92)';
  ctx.lineWidth = 5;

  // Outer touchlines & goal lines
  ctx.strokeRect(padX, padY, pw, ph);

  // Halfway line & center circle
  const midX = width / 2;
  const midY = height / 2;
  ctx.beginPath();
  ctx.moveTo(padX, midY);
  ctx.lineTo(padX + pw, midY);
  ctx.stroke();

  const centerR = (9.15 / 68) * pw;
  ctx.beginPath();
  ctx.arc(midX, midY, centerR, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#f6faf6';
  ctx.beginPath();
  ctx.arc(midX, midY, 6, 0, Math.PI * 2);
  ctx.fill();

  // Penalty boxes & 6-yard boxes (top = North, bottom = South)
  const penW = (40.32 / 68) * pw;
  const penH = (16.5 / 105) * ph;
  const sixW = (18.32 / 68) * pw;
  const sixH = (5.5 / 105) * ph;
  const penSpotDist = (11 / 105) * ph;

  // North penalty area
  ctx.strokeRect(midX - penW / 2, padY, penW, penH);
  ctx.strokeRect(midX - sixW / 2, padY, sixW, sixH);
  ctx.beginPath();
  ctx.arc(midX, padY + penSpotDist, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(midX, padY + penSpotDist, centerR, 0.21 * Math.PI, 0.79 * Math.PI);
  ctx.stroke();

  // South penalty area
  ctx.strokeRect(midX - penW / 2, padY + ph - penH, penW, penH);
  ctx.strokeRect(midX - sixW / 2, padY + ph - sixH, sixW, sixH);
  ctx.beginPath();
  ctx.arc(midX, padY + ph - penSpotDist, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(midX, padY + ph - penSpotDist, centerR, 1.21 * Math.PI, 1.79 * Math.PI);
  ctx.stroke();

  // Corner arcs
  const cornerR = 16;
  ctx.beginPath();
  ctx.arc(padX, padY, cornerR, 0, Math.PI * 0.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(padX + pw, padY, cornerR, Math.PI * 0.5, Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(padX + pw, padY + ph, cornerR, Math.PI, Math.PI * 1.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(padX, padY + ph, cornerR, Math.PI * 1.5, Math.PI * 2);
  ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Generates the surrounding park terrain texture with deep green grass,
 * circular stadium plaza ring, and curved park walkways.
 */
export function createParkTexture(): THREE.CanvasTexture {
  const size = 2048;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Base park lawn
  ctx.fillStyle = '#3b6e22';
  ctx.fillRect(0, 0, size, size);

  // Organic mottled grass patches
  for (let i = 0; i < 650; i++) {
    const px = ((i * 7919) % 2048);
    const py = ((i * 4999) % 2048);
    const r = 30 + (i % 70);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(46, 94, 24, 0.28)' : 'rgba(84, 134, 42, 0.22)';
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const cx = size / 2;
  const cy = size / 2;

  // Curved park footpaths radiating around the arena (matches 01-aerial.jpg)
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#68675f';
  ctx.lineWidth = 20;
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.15;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 240, cy + Math.sin(a) * 260);
    ctx.quadraticCurveTo(
      cx + Math.cos(a + 0.35) * 580,
      cy + Math.sin(a + 0.35) * 580,
      cx + Math.cos(a + 0.12) * 1050,
      cy + Math.sin(a + 0.12) * 1050,
    );
    ctx.stroke();
  }

  // Outer perimeter ring walkway
  ctx.strokeStyle = '#6c6a62';
  ctx.lineWidth = 34;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 430, 495, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Inner gravel/paved stadium concourse plaza
  ctx.fillStyle = '#736f65';
  ctx.beginPath();
  ctx.ellipse(cx, cy, 330, 395, 0, 0, Math.PI * 2);
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Animated football highlight feed drawn onto a canvas for the 14 live stadium screens.
 */
export class LiveScreenFeed {
  public readonly canvas: HTMLCanvasElement;
  public readonly texture: THREE.CanvasTexture;
  private ctx: CanvasRenderingContext2D;
  private phase = 0;

  constructor(private readonly variant: 'pitch' | 'portrait' = 'pitch') {
    this.canvas = document.createElement('canvas');
    this.canvas.width = variant === 'pitch' ? 512 : 256;
    this.canvas.height = variant === 'pitch' ? 288 : 384;
    this.ctx = this.canvas.getContext('2d')!;
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.draw(0);
  }

  public draw(dt: number) {
    this.phase += dt;
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;

    // Deep pitch background
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(0.28, '#14532d');
    grad.addColorStop(1, '#166534');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Animated mowed grass perspective lines
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2;
    const pitchTop = h * 0.32;
    for (let i = 0; i < 6; i++) {
      const y = pitchTop + ((i * 40 + this.phase * 28) % (h - pitchTop));
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Penalty box graphic
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 3;
    ctx.strokeRect(w * 0.18, h * 0.36, w * 0.64, h * 0.42);

    // Animated goal net in upper third
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(w * 0.32, h * 0.22, w * 0.36, h * 0.13);
    ctx.strokeStyle = '#ffffff';
    ctx.strokeRect(w * 0.32, h * 0.22, w * 0.36, h * 0.13);

    // Animated players (Red vs White) and football
    const ballT = (Math.sin(this.phase * 1.9) + 1) * 0.5;
    const ballX = w * (0.28 + ballT * 0.44);
    const ballY = h * (0.58 - Math.abs(Math.cos(this.phase * 1.9)) * 0.22);

    const players = [
      { x: w * 0.32 + Math.sin(this.phase * 2.1) * 28, y: h * 0.65, color: '#ef4444' },
      { x: w * 0.55 + Math.cos(this.phase * 1.7) * 32, y: h * 0.52, color: '#ef4444' },
      { x: w * 0.68 - Math.sin(this.phase * 1.5) * 24, y: h * 0.58, color: '#f8fafc' },
      { x: w * 0.49 + Math.sin(this.phase * 2.6) * 18, y: h * 0.34, color: '#facc15' }, // GK
    ];

    for (const p of players) {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Ball
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ballX, ballY, 5, 0, Math.PI * 2);
    ctx.fill();

    // Broadcast header / scoreboard pill
    ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
    ctx.fillRect(10, 10, w - 20, 32);
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(24, 26, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.font = this.variant === 'pitch' ? 'bold 14px Inter, sans-serif' : 'bold 11px Inter, sans-serif';
    ctx.fillText('LIVE · MATCHDAY TV', 36, 30);

    // Bottom ticker
    ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
    ctx.fillRect(0, h - 28, w, 28);
    ctx.fillStyle = '#f97316';
    ctx.font = 'bold 11px Inter, sans-serif';
    ctx.fillText('AMS 2 - 1 MAA · 68\'', 12, h - 10);

    this.texture.needsUpdate = true;
  }

  public dispose() {
    this.texture.dispose();
  }
}
