import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import * as THREE from 'three';
import {
  ArrowDown,
  ArrowUp,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Trophy,
  Volume2,
  VolumeX,
  Wrench,
  Zap,
} from 'lucide-react';

const ADMIN_UNLOCK_ALL = true;

export type MapId = 'city' | 'forest' | 'desert' | 'coastal';
export type GearMode = 'auto' | 'manual';
export type SpoilerMod = 'stock' | 'lip' | 'gt' | 'swan';
export type UnderglowMod = 'off' | 'cyan' | 'red' | 'purple' | 'green';

export interface CarMods {
  engineStage: 0 | 1 | 2 | 3;
  spoiler: SpoilerMod;
  rimColor: number;
  underglow: UnderglowMod;
}

const DEFAULT_MODS: CarMods = {
  engineStage: 0,
  spoiler: 'stock',
  rimColor: 0xd4d8e1,
  underglow: 'off',
};

const RIM_OPTIONS = [
  { name: 'Alloy', hex: 0xd4d8e1, css: '#d4d8e1' },
  { name: 'Matte Black', hex: 0x181b21, css: '#181b21' },
  { name: 'Gold', hex: 0xd4af37, css: '#d4af37' },
  { name: 'Bronze', hex: 0x9a6b3e, css: '#9a6b3e' },
] as const;

const UNDERGLOW_OPTIONS: Array<{ id: UnderglowMod; name: string; hex: number; css: string }> = [
  { id: 'off', name: 'Off', hex: 0x000000, css: '#334155' },
  { id: 'cyan', name: 'Cyan', hex: 0x06b6d4, css: '#06b6d4' },
  { id: 'red', name: 'Red', hex: 0xef4444, css: '#ef4444' },
  { id: 'purple', name: 'Purple', hex: 0xa855f7, css: '#a855f7' },
  { id: 'green', name: 'Green', hex: 0x22c55e, css: '#22c55e' },
];

export interface SoundProfile {
  label: string;
  cylinders: number;
  induction: 'turbo' | 'bigturbo' | 'supercharger' | 'quadturbo' | 'na';
  idleHz: number;
  redlineHz: number;
  bovFlutter: boolean;
}

export interface CarData {
  id: string;
  name: string;
  tagline: string;
  topSpeedKmh: number;
  accelMs2: number;
  handling: number;
  gears: number;
  colors: string[];
  bodyStyle:
    | 'hatch'
    | 'mid'
    | 'coupe'
    | 'jdm'
    | 'gt3'
    | 'gtr'
    | 'muscle'
    | 'hyper'
    | 'aero';
  spoiler: 'hatch' | 'lip' | 'gt' | 'supra' | 'swan' | 'hyper' | 'jesko';
  taillightStyle:
    | 'golf'
    | 'r8'
    | 'm4'
    | 'quad'
    | 'strip'
    | 'gtr'
    | 'muscle'
    | 'chiron'
    | 'jesko';
  exhaustStyle: 'quadOuter' | 'dualOval' | 'singleCannon' | 'dualCenter' | 'quadCenter';
  rimColor: number;
  caliperColor: number;
  spokeCount: number;
  length: number;
  width: number;
  wheelR: number;
  skirtY: number;
  beltY: number;
  roofY: number;
  noseY: number;
  cabinFrontRatio: number;
  cabinRearRatio: number;
  sound: SoundProfile;
}

export interface CarGamesProps {
  dark?: boolean;
  onBack?: () => void;
  isAdmin?: boolean;
}

const SAVE_KEY = 'campus_plays_car_games_v8_clean';
const RIVAL_LANES = [-4.8, 1.6, 4.8] as const;
const PLAYER_START_X = -1.6;
const ROAD_WIDTH = 14.8;
const ROAD_TILE_LEN = 22;
const PROP_LOOP_LEN = 280;
const RACE_DISTANCE_M = 2000;

const CARS: CarData[] = [
  {
    id: 'vw',
    name: 'VW Golf R',
    tagline: 'Hot Hatch • AWD Grip',
    topSpeedKmh: 268,
    accelMs2: 14.8,
    handling: 8.8,
    gears: 7,
    colors: ['#1d4ed8', '#e5e7eb', '#0f172a', '#b91c1c', '#0284c7', '#475569'],
    bodyStyle: 'hatch',
    spoiler: 'hatch',
    taillightStyle: 'golf',
    exhaustStyle: 'quadOuter',
    rimColor: 0xd4d8e1,
    caliperColor: 0x2563eb,
    spokeCount: 5,
    length: 4.28,
    width: 1.9,
    wheelR: 0.34,
    skirtY: 0.24,
    beltY: 0.9,
    roofY: 1.4,
    noseY: 0.64,
    cabinFrontRatio: 0.22,
    cabinRearRatio: -0.44,
    sound: { label: '2.0L Turbo I4 • DSG Farts', cylinders: 4, induction: 'turbo', idleHz: 60, redlineHz: 245, bovFlutter: false },
  },
  {
    id: 'audi',
    name: 'Audi R8 V10',
    tagline: 'Mid-Engine • V10 Howl',
    topSpeedKmh: 332,
    accelMs2: 18.4,
    handling: 9.2,
    gears: 7,
    colors: ['#f1f5f9', '#b91c1c', '#eab308', '#334155', '#0369a1', '#111827'],
    bodyStyle: 'mid',
    spoiler: 'lip',
    taillightStyle: 'r8',
    exhaustStyle: 'dualOval',
    rimColor: 0x3b4252,
    caliperColor: 0xdc2626,
    spokeCount: 7,
    length: 4.44,
    width: 2.04,
    wheelR: 0.34,
    skirtY: 0.2,
    beltY: 0.84,
    roofY: 1.21,
    noseY: 0.56,
    cabinFrontRatio: 0.28,
    cabinRearRatio: -0.34,
    sound: { label: '5.2L NA V10 Scream', cylinders: 10, induction: 'na', idleHz: 78, redlineHz: 375, bovFlutter: false },
  },
  {
    id: 'bmw',
    name: 'BMW M4 GT',
    tagline: 'Track Coupe • Metallic I6',
    topSpeedKmh: 312,
    accelMs2: 17.2,
    handling: 9.0,
    gears: 8,
    colors: ['#166534', '#0b1120', '#ca8a04', '#e2e8f0', '#991b1b', '#1d4ed8'],
    bodyStyle: 'coupe',
    spoiler: 'swan',
    taillightStyle: 'm4',
    exhaustStyle: 'quadOuter',
    rimColor: 0x262930,
    caliperColor: 0xeab308,
    spokeCount: 6,
    length: 4.68,
    width: 1.98,
    wheelR: 0.35,
    skirtY: 0.22,
    beltY: 0.88,
    roofY: 1.32,
    noseY: 0.62,
    cabinFrontRatio: 0.16,
    cabinRearRatio: -0.34,
    sound: { label: 'S58 3.0L Metallic I6', cylinders: 6, induction: 'turbo', idleHz: 66, redlineHz: 298, bovFlutter: false },
  },
  {
    id: 'supra',
    name: 'Toyota Supra MK4',
    tagline: 'JDM Legend • 2JZ STUTUTU',
    topSpeedKmh: 326,
    accelMs2: 18.0,
    handling: 8.7,
    gears: 6,
    colors: ['#ea580c', '#dc2626', '#f8fafc', '#18181b', '#eab308', '#0284c7'],
    bodyStyle: 'jdm',
    spoiler: 'supra',
    taillightStyle: 'quad',
    exhaustStyle: 'singleCannon',
    rimColor: 0xc2a166,
    caliperColor: 0xef4444,
    spokeCount: 5,
    length: 4.52,
    width: 1.96,
    wheelR: 0.34,
    skirtY: 0.21,
    beltY: 0.86,
    roofY: 1.25,
    noseY: 0.56,
    cabinFrontRatio: 0.1,
    cabinRearRatio: -0.37,
    sound: { label: '2JZ-GTE Big Turbo • STUTUTU', cylinders: 6, induction: 'bigturbo', idleHz: 62, redlineHz: 282, bovFlutter: true },
  },
  {
    id: 'porsche',
    name: 'Porsche 911 GT3',
    tagline: '9000 RPM • Track Scalpel',
    topSpeedKmh: 322,
    accelMs2: 19.2,
    handling: 9.8,
    gears: 7,
    colors: ['#0284c7', '#f1f5f9', '#dc2626', '#eab308', '#059669', '#1e293b'],
    bodyStyle: 'gt3',
    spoiler: 'swan',
    taillightStyle: 'strip',
    exhaustStyle: 'dualCenter',
    rimColor: 0x9ca3af,
    caliperColor: 0xfacc15,
    spokeCount: 8,
    length: 4.56,
    width: 2.02,
    wheelR: 0.35,
    skirtY: 0.21,
    beltY: 0.86,
    roofY: 1.26,
    noseY: 0.58,
    cabinFrontRatio: 0.2,
    cabinRearRatio: -0.38,
    sound: { label: '4.0L Flat-6 • 9000 RPM', cylinders: 6, induction: 'na', idleHz: 84, redlineHz: 405, bovFlutter: false },
  },
  {
    id: 'gtr',
    name: 'Nissan GT-R R35',
    tagline: 'Godzilla • AWD Launch',
    topSpeedKmh: 336,
    accelMs2: 19.8,
    handling: 9.1,
    gears: 6,
    colors: ['#cbd5e1', '#991b1b', '#1d4ed8', '#111827', '#ea580c', '#334155'],
    bodyStyle: 'gtr',
    spoiler: 'gt',
    taillightStyle: 'gtr',
    exhaustStyle: 'quadOuter',
    rimColor: 0x2f3542,
    caliperColor: 0xf97316,
    spokeCount: 6,
    length: 4.7,
    width: 2.0,
    wheelR: 0.35,
    skirtY: 0.23,
    beltY: 0.92,
    roofY: 1.34,
    noseY: 0.68,
    cabinFrontRatio: 0.14,
    cabinRearRatio: -0.35,
    sound: { label: 'VR38DETT Twin-Turbo V6', cylinders: 6, induction: 'turbo', idleHz: 58, redlineHz: 268, bovFlutter: true },
  },
  {
    id: 'srt',
    name: 'Dodge Challenger SRT',
    tagline: 'Hellcat • Supercharger V8',
    topSpeedKmh: 328,
    accelMs2: 18.8,
    handling: 8.0,
    gears: 8,
    colors: ['#991b1b', '#0f172a', '#581c87', '#ea580c', '#166534', '#e5e7eb'],
    bodyStyle: 'muscle',
    spoiler: 'lip',
    taillightStyle: 'muscle',
    exhaustStyle: 'dualOval',
    rimColor: 0x1e2229,
    caliperColor: 0xdc2626,
    spokeCount: 5,
    length: 4.96,
    width: 2.06,
    wheelR: 0.36,
    skirtY: 0.24,
    beltY: 0.96,
    roofY: 1.38,
    noseY: 0.82,
    cabinFrontRatio: 0.08,
    cabinRearRatio: -0.31,
    sound: { label: 'Hellcat V8 • SC Whine + Lope', cylinders: 8, induction: 'supercharger', idleHz: 44, redlineHz: 194, bovFlutter: false },
  },
  {
    id: 'bugatti',
    name: 'Bugatti Chiron',
    tagline: 'W16 Quad-Turbo • 420 KM/H',
    topSpeedKmh: 420,
    accelMs2: 23.0,
    handling: 9.0,
    gears: 7,
    colors: ['#1e3a8a', '#0f172a', '#f1f5f9', '#7f1d1d', '#0f766e', '#a16207'],
    bodyStyle: 'hyper',
    spoiler: 'hyper',
    taillightStyle: 'chiron',
    exhaustStyle: 'quadCenter',
    rimColor: 0xd1d5db,
    caliperColor: 0x38bdf8,
    spokeCount: 8,
    length: 4.56,
    width: 2.12,
    wheelR: 0.35,
    skirtY: 0.19,
    beltY: 0.84,
    roofY: 1.19,
    noseY: 0.56,
    cabinFrontRatio: 0.25,
    cabinRearRatio: -0.36,
    sound: { label: '8.0L W16 Quad-Turbo', cylinders: 16, induction: 'quadturbo', idleHz: 52, redlineHz: 218, bovFlutter: false },
  },
  {
    id: 'koenigsegg',
    name: 'Koenigsegg Jesko',
    tagline: 'Hyper Aero • 9-Speed LST',
    topSpeedKmh: 448,
    accelMs2: 24.8,
    handling: 9.7,
    gears: 9,
    colors: ['#f8fafc', '#ea580c', '#059669', '#111827', '#eab308', '#b91c1c'],
    bodyStyle: 'aero',
    spoiler: 'jesko',
    taillightStyle: 'jesko',
    exhaustStyle: 'dualCenter',
    rimColor: 0x171a21,
    caliperColor: 0xf97316,
    spokeCount: 7,
    length: 4.66,
    width: 2.12,
    wheelR: 0.35,
    skirtY: 0.18,
    beltY: 0.82,
    roofY: 1.18,
    noseY: 0.5,
    cabinFrontRatio: 0.28,
    cabinRearRatio: -0.34,
    sound: { label: 'Flat-Plane V8 • LST', cylinders: 8, induction: 'bigturbo', idleHz: 72, redlineHz: 355, bovFlutter: true },
  },
];

interface MapPreset {
  id: MapId;
  name: string;
  desc: string;
  skyTop: number;
  skyMid: number;
  skyBottom: number;
  fogColor: number;
  fogDensity: number;
  roadBase: string;
  shoulderColor: string;
  roadRoughness: number;
  roadMetalness: number;
  groundColor: number;
  hemiSky: number;
  hemiGround: number;
  sunColor: number;
  sunIntensity: number;
  sunPos: [number, number, number];
  accent: string;
}

const MAPS: MapPreset[] = [
  {
    id: 'city',
    name: 'City',
    desc: 'Wet Midnight Expressway',
    skyTop: 0x050914,
    skyMid: 0x0f1a33,
    skyBottom: 0x2a3b63,
    fogColor: 0x121c33,
    fogDensity: 0.0068,
    roadBase: '#181c24',
    shoulderColor: '#f59e0b',
    roadRoughness: 0.38,
    roadMetalness: 0.32,
    groundColor: 0x0b101b,
    hemiSky: 0x6f90d6,
    hemiGround: 0x121622,
    sunColor: 0xbfdbfe,
    sunIntensity: 1.85,
    sunPos: [22, 34, -40],
    accent: 'from-sky-500 to-indigo-600',
  },
  {
    id: 'forest',
    name: 'Forest',
    desc: 'Golden Alpine Pass',
    skyTop: 0x275f85,
    skyMid: 0x7cb0c2,
    skyBottom: 0xf6cfa0,
    fogColor: 0xc8d2c0,
    fogDensity: 0.0056,
    roadBase: '#24282e',
    shoulderColor: '#ef4444',
    roadRoughness: 0.72,
    roadMetalness: 0.1,
    groundColor: 0x284729,
    hemiSky: 0xd4ecff,
    hemiGround: 0x354d2b,
    sunColor: 0xffe4b5,
    sunIntensity: 2.25,
    sunPos: [-32, 38, -50],
    accent: 'from-emerald-500 to-teal-700',
  },
  {
    id: 'desert',
    name: 'Desert',
    desc: 'Red Canyon Highway',
    skyTop: 0x5c3153,
    skyMid: 0xb85f54,
    skyBottom: 0xf7a45c,
    fogColor: 0xdf9b66,
    fogDensity: 0.0052,
    roadBase: '#2b2625',
    shoulderColor: '#f59e0b',
    roadRoughness: 0.8,
    roadMetalness: 0.08,
    groundColor: 0xc07e44,
    hemiSky: 0xffd1a3,
    hemiGround: 0x7d451e,
    sunColor: 0xffb36b,
    sunIntensity: 2.3,
    sunPos: [40, 22, -65],
    accent: 'from-amber-500 to-orange-700',
  },
  {
    id: 'coastal',
    name: 'Coastal',
    desc: 'Pacific Cliff Bridge',
    skyTop: 0x0b6db8,
    skyMid: 0x55a8df,
    skyBottom: 0xbce8fc,
    fogColor: 0xa4ddf5,
    fogDensity: 0.0044,
    roadBase: '#2c323c',
    shoulderColor: '#f8fafc',
    roadRoughness: 0.65,
    roadMetalness: 0.14,
    groundColor: 0xd8c395,
    hemiSky: 0xe0f2fe,
    hemiGround: 0x3b82a6,
    sunColor: 0xfff9e2,
    sunIntensity: 2.25,
    sunPos: [-42, 46, -40],
    accent: 'from-cyan-500 to-blue-600',
  },
];

interface SaveData {
  bestTimeSec: number | null;
  wins: number;
  topSpeedKmh: number;
  selectedCarId: string;
  selectedMapId: MapId;
  gearMode: GearMode;
  colorByCar: Record<string, string>;
  modsByCar: Record<string, CarMods>;
}

const DEFAULT_SAVE: SaveData = {
  bestTimeSec: null,
  wins: 0,
  topSpeedKmh: 0,
  selectedCarId: 'bmw',
  selectedMapId: 'city',
  gearMode: 'auto',
  colorByCar: {},
  modsByCar: {},
};

function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return { ...DEFAULT_SAVE, colorByCar: {}, modsByCar: {} };
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return {
      bestTimeSec: typeof parsed.bestTimeSec === 'number' ? parsed.bestTimeSec : null,
      wins: typeof parsed.wins === 'number' ? parsed.wins : 0,
      topSpeedKmh: typeof parsed.topSpeedKmh === 'number' ? parsed.topSpeedKmh : 0,
      selectedCarId:
        typeof parsed.selectedCarId === 'string' && CARS.some((c) => c.id === parsed.selectedCarId)
          ? parsed.selectedCarId
          : DEFAULT_SAVE.selectedCarId,
      selectedMapId:
        typeof parsed.selectedMapId === 'string' && MAPS.some((m) => m.id === parsed.selectedMapId)
          ? (parsed.selectedMapId as MapId)
          : 'city',
      gearMode: parsed.gearMode === 'manual' ? 'manual' : 'auto',
      colorByCar: parsed.colorByCar && typeof parsed.colorByCar === 'object' ? parsed.colorByCar : {},
      modsByCar: parsed.modsByCar && typeof parsed.modsByCar === 'object' ? parsed.modsByCar : {},
    };
  } catch {
    return { ...DEFAULT_SAVE, colorByCar: {}, modsByCar: {} };
  }
}

function persistSave(data: SaveData) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {}
}

class CarAudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private oscMain: OscillatorNode | null = null;
  private oscSub: OscillatorNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;
  private boostGain: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private muted = false;
  private started = false;
  private idleHz = 60;
  private redlineHz = 280;
  private onBackfireFlash: (() => void) | null = null;

  public setBackfireCallback(cb: (() => void) | null) {
    this.onBackfireFlash = cb;
  }

  public applyCar(car: CarData) {
    this.idleHz = car.sound.idleHz;
    this.redlineHz = car.sound.redlineHz;
  }

  public unlock() {
    if (this.started) {
      if (this.ctx?.state === 'suspended') void this.ctx.resume();
      return;
    }
    try {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : 0.35;
      master.connect(ctx.destination);

      const sr = ctx.sampleRate;
      const noiseBuf = ctx.createBuffer(1, sr * 2, sr);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 500;
      filter.Q.value = 1.6;

      const engineGain = ctx.createGain();
      engineGain.gain.value = 0.0001;
      filter.connect(engineGain);
      engineGain.connect(master);

      const oscMain = ctx.createOscillator();
      oscMain.type = 'sawtooth';
      oscMain.frequency.value = this.idleHz;
      oscMain.connect(filter);
      oscMain.start();

      const oscSub = ctx.createOscillator();
      oscSub.type = 'triangle';
      oscSub.frequency.value = this.idleHz * 0.5;
      const subG = ctx.createGain();
      subG.gain.value = 0.45;
      oscSub.connect(subG);
      subG.connect(filter);
      oscSub.start();

      const boostSrc = ctx.createBufferSource();
      boostSrc.buffer = noiseBuf;
      boostSrc.loop = true;
      const boostFilter = ctx.createBiquadFilter();
      boostFilter.type = 'bandpass';
      boostFilter.frequency.value = 820;
      boostFilter.Q.value = 1.1;
      const boostGain = ctx.createGain();
      boostGain.gain.value = 0.0001;
      boostSrc.connect(boostFilter);
      boostFilter.connect(boostGain);
      boostGain.connect(master);
      boostSrc.start();

      this.ctx = ctx;
      this.master = master;
      this.oscMain = oscMain;
      this.oscSub = oscSub;
      this.filter = filter;
      this.engineGain = engineGain;
      this.boostGain = boostGain;
      this.noiseBuf = noiseBuf;
      this.started = true;
    } catch {}
  }

  public setMuted(m: boolean) {
    this.muted = m;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(m ? 0 : 0.35, this.ctx.currentTime, 0.04);
    }
  }

  public update(rpmNorm: number, throttle: number, boosting: boolean, active: boolean) {
    if (!this.started || !this.ctx || !this.oscMain || !this.oscSub || !this.filter || !this.engineGain || !this.boostGain) return;
    const now = this.ctx.currentTime;
    const clamped = Math.max(0, Math.min(1.06, rpmNorm));
    const freq = Math.max(28, this.idleHz + (this.redlineHz - this.idleHz) * clamped);
    this.oscMain.frequency.setTargetAtTime(freq, now, 0.03);
    this.oscSub.frequency.setTargetAtTime(Math.max(22, freq * 0.5), now, 0.03);
    this.filter.frequency.setTargetAtTime(380 + clamped * 2600 + (boosting ? 900 : 0), now, 0.04);
    this.engineGain.gain.setTargetAtTime(active ? 0.08 + clamped * 0.16 + throttle * 0.08 : 0.0001, now, 0.04);
    this.boostGain.gain.setTargetAtTime(active && boosting ? 0.16 : 0.0001, now, 0.05);
  }

  public triggerShiftPop() {
    if (!this.started || !this.ctx || !this.master || !this.noiseBuf || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 520;
    bp.Q.value = 1.6;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.master);
    src.start(now);
    src.stop(now + 0.14);
    this.onBackfireFlash?.();
  }

  public playBeep(freq: number, dur = 0.14) {
    if (!this.started || !this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.2, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    o.connect(g);
    g.connect(this.master);
    o.start(now);
    o.stop(now + dur + 0.02);
  }

  public playFinishFanfare() {
    if (!this.started || !this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      if (!this.ctx || !this.master) return;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(freq, now + i * 0.09);
      g.gain.setValueAtTime(0.22, now + i * 0.09);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.45);
      o.connect(g);
      g.connect(this.master);
      o.start(now + i * 0.09);
      o.stop(now + i * 0.09 + 0.46);
    });
  }

  public revBurst(car: CarData) {
    this.unlock();
    this.applyCar(car);
    const start = performance.now();
    const step = (now: number) => {
      const t = (now - start) / 1000;
      if (t < 0.7) {
        this.update(Math.pow(t / 0.7, 1.1), 1, false, true);
        requestAnimationFrame(step);
      } else if (t < 1.25) {
        if (Math.abs(t - 0.72) < 0.03) this.triggerShiftPop();
        this.update(Math.max(0.04, 0.9 - (t - 0.7) * 1.4), 0, false, true);
        requestAnimationFrame(step);
      } else {
        this.update(0.02, 0, false, false);
      }
    };
    requestAnimationFrame(step);
  }

  public dispose() {
    if (this.ctx) void this.ctx.close();
    this.started = false;
  }
}

function createCarbonTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0e1116';
    ctx.fillRect(0, 0, 64, 64);
    for (let y = 0; y < 64; y += 8) {
      for (let x = 0; x < 64; x += 8) {
        ctx.fillStyle = (x + y) % 16 === 0 ? '#1d222c' : '#13161d';
        ctx.fillRect(x, y, 4, 8);
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 22, 128, 128, 120);
    grad.addColorStop(0, 'rgba(0,0,0,0.82)');
    grad.addColorStop(0.55, 'rgba(0,0,0,0.45)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createUnderglowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 120);
    grad.addColorStop(0, 'rgba(255,255,255,0.92)');
    grad.addColorStop(0.45, 'rgba(255,255,255,0.42)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRoadTexture(preset: MapPreset): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = preset.roadBase;
    ctx.fillRect(0, 0, 1024, 1024);

    for (let i = 0; i < 22000; i++) {
      const x = Math.random() * 1024;
      const y = Math.random() * 1024;
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.095)';
      ctx.fillRect(x, y, 2, 2);
    }

    const laneCenters = [165, 396, 628, 860];
    for (const lc of laneCenters) {
      for (const tireOff of [-44, 44]) {
        const tg = ctx.createLinearGradient(lc + tireOff - 26, 0, lc + tireOff + 26, 0);
        tg.addColorStop(0, 'rgba(0,0,0,0)');
        tg.addColorStop(0.5, 'rgba(0,0,0,0.28)');
        tg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = tg;
        ctx.fillRect(lc + tireOff - 26, 0, 52, 1024);
      }
    }

    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(0, 512, 1024, 3);
    ctx.fillRect(0, 0, 1024, 2);

    const segs = 16;
    const sh = 1024 / segs;
    for (let i = 0; i < segs; i++) {
      ctx.fillStyle = i % 2 === 0 ? preset.shoulderColor : '#e2e8f0';
      ctx.fillRect(0, i * sh, 26, sh);
      ctx.fillRect(998, i * sh, 26, sh);
    }

    ctx.fillStyle = 'rgba(248,250,252,0.88)';
    ctx.fillRect(42, 0, 10, 1024);
    ctx.fillRect(972, 0, 10, 1024);

    for (const dx of [280, 512, 744]) {
      for (let y = 24; y < 1024; y += 256) {
        ctx.fillStyle = 'rgba(248,250,252,0.86)';
        ctx.fillRect(dx - 4, y, 8, 108);
        ctx.fillStyle = preset.id === 'city' ? '#fbbf24' : '#e2e8f0';
        ctx.fillRect(dx - 5, y + 178, 10, 12);
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  tex.repeat.set(1, PROP_LOOP_LEN / ROAD_TILE_LEN);
  return tex;
}

function createSkyTexture(topHex: number, midHex: number, bottomHex: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 512;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, '#' + topHex.toString(16).padStart(6, '0'));
    g.addColorStop(0.55, '#' + midHex.toString(16).padStart(6, '0'));
    g.addColorStop(0.84, '#' + bottomHex.toString(16).padStart(6, '0'));
    g.addColorStop(1, '#' + bottomHex.toString(16).padStart(6, '0'));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 4, 512);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCheckerTexture(repeatX = 16): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (ctx) {
    const cell = 512 / repeatX;
    for (let x = 0; x < repeatX; x++) {
      for (let y = 0; y < 2; y++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? '#ffffff' : '#0f172a';
        ctx.fillRect(x * cell, y * 32, cell, 32);
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGlassBuildingTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0c1220';
    ctx.fillRect(0, 0, 256, 512);
    for (let y = 12; y < 500; y += 22) {
      for (let x = 10; x < 246; x += 24) {
        ctx.fillStyle = Math.random() > 0.62 ? 'rgba(252,223,166,0.58)' : 'rgba(28,38,56,0.75)';
        ctx.fillRect(x, y, 16, 12);
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createEnvRenderTarget(renderer: THREE.WebGLRenderer, preset: MapPreset) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(preset.skyMid);
  const stripMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  const g = new THREE.PlaneGeometry(28, 2.2);
  const m = new THREE.Mesh(g, stripMat);
  m.position.set(0, 9.5, 2);
  m.lookAt(0, 0, 0);
  envScene.add(m);
  const rt = pmrem.fromScene(envScene, 0.03);
  g.dispose();
  stripMat.dispose();
  pmrem.dispose();
  return rt;
}

function applyCarSculpting(
  geo: THREE.BufferGeometry,
  baseY: number,
  topY: number,
  topScaleX: number,
  frontPinch: number,
  rearPinch: number,
  halfL: number,
  rearHaunchBoost = 0,
) {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);

    const tY = THREE.MathUtils.clamp((y - baseY) / Math.max(0.01, topY - baseY), 0, 1);
    const smoothY = tY * tY * (3 - 2 * tY);
    const sx = THREE.MathUtils.lerp(1, topScaleX, smoothY);

    let endPinch = 1;
    if (z < -halfL * 0.56) {
      const f = THREE.MathUtils.clamp((-z - halfL * 0.56) / (halfL * 0.44), 0, 1);
      endPinch = THREE.MathUtils.lerp(1, frontPinch, f * f);
    } else if (z > halfL * 0.62) {
      const r = THREE.MathUtils.clamp((z - halfL * 0.62) / (halfL * 0.38), 0, 1);
      endPinch = THREE.MathUtils.lerp(1, rearPinch, r * r);
    }

    let haunch = 0;
    if (rearHaunchBoost > 0) {
      const distRear = (z - halfL * 0.58) / (halfL * 0.34);
      haunch = Math.exp(-distRear * distRear) * rearHaunchBoost * (1 - smoothY * 0.6);
    }

    pos.setX(i, x * sx * endPinch * (1 + haunch));
  }
  geo.computeVertexNormals();
}

function buildDetailedWheel(
  wheelR: number,
  tireW: number,
  spokeCount: number,
  rimColor: number,
  caliperColor: number,
  isRightSide: boolean,
): { pivot: THREE.Group; spinMesh: THREE.Group; rimMat: THREE.MeshStandardMaterial } {
  const pivot = new THREE.Group();
  const spinMesh = new THREE.Group();
  pivot.add(spinMesh);

  const sideSign = isRightSide ? 1 : -1;
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x101216, roughness: 0.88 });
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(wheelR, wheelR, tireW, 24), tireMat);
  tire.rotation.z = Math.PI / 2;
  spinMesh.add(tire);

  const rimR = wheelR * 0.69;
  const rimMat = new THREE.MeshStandardMaterial({ color: rimColor, metalness: 0.94, roughness: 0.16 });
  const rimLip = new THREE.Mesh(new THREE.TorusGeometry(rimR * 0.96, 0.024, 8, 24), rimMat);
  rimLip.rotation.y = Math.PI / 2;
  rimLip.position.x = sideSign * (tireW * 0.45);
  spinMesh.add(rimLip);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(rimR * 0.25, rimR * 0.28, tireW * 0.96, 12), rimMat);
  hub.rotation.z = Math.PI / 2;
  spinMesh.add(hub);

  for (let s = 0; s < spokeCount; s++) {
    const a = (s * Math.PI * 2) / spokeCount;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.032, rimR * 0.98, 0.052), rimMat);
    spoke.position.set(sideSign * (tireW * 0.4), Math.cos(a) * rimR * 0.46, Math.sin(a) * rimR * 0.46);
    spoke.rotation.x = a;
    spinMesh.add(spoke);
  }

  const caliper = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.19, 0.16),
    new THREE.MeshStandardMaterial({ color: caliperColor, metalness: 0.4, roughness: 0.28 }),
  );
  caliper.position.set(sideSign * (tireW * 0.22), 0.09, 0.15);
  pivot.add(caliper);

  return { pivot, spinMesh, rimMat };
}

interface CarRig {
  group: THREE.Group;
  chassis: THREE.Group;
  wheelSpinGroups: THREE.Group[];
  frontPivots: THREE.Group[];
  paintMats: THREE.MeshPhysicalMaterial[];
  rimMats: THREE.MeshStandardMaterial[];
  spoilerGroups: Record<SpoilerMod, THREE.Group>;
  underglowMesh: THREE.Mesh;
  underglowMat: THREE.MeshBasicMaterial;
  brakeMat: THREE.MeshStandardMaterial;
  nitroFlames: THREE.Group[];
  backfireFlames: THREE.Mesh[];
}

function buildPlayerCar(
  car: CarData,
  colorHex: string,
  mods: CarMods,
  shadowTex: THREE.CanvasTexture,
  underglowTex: THREE.CanvasTexture,
  carbonTex: THREE.CanvasTexture,
  isNight: boolean,
): CarRig {
  const group = new THREE.Group();
  const chassis = new THREE.Group();
  group.add(chassis);

  const halfL = car.length / 2;
  const wheelR = car.wheelR;
  const bevelSize = 0.048;
  const archR = wheelR + bevelSize + 0.045;
  const rearAxleX = -halfL * 0.61;
  const frontAxleX = halfL * 0.61;
  const frontWheelZ = -frontAxleX;
  const rearWheelZ = -rearAxleX;
  const rearFaceZ = halfL + bevelSize;
  const frontFaceZ = -(halfL + bevelSize);

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(car.width * 1.56, car.length * 1.38),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  group.add(shadow);

  const underglowMat = new THREE.MeshBasicMaterial({
    map: underglowTex,
    color: UNDERGLOW_OPTIONS.find((u) => u.id === mods.underglow)?.hex ?? 0x06b6d4,
    transparent: true,
    opacity: mods.underglow === 'off' ? 0 : 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const underglowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(car.width * 1.85, car.length * 1.45),
    underglowMat,
  );
  underglowMesh.rotation.x = -Math.PI / 2;
  underglowMesh.position.y = 0.025;
  group.add(underglowMesh);

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(colorHex),
    metalness: 0.78,
    roughness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    reflectivity: 1.0,
  });
  const carbonMat = new THREE.MeshPhysicalMaterial({
    map: carbonTex,
    color: 0xffffff,
    metalness: 0.35,
    roughness: 0.28,
    clearcoat: 0.85,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x050911,
    metalness: 0.92,
    roughness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
  });
  const darkTrimMat = new THREE.MeshStandardMaterial({ color: 0x0c0f14, metalness: 0.3, roughness: 0.58 });
  const brakeMat = new THREE.MeshStandardMaterial({
    color: 0xff1e27,
    emissive: 0xff0f1e,
    emissiveIntensity: 1.85,
    roughness: 0.16,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xe0f2fe,
    emissiveIntensity: 2.5,
  });

  const sinA = THREE.MathUtils.clamp((wheelR - car.skirtY) / archR, 0.05, 0.45);
  const archAngle = Math.asin(sinA);
  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(-halfL + 0.05, car.skirtY + 0.04);
  bodyShape.lineTo(rearAxleX - Math.cos(archAngle) * archR, car.skirtY);
  bodyShape.absarc(rearAxleX, wheelR, archR, Math.PI + archAngle, -archAngle, true);
  bodyShape.lineTo(frontAxleX - Math.cos(archAngle) * archR, car.skirtY);
  bodyShape.absarc(frontAxleX, wheelR, archR, Math.PI + archAngle, -archAngle, true);
  bodyShape.lineTo(halfL - 0.06, car.skirtY);
  bodyShape.quadraticCurveTo(halfL + 0.06, car.skirtY + 0.14, halfL, car.noseY);
  bodyShape.quadraticCurveTo(halfL * 0.65, car.beltY - 0.08, halfL * 0.25, car.beltY - 0.04);
  bodyShape.quadraticCurveTo(-halfL * 0.1, car.beltY, -halfL * 0.62, car.beltY + 0.03);
  bodyShape.quadraticCurveTo(-halfL * 0.96, car.beltY, -halfL, car.beltY - 0.12);
  bodyShape.lineTo(-halfL, car.skirtY + 0.08);
  bodyShape.closePath();

  const bodyDepth = car.width * 0.84;
  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: bodyDepth,
    bevelEnabled: true,
    bevelThickness: 0.095,
    bevelSize,
    bevelSegments: 4,
    curveSegments: 16,
  });
  bodyGeo.translate(0, 0, -bodyDepth / 2);
  bodyGeo.rotateY(Math.PI / 2);
  applyCarSculpting(
    bodyGeo,
    car.skirtY,
    car.beltY + 0.05,
    0.88,
    car.bodyStyle === 'aero' || car.bodyStyle === 'hyper' ? 0.82 : 0.9,
    car.bodyStyle === 'muscle' ? 0.97 : 0.92,
    halfL,
    car.bodyStyle === 'gt3' || car.bodyStyle === 'hyper' || car.bodyStyle === 'jdm' ? 0.05 : 0.025,
  );
  chassis.add(new THREE.Mesh(bodyGeo, paintMat));

  const wellMat = new THREE.MeshStandardMaterial({ color: 0x06080c, roughness: 0.98 });
  for (const wz of [frontWheelZ, rearWheelZ]) {
    const liner = new THREE.Mesh(
      new THREE.CylinderGeometry(wheelR + 0.06, wheelR + 0.06, car.width * 0.86, 18),
      wellMat,
    );
    liner.rotation.z = Math.PI / 2;
    liner.position.set(0, wheelR, wz);
    chassis.add(liner);
  }

  const cabFrontX = halfL * car.cabinFrontRatio;
  const cabRearX = halfL * car.cabinRearRatio;
  const cabBaseY = car.beltY - 0.08;
  const cabShape = new THREE.Shape();
  cabShape.moveTo(cabRearX, cabBaseY);
  if (car.bodyStyle === 'hatch') {
    cabShape.lineTo(cabRearX + 0.06, car.roofY - 0.08);
    cabShape.quadraticCurveTo(cabRearX + 0.2, car.roofY + 0.02, cabFrontX * 0.4, car.roofY);
    cabShape.quadraticCurveTo(cabFrontX - 0.15, car.roofY - 0.05, cabFrontX + 0.42, cabBaseY);
  } else {
    const rearSlopePeak = (cabRearX + cabFrontX) * 0.35;
    cabShape.quadraticCurveTo(cabRearX + 0.45, car.roofY - 0.02, rearSlopePeak, car.roofY);
    cabShape.quadraticCurveTo(cabFrontX - 0.02, car.roofY, cabFrontX + 0.58, cabBaseY);
  }
  cabShape.closePath();

  const cabDepth = car.width * 0.72;
  const cabGeo = new THREE.ExtrudeGeometry(cabShape, {
    depth: cabDepth,
    bevelEnabled: true,
    bevelThickness: 0.075,
    bevelSize: 0.04,
    bevelSegments: 4,
    curveSegments: 16,
  });
  cabGeo.translate(0, 0, -cabDepth / 2);
  cabGeo.rotateY(Math.PI / 2);
  applyCarSculpting(cabGeo, cabBaseY, car.roofY + 0.04, 0.72, 0.88, 0.86, halfL, 0);
  chassis.add(new THREE.Mesh(cabGeo, glassMat));

  const roofW = car.width * 0.56;
  const roofL = car.bodyStyle === 'hatch' ? car.length * 0.34 : car.length * 0.22;
  const roofZ = car.bodyStyle === 'hatch' ? 0.22 : 0.02;
  const roofCap = new THREE.Mesh(
    new THREE.BoxGeometry(roofW, 0.05, roofL),
    car.id === 'bmw' || car.id === 'koenigsegg' ? carbonMat : paintMat,
  );
  roofCap.position.set(0, car.roofY + 0.02, roofZ);
  chassis.add(roofCap);

  const splitter = new THREE.Mesh(new THREE.BoxGeometry(car.width * 0.96, 0.06, 0.42), carbonMat);
  splitter.position.set(0, car.skirtY - 0.02, frontFaceZ + 0.14);
  chassis.add(splitter);

  for (const side of [-1, 1]) {
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.065, car.length * 0.42), carbonMat);
    skirt.position.set(side * (car.width * 0.49), car.skirtY - 0.01, 0);
    chassis.add(skirt);

    const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.045, 0.07), darkTrimMat);
    stalk.position.set(side * (car.width * 0.48), car.beltY + 0.07, -halfL * 0.16);
    chassis.add(stalk);
    const mirror = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), carbonMat);
    mirror.scale.set(1.25, 0.68, 1.0);
    mirror.position.set(side * (car.width * 0.56), car.beltY + 0.11, -halfL * 0.16);
    chassis.add(mirror);
  }

  const diffuserBase = new THREE.Mesh(new THREE.BoxGeometry(car.width * 0.82, 0.24, 0.28), carbonMat);
  diffuserBase.position.set(0, car.skirtY + 0.07, rearFaceZ - 0.08);
  chassis.add(diffuserBase);
  for (const fx of [-0.52, -0.26, 0, 0.26, 0.52]) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.22, 0.26), darkTrimMat);
    fin.position.set(fx * (car.width / 2), car.skirtY + 0.06, rearFaceZ + 0.03);
    fin.rotation.x = -0.18;
    chassis.add(fin);
  }

  // Detailed sculpted rear bumper fascia + LED lightbar
  const fascia = new THREE.Mesh(
    new THREE.BoxGeometry(car.width * 0.9, 0.28, 0.14),
    new THREE.MeshPhysicalMaterial({ color: 0x090c12, metalness: 0.45, roughness: 0.42, clearcoat: 0.6 }),
  );
  fascia.position.set(0, car.beltY - 0.14, rearFaceZ - 0.02);
  chassis.add(fascia);

  const tlY = car.beltY - 0.11;
  const tlZ = rearFaceZ + 0.055;
  const centerBar = new THREE.Mesh(new THREE.BoxGeometry(car.width * 0.86, 0.028, 0.04), brakeMat);
  centerBar.position.set(0, tlY + 0.02, tlZ);
  chassis.add(centerBar);
  for (const sx of [-1, 1]) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.072, 0.055), brakeMat);
    blade.position.set(sx * (car.width * 0.29), tlY + 0.01, tlZ);
    blade.rotation.z = sx * 0.06;
    chassis.add(blade);
  }

  for (const side of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.06), headlightMat);
    hl.position.set(side * (car.width * 0.31), car.noseY - 0.04, frontFaceZ + 0.06);
    chassis.add(hl);
    if (isNight) {
      const beam = new THREE.Mesh(
        new THREE.ConeGeometry(1.8, 14, 12, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.06, side: THREE.DoubleSide, depthWrite: false }),
      );
      beam.rotation.x = Math.PI / 2;
      beam.position.set(side * (car.width * 0.32), 0.32, frontFaceZ - 7);
      chassis.add(beam);
    }
  }

  const stockSpoiler = new THREE.Group();
  const lipSpoiler = new THREE.Group();
  const lipBlade = new THREE.Mesh(new THREE.BoxGeometry(car.width * 0.84, 0.065, 0.18), carbonMat);
  lipBlade.position.set(0, car.beltY + 0.08, rearFaceZ - 0.12);
  lipBlade.rotation.x = -0.22;
  lipSpoiler.add(lipBlade);

  const gtSpoiler = new THREE.Group();
  const gtBlade = new THREE.Mesh(new THREE.BoxGeometry(car.width * 0.96, 0.042, 0.34), carbonMat);
  gtBlade.position.set(0, car.beltY + 0.38, rearFaceZ - 0.24);
  gtBlade.rotation.x = -0.11;
  gtSpoiler.add(gtBlade);
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.38, 0.2), darkTrimMat);
    post.position.set(side * (car.width * 0.23), car.beltY + 0.19, rearFaceZ - 0.24);
    gtSpoiler.add(post);
  }

  const swanSpoiler = new THREE.Group();
  const swanBlade = new THREE.Mesh(new THREE.BoxGeometry(car.width * 1.05, 0.042, 0.34), carbonMat);
  swanBlade.position.set(0, car.beltY + 0.48, rearFaceZ - 0.2);
  swanBlade.rotation.x = -0.11;
  swanSpoiler.add(swanBlade);
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.48, 0.2), darkTrimMat);
    post.position.set(side * (car.width * 0.23), car.beltY + 0.24, rearFaceZ - 0.24);
    post.rotation.x = -0.18;
    swanSpoiler.add(post);
    const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.28, 0.44), paintMat);
    endplate.position.set(side * (car.width * 0.525), car.beltY + 0.46, rearFaceZ - 0.2);
    swanSpoiler.add(endplate);
  }

  const spoilerGroups: Record<SpoilerMod, THREE.Group> = {
    stock: stockSpoiler,
    lip: lipSpoiler,
    gt: gtSpoiler,
    swan: swanSpoiler,
  };
  Object.entries(spoilerGroups).forEach(([k, grp]) => {
    grp.visible = k === mods.spoiler;
    chassis.add(grp);
  });

  const nitroFlames: THREE.Group[] = [];
  const backfireFlames: THREE.Mesh[] = [];
  const outerFlameMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 });
  const popMat = new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.92 });
  for (const ex of [-0.36, 0.36]) {
    const tip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 0.22, 14),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.96, roughness: 0.18 }),
    );
    tip.rotation.x = Math.PI / 2;
    tip.position.set(ex, car.skirtY + 0.08, rearFaceZ + 0.06);
    chassis.add(tip);

    const fGroup = new THREE.Group();
    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.95, 10), outerFlameMat);
    outer.rotation.x = Math.PI / 2;
    outer.position.z = 0.46;
    fGroup.add(outer);
    fGroup.position.set(ex, car.skirtY + 0.08, rearFaceZ + 0.14);
    fGroup.visible = false;
    chassis.add(fGroup);
    nitroFlames.push(fGroup);

    const pop = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.52, 9), popMat);
    pop.rotation.x = Math.PI / 2;
    pop.position.set(ex, car.skirtY + 0.08, rearFaceZ + 0.36);
    pop.visible = false;
    chassis.add(pop);
    backfireFlames.push(pop);
  }

  const wheelSpinGroups: THREE.Group[] = [];
  const frontPivots: THREE.Group[] = [];
  const rimMats: THREE.MeshStandardMaterial[] = [];
  for (const [isFront, zPos, tireW] of [
    [true, frontWheelZ, 0.29],
    [false, rearWheelZ, 0.35],
  ] as [boolean, number, number][]) {
    for (const side of [-1, 1]) {
      const built = buildDetailedWheel(wheelR, tireW, car.spokeCount, mods.rimColor, car.caliperColor, side === 1);
      built.pivot.position.set(side * (car.width * 0.45), wheelR, zPos);
      group.add(built.pivot);
      wheelSpinGroups.push(built.spinMesh);
      rimMats.push(built.rimMat);
      if (isFront) frontPivots.push(built.pivot);
    }
  }

  return {
    group,
    chassis,
    wheelSpinGroups,
    frontPivots,
    paintMats: [paintMat],
    rimMats,
    spoilerGroups,
    underglowMesh,
    underglowMat,
    brakeMat,
    nitroFlames,
    backfireFlames,
  };
}

function buildSceneryProps(preset: MapPreset, bTex: THREE.CanvasTexture): THREE.Group[] {
  const props: THREE.Group[] = [];
  const count = 28;
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.35 });

  for (let i = 0; i < count; i++) {
    const z = -i * (PROP_LOOP_LEN / count) + 20;
    for (const side of [-1, 1]) {
      const g = new THREE.Group();
      const xOffset = side * (ROAD_WIDTH / 2 + 4.2 + Math.random() * 14);
      g.position.set(xOffset, 0, z);

      if (preset.id === 'city') {
        const h = 16 + Math.random() * 32;
        const b = new THREE.Mesh(
          new THREE.BoxGeometry(6 + Math.random() * 6, h, 6 + Math.random() * 6),
          new THREE.MeshStandardMaterial({ map: bTex, roughness: 0.35, metalness: 0.5 }),
        );
        b.position.y = h / 2;
        g.add(b);
        if (i % 2 === 0) {
          const pole = new THREE.Mesh(new THREE.BoxGeometry(0.16, 6.8, 0.16), steelMat);
          pole.position.set(side * (ROAD_WIDTH / 2 + 0.9) - xOffset, 3.4, 0);
          g.add(pole);
          const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.12, 0.35), new THREE.MeshBasicMaterial({ color: 0xfef3c7 }));
          lamp.position.set(side * (ROAD_WIDTH / 2 + 0.1) - xOffset, 6.75, 0);
          g.add(lamp);
        }
      } else if (preset.id === 'forest') {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 3.2, 8), new THREE.MeshStandardMaterial({ color: 0x4a3122, roughness: 0.92 }));
        trunk.position.y = 1.6;
        g.add(trunk);
        const c1 = new THREE.Mesh(new THREE.ConeGeometry(2.7, 5.0, 8), new THREE.MeshStandardMaterial({ color: 0x164a20, roughness: 0.86 }));
        c1.position.y = 4.6;
        g.add(c1);
      } else if (preset.id === 'desert') {
        const mesa = new THREE.Mesh(
          new THREE.CylinderGeometry(2.5 + Math.random() * 2, 4.5 + Math.random() * 3, 6 + Math.random() * 9, 7),
          new THREE.MeshStandardMaterial({ color: 0x9c5228, roughness: 0.95 }),
        );
        mesa.position.y = 3;
        g.add(mesa);
      } else {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.32, 5.4, 8), new THREE.MeshStandardMaterial({ color: 0x73563a, roughness: 0.9 }));
        trunk.position.y = 2.7;
        g.add(trunk);
      }
      props.push(g);
    }
  }
  return props;
}

function disposeObjectTree(root: THREE.Object3D) {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      const mat = obj.material;
      if (Array.isArray(mat)) {
        for (const m of mat) m.dispose();
      } else {
        mat.dispose();
      }
    }
  });
}

function getEffectiveCarStats(car: CarData, mods: CarMods) {
  const stage = mods.engineStage;
  return {
    topSpeedKmh: car.topSpeedKmh + stage * 16,
    accelMs2: car.accelMs2 + stage * 1.9,
    handling: car.handling + (mods.spoiler === 'swan' ? 0.55 : mods.spoiler === 'gt' ? 0.35 : mods.spoiler === 'lip' ? 0.15 : 0),
  };
}

function getGearTopSpeeds(topSpeedKmh: number, gears: number): number[] {
  const tops: number[] = [];
  for (let i = 0; i < gears; i++) tops.push(Math.pow((i + 1) / gears, 1.24) * topSpeedKmh);
  return tops;
}

interface HudState {
  speedKmh: number;
  gear: number;
  rpmNorm: number;
  nitro: number;
  nitroActive: boolean;
  position: number;
  totalRacers: number;
  raceTimeSec: number;
  distanceM: number;
  countdown: number;
  toast: string;
}

interface RivalEntity {
  rig: CarRig;
  name: string;
  laneX: number;
  distanceM: number;
  speedMs: number;
  basePaceFactor: number;
}

export default function ApexCarGame({ dark = true, onBack, isAdmin }: CarGamesProps) {
  const adminAccess = isAdmin ?? ADMIN_UNLOCK_ALL;
  const [save, setSave] = useState<SaveData>(() => loadSave());
  const [screen, setScreen] = useState<'garage' | 'race' | 'paused' | 'finished'>('garage');
  const [garageTab, setGarageTab] = useState<'select' | 'mods'>('select');
  const [muted, setMuted] = useState(false);
  const [camMode, setCamMode] = useState<0 | 1 | 2>(0);
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);
  const [wheelDeg, setWheelDeg] = useState(0);
  const [finishResult, setFinishResult] = useState({ position: 1, timeSec: 0, topSpeed: 0 });
  const [hud, setHud] = useState<HudState>({
    speedKmh: 0,
    gear: 1,
    rpmNorm: 0.04,
    nitro: 100,
    nitroActive: false,
    position: 4,
    totalRacers: 4,
    raceTimeSec: 0,
    distanceM: 0,
    countdown: -1,
    toast: '',
  });

  const mountRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<CarAudioEngine | null>(null);
  const carRigRef = useRef<CarRig | null>(null);
  const backfireTimerRef = useRef(0);
  const wheelCenterRef = useRef<{ x: number; y: number } | null>(null);
  const screenRef = useRef(screen);
  const camModeRef = useRef(camMode);
  const saveRef = useRef(save);
  const mutedRef = useRef(muted);

  screenRef.current = screen;
  camModeRef.current = camMode;
  saveRef.current = save;
  mutedRef.current = muted;

  const selectedCar = CARS.find((c) => c.id === save.selectedCarId) ?? CARS[0];
  const selectedMap = MAPS.find((m) => m.id === save.selectedMapId) ?? MAPS[0];
  const selectedColor = save.colorByCar[selectedCar.id] ?? selectedCar.colors[0];
  const selectedMods: CarMods = save.modsByCar[selectedCar.id] ?? DEFAULT_MODS;
  const effectiveStats = getEffectiveCarStats(selectedCar, selectedMods);

  const selectedColorRef = useRef(selectedColor);
  selectedColorRef.current = selectedColor;
  const selectedModsRef = useRef(selectedMods);
  selectedModsRef.current = selectedMods;

  const keysRef = useRef({
    up: false,
    down: false,
    left: false,
    right: false,
    nitro: false,
    doubleTapNitro: false,
    lastUpTapMs: 0,
  });

  const touchRef = useRef({
    up: false,
    down: false,
    left: false,
    right: false,
    nitro: false,
  });

  const handleWheelStart = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    wheelCenterRef.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    audioRef.current?.unlock();
  };

  const handleWheelMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!wheelCenterRef.current) return;
    const dx = e.clientX - wheelCenterRef.current.x;
    const clamped = Math.max(-55, Math.min(55, dx));
    setWheelDeg(clamped * 1.45);
    touchRef.current.left = clamped < -10;
    touchRef.current.right = clamped > 10;
  };

  const handleWheelEnd = () => {
    wheelCenterRef.current = null;
    setWheelDeg(0);
    touchRef.current.left = false;
    touchRef.current.right = false;
  };

  useEffect(() => {
    const checkOrientation = () => {
      const mobile = window.innerWidth <= 920;
      const portrait = window.innerHeight > window.innerWidth;
      setIsPortraitMobile(mobile && portrait);
    };
    checkOrientation();
    window.addEventListener('resize', checkOrientation);
    window.addEventListener('orientationchange', checkOrientation);

    const so = window.screen?.orientation as (ScreenOrientation & { lock?: (o: string) => Promise<void> }) | undefined;
    if (so?.lock) {
      so.lock('landscape').catch(() => {});
    }

    return () => {
      window.removeEventListener('resize', checkOrientation);
      window.removeEventListener('orientationchange', checkOrientation);
    };
  }, []);

  const clearAllInputs = useCallback(() => {
    keysRef.current.up = false;
    keysRef.current.down = false;
    keysRef.current.left = false;
    keysRef.current.right = false;
    keysRef.current.nitro = false;
    keysRef.current.doubleTapNitro = false;
    touchRef.current.up = false;
    touchRef.current.down = false;
    touchRef.current.left = false;
    touchRef.current.right = false;
    touchRef.current.nitro = false;
    setWheelDeg(0);
  }, []);

  const gameRef = useRef({
    speedMs: 0,
    playerX: PLAYER_START_X,
    steerAngle: 0,
    gear: 1,
    rpmNorm: 0.04,
    nitro: 100,
    distanceM: 0,
    raceTimeSec: 0,
    runTopSpeed: 0,
    countdownTimer: 3.0,
    lastBeepSec: 4,
    toast: '',
  });

  const shiftGear = useCallback((dir: 1 | -1) => {
    if (screenRef.current !== 'race' || saveRef.current.gearMode !== 'manual') return;
    const g = gameRef.current;
    const car = CARS.find((c) => c.id === saveRef.current.selectedCarId) ?? CARS[0];
    const nextGear = Math.max(1, Math.min(car.gears, g.gear + dir));
    if (nextGear !== g.gear) {
      g.gear = nextGear;
      audioRef.current?.triggerShiftPop();
    }
  }, []);

  useEffect(() => {
    const engine = new CarAudioEngine();
    engine.setMuted(mutedRef.current);
    engine.setBackfireCallback(() => {
      backfireTimerRef.current = 0.14;
    });
    audioRef.current = engine;
    return () => {
      engine.setBackfireCallback(null);
      engine.dispose();
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    audioRef.current?.applyCar(selectedCar);
  }, [selectedCar]);

  useEffect(() => {
    audioRef.current?.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    const rig = carRigRef.current;
    if (!rig) return;
    for (const mat of rig.paintMats) mat.color.set(selectedColor);
    for (const mat of rig.rimMats) mat.color.setHex(selectedMods.rimColor);
    Object.entries(rig.spoilerGroups).forEach(([k, grp]) => {
      grp.visible = k === selectedMods.spoiler;
    });
    const ug = UNDERGLOW_OPTIONS.find((u) => u.id === selectedMods.underglow);
    rig.underglowMat.color.setHex(ug?.hex ?? 0x000000);
    rig.underglowMat.opacity = selectedMods.underglow === 'off' ? 0 : 0.72;
  }, [selectedColor, selectedMods]);

  const resetRun = useCallback(() => {
    clearAllInputs();
    backfireTimerRef.current = 0;
    gameRef.current = {
      speedMs: 0,
      playerX: PLAYER_START_X,
      steerAngle: 0,
      gear: 1,
      rpmNorm: 0.04,
      nitro: 100,
      distanceM: 0,
      raceTimeSec: 0,
      runTopSpeed: 0,
      countdownTimer: 3.0,
      lastBeepSec: 4,
      toast: '',
    };
    setHud({
      speedKmh: 0,
      gear: 1,
      rpmNorm: 0.04,
      nitro: 100,
      nitroActive: false,
      position: 4,
      totalRacers: 4,
      raceTimeSec: 0,
      distanceM: 0,
      countdown: 3,
      toast: '',
    });
  }, [clearAllInputs]);

  const startRace = useCallback(() => {
    audioRef.current?.unlock();
    audioRef.current?.applyCar(CARS.find((c) => c.id === saveRef.current.selectedCarId) ?? CARS[0]);
    const so = window.screen?.orientation as (ScreenOrientation & { lock?: (o: string) => Promise<void> }) | undefined;
    if (so?.lock) so.lock('landscape').catch(() => {});
    resetRun();
    setScreen('race');
  }, [resetRun]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      const inRace = screenRef.current === 'race';
      if (inRace && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
        e.preventDefault();
      }
      if (code === 'KeyM' && !e.repeat) {
        setMuted((prev) => !prev);
        return;
      }
      if (code === 'KeyC' && !e.repeat && (inRace || screenRef.current === 'paused')) {
        setCamMode((prev) => (((prev + 1) % 3) as 0 | 1 | 2));
        return;
      }
      if ((code === 'Escape' || code === 'KeyP') && !e.repeat) {
        if (screenRef.current === 'race') {
          clearAllInputs();
          setScreen('paused');
        } else if (screenRef.current === 'paused') {
          setScreen('race');
        }
        return;
      }
      if (!inRace) return;

      if (code === 'KeyE' && !e.repeat) shiftGear(1);
      else if (code === 'KeyQ' && !e.repeat) shiftGear(-1);

      audioRef.current?.unlock();
      if (code === 'ArrowUp' || code === 'KeyW') {
        if (!e.repeat) {
          const now = performance.now();
          if (now - keysRef.current.lastUpTapMs < 280) keysRef.current.doubleTapNitro = true;
          keysRef.current.lastUpTapMs = now;
        }
        keysRef.current.up = true;
      } else if (code === 'ArrowDown' || code === 'KeyS') keysRef.current.down = true;
      else if (code === 'ArrowLeft' || code === 'KeyA') keysRef.current.left = true;
      else if (code === 'ArrowRight' || code === 'KeyD') keysRef.current.right = true;
      else if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'Space') keysRef.current.nitro = true;
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      if (code === 'ArrowUp' || code === 'KeyW') {
        keysRef.current.up = false;
        keysRef.current.doubleTapNitro = false;
      } else if (code === 'ArrowDown' || code === 'KeyS') keysRef.current.down = false;
      else if (code === 'ArrowLeft' || code === 'KeyA') keysRef.current.left = false;
      else if (code === 'ArrowRight' || code === 'KeyD') keysRef.current.right = false;
      else if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'Space') keysRef.current.nitro = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearAllInputs);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearAllInputs);
    };
  }, [clearAllInputs, shiftGear]);

  const worldResetFnRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;
    container.innerHTML = '';
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const skyTex = createSkyTexture(selectedMap.skyTop, selectedMap.skyMid, selectedMap.skyBottom);
    scene.background = skyTex;
    scene.fog = new THREE.FogExp2(selectedMap.fogColor, selectedMap.fogDensity);
    const envRT = createEnvRenderTarget(renderer, selectedMap);
    scene.environment = envRT.texture;

    const camera = new THREE.PerspectiveCamera(56, width / height, 0.2, 360);

    scene.add(new THREE.HemisphereLight(selectedMap.hemiSky, selectedMap.hemiGround, 1.3));
    const sun = new THREE.DirectionalLight(selectedMap.sunColor, selectedMap.sunIntensity);
    sun.position.set(selectedMap.sunPos[0], selectedMap.sunPos[1], selectedMap.sunPos[2]);
    scene.add(sun);
    const rearKey = new THREE.DirectionalLight(0xffffff, 0.9);
    rearKey.position.set(-14, 10, 20);
    scene.add(rearKey);

    const shadowTex = createShadowTexture();
    const underglowTex = createUnderglowTexture();
    const carbonTex = createCarbonTexture();
    const bTex = createGlassBuildingTexture();
    const checkerTex = createCheckerTexture(16);
    const roadTex = createRoadTexture(selectedMap);

    const roadGeo = new THREE.PlaneGeometry(ROAD_WIDTH, PROP_LOOP_LEN);
    const roadMat = new THREE.MeshStandardMaterial({
      map: roadTex,
      roughness: selectedMap.roadRoughness,
      metalness: selectedMap.roadMetalness,
    });
    const road = new THREE.Mesh(roadGeo, roadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.z = -95;
    scene.add(road);

    const groundGeo = new THREE.PlaneGeometry(280, 360);
    const groundMat = new THREE.MeshStandardMaterial({ color: selectedMap.groundColor, roughness: 0.94 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -0.05, -95);
    scene.add(ground);

    const railGeo = new THREE.BoxGeometry(0.32, 0.65, PROP_LOOP_LEN);
    const railMat = new THREE.MeshStandardMaterial({ color: selectedMap.id === 'city' ? 0x334155 : 0xcbd5e1, metalness: 0.52, roughness: 0.38 });
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(railGeo, railMat);
      rail.position.set(side * (ROAD_WIDTH / 2 + 0.35), 0.32, -95);
      scene.add(rail);
    }

    const turntableGroup = new THREE.Group();
    const turntable = new THREE.Mesh(
      new THREE.CylinderGeometry(3.6, 3.8, 0.08, 48),
      new THREE.MeshPhysicalMaterial({ color: 0x0f141e, roughness: 0.14, metalness: 0.72, clearcoat: 1.0 }),
    );
    turntable.position.y = -0.03;
    const ledRing = new THREE.Mesh(new THREE.TorusGeometry(3.55, 0.045, 8, 64), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    ledRing.rotation.x = Math.PI / 2;
    ledRing.position.y = 0.02;
    turntableGroup.add(turntable, ledRing);
    scene.add(turntableGroup);

    const props = buildSceneryProps(selectedMap, bTex);
    for (const p of props) scene.add(p);

    const finishArch = new THREE.Group();
    const archPillarMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.3 });
    for (const side of [-1, 1]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.75, 8.6, 0.75), archPillarMat);
      pillar.position.set(side * (ROAD_WIDTH / 2 + 0.6), 4.3, 0);
      finishArch.add(pillar);
    }
    const finishBanner = new THREE.Mesh(
      new THREE.BoxGeometry(ROAD_WIDTH + 2.0, 1.5, 0.3),
      new THREE.MeshBasicMaterial({ map: checkerTex }),
    );
    finishBanner.position.set(0, 7.6, 0);
    finishArch.add(finishBanner);
    const finishStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(ROAD_WIDTH, 2.4),
      new THREE.MeshBasicMaterial({ map: checkerTex }),
    );
    finishStrip.rotation.x = -Math.PI / 2;
    finishStrip.position.set(0, 0.02, 0);
    finishArch.add(finishStrip);
    finishArch.visible = false;
    scene.add(finishArch);

    const startStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(ROAD_WIDTH, 0.9),
      new THREE.MeshBasicMaterial({ map: checkerTex, transparent: true, opacity: 0.85 }),
    );
    startStrip.rotation.x = -Math.PI / 2;
    startStrip.position.set(0, 0.018, -2.5);
    scene.add(startStrip);

    const carRig = buildPlayerCar(
      selectedCar,
      selectedColorRef.current,
      selectedModsRef.current,
      shadowTex,
      underglowTex,
      carbonTex,
      selectedMap.id === 'city',
    );
    carRigRef.current = carRig;
    scene.add(carRig.group);

    const rivalPool = CARS.filter((c) => c.id !== selectedCar.id).slice(0, 3);
    const rivalList: RivalEntity[] = rivalPool.map((rCar, idx) => {
      const rig = buildPlayerCar(
        rCar,
        rCar.colors[idx % rCar.colors.length],
        { engineStage: 1, spoiler: idx === 1 ? 'swan' : 'gt', rimColor: 0x181b21, underglow: 'off' },
        shadowTex,
        underglowTex,
        carbonTex,
        selectedMap.id === 'city',
      );
      rig.group.visible = false;
      scene.add(rig.group);
      return {
        rig,
        name: rCar.name,
        laneX: RIVAL_LANES[idx],
        distanceM: 0,
        speedMs: 0,
        basePaceFactor: idx === 0 ? 0.96 : idx === 1 ? 1.0 : 1.03,
      };
    });

    const resetWorld = () => {
      rivalList.forEach((r) => {
        r.distanceM = 0;
        r.speedMs = 0;
        r.rig.group.visible = true;
        r.rig.group.position.set(r.laneX, 0, 0);
      });
      finishArch.visible = false;
      startStrip.visible = true;
      startStrip.position.z = -2.5;
    };
    worldResetFnRef.current = resetWorld;

    let rafId = 0;
    let lastTime = performance.now();
    let lastHudUpdate = 0;
    let garageAngle = 0.72;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const curScreen = screenRef.current;

      if (backfireTimerRef.current > 0) {
        backfireTimerRef.current = Math.max(0, backfireTimerRef.current - dt);
        for (const pop of carRig.backfireFlames) {
          pop.visible = backfireTimerRef.current > 0;
        }
      }

      if (curScreen === 'garage') {
        turntableGroup.visible = true;
        startStrip.visible = false;
        finishArch.visible = false;
        for (const r of rivalList) r.rig.group.visible = false;
        garageAngle += dt * 0.38;
        carRig.group.position.set(0, 0.02, 0);
        carRig.group.rotation.y = 0;
        carRig.chassis.rotation.z = 0;
        carRig.chassis.rotation.x = 0;
        for (const f of carRig.nitroFlames) f.visible = false;
        camera.position.set(Math.sin(garageAngle) * 5.6, 1.75, Math.cos(garageAngle) * 5.6);
        camera.lookAt(0, 0.25, 0);
        renderer.render(scene, camera);
        return;
      }

      turntableGroup.visible = false;
      const g = gameRef.current;
      const stats = getEffectiveCarStats(selectedCar, selectedModsRef.current);
      const gearTops = getGearTopSpeeds(stats.topSpeedKmh, selectedCar.gears);

      if (curScreen === 'race') {
        if (g.countdownTimer > 0) {
          g.countdownTimer = Math.max(0, g.countdownTimer - dt);
          const secCeil = Math.ceil(g.countdownTimer);
          if (secCeil < g.lastBeepSec && secCeil >= 1) {
            g.lastBeepSec = secCeil;
            audioRef.current?.playBeep(440, 0.12);
          } else if (g.countdownTimer === 0 && g.lastBeepSec !== 0) {
            g.lastBeepSec = 0;
            audioRef.current?.playBeep(880, 0.25);
          }
          carRig.group.position.set(g.playerX, 0, 0);
          rivalList.forEach((r) => {
            r.rig.group.visible = true;
            r.rig.group.position.set(r.laneX, 0, 0);
          });
          camera.position.set(g.playerX * 0.5, 2.5, 7.2);
          camera.lookAt(0, 0.8, -10);
          if (now - lastHudUpdate > 50) {
            lastHudUpdate = now;
            setHud((prev) => ({ ...prev, countdown: secCeil === 0 ? 0 : secCeil }));
          }
          renderer.render(scene, camera);
          return;
        }

        const gas = keysRef.current.up || touchRef.current.up;
        const brake = keysRef.current.down || touchRef.current.down;
        const left = keysRef.current.left || touchRef.current.left;
        const right = keysRef.current.right || touchRef.current.right;
        const nitroHeld = keysRef.current.nitro || touchRef.current.nitro || (keysRef.current.doubleTapNitro && gas);
        const nitroActive = nitroHeld && g.nitro > 1.5;

        const isManual = saveRef.current.gearMode === 'manual';
        const gearCapKmh = isManual
          ? gearTops[g.gear - 1] * (nitroActive ? 1.12 : 1.0)
          : stats.topSpeedKmh * (nitroActive ? 1.18 : 1.0);
        const maxMs = gearCapKmh / 3.6;

        if (brake) {
          g.speedMs = Math.max(0, g.speedMs - (26 + g.speedMs * 0.28) * dt);
        } else if (gas || nitroActive) {
          const speedRatio = g.speedMs / Math.max(1, maxMs);
          const torque = isManual
            ? Math.max(0.22, 1 - Math.pow(speedRatio, 2.2) * 0.78)
            : Math.max(0.28, 1 - speedRatio * 0.62);
          g.speedMs = Math.min(maxMs, g.speedMs + stats.accelMs2 * torque * (nitroActive ? 1.5 : 1.0) * dt);
        } else {
          g.speedMs = Math.max(0, g.speedMs - (4.6 + g.speedMs * 0.12) * dt);
        }

        if (nitroActive) g.nitro = Math.max(0, g.nitro - 26 * dt);
        else if (g.speedMs > 16) g.nitro = Math.min(100, g.nitro + 4.5 * dt);

        const speedKmh = g.speedMs * 3.6;
        if (speedKmh > g.runTopSpeed) g.runTopSpeed = speedKmh;

        if (!isManual) {
          if (g.gear < selectedCar.gears && speedKmh >= gearTops[g.gear - 1] * 0.96 && (gas || nitroActive)) {
            g.gear += 1;
            audioRef.current?.triggerShiftPop();
          } else if (g.gear > 1 && speedKmh < gearTops[g.gear - 2] * 0.68) {
            g.gear -= 1;
          }
        }

        const gearFloor = g.gear === 1 ? 0 : gearTops[g.gear - 2] * 0.6;
        const gearCeil = gearTops[g.gear - 1];
        g.rpmNorm = speedKmh < 1 ? 0.04 : Math.max(0.12, Math.min(1.04, (speedKmh - gearFloor) / Math.max(1, gearCeil - gearFloor)));

        const steerInput = (right ? 1 : 0) - (left ? 1 : 0);
        const steerFactor = Math.min(1, g.speedMs / 10);
        g.playerX += steerInput * stats.handling * 1.15 * steerFactor * dt;
        const edgeLimit = ROAD_WIDTH / 2 - selectedCar.width / 2 - 0.5;
        if (Math.abs(g.playerX) > edgeLimit) g.playerX = Math.sign(g.playerX) * edgeLimit;
        g.steerAngle += (steerInput * 0.36 - g.steerAngle) * Math.min(1, dt * 10);

        carRig.chassis.rotation.z += (steerInput * steerFactor * 0.068 - carRig.chassis.rotation.z) * Math.min(1, dt * 9);
        carRig.group.position.set(g.playerX, 0, 0);
        carRig.group.rotation.y = -g.steerAngle * 0.2 * steerFactor;
        for (const fp of carRig.frontPivots) fp.rotation.y = -g.steerAngle * 0.5;
        const wheelSpin = (g.speedMs * dt) / selectedCar.wheelR;
        for (const wg of carRig.wheelSpinGroups) wg.rotation.x -= wheelSpin;

        carRig.brakeMat.emissiveIntensity = brake ? 4.4 : 1.7;
        for (const nf of carRig.nitroFlames) {
          nf.visible = nitroActive;
          if (nitroActive) nf.scale.set(1, 1, 0.8 + Math.random() * 0.65);
        }

        const distStep = g.speedMs * dt;
        g.distanceM += distStep;
        g.raceTimeSec += dt;

        let aheadCount = 0;
        for (const r of rivalList) {
          const gap = r.distanceM - g.distanceM;
          const desiredCruiseMs = (stats.topSpeedKmh / 3.6) * 0.84 * r.basePaceFactor;
          const rubberAdjust =
            gap > 22 ? -Math.min(18, (gap - 22) * 0.45) :
            gap < -22 ? Math.min(20, (-gap - 22) * 0.5) : 0;
          const targetSpeed = Math.max(22, desiredCruiseMs + rubberAdjust);
          const diff = targetSpeed - r.speedMs;
          const maxChange = (diff > 0 ? 15.5 : 10.5) * dt;
          r.speedMs = Math.max(0, r.speedMs + Math.sign(diff) * Math.min(Math.abs(diff), maxChange));
          r.distanceM += r.speedMs * dt;

          const relZ = g.distanceM - r.distanceM;
          r.rig.group.position.set(r.laneX, 0, relZ);
          r.rig.group.visible = relZ > -220 && relZ < 45;
          const rSpin = (r.speedMs * dt) / 0.35;
          for (const wg of r.rig.wheelSpinGroups) wg.rotation.x -= rSpin;
          if (r.distanceM > g.distanceM) aheadCount += 1;
        }
        const currentPosition = aheadCount + 1;

        if (g.distanceM < 35) {
          startStrip.visible = true;
          startStrip.position.z = g.distanceM - 2.5;
        } else {
          startStrip.visible = false;
        }

        const distToFinish = RACE_DISTANCE_M - g.distanceM;
        if (distToFinish < 260 && distToFinish > -25) {
          finishArch.visible = true;
          finishArch.position.set(0, 0, -distToFinish);
        } else {
          finishArch.visible = false;
        }

        roadTex.offset.y = (roadTex.offset.y + distStep / ROAD_TILE_LEN) % 1;
        for (const p of props) {
          p.position.z += distStep;
          if (p.position.z > 24) p.position.z -= PROP_LOOP_LEN;
        }

        audioRef.current?.update(g.rpmNorm, gas || nitroActive ? 1 : 0, nitroActive, true);

        const mode = camModeRef.current;
        const targetCamY = mode === 1 ? 1.48 : mode === 2 ? 4.2 : 2.15;
        const targetCamZ = mode === 1 ? 4.25 : mode === 2 ? 8.8 : 6.2;
        camera.position.x += (g.playerX * 0.68 - camera.position.x) * Math.min(1, dt * 8);
        camera.position.y += (targetCamY - camera.position.y) * Math.min(1, dt * 8);
        camera.position.z += (targetCamZ - camera.position.z) * Math.min(1, dt * 8);
        camera.lookAt(g.playerX * 0.88, 0.78, -14);
        const targetFov = 54 + (speedKmh / 420) * 16 + (nitroActive ? 8 : 0);
        camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 6);
        camera.updateProjectionMatrix();

        if (now - lastHudUpdate > 50) {
          lastHudUpdate = now;
          setHud({
            speedKmh: Math.round(speedKmh),
            gear: g.gear,
            rpmNorm: g.rpmNorm,
            nitro: Math.round(g.nitro),
            nitroActive,
            position: currentPosition,
            totalRacers: 4,
            raceTimeSec: g.raceTimeSec,
            distanceM: Math.round(g.distanceM),
            countdown: -1,
            toast: g.toast,
          });
        }

        if (g.distanceM >= RACE_DISTANCE_M) {
          audioRef.current?.playFinishFanfare();
          audioRef.current?.update(0.02, 0, false, false);
          clearAllInputs();
          const finalTime = Number(g.raceTimeSec.toFixed(2));
          const finalTop = Math.round(g.runTopSpeed);
          setFinishResult({ position: currentPosition, timeSec: finalTime, topSpeed: finalTop });
          setSave((prev) => {
            const next: SaveData = {
              ...prev,
              wins: prev.wins + (currentPosition === 1 ? 1 : 0),
              bestTimeSec: prev.bestTimeSec === null ? finalTime : Math.min(prev.bestTimeSec, finalTime),
              topSpeedKmh: Math.max(prev.topSpeedKmh, finalTop),
            };
            persistSave(next);
            return next;
          });
          setScreen('finished');
        }
      } else {
        audioRef.current?.update(0.02, 0, false, false);
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      carRigRef.current = null;
      disposeObjectTree(carRig.group);
      for (const r of rivalList) disposeObjectTree(r.rig.group);
      disposeObjectTree(finishArch);
      disposeObjectTree(startStrip);
      disposeObjectTree(turntableGroup);
      for (const p of props) disposeObjectTree(p);
      roadGeo.dispose();
      roadMat.dispose();
      roadTex.dispose();
      groundGeo.dispose();
      groundMat.dispose();
      railGeo.dispose();
      railMat.dispose();
      shadowTex.dispose();
      underglowTex.dispose();
      carbonTex.dispose();
      bTex.dispose();
      checkerTex.dispose();
      skyTex.dispose();
      envRT.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) container.removeChild(renderer.domElement);
    };
  }, [selectedCar, selectedMap, clearAllInputs]);

  const updateMod = (patch: Partial<CarMods>) => {
    const current = save.modsByCar[selectedCar.id] ?? DEFAULT_MODS;
    const next: SaveData = {
      ...save,
      modsByCar: { ...save.modsByCar, [selectedCar.id]: { ...current, ...patch } },
    };
    setSave(next);
    persistSave(next);
  };

  const toggleGearMode = () => {
    const next: SaveData = { ...save, gearMode: save.gearMode === 'auto' ? 'manual' : 'auto' };
    setSave(next);
    persistSave(next);
  };

  const cycleCar = (dir: -1 | 1) => {
    const idx = CARS.findIndex((c) => c.id === save.selectedCarId);
    const nextCar = CARS[(idx + dir + CARS.length) % CARS.length];
    const next: SaveData = { ...save, selectedCarId: nextCar.id };
    setSave(next);
    persistSave(next);
  };

  const selectCarById = (id: string) => {
    const next: SaveData = { ...save, selectedCarId: id };
    setSave(next);
    persistSave(next);
  };

  const selectMap = (mapId: MapId) => {
    const next: SaveData = { ...save, selectedMapId: mapId };
    setSave(next);
    persistSave(next);
  };

  const pickColor = (hex: string) => {
    const next: SaveData = { ...save, colorByCar: { ...save.colorByCar, [selectedCar.id]: hex } };
    setSave(next);
    persistSave(next);
  };

  const handleRestart = () => {
    worldResetFnRef.current?.();
    startRace();
  };

  const handleBackToGarage = () => {
    clearAllInputs();
    worldResetFnRef.current?.();
    audioRef.current?.update(0.02, 0, false, false);
    setScreen('garage');
  };

  const shellPanel = dark
    ? 'bg-slate-950/75 text-white border-white/15'
    : 'bg-white/85 text-slate-900 border-slate-900/15';

  const bindTouch = (key: keyof typeof touchRef.current) => ({
    onPointerDown: (e: ReactPointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      audioRef.current?.unlock();
      touchRef.current[key] = true;
    },
    onPointerUp: () => {
      touchRef.current[key] = false;
    },
    onPointerLeave: () => {
      touchRef.current[key] = false;
    },
    onPointerCancel: () => {
      touchRef.current[key] = false;
    },
  });

  const rpmClamped = Math.min(1, Math.max(0, hud.rpmNorm));
  const arcTotal = 165;
  const arcOffset = arcTotal - arcTotal * rpmClamped;

  return (
    <div className="fixed inset-0 z-50 h-[100dvh] w-full overflow-hidden select-none bg-slate-950 font-sans">
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {/* Portrait Mobile Overlay — Phone ghoralei full screen */}
      {isPortraitMobile && (
        <div className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-slate-950/95 p-6 text-center text-white backdrop-blur-md">
          <div className="mb-3 text-5xl">📱↻</div>
          <h3 className="text-xl font-black tracking-wide">ROTATE YOUR PHONE</h3>
          <p className="mt-1.5 text-xs text-slate-300">
            Landscape mode-e phone-ta ghuriye nao
          </p>
        </div>
      )}

      {/* Top Bar — ZERO Overlap */}
      <div className="pointer-events-none absolute top-0 right-0 left-0 z-20 flex flex-col gap-1.5 p-2.5 sm:flex-row sm:items-center sm:justify-between sm:p-4">
        <div className="pointer-events-auto flex items-center justify-between gap-2 sm:justify-start">
          <div className="flex items-center gap-1.5">
            {screen === 'garage' && onBack && (
              <button type="button" onClick={onBack} className={`flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold backdrop-blur-md ${shellPanel}`}>
                <ChevronLeft className="h-3.5 w-3.5" /> Back
              </button>
            )}
            {adminAccess && (
              <div className="flex items-center gap-1 rounded-xl border border-emerald-400/40 bg-emerald-500/20 px-2 py-1.5 text-[10px] font-black text-emerald-300 backdrop-blur-md">
                <ShieldCheck className="h-3.5 w-3.5" /> ALL 9 CARS
              </div>
            )}
            {screen === 'garage' && (
              <div className={`hidden items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold backdrop-blur-md md:flex ${shellPanel}`}>
                <Trophy className="h-3.5 w-3.5 text-yellow-400" />
                <span>WINS {save.wins}</span>
                {save.bestTimeSec !== null && <span className="opacity-80">BEST {save.bestTimeSec.toFixed(2)}s</span>}
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:hidden">
            <button
              type="button"
              onClick={toggleGearMode}
              className="flex items-center gap-1 rounded-xl border border-sky-400/40 bg-sky-500/20 px-2.5 py-1.5 text-[10px] font-black text-sky-200 backdrop-blur-md"
            >
              <SlidersHorizontal className="h-3 w-3" /> {save.gearMode === 'auto' ? 'AUTO' : 'MANUAL'}
            </button>
            {screen === 'race' && (
              <button type="button" onClick={() => { clearAllInputs(); setScreen('paused'); }} className={`rounded-xl border p-1.5 backdrop-blur-md ${shellPanel}`}>
                <Pause className="h-3.5 w-3.5" />
              </button>
            )}
            <button type="button" onClick={() => setMuted((m) => !m)} className={`rounded-xl border p-1.5 backdrop-blur-md ${shellPanel}`}>
              {muted ? <VolumeX className="h-3.5 w-3.5 text-rose-400" /> : <Volume2 className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>

        <div className="pointer-events-auto hidden items-center gap-2 sm:flex">
          <button
            type="button"
            onClick={toggleGearMode}
            className="flex items-center gap-1.5 rounded-xl border border-sky-400/40 bg-sky-500/20 px-3 py-2 text-xs font-black tracking-wide text-sky-200 backdrop-blur-md hover:bg-sky-500/30"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" /> {save.gearMode === 'auto' ? 'AUTO GEAR' : 'MANUAL (Q/E)'}
          </button>
          {screen === 'race' && (
            <>
              <button type="button" onClick={() => setCamMode((p) => (((p + 1) % 3) as 0 | 1 | 2))} className={`rounded-xl border p-2.5 backdrop-blur-md ${shellPanel}`}>
                <Camera className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => { clearAllInputs(); setScreen('paused'); }} className={`rounded-xl border p-2.5 backdrop-blur-md ${shellPanel}`}>
                <Pause className="h-4 w-4" />
              </button>
            </>
          )}
          <button type="button" onClick={() => setMuted((m) => !m)} className={`rounded-xl border p-2.5 backdrop-blur-md ${shellPanel}`}>
            {muted ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* GARAGE & MODIFICATION SHOP */}
      {screen === 'garage' && (
        <>
          <div className="pointer-events-none absolute inset-x-0 top-[36%] z-10 flex -translate-y-1/2 items-center justify-between px-3 sm:px-6">
            <button type="button" onClick={() => cycleCar(-1)} className={`pointer-events-auto rounded-full border p-2.5 backdrop-blur-md hover:scale-110 sm:p-3 ${shellPanel}`}>
              <ChevronLeft className="h-5 w-5 sm:h-6 sm:w-6" />
            </button>
            <button type="button" onClick={() => cycleCar(1)} className={`pointer-events-auto rounded-full border p-2.5 backdrop-blur-md hover:scale-110 sm:p-3 ${shellPanel}`}>
              <ChevronRight className="h-5 w-5 sm:h-6 sm:w-6" />
            </button>
          </div>

          <div className="pointer-events-none absolute right-0 bottom-0 left-0 z-20 flex flex-col gap-2 p-2.5 sm:gap-2.5 sm:p-5">
            <div className="pointer-events-auto mx-auto flex w-full max-w-5xl items-center justify-between gap-2">
              <div className="flex gap-1.5 overflow-x-auto pb-0.5">
                {CARS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => selectCarById(c.id)}
                    className={`shrink-0 rounded-xl border px-2.5 py-1 text-[10px] font-bold backdrop-blur-md sm:px-3 sm:py-1.5 sm:text-[11px] ${
                      c.id === save.selectedCarId ? 'border-sky-400 bg-sky-500/30 text-white' : 'border-white/15 bg-slate-950/65 text-slate-300'
                    }`}
                  >
                    {c.name.replace('Toyota ', '').replace('Dodge ', '').replace('Nissan ', '')}
                  </button>
                ))}
              </div>

              <div className="flex shrink-0 gap-1 rounded-xl border border-white/15 bg-slate-950/80 p-1 backdrop-blur-md">
                <button
                  type="button"
                  onClick={() => setGarageTab('select')}
                  className={`rounded-lg px-2.5 py-1 text-[10px] font-black sm:px-3 sm:text-[11px] ${garageTab === 'select' ? 'bg-sky-500 text-white' : 'text-slate-300'}`}
                >
                  SPECS
                </button>
                <button
                  type="button"
                  onClick={() => setGarageTab('mods')}
                  className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-[10px] font-black sm:px-3 sm:text-[11px] ${garageTab === 'mods' ? 'bg-amber-500 text-slate-950' : 'text-slate-300'}`}
                >
                  <Wrench className="h-3 w-3" /> MODS
                </button>
              </div>
            </div>

            <div className="pointer-events-auto mx-auto grid w-full max-w-5xl grid-cols-1 gap-2 sm:gap-3 lg:grid-cols-12">
              <div className={`rounded-2xl border p-3 backdrop-blur-md sm:p-4 lg:col-span-6 ${shellPanel}`}>
                {garageTab === 'select' ? (
                  <>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h2 className="text-base font-black sm:text-2xl">{selectedCar.name}</h2>
                        <p className="text-[10px] opacity-75 sm:text-xs">{selectedCar.tagline}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => audioRef.current?.revBurst(selectedCar)}
                        className="flex items-center gap-1 rounded-xl bg-amber-500 px-2.5 py-1 text-[11px] font-extrabold text-slate-950 sm:px-3 sm:py-1.5 sm:text-xs"
                      >
                        <Flame className="h-3.5 w-3.5" /> REV
                      </button>
                    </div>
                    <div className="mt-2 space-y-1 text-[11px] sm:mt-3 sm:space-y-1.5 sm:text-xs">
                      <div className="flex items-center gap-2">
                        <span className="w-14 opacity-75 sm:w-16">Top Spd</span>
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15 sm:h-2">
                          <div className="h-full rounded-full bg-sky-400" style={{ width: `${Math.min(100, (effectiveStats.topSpeedKmh / 500) * 100)}%` }} />
                        </div>
                        <span className="w-16 text-right font-bold sm:w-20">{effectiveStats.topSpeedKmh} km/h</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="w-14 opacity-75 sm:w-16">Accel</span>
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15 sm:h-2">
                          <div className="h-full rounded-full bg-emerald-400" style={{ width: `${Math.min(100, (effectiveStats.accelMs2 / 31) * 100)}%` }} />
                        </div>
                        <span className="w-16 text-right font-bold sm:w-20">Stage {selectedMods.engineStage}</span>
                      </div>
                    </div>
                    <div className="mt-2 flex items-center gap-2 sm:mt-3">
                      <span className="text-[10px] font-bold tracking-wider opacity-70">PAINT</span>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedCar.colors.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => pickColor(hex)}
                            className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${selectedColor === hex ? 'scale-110 border-white' : 'border-white/25'}`}
                            style={{ backgroundColor: hex }}
                          >
                            {selectedColor === hex && <Check className="h-3 w-3 text-white drop-shadow" />}
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="space-y-2 text-[11px] sm:text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold tracking-wider text-amber-400 uppercase">ENGINE</span>
                      <div className="flex gap-1">
                        {([0, 1, 2, 3] as const).map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => updateMod({ engineStage: st })}
                            className={`rounded-lg border px-2 py-0.5 text-[10px] font-bold sm:px-2.5 sm:py-1 sm:text-[11px] ${
                              selectedMods.engineStage === st ? 'border-amber-400 bg-amber-500 text-slate-950' : 'border-white/15 bg-white/5'
                            }`}
                          >
                            {st === 0 ? 'Stock' : `Stg ${st}`}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-bold tracking-wider text-sky-400 uppercase">SPOILER</span>
                      <div className="flex gap-1">
                        {(['stock', 'lip', 'gt', 'swan'] as SpoilerMod[]).map((sp) => (
                          <button
                            key={sp}
                            type="button"
                            onClick={() => updateMod({ spoiler: sp })}
                            className={`rounded-lg border px-2 py-0.5 text-[10px] font-bold uppercase sm:px-2.5 sm:py-1 sm:text-[11px] ${
                              selectedMods.spoiler === sp ? 'border-sky-400 bg-sky-500 text-white' : 'border-white/15 bg-white/5'
                            }`}
                          >
                            {sp}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-bold tracking-wider text-slate-300 uppercase">RIMS</span>
                      <div className="flex gap-1.5">
                        {RIM_OPTIONS.map((r) => (
                          <button
                            key={r.name}
                            type="button"
                            onClick={() => updateMod({ rimColor: r.hex })}
                            className={`h-5 w-5 rounded-full border-2 sm:h-6 sm:w-6 ${selectedMods.rimColor === r.hex ? 'scale-110 border-white' : 'border-white/25'}`}
                            style={{ backgroundColor: r.css }}
                            title={r.name}
                          />
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-bold tracking-wider text-fuchsia-400 uppercase">GLOW</span>
                      <div className="flex gap-1">
                        {UNDERGLOW_OPTIONS.map((u) => (
                          <button
                            key={u.id}
                            type="button"
                            onClick={() => updateMod({ underglow: u.id })}
                            className={`rounded-lg border px-1.5 py-0.5 text-[10px] font-bold sm:px-2 sm:py-1 ${
                              selectedMods.underglow === u.id ? 'border-white text-white' : 'border-white/15 text-slate-300'
                            }`}
                            style={{ backgroundColor: selectedMods.underglow === u.id ? u.css : 'rgba(255,255,255,0.06)' }}
                          >
                            {u.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className={`flex flex-col justify-between gap-2 rounded-2xl border p-3 backdrop-blur-md sm:gap-3 sm:p-4 lg:col-span-6 ${shellPanel}`}>
                <div>
                  <div className="mb-1.5 text-[10px] font-bold tracking-wider uppercase opacity-70">Track • No Traffic • 4-Car Sprint</div>
                  <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
                    {MAPS.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => selectMap(m.id)}
                        className={`rounded-xl border px-2 py-1.5 text-left sm:px-3 sm:py-2 ${
                          save.selectedMapId === m.id ? `border-white bg-gradient-to-br ${m.accent} text-white` : 'border-white/15 bg-white/5'
                        }`}
                      >
                        <div className="text-[11px] font-extrabold sm:text-xs">{m.name}</div>
                        <div className="hidden truncate text-[10px] opacity-85 sm:block">{m.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="hidden text-[11px] opacity-75 sm:block">
                    <b>W/S</b> Gas/Brake • <b>A/D</b> Steer • <b>Shift</b> Nitro • <b>Q/E</b> Gear
                  </div>
                  <button
                    type="button"
                    onClick={startRace}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 px-8 py-2 text-xs font-black text-white shadow-lg hover:brightness-110 sm:w-auto sm:py-2.5 sm:text-sm"
                  >
                    <Play className="h-4 w-4 fill-current" /> START RACE
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* RACE HUD */}
      {screen === 'race' && (
        <>
          <div className="pointer-events-none absolute top-11 left-1/2 z-10 flex -translate-x-1/2 items-center gap-3 rounded-2xl border border-white/15 bg-slate-950/75 px-3.5 py-1 text-white backdrop-blur-md sm:top-4 sm:gap-4 sm:px-5 sm:py-2">
            <div className="text-center">
              <div className="text-[8px] font-bold tracking-wider text-sky-400 sm:text-[10px]">POS</div>
              <div className="text-xs font-black tabular-nums sm:text-lg">
                {hud.position}<span className="text-[9px] text-slate-400 sm:text-xs">/{hud.totalRacers}</span>
              </div>
            </div>
            <div className="h-5 w-px bg-white/15 sm:h-7" />
            <div className="text-center">
              <div className="text-[8px] font-bold tracking-wider text-slate-400 sm:text-[10px]">LEFT</div>
              <div className="text-xs font-black tabular-nums sm:text-lg">
                {Math.max(0, (RACE_DISTANCE_M - hud.distanceM) / 1000).toFixed(2)} km
              </div>
            </div>
            <div className="h-5 w-px bg-white/15 sm:h-7" />
            <div className="text-center">
              <div className="text-[8px] font-bold tracking-wider text-emerald-400 sm:text-[10px]">TIME</div>
              <div className="text-xs font-black tabular-nums sm:text-lg">{hud.raceTimeSec.toFixed(1)}s</div>
            </div>
          </div>

          {hud.countdown > 0 && (
            <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
              <div className="animate-pulse text-7xl font-black text-amber-400 drop-shadow-[0_0_25px_rgba(251,191,36,0.7)] sm:text-8xl">
                {hud.countdown}
              </div>
            </div>
          )}

          {/* Speedometer */}
          <div className="pointer-events-auto absolute top-11 right-2.5 z-10 w-36 rounded-2xl border border-white/15 bg-slate-950/75 p-1.5 text-white backdrop-blur-md sm:top-auto sm:right-4 sm:bottom-4 sm:w-56 sm:p-3">
            <div className="flex items-center justify-between gap-1.5">
              <svg viewBox="0 0 120 72" className="h-11 w-20 overflow-visible sm:h-16 sm:w-28">
                <path d="M 10 62 A 52 52 0 0 1 110 62" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="9" strokeLinecap="round" />
                <path
                  d="M 10 62 A 52 52 0 0 1 110 62"
                  fill="none"
                  stroke={rpmClamped > 0.88 ? '#ef4444' : rpmClamped > 0.65 ? '#f59e0b' : '#38bdf8'}
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={arcTotal}
                  strokeDashoffset={arcOffset}
                />
                <text x="60" y="56" textAnchor="middle" className="fill-white text-[28px] font-black tabular-nums">
                  {hud.speedKmh}
                </text>
                <text x="60" y="69" textAnchor="middle" className="fill-slate-400 text-[9px] font-bold tracking-widest">
                  KM/H
                </text>
              </svg>
              <div className="flex flex-col items-center gap-0.5">
                {save.gearMode === 'manual' && (
                  <button type="button" onClick={() => shiftGear(1)} className="rounded bg-white/15 px-1.5 py-0.5 text-[9px] font-black hover:bg-white/25">▲</button>
                )}
                <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-sky-400/50 bg-sky-500/20 text-sm font-black text-sky-300 sm:h-10 sm:w-10 sm:text-xl">
                  {hud.gear}
                </div>
                {save.gearMode === 'manual' && (
                  <button type="button" onClick={() => shiftGear(-1)} className="rounded bg-white/15 px-1.5 py-0.5 text-[9px] font-black hover:bg-white/25">▼</button>
                )}
              </div>
            </div>
            <div className="mt-1 flex items-center gap-1.5">
              <Zap className={`h-3 w-3 ${hud.nitroActive ? 'text-sky-300' : 'text-slate-400'}`} />
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15">
                <div className="h-full rounded-full bg-gradient-to-r from-sky-400 to-indigo-400" style={{ width: `${hud.nitro}%` }} />
              </div>
              <span className="w-6 text-right text-[9px] font-bold tabular-nums">{hud.nitro}%</span>
            </div>
          </div>

          {/* MOBILE SEGMENT 1: Touch Steering Wheel (Left) */}
          <div className="pointer-events-auto absolute bottom-3 left-3 z-20 flex flex-col items-center gap-1 md:hidden">
            <div
              onPointerDown={handleWheelStart}
              onPointerMove={handleWheelMove}
              onPointerUp={handleWheelEnd}
              onPointerCancel={handleWheelEnd}
              style={{ transform: `rotate(${wheelDeg}deg)` }}
              className="flex h-24 w-24 touch-none items-center justify-center rounded-full border-[5px] border-slate-300/70 bg-slate-950/65 shadow-2xl backdrop-blur-md transition-transform duration-75"
            >
              <div className="relative flex h-full w-full items-center justify-center rounded-full border-2 border-sky-400/40">
                <div className="h-2 w-full bg-slate-300/40" />
                <div className="absolute h-6 w-6 rounded-full border-2 border-sky-400 bg-slate-900" />
              </div>
            </div>
            <span className="text-[9px] font-black tracking-widest text-slate-300/80">STEER</span>
          </div>

          {/* MOBILE SEGMENT 2: Real Car Pedals + Nitro + Manual Gear (Right) */}
          <div className="pointer-events-auto absolute right-3 bottom-3 z-20 flex items-end gap-2 md:hidden">
            {save.gearMode === 'manual' && (
              <div className="flex flex-col gap-1.5 pb-1">
                <button
                  type="button"
                  onPointerDown={(e) => { e.preventDefault(); shiftGear(1); }}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-400/50 bg-sky-500/25 text-xs font-black text-sky-200 active:scale-95"
                >
                  +G
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => { e.preventDefault(); shiftGear(-1); }}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-400/50 bg-sky-500/25 text-xs font-black text-sky-200 active:scale-95"
                >
                  -G
                </button>
              </div>
            )}
            <button
              type="button"
              {...bindTouch('nitro')}
              className="flex h-12 w-12 items-center justify-center rounded-2xl border border-sky-400/60 bg-sky-500/35 text-sky-100 active:scale-95"
            >
              <Zap className="h-5 w-5" />
            </button>
            <button
              type="button"
              {...bindTouch('down')}
              className="flex h-14 w-12 flex-col items-center justify-center rounded-xl border border-rose-400/60 bg-rose-600/40 text-white active:scale-95"
            >
              <ArrowDown className="h-5 w-5" />
              <span className="text-[8px] font-black">BRK</span>
            </button>
            <button
              type="button"
              {...bindTouch('up')}
              className="flex h-20 w-14 flex-col items-center justify-center rounded-xl border border-emerald-400/70 bg-emerald-600/50 text-white active:scale-95"
            >
              <ArrowUp className="h-6 w-6" />
              <span className="text-[8px] font-black">GAS</span>
            </button>
          </div>
        </>
      )}

      {/* PAUSE MODAL */}
      {screen === 'paused' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl border border-white/15 bg-slate-900/95 p-6 text-center text-white shadow-2xl">
            <h3 className="text-2xl font-black">PAUSED</h3>
            <div className="mt-6 flex flex-col gap-2.5">
              <button type="button" onClick={() => setScreen('race')} className="flex items-center justify-center gap-2 rounded-xl bg-sky-500 py-3 text-sm font-black">
                <Play className="h-4 w-4 fill-current" /> RESUME
              </button>
              <button type="button" onClick={handleRestart} className="flex items-center justify-center gap-2 rounded-xl bg-white/10 py-3 text-sm font-bold">
                <RotateCcw className="h-4 w-4" /> RESTART
              </button>
              <button type="button" onClick={handleBackToGarage} className="rounded-xl border border-white/15 py-3 text-sm font-bold text-slate-300">
                GARAGE
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FINISH MODAL */}
      {screen === 'finished' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl border border-sky-400/30 bg-slate-900/95 p-6 text-center text-white shadow-2xl">
            <div className="text-xs font-extrabold tracking-widest text-emerald-400 uppercase">FINISH LINE</div>
            <h3 className="mt-1 text-4xl font-black">
              {finishResult.position === 1
                ? '1ST PLACE 🏆'
                : `${finishResult.position}${finishResult.position === 2 ? 'ND' : finishResult.position === 3 ? 'RD' : 'TH'} PLACE`}
            </h3>
            <div className="mt-4 grid grid-cols-2 gap-2 rounded-2xl bg-white/5 p-3 text-xs">
              <div>
                <div className="text-slate-400">TIME</div>
                <div className="mt-0.5 text-base font-black">{finishResult.timeSec.toFixed(2)}s</div>
              </div>
              <div>
                <div className="text-slate-400">TOP SPD</div>
                <div className="mt-0.5 text-base font-black">{finishResult.topSpeed} km/h</div>
              </div>
            </div>
            <div className="mt-5 flex flex-col gap-2.5">
              <button type="button" onClick={handleRestart} className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 py-3 text-sm font-black">
                <RotateCcw className="h-4 w-4" /> RACE AGAIN
              </button>
              <button type="button" onClick={handleBackToGarage} className="rounded-xl border border-white/15 py-3 text-sm font-bold text-slate-300">
                GARAGE &amp; MODS
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}