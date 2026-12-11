"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import gsap from "gsap";
import {
  AMBIENT_PARTICLE_FRAGMENT_SHADER,
  AMBIENT_PARTICLE_VERTEX_SHADER,
  HOLOGRAM_FRAGMENT_SHADER,
  HOLOGRAM_VERTEX_SHADER,
  NEBULA_FRAGMENT_SHADER,
  NEBULA_VERTEX_SHADER,
  PORTRAIT_SPARK_FRAGMENT_SHADER,
  PORTRAIT_SPARK_VERTEX_SHADER,
  STAR_FRAGMENT_SHADER,
  STAR_VERTEX_SHADER,
} from "./intro/shaders";

interface SpaceParticleIntroProps {
  onComplete: () => void;
  isEntered: boolean;
}

export default function SpaceParticleIntro({
  onComplete,
  isEntered,
}: SpaceParticleIntroProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const triggeredRef = useRef(false);
  const triggerExplosionRef = useRef<(() => void) | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isExploding, setIsExploding] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    triggeredRef.current = false;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const isMobile =
      width < 768 || window.matchMedia("(pointer: coarse)").matches;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 120);
    camera.position.set(0, 0, 5.9);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isMobile,
      alpha: false,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    const pixelRatio = Math.min(window.devicePixelRatio, isMobile ? 1.25 : 2);
    renderer.setPixelRatio(pixelRatio);
    renderer.setClearColor(0x020308, 1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.88;
    container.appendChild(renderer.domElement);

    // Use lightweight direct render on mobile GPUs; UnrealBloomPass on desktop
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    if (!isMobile) {
      composer = new EffectComposer(renderer);
      const renderPass = new RenderPass(scene, camera);
      composer.addPass(renderPass);

      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(width, height),
        0.24,
        0.45,
        0.78
      );
      composer.addPass(bloomPass);

      const outputPass = new OutputPass();
      composer.addPass(outputPass);
    }

    // 1. Deep Space Nebula Background
    const nebulaUniforms = {
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
    };
    const nebulaGeo = new THREE.PlaneGeometry(64, 40);
    const nebulaMat = new THREE.ShaderMaterial({
      vertexShader: NEBULA_VERTEX_SHADER,
      fragmentShader: NEBULA_FRAGMENT_SHADER,
      uniforms: nebulaUniforms,
      depthWrite: false,
    });
    const nebulaMesh = new THREE.Mesh(nebulaGeo, nebulaMat);
    nebulaMesh.position.z = -24;
    scene.add(nebulaMesh);

    // 2. Multi-Layer 3D Starfield (scaled for mobile 60fps)
    const starCount = isMobile ? 950 : 4000;
    const starPositions = new Float32Array(starCount * 3);
    const starSizes = new Float32Array(starCount);
    const starSpeeds = new Float32Array(starCount);
    const starColors = new Float32Array(starCount * 3);
    const starBright = new Float32Array(starCount);

    const starPalette = [
      new THREE.Color("#ffffff"),
      new THREE.Color("#dbeafe"),
      new THREE.Color("#7dd3fc"),
      new THREE.Color("#c4b5fd"),
      new THREE.Color("#fef3c7"),
    ];

    for (let i = 0; i < starCount; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 44;
      starPositions[i * 3 + 1] = (Math.random() - 0.5) * 28;
      starPositions[i * 3 + 2] = (Math.random() - 0.5) * 50;

      const brightRoll = Math.random();
      starBright[i] = brightRoll;
      starSizes[i] =
        brightRoll > 0.85 ? 1.8 + Math.random() * 2.1 : 0.45 + Math.random() * 1.1;
      starSpeeds[i] = 0.28 + Math.random() * 1.4;

      const c = starPalette[Math.floor(Math.random() * starPalette.length)];
      starColors[i * 3] = c.r;
      starColors[i * 3 + 1] = c.g;
      starColors[i * 3 + 2] = c.b;
    }

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
    starGeo.setAttribute("aSize", new THREE.BufferAttribute(starSizes, 1));
    starGeo.setAttribute("aSpeed", new THREE.BufferAttribute(starSpeeds, 1));
    starGeo.setAttribute("aColor", new THREE.BufferAttribute(starColors, 3));
    starGeo.setAttribute("aBright", new THREE.BufferAttribute(starBright, 1));

    const starUniforms = {
      uTime: { value: 0 },
      uWarp: { value: 0 },
      uPixelRatio: { value: pixelRatio },
    };

    const starMat = new THREE.ShaderMaterial({
      vertexShader: STAR_VERTEX_SHADER,
      fragmentShader: STAR_FRAGMENT_SHADER,
      uniforms: starUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const starPoints = new THREE.Points(starGeo, starMat);
    scene.add(starPoints);

    // 2B. Monumental "NAYAK" Typography Plane behind the character (z = -1.6)
    const textCanvas = document.createElement("canvas");
    textCanvas.width = 2048;
    textCanvas.height = 512;
    const tCtx = textCanvas.getContext("2d");
    if (tCtx) {
      tCtx.clearRect(0, 0, textCanvas.width, textCanvas.height);
      tCtx.font = "900 250px system-ui, -apple-system, 'Segoe UI', sans-serif";
      tCtx.textAlign = "center";
      tCtx.textBaseline = "middle";

      const grad = tCtx.createLinearGradient(250, 0, 1798, 0);
      grad.addColorStop(0, "rgba(56, 189, 248, 0.95)");
      grad.addColorStop(0.5, "rgba(224, 242, 254, 0.98)");
      grad.addColorStop(1, "rgba(192, 132, 252, 0.95)");

      tCtx.shadowColor = "rgba(56, 189, 248, 0.55)";
      tCtx.shadowBlur = 32;
      tCtx.fillStyle = grad;

      // Wide-tracked "N A Y A K"
      const letters = ["N", "A", "Y", "A", "K"];
      const spacing = 310;
      const startX = textCanvas.width / 2 - ((letters.length - 1) * spacing) / 2;
      letters.forEach((ch, idx) => {
        tCtx.fillText(ch, startX + idx * spacing, textCanvas.height / 2);
      });
    }

    const nayakTexture = new THREE.CanvasTexture(textCanvas);
    nayakTexture.colorSpace = THREE.SRGBColorSpace;
    nayakTexture.minFilter = THREE.LinearFilter;
    nayakTexture.magFilter = THREE.LinearFilter;

    const nayakUniforms = {
      uTexture: { value: nayakTexture },
      uTime: { value: 0 },
      uExplode: { value: 0 },
    };

    const nayakGeo = new THREE.PlaneGeometry(11.8, 2.95);
    const nayakMat = new THREE.ShaderMaterial({
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D uTexture;
        uniform float uTime;
        uniform float uExplode;
        varying vec2 vUv;

        void main() {
          vec4 tex = texture2D(uTexture, vUv);
          if (tex.a < 0.01) discard;

          // Cleanly occlude behind the center head/sunglasses/torso silhouette
          float centerBlock = smoothstep(0.09, 0.19, abs(vUv.x - 0.5));

          // Smooth slow blinking / breathing pulse
          float blink = 0.14 + 0.42 * pow(0.5 + 0.5 * sin(uTime * 1.15), 1.6);
          float explodeFade = 1.0 - smoothstep(0.0, 0.35, uExplode);

          gl_FragColor = vec4(tex.rgb, tex.a * centerBlock * blink * explodeFade);
        }
      `,
      uniforms: nayakUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const nayakMesh = new THREE.Mesh(nayakGeo, nayakMat);
    nayakMesh.position.set(0, 0.18, -1.6);
    scene.add(nayakMesh);

    // 3. Ambient Floating Blue & Purple Particles + Subtle Trails (multi-depth)
    const ambientParticleCount = isMobile ? 90 : 300;
    const trailSegments = isMobile ? 3 : 5;
    const totalAmbientNodes = ambientParticleCount * trailSegments;

    const ambPositions = new Float32Array(totalAmbientNodes * 3);
    const ambSizes = new Float32Array(totalAmbientNodes);
    const ambSpeeds = new Float32Array(totalAmbientNodes);
    const ambPhases = new Float32Array(totalAmbientNodes);
    const ambTrails = new Float32Array(totalAmbientNodes);
    const ambColors = new Float32Array(totalAmbientNodes * 3);

    const blueColorA = new THREE.Color("#22d3ee");
    const blueColorB = new THREE.Color("#38bdf8");
    const purpleColorA = new THREE.Color("#a855f7");
    const purpleColorB = new THREE.Color("#c084fc");

    for (let i = 0; i < ambientParticleCount; i++) {
      // Distribute around the character silhouette and across foreground/background depth
      const sideBias = Math.random();
      const bx = (sideBias - 0.5) * 9.2;
      const by = (Math.random() - 0.5) * 4.8;
      // Place particles both behind (-2.0..-0.2) and in front (+0.3..+1.9) of portrait
      const bz =
        Math.random() > 0.45
          ? 0.35 + Math.random() * 1.65
          : -0.25 - Math.random() * 1.85;

      const speed = 0.45 + Math.random() * 0.95;
      const phase = Math.random() * Math.PI * 2;
      const size = 0.8 + Math.random() * 1.8;

      // Match blue-left / purple-right cosmic rim lighting with natural overlap
      const isRightSide = bx > 0.15 || (bx > -0.6 && Math.random() > 0.55);
      const col = isRightSide
        ? Math.random() > 0.5
          ? purpleColorA
          : purpleColorB
        : Math.random() > 0.5
          ? blueColorA
          : blueColorB;

      for (let t = 0; t < trailSegments; t++) {
        const idx = i * trailSegments + t;
        ambPositions[idx * 3] = bx;
        ambPositions[idx * 3 + 1] = by;
        ambPositions[idx * 3 + 2] = bz;
        ambSizes[idx] = size;
        ambSpeeds[idx] = speed;
        ambPhases[idx] = phase;
        ambTrails[idx] = t / (trailSegments - 1);
        ambColors[idx * 3] = col.r;
        ambColors[idx * 3 + 1] = col.g;
        ambColors[idx * 3 + 2] = col.b;
      }
    }

    const ambGeo = new THREE.BufferGeometry();
    ambGeo.setAttribute("position", new THREE.BufferAttribute(ambPositions, 3));
    ambGeo.setAttribute("aSize", new THREE.BufferAttribute(ambSizes, 1));
    ambGeo.setAttribute("aSpeed", new THREE.BufferAttribute(ambSpeeds, 1));
    ambGeo.setAttribute("aPhase", new THREE.BufferAttribute(ambPhases, 1));
    ambGeo.setAttribute("aTrailOffset", new THREE.BufferAttribute(ambTrails, 1));
    ambGeo.setAttribute("aColor", new THREE.BufferAttribute(ambColors, 3));

    const ambUniforms = {
      uTime: { value: 0 },
      uExplode: { value: 0 },
      uPixelRatio: { value: pixelRatio },
    };

    const ambMat = new THREE.ShaderMaterial({
      vertexShader: AMBIENT_PARTICLE_VERTEX_SHADER,
      fragmentShader: AMBIENT_PARTICLE_FRAGMENT_SHADER,
      uniforms: ambUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const ambientPoints = new THREE.Points(ambGeo, ambMat);
    scene.add(ambientPoints);

    // 4. Character Group (Exact Option 2 Image + Layered 2.5D + Verlet Hair + Spark Burst)
    const characterGroup = new THREE.Group();
    scene.add(characterGroup);

    const worldW = 8.4;
    const worldH = worldW * (9 / 16);

    const hologramUniforms = {
      uTexture: { value: null as THREE.Texture | null },
      uTime: { value: 0 },
      uExplode: { value: 0 },
    };

    const hologramGeo = new THREE.PlaneGeometry(worldW, worldH, 1, 1);
    const hologramMat = new THREE.ShaderMaterial({
      vertexShader: HOLOGRAM_VERTEX_SHADER,
      fragmentShader: HOLOGRAM_FRAGMENT_SHADER,
      uniforms: hologramUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });
    const hologramMesh = new THREE.Mesh(hologramGeo, hologramMat);
    hologramMesh.visible = false;
    characterGroup.add(hologramMesh);

    // Click-to-vanish Spark Layer (preserves existing click dispersion)
    let portraitPoints: THREE.Points | null = null;
    let portraitGeo: THREE.BufferGeometry | null = null;
    let portraitMat: THREE.ShaderMaterial | null = null;

    const portraitUniforms = {
      uTime: { value: 0 },
      uExplode: { value: 0 },
      uPixelRatio: { value: pixelRatio },
    };

    const textureLoader = new THREE.TextureLoader();
    textureLoader.load("/images/hero-portrait.jpg", (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.magFilter = THREE.LinearFilter;
      hologramUniforms.uTexture.value = texture;
      hologramMesh.visible = true;
    });

    const img = new Image();
    img.src = "/images/hero-portrait.jpg";
    img.crossOrigin = "anonymous";

    img.onload = () => {
      const sampleW = isMobile ? 190 : 380;
      const sampleH = isMobile ? 107 : 214;
      const canvas = document.createElement("canvas");
      canvas.width = sampleW;
      canvas.height = sampleH;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.drawImage(img, 0, 0, sampleW, sampleH);
      const { data } = ctx.getImageData(0, 0, sampleW, sampleH);

      const positions: number[] = [];
      const colors: number[] = [];
      const sizes: number[] = [];
      const lumas: number[] = [];
      const uvs: number[] = [];
      const burstDirs: number[] = [];
      const seeds: number[] = [];

      for (let y = 0; y < sampleH; y++) {
        for (let x = 0; x < sampleW; x++) {
          const idx = (y * sampleW + x) * 4;
          const r = data[idx] / 255;
          const g = data[idx + 1] / 255;
          const b = data[idx + 2] / 255;
          const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;

          if (luma < 0.048) continue;

          const u = Math.min(
            1,
            Math.max(0, (x + (Math.random() - 0.5) * 1.8) / (sampleW - 1))
          );
          const v = Math.min(
            1,
            Math.max(0, 1.0 - (y + (Math.random() - 0.5) * 1.8) / (sampleH - 1))
          );

          const px = (u - 0.5) * worldW;
          const py = (v - 0.5) * worldH;
          const pz = 0.05 + luma * 0.2 + (Math.random() - 0.5) * 0.08;

          positions.push(px, py, pz);
          colors.push(r, g, b);
          sizes.push(0.9 + Math.random() * 1.5);
          lumas.push(luma);
          uvs.push(u, v);

          const angle = Math.atan2(py, px) + (Math.random() - 0.5) * 1.4;
          const elevation = (Math.random() - 0.35) * 1.2;
          burstDirs.push(
            Math.cos(angle) * (0.6 + Math.random() * 0.9),
            Math.sin(angle) * (0.6 + Math.random() * 0.9) + elevation * 0.35,
            0.35 + Math.random() * 1.2
          );
          seeds.push(Math.random());
        }
      }

      portraitGeo = new THREE.BufferGeometry();
      portraitGeo.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(positions, 3)
      );
      portraitGeo.setAttribute(
        "aColor",
        new THREE.Float32BufferAttribute(colors, 3)
      );
      portraitGeo.setAttribute(
        "aSize",
        new THREE.Float32BufferAttribute(sizes, 1)
      );
      portraitGeo.setAttribute(
        "aLuma",
        new THREE.Float32BufferAttribute(lumas, 1)
      );
      portraitGeo.setAttribute("aUv", new THREE.Float32BufferAttribute(uvs, 2));
      portraitGeo.setAttribute(
        "aBurstDir",
        new THREE.Float32BufferAttribute(burstDirs, 3)
      );
      portraitGeo.setAttribute(
        "aSeed",
        new THREE.Float32BufferAttribute(seeds, 1)
      );

      portraitMat = new THREE.ShaderMaterial({
        vertexShader: PORTRAIT_SPARK_VERTEX_SHADER,
        fragmentShader: PORTRAIT_SPARK_FRAGMENT_SHADER,
        uniforms: portraitUniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });

      portraitPoints = new THREE.Points(portraitGeo, portraitMat);
      characterGroup.add(portraitPoints);

      gsap.fromTo(
        characterGroup.scale,
        { x: 0.95, y: 0.95, z: 0.95 },
        { x: 1, y: 1, z: 1, duration: 1.4, ease: "power3.out" }
      );
      setIsLoaded(true);
    };

    const targetMouse = new THREE.Vector2(0, 0);
    const currentMouse = new THREE.Vector2(0, 0);

    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      targetMouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      targetMouse.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    };

    window.addEventListener("pointermove", handlePointerMove);

    triggerExplosionRef.current = () => {
      if (triggeredRef.current) return;
      triggeredRef.current = true;
      setIsExploding(true);

      const tl = gsap.timeline({
        onComplete: () => {
          onComplete();
        },
      });

      tl.to(
        [
          portraitUniforms.uExplode,
          hologramUniforms.uExplode,
          ambUniforms.uExplode,
          nayakUniforms.uExplode,
        ],
        {
          value: 1,
          duration: 1.75,
          ease: "power1.inOut",
        },
        0
      )
        .to(
          camera.position,
          {
            x: 0,
            y: 0,
            z: 2.35,
            duration: 1.65,
            ease: "power2.inOut",
          },
          0
        )
        .to(
          starUniforms.uWarp,
          {
            value: 1.35,
            duration: 1.0,
            ease: "power2.inOut",
          },
          0
        )
        .to(
          starUniforms.uWarp,
          {
            value: 0.1,
            duration: 0.6,
            ease: "power2.out",
          },
          1.0
        );

      if (bloomPass) {
        tl.to(
          bloomPass,
          {
            strength: 0.46,
            duration: 0.5,
            ease: "power2.out",
          },
          0
        ).to(
          bloomPass,
          {
            strength: 0.22,
            duration: 0.95,
            ease: "power2.inOut",
          },
          0.55
        );
      }
    };

    const clock = new THREE.Clock();
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      currentMouse.lerp(targetMouse, 0.045);

      starUniforms.uTime.value = elapsed;
      nebulaUniforms.uTime.value = elapsed;
      nebulaUniforms.uMouse.value.copy(currentMouse);
      ambUniforms.uTime.value = elapsed;
      portraitUniforms.uTime.value = elapsed;
      nayakUniforms.uTime.value = elapsed;
      hologramUniforms.uTime.value = elapsed;

      if (!triggeredRef.current) {
        camera.position.x = currentMouse.x * 0.10;
        camera.position.y = currentMouse.y * 0.06;
        camera.lookAt(0, 0, 0);
      }

      if (composer) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }
    };

    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      const pr = Math.min(window.devicePixelRatio, isMobile ? 1.25 : 2);
      renderer.setPixelRatio(pr);
      if (composer && bloomPass) {
        composer.setSize(w, h);
        bloomPass.resolution.set(w, h);
        composer.setPixelRatio(pr);
      }
      starUniforms.uPixelRatio.value = pr;
      ambUniforms.uPixelRatio.value = pr;
      portraitUniforms.uPixelRatio.value = pr;
    };

    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("resize", handleResize);
      starGeo.dispose();
      starMat.dispose();
      nayakGeo.dispose();
      nayakMat.dispose();
      nayakTexture.dispose();
      nebulaGeo.dispose();
      nebulaMat.dispose();
      ambGeo.dispose();
      ambMat.dispose();
      hologramGeo.dispose();
      hologramMat.dispose();
      hologramUniforms.uTexture.value?.dispose();
      portraitGeo?.dispose();
      portraitMat?.dispose();
      composer?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [onComplete]);

  const handleClick = () => {
    if (!isLoaded || isEntered) return;
    triggerExplosionRef.current?.();
  };

  return (
    <div
      onClick={handleClick}
      className={`fixed inset-0 z-30 transition-opacity duration-700 ${
        isEntered ? "pointer-events-none opacity-0" : "cursor-pointer opacity-100"
      }`}
    >
      <div ref={containerRef} className="h-full w-full" />

      {isLoaded && !isExploding && !isEntered && (
        <div className="pointer-events-none absolute inset-x-0 bottom-10 flex flex-col items-center gap-2">
          <div className="flex items-center gap-2.5 rounded-full border border-cyan-400/25 bg-slate-950/50 px-5 py-2 backdrop-blur-md">
            <span className="h-2 w-2 animate-pulse rounded-full bg-cyan-400 shadow-[0_0_12px_#22d3ee]" />
            <span className="font-mono text-xs tracking-[0.28em] text-cyan-100/90 uppercase">
              Click Anywhere To Enter
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
