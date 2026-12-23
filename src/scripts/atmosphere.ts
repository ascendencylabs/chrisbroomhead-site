/**
 * Atmosphere: the homepage's opening artwork.
 *
 * One full-screen fragment shader, no library. It paints a long-exposure
 * horizon: stretched, domain-warped haze, a thin luminous seam that rises as
 * the visitor scrolls, a dim reflection below it, and film grain. Muted steel
 * on near-black only.
 *
 * Performance: rendered at a fraction of CSS resolution (the haze is soft by
 * nature, and the CSS grain layer keeps the picture crisp), 30fps on touch
 * devices, paused when off screen or the tab is hidden. With `still`, one
 * frame is drawn and nothing moves.
 */

export interface AtmosphereHandle {
  setProgress: (p: number) => void;
  destroy: () => void;
}

interface AtmosphereOptions {
  still: boolean;
  /** Called when WebGL is unavailable so the CSS fallback stays visible. */
  onUnsupported?: () => void;
}

const VERT = `
attribute vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }
`;

const frag = (octaves: number): string => `
precision highp float;
uniform vec2 u_res;
uniform float u_t;
uniform float u_p;
uniform vec2 u_m;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) {
  float a = 0.5;
  float s = 0.0;
  for (int i = 0; i < ${octaves}; i++) {
    s += a * noise(p);
    p = p * 2.03 + vec2(7.1, 3.7);
    a *= 0.5;
  }
  return s;
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  float asp = u_res.x / u_res.y;
  float t = u_t * 0.035;
  float p = clamp(u_p, 0.0, 1.0);

  // Long-exposure veils: noise stretched along x, warped by itself.
  vec2 q0 = vec2(uv.x * asp * 0.5, uv.y * 2.4);
  float q = fbm(q0 + vec2(t, 0.0));
  float r = fbm(q0 * 1.35 + vec2(q * 2.3, q * 1.1) + vec2(-t * 1.4, 4.2));
  float veil = fbm(vec2(uv.x * asp * 0.32 + r * 1.3, uv.y * 4.6 + q * 1.5 - t * 0.6));

  // The seam: a thin bright line with a wide halo, rising as the page scrolls.
  float seamY = mix(0.43, 0.66, smoothstep(0.0, 1.0, p));
  float warp = (r - 0.5) * (0.07 + 0.08 * p);
  float d = uv.y - seamY + warp;
  float core = exp(-abs(d) * 150.0);
  float halo = exp(-d * d * 9.0);
  float wide = exp(-d * d * 1.6);

  vec3 steel = vec3(0.56, 0.61, 0.68);
  vec3 pale = vec3(0.82, 0.85, 0.90);
  vec3 col = vec3(0.016, 0.019, 0.023);

  col += steel * wide * veil * 0.14;
  col += steel * halo * (0.05 + 0.27 * veil);
  col += pale * core * (0.20 + 0.55 * q) * (0.6 + 0.4 * (1.0 - p * 0.6));

  // Reflection: below the seam the haze is streaked and dimmer.
  float below = smoothstep(0.0, -0.45, d);
  float streak = smoothstep(0.55, 0.95, fbm(vec2(uv.x * asp * 0.10 - t * 2.5, uv.y * 46.0)));
  col += steel * streak * below * 0.085 * (0.4 + veil);

  // Overhead dark mass that thickens with scroll, so the type has somewhere to sit.
  float over = smoothstep(seamY, 1.0, uv.y);
  col *= 1.0 - over * (0.35 + 0.25 * p) * (0.7 + 0.3 * veil);

  // Cursor lamp: a faint pool of light.
  vec2 dm = (uv - u_m) * vec2(asp, 1.0);
  col += steel * 0.045 * exp(-dot(dm, dm) * 5.0);

  // Vignette.
  vec2 c = uv - 0.5;
  col *= smoothstep(1.05, 0.2, length(c * vec2(0.85, 1.3)));

  // Grain, to break banding in the dark ramp.
  col += (hash(gl_FragCoord.xy + fract(u_t * 0.37) * 91.0) - 0.5) * 0.026;

  gl_FragColor = vec4(max(col, 0.0), 1.0);
}
`;

function compile(gl: WebGLRenderingContext, type: number, src: string): WebGLShader | null {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    gl.deleteShader(s);
    return null;
  }
  return s;
}

export function mountAtmosphere(canvas: HTMLCanvasElement, opts: AtmosphereOptions): AtmosphereHandle | null {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) {
    opts.onUnsupported?.();
    return null;
  }

  const touch = window.matchMedia('(pointer: coarse)').matches;
  const narrow = window.innerWidth < 760;
  const vs = compile(gl, gl.VERTEX_SHADER, VERT);
  const fs = compile(gl, gl.FRAGMENT_SHADER, frag(touch || narrow ? 4 : 5));
  const prog = gl.createProgram();
  if (!vs || !fs || !prog) {
    opts.onUnsupported?.();
    return null;
  }
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    opts.onUnsupported?.();
    return null;
  }
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'a_pos');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const uRes = gl.getUniformLocation(prog, 'u_res');
  const uT = gl.getUniformLocation(prog, 'u_t');
  const uP = gl.getUniformLocation(prog, 'u_p');
  const uM = gl.getUniformLocation(prog, 'u_m');

  // Share of CSS resolution the shader renders at.
  const scale = touch || narrow ? 0.4 : 0.55;
  let progress = 0;
  let mx = 0.62;
  let my = 0.5;
  let tx = mx;
  let ty = my;
  let raf = 0;
  let running = false;
  let visible = true;
  let last = 0;
  const frameGap = touch || narrow ? 1000 / 30 : 1000 / 60;
  const t0 = performance.now();

  const resize = (): void => {
    const w = Math.max(2, Math.round(canvas.clientWidth * scale));
    const h = Math.max(2, Math.round(canvas.clientHeight * scale));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
  };

  const draw = (now: number): void => {
    resize();
    mx += (tx - mx) * 0.06;
    my += (ty - my) * 0.06;
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uT, opts.still ? 14 : (now - t0) / 1000 + 14);
    gl.uniform1f(uP, progress);
    gl.uniform2f(uM, mx, my);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const tick = (now: number): void => {
    raf = 0;
    if (!running) return;
    if (now - last >= frameGap - 1) {
      last = now;
      draw(now);
    }
    raf = requestAnimationFrame(tick);
  };

  const start = (): void => {
    if (opts.still || running || !visible || document.hidden) return;
    running = true;
    raf = requestAnimationFrame(tick);
  };
  const stop = (): void => {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  };

  const onMove = (e: PointerEvent): void => {
    tx = e.clientX / window.innerWidth;
    ty = 1 - e.clientY / window.innerHeight;
  };
  const onVis = (): void => (document.hidden ? stop() : start());
  const onResize = (): void => {
    if (opts.still) draw(performance.now());
  };

  const io = new IntersectionObserver(
    (entries) => {
      visible = entries.some((e) => e.isIntersecting);
      if (visible) start();
      else stop();
    },
    { threshold: 0 }
  );
  io.observe(canvas);

  if (!touch && !opts.still) window.addEventListener('pointermove', onMove, { passive: true });
  document.addEventListener('visibilitychange', onVis);
  window.addEventListener('resize', onResize, { passive: true });

  draw(performance.now());
  start();

  return {
    setProgress: (p: number): void => {
      progress = p;
      if (opts.still) draw(performance.now());
    },
    destroy: (): void => {
      stop();
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('resize', onResize);
    },
  };
}
