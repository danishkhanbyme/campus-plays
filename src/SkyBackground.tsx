import { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Stars, Cloud } from '@react-three/drei';
import type { Group } from 'three';

function ShootingStar({ speed, startX, startY, z }: { speed: number; startX: number; startY: number; z: number }) {
  const ref = useRef<Group>(null);
  useFrame((_, delta) => {
    if (!ref.current) return;
    ref.current.position.x -= speed * delta;
    ref.current.position.y -= speed * 0.65 * delta;
    if (ref.current.position.x < -18 || ref.current.position.y < -12) {
      ref.current.position.x = 16 + Math.random() * 10;
      ref.current.position.y = 8 + Math.random() * 8;
    }
  });

  return (
    <group ref={ref} position={[startX, startY, z]} rotation={[0, 0, Math.PI / 5.5]}>
      {/* Star head */}
      <mesh>
        <sphereGeometry args={[0.09, 12, 12]} />
        <meshBasicMaterial color="#e0f2fe" />
      </mesh>
      {/* Glowing tail */}
      <mesh position={[1.4, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <coneGeometry args={[0.06, 2.8, 8]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={0.65} />
      </mesh>
    </group>
  );
}

function DarkNightScene() {
  const stars = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => ({
        id: i,
        speed: 7 + Math.random() * 6,
        startX: -10 + Math.random() * 28,
        startY: 2 + Math.random() * 12,
        z: -4 - Math.random() * 6,
      })),
    []
  );

  return (
    <>
      <color attach="background" args={['#030712']} />
      <Stars radius={90} depth={45} count={2500} factor={3.5} saturation={0} fade speed={1.2} />
      {stars.map((s) => (
        <ShootingStar key={s.id} speed={s.speed} startX={s.startX} startY={s.startY} z={s.z} />
      ))}
    </>
  );
}

function MovingClouds() {
  const group = useRef<Group>(null);
  useFrame((_, delta) => {
    if (!group.current) return;
    group.current.position.x += delta * 0.45;
    if (group.current.position.x > 10) group.current.position.x = -10;
  });

  return (
    <group ref={group}>
      <Cloud position={[-6, 3, -8]} speed={0.25} opacity={0.75} color="#ffffff" />
      <Cloud position={[4, 2, -10]} speed={0.2} opacity={0.7} color="#f8fafc" />
      <Cloud position={[-2, -2, -9]} speed={0.3} opacity={0.65} color="#e0f2fe" />
      <Cloud position={[7, -1, -7]} speed={0.22} opacity={0.7} color="#ffffff" />
    </group>
  );
}

function LightSkyScene() {
  return (
    <>
      <color attach="background" args={['#7dd3fc']} />
      <ambientLight intensity={1.1} />
      <directionalLight position={[10, 12, 5]} intensity={1.5} color="#fffbeb" />
      {/* Sun glow */}
      <mesh position={[6, 4.5, -14]}>
        <sphereGeometry args={[2.2, 32, 32]} />
        <meshBasicMaterial color="#fef08a" />
      </mesh>
      <MovingClouds />
    </>
  );
}

export default function SkyBackground({ dark }: { dark: boolean }) {
  return (
    <div className="fixed inset-0 -z-10 pointer-events-none overflow-hidden">
      <Canvas camera={{ position: [0, 0, 8], fov: 55 }} dpr={[1, 1.5]}>
        {dark ? <DarkNightScene /> : <LightSkyScene />}
      </Canvas>
      {/* Soft readability overlay */}
      <div
        className={`absolute inset-0 ${
          dark
            ? 'bg-gradient-to-b from-slate-950/30 via-transparent to-slate-950/60'
            : 'bg-gradient-to-b from-sky-200/20 via-transparent to-white/40'
        }`}
      />
    </div>
  );
}