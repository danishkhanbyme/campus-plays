import { useState, useEffect, useCallback, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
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
  Flame,
  Gauge,
} from 'lucide-react';

type NeonPreset = 'cyan' | 'magenta' | 'amber' | 'emerald';

interface ObstacleItem {
  id: number;
  lane: number; // -1, 0, 1
  z: number;
  kind: 'cone' | 'barrier' | 'boost';
  mesh: THREE.Object3D;
}

const NEON_COLORS: Record<NeonPreset, { hex: number; css: string; label: string }> = {
  cyan: { hex: 0x22d3ee, css: 'rgba(34,211,238,0.55)', label: 'CYAN' },
  magenta: { hex: 0xe879f9, css: 'rgba(232,121,249,0.55)', label: 'NEON PINK' },
  amber: { hex: 0xfbbf24, css: 'rgba(251,191,36,0.55)', label: 'GOLD' },
  emerald: { hex: 0x34d399, css: 'rgba(52,211,153,0.55)', label: 'TOXIC' },
};

const LANE_WIDTH = 2.85;
const BASE_SPEED = 28;
const MAX_SPEED = 68;

function useEngineAudio(muted: boolean) {
  const ctxRef = useRef<AudioContext | null>(null);
  const osc1Ref = useRef<OscillatorNode | null>(null);
  const osc2Ref = useRef<OscillatorNode | null>(null);
  const subRef = useRef<OscillatorNode | null>(null);
  const filterRef = useRef<BiquadFilterNode | null>(null);
  const masterRef = useRef<GainNode | null>(null);
  const screechGainRef = useRef<GainNode | null>(null);
  const screechOscRef = useRef<OscillatorNode | null>(null);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  const ensureEngine = useCallback(() => {
    if (ctxRef.current) {
      if (ctxRef.current.state === 'suspended') ctxRef.current.resume();
      return;
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    ctxRef.current = ctx;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    filter.Q.value = 3.2;

    const master = ctx.createGain();
    master.gain.value = 0.0001;

    const osc1 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.value = 58;

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.value = 116;

    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.value = 36;

    osc1.connect(filter);
    osc2.connect(filter);
    sub.connect(filter);
    filter.connect(master);
    master.connect(ctx.destination);

    osc1.start();
    osc2.start();
    sub.start();

    // Tire screech layer
    const screechOsc = ctx.createOscillator();
    screechOsc.type = 'sawtooth';
    screechOsc.frequency.value = 1180;
    const screechFilter = ctx.createBiquadFilter();
    screechFilter.type = 'bandpass';
    screechFilter.frequency.value = 1450;
    screechFilter.Q.value = 6;
    const screechGain = ctx.createGain();
    screechGain.gain.value = 0.0001;
    screechOsc.connect(screechFilter);
    screechFilter.connect(screechGain);
    screechGain.connect(ctx.destination);
    screechOsc.start();

    osc1Ref.current = osc1;
    osc2Ref.current = osc2;
    subRef.current = sub;
    filterRef.current = filter;
    masterRef.current = master;
    screechOscRef.current = screechOsc;
    screechGainRef.current = screechGain;
  }, []);

  const setTelemetry = useCallback((active: boolean, speedRatio: number, drifting: boolean) => {
    const ctx = ctxRef.current;
    const master = masterRef.current;
    const filter = filterRef.current;
    if (!ctx || !master || !filter) return;
    const now = ctx.currentTime;

    if (mutedRef.current || !active) {
      master.gain.setTargetAtTime(0.0001, now, 0.08);
      screechGainRef.current?.gain.setTargetAtTime(0.0001, now, 0.05);
      return;
    }

    const gearCycle = (speedRatio * 3.2) % 1;
    const baseFreq = 54 + speedRatio * 78 + gearCycle * 28;
    osc1Ref.current?.frequency.setTargetAtTime(baseFreq, now, 0.06);
    osc2Ref.current?.frequency.setTargetAtTime(baseFreq * 1.98, now, 0.06);
    subRef.current?.frequency.setTargetAtTime(34 + speedRatio * 24, now, 0.08);
    filter.frequency.setTargetAtTime(340 + speedRatio * 1450, now, 0.07);
    master.gain.setTargetAtTime(0.085, now, 0.1);

    const targetScreech = drifting ? 0.032 : 0.0001;
    screechGainRef.current?.gain.setTargetAtTime(targetScreech, now, 0.05);
    screechOscRef.current?.frequency.setTargetAtTime(drifting ? 1240 + speedRatio * 260 : 1100, now, 0.08);
  }, []);

  const playOneShot = useCallback(
    (freq: number, dur: number, type: OscillatorType, endFreq: number, vol: number) => {
      if (mutedRef.current) return;
      ensureEngine();
      const ctx = ctxRef.current;
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);
      g.gain.setValueAtTime(vol, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    },
    [ensureEngine]
  );

  const stopAll = useCallback(() => {
    const ctx = ctxRef.current;
    if (!ctx || !masterRef.current) return;
    const now = ctx.currentTime;
    masterRef.current.gain.setTargetAtTime(0.0001, now, 0.05);
    screechGainRef.current?.gain.setTargetAtTime(0.0001, now, 0.05);
  }, []);

  useEffect(() => () => stopAll(), [stopAll]);

  return {
    ensureEngine,
    setTelemetry,
    stopAll,
    steer: () => playOneShot(260, 0.06, 'sine', 340, 0.05),
    boost: () => playOneShot(420, 0.24, 'sawtooth', 1180, 0.09),
    hit: () => playOneShot(145, 0.28, 'triangle', 42, 0.16),
  };
}

// Procedural asphalt height -> normal map for real micro-grain lighting
function createAsphaltMaps() {
  const size = 256;
  const hCanvas = document.createElement('canvas');
  hCanvas.width = size;
  hCanvas.height = size;
  const hCtx = hCanvas.getContext('2d');
  if (!hCtx) {
    const fallback = new THREE.CanvasTexture(hCanvas);
    return { map: fallback, normalMap: fallback };
  }

  const img = hCtx.createImageData(size, size);
  const heights = new Float32Array(size * size);
  for (let i = 0; i < size * size; i++) {
    const grain = Math.random();
    const aggregate = Math.sin(i * 0.37) * 0.12 + 0.5;
    const h = Math.min(1, Math.max(0, grain * 0.72 + aggregate * 0.28));
    heights[i] = h;
    const c = Math.floor(38 + h * 34);
    img.data[i * 4] = c;
    img.data[i * 4 + 1] = c + 2;
    img.data[i * 4 + 2] = c + 7;
    img.data[i * 4 + 3] = 255;
  }
  hCtx.putImageData(img, 0, 0);

  const nCanvas = document.createElement('canvas');
  nCanvas.width = size;
  nCanvas.height = size;
  const nCtx = nCanvas.getContext('2d');
  if (!nCtx) {
    const fallback = new THREE.CanvasTexture(nCanvas);
    return { map: fallback, normalMap: fallback };
  }

  const nImg = nCtx.createImageData(size, size);
  const strength = 3.2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const ym = (y - 1 + size) % size;
      const yp = (y + 1) % size;
      const dX = (heights[y * size + xp] - heights[y * size + xm]) * strength;
      const dY = (heights[yp * size + x] - heights[ym * size + x]) * strength;
      const len = Math.hypot(dX, dY, 1);
      const idx = (y * size + x) * 4;
      nImg.data[idx] = Math.floor(((-dX / len) * 0.5 + 0.5) * 255);
      nImg.data[idx + 1] = Math.floor(((-dY / len) * 0.5 + 0.5) * 255);
      nImg.data[idx + 2] = Math.floor(((1 / len) * 0.5 + 0.5) * 255);
      nImg.data[idx + 3] = 255;
    }
  }
  nCtx.putImageData(nImg, 0, 0);

  const map = new THREE.CanvasTexture(hCanvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 36);

  const normalMap = new THREE.CanvasTexture(nCanvas);
  normalMap.wrapS = normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(3, 36);

  return { map, normalMap };
}

function createContactShadowTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(c);
  ctx.clearRect(0, 0, 128, 256);
  const grad = ctx.createRadialGradient(64, 128, 12, 64, 128, 66);
  grad.addColorStop(0, 'rgba(0,0,0,0.82)');
  grad.addColorStop(0.65, 'rgba(0,0,0,0.42)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 256);
  return new THREE.CanvasTexture(c);
}

function buildCustomBodyKitCar(neonHex: number) {
  const root = new THREE.Group();
  const chassis = new THREE.Group(); // receives suspension pitch, roll & bump
  root.add(chassis);

  // Contact shadow directly under the car
  const shadowMat = new THREE.MeshBasicMaterial({
    map: createContactShadowTexture(),
    transparent: true,
    depthWrite: false,
  });
  const contactShadow = new THREE.Mesh(new THREE.PlaneGeometry(2.65, 5.1), shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.set(0, 0.03, 0);
  root.add(contactShadow);

  // Neon underglow plane
  const underglowMat = new THREE.MeshBasicMaterial({
    color: neonHex,
    transparent: true,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const underglow = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 4.35), underglowMat);
  underglow.rotation.x = -Math.PI / 2;
  underglow.position.set(0, 0.11, 0);
  chassis.add(underglow);

  // Clearcoat metallic paint
  const paintMat = new THREE.MeshPhysicalMaterial({
    color: 0xdc2626,
    metalness: 0.72,
    roughness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const carbonMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    metalness: 0.45,
    roughness: 0.48,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x090d16,
    metalness: 0.1,
    roughness: 0.06,
    transmission: 0.25,
    transparent: true,
    opacity: 0.88,
  });

  // Lower body & widebody kit
  const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.56, 4.35), paintMat);
  lowerBody.position.set(0, 0.56, 0);
  lowerBody.castShadow = true;
  chassis.add(lowerBody);

  // Cabin
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.48, 2.05), glassMat);
  cabin.position.set(0, 1.04, 0.18);
  chassis.add(cabin);

  // Front splitter (custom body kit)
  const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.1, 0.55), carbonMat);
  splitter.position.set(0, 0.26, -2.22);
  chassis.add(splitter);

  // Side skirts
  [-1.06, 1.06].forEach((x) => {
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 2.85), carbonMat);
    skirt.position.set(x, 0.3, 0.05);
    chassis.add(skirt);
  });

  // Rear diffuser + GT wing
  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.24, 0.42), carbonMat);
  diffuser.position.set(0, 0.36, 2.15);
  chassis.add(diffuser);

  const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.09, 0.38), carbonMat);
  wingBlade.position.set(0, 1.24, 1.98);
  wingBlade.rotation.x = 0.14;
  chassis.add(wingBlade);

  [-0.78, 0.78].forEach((x) => {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 0.22), carbonMat);
    strut.position.set(x, 1.0, 1.98);
    chassis.add(strut);
  });

  // Twin exhaust tips + flame cones
  const flameMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
  });
  const flames: THREE.Mesh[] = [];
  [-0.52, 0.52].forEach((x) => {
    const pipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, 0.35, 10),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.9, roughness: 0.2 })
    );
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(x, 0.36, 2.34);
    chassis.add(pipe);

    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.65, 10), flameMat);
    flame.rotation.x = Math.PI / 2;
    flame.position.set(x, 0.36, 2.72);
    chassis.add(flame);
    flames.push(flame);
  });

  // Headlights & taillights
  const hlMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
  const tlMat = new THREE.MeshBasicMaterial({ color: 0xff2a55 });
  [-0.72, 0.72].forEach((x) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.08), hlMat);
    hl.position.set(x, 0.66, -2.18);
    chassis.add(hl);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.14, 0.08), tlMat);
    tl.position.set(x, 0.68, 2.18);
    chassis.add(tl);
  });

  // 4 wheels
  const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.36, 18);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.82 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 });

  const wheelCoords: [number, number, number][] = [
    [-1.08, 0.42, -1.42],
    [1.08, 0.42, -1.42],
    [-1.08, 0.42, 1.42],
    [1.08, 0.42, 1.42],
  ];
  const wheels: THREE.Mesh[] = wheelCoords.map(([x, y, z]) => {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(x, y, z);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.38, 10).rotateZ(Math.PI / 2), rimMat);
    w.add(rim);
    root.add(w);
    return w;
  });

  root.userData = { chassis, underglowMat, flames, flameMat, wheels };
  return root;
}

function buildObstacle(kind: 'cone' | 'barrier' | 'boost') {
  const g = new THREE.Group();
  if (kind === 'boost') {
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.12, 3.6),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee })
    );
    pad.position.y = 0.08;
    g.add(pad);
    return g;
  }
  if (kind === 'cone') {
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(0.42, 1.05, 12),
      new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 })
    );
    cone.position.y = 0.52;
    g.add(cone);
    return g;
  }
  const barrier = new THREE.Mesh(
    new THREE.BoxGeometry(2.35, 1.05, 0.72),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.45 })
  );
  barrier.position.y = 0.52;
  barrier.castShadow = true;
  g.add(barrier);
  return g;
}

export default function CarGame({ dark, onBack }: { dark: boolean; onBack: () => void }) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [status, setStatus] = useState<'menu' | 'playing' | 'gameover'>('menu');
  const [neon, setNeon] = useState<NeonPreset>('cyan');
  const [muted, setMuted] = useState(false);
  const [score, setScore] = useState(0);
  const [kmh, setKmh] = useState(0);
  const [best, setBest] = useState(() => {
    try {
      return Number(localStorage.getItem('campus_car_best') || '0');
    } catch {
      return 0;
    }
  });

  const audio = useEngineAudio(muted);
  const audioRef = useRef(audio);
  audioRef.current = audio;

  const stateRef = useRef({
    status: 'menu' as 'menu' | 'playing' | 'gameover',
    neon: 'cyan' as NeonPreset,
    lane: 0,
    x: 0,
    vx: 0,
    pitch: 0,
    roll: 0,
    bump: 0,
    speed: BASE_SPEED,
    boostTimer: 0,
    score: 0,
    spawnTimer: 0.35,
    shake: 0,
    resetFlag: false,
    neonDirty: false,
    brakeHeld: false,
  });

  const touchRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    stateRef.current.neon = neon;
    stateRef.current.neonDirty = true;
  }, [neon]);

  useEffect(() => {
    stateRef.current.status = status;
    if (status !== 'playing') audioRef.current.stopAll();
  }, [status]);

  const steerLeft = useCallback(() => {
    const s = stateRef.current;
    if (s.status !== 'playing' || s.lane <= -1) return;
    s.lane -= 1;
    s.roll = -0.22;
    audioRef.current.steer();
  }, []);

  const steerRight = useCallback(() => {
    const s = stateRef.current;
    if (s.status !== 'playing' || s.lane >= 1) return;
    s.lane += 1;
    s.roll = 0.22;
    audioRef.current.steer();
  }, []);

  const triggerNitro = useCallback(() => {
    const s = stateRef.current;
    if (s.status !== 'playing') return;
    s.boostTimer = 1.6;
    s.pitch = -0.11;
    audioRef.current.boost();
  }, []);

  const startGame = useCallback(() => {
    const s = stateRef.current;
    s.status = 'playing';
    s.lane = 0;
    s.x = 0;
    s.vx = 0;
    s.pitch = 0;
    s.roll = 0;
    s.bump = 0;
    s.speed = BASE_SPEED;
    s.boostTimer = 0;
    s.score = 0;
    s.spawnTimer = 0.3;
    s.shake = 0;
    s.resetFlag = true;
    setScore(0);
    setKmh(95);
    setStatus('playing');
    audioRef.current.ensureEngine();
    audioRef.current.boost();
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') steerLeft();
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') steerRight();
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') triggerNitro();
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') stateRef.current.brakeHeld = true;
      if (e.key === ' ' && stateRef.current.status !== 'playing') startGame();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') stateRef.current.brakeHeld = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [steerLeft, steerRight, triggerNitro, startGame]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 420;
    const height = 540;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x090d16);
    scene.fog = new THREE.FogExp2(0x111827, 0.0085);

    const camera = new THREE.PerspectiveCamera(62, width / height, 0.1, 190);
    camera.position.set(0, 3.6, 8.8);
    camera.lookAt(0, 1.0, -18);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    // HDRI-like studio environment reflections via PMREMGenerator
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Lighting
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 0.95);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.2);
    keyLight.position.set(10, 22, 12);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    scene.add(keyLight);

    // Normal-mapped asphalt track
    const { map: roadMap, normalMap: roadNormal } = createAsphaltMaps();
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(11.4, 200),
      new THREE.MeshStandardMaterial({
        map: roadMap,
        normalMap: roadNormal,
        normalScale: new THREE.Vector2(1.4, 1.4),
        roughness: 0.72,
        metalness: 0.12,
      })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0, -76);
    road.receiveShadow = true;
    scene.add(road);

    // Lane markings
    const dashes: THREE.Mesh[] = [];
    const dashGeo = new THREE.PlaneGeometry(0.16, 3.2);
    const dashMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.75 });
    for (let i = 0; i < 24; i++) {
      [-1.42, 1.42].forEach((x) => {
        const d = new THREE.Mesh(dashGeo, dashMat);
        d.rotation.x = -Math.PI / 2;
        d.position.set(x, 0.02, -i * 7.5 + 12);
        scene.add(d);
        dashes.push(d);
      });
    }

    // Highway barriers + lamps
    const sideProps: THREE.Object3D[] = [];
    const railGeo = new THREE.BoxGeometry(0.32, 0.82, 14);
    const railMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5, roughness: 0.5 });
    for (let i = 0; i < 14; i++) {
      const z = -i * 14 + 12;
      [-6.1, 6.1].forEach((x) => {
        const r = new THREE.Mesh(railGeo, railMat);
        r.position.set(x, 0.4, z);
        scene.add(r);
        sideProps.push(r);
      });
    }

    const carMesh = buildCustomBodyKitCar(NEON_COLORS[stateRef.current.neon].hex);
    scene.add(carMesh);

    const obstacles: ObstacleItem[] = [];
    let nextId = 1;

    const clearObstacles = () => {
      while (obstacles.length) {
        const it = obstacles.pop();
        if (it) scene.remove(it.mesh);
      }
    };

    const spawnObstacle = () => {
      
      const lane = [-1, 0, 1][Math.floor(Math.random() * 3)];
      const roll = Math.random();
      const kind: ObstacleItem['kind'] = roll < 0.22 ? 'boost' : roll < 0.58 ? 'cone' : 'barrier';
      const mesh = buildObstacle(kind);
      mesh.position.set(lane * LANE_WIDTH, 0, -108);
      scene.add(mesh);
      obstacles.push({ id: nextId++, lane, z: -108, kind, mesh });
    };

    let raf = 0;
    let lastTime = performance.now();

    const animate = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const s = stateRef.current;

      if (s.resetFlag) {
        s.resetFlag = false;
        clearObstacles();
      }

      const parts = carMesh.userData as {
        chassis: THREE.Group;
        underglowMat: THREE.MeshBasicMaterial;
        flames: THREE.Mesh[];
        flameMat: THREE.MeshBasicMaterial;
        wheels: THREE.Mesh[];
      };

      if (s.neonDirty) {
        s.neonDirty = false;
        parts.underglowMat.color.setHex(NEON_COLORS[s.neon].hex);
      }

      // Speed & boost physics
      if (s.status === 'playing') {
        if (s.boostTimer > 0) s.boostTimer = Math.max(0, s.boostTimer - dt);
        const targetSpeed = Math.min(
          MAX_SPEED,
          BASE_SPEED + s.score * 0.02 + (s.boostTimer > 0 ? 18 : 0) - (s.brakeHeld ? 10 : 0)
        );
        s.speed += (targetSpeed - s.speed) * Math.min(1, 5.5 * dt);
        s.score += s.speed * dt * 0.42;
        setScore(Math.floor(s.score));
        setKmh(Math.round(s.speed * 3.4));
      } else {
        s.speed = 16;
        setKmh(0);
      }

      const speedRatio = (s.speed - BASE_SPEED) / (MAX_SPEED - BASE_SPEED);
      const isDrifting = s.status === 'playing' && Math.abs(s.x - s.lane * LANE_WIDTH) > 0.45;
      audioRef.current.setTelemetry(s.status === 'playing', Math.max(0, speedRatio), isDrifting);

      // Scroll road normal map & lane dashes
      roadMap.offset.y -= s.speed * dt * 0.065;
      roadNormal.offset.y -= s.speed * dt * 0.065;
      for (const d of dashes) {
        d.position.z += s.speed * dt;
        if (d.position.z > 16) d.position.z -= 24 * 7.5;
      }
      for (const sp of sideProps) {
        sp.position.z += s.speed * dt;
        if (sp.position.z > 18) sp.position.z -= 14 * 14;
      }

      // Lateral & suspension spring physics
      const targetX = s.lane * LANE_WIDTH;
      const dxLane = targetX - s.x;
      s.x += dxLane * Math.min(1, 11.5 * dt);

      const targetRoll = THREE.MathUtils.clamp(dxLane * -0.095, -0.24, 0.24);
      const targetPitch = s.boostTimer > 0 ? -0.08 : s.brakeHeld ? 0.06 : -0.015;
      s.roll += (targetRoll - s.roll) * Math.min(1, 10 * dt);
      s.pitch += (targetPitch - s.pitch) * Math.min(1, 8 * dt);
      s.bump *= Math.pow(0.02, dt);

      carMesh.position.set(s.x, 0, 0);
      carMesh.rotation.y = dxLane * -0.075;
      parts.chassis.rotation.z = s.roll;
      parts.chassis.rotation.x = s.pitch;
      parts.chassis.position.y = Math.sin(now * 0.024) * 0.022 + s.bump;

      // Wheel spin & exhaust flame
      for (const w of parts.wheels) w.rotation.x -= s.speed * dt * 1.9;
      const flameOpacity = s.boostTimer > 0 ? 0.85 : 0.0;
      parts.flameMat.opacity += (flameOpacity - parts.flameMat.opacity) * Math.min(1, 14 * dt);
      for (const f of parts.flames) f.scale.set(1, 0.7 + Math.random() * 0.65, 1);

      // Obstacles & collisions
      if (s.status === 'playing') {
        s.spawnTimer -= dt;
        if (s.spawnTimer <= 0) {
          s.spawnTimer = Math.max(0.46, 0.92 - speedRatio * 0.42);
          spawnObstacle();
        }

        for (let i = obstacles.length - 1; i >= 0; i--) {
          const ob = obstacles[i];
          ob.z += s.speed * dt;
          ob.mesh.position.z = ob.z;

          if (Math.abs(ob.lane * LANE_WIDTH - s.x) < 1.55 && Math.abs(ob.z) < 2.6) {
            if (ob.kind === 'boost') {
              s.boostTimer = 1.8;
              s.score += 120;
              audioRef.current.boost();
              scene.remove(ob.mesh);
              obstacles.splice(i, 1);
              continue;
            }
            s.shake = 0.85;
            s.bump = 0.22;
            s.status = 'gameover';
            audioRef.current.hit();
            setStatus('gameover');
            setBest((prev) => {
              const fin = Math.floor(s.score);
              if (fin > prev) {
                try {
                  localStorage.setItem('campus_car_best', String(fin));
                } catch {
                  // ignore
                }
                return fin;
              }
              return prev;
            });
            break;
          }

          if (ob.z > 18) {
            scene.remove(ob.mesh);
            obstacles.splice(i, 1);
          }
        }
      }

      // Motion-blur feel via FOV kick + damped camera lag
      const targetFov = 62 + Math.max(0, speedRatio) * 14 + (s.boostTimer > 0 ? 6 : 0);
      camera.fov += (targetFov - camera.fov) * Math.min(1, 7 * dt);
      camera.updateProjectionMatrix();

      if (s.shake > 0) s.shake *= Math.pow(0.02, dt);
      const sx = (Math.random() - 0.5) * s.shake;
      const sy = (Math.random() - 0.5) * s.shake;
      camera.position.set(s.x * 0.62 + sx, 3.65 + sy, 8.9);
      camera.lookAt(s.x * 0.42, 1.05, -18);

      renderer.render(scene, camera);
      raf = requestAnimationFrame(animate);
    };

    raf = requestAnimationFrame(animate);
    return () => {
      cancelAnimationFrame(raf);
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, []);

  const neonSpec = NEON_COLORS[neon];
  const blurOpacity = status === 'playing' ? Math.min(0.75, Math.max(0, (kmh - 115) / 140)) : 0;

  return (
    <div className="mx-auto max-w-md py-2 select-none">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <button
          onClick={() => {
            audioRef.current.stopAll();
            onBack();
          }}
          className={`flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold transition ${
            dark ? 'bg-white/10 hover:bg-white/20 text-white' : 'bg-slate-200 hover:bg-slate-300 text-slate-800'
          }`}
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </button>

        <div className="flex items-center gap-3 rounded-full bg-slate-900/90 px-3.5 py-1.5 text-xs font-extrabold text-white shadow">
          <span className="flex items-center gap-1 text-cyan-300">
            <Gauge className="h-3.5 w-3.5" /> {kmh} km/h
          </span>
          <span>{score}</span>
          <span className="flex items-center gap-1 text-amber-400">
            <Trophy className="h-3.5 w-3.5" /> {best}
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
          touchRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        }}
        onTouchEnd={(e) => {
          if (!touchRef.current) return;
          const dx = e.changedTouches[0].clientX - touchRef.current.x;
          const dy = e.changedTouches[0].clientY - touchRef.current.y;
          if (Math.abs(dx) > Math.abs(dy)) {
            if (dx < -22) steerLeft();
            if (dx > 22) steerRight();
          } else if (dy < -22) {
            triggerNitro();
          }
          touchRef.current = null;
        }}
        className="relative mx-auto h-[540px] w-full touch-none overflow-hidden rounded-2xl border-2 border-slate-700 bg-slate-950 shadow-2xl"
      >
        <div ref={mountRef} className="h-full w-full" />

        {/* Speed-reactive motion blur radial vignette */}
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-150"
          style={{
            opacity: blurOpacity,
            background: `radial-gradient(circle at 50% 52%, transparent 44%, ${neonSpec.css} 100%)`,
          }}
        />

        {status === 'playing' && (
          <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-1.5 rounded-md bg-black/65 px-2.5 py-1 text-[10px] font-extrabold text-white">
            <Flame className="h-3 w-3 text-cyan-300" /> {neonSpec.label} UNDERGLOW · HDRI
          </div>
        )}

        {status !== 'playing' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/75 p-5 text-center backdrop-blur-[2px]">
            <h3 className="text-3xl font-black tracking-tight text-cyan-300">APEX DRIFT 3D</h3>
            <p className="mt-1 text-xs text-slate-300">
              HDRI · Normal Map · Contact Shadow · Body Kit · Underglow · Suspension · Synth Audio
            </p>

            <div className="mt-4 flex gap-1.5 rounded-xl bg-black/60 p-1.5">
              {(Object.keys(NEON_COLORS) as NeonPreset[]).map((k) => (
                <button
                  key={k}
                  onClick={() => setNeon(k)}
                  className={`rounded-lg px-2.5 py-1.5 text-[10px] font-extrabold transition ${
                    neon === k ? 'bg-white text-slate-950' : 'text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {NEON_COLORS[k].label}
                </button>
              ))}
            </div>

            {status === 'gameover' && (
              <p className="mt-3 text-sm font-bold text-amber-300">Crashed · Score {score}</p>
            )}

            <button
              onClick={startGame}
              className="mt-4 flex w-full max-w-[260px] items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-cyan-300 to-cyan-500 py-3.5 text-sm font-black tracking-wider text-slate-950 shadow-[0_4px_0_#0e7490] active:translate-y-1"
            >
              {status === 'gameover' ? <RotateCcw className="h-4 w-4" /> : <Play className="h-4 w-4 fill-slate-950" />}
              {status === 'gameover' ? 'RACE AGAIN' : 'START RACE'}
            </button>
          </div>
        )}
      </div>

      <div className="mt-3 grid grid-cols-4 gap-2">
        <button onClick={steerLeft} className="flex items-center justify-center rounded-xl bg-slate-800 py-3 text-white active:bg-slate-700">
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button onClick={triggerNitro} className="flex items-center justify-center rounded-xl bg-cyan-400 py-3 text-slate-950 active:bg-cyan-300">
          <ArrowUp className="h-5 w-5" />
        </button>
        <button
          onPointerDown={() => (stateRef.current.brakeHeld = true)}
          onPointerUp={() => (stateRef.current.brakeHeld = false)}
          onPointerLeave={() => (stateRef.current.brakeHeld = false)}
          className="flex items-center justify-center rounded-xl bg-amber-400 py-3 text-slate-950 active:bg-amber-300"
        >
          <ArrowDown className="h-5 w-5" />
        </button>
        <button onClick={steerRight} className="flex items-center justify-center rounded-xl bg-slate-800 py-3 text-white active:bg-slate-700">
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}