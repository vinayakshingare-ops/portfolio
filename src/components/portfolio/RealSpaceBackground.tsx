"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

const SPACE_STAR_VS = `
  uniform float uTime;
  uniform float uPixelRatio;
  attribute float aSize;
  attribute float aSpeed;
  attribute vec3 aColor;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vColor = aColor;
    vec3 pos = position;
    float depth = 48.0;
    pos.z = mod(pos.z + uTime * (0.28 * aSpeed) + depth * 0.5, depth) - depth * 0.5;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float twinkle = 0.65 + 0.35 * sin(uTime * (1.1 + aSpeed * 1.6) + pos.x * 3.1 + pos.y * 2.4);
    float depthFade = smoothstep(-depth * 0.5, -5.0, pos.z) * smoothstep(2.0, -2.0, pos.z);
    vAlpha = twinkle * depthFade;

    gl_PointSize = aSize * uPixelRatio * (18.0 / -mvPosition.z);
  }
`;

const SPACE_STAR_FS = `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float dist = length(uv);
    if (dist > 0.5) discard;
    float core = exp(-dist * 9.5);
    float halo = pow(max(0.0, 1.0 - dist * 2.0), 3.0) * 0.5;
    gl_FragColor = vec4(vColor, (core + halo) * vAlpha);
  }
`;

export default function RealSpaceBackground() {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const isMobile =
      width < 768 || window.matchMedia("(pointer: coarse)").matches;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
    camera.position.set(0, 0, 6);

    const renderer = new THREE.WebGLRenderer({
      antialias: false,
      alpha: false,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    const pr = isMobile ? 1 : Math.min(window.devicePixelRatio, 1.25);
    renderer.setPixelRatio(pr);
    renderer.setClearColor(0x020308, 1);
    container.appendChild(renderer.domElement);

    const starCount = isMobile ? 750 : 1400;
    const positions = new Float32Array(starCount * 3);
    const sizes = new Float32Array(starCount);
    const speeds = new Float32Array(starCount);
    const colors = new Float32Array(starCount * 3);

    const palette = [
      new THREE.Color("#ffffff"),
      new THREE.Color("#bae6fd"),
      new THREE.Color("#7dd3fc"),
      new THREE.Color("#c4b5fd"),
      new THREE.Color("#e0f2fe"),
    ];

    for (let i = 0; i < starCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 42;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 28;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 48;
      sizes[i] = 0.55 + Math.random() * 1.75;
      speeds[i] = 0.3 + Math.random() * 1.3;
      const c = palette[Math.floor(Math.random() * palette.length)];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute("aSpeed", new THREE.BufferAttribute(speeds, 1));
    geo.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));

    const uniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: pr },
    };

    const mat = new THREE.ShaderMaterial({
      vertexShader: SPACE_STAR_VS,
      fragmentShader: SPACE_STAR_FS,
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const stars = new THREE.Points(geo, mat);
    scene.add(stars);

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;

    const handlePointerMove = (e: PointerEvent) => {
      targetX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      targetY = -(e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    };
    window.addEventListener("pointermove", handlePointerMove, { passive: true });

    const clock = new THREE.Clock();
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      uniforms.uTime.value = clock.getElapsedTime();

      currentX += (targetX - currentX) * 0.04;
      currentY += (targetY - currentY) * 0.04;
      camera.position.x = currentX * 0.25;
      camera.position.y = currentY * 0.16;
      camera.lookAt(0, 0, 0);

      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("resize", handleResize);
      geo.dispose();
      mat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="pointer-events-none fixed inset-0 z-0 bg-[#020308]"
      aria-hidden="true"
    />
  );
}
