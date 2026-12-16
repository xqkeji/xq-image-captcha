/**
 * 演示页专用：在浏览器里画出与 xq-app-admin 后端同构的字符图验证码。
 * 背景与干扰线都是程序化生成的，不引入任何第三方素材与字体文件。
 * 这不是安全实现，只为让组件在没有真实后端时也能完整跑通。
 */

/** 去掉 0/O、1/I/L 等易混字符，与常见后端字库口径一致。 */
const POOL = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export interface CodeImage {
  dataUri: string;
  code: string;
  hint: string;
}

function randomInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function context(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    throw new Error('演示环境不支持 canvas 2d');
  }

  return ctx;
}

function makeCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function paintBackground(ctx: CanvasRenderingContext2D, width: number, height: number): number {
  const hue = randomInt(0, 359);
  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, `hsl(${hue}, 40%, 92%)`);
  gradient.addColorStop(1, `hsl(${(hue + 48) % 360}, 44%, 84%)`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  for (let i = 0; i < 260; i++) {
    ctx.fillStyle = `hsla(${(hue + randomInt(-60, 60) + 360) % 360}, 50%, ${randomInt(20, 80)}%, 0.5)`;
    ctx.fillRect(randomInt(0, width), randomInt(0, height), 2, 2);
  }

  return hue;
}

function paintLines(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  hue: number,
  count: number,
): void {
  for (let i = 0; i < count; i++) {
    ctx.strokeStyle = `hsla(${(hue + randomInt(-40, 40) + 360) % 360}, 55%, ${randomInt(35, 70)}%, 0.55)`;
    ctx.lineWidth = randomInt(1, 2);
    ctx.beginPath();
    ctx.moveTo(randomInt(0, width), randomInt(0, height));
    ctx.bezierCurveTo(
      randomInt(0, width),
      randomInt(0, height),
      randomInt(0, width),
      randomInt(0, height),
      randomInt(0, width),
      randomInt(0, height),
    );
    ctx.stroke();
  }
}

export function renderCode(width: number, height: number, length: number): CodeImage {
  const canvas = makeCanvas(width, height);
  const ctx = context(canvas);
  const hue = paintBackground(ctx, width, height);

  paintLines(ctx, width, height, hue, 3);

  const pool = [...POOL];
  const chars: string[] = [];

  for (let i = 0; i < length; i++) {
    chars.push(pool.splice(randomInt(0, pool.length - 1), 1)[0]);
  }

  const slot = width / (length + 1);

  ctx.font = `bold ${Math.round(height * 0.62)}px "Courier New", ui-monospace, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';

  chars.forEach((char, index) => {
    const x = Math.round(slot * (index + 1) + randomInt(-6, 6));
    const y = Math.round(height / 2 + randomInt(-5, 5));

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((randomInt(-18, 18) * Math.PI) / 180);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 3;
    ctx.strokeText(char, 0, 0);
    ctx.fillStyle = `hsl(${randomInt(0, 359)}, 70%, ${randomInt(18, 38)}%)`;
    ctx.fillText(char, 0, 0);
    ctx.restore();
  });

  paintLines(ctx, width, height, hue, 2);

  return {
    dataUri: canvas.toDataURL('image/png'),
    code: chars.join(''),
    hint: `请输入图中的 ${length} 个字符`,
  };
}
