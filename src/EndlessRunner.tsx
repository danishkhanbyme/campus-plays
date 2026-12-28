import { useState, useEffect, useCallback, useRef } from 'react';
import * as THREE from 'three';
import {
  ArrowLeft,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
  Play,
  ChevronLeft,
  ChevronRight,
  ArrowUp,
  ArrowDown,
  Music,
  Heart,
  Lock,
  Unlock,
  Palette,
} from 'lucide-react';

type HeroId = 'batman' | 'ironman' | 'thor' | 'deadpool' | 'loki' | 'hulk';
type ThemeId = 'subway' | 'cyber' | 'desert' | 'frost';
type ItemType = 'train' | 'pillar' | 'coin' | 'boost';

interface WorldItem {
  id: number;
  lane: number; // -1, 0, 1
  z: number;
  type: ItemType;
  mesh: THREE.Object3D;
}

interface HeroSpec {
  id: HeroId;
  label: string;
  universe: 'Marvel' | 'DC';
  unlockCoins: number;
  badgeClass: string;
  suit: number;
  accent: number;
  cape?: number;
  glow?: number;
  bulk?: number;
}

interface ThemeSpec {
  id: ThemeId;
  label: string;
  sky: number;
  fog: number;
  ground: number;
  roadTint: number;
  rail: number;
  pillar: number;
  arch: number;
  lamp: number;
  particle: number;
  badgeClass: string;
}

const THEME_LIST: ThemeSpec[] = [
  {
    id: 'subway',
    label: 'SUBWAY',
    sky: 0x0b1220,
    fog: 0x162238,
    ground: 0x123e27,
    roadTint: 0xffffff,
    rail: 0xe2e8f0,
    pillar: 0x475569,
    arch: 0x38bdf8,
    lamp: 0xfef08a,
    particle: 0xbae6fd,
    badgeClass: 'bg-sky-700 text-cyan-100',
  },
  {
    id: 'cyber',
    label: 'NEON CYBER',
    sky: 0x120626,
    fog: 0x260b47,
    ground: 0x1a0b2e,
    roadTint: 0xd8b4fe,
    rail: 0xf472b6,
    pillar: 0x312e81,
    arch: 0x22d3ee,
    lamp: 0xf472b6,
    particle: 0xe879f9,
    badgeClass: 'bg-fuchsia-700 text-pink-100',
  },
  {
    id: 'desert',
    label: 'DESERT',
    sky: 0x451a03,
    fog: 0x7c2d12,
    ground: 0xb45309,
    roadTint: 0xfde68a,
    rail: 0xfef3c7,
    pillar: 0x92400e,
    arch: 0xfbbf24,
    lamp: 0xfef08a,
    particle: 0xfde68a,
    badgeClass: 'bg-amber-700 text-amber-100',
  },
  {
    id: 'frost',
    label: 'FROST',
    sky: 0x0c2d48,
    fog: 0x1e4e79,
    ground: 0xdbeafe,
    roadTint: 0xe0f2fe,
    rail: 0x7dd3fc,
    pillar: 0x475569,
    arch: 0x67e8f9,
    lamp: 0xe0f2fe,
    particle: 0xffffff,
    badgeClass: 'bg-cyan-700 text-white',
  },
];

const THEMES: Record<ThemeId, ThemeSpec> = THEME_LIST.reduce(
  (acc, t) => ({ ...acc, [t.id]: t }),
  {} as Record<ThemeId, ThemeSpec>
);

const HERO_LIST: HeroSpec[] = [
  {
    id: 'batman',
    label: 'BATMAN',
    universe: 'DC',
    unlockCoins: 0,
    badgeClass: 'bg-slate-800 text-amber-300',
    suit: 0x1f2937,
    accent: 0xfacc15,
    cape: 0x090d16,
    glow: 0xfef08a,
  },
  {
    id: 'thor',
    label: 'THOR',
    universe: 'Marvel',
    unlockCoins: 25,
    badgeClass: 'bg-indigo-700 text-sky-200',
    suit: 0x1e3a8a,
    accent: 0xcbd5e1,
    cape: 0xb91c1c,
    glow: 0x38bdf8,
    bulk: 1.12,
  },
  {
    id: 'deadpool',
    label: 'DEADPOOL',
    universe: 'Marvel',
    unlockCoins: 50,
    badgeClass: 'bg-red-700 text-white',
    suit: 0xb91c1c,
    accent: 0x111827,
    glow: 0xf8fafc,
  },
  {
    id: 'loki',
    label: 'LOKI',
    universe: 'Marvel',
    unlockCoins: 80,
    badgeClass: 'bg-emerald-700 text-amber-200',
    suit: 0x065f46,
    accent: 0xfacc15,
    cape: 0x14532d,
    glow: 0x4ade80,
  },
  {
    id: 'hulk',
    label: 'HULK',
    universe: 'Marvel',
    unlockCoins: 120,
    badgeClass: 'bg-green-700 text-lime-200',
    suit: 0x16a34a,
    accent: 0x6d28d9,
    glow: 0xa3e635,
    bulk: 1.34,
  },
  {
    id: 'ironman',
    label: 'IRON MAN',
    universe: 'Marvel',
    unlockCoins: 160,
    badgeClass: 'bg-red-600 text-amber-200',
    suit: 0xb91c1c,
    accent: 0xfacc15,
    glow: 0x38bdf8,
  },
];

const HEROES: Record<HeroId, HeroSpec> = HERO_LIST.reduce(
  (acc, h) => ({ ...acc, [h.id]: h }),
  {} as Record<HeroId, HeroSpec>
);

const MAX_LIVES = 5;
const LANE_WIDTH = 2.6;
const BASE_SPEED = 24;
const MAX_SPEED = 48;
const THANOS_HIDE_SCORE = 500;
const THANOS_HIDE_SPEED_MULT = 1.5;
const THEME_ROTATE_SCORE = 350;

function useChillSynthAudio(muted: boolean) {
  const ctxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<number | null>(null);
  const stepRef = useRef(0);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  const getCtx = () => {
    if (!ctxRef.current) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      ctxRef.current = new AudioCtx();
    }
    if (ctxRef.current.state === 'suspended') ctxRef.current.resume();
    return ctxRef.current;
  };

  const playTone = (
    freq: number,
    dur: number,
    type: OscillatorType = 'sine',
    endFreq?: number,
    vol = 0.11
  ) => {
    if (mutedRef.current) return;
    try {
      const ctx = getCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, ctx.currentTime + dur);
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch {
      // ignore
    }
  };

  const startBeat = useCallback(() => {
    if (timerRef.current) return;
    const arp = [220, 261.63, 329.63, 392, 329.63, 261.63, 293.66, 392];
    const padRoots = [110, 87.31, 98, 130.81];

    stepRef.current = 0;
    timerRef.current = window.setInterval(() => {
      if (mutedRef.current) return;
      try {
        const ctx = getCtx();
        const step = stepRef.current % 16;
        const now = ctx.currentTime;

        if (step % 8 === 0) {
          const kick = ctx.createOscillator();
          const kGain = ctx.createGain();
          kick.type = 'sine';
          kick.frequency.setValueAtTime(110, now);
          kick.frequency.exponentialRampToValueAtTime(46, now + 0.18);
          kGain.gain.setValueAtTime(0.14, now);
          kGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
          kick.connect(kGain);
          kGain.connect(ctx.destination);
          kick.start(now);
          kick.stop(now + 0.24);
        }

        if (step % 4 === 0) {
          const root = padRoots[(step / 4) % padRoots.length];
          [root, root * 1.5].forEach((freq) => {
            const osc = ctx.createOscillator();
            const filter = ctx.createBiquadFilter();
            const gain = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, now);
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(520, now);
            gain.gain.setValueAtTime(0.04, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
            osc.connect(filter);
            filter.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.68);
          });
        }

        const note = arp[step % arp.length];
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(note, now);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1200, now);
        gain.gain.setValueAtTime(0.055, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.2);

        stepRef.current += 1;
      } catch {
        // ignore
      }
    }, 175);
  }, []);

  const stopBeat = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => () => stopBeat(), [stopBeat]);

  return {
    startBeat,
    stopBeat,
    move: () => playTone(360, 0.06, 'sine', 540, 0.07),
    jump: () => playTone(280, 0.14, 'sine', 620, 0.1),
    slide: () => playTone(240, 0.1, 'sine', 140, 0.07),
    coin: () => playTone(920, 0.08, 'sine', 1380, 0.1),
    unlock: () => playTone(580, 0.22, 'triangle', 1320, 0.14),
    boost: () => playTone(520, 0.18, 'triangle', 1120, 0.12),
    hurt: () => playTone(210, 0.18, 'triangle', 100, 0.12),
    crash: () => playTone(130, 0.3, 'triangle', 45, 0.16),
    start: () => playTone(440, 0.12, 'sine', 740, 0.1),
  };
}

function makeBillboardTexture(title: string, sub: string, bg: string, accent: string) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(c);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, 492, 236);
  ctx.fillStyle = accent;
  ctx.font = '900 48px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 108);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 22px sans-serif';
  ctx.fillText(sub, 256, 174);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function makeRoadGrainTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(c);
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const v = 50 + Math.floor(Math.random() * 55);
    ctx.fillStyle = `rgb(${v},${v + 6},${v + 14})`;
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 40);
  return tex;
}

function buildHeroMesh(heroId: HeroId) {
  const spec = HEROES[heroId];
  const group = new THREE.Group();

  const isIron = heroId === 'ironman';
  const isBat = heroId === 'batman';
  const isThor = heroId === 'thor';
  const isDeadpool = heroId === 'deadpool';
  const isLoki = heroId === 'loki';
  const isHulk = heroId === 'hulk';

  const bulk = spec.bulk || 1;

  const primaryMat = new THREE.MeshStandardMaterial({
    color: spec.suit,
    roughness: isIron ? 0.2 : isHulk ? 0.55 : 0.42,
    metalness: isIron ? 0.78 : isThor ? 0.42 : 0.22,
  });
  const secondaryMat = new THREE.MeshStandardMaterial({
    color: spec.accent,
    roughness: 0.28,
    metalness: isIron || isLoki || isThor ? 0.72 : 0.35,
  });
  const darkLimbMat = new THREE.MeshStandardMaterial({
    color: isBat ? 0x0f172a : isDeadpool ? 0x111827 : spec.suit,
    roughness: 0.5,
    metalness: isIron ? 0.55 : 0.15,
  });
  const glowMat = new THREE.MeshBasicMaterial({ color: spec.glow || 0xfef08a });

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.85 * bulk, 24),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.4 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  group.add(shadow);

  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.24 * bulk, 0.88, 0);
  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.24 * bulk, 0.88, 0);

  const thighGeo = new THREE.CapsuleGeometry(0.17 * bulk, 0.28, 6, 12);
  const shinGeo = new THREE.CapsuleGeometry(0.14 * bulk, 0.3, 6, 12);
  const bootGeo = new THREE.BoxGeometry(0.28 * bulk, 0.18, 0.48);

  const makeLeg = (pivot: THREE.Group) => {
    const thigh = new THREE.Mesh(thighGeo, isHulk ? secondaryMat : primaryMat);
    thigh.position.set(0, -0.22, 0);
    const knee = new THREE.Mesh(
      new THREE.SphereGeometry(0.15 * bulk, 10, 10),
      isIron ? secondaryMat : primaryMat
    );
    knee.position.set(0, -0.44, 0.03);
    const shin = new THREE.Mesh(shinGeo, isBat || isDeadpool ? darkLimbMat : primaryMat);
    shin.position.set(0, -0.66, 0);
    const boot = new THREE.Mesh(bootGeo, isHulk ? primaryMat : darkLimbMat);
    boot.position.set(0, -0.82, -0.08);
    pivot.add(thigh, knee, shin, boot);
  };
  makeLeg(leftLegPivot);
  makeLeg(rightLegPivot);
  group.add(leftLegPivot, rightLegPivot);

  const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.37 * bulk, 0.34, 8, 16), primaryMat);
  chest.scale.set(1.26, 1.0, 0.76);
  chest.position.set(0, 1.28, 0);
  group.add(chest);

  const abs = new THREE.Mesh(
    new THREE.CylinderGeometry(0.29 * bulk, 0.25 * bulk, 0.38, 14),
    isIron ? secondaryMat : primaryMat
  );
  abs.position.set(0, 0.98, 0);
  group.add(abs);

  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.29 * bulk, 0.055, 8, 20), secondaryMat);
  belt.rotation.x = Math.PI / 2;
  belt.position.set(0, 0.87, 0);
  group.add(belt);

  if (isIron) {
    const arc = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.06, 16), glowMat);
    arc.rotation.x = Math.PI / 2;
    arc.position.set(0, 1.32, -0.28);
    group.add(arc);
  } else if (isThor) {
    const discs = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 0.08), secondaryMat);
    discs.position.set(0, 1.32, -0.28);
    group.add(discs);
  }

  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.54 * bulk, 1.52, 0);
  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.54 * bulk, 1.52, 0);

  const makeArm = (pivot: THREE.Group, withHammer = false) => {
    const pauldron = new THREE.Mesh(
      new THREE.SphereGeometry(0.22 * bulk, 12, 12),
      isIron || isThor || isLoki ? secondaryMat : primaryMat
    );
    pauldron.scale.set(1.18, 0.88, 1.0);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.12 * bulk, 0.24, 6, 10), primaryMat);
    upper.position.set(0, -0.24, 0);
    const forearm = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.11 * bulk, 0.25, 6, 10),
      isHulk ? primaryMat : darkLimbMat
    );
    forearm.position.set(0, -0.52, 0);
    pivot.add(pauldron, upper, forearm);

    if (withHammer) {
      const handle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.035, 0.035, 0.55, 8),
        new THREE.MeshStandardMaterial({ color: 0x78350f })
      );
      handle.position.set(0, -0.68, -0.18);
      handle.rotation.x = Math.PI / 2;
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.22), secondaryMat);
      head.position.set(0, -0.68, -0.44);
      pivot.add(handle, head);
    }
  };
  makeArm(leftArmPivot, false);
  makeArm(rightArmPivot, isThor);
  group.add(leftArmPivot, rightArmPivot);

  if (isDeadpool) {
    const katanaMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 });
    [-0.14, 0.14].forEach((x, idx) => {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.15, 0.06), katanaMat);
      blade.position.set(x, 1.52, 0.34);
      blade.rotation.z = idx === 0 ? -0.36 : 0.36;
      group.add(blade);
    });
  }

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.92, 0);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.29, 18, 18), primaryMat);
  skull.scale.set(0.92, 1.08, 1.02);
  headGroup.add(skull);

  const jaw = new THREE.Mesh(
    new THREE.CylinderGeometry(0.21, 0.14, 0.22, 12),
    isIron ? secondaryMat : primaryMat
  );
  jaw.position.set(0, -0.18, -0.04);
  headGroup.add(jaw);

  const eyeGeo = new THREE.BoxGeometry(0.11, 0.055, 0.06);
  const eyeL = new THREE.Mesh(eyeGeo, glowMat);
  eyeL.position.set(-0.095, 0.03, -0.27);
  eyeL.rotation.z = -0.15;
  const eyeR = eyeL.clone();
  eyeR.position.set(0.095, 0.03, -0.27);
  eyeR.rotation.z = 0.15;
  headGroup.add(eyeL, eyeR);

  if (isBat) {
    const earGeo = new THREE.ConeGeometry(0.065, 0.28, 6);
    const earL = new THREE.Mesh(earGeo, darkLimbMat);
    earL.position.set(-0.14, 0.34, -0.02);
    earL.rotation.z = 0.12;
    const earR = earL.clone();
    earR.position.set(0.14, 0.34, -0.02);
    earR.rotation.z = -0.12;
    headGroup.add(earL, earR);
  } else if (isLoki) {
    const hornGeo = new THREE.ConeGeometry(0.06, 0.38, 6);
    const hornL = new THREE.Mesh(hornGeo, secondaryMat);
    hornL.position.set(-0.22, 0.32, -0.02);
    hornL.rotation.z = 0.42;
    const hornR = hornL.clone();
    hornR.position.set(0.22, 0.32, -0.02);
    hornR.rotation.z = -0.42;
    headGroup.add(hornL, hornR);
  } else if (isThor) {
    const wingGeo = new THREE.BoxGeometry(0.24, 0.07, 0.06);
    const wingL = new THREE.Mesh(wingGeo, secondaryMat);
    wingL.position.set(-0.28, 0.14, -0.05);
    wingL.rotation.z = 0.32;
    const wingR = wingL.clone();
    wingR.position.set(0.28, 0.14, -0.05);
    wingR.rotation.z = -0.32;
    headGroup.add(wingL, wingR);
  }
  group.add(headGroup);

  let capeMesh: THREE.Mesh | undefined;
  if (spec.cape) {
    const capeGeo = new THREE.PlaneGeometry(0.95 * bulk, 1.38, 4, 6);
    capeGeo.translate(0, -0.69, 0);
    const capeMat = new THREE.MeshStandardMaterial({
      color: spec.cape,
      roughness: 0.72,
      side: THREE.DoubleSide,
    });
    capeMesh = new THREE.Mesh(capeGeo, capeMat);
    capeMesh.position.set(0, 1.56, 0.24 * bulk);
    capeMesh.rotation.x = 0.32;
    group.add(capeMesh);
  }

  group.userData = { leftLegPivot, rightLegPivot, leftArmPivot, rightArmPivot, capeMesh };
  return group;
}

function buildThanosMesh() {
  const g = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0x7c3aed,
    emissive: 0x3b0764,
    emissiveIntensity: 0.45,
    roughness: 0.45,
    metalness: 0.15,
  });
  const armorMat = new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.35, metalness: 0.7 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0x78350f,
    emissiveIntensity: 0.35,
    roughness: 0.25,
    metalness: 0.85,
  });
  const gemMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

  const aura = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.25, 28),
    new THREE.MeshBasicMaterial({ color: 0xc084fc, side: THREE.DoubleSide, transparent: true, opacity: 0.6 })
  );
  aura.rotation.x = -Math.PI / 2;
  aura.position.y = 0.06;
  g.add(aura);

  const legGeo = new THREE.CapsuleGeometry(0.28, 0.5, 6, 12);
  const legL = new THREE.Mesh(legGeo, armorMat);
  legL.position.set(-0.42, 0.62, 0);
  const legR = legL.clone();
  legR.position.set(0.42, 0.62, 0);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.62, 0.6, 8, 16), armorMat);
  torso.scale.set(1.36, 1.05, 0.9);
  torso.position.set(0, 1.75, 0);

  const pauldronGeo = new THREE.SphereGeometry(0.44, 14, 14);
  const pL = new THREE.Mesh(pauldronGeo, goldMat);
  pL.position.set(-1.02, 2.25, 0);
  const pR = pL.clone();
  pR.position.set(1.02, 2.25, 0);

  const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.48, 6, 10), skinMat);
  armL.position.set(-1.05, 1.55, 0);
  const armR = armL.clone();
  armR.position.set(1.05, 1.55, 0);

  const gauntlet = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.46, 0.46), goldMat);
  gauntlet.position.set(1.05, 1.18, -0.08);
  const stone = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), gemMat);
  stone.position.set(1.05, 1.22, -0.34);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.44, 16, 16), skinMat);
  head.scale.set(0.95, 1.08, 1.02);
  head.position.set(0, 2.72, 0);

  const helmet = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.52, 0.32, 6), goldMat);
  helmet.position.set(0, 2.95, 0);

  g.add(legL, legR, torso, pL, pR, armL, armR, gauntlet, stone, head, helmet);
  g.scale.setScalar(0.95);
  g.userData = { legL, legR, armL, armR, stone, aura };
  return g;
}

function buildMultiBogieTrain(colorHex: number) {
  const train = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.35, metalness: 0.2 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.5 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.85 });
  const couplerMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7 });

  const bogieCount = 3;
  const bogieLen = 5.4;
  const gap = 0.9;

  for (let b = 0; b < bogieCount; b++) {
    const zCenter = (b - 1) * (bogieLen + gap);
    const bogie = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.85, bogieLen), bodyMat);
    bogie.position.set(0, 1.45, zCenter);
    train.add(bogie);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.32, bogieLen + 0.04), trimMat);
    stripe.position.set(0, 1.05, zCenter);
    train.add(stripe);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.24, bogieLen - 0.3), roofMat);
    roof.position.set(0, 2.96, zCenter);
    train.add(roof);

    const ac = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.35, 1.5), roofMat);
    ac.position.set(0, 3.22, zCenter);
    train.add(ac);

    for (let w = -1; w <= 1; w++) {
      const winL = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.65, 1.15), glassMat);
      winL.position.set(0, 2.02, zCenter + w * 1.65);
      train.add(winL);
    }

    if (b < bogieCount - 1) {
      const coupler = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.65, gap + 0.2), couplerMat);
      coupler.position.set(0, 0.85, zCenter + (bogieLen + gap) / 2);
      train.add(coupler);
    }
  }

  const frontZ = bogieLen + gap + bogieLen / 2 + 0.05;
  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.92, 0.14), glassMat);
  frontGlass.position.set(0, 2.15, frontZ);
  train.add(frontGlass);

  const lightMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const hl = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 10), lightMat);
  hl.position.set(-0.72, 0.72, frontZ + 0.04);
  const hr = hl.clone();
  hr.position.set(0.72, 0.72, frontZ + 0.04);
  train.add(hl, hr);

  return train;
}

function buildPillarMesh() {
  const group = new THREE.Group();
  const postL = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 1.35, 0.26),
    new THREE.MeshStandardMaterial({ color: 0x334155 })
  );
  postL.position.set(-1.0, 0.67, 0);
  const postR = postL.clone();
  postR.position.set(1.0, 0.67, 0);

  const bar = new THREE.Mesh(
    new THREE.BoxGeometry(2.3, 0.62, 0.36),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 })
  );
  bar.position.set(0, 1.1, 0);

  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 0.65, 0.4),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc })
  );
  stripe.position.set(0, 1.1, 0);

  group.add(postL, postR, bar, stripe);
  return group;
}

function buildCoinMesh() {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.62, 0.2, 16),
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0x854d0e,
      emissiveIntensity: 0.45,
      metalness: 0.65,
      roughness: 0.2,
    })
  );
  mesh.rotation.z = Math.PI / 2;
  mesh.position.y = 1.25;
  return mesh;
}

function buildBoostMesh() {
  const g = new THREE.Group();
  const gem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.78, 0),
    new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.7 })
  );
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.08, 10, 24),
    new THREE.MeshBasicMaterial({ color: 0x34d399 })
  );
  g.add(gem, ring);
  g.position.y = 1.45;
  return g;
}

export default function EndlessRunner({ dark, onBack }: { dark: boolean; onBack: () => void }) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [hero, setHero] = useState<HeroId>('batman');
  const [theme, setTheme] = useState<ThemeId>('subway');
  const [autoTheme, setAutoTheme] = useState(true);
  const [unlocked, setUnlocked] = useState<HeroId[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('multiverse_unlocked_heroes') || '["batman"]');
      return Array.isArray(saved) && saved.includes('batman') ? saved : ['batman'];
    } catch {
      return ['batman'];
    }
  });
  const [bankCoins, setBankCoins] = useState<number>(() => {
    try {
      return Number(localStorage.getItem('multiverse_coin_bank') || '0');
    } catch {
      return 0;
    }
  });
  const [status, setStatus] = useState<'menu' | 'playing' | 'gameover'>('menu');
  const [muted, setMuted] = useState(false);
  const [score, setScore] = useState(0);
  const [coins, setCoins] = useState(0);
  const [lives, setLives] = useState(MAX_LIVES);
  const [speedLabel, setSpeedLabel] = useState('1.0x');
  const [thanosVisibleHud, setThanosVisibleHud] = useState(true);
  const [thanosAlert, setThanosAlert] = useState(false);
  const [bestScore, setBestScore] = useState(() => {
    try {
      return Number(localStorage.getItem('multiverse_3d_best') || '1156');
    } catch {
      return 1156;
    }
  });

  const sfx = useChillSynthAudio(muted);
  const sfxRef = useRef(sfx);
  sfxRef.current = sfx;

  const stateRef = useRef({
    status: 'menu' as 'menu' | 'playing' | 'gameover',
    hero: 'batman' as HeroId,
    theme: 'subway' as ThemeId,
    autoTheme: true,
    lane: 0,
    playerX: 0,
    playerY: 0,
    vy: 0,
    sliding: 0,
    invincible: 0,
    lives: MAX_LIVES,
    speed: BASE_SPEED,
    score: 0,
    coins: 0,
    thanosZ: 7.4,
    thanosTargetZ: 7.4,
    thanosHidden: false,
    alertTimer: 0,
    spawnTimer: 0.25,
    spawnCount: 0,
    runPhase: 0,
    shake: 0,
    rebuildHero: false,
    applyTheme: true,
    resetRequested: false,
    lastSpeed: '1.0x',
  });

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    stateRef.current.hero = hero;
    stateRef.current.rebuildHero = true;
  }, [hero]);

  useEffect(() => {
    stateRef.current.theme = theme;
    stateRef.current.applyTheme = true;
  }, [theme]);

  useEffect(() => {
    stateRef.current.autoTheme = autoTheme;
  }, [autoTheme]);

  useEffect(() => {
    try {
      localStorage.setItem('multiverse_unlocked_heroes', JSON.stringify(unlocked));
    } catch {
      // ignore
    }
  }, [unlocked]);

  useEffect(() => {
    try {
      localStorage.setItem('multiverse_coin_bank', String(bankCoins));
    } catch {
      // ignore
    }
  }, [bankCoins]);

  useEffect(() => {
    stateRef.current.status = status;
    if (status === 'playing' && !muted) sfxRef.current.startBeat();
    else sfxRef.current.stopBeat();
  }, [status, muted]);

  const handleSelectOrUnlockHero = (spec: HeroSpec) => {
    if (unlocked.includes(spec.id)) {
      setHero(spec.id);
      sfxRef.current.move();
      return;
    }
    if (bankCoins >= spec.unlockCoins) {
      setBankCoins((c) => c - spec.unlockCoins);
      setUnlocked((prev) => [...prev, spec.id]);
      setHero(spec.id);
      sfxRef.current.unlock();
    } else {
      sfxRef.current.hurt();
    }
  };

  const moveLeft = useCallback(() => {
    const s = stateRef.current;
    if (s.status !== 'playing' || s.lane <= -1) return;
    s.lane -= 1;
    sfxRef.current.move();
  }, []);

  const moveRight = useCallback(() => {
    const s = stateRef.current;
    if (s.status !== 'playing' || s.lane >= 1) return;
    s.lane += 1;
    sfxRef.current.move();
  }, []);

  const doJump = useCallback(() => {
    const s = stateRef.current;
    if (s.status !== 'playing' || s.playerY > 0.08) return;
    s.vy = 13.5;
    s.sliding = 0;
    sfxRef.current.jump();
  }, []);

  const doSlide = useCallback(() => {
    const s = stateRef.current;
    if (s.status !== 'playing') return;
    s.sliding = 0.65;
    if (s.playerY > 0) s.vy = -16;
    sfxRef.current.slide();
  }, []);

  const startGame = useCallback(() => {
    const s = stateRef.current;
    s.status = 'playing';
    s.lane = 0;
    s.playerX = 0;
    s.playerY = 0;
    s.vy = 0;
    s.sliding = 0;
    s.invincible = 0;
    s.lives = MAX_LIVES;
    s.speed = BASE_SPEED;
    s.score = 0;
    s.coins = 0;
    s.thanosZ = 7.4;
    s.thanosTargetZ = 7.4;
    s.thanosHidden = false;
    s.alertTimer = 0;
    s.spawnTimer = 0.2;
    s.spawnCount = 0;
    s.shake = 0;
    s.resetRequested = true;
    s.applyTheme = true;
    s.lastSpeed = '1.0x';
    if (s.autoTheme) {
      setTheme('subway');
      s.theme = 'subway';
    }
    setScore(0);
    setCoins(0);
    setLives(MAX_LIVES);
    setThanosAlert(false);
    setThanosVisibleHud(true);
    setSpeedLabel('1.0x');
    setStatus('playing');
    sfxRef.current.start();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') moveLeft();
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') moveRight();
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        doJump();
      }
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        doSlide();
      }
      if (e.key === ' ' && stateRef.current.status !== 'playing') startGame();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [moveLeft, moveRight, doJump, doSlide, startGame]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 420;
    const height = 540;

    const initTheme = THEMES[stateRef.current.theme];
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(initTheme.sky);
    scene.fog = new THREE.FogExp2(initTheme.fog, 0.0078);

    const camera = new THREE.PerspectiveCamera(64, width / height, 0.1, 190);
    camera.position.set(0, 6.2, 12.8);
    camera.lookAt(0, 1.5, -16);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(1);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, 1.35);
    scene.add(hemi);
    const dir = new THREE.DirectionalLight(0xfffbeb, 1.5);
    dir.position.set(12, 24, 14);
    scene.add(dir);
    const rim = new THREE.DirectionalLight(0xc084fc, 0.75);
    rim.position.set(0, 8, 16);
    scene.add(rim);

    const roadTex = makeRoadGrainTexture();
    const trackMat = new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.82 });
    const trackMesh = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 195), trackMat);
    trackMesh.rotation.x = -Math.PI / 2;
    trackMesh.position.set(0, 0, -72);
    scene.add(trackMesh);

    const groundMat = new THREE.MeshStandardMaterial({ color: initTheme.ground, roughness: 0.95 });
    const groundL = new THREE.Mesh(new THREE.PlaneGeometry(55, 195), groundMat);
    groundL.rotation.x = -Math.PI / 2;
    groundL.position.set(-32, -0.05, -72);
    scene.add(groundL);

    const groundR = groundL.clone();
    groundR.position.set(32, -0.05, -72);
    scene.add(groundR);

    const sleepers: THREE.Mesh[] = [];
    const sleeperGeo = new THREE.BoxGeometry(1.9, 0.08, 0.45);
    const sleeperMat = new THREE.MeshStandardMaterial({ color: 0x451a03 });
    for (let i = 0; i < 42; i++) {
      [-1, 0, 1].forEach((lane) => {
        const sMesh = new THREE.Mesh(sleeperGeo, sleeperMat);
        sMesh.position.set(lane * LANE_WIDTH, 0.03, -i * 3.4 + 12);
        scene.add(sMesh);
        sleepers.push(sMesh);
      });
    }

    const railGeo = new THREE.BoxGeometry(0.11, 0.14, 195);
    const railMat = new THREE.MeshStandardMaterial({
      color: initTheme.rail,
      metalness: 0.72,
      roughness: 0.22,
    });
    [-1, 0, 1].forEach((lane) => {
      [-0.85, 0.85].forEach((off) => {
        const rail = new THREE.Mesh(railGeo, railMat);
        rail.position.set(lane * LANE_WIDTH + off, 0.07, -72);
        scene.add(rail);
      });
    });

    const sidePillars: THREE.Mesh[] = [];
    const arches: THREE.Mesh[] = [];
    const lamps: THREE.Mesh[] = [];
    const sideProps: THREE.Object3D[] = [];
    const spGeo = new THREE.BoxGeometry(1.15, 7.6, 1.15);
    const spMat = new THREE.MeshStandardMaterial({ color: initTheme.pillar, roughness: 0.8 });

    const boardMats = [
      new THREE.MeshBasicMaterial({ map: makeBillboardTexture('AVENGERS', 'MARVEL 3D', '#450a0a', '#facc15') }),
      new THREE.MeshBasicMaterial({ map: makeBillboardTexture('JUSTICE', 'DC METRO', '#0f172a', '#38bdf8') }),
      new THREE.MeshBasicMaterial({ map: makeBillboardTexture('HAVERPACK', 'SUBWAY RUSH', '#1e1b4b', '#f472b6') }),
    ];
    const archMat = new THREE.MeshBasicMaterial({ color: initTheme.arch });
    const lampMat = new THREE.MeshBasicMaterial({ color: initTheme.lamp });

    for (let i = 0; i < 12; i++) {
      const zPos = -i * 14 + 6;
      const pL = new THREE.Mesh(spGeo, spMat);
      pL.position.set(-6.5, 3.8, zPos);
      const pR = pL.clone();
      pR.position.set(6.5, 3.8, zPos);
      scene.add(pL, pR);
      sideProps.push(pL, pR);
      sidePillars.push(pL, pR);

      const lampL = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), lampMat);
      lampL.position.set(-5.7, 7.2, zPos);
      const lampR = lampL.clone();
      lampR.position.set(5.7, 7.2, zPos);
      scene.add(lampL, lampR);
      sideProps.push(lampL, lampR);
      lamps.push(lampL, lampR);

      const bGeo = new THREE.BoxGeometry(0.4, 3.4, 6.8);
      const bL = new THREE.Mesh(bGeo, boardMats[i % boardMats.length]);
      bL.position.set(-7.3, 4.6, zPos - 6.5);
      const bR = new THREE.Mesh(bGeo, boardMats[(i + 1) % boardMats.length]);
      bR.position.set(7.3, 4.6, zPos - 6.5);
      scene.add(bL, bR);
      sideProps.push(bL, bR);

      if (i % 2 === 0) {
        const arch = new THREE.Mesh(new THREE.BoxGeometry(14.5, 0.35, 0.5), archMat);
        arch.position.set(0, 8.2, zPos);
        scene.add(arch);
        sideProps.push(arch);
        arches.push(arch);
      }
    }

    const skyColors = [0x1e293b, 0x334155, 0x0f172a];
    for (let k = -6; k <= 6; k++) {
      const bh = 10 + ((Math.abs(k) * 7) % 16);
      const block = new THREE.Mesh(
        new THREE.BoxGeometry(7.5, bh, 7.5),
        new THREE.MeshStandardMaterial({ color: skyColors[Math.abs(k) % skyColors.length] })
      );
      block.position.set(k * 9.5, bh / 2 - 1, -135 - (Math.abs(k) % 3) * 10);
      scene.add(block);
    }

    const pCount = 120;
    const pPositions = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      pPositions[i * 3] = (Math.random() - 0.5) * 26;
      pPositions[i * 3 + 1] = 0.5 + Math.random() * 10;
      pPositions[i * 3 + 2] = -Math.random() * 110 + 12;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const pMat = new THREE.PointsMaterial({
      color: initTheme.particle,
      size: 0.22,
      transparent: true,
      opacity: 0.55,
    });
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    let heroMesh = buildHeroMesh(stateRef.current.hero);
    scene.add(heroMesh);

    const thanosMesh = buildThanosMesh();
    thanosMesh.position.set(0, 0, stateRef.current.thanosZ);
    scene.add(thanosMesh);

    const items: WorldItem[] = [];
    let nextId = 1;

    const clearItems = () => {
      while (items.length) {
        const item = items.pop();
        if (item) scene.remove(item.mesh);
      }
    };

    const spawnItem = () => {
      const s = stateRef.current;
      const lane = [-1, 0, 1][Math.floor(Math.random() * 3)];
      const z = -92;
      const seq = s.spawnCount % 5;
      s.spawnCount += 1;

      if (seq === 1 && Math.random() < 0.55) {
        const mesh = buildBoostMesh();
        mesh.position.set(lane * LANE_WIDTH, 1.45, z);
        scene.add(mesh);
        items.push({ id: nextId++, lane, z, type: 'boost', mesh });
      } else if (seq === 0 || Math.random() < 0.34) {
        for (let k = 0; k < 3; k++) {
          const mesh = buildCoinMesh();
          const cz = z - k * 4.2;
          mesh.position.set(lane * LANE_WIDTH, 1.25, cz);
          scene.add(mesh);
          items.push({ id: nextId++, lane, z: cz, type: 'coin', mesh });
        }
      } else if (seq === 2 || Math.random() < 0.65) {
        const colors = [0x2563eb, 0xdc2626, 0x059669, 0xd97706];
        const mesh = buildMultiBogieTrain(colors[Math.floor(Math.random() * colors.length)]);
        mesh.position.set(lane * LANE_WIDTH, 0, z);
        scene.add(mesh);
        items.push({ id: nextId++, lane, z, type: 'train', mesh });
      } else {
        const mesh = buildPillarMesh();
        mesh.position.set(lane * LANE_WIDTH, 0, z);
        scene.add(mesh);
        items.push({ id: nextId++, lane, z, type: 'pillar', mesh });
      }
    };

    let raf = 0;
    let lastTime = performance.now();

    const animate = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const s = stateRef.current;

      if (s.resetRequested) {
        s.resetRequested = false;
        clearItems();
      }

      if (s.rebuildHero) {
        s.rebuildHero = false;
        scene.remove(heroMesh);
        heroMesh = buildHeroMesh(s.hero);
        scene.add(heroMesh);
      }

      if (s.applyTheme) {
        s.applyTheme = false;
        const t = THEMES[s.theme];
        scene.background = new THREE.Color(t.sky);
        scene.fog = new THREE.FogExp2(t.fog, 0.0078);
        groundMat.color.setHex(t.ground);
        trackMat.color.setHex(t.roadTint);
        railMat.color.setHex(t.rail);
        spMat.color.setHex(t.pillar);
        archMat.color.setHex(t.arch);
        lampMat.color.setHex(t.lamp);
        pMat.color.setHex(t.particle);
      }

      const activeSpeed = s.status === 'playing' ? s.speed : 12;
      roadTex.offset.y -= activeSpeed * dt * 0.08;

      for (const sl of sleepers) {
        sl.position.z += activeSpeed * dt;
        if (sl.position.z > 14) sl.position.z -= 42 * 3.4;
      }
      for (const sp of sideProps) {
        sp.position.z += activeSpeed * dt;
        if (sp.position.z > 14) sp.position.z -= 12 * 14;
      }

      const pAttr = pGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pCount; i++) {
        let pz = pAttr.getZ(i) + activeSpeed * dt * 1.2;
        if (pz > 16) pz = -105;
        pAttr.setZ(i, pz);
      }
      pAttr.needsUpdate = true;

      const targetX = s.lane * LANE_WIDTH;
      s.playerX += (targetX - s.playerX) * Math.min(1, 13 * dt);

      if (s.playerY > 0 || s.vy > 0) {
        s.playerY += s.vy * dt;
        s.vy -= 36 * dt;
        if (s.playerY <= 0) {
          s.playerY = 0;
          s.vy = 0;
        }
      }
      if (s.sliding > 0) s.sliding = Math.max(0, s.sliding - dt);
      if (s.invincible > 0) s.invincible = Math.max(0, s.invincible - dt);
      if (s.shake > 0) s.shake *= Math.pow(0.03, dt);

      if (s.alertTimer > 0) {
        s.alertTimer = Math.max(0, s.alertTimer - dt);
        if (s.alertTimer === 0) setThanosAlert(false);
      }

      s.runPhase += (s.status === 'playing' ? 12.5 : 5) * dt;
      const parts = heroMesh.userData as {
        leftLegPivot?: THREE.Group;
        rightLegPivot?: THREE.Group;
        leftArmPivot?: THREE.Group;
        rightArmPivot?: THREE.Group;
        capeMesh?: THREE.Mesh;
      };
      if (parts.leftLegPivot && parts.rightLegPivot && parts.leftArmPivot && parts.rightArmPivot) {
        parts.leftLegPivot.rotation.x = Math.sin(s.runPhase) * 0.78;
        parts.rightLegPivot.rotation.x = -Math.sin(s.runPhase) * 0.78;
        parts.leftArmPivot.rotation.x = -Math.sin(s.runPhase) * 0.72;
        parts.rightArmPivot.rotation.x = Math.sin(s.runPhase) * 0.72;
      }
      if (parts.capeMesh) {
        const geo = parts.capeMesh.geometry as THREE.PlaneGeometry;
        const pos = geo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const y = pos.getY(i);
          const wave = Math.sin(s.runPhase * 1.4 + y * 4.5) * 0.14 * Math.abs(y);
          pos.setZ(i, wave);
        }
        pos.needsUpdate = true;
        parts.capeMesh.rotation.x = 0.35 + Math.sin(s.runPhase * 0.9) * 0.1;
      }

      heroMesh.position.set(s.playerX, s.playerY, 0);
      heroMesh.rotation.z = (targetX - s.playerX) * -0.06;
      heroMesh.scale.y = s.sliding > 0 ? 0.54 : 1;
      heroMesh.visible = !(s.invincible > 0 && Math.floor(s.invincible * 14) % 2 === 0);

      const speedMult = s.speed / BASE_SPEED;
      const shouldHideThanos =
        s.status === 'playing' &&
        (s.score >= THANOS_HIDE_SCORE || speedMult >= THANOS_HIDE_SPEED_MULT);
      if (shouldHideThanos !== s.thanosHidden) {
        s.thanosHidden = shouldHideThanos;
        setThanosVisibleHud(!shouldHideThanos);
      }

      thanosMesh.visible = !s.thanosHidden;
      if (!s.thanosHidden) {
        s.thanosTargetZ = 7.4 + Math.sin(now * 0.0022) * 0.65;
        s.thanosZ += (s.thanosTargetZ - s.thanosZ) * Math.min(1, 3.8 * dt);
        thanosMesh.position.set(
          s.playerX * 0.92 + Math.sin(now * 0.005) * 0.35,
          0,
          s.thanosZ
        );
        const tParts = thanosMesh.userData as {
          legL: THREE.Mesh;
          legR: THREE.Mesh;
          armL: THREE.Mesh;
          armR: THREE.Mesh;
          stone: THREE.Mesh;
          aura: THREE.Mesh;
        };
        if (tParts.legL) {
          tParts.legL.rotation.x = Math.sin(s.runPhase * 0.9) * 0.65;
          tParts.legR.rotation.x = -Math.sin(s.runPhase * 0.9) * 0.65;
          tParts.armL.rotation.x = -Math.sin(s.runPhase * 0.9) * 0.55;
          tParts.armR.rotation.x = Math.sin(s.runPhase * 0.9) * 0.55;
          tParts.stone.rotation.y += 4 * dt;
          tParts.aura.rotation.z += 2.2 * dt;
        }
      }

      const sx = (Math.random() - 0.5) * s.shake;
      const sy = (Math.random() - 0.5) * s.shake;
      camera.position.set(s.playerX * 0.48 + sx, 6.2 + s.playerY * 0.22 + sy, 12.8);
      camera.lookAt(s.playerX * 0.32, 1.5, -16);

      if (s.status === 'playing') {
        s.score += activeSpeed * dt * 0.55;
        s.speed = Math.min(MAX_SPEED, BASE_SPEED + s.score * 0.035);
        setScore(Math.floor(s.score));

        if (s.autoTheme) {
          const themeIdx = Math.floor(s.score / THEME_ROTATE_SCORE) % THEME_LIST.length;
          const nextTheme = THEME_LIST[themeIdx].id;
          if (nextTheme !== s.theme) {
            s.theme = nextTheme;
            s.applyTheme = true;
            setTheme(nextTheme);
          }
        }

        const lbl = `${(s.speed / BASE_SPEED).toFixed(1)}x`;
        if (lbl !== s.lastSpeed) {
          s.lastSpeed = lbl;
          setSpeedLabel(lbl);
        }

        s.spawnTimer -= dt;
        if (s.spawnTimer <= 0) {
          const t = (s.speed - BASE_SPEED) / (MAX_SPEED - BASE_SPEED);
          s.spawnTimer = Math.max(0.85, 1.5 - t * 0.5);
          spawnItem();
        }

        for (let i = items.length - 1; i >= 0; i--) {
          const item = items[i];
          const itemSpeed = item.type === 'train' ? activeSpeed * 1.1 : activeSpeed;
          item.z += itemSpeed * dt;
          item.mesh.position.z = item.z;

          if (item.type === 'coin' || item.type === 'boost') {
            item.mesh.rotation.y += 4.5 * dt;
          }

          const dx = Math.abs(item.lane * LANE_WIDTH - s.playerX);
          const hitZ = item.type === 'train' ? 11.2 : 1.5;

          if (dx < 1.45 && Math.abs(item.z) < hitZ) {
            if (item.type === 'coin') {
              s.coins += 1;
              s.score += 15;
              setCoins(s.coins);
              setBankCoins((b) => b + 1);
              sfxRef.current.coin();
              scene.remove(item.mesh);
              items.splice(i, 1);
              continue;
            }
            if (item.type === 'boost') {
              s.score += 120;
              s.thanosZ = Math.min(8.8, s.thanosZ + 1.4);
              sfxRef.current.boost();
              scene.remove(item.mesh);
              items.splice(i, 1);
              continue;
            }

            if (item.type === 'pillar' && (s.playerY > 1.2 || s.sliding > 0)) continue;

            if (s.invincible <= 0) {
              s.lives -= 1;
              s.thanosZ = 4.8;
              s.alertTimer = 1.6;
              setThanosAlert(true);
              setLives(s.lives);
              s.shake = 0.75;
              scene.remove(item.mesh);
              items.splice(i, 1);

              if (s.lives <= 0) {
                s.status = 'gameover';
                sfxRef.current.crash();
                setStatus('gameover');
                setBestScore((prev) => {
                  const fin = Math.floor(s.score);
                  if (fin > prev) {
                    try {
                      localStorage.setItem('multiverse_3d_best', String(fin));
                    } catch {
                      // ignore
                    }
                    return fin;
                  }
                  return prev;
                });
              } else {
                s.invincible = 2.2;
                sfxRef.current.hurt();
              }
              continue;
            }
          }

          if (item.z > 24) {
            scene.remove(item.mesh);
            items.splice(i, 1);
          }
        }
      }

      renderer.render(scene, camera);
      raf = requestAnimationFrame(animate);
    };

    raf = requestAnimationFrame(animate);
    return () => {
      cancelAnimationFrame(raf);
      renderer.dispose();
    };
  }, []);

  const currentHero = HEROES[hero];
  const currentTheme = THEMES[theme];

  return (
    <div className="mx-auto max-w-md py-2 select-none">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <button
          onClick={() => {
            sfxRef.current.stopBeat();
            onBack();
          }}
          className={`flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold transition ${
            dark ? 'bg-white/10 hover:bg-white/20 text-white' : 'bg-slate-200 hover:bg-slate-300 text-slate-800'
          }`}
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </button>

        <div className="flex items-center gap-2.5 rounded-full bg-slate-900/90 px-3.5 py-1.5 text-xs font-extrabold text-white shadow">
          <span className="flex items-center gap-1 text-rose-400">
            <Heart className="h-3.5 w-3.5 fill-rose-500" /> {lives}
          </span>
          <span className="text-amber-400">● {bankCoins}</span>
          <span>{score}</span>
          <span className="flex items-center gap-1 text-emerald-400">
            <Trophy className="h-3.5 w-3.5" /> {bestScore}
          </span>
        </div>

        <button
          onClick={() => setMuted((m) => !m)}
          className={`flex items-center justify-center rounded-xl p-2 ${
            dark ? 'bg-white/10 text-white' : 'bg-slate-200 text-slate-800'
          }`}
        >
          {muted ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4 text-emerald-400" />}
        </button>
      </div>

      <div
        onTouchStart={(e) => {
          touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        }}
        onTouchEnd={(e) => {
          if (!touchStartRef.current) return;
          const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
          const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
          if (Math.abs(dx) > Math.abs(dy)) {
            if (dx < -24) moveLeft();
            if (dx > 24) moveRight();
          } else {
            if (dy < -24) doJump();
            if (dy > 24) doSlide();
          }
          touchStartRef.current = null;
        }}
        className="relative mx-auto h-[540px] w-full touch-none overflow-hidden rounded-2xl border-2 border-slate-700 bg-slate-900 shadow-2xl"
      >
        <div ref={mountRef} className="h-full w-full" />

        {status === 'playing' && (
          <>
            <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap items-center gap-1.5 rounded-md bg-black/65 px-2 py-1 text-[10px] font-bold text-white">
              <Music className="h-2.5 w-2.5 text-cyan-300" /> {muted ? 'MUTE' : 'SYNTH'}
              <span className={`rounded px-1 py-0.5 text-[9px] ${currentHero.badgeClass}`}>
                {currentHero.label}
              </span>
              <span className={`rounded px-1 py-0.5 text-[9px] ${currentTheme.badgeClass}`}>
                {currentTheme.label}
              </span>
              {thanosVisibleHud ? (
                <span className="rounded bg-purple-700/85 px-1 py-0.5 text-[9px] text-amber-200">
                  THANOS
                </span>
              ) : (
                <span className="rounded bg-emerald-700/85 px-1 py-0.5 text-[9px] text-white">
                  OUTRUN!
                </span>
              )}
            </div>

            <div className="pointer-events-none absolute right-3 top-3 rounded-md bg-black/65 px-2 py-1 text-[10px] font-bold text-cyan-300">
              {speedLabel} · Run {coins}
            </div>

            {thanosAlert && (
              <div className="pointer-events-none absolute left-1/2 top-12 -translate-x-1/2 rounded-full bg-purple-900/90 px-3 py-1 text-[10px] font-black tracking-wide text-amber-300 ring-1 ring-amber-300/60">
                THANOS CLOSING IN!
              </div>
            )}
          </>
        )}

        {status !== 'playing' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/75 p-4 text-center backdrop-blur-[2px]">
            <h3 className="text-2xl font-black tracking-tight text-amber-300 drop-shadow-[0_4px_0_#78350f]">
              {status === 'gameover' ? 'OUT OF LIVES' : 'MULTIVERSE RUSH 3D'}
            </h3>
            {status === 'gameover' ? (
              <p className="mt-1 text-xs font-bold text-white">
                Score {score} · Run Coins <span className="text-amber-300">{coins}</span> · Bank{' '}
                <span className="text-amber-300">{bankCoins}</span>
              </p>
            ) : (
              <p className="mt-1 text-[11px] font-semibold text-white/90">
                4 Themes · Coin Unlock Roster · Outrun Thanos at 500+
              </p>
            )}

            {/* Theme Selector */}
            <div className="mt-2.5 w-full max-w-[330px] rounded-xl bg-black/65 p-2 text-left">
              <div className="mb-1.5 flex items-center justify-between px-1 text-[10px] font-bold text-slate-300">
                <span className="flex items-center gap-1">
                  <Palette className="h-3 w-3 text-cyan-300" /> TRACK THEME
                </span>
                <button
                  onClick={() => setAutoTheme((a) => !a)}
                  className={`rounded px-1.5 py-0.5 text-[9px] font-extrabold ${
                    autoTheme ? 'bg-emerald-600 text-white' : 'bg-white/10 text-slate-300'
                  }`}
                >
                  {autoTheme ? 'AUTO CYCLE: ON' : 'AUTO CYCLE: OFF'}
                </button>
              </div>
              <div className="grid grid-cols-4 gap-1">
                {THEME_LIST.map((t) => {
                  const active = theme === t.id;
                  return (
                    <button
                      key={t.id}
                      onClick={() => {
                        setAutoTheme(false);
                        setTheme(t.id);
                      }}
                      className={`rounded-md px-1 py-1 text-[9px] font-extrabold transition ${
                        active ? `${t.badgeClass} ring-2 ring-white/80` : 'bg-white/10 text-slate-300 hover:bg-white/20'
                      }`}
                    >
                      {t.label.split(' ')[0]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Segmented Character Roster with Coin Lock */}
            <div className="mt-2 w-full max-w-[330px] rounded-xl bg-black/65 p-2 text-left">
              <div className="mb-1.5 flex items-center justify-between px-1 text-[10px] font-bold text-slate-300">
                <span>CHARACTER ROSTER ({unlocked.length}/{HERO_LIST.length})</span>
                <span className="text-amber-300">Bank: {bankCoins} coins</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {HERO_LIST.map((spec) => {
                  const isUnlocked = unlocked.includes(spec.id);
                  const isSelected = hero === spec.id;
                  const canAfford = bankCoins >= spec.unlockCoins;
                  return (
                    <button
                      key={spec.id}
                      onClick={() => handleSelectOrUnlockHero(spec)}
                      className={`flex items-center justify-between rounded-lg px-2 py-1.5 text-[10px] font-extrabold transition ${
                        isSelected && isUnlocked
                          ? `${spec.badgeClass} ring-2 ring-white/80`
                          : isUnlocked
                          ? 'bg-white/10 text-white hover:bg-white/20'
                          : canAfford
                          ? 'bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/70 hover:bg-amber-500/30'
                          : 'bg-slate-900/80 text-slate-500'
                      }`}
                    >
                      <span className="truncate">{spec.label}</span>
                      {isUnlocked ? (
                        <Unlock className="h-3 w-3 shrink-0 opacity-80" />
                      ) : (
                        <span className="ml-1 flex shrink-0 items-center gap-0.5 text-[9px]">
                          <Lock className="h-2.5 w-2.5" /> {spec.unlockCoins}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              onClick={startGame}
              className="mt-3 flex w-full max-w-[330px] items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 py-3 text-sm font-black tracking-wider text-slate-950 shadow-[0_4px_0_#92400e] transition active:translate-y-1"
            >
              {status === 'gameover' ? <RotateCcw className="h-4 w-4" /> : <Play className="h-4 w-4 fill-slate-950" />}
              {status === 'gameover' ? 'PLAY AGAIN' : 'PLAY'}
            </button>
          </div>
        )}
      </div>

      <div className="mt-3 grid grid-cols-4 gap-2">
        <button onClick={moveLeft} className="flex items-center justify-center rounded-xl bg-slate-800 py-3 text-white active:bg-slate-700">
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button onClick={doJump} className="flex items-center justify-center rounded-xl bg-amber-400 py-3 text-slate-950 active:bg-amber-300">
          <ArrowUp className="h-5 w-5" />
        </button>
        <button onClick={doSlide} className="flex items-center justify-center rounded-xl bg-amber-400 py-3 text-slate-950 active:bg-amber-300">
          <ArrowDown className="h-5 w-5" />
        </button>
        <button onClick={moveRight} className="flex items-center justify-center rounded-xl bg-slate-800 py-3 text-white active:bg-slate-700">
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}