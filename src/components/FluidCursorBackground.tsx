"use client";

import { useEffect, useRef } from "react";

interface PointerState {
  texcoordX: number;
  texcoordY: number;
  prevTexcoordX: number;
  prevTexcoordY: number;
  deltaX: number;
  deltaY: number;
  moved: boolean;
  color: [number, number, number];
}

interface FBO {
  texture: WebGLTexture;
  fbo: WebGLFramebuffer;
  width: number;
  height: number;
  texelSizeX: number;
  texelSizeY: number;
  attach: (id: number) => number;
}

interface DoubleFBO {
  width: number;
  height: number;
  texelSizeX: number;
  texelSizeY: number;
  read: FBO;
  write: FBO;
  swap: () => void;
}

const BASE_VERTEX = `
  precision highp float;
  attribute vec2 aPosition;
  varying vec2 vUv;
  varying vec2 vL;
  varying vec2 vR;
  varying vec2 vT;
  varying vec2 vB;
  uniform vec2 texelSize;

  void main () {
    vUv = aPosition * 0.5 + 0.5;
    vL = vUv - vec2(texelSize.x, 0.0);
    vR = vUv + vec2(texelSize.x, 0.0);
    vT = vUv + vec2(0.0, texelSize.y);
    vB = vUv - vec2(0.0, texelSize.y);
    gl_Position = vec4(aPosition, 0.0, 1.0);
  }
`;

const BLUR_VERTEX = `
  precision highp float;
  attribute vec2 aPosition;
  varying vec2 vUv;
  varying vec2 vL;
  varying vec2 vR;
  uniform vec2 texelSize;

  void main () {
    vUv = aPosition * 0.5 + 0.5;
    float offset = 1.33333333;
    vL = vUv - texelSize * offset;
    vR = vUv + texelSize * offset;
    gl_Position = vec4(aPosition, 0.0, 1.0);
  }
`;

const BLUR_SHADER = `
  precision mediump float;
  precision mediump sampler2D;
  varying vec2 vUv;
  varying vec2 vL;
  varying vec2 vR;
  uniform sampler2D uTexture;

  void main () {
    vec4 sum = texture2D(uTexture, vUv) * 0.29411764;
    sum += texture2D(uTexture, vL) * 0.35294117;
    sum += texture2D(uTexture, vR) * 0.35294117;
    gl_FragColor = sum;
  }
`;

const BLOOM_PREFILTER_SHADER = `
  precision mediump float;
  precision mediump sampler2D;
  varying vec2 vUv;
  uniform sampler2D uTexture;
  uniform vec3 curve;
  uniform float threshold;

  void main () {
    vec3 c = texture2D(uTexture, vUv).rgb;
    float br = max(c.r, max(c.g, c.b));
    float rq = clamp(br - curve.x, 0.0, curve.y);
    rq = curve.z * rq * rq;
    c *= max(rq, br - threshold) / max(br, 0.0001);
    gl_FragColor = vec4(c, 0.0);
  }
`;

const BLOOM_BLUR_SHADER = `
  precision mediump float;
  precision mediump sampler2D;
  varying vec2 vL;
  varying vec2 vR;
  varying vec2 vT;
  varying vec2 vB;
  uniform sampler2D uTexture;

  void main () {
    vec4 sum = vec4(0.0);
    sum += texture2D(uTexture, vL);
    sum += texture2D(uTexture, vR);
    sum += texture2D(uTexture, vT);
    sum += texture2D(uTexture, vB);
    sum *= 0.25;
    gl_FragColor = sum;
  }
`;

const BLOOM_FINAL_SHADER = `
  precision mediump float;
  precision mediump sampler2D;
  varying vec2 vL;
  varying vec2 vR;
  varying vec2 vT;
  varying vec2 vB;
  uniform sampler2D uTexture;
  uniform float intensity;

  void main () {
    vec4 sum = vec4(0.0);
    sum += texture2D(uTexture, vL);
    sum += texture2D(uTexture, vR);
    sum += texture2D(uTexture, vT);
    sum += texture2D(uTexture, vB);
    sum *= 0.25;
    gl_FragColor = sum * intensity;
  }
`;

const CLEAR_SHADER = `
  precision mediump float;
  precision mediump sampler2D;
  varying highp vec2 vUv;
  uniform sampler2D uTexture;
  uniform float value;

  void main () {
    gl_FragColor = value * texture2D(uTexture, vUv);
  }
`;

const DISPLAY_SHADER = `
  precision highp float;
  precision highp sampler2D;
  varying vec2 vUv;
  varying vec2 vL;
  varying vec2 vR;
  varying vec2 vT;
  varying vec2 vB;
  uniform sampler2D uTexture;
  uniform sampler2D uBloom;
  uniform vec2 texelSize;

  vec3 linearToGamma (vec3 color) {
    color = max(color, vec3(0.0));
    return max(1.055 * pow(color, vec3(0.416666667)) - 0.055, vec3(0.0));
  }

  void main () {
    vec3 c = texture2D(uTexture, vUv).rgb;

    // Normal-like liquid shading on overlapping plumes
    vec3 lc = texture2D(uTexture, vL).rgb;
    vec3 rc = texture2D(uTexture, vR).rgb;
    vec3 tc = texture2D(uTexture, vT).rgb;
    vec3 bc = texture2D(uTexture, vB).rgb;

    float dx = length(rc) - length(lc);
    float dy = length(tc) - length(bc);
    vec3 n = normalize(vec3(dx, dy, length(texelSize)));
    vec3 l = vec3(0.0, 0.0, 1.0);
    float diffuse = clamp(dot(n, l) + 0.7, 0.7, 1.0);
    c *= diffuse;

    // Add wide soft radial bloom
    vec3 bloom = texture2D(uBloom, vUv).rgb;
    bloom = linearToGamma(bloom);
    c += bloom;

    // White-hot core boost on dense overlapping plumes
    float a = max(c.r, max(c.g, c.b));
    c += pow(a, 2.2) * vec3(0.28);

    gl_FragColor = vec4(c, 1.0);
  }
`;

const SPLAT_SHADER = `
  precision highp float;
  precision highp sampler2D;
  varying vec2 vUv;
  uniform sampler2D uTarget;
  uniform float aspectRatio;
  uniform vec3 color;
  uniform vec2 point;
  uniform float radius;

  void main () {
    vec2 p = vUv - point.xy;
    p.x *= aspectRatio;
    vec3 splat = exp(-dot(p, p) / radius) * color;
    vec3 base = texture2D(uTarget, vUv).xyz;
    gl_FragColor = vec4(base + splat, 1.0);
  }
`;

const ADVECTION_SHADER = `
  precision highp float;
  precision highp sampler2D;
  varying vec2 vUv;
  uniform sampler2D uVelocity;
  uniform sampler2D uSource;
  uniform vec2 texelSize;
  uniform float dt;
  uniform float dissipation;

  void main () {
    vec2 coord = vUv - dt * texture2D(uVelocity, vUv).xy * texelSize;
    vec4 result = texture2D(uSource, coord);
    float decay = 1.0 + dissipation * dt;
    gl_FragColor = result / decay;
  }
`;

const DIVERGENCE_SHADER = `
  precision mediump float;
  precision mediump sampler2D;
  varying highp vec2 vUv;
  varying highp vec2 vL;
  varying highp vec2 vR;
  varying highp vec2 vT;
  varying highp vec2 vB;
  uniform sampler2D uVelocity;

  void main () {
    float L = texture2D(uVelocity, vL).x;
    float R = texture2D(uVelocity, vR).x;
    float T = texture2D(uVelocity, vT).y;
    float B = texture2D(uVelocity, vB).y;

    vec2 C = texture2D(uVelocity, vUv).xy;
    if (vL.x < 0.0) { L = -C.x; }
    if (vR.x > 1.0) { R = -C.x; }
    if (vT.y > 1.0) { T = -C.y; }
    if (vB.y < 0.0) { B = -C.y; }

    float div = 0.5 * (R - L + T - B);
    gl_FragColor = vec4(div, 0.0, 0.0, 1.0);
  }
`;

const CURL_SHADER = `
  precision mediump float;
  precision mediump sampler2D;
  varying highp vec2 vUv;
  varying highp vec2 vL;
  varying highp vec2 vR;
  varying highp vec2 vT;
  varying highp vec2 vB;
  uniform sampler2D uVelocity;

  void main () {
    float L = texture2D(uVelocity, vL).y;
    float R = texture2D(uVelocity, vR).y;
    float T = texture2D(uVelocity, vT).x;
    float B = texture2D(uVelocity, vB).x;
    float vorticity = R - L - T + B;
    gl_FragColor = vec4(0.5 * vorticity, 0.0, 0.0, 1.0);
  }
`;

const VORTICITY_SHADER = `
  precision highp float;
  precision highp sampler2D;
  varying vec2 vUv;
  varying vec2 vL;
  varying vec2 vR;
  varying vec2 vT;
  varying vec2 vB;
  uniform sampler2D uVelocity;
  uniform sampler2D uCurl;
  uniform float curl;
  uniform float dt;

  void main () {
    float L = texture2D(uCurl, vL).x;
    float R = texture2D(uCurl, vR).x;
    float T = texture2D(uCurl, vT).x;
    float B = texture2D(uCurl, vB).x;
    float C = texture2D(uCurl, vUv).x;

    vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
    force /= length(force) + 0.0001;
    force *= curl * C;
    force.y *= -1.0;

    vec2 velocity = texture2D(uVelocity, vUv).xy;
    velocity += force * dt;
    velocity = min(max(velocity, -1000.0), 1000.0);
    gl_FragColor = vec4(velocity, 0.0, 1.0);
  }
`;

const PRESSURE_SHADER = `
  precision mediump float;
  precision mediump sampler2D;
  varying highp vec2 vUv;
  varying highp vec2 vL;
  varying highp vec2 vR;
  varying highp vec2 vT;
  varying highp vec2 vB;
  uniform sampler2D uPressure;
  uniform sampler2D uDivergence;

  void main () {
    float L = texture2D(uPressure, vL).x;
    float R = texture2D(uPressure, vR).x;
    float T = texture2D(uPressure, vT).x;
    float B = texture2D(uPressure, vB).x;
    float divergence = texture2D(uDivergence, vUv).x;
    float pressure = (L + R + B + T - divergence) * 0.25;
    gl_FragColor = vec4(pressure, 0.0, 0.0, 1.0);
  }
`;

const GRADIENT_SUBTRACT_SHADER = `
  precision mediump float;
  precision mediump sampler2D;
  varying highp vec2 vUv;
  varying highp vec2 vL;
  varying highp vec2 vR;
  varying highp vec2 vT;
  varying highp vec2 vB;
  uniform sampler2D uPressure;
  uniform sampler2D uVelocity;

  void main () {
    float L = texture2D(uPressure, vL).x;
    float R = texture2D(uPressure, vR).x;
    float T = texture2D(uPressure, vT).x;
    float B = texture2D(uPressure, vB).x;
    vec2 velocity = texture2D(uVelocity, vUv).xy;
    velocity.xy -= vec2(R - L, T - B);
    gl_FragColor = vec4(velocity, 0.0, 1.0);
  }
`;

function hsvToRgb(h: number, s: number, v: number): [number, number, number] {
  const i = Math.floor(h * 6);
  const f = h * 6 - i;
  const p = v * (1 - s);
  const q = v * (1 - f * s);
  const t = v * (1 - (1 - f) * s);
  switch (i % 6) {
    case 0:
      return [v, t, p];
    case 1:
      return [q, v, p];
    case 2:
      return [p, v, t];
    case 3:
      return [p, q, v];
    case 4:
      return [t, p, v];
    default:
      return [v, p, q];
  }
}

function generateNeonColor(): [number, number, number] {
  const [r, g, b] = hsvToRgb(Math.random(), 1.0, 1.0);
  return [r * 0.15, g * 0.15, b * 0.15];
}

export default function FluidCursorBackground({
  isIntroActive = true,
}: {
  isIntroActive?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const introActiveRef = useRef(isIntroActive);

  useEffect(() => {
    introActiveRef.current = isIntroActive;
  }, [isIntroActive]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const params = {
      alpha: false,
      depth: false,
      stencil: false,
      antialias: false,
      preserveDrawingBuffer: false,
    };

    const gl2 = canvas.getContext("webgl2", params) as WebGL2RenderingContext | null;
    const isWebGL2 = Boolean(gl2);
    const gl =
      gl2 ||
      (canvas.getContext("webgl", params) as WebGLRenderingContext | null) ||
      (canvas.getContext("experimental-webgl", params) as WebGLRenderingContext | null);

    if (!gl) return;

    let halfFloatTexType: number;
    let supportLinearFiltering: boolean;

    if (isWebGL2 && gl2) {
      gl2.getExtension("EXT_color_buffer_float");
      supportLinearFiltering = Boolean(gl2.getExtension("OES_texture_float_linear"));
      halfFloatTexType = gl2.HALF_FLOAT;
    } else {
      const halfFloat = gl.getExtension("OES_texture_half_float");
      supportLinearFiltering = Boolean(gl.getExtension("OES_texture_half_float_linear"));
      halfFloatTexType = halfFloat ? halfFloat.HALF_FLOAT_OES : gl.UNSIGNED_BYTE;
    }

    gl.clearColor(0.0, 0.0, 0.0, 1.0);

    const compileShader = (type: number, source: string) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      return shader;
    };

    const createProgram = (vsSource: string, fsSource: string) => {
      const program = gl.createProgram();
      const vs = compileShader(gl.VERTEX_SHADER, vsSource);
      const fs = compileShader(gl.FRAGMENT_SHADER, fsSource);
      if (!program || !vs || !fs) return null;
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);

      const uniforms: Record<string, WebGLUniformLocation | null> = {};
      const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < count; i++) {
        const info = gl.getActiveUniform(program, i);
        if (info) {
          uniforms[info.name] = gl.getUniformLocation(program, info.name);
        }
      }
      return { program, uniforms };
    };

    const blurProgram = createProgram(BLUR_VERTEX, BLUR_SHADER);
    const copyProgram = createProgram(BASE_VERTEX, CLEAR_SHADER);
    const bloomPrefilterProgram = createProgram(BASE_VERTEX, BLOOM_PREFILTER_SHADER);
    const bloomBlurProgram = createProgram(BASE_VERTEX, BLOOM_BLUR_SHADER);
    const bloomFinalProgram = createProgram(BASE_VERTEX, BLOOM_FINAL_SHADER);
    const displayProgram = createProgram(BASE_VERTEX, DISPLAY_SHADER);
    const splatProgram = createProgram(BASE_VERTEX, SPLAT_SHADER);
    const advectionProgram = createProgram(BASE_VERTEX, ADVECTION_SHADER);
    const divergenceProgram = createProgram(BASE_VERTEX, DIVERGENCE_SHADER);
    const curlProgram = createProgram(BASE_VERTEX, CURL_SHADER);
    const vorticityProgram = createProgram(BASE_VERTEX, VORTICITY_SHADER);
    const pressureProgram = createProgram(BASE_VERTEX, PRESSURE_SHADER);
    const gradSubtractProgram = createProgram(BASE_VERTEX, GRADIENT_SUBTRACT_SHADER);

    if (
      !blurProgram ||
      !copyProgram ||
      !bloomPrefilterProgram ||
      !bloomBlurProgram ||
      !bloomFinalProgram ||
      !displayProgram ||
      !splatProgram ||
      !advectionProgram ||
      !divergenceProgram ||
      !curlProgram ||
      !vorticityProgram ||
      !pressureProgram ||
      !gradSubtractProgram
    ) {
      return;
    }

    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, -1, 1, 1, 1, 1, -1]),
      gl.STATIC_DRAW
    );
    const ibo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array([0, 1, 2, 0, 2, 3]), gl.STATIC_DRAW);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(0);

    const blit = (target: FBO | null) => {
      if (target === null) {
        gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      } else {
        gl.viewport(0, 0, target.width, target.height);
        gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
      }
      gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
    };

    const getFormat = (internalFormat: number, format: number) => {
      if (isWebGL2 && gl2) {
        return { internalFormat, format };
      }
      return { internalFormat: gl.RGBA, format: gl.RGBA };
    };

    const rgbaFormat = getFormat(
      isWebGL2 && gl2 ? gl2.RGBA16F : gl.RGBA,
      gl.RGBA
    );
    const rgFormat = getFormat(
      isWebGL2 && gl2 ? gl2.RG16F : gl.RGBA,
      isWebGL2 && gl2 ? gl2.RG : gl.RGBA
    );
    const rFormat = getFormat(
      isWebGL2 && gl2 ? gl2.R16F : gl.RGBA,
      isWebGL2 && gl2 ? gl2.RED : gl.RGBA
    );

    const createFBO = (
      w: number,
      h: number,
      internalFormat: number,
      format: number,
      type: number,
      filter: number
    ): FBO => {
      gl.activeTexture(gl.TEXTURE0);
      const texture = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, w, h, 0, format, type, null);

      const fbo = gl.createFramebuffer()!;
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
      gl.viewport(0, 0, w, h);
      gl.clear(gl.COLOR_BUFFER_BIT);

      return {
        texture,
        fbo,
        width: w,
        height: h,
        texelSizeX: 1.0 / w,
        texelSizeY: 1.0 / h,
        attach(id: number) {
          gl.activeTexture(gl.TEXTURE0 + id);
          gl.bindTexture(gl.TEXTURE_2D, texture);
          return id;
        },
      };
    };

    const createDoubleFBO = (
      w: number,
      h: number,
      internalFormat: number,
      format: number,
      type: number,
      filter: number
    ): DoubleFBO => {
      let fbo1 = createFBO(w, h, internalFormat, format, type, filter);
      let fbo2 = createFBO(w, h, internalFormat, format, type, filter);
      return {
        width: w,
        height: h,
        texelSizeX: fbo1.texelSizeX,
        texelSizeY: fbo1.texelSizeY,
        get read() {
          return fbo1;
        },
        set read(v) {
          fbo1 = v;
        },
        get write() {
          return fbo2;
        },
        set write(v) {
          fbo2 = v;
        },
        swap() {
          const temp = fbo1;
          fbo1 = fbo2;
          fbo2 = temp;
        },
      };
    };

    const getResolution = (res: number) => {
      let aspect = gl.drawingBufferWidth / Math.max(1, gl.drawingBufferHeight);
      if (aspect < 1) aspect = 1.0 / aspect;
      const min = Math.round(res);
      const max = Math.round(res * aspect);
      return gl.drawingBufferWidth > gl.drawingBufferHeight
        ? { width: max, height: min }
        : { width: min, height: max };
    };

    const resizeCanvas = () => {
      const dpr = 1;
      const w = Math.floor(window.innerWidth * dpr);
      const h = Math.floor(window.innerHeight * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    };
    resizeCanvas();

    const simRes = getResolution(128);
    const dyeRes = getResolution(512);
    const bloomRes = getResolution(128);
    const texFilter = supportLinearFiltering ? gl.LINEAR : gl.NEAREST;

    const dye = createDoubleFBO(
      dyeRes.width,
      dyeRes.height,
      rgbaFormat.internalFormat,
      rgbaFormat.format,
      halfFloatTexType,
      texFilter
    );
    const velocity = createDoubleFBO(
      simRes.width,
      simRes.height,
      rgFormat.internalFormat,
      rgFormat.format,
      halfFloatTexType,
      texFilter
    );
    const divergence = createFBO(
      simRes.width,
      simRes.height,
      rFormat.internalFormat,
      rFormat.format,
      halfFloatTexType,
      gl.NEAREST
    );
    const curl = createFBO(
      simRes.width,
      simRes.height,
      rFormat.internalFormat,
      rFormat.format,
      halfFloatTexType,
      gl.NEAREST
    );
    const pressure = createDoubleFBO(
      simRes.width,
      simRes.height,
      rFormat.internalFormat,
      rFormat.format,
      halfFloatTexType,
      gl.NEAREST
    );

    // Multi-level Bloom Pyramid (matches WebGL-Fluid-Simulation quality)
    const bloom = createFBO(
      bloomRes.width,
      bloomRes.height,
      rgbaFormat.internalFormat,
      rgbaFormat.format,
      halfFloatTexType,
      texFilter
    );
    const bloomFramebuffers: FBO[] = [];
    for (let i = 0; i < 3; i++) {
      const w = bloomRes.width >> (i + 1);
      const h = bloomRes.height >> (i + 1);
      if (w < 2 || h < 2) break;
      bloomFramebuffers.push(
        createFBO(w, h, rgbaFormat.internalFormat, rgbaFormat.format, halfFloatTexType, texFilter)
      );
    }

    const applyBloom = (source: FBO, destination: FBO) => {
      if (bloomFramebuffers.length < 2) return;

      let last = destination;
      gl.disable(gl.BLEND);

      const threshold = 0.55;
      const knee = threshold * 0.7 + 0.0001;
      gl.useProgram(bloomPrefilterProgram.program);
      gl.uniform3f(
        bloomPrefilterProgram.uniforms.curve,
        threshold - knee,
        knee * 2.0,
        0.25 / knee
      );
      gl.uniform1f(bloomPrefilterProgram.uniforms.threshold, threshold);
      gl.uniform1i(bloomPrefilterProgram.uniforms.uTexture, source.attach(0));
      blit(last);

      gl.useProgram(bloomBlurProgram.program);
      for (let i = 0; i < bloomFramebuffers.length; i++) {
        const dest = bloomFramebuffers[i];
        gl.uniform2f(bloomBlurProgram.uniforms.texelSize, last.texelSizeX, last.texelSizeY);
        gl.uniform1i(bloomBlurProgram.uniforms.uTexture, last.attach(0));
        blit(dest);
        last = dest;
      }

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      for (let i = bloomFramebuffers.length - 2; i >= 0; i--) {
        const baseTex = bloomFramebuffers[i];
        gl.uniform2f(bloomBlurProgram.uniforms.texelSize, last.texelSizeX, last.texelSizeY);
        gl.uniform1i(bloomBlurProgram.uniforms.uTexture, last.attach(0));
        gl.viewport(0, 0, baseTex.width, baseTex.height);
        blit(baseTex);
        last = baseTex;
      }

      gl.disable(gl.BLEND);
      gl.useProgram(bloomFinalProgram.program);
      gl.uniform2f(bloomFinalProgram.uniforms.texelSize, last.texelSizeX, last.texelSizeY);
      gl.uniform1i(bloomFinalProgram.uniforms.uTexture, last.attach(0));
      gl.uniform1f(bloomFinalProgram.uniforms.intensity, 0.72);
      blit(destination);
    };

    const splat = (
      x: number,
      y: number,
      dx: number,
      dy: number,
      color: [number, number, number],
      radius = 0.0013
    ) => {
      const aspectRatio = canvas.width / Math.max(1, canvas.height);
      const adjustedRadius = aspectRatio > 1 ? radius * aspectRatio : radius;

      gl.useProgram(splatProgram.program);
      gl.uniform1i(splatProgram.uniforms.uTarget, velocity.read.attach(0));
      gl.uniform1f(splatProgram.uniforms.aspectRatio, aspectRatio);
      gl.uniform2f(splatProgram.uniforms.point, x, y);
      gl.uniform3f(splatProgram.uniforms.color, dx, dy, 0.0);
      gl.uniform1f(splatProgram.uniforms.radius, adjustedRadius);
      blit(velocity.write);
      velocity.swap();

      gl.uniform1i(splatProgram.uniforms.uTarget, dye.read.attach(0));
      gl.uniform3f(splatProgram.uniforms.color, color[0], color[1], color[2]);
      blit(dye.write);
      dye.swap();
    };

    const multipleSplats = (amount: number) => {
      for (let i = 0; i < amount; i++) {
        const color = generateNeonColor();
        color[0] *= 6.5;
        color[1] *= 6.5;
        color[2] *= 6.5;
        const x = Math.random();
        const y = Math.random();
        const dx = 1000 * (Math.random() - 0.5);
        const dy = 1000 * (Math.random() - 0.5);
        splat(x, y, dx, dy, color, 0.0018);
      }
    };

    multipleSplats(7);

    const pointer: PointerState = {
      texcoordX: 0.5,
      texcoordY: 0.5,
      prevTexcoordX: 0.5,
      prevTexcoordY: 0.5,
      deltaX: 0,
      deltaY: 0,
      moved: false,
      color: generateNeonColor(),
    };

    let colorTimer = 0;
    const handlePointerMove = (e: PointerEvent) => {
      const x = e.clientX / Math.max(1, window.innerWidth);
      const y = 1.0 - e.clientY / Math.max(1, window.innerHeight);
      pointer.prevTexcoordX = pointer.texcoordX;
      pointer.prevTexcoordY = pointer.texcoordY;
      pointer.texcoordX = x;
      pointer.texcoordY = y;

      const aspect = window.innerWidth / Math.max(1, window.innerHeight);
      let dx = pointer.texcoordX - pointer.prevTexcoordX;
      let dy = pointer.texcoordY - pointer.prevTexcoordY;
      if (aspect < 1) dx *= aspect;
      if (aspect > 1) dy /= aspect;

      pointer.deltaX = dx;
      pointer.deltaY = dy;
      pointer.moved = Math.abs(dx) > 0 || Math.abs(dy) > 0;
    };

    const handlePointerDown = (e: PointerEvent) => {
      const x = e.clientX / Math.max(1, window.innerWidth);
      const y = 1.0 - e.clientY / Math.max(1, window.innerHeight);
      const c = generateNeonColor();
      c[0] *= 4.5;
      c[1] *= 4.5;
      c[2] *= 4.5;
      splat(x, y, (Math.random() - 0.5) * 450, (Math.random() - 0.5) * 450, c, 0.0015);
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("resize", resizeCanvas);

    let lastTime = Date.now();
    let rafId = 0;

    const step = (dt: number) => {
      gl.disable(gl.BLEND);

      gl.useProgram(curlProgram.program);
      gl.uniform2f(curlProgram.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
      gl.uniform1i(curlProgram.uniforms.uVelocity, velocity.read.attach(0));
      blit(curl);

      gl.useProgram(vorticityProgram.program);
      gl.uniform2f(vorticityProgram.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
      gl.uniform1i(vorticityProgram.uniforms.uVelocity, velocity.read.attach(0));
      gl.uniform1i(vorticityProgram.uniforms.uCurl, curl.attach(1));
      gl.uniform1f(vorticityProgram.uniforms.curl, 35.0);
      gl.uniform1f(vorticityProgram.uniforms.dt, dt);
      blit(velocity.write);
      velocity.swap();

      gl.useProgram(divergenceProgram.program);
      gl.uniform2f(divergenceProgram.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
      gl.uniform1i(divergenceProgram.uniforms.uVelocity, velocity.read.attach(0));
      blit(divergence);

      gl.useProgram(copyProgram.program);
      gl.uniform1i(copyProgram.uniforms.uTexture, pressure.read.attach(0));
      gl.uniform1f(copyProgram.uniforms.value, 0.8);
      blit(pressure.write);
      pressure.swap();

      gl.useProgram(pressureProgram.program);
      gl.uniform2f(pressureProgram.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
      gl.uniform1i(pressureProgram.uniforms.uDivergence, divergence.attach(0));
      for (let i = 0; i < 12; i++) {
        gl.uniform1i(pressureProgram.uniforms.uPressure, pressure.read.attach(1));
        blit(pressure.write);
        pressure.swap();
      }

      gl.useProgram(gradSubtractProgram.program);
      gl.uniform2f(gradSubtractProgram.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
      gl.uniform1i(gradSubtractProgram.uniforms.uPressure, pressure.read.attach(0));
      gl.uniform1i(gradSubtractProgram.uniforms.uVelocity, velocity.read.attach(1));
      blit(velocity.write);
      velocity.swap();

      gl.useProgram(advectionProgram.program);
      gl.uniform2f(advectionProgram.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
      gl.uniform1i(advectionProgram.uniforms.uVelocity, velocity.read.attach(0));
      gl.uniform1i(advectionProgram.uniforms.uSource, velocity.read.attach(0));
      gl.uniform1f(advectionProgram.uniforms.dt, dt);
      gl.uniform1f(advectionProgram.uniforms.dissipation, 0.82);
      blit(velocity.write);
      velocity.swap();

      gl.uniform1i(advectionProgram.uniforms.uVelocity, velocity.read.attach(0));
      gl.uniform1i(advectionProgram.uniforms.uSource, dye.read.attach(1));
      gl.uniform1f(advectionProgram.uniforms.dissipation, 1.85);
      blit(dye.write);
      dye.swap();
    };

    const render = () => {
      const now = Date.now();
      const dt = Math.min((now - lastTime) / 1000, 0.016666);
      lastTime = now;

      colorTimer += dt * 7.5;
      if (colorTimer >= 1) {
        colorTimer = 0;
        pointer.color = generateNeonColor();
      }

      if (pointer.moved) {
        pointer.moved = false;
        // When intro is active, only emit fluid in open space outside the character silhouette
        const cx = pointer.texcoordX - 0.5;
        const cy = pointer.texcoordY - 0.44;
        const inHead = (cx * cx) / (0.14 * 0.14) + ((cy - 0.14) * (cy - 0.14)) / (0.26 * 0.26) < 1.0;
        const inTorso = (cx * cx) / (0.28 * 0.28) + ((cy + 0.16) * (cy + 0.16)) / (0.30 * 0.30) < 1.0;
        const overCharacter = introActiveRef.current && (inHead || inTorso);

        if (!overCharacter) {
          splat(
            pointer.texcoordX,
            pointer.texcoordY,
            pointer.deltaX * 6200,
            pointer.deltaY * 6200,
            pointer.color,
            0.0013
          );
        }
      }

      step(dt);
      applyBloom(dye.read, bloom);

      gl.useProgram(displayProgram.program);
      gl.uniform2f(
        displayProgram.uniforms.texelSize,
        1.0 / Math.max(1, gl.drawingBufferWidth),
        1.0 / Math.max(1, gl.drawingBufferHeight)
      );
      gl.uniform1i(displayProgram.uniforms.uTexture, dye.read.attach(0));
      gl.uniform1i(displayProgram.uniforms.uBloom, bloom.attach(1));
      blit(null);

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("resize", resizeCanvas);
    };
  }, []);

  return (
    <canvas
      id="fluid-cursor-canvas"
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-[5] h-full w-full"
    />
  );
}
