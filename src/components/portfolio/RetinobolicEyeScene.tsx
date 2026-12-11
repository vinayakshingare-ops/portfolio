"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

/**
 * Generates high-resolution 1024x1024 anatomical sclera + iris + pupil color & bump maps
 * for a UV sphere whose front pole (+Z when rotated) holds the iris.
 */
function createEyeTextures(size = 1024) {
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext("2d")!;

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext("2d")!;

  // Base warm-ivory sclera (not flat white)
  const scleraGrad = cCtx.createLinearGradient(0, 0, 0, size);
  scleraGrad.addColorStop(0.0, "#eef1f6");
  scleraGrad.addColorStop(0.28, "#e6eaf2");
  scleraGrad.addColorStop(0.6, "#d2d7e3");
  scleraGrad.addColorStop(1.0, "#9ca3b8");
  cCtx.fillStyle = scleraGrad;
  cCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, size, size);

  // Organic branching sclera blood vessels (capillaries) creeping from periphery toward limbus
  const limbusY = size * 0.145;
  cCtx.lineCap = "round";
  for (let i = 0; i < 42; i++) {
    const startX = (i / 42) * size + (Math.random() - 0.5) * 18;
    const startY = size * (0.34 + Math.random() * 0.35);
    let x = startX;
    let y = startY;
    const steps = 10 + Math.floor(Math.random() * 8);

    cCtx.strokeStyle = `rgba(185, 48, 62, ${0.14 + Math.random() * 0.22})`;
    cCtx.lineWidth = 1.1 + Math.random() * 1.4;
    cCtx.beginPath();
    cCtx.moveTo(x, y);

    for (let s = 0; s < steps; s++) {
      x += (Math.random() - 0.5) * 26;
      y -= (startY - limbusY * 1.15) / steps + (Math.random() - 0.3) * 6;
      cCtx.lineTo(x, y);

      // Fine capillary fork
      if (s === 4 || s === 7) {
        cCtx.stroke();
        cCtx.beginPath();
        cCtx.moveTo(x, y);
        cCtx.lineTo(x + (Math.random() - 0.5) * 32, y - 18 - Math.random() * 16);
        cCtx.lineWidth = 0.7;
        cCtx.stroke();
        cCtx.beginPath();
        cCtx.moveTo(x, y);
      }
    }
    cCtx.stroke();
  }

  // Iris & Pupil bands near the top pole of the sphere (v = 1 -> y = 0)
  // Sphere UV: y=0 is top pole (+Y), we rotate sphere X by +PI/2 so top pole faces +Z
  const pupilEnd = size * 0.048;
  const collaretteY = size * 0.088;
  const irisEnd = size * 0.142;
  const limbusEnd = size * 0.158;

  // Base iris gradient
  const irisGrad = cCtx.createLinearGradient(0, pupilEnd, 0, limbusEnd);
  irisGrad.addColorStop(0.0, "#05070c");
  irisGrad.addColorStop(0.12, "#78552b"); // warm hazel-gold collarette
  irisGrad.addColorStop(0.32, "#0ea5e9"); // vivid cyan-sapphire stroma
  irisGrad.addColorStop(0.75, "#0c4a6e"); // deep oceanic blue
  irisGrad.addColorStop(0.90, "#081226"); // dark limbal ring
  irisGrad.addColorStop(1.0, "#dce2ec"); // soft sclera blend
  cCtx.fillStyle = irisGrad;
  cCtx.fillRect(0, pupilEnd, size, limbusEnd - pupilEnd);

  // Radial iris stromal fibers & crypts across full 360° (x = 0..size)
  for (let x = 0; x < size; x += 2) {
    const noise = Math.sin(x * 0.09) * 0.5 + Math.cos(x * 0.23) * 0.35 + Math.sin(x * 0.57) * 0.15;
    const bright = Math.max(0, noise);

    // Light cyan/ice-blue radial fiber
    cCtx.strokeStyle = `rgba(125, 211, 252, ${0.14 + bright * 0.34})`;
    cCtx.lineWidth = 1.2 + bright * 1.4;
    cCtx.beginPath();
    cCtx.moveTo(x, pupilEnd + 4);
    cCtx.lineTo(x + Math.sin(x * 0.1) * 4, irisEnd - 4);
    cCtx.stroke();

    // Dark iris crypts for 3D depth
    if (noise < -0.15) {
      cCtx.strokeStyle = `rgba(4, 12, 28, ${0.35 + Math.abs(noise) * 0.45})`;
      cCtx.lineWidth = 2.0;
      cCtx.beginPath();
      cCtx.moveTo(x, collaretteY);
      cCtx.lineTo(x, irisEnd - 6);
      cCtx.stroke();
    }

    // Matching bump map striations
    const bVal = Math.floor(128 + noise * 95);
    bCtx.strokeStyle = `rgb(${bVal}, ${bVal}, ${bVal})`;
    bCtx.lineWidth = 1.6;
    bCtx.beginPath();
    bCtx.moveTo(x, pupilEnd);
    bCtx.lineTo(x, irisEnd);
    bCtx.stroke();
  }

  // Pitch-black pupil
  cCtx.fillStyle = "#020306";
  cCtx.fillRect(0, 0, size, pupilEnd);
  bCtx.fillStyle = "#303030";
  bCtx.fillRect(0, 0, size, pupilEnd);

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.wrapS = THREE.RepeatWrapping;
  colorMap.anisotropy = 8;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;

  return { colorMap, bumpMap };
}

/**
 * Creates a procedural studio/space environment map so the wet cornea
 * catches realistic crisp specular reflections.
 */
function createCorneaEnvMap(renderer: THREE.WebGLRenderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x030712);

  // Soft studio key-light panel reflection
  const panelGeo = new THREE.PlaneGeometry(6, 3.5);
  const panelMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, side: THREE.DoubleSide });
  const panel1 = new THREE.Mesh(panelGeo, panelMat);
  panel1.position.set(4, 3.5, 5);
  panel1.lookAt(0, 0, 0);
  envScene.add(panel1);

  // Violet rim reflection panel
  const panel2Mat = new THREE.MeshBasicMaterial({ color: 0xa855f7, side: THREE.DoubleSide });
  const panel2 = new THREE.Mesh(panelGeo, panel2Mat);
  panel2.position.set(-5, -2.5, 4);
  panel2.lookAt(0, 0, 0);
  envScene.add(panel2);

  const renderTarget = pmrem.fromScene(envScene, 0.04);
  panelGeo.dispose();
  panelMat.dispose();
  panel2Mat.dispose();
  pmrem.dispose();

  return renderTarget;
}

export default function RetinobolicEyeScene() {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 400;
    const height = container.clientHeight || 380;
    const isMobile =
      window.innerWidth < 768 || window.matchMedia("(pointer: coarse)").matches;

    let isVisible = true;
    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
      },
      { rootMargin: "160px" }
    );
    observer.observe(container);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 50);
    camera.position.set(0, 0, 5.4);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isMobile,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2));
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    container.appendChild(renderer.domElement);

    const envTarget = createCorneaEnvMap(renderer);
    scene.environment = envTarget.texture;

    // Realistic 3-point clinical + cosmic lighting
    const ambient = new THREE.AmbientLight(0xdbeafe, 0.65);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.4);
    keyLight.position.set(3.5, 3.0, 5.0);
    scene.add(keyLight);

    const cyanRim = new THREE.PointLight(0x38bdf8, 12, 16);
    cyanRim.position.set(-3.2, 1.5, 3.0);
    scene.add(cyanRim);

    const violetRim = new THREE.PointLight(0xa855f7, 10, 16);
    violetRim.position.set(3.0, -2.2, 2.5);
    scene.add(violetRim);

    // Eyeball Group (rotates smoothly toward cursor)
    const eyeballGroup = new THREE.Group();
    scene.add(eyeballGroup);

    const { colorMap, bumpMap } = createEyeTextures(isMobile ? 512 : 1024);

    // Inner Anatomical Sclera + Iris + Pupil Sphere
    const segs = isMobile ? 48 : 96;
    const eyeGeo = new THREE.SphereGeometry(1.42, segs, segs);
    const eyeMat = new THREE.MeshStandardMaterial({
      map: colorMap,
      bumpMap,
      bumpScale: 0.025,
      roughness: 0.28,
      metalness: 0.04,
    });
    const eyeMesh = new THREE.Mesh(eyeGeo, eyeMat);
    // Rotate so top pole (+Y) faces camera (+Z)
    eyeMesh.rotation.x = Math.PI / 2;
    eyeballGroup.add(eyeMesh);

    // Glossy Wet Cornea Outer Dome (skip expensive transmission pass on mobile GPUs)
    const corneaGeo = new THREE.SphereGeometry(1.455, isMobile ? 36 : 64, isMobile ? 36 : 64);
    const corneaMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.02,
      metalness: 0.0,
      transmission: isMobile ? 0 : 0.92,
      transparent: true,
      opacity: isMobile ? 0.22 : 0.34,
      ior: 1.4,
      reflectivity: 1.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      envMapIntensity: 2.4,
    });
    const corneaMesh = new THREE.Mesh(corneaGeo, corneaMat);
    eyeballGroup.add(corneaMesh);

    // Orbiting Holographic Retinal AI Scanner Rings
    const ring1Geo = new THREE.TorusGeometry(1.88, 0.012, 16, 120);
    const ring1Mat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.85,
      transparent: true,
      opacity: 0.75,
    });
    const ring1 = new THREE.Mesh(ring1Geo, ring1Mat);
    ring1.rotation.x = Math.PI * 0.35;
    ring1.rotation.y = Math.PI * 0.15;
    scene.add(ring1);

    const ring2Geo = new THREE.TorusGeometry(2.08, 0.008, 16, 120);
    const ring2Mat = new THREE.MeshStandardMaterial({
      color: 0xc084fc,
      emissive: 0x9333ea,
      emissiveIntensity: 0.75,
      transparent: true,
      opacity: 0.55,
    });
    const ring2 = new THREE.Mesh(ring2Geo, ring2Mat);
    ring2.rotation.x = -Math.PI * 0.28;
    ring2.rotation.y = -Math.PI * 0.2;
    scene.add(ring2);

    // Cursor tracking in 3D space
    let targetYaw = 0;
    let targetPitch = 0;

    const updateTargetFromXY = (clientX: number, clientY: number) => {
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const nx = THREE.MathUtils.clamp((clientX - cx) / (window.innerWidth * 0.45), -1, 1);
      const ny = THREE.MathUtils.clamp((clientY - cy) / (window.innerHeight * 0.45), -1, 1);

      targetYaw = nx * 0.48;
      targetPitch = ny * 0.34;
    };

    const handlePointerMove = (e: PointerEvent) => {
      updateTargetFromXY(e.clientX, e.clientY);
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        updateTargetFromXY(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: true });

    const clock = new THREE.Clock();
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (!isVisible) return;
      const t = clock.getElapsedTime();

      // Subtle natural micro-saccade + smooth damped cursor tracking
      const saccadeX = Math.sin(t * 1.3) * 0.015;
      const saccadeY = Math.cos(t * 1.1) * 0.012;

      eyeballGroup.rotation.y += (targetYaw + saccadeX - eyeballGroup.rotation.y) * 0.09;
      eyeballGroup.rotation.x += (targetPitch + saccadeY - eyeballGroup.rotation.x) * 0.09;
      eyeballGroup.position.y = Math.sin(t * 0.9) * 0.04;

      // Holographic scanner rings orbit smoothly
      ring1.rotation.z = t * 0.35;
      ring1.rotation.y = Math.PI * 0.15 + Math.sin(t * 0.4) * 0.12;
      ring2.rotation.z = -t * 0.25;
      ring2.rotation.x = -Math.PI * 0.28 + Math.cos(t * 0.35) * 0.1;

      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 400;
      const h = container.clientHeight || 380;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("resize", handleResize);
      eyeGeo.dispose();
      eyeMat.dispose();
      colorMap.dispose();
      bumpMap.dispose();
      corneaGeo.dispose();
      corneaMat.dispose();
      ring1Geo.dispose();
      ring1Mat.dispose();
      ring2Geo.dispose();
      ring2Mat.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative mx-auto flex w-full max-w-[440px] flex-col items-center justify-center select-none">
      <div
        ref={mountRef}
        className="h-[320px] w-full sm:h-[370px]"
        aria-label="Interactive 3D Retinobolic Anatomical Eyeball tracking cursor"
      />
      <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-950/60 px-3 py-1 font-mono text-[11px] font-medium text-cyan-200 backdrop-blur-md">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee]" />
          3D Cursor-Tracked Eye
        </span>
        <span className="rounded-full border border-white/15 bg-black/50 px-3 py-1 font-mono text-[11px] text-slate-300 backdrop-blur-md">
          Grad-CAM 4-Class Screening
        </span>
      </div>
    </div>
  );
}
