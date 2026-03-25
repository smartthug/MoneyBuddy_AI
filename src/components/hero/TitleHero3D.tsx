"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

export default function TitleHero3D() {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!mountRef.current) return;

    const container = mountRef.current;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(55, container.clientWidth / 260, 0.1, 100);
    camera.position.z = 5;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, 260);
    container.appendChild(renderer.domElement);

    const geometry = new THREE.IcosahedronGeometry(1.1, 1);
    const material = new THREE.MeshStandardMaterial({
      color: "#982598",
      roughness: 0.3,
      metalness: 0.25,
      transparent: true,
      opacity: 0.9,
    });
    const shape = new THREE.Mesh(geometry, material);
    scene.add(shape);

    const pointsGeometry = new THREE.BufferGeometry();
    const pointCount = 80;
    const positions = new Float32Array(pointCount * 3);
    for (let i = 0; i < pointCount; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * 8;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 4;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 5;
    }
    pointsGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const points = new THREE.Points(
      pointsGeometry,
      new THREE.PointsMaterial({
        color: "#E491C9",
        size: 0.03,
        transparent: true,
        opacity: 0.7,
      }),
    );
    scene.add(points);

    const ambient = new THREE.AmbientLight("#F1E9E9", 0.85);
    const directional = new THREE.DirectionalLight("#982598", 1.1);
    directional.position.set(4, 3, 5);
    scene.add(ambient, directional);

    let frame = 0;
    const animate = () => {
      frame = requestAnimationFrame(animate);
      shape.rotation.x += 0.004;
      shape.rotation.y += 0.006;
      points.rotation.y -= 0.0012;
      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      if (!mountRef.current) return;
      const width = mountRef.current.clientWidth;
      camera.aspect = width / 260;
      camera.updateProjectionMatrix();
      renderer.setSize(width, 260);
    };

    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", onResize);
      renderer.dispose();
      geometry.dispose();
      material.dispose();
      pointsGeometry.dispose();
      (points.material as THREE.Material).dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="w-full">
      <div ref={mountRef} className="mx-auto h-[260px] w-full max-w-3xl" />
    </div>
  );
}
