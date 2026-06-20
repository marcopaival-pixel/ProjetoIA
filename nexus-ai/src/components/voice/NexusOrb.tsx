"use client";

import React, { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { MeshDistortMaterial, Sphere, Environment } from "@react-three/drei";
import * as THREE from "three";

export type OrbState = "IDLE" | "LISTENING" | "THINKING" | "SPEAKING" | "ALERT";

interface NexusOrbProps {
  orbState: OrbState;
  audioFrequency?: number; // Passado pelo Web Audio API Analyzer (0 a 1)
}

function OrbCore({ orbState, audioFrequency = 0 }: NexusOrbProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const materialRef = useRef<any>(null);

  useFrame((state, delta) => {
    if (!meshRef.current || !materialRef.current) return;

    // Rotação suave base constante
    meshRef.current.rotation.y += delta * 0.2;
    meshRef.current.rotation.x += delta * 0.1;

    // Define as características baseadas no estado
    let targetDistort = 0.2;
    let targetSpeed = 1;
    let targetScale = 1;
    let targetColor = new THREE.Color("#6366f1"); // Indigo padrão

    switch (orbState) {
      case "IDLE":
        targetDistort = 0.1;
        targetSpeed = 0.5;
        targetScale = 1;
        targetColor.set("#8b5cf6"); // Roxo calmante
        break;
      case "LISTENING":
        targetDistort = 0.4;
        targetSpeed = 2;
        targetScale = 1.2;
        targetColor.set("#0ea5e9"); // Azul claro escutando
        break;
      case "THINKING":
        targetDistort = 0.2;
        targetSpeed = 4; // Rápido mas contido
        targetScale = 1.1;
        targetColor.set("#d946ef"); // Rosa/Fuchsia processando
        break;
      case "SPEAKING":
        // A modulação de distorção e escala reage ao áudio (audioFrequency)
        targetDistort = 0.3 + (audioFrequency * 0.5);
        targetSpeed = 3 + (audioFrequency * 2);
        targetScale = 1.2 + (audioFrequency * 0.3);
        targetColor.set("#3b82f6"); // Azul brilhante
        break;
      case "ALERT":
        targetDistort = 0.5;
        targetSpeed = 5;
        targetScale = 1.3;
        targetColor.set("#ef4444"); // Vermelho perigo/alerta
        break;
    }

    // Interpolação suave (Lerp) para transições fluidas e premium
    meshRef.current.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.1);
    materialRef.current.distort = THREE.MathUtils.lerp(materialRef.current.distort, targetDistort, 0.1);
    materialRef.current.speed = THREE.MathUtils.lerp(materialRef.current.speed, targetSpeed, 0.1);
    materialRef.current.color.lerp(targetColor, 0.1);
  });

  return (
    <Sphere ref={meshRef} args={[1, 64, 64]}>
      <MeshDistortMaterial
        ref={materialRef}
        color="#6366f1"
        envMapIntensity={2}
        clearcoat={1}
        clearcoatRoughness={0.1}
        metalness={0.5}
        roughness={0.2}
        distort={0.2}
        speed={1}
      />
    </Sphere>
  );
}

export function NexusOrb({ orbState, audioFrequency }: NexusOrbProps) {
  return (
    <div className="w-full h-full relative" style={{ minWidth: "120px", minHeight: "120px" }}>
      <Canvas camera={{ position: [0, 0, 3] }} gl={{ antialias: true, alpha: true }}>
        {/* Iluminação premium */}
        <ambientLight intensity={0.5} />
        <directionalLight position={[10, 10, 10]} intensity={1.5} />
        <pointLight position={[-10, -10, -10]} intensity={0.5} color="#8b5cf6" />
        
        {/* Core animado */}
        <OrbCore orbState={orbState} audioFrequency={audioFrequency} />
        
        {/* Reflexos e ambiente HDR */}
        <Environment preset="city" />
      </Canvas>
    </div>
  );
}
