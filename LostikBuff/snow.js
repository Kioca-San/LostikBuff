// Снег: только падающие снежинки. Холст не перехватывает нажатия.
const SNOW_ALPHAS = [["25%", 0.25], ["50%", 0.5], ["80%", 0.8]];

const Snow = (() => {
  let canvas, ctx, frame, width, height, last, color = "#fff", tick = 0;
  let flakes = [];

  function flake(y = -10) {
    const r = 0.6 + Math.random() * 1.1;
    return { x: Math.random() * width, y, r, speed: 30 + r * 28, phase: Math.random() * 7 };
  }
  function resize() {
    const dpr = devicePixelRatio || 1;
    width = innerWidth;
    height = innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.min(170, Math.round(width / 9));
    flakes = Array.from({ length: count }, (_, i) => flakes[i] ?? flake(Math.random() * height));
  }
  function pickColor() {
    const bg = getComputedStyle(document.body ?? document.documentElement).backgroundColor.match(/[\d.]+/g);
    const transparent = !bg || (bg.length === 4 && +bg[3] === 0);
    // На светлом фоне белый снег не виден, поэтому он голубоватый.
    color = transparent || 0.299 * bg[0] + 0.587 * bg[1] + 0.114 * bg[2] > 150 ? "#a9c6e8" : "#f4f9ff";
  }
  function step(time) {
    frame = requestAnimationFrame(step);
    const dt = Math.min(0.05, (time - last) / 1000 || 0);
    last = time;
    if (width !== innerWidth || height !== innerHeight) resize();
    if (tick++ % 60 === 0) pickColor();
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = color;
    for (let k = 0; k < flakes.length; k++) {
      const f = flakes[k];
      f.phase += dt;
      f.x = (f.x + Math.sin(f.phase * 1.3) * 14 * dt + width) % width;
      f.y += f.speed * dt;
      if (f.y > height + f.r) flakes[k] = flake();
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, 7);
      ctx.fill();
    }
  }
  function start() {
    canvas = document.createElement("canvas");
    canvas.id = "lostik-buff-snow";
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.cssText = "position:fixed;left:0;top:0;width:100vw;height:100vh;margin:0;pointer-events:none;z-index:2147482000";
    ctx = canvas.getContext("2d");
    document.documentElement.append(canvas);
    flakes = [];
    last = 0;
    tick = 0;
    resize();
    frame = requestAnimationFrame(step);
  }
  function stop() {
    cancelAnimationFrame(frame);
    canvas.remove();
    canvas = null;
  }
  return {
    update(s) {
      if (s.snow && !canvas) start();
      else if (!s.snow && canvas) stop();
      if (canvas) canvas.style.opacity = s.snowAlpha;
    },
  };
})();
