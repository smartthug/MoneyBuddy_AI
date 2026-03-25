"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

export type RoadmapStep = {
  title: string;
  icon: string;
  microcopy: string;
};

export default function Roadmap3D({ steps = [] }: { steps?: RoadmapStep[] }) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const activeRef = useRef(0);
  const safeSteps = useMemo(
    () => (steps.length >= 2 ? steps : [{ title: "Step 1", icon: "•", microcopy: "" }, ...steps]),
    [steps],
  );

  useEffect(() => {
    if (!mountRef.current) return;

    const container = mountRef.current;
    const width = container.clientWidth;
    const height = 260;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 100);
    camera.position.z = 7;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const primary = "#982598";
    const accent = "#E491C9";
    const text = "#F1E9E9";

    const ambient = new THREE.AmbientLight(text, 0.65);
    const directional = new THREE.DirectionalLight(primary, 1.0);
    directional.position.set(3, 2, 6);
    scene.add(ambient, directional);

    // Nodes along a line (slight 3D offset for depth).
    const nodePositions: Array<[number, number, number]> = safeSteps.map((_, idx) => {
      const t = safeSteps.length === 1 ? 0 : idx / (safeSteps.length - 1);
      const x = -3 + t * 6;
      const y = 0.1 + Math.sin(t * Math.PI) * 0.25;
      const z = -0.25 + Math.cos(t * Math.PI) * 0.15;
      return [x, y, z];
    });

    const nodeGeometry = new THREE.SphereGeometry(0.28, 24, 24);

    const nodes = nodePositions.map((pos) => {
      const mesh = new THREE.Mesh(
        nodeGeometry,
        new THREE.MeshStandardMaterial({ color: primary, roughness: 0.25, metalness: 0.25, emissive: primary, emissiveIntensity: 0.25 }),
      );
      mesh.position.set(pos[0], pos[1], pos[2]);
      scene.add(mesh);
      return mesh;
    });

    // Connecting line.
    const linePositions = new Float32Array(nodePositions.flat());
    const lineGeometry = new THREE.BufferGeometry();
    lineGeometry.setAttribute("position", new THREE.BufferAttribute(linePositions, 3));
    const lineMaterial = new THREE.LineBasicMaterial({ color: primary, transparent: true, opacity: 0.7 });
    const line = new THREE.Line(lineGeometry, lineMaterial);
    scene.add(line);

    // Ambient particles around the line.
    const particleCount = 140;
    const particlePositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i += 1) {
      const t = i / particleCount;
      const x = -3 + t * 6 + (Math.random() - 0.5) * 0.35;
      const y = (Math.random() - 0.5) * 1.2;
      const z = (Math.random() - 0.5) * 1.4;
      particlePositions[i * 3] = x;
      particlePositions[i * 3 + 1] = y;
      particlePositions[i * 3 + 2] = z;
    }
    const particles = new THREE.Points(
      new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(particlePositions, 3)),
      new THREE.PointsMaterial({ color: accent, size: 0.03, transparent: true, opacity: 0.65 }),
    );
    scene.add(particles);

    let raf = 0;
    const animate = (time: number) => {
      raf = requestAnimationFrame(animate);

      const step = Math.floor((time / 1400) % safeSteps.length);

      if (step !== activeRef.current) {
        activeRef.current = step;
        setActiveIdx(step);
      }

      // Subtle motion.
      nodes.forEach((n, idx) => {
        n.rotation.y += 0.002 + idx * 0.0006;
        const isActive = idx === step;
        const targetScale = isActive ? 1.35 : 1.0;
        n.scale.setScalar(targetScale);

        const mat = n.material as THREE.MeshStandardMaterial;
        mat.emissive = isActive ? new THREE.Color(accent) : new THREE.Color(primary);
        mat.emissiveIntensity = isActive ? 0.7 : 0.25;
      });

      particles.rotation.y += 0.0008;
      lineMaterial.opacity = 0.55 + (step % 2) * 0.15;

      renderer.render(scene, camera);
    };

    raf = requestAnimationFrame(animate);

    const onResize = () => {
      if (!mountRef.current) return;
      const w = mountRef.current.clientWidth;
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);

      nodes.forEach((n) => {
        const m = n.material as THREE.Material;
        m.dispose();
        scene.remove(n);
      });
      nodeGeometry.dispose();
      lineGeometry.dispose();
      lineMaterial.dispose();
      particles.geometry.dispose();
      (particles.material as THREE.Material).dispose();
      renderer.dispose();

      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    };
  }, [safeSteps]);

  return (
    <div className="relative w-full">
      <div ref={mountRef} className="mx-auto h-[260px] w-full max-w-3xl" />
      <div className="pointer-events-none absolute inset-0 mx-auto grid h-[260px] w-full max-w-3xl grid-cols-4 items-end px-6 pb-6">
        {safeSteps.map((s, idx) => (
          <div key={s.title} className="text-center">
            <div className="flex items-center justify-center gap-2">
              <span className={`text-lg ${idx === activeIdx ? "text-[#E491C9]" : "text-[#F1E9E9]/80"}`}>{s.icon}</span>
              <p className={`text-xs font-semibold ${idx === activeIdx ? "text-[#E491C9]" : "text-[#F1E9E9]/80"}`}>
                {s.title}
              </p>
            </div>
            <p className={`mt-1 text-[11px] leading-4 ${idx === activeIdx ? "text-[#F1E9E9]" : "text-[#F1E9E9]/60"}`}>
              {s.microcopy}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

