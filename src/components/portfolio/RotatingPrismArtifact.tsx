"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

interface RotatingPrismArtifactProps {
  scrollProgress?: number;
}

export default function RotatingPrismArtifact({
  scrollProgress = 0,
}: RotatingPrismArtifactProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef(scrollProgress);

  useEffect(() => {
    scrollRef.current = scrollProgress;
  }, [scrollProgress]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 320;
    const height = container.clientHeight || 320;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 50);
    camera.position.set(0, 0, 5.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    // Lighting for cosmic cyan & violet glassmorphic 3D prism
    const ambient = new THREE.AmbientLight(0xffffff, 0.9);
    scene.add(ambient);

    const cyanLight = new THREE.PointLight(0x38bdf8, 18, 18);
    cyanLight.position.set(3.2, 2.8, 3.5);
    scene.add(cyanLight);

    const violetLight = new THREE.PointLight(0xa855f7, 16, 18);
    violetLight.position.set(-3.2, -2.0, 2.8);
    scene.add(violetLight);

    const artifactGroup = new THREE.Group();
    scene.add(artifactGroup);

    // Outer glassmorphic crystal prism for Deep Space Theme
    const outerGeo = new THREE.OctahedronGeometry(1.35, 0);
    const outerMat = new THREE.MeshPhysicalMaterial({
      color: 0xe2e8f0,
      metalness: 0.15,
      roughness: 0.08,
      transmission: 0.72,
      transparent: true,
      opacity: 0.85,
      ior: 1.5,
      reflectivity: 0.9,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    });
    const outerMesh = new THREE.Mesh(outerGeo, outerMat);
    artifactGroup.add(outerMesh);

    // Cyan inner core wireframe
    const innerGeo = new THREE.IcosahedronGeometry(0.78, 0);
    const innerMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.55,
      metalness: 0.92,
      roughness: 0.2,
      wireframe: true,
    });
    const innerMesh = new THREE.Mesh(innerGeo, innerMat);
    artifactGroup.add(innerMesh);

    // Orbital violet-cyan ring
    const ringGeo = new THREE.TorusGeometry(1.92, 0.018, 16, 100);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xc084fc,
      emissive: 0x9333ea,
      emissiveIntensity: 0.45,
      metalness: 0.9,
      roughness: 0.15,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = Math.PI * 0.36;
    artifactGroup.add(ringMesh);

    let pointerX = 0;
    let pointerY = 0;
    const handlePointerMove = (e: PointerEvent) => {
      pointerX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      pointerY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    };
    window.addEventListener("pointermove", handlePointerMove, { passive: true });

    const clock = new THREE.Clock();
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      // 360° scroll-driven rotation + subtle ambient spin & cursor tilt
      const scrollAngle = scrollRef.current * Math.PI * 2;
      artifactGroup.rotation.y +=
        (scrollAngle + t * 0.32 + pointerX * 0.35 - artifactGroup.rotation.y) *
        0.08;
      artifactGroup.rotation.x +=
        (pointerY * 0.25 + Math.sin(t * 0.6) * 0.14 - artifactGroup.rotation.x) *
        0.08;
      artifactGroup.position.y = Math.sin(t * 1.1) * 0.1;

      innerMesh.rotation.y = -t * 0.55;
      ringMesh.rotation.z = t * 0.22;

      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 320;
      const h = container.clientHeight || 320;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("resize", handleResize);
      outerGeo.dispose();
      outerMat.dispose();
      innerGeo.dispose();
      innerMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="h-64 w-64 sm:h-80 sm:w-80 mx-auto pointer-events-none"
      aria-hidden="true"
    />
  );
}
