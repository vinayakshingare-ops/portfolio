"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { STLLoader } from "three/examples/jsm/loaders/STLLoader.js";

interface SmartLCATerrainMapProps {
  scrollProgress?: number;
}

const TERRAIN_VS = `
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying float vHeightNorm;

  uniform float uMinY;
  uniform float uMaxY;

  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    vNormal = normalize(normalMatrix * normal);
    vHeightNorm = clamp((position.y - uMinY) / max(0.0001, uMaxY - uMinY), 0.0, 1.0);

    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const TERRAIN_FS = `
  uniform float uTime;
  uniform float uMinX;
  uniform float uMaxX;

  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying float vHeightNorm;

  void main() {
    // Directional satellite sun lighting
    vec3 lightDir = normalize(vec3(0.55, 0.85, 0.45));
    float diff = max(dot(normalize(vNormal), lightDir), 0.0);
    float ambient = 0.34;
    float light = ambient + diff * 0.78;

    // SmartLCA Satellite NDVI & Mining Elevation Palette
    vec3 basin = vec3(0.04, 0.14, 0.28);      // Deep water / low basin
    vec3 ndviLow = vec3(0.03, 0.42, 0.32);    // Dense forest / vegetation
    vec3 ndviHigh = vec3(0.16, 0.78, 0.52);   // Healthy NDVI canopy
    vec3 mineZone = vec3(0.92, 0.62, 0.14);   // Mining / exposed mineral ridge
    vec3 peakIce = vec3(0.72, 0.92, 1.0);     // High elevation crest

    vec3 col = basin;
    col = mix(col, ndviLow, smoothstep(0.02, 0.16, vHeightNorm));
    col = mix(col, ndviHigh, smoothstep(0.16, 0.42, vHeightNorm));
    col = mix(col, mineZone, smoothstep(0.45, 0.72, vHeightNorm));
    col = mix(col, peakIce, smoothstep(0.78, 0.96, vHeightNorm));

    // Topographic contour lines for GIS / satellite precision
    float contour = abs(fract(vHeightNorm * 18.0) - 0.5);
    float contourLine = 1.0 - smoothstep(0.02, 0.07, contour);
    col = mix(col, vec3(0.35, 0.95, 0.85), contourLine * 0.22);

    // Animated Satellite NDVI Laser Scan Sweep across X
    float scanCycle = fract(uTime * 0.18);
    float scanX = mix(uMinX - 0.5, uMaxX + 0.5, scanCycle);
    float scanBand = exp(-pow((vWorldPos.x - scanX) * 4.5, 2.0));
    col += vec3(0.18, 0.92, 0.98) * scanBand * 0.65;

    // Subtle rim glow
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float fresnel = pow(1.0 - max(dot(normalize(vNormal), viewDir), 0.0), 3.0);
    col += vec3(0.15, 0.75, 0.95) * fresnel * 0.28;

    gl_FragColor = vec4(col * light, 1.0);
  }
`;

export default function SmartLCATerrainMap({
  scrollProgress = 0,
}: SmartLCATerrainMapProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef(scrollProgress);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    scrollRef.current = scrollProgress;
  }, [scrollProgress]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 360;
    const height = container.clientHeight || 300;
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
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 60);
    camera.position.set(0, 2.55, 4.35);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isMobile,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.25 : 2));
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const mapGroup = new THREE.Group();
    scene.add(mapGroup);

    // Base holographic radar ring under the 3D terrain
    const radarGeo = new THREE.RingGeometry(1.75, 1.79, 96);
    const radarMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
    });
    const radarRing = new THREE.Mesh(radarGeo, radarMat);
    radarRing.rotation.x = -Math.PI / 2;
    radarRing.position.y = -0.38;
    mapGroup.add(radarRing);

    // Orbiting satellite beacon ring
    const satRingGeo = new THREE.TorusGeometry(1.92, 0.01, 12, 100);
    const satRingMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.45,
    });
    const satRing = new THREE.Mesh(satRingGeo, satRingMat);
    satRing.rotation.x = Math.PI * 0.42;
    satRing.position.y = 0.25;
    mapGroup.add(satRing);

    const satNodeGeo = new THREE.SphereGeometry(0.045, 16, 16);
    const satNodeMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc });
    const satNode = new THREE.Mesh(satNodeGeo, satNodeMat);
    satNode.position.set(1.92, 0, 0);
    satRing.add(satNode);

    // SmartLCA Telemetry Beacons (Recycling Hubs, NDVI Sensors, Mining Zones)
    const beaconData = [
      { pos: [-0.55, 0.28, 0.35], color: 0x34d399 }, // NDVI Sensor
      { pos: [0.48, 0.36, -0.25], color: 0xfbbf24 }, // Mining Footprint
      { pos: [0.15, 0.24, 0.58], color: 0x38bdf8 },  // OSM Recycling Hub
      { pos: [-0.32, 0.32, -0.48], color: 0x34d399 }, // Vegetation Cluster
    ];
    const beaconMeshes: THREE.Mesh[] = [];
    const beaconGeo = new THREE.SphereGeometry(0.04, 16, 16);
    const pulseRingGeo = new THREE.RingGeometry(0.055, 0.08, 24);

    beaconData.forEach((b) => {
      const mat = new THREE.MeshBasicMaterial({ color: b.color });
      const dot = new THREE.Mesh(beaconGeo, mat);
      dot.position.set(b.pos[0], b.pos[1], b.pos[2]);

      const pMat = new THREE.MeshBasicMaterial({
        color: b.color,
        transparent: true,
        opacity: 0.7,
        side: THREE.DoubleSide,
      });
      const ring = new THREE.Mesh(pulseRingGeo, pMat);
      ring.rotation.x = -Math.PI / 2;
      dot.add(ring);

      mapGroup.add(dot);
      beaconMeshes.push(dot);
    });

    const terrainUniforms = {
      uTime: { value: 0 },
      uMinY: { value: -0.3 },
      uMaxY: { value: 0.5 },
      uMinX: { value: -1.6 },
      uMaxX: { value: 1.6 },
    };

    let terrainMesh: THREE.Mesh | null = null;
    let terrainGeo: THREE.BufferGeometry | null = null;
    let terrainMat: THREE.ShaderMaterial | null = null;

    const loader = new STLLoader();
    loader.load("/models/France_GameMap.stl", (geometry) => {
      // Orient STL Z-up terrain to Y-up
      geometry.rotateX(-Math.PI / 2);
      geometry.computeBoundingBox();

      const box = geometry.boundingBox!;
      const size = new THREE.Vector3();
      box.getSize(size);
      const center = new THREE.Vector3();
      box.getCenter(center);

      // Center & normalize scale to ~3.2 units wide
      geometry.translate(-center.x, -center.y, -center.z);
      const maxHorizontal = Math.max(size.x, size.z) || 1;
      const scale = 3.15 / maxHorizontal;
      geometry.scale(scale, scale * 1.15, scale);

      geometry.computeBoundingBox();
      geometry.computeVertexNormals();

      const normBox = geometry.boundingBox!;
      terrainUniforms.uMinY.value = normBox.min.y;
      terrainUniforms.uMaxY.value = normBox.max.y;
      terrainUniforms.uMinX.value = normBox.min.x;
      terrainUniforms.uMaxX.value = normBox.max.x;

      terrainGeo = geometry;
      terrainMat = new THREE.ShaderMaterial({
        vertexShader: TERRAIN_VS,
        fragmentShader: TERRAIN_FS,
        uniforms: terrainUniforms,
      });

      terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
      mapGroup.add(terrainMesh);
      setIsLoaded(true);
    });

    // Interactive drag + pointer parallax
    let isDragging = false;
    let prevPointerX = 0;
    let dragRotationOffset = 0;
    let targetTiltX = 0;

    const handlePointerDown = (e: PointerEvent) => {
      isDragging = true;
      prevPointerX = e.clientX;
    };
    const handlePointerUp = () => {
      isDragging = false;
    };
    const handlePointerMove = (e: PointerEvent) => {
      if (isDragging) {
        dragRotationOffset += (e.clientX - prevPointerX) * 0.008;
        prevPointerX = e.clientX;
      }
      targetTiltX = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 0.25;
    };

    const domEl = renderer.domElement;
    domEl.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointermove", handlePointerMove, { passive: true });

    const clock = new THREE.Clock();
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (!isVisible) return;
      const t = clock.getElapsedTime();

      terrainUniforms.uTime.value = t;

      const scrollAngle = scrollRef.current * Math.PI * 1.5;
      const targetRotY = scrollAngle + t * 0.18 + dragRotationOffset;
      mapGroup.rotation.y += (targetRotY - mapGroup.rotation.y) * 0.08;
      mapGroup.rotation.x += (targetTiltX - mapGroup.rotation.x) * 0.06;

      satRing.rotation.z = t * 0.45;
      beaconMeshes.forEach((dot, idx) => {
        const s = 1 + Math.sin(t * 3.0 + idx * 1.4) * 0.25;
        dot.children[0]?.scale.set(s, s, s);
      });

      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 360;
      const h = container.clientHeight || 300;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      domEl.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("resize", handleResize);
      radarGeo.dispose();
      radarMat.dispose();
      satRingGeo.dispose();
      satRingMat.dispose();
      satNodeGeo.dispose();
      satNodeMat.dispose();
      beaconGeo.dispose();
      pulseRingGeo.dispose();
      terrainGeo?.dispose();
      terrainMat?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative w-full">
      <div
        ref={mountRef}
        className="h-64 w-full touch-none cursor-grab active:cursor-grabbing sm:h-72"
        aria-label="Interactive SmartLCA 3D Satellite NDVI & Mining Terrain Map"
      />

      {!isLoaded && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className="font-mono text-xs tracking-widest text-emerald-300/80 uppercase">
            Loading 3D Terrain Map...
          </span>
        </div>
      )}

      {/* SmartLCA Telemetry Legend */}
      <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-950/50 px-2.5 py-0.5 font-mono text-[10px] text-emerald-300">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          NDVI Vegetation
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/25 bg-amber-950/50 px-2.5 py-0.5 font-mono text-[10px] text-amber-300">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
          Mining Ridge
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/25 bg-cyan-950/50 px-2.5 py-0.5 font-mono text-[10px] text-cyan-300">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-cyan-400" />
          OSM Recycling Hub
        </span>
      </div>
    </div>
  );
}
