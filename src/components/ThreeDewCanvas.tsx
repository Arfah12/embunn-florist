"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

/**
 * Lightweight, dreamy Three.js ambient morning dew & floating pastel petals layer.
 * Purely decorative, gracefully handles low-power devices and cleans up on unmount.
 */
export function ThreeDewCanvas() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "low-power",
      });
    } catch {
      return;
    }

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 500;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.z = 12;

    // Soft sunlit lighting
    const ambientLight = new THREE.AmbientLight(0xfff7f2, 1.3);
    scene.add(ambientLight);
    const keyLight = new THREE.DirectionalLight(0xffdfe8, 1.4);
    keyLight.position.set(5, 8, 6);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0xd9eee3, 1.0);
    rimLight.position.set(-6, -4, 4);
    scene.add(rimLight);

    const group = new THREE.Group();
    scene.add(group);

    // Floating crystalline morning dew spheres
    const dewGeom = new THREE.SphereGeometry(0.32, 24, 24);
    const dewMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.08,
      metalness: 0.0,
      transmission: 0.85,
      transparent: true,
      opacity: 0.65,
      ior: 1.33,
      reflectivity: 0.9,
    });

    // Soft pastel petals (flattened smooth discs)
    const petalGeom = new THREE.SphereGeometry(0.38, 16, 12);
    petalGeom.scale(1.2, 0.72, 0.18);

    const petalColors = [0xf7c5d2, 0xfce7dc, 0xd8e8df, 0xf2d9b8];
    const petalMats = petalColors.map(
      (hex) =>
        new THREE.MeshStandardMaterial({
          color: hex,
          roughness: 0.45,
          metalness: 0.05,
          transparent: true,
          opacity: 0.78,
        })
    );

    interface FloatItem {
      mesh: THREE.Mesh;
      baseY: number;
      baseX: number;
      speed: number;
      phase: number;
      rotSpeed: number;
    }

    const items: FloatItem[] = [];
    const totalCount = 26;

    for (let i = 0; i < totalCount; i++) {
      const isDew = i % 3 === 0;
      const mesh = new THREE.Mesh(
        isDew ? dewGeom : petalGeom,
        isDew ? dewMat : petalMats[i % petalMats.length]
      );
      const spreadX = (Math.random() - 0.5) * 18;
      const spreadY = (Math.random() - 0.5) * 9;
      const spreadZ = (Math.random() - 0.5) * 6 - 1;
      const scale = isDew
        ? 0.45 + Math.random() * 0.9
        : 0.55 + Math.random() * 0.75;

      mesh.position.set(spreadX, spreadY, spreadZ);
      mesh.scale.setScalar(scale);
      mesh.rotation.set(
        Math.random() * Math.PI,
        Math.random() * Math.PI,
        Math.random() * Math.PI
      );
      group.add(mesh);

      items.push({
        mesh,
        baseX: spreadX,
        baseY: spreadY,
        speed: 0.4 + Math.random() * 0.7,
        phase: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.012,
      });
    }

    let pointerX = 0;
    let pointerY = 0;
    const onPointerMove = (e: PointerEvent) => {
      pointerX = (e.clientX / window.innerWidth - 0.5) * 2;
      pointerY = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    const onResize = () => {
      if (!container || !renderer) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 500;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      group.rotation.y += (pointerX * 0.16 - group.rotation.y) * 0.03;
      group.rotation.x += (pointerY * 0.1 - group.rotation.x) * 0.03;

      for (const item of items) {
        item.mesh.position.y =
          item.baseY + Math.sin(t * item.speed + item.phase) * 0.45;
        item.mesh.position.x =
          item.baseX + Math.cos(t * item.speed * 0.7 + item.phase) * 0.25;
        item.mesh.rotation.x += item.rotSpeed;
        item.mesh.rotation.y += item.rotSpeed * 1.2;
      }

      renderer?.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", onResize);
      dewGeom.dispose();
      dewMat.dispose();
      petalGeom.dispose();
      petalMats.forEach((m) => m.dispose());
      renderer?.dispose();
      if (renderer?.domElement && renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden opacity-90"
    />
  );
}
