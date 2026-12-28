import { useState, useEffect, useCallback, useRef } from 'react';
import { ArrowLeft, RotateCcw, Trophy, Users, Bot, Crown, Star, Volume2, VolumeX } from 'lucide-react';

type Color = 'red' | 'green' | 'yellow' | 'blue';
type GameMode = 'ai' | '2p' | '3p' | '4p';

interface Token {
  id: number;
  color: Color;
  pos: number; // -1 = base, 0..50 = track, 51..55 = home stretch, 56 = finished
}

const COLOR_STYLES: Record<
  Color,
  {
    name: string;
    primary: string;
    darkHex: string;
    lightHex: string;
    bg: string;
    border: string;
    text: string;
    ring: string;
  }
> = {
  red: {
    name: 'Red',
    primary: '#E53935',
    darkHex: '#9A0007',
    lightHex: '#FF8A80',
    bg: 'bg-[#E53935]',
    border: 'border-[#E53935]',
    text: 'text-red-400',
    ring: 'ring-red-400',
  },
  green: {
    name: 'Green',
    primary: '#43A047',
    darkHex: '#1B5E20',
    lightHex: '#A5D6A7',
    bg: 'bg-[#43A047]',
    border: 'border-[#43A047]',
    text: 'text-emerald-400',
    ring: 'ring-emerald-400',
  },
  yellow: {
    name: 'Yellow',
    primary: '#FDD835',
    darkHex: '#C6A700',
    lightHex: '#FFF59D',
    bg: 'bg-[#FDD835]',
    border: 'border-[#FDD835]',
    text: 'text-amber-300',
    ring: 'ring-amber-300',
  },
  blue: {
    name: 'Blue',
    primary: '#1E88E5',
    darkHex: '#0D47A1',
    lightHex: '#90CAF9',
    bg: 'bg-[#1E88E5]',
    border: 'border-[#1E88E5]',
    text: 'text-sky-400',
    ring: 'ring-sky-400',
  },
};

const START_OFFSET: Record<Color, number> = {
  red: 0,
  green: 13,
  yellow: 26,
  blue: 39,
};

const SAFE_SQUARES = new Set([0, 8, 13, 21, 26, 34, 39, 47]);

const OUTER_TRACK: [number, number][] = [
  [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
  [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6],
  [0, 7],
  [0, 8], [1, 8], [2, 8], [3, 8], [4, 8], [5, 8],
  [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14],
  [7, 14],
  [8, 14], [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],
  [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8],
  [14, 7],
  [14, 6], [13, 6], [12, 6], [11, 6], [10, 6], [9, 6],
  [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0],
  [7, 0],
  [6, 0],
];

const HOME_STRETCH: Record<Color, [number, number][]> = {
  red: [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],
  green: [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],
  yellow: [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]],
  blue: [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]],
};

function useLudoSound(muted: boolean) {
  const ctxRef = useRef<AudioContext | null>(null);

  const getCtx = () => {
    if (!ctxRef.current) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      ctxRef.current = new AudioCtx();
    }
    if (ctxRef.current.state === 'suspended') ctxRef.current.resume();
    return ctxRef.current;
  };

  const playTone = (freq: number, dur: number, type: OscillatorType = 'sine', delay = 0, vol = 0.14) => {
    if (muted) return;
    try {
      const ctx = getCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);
      gain.gain.setValueAtTime(vol, ctx.currentTime + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + delay);
      osc.stop(ctx.currentTime + delay + dur);
    } catch {
      // ignore audio errors
    }
  };

  return {
    roll: () => {
      for (let i = 0; i < 6; i++) {
        playTone(220 + Math.random() * 260, 0.045, 'triangle', i * 0.065, 0.12);
      }
    },
    move: () => {
      playTone(420, 0.08, 'sine', 0, 0.15);
      playTone(620, 0.09, 'sine', 0.05, 0.12);
    },
    six: () => {
      playTone(523, 0.1, 'triangle', 0, 0.16);
      playTone(659, 0.1, 'triangle', 0.08, 0.16);
      playTone(784, 0.18, 'triangle', 0.16, 0.18);
    },
    capture: () => {
      playTone(300, 0.12, 'sawtooth', 0, 0.12);
      playTone(180, 0.22, 'sawtooth', 0.08, 0.14);
    },
    home: () => {
      playTone(523, 0.12, 'sine', 0, 0.16);
      playTone(659, 0.12, 'sine', 0.1, 0.16);
      playTone(784, 0.12, 'sine', 0.2, 0.16);
      playTone(1046, 0.28, 'sine', 0.3, 0.2);
    },
    win: () => {
      [523, 659, 784, 1046, 784, 1046].forEach((f, i) => {
        playTone(f, i === 5 ? 0.45 : 0.14, 'triangle', i * 0.12, 0.18);
      });
    },
  };
}

function getGlobalIndex(color: Color, pos: number): number | null {
  if (pos < 0 || pos > 50) return null;
  return (START_OFFSET[color] + pos) % 52;
}

function getTokenCenter(token: Token): { top: number; left: number } {
  if (token.pos === 56) {
    const homeSpots: Record<Color, [number, number]> = {
      red: [7.5, 6.7],
      green: [6.7, 7.5],
      yellow: [7.5, 8.3],
      blue: [8.3, 7.5],
    };
    const [r, c] = homeSpots[token.color];
    return { top: (r / 15) * 100, left: (c / 15) * 100 };
  }
  if (token.pos >= 51) {
    const [r, c] = HOME_STRETCH[token.color][token.pos - 51];
    return { top: ((r + 0.5) / 15) * 100, left: ((c + 0.5) / 15) * 100 };
  }
  const gIdx = (START_OFFSET[token.color] + token.pos) % 52;
  const [r, c] = OUTER_TRACK[gIdx];
  return { top: ((r + 0.5) / 15) * 100, left: ((c + 0.5) / 15) * 100 };
}

function initTokens(activeColors: Color[]): Token[] {
  const list: Token[] = [];
  for (const color of activeColors) {
    for (let i = 0; i < 4; i++) {
      list.push({ id: i, color, pos: -1 });
    }
  }
  return list;
}

function Pawn3D({ color, movable, inBase = false }: { color: Color; movable: boolean; inBase?: boolean }) {
  const st = COLOR_STYLES[color];
  return (
    <div
      style={{
        background: `radial-gradient(circle at 30% 25%, #FFFFFF 0%, ${st.lightHex} 20%, ${st.primary} 55%, ${st.darkHex} 100%)`,
        boxShadow: movable
          ? `0 0 0 3px #ffffff, 0 0 16px ${st.primary}, 0 6px 10px rgba(0,0,0,0.55)`
          : `inset 0 -4px 6px rgba(0,0,0,0.38), inset 0 2px 4px rgba(255,255,255,0.6), 0 4px 8px rgba(0,0,0,0.5)`,
      }}
      className={`relative flex items-center justify-center rounded-full border-2 border-white transition-transform ${
        inBase ? 'h-[82%] w-[82%]' : 'h-6 w-6 sm:h-7 sm:w-7'
      } ${movable ? 'animate-bounce scale-110 cursor-pointer' : 'hover:scale-105'}`}
    >
      <div
        className="h-[48%] w-[48%] rounded-full border border-white/80"
        style={{
          background: `radial-gradient(circle at 35% 30%, ${st.lightHex}, ${st.darkHex})`,
          boxShadow: 'inset 0 2px 3px rgba(0,0,0,0.4)',
        }}
      />
      <span className="pointer-events-none absolute left-[18%] top-[12%] h-[22%] w-[32%] rounded-full bg-white/85 blur-[0.5px]" />
    </div>
  );
}

function DiceBox({
  value,
  rolling,
  active,
  onClick,
  color,
}: {
  value: number;
  rolling: boolean;
  active: boolean;
  onClick: () => void;
  color: Color;
}) {
  const dots: Record<number, number[]> = {
    1: [4],
    2: [0, 8],
    3: [0, 4, 8],
    4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8],
    6: [0, 2, 3, 5, 6, 8],
  };
  const show = dots[value] || [4];

  return (
    <div style={{ perspective: '400px' }}>
      <button
        onClick={onClick}
        disabled={!active || rolling}
        style={{
          transform: rolling
            ? 'rotateX(360deg) rotateY(360deg) scale(1.08)'
            : active
            ? 'rotateX(14deg) rotateY(-8deg)'
            : 'rotateX(6deg)',
          boxShadow: active
            ? '0 5px 0 #94a3b8, 0 9px 18px rgba(251,191,36,0.65), inset 0 2px 3px #ffffff'
            : '0 4px 0 #64748b, 0 6px 10px rgba(0,0,0,0.45), inset 0 2px 2px #ffffff',
        }}
        className={`relative flex h-12 w-12 items-center justify-center rounded-xl border-2 p-1.5 transition-all duration-300 sm:h-14 sm:w-14 ${
          active
            ? 'border-amber-300 bg-gradient-to-br from-white via-slate-50 to-slate-200 cursor-pointer hover:-translate-y-0.5 active:translate-y-1'
            : 'border-slate-300/70 bg-gradient-to-br from-slate-100 to-slate-300 opacity-70 cursor-default'
        }`}
      >
        <div
          className={`grid h-full w-full grid-cols-3 grid-rows-3 gap-0.5 ${
            rolling ? 'animate-spin' : ''
          }`}
        >
          {Array.from({ length: 9 }).map((_, idx) => (
            <div key={idx} className="flex items-center justify-center">
              {show.includes(idx) && (
                <span
                  className="h-2.5 w-2.5 rounded-full sm:h-3 sm:w-3"
                  style={{
                    background:
                      value === 6
                        ? 'radial-gradient(circle at 30% 30%, #ff8a80, #d32f2f 60%, #7f0000)'
                        : `radial-gradient(circle at 30% 30%, ${COLOR_STYLES[color].lightHex}, ${COLOR_STYLES[color].darkHex} 75%)`,
                    boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.5)',
                  }}
                />
              )}
            </div>
          ))}
        </div>
      </button>
    </div>
  );
}

export default function LudoGame({ dark, onBack }: { dark: boolean; onBack: () => void }) {
  const [mode, setMode] = useState<GameMode | null>(null);
  const [muted, setMuted] = useState(false);
  const [activeColors, setActiveColors] = useState<Color[]>(['red', 'green']);
  const [tokens, setTokens] = useState<Token[]>([]);
  const [turnIdx, setTurnIdx] = useState(0);
  const [dice, setDice] = useState(6);
  const [rolling, setRolling] = useState(false);
  const [hasRolled, setHasRolled] = useState(false);
  const [message, setMessage] = useState('Tap your dice to roll!');
  const [winner, setWinner] = useState<Color | null>(null);

  const sfx = useLudoSound(muted);
  const currentColor = activeColors[turnIdx] || 'red';
  const isAITurn = mode === 'ai' && currentColor === 'green';

  const startGame = (m: GameMode) => {
    const colors: Color[] =
      m === 'ai' || m === '2p'
        ? ['red', 'green']
        : m === '3p'
        ? ['red', 'green', 'yellow']
        : ['red', 'green', 'yellow', 'blue'];
    setMode(m);
    setActiveColors(colors);
    setTokens(initTokens(colors));
    setTurnIdx(0);
    setDice(1);
    setHasRolled(false);
    setRolling(false);
    setWinner(null);
    setMessage(`${COLOR_STYLES[colors[0]].name}'s Turn — Roll the Dice!`);
  };

  const canMove = useCallback((token: Token, rollVal: number): boolean => {
    if (token.pos === 56) return false;
    if (token.pos === -1) return rollVal === 6;
    return token.pos + rollVal <= 56;
  }, []);

  const nextTurn = useCallback((colors: Color[], currIdx: number, extraTurn: boolean) => {
    if (extraTurn) {
      setHasRolled(false);
      setMessage(`${COLOR_STYLES[colors[currIdx]].name} gets an Extra Turn!`);
      return;
    }
    const next = (currIdx + 1) % colors.length;
    setTurnIdx(next);
    setHasRolled(false);
    setMessage(`${COLOR_STYLES[colors[next]].name}'s Turn!`);
  }, []);

  const executeMove = useCallback(
    (tokenToMove: Token, rollVal: number) => {
      setTokens((prev) => {
        const updated = prev.map((t) => ({ ...t }));
        const idx = updated.findIndex((t) => t.color === tokenToMove.color && t.id === tokenToMove.id);
        if (idx === -1) return prev;

        const target = updated[idx];
        const newPos = target.pos === -1 ? 0 : target.pos + rollVal;
        target.pos = newPos;

        let captured = false;
        const gIdx = getGlobalIndex(target.color, newPos);
        if (gIdx !== null && !SAFE_SQUARES.has(gIdx)) {
          for (const other of updated) {
            if (other.color !== target.color && getGlobalIndex(other.color, other.pos) === gIdx) {
              other.pos = -1;
              captured = true;
            }
          }
        }

        const colorTokens = updated.filter((t) => t.color === target.color);
        if (colorTokens.every((t) => t.pos === 56)) {
          sfx.win();
          setWinner(target.color);
          setMessage(`${COLOR_STYLES[target.color].name} Wins! 🏆`);
          return updated;
        }

        const reachedHome = newPos === 56;
        if (captured) sfx.capture();
        else if (reachedHome) sfx.home();
        else sfx.move();

        const extra = rollVal === 6 || captured || reachedHome;
        setTimeout(() => nextTurn(activeColors, turnIdx, extra), 350);
        return updated;
      });
    },
    [activeColors, turnIdx, nextTurn, sfx]
  );

  const handleRoll = useCallback(() => {
    if (rolling || hasRolled || winner) return;
    sfx.roll();
    setRolling(true);
    setTimeout(() => {
      const val = Math.floor(Math.random() * 6) + 1;
      setDice(val);
      setRolling(false);
      setHasRolled(true);
      if (val === 6) sfx.six();

      const movable = tokens.filter((t) => t.color === currentColor && canMove(t, val));
      if (movable.length === 0) {
        setMessage(`${COLOR_STYLES[currentColor].name} rolled ${val} — No moves`);
        setTimeout(() => nextTurn(activeColors, turnIdx, false), 800);
      } else if (movable.length === 1 && !isAITurn) {
        setMessage(`${COLOR_STYLES[currentColor].name} rolled ${val}!`);
        setTimeout(() => executeMove(movable[0], val), 380);
      } else {
        setMessage(`${COLOR_STYLES[currentColor].name} rolled ${val} — Tap a glowing token!`);
      }
    }, 520);
  }, [activeColors, canMove, currentColor, executeMove, hasRolled, isAITurn, nextTurn, rolling, sfx, tokens, turnIdx, winner]);

  useEffect(() => {
    if (!mode || winner || !isAITurn || rolling) return;
    if (!hasRolled) {
      const t = setTimeout(() => handleRoll(), 680);
      return () => clearTimeout(t);
    }
    const movable = tokens.filter((t) => t.color === currentColor && canMove(t, dice));
    if (movable.length > 0) {
      const t = setTimeout(() => {
        const bringOut = movable.find((m) => m.pos === -1);
        const choice = bringOut || movable.sort((a, b) => b.pos - a.pos)[0];
        executeMove(choice, dice);
      }, 650);
      return () => clearTimeout(t);
    }
  }, [canMove, currentColor, dice, executeMove, handleRoll, hasRolled, isAITurn, mode, rolling, tokens, winner]);

  const handleTokenClick = (token: Token) => {
    if (!hasRolled || rolling || winner || isAITurn) return;
    if (token.color !== currentColor || !canMove(token, dice)) return;
    executeMove(token, dice);
  };

  if (!mode) {
    return (
      <div className="mx-auto max-w-xl py-6">
        <button
          onClick={onBack}
          className={`mb-6 flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            dark ? 'bg-white/10 hover:bg-white/20 text-white' : 'bg-slate-200 hover:bg-slate-300 text-slate-800'
          }`}
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </button>

        <div className="rounded-3xl border-2 border-amber-400/50 bg-gradient-to-b from-[#1a237e] via-[#0d47a1] to-[#082567] p-8 text-center text-white shadow-[0_20px_50px_rgba(0,0,0,0.6)]">
          <div className="mx-auto mb-3 flex h-20 w-20 items-center justify-center rounded-full border-4 border-amber-300 bg-gradient-to-br from-amber-400 to-orange-600 shadow-lg">
            <Crown className="h-10 w-10 text-white" />
          </div>
          <h2 className="text-4xl font-black tracking-wide text-amber-300 drop-shadow">LUDO KING</h2>
          <p className="mt-1 text-xs font-semibold uppercase tracking-widest text-sky-200">
            Royal Classic Edition
          </p>

          <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              onClick={() => startGame('ai')}
              className="flex items-center justify-center gap-2 rounded-2xl border-2 border-red-300 bg-gradient-to-b from-red-500 to-red-700 py-4 text-sm font-extrabold text-white shadow-lg transition hover:scale-[1.03]"
            >
              <Bot className="h-5 w-5" /> Computer (AI)
            </button>
            <button
              onClick={() => startGame('2p')}
              className="flex items-center justify-center gap-2 rounded-2xl border-2 border-emerald-300 bg-gradient-to-b from-emerald-500 to-emerald-700 py-4 text-sm font-extrabold text-white shadow-lg transition hover:scale-[1.03]"
            >
              <Users className="h-5 w-5" /> 2 Players
            </button>
            <button
              onClick={() => startGame('3p')}
              className="flex items-center justify-center gap-2 rounded-2xl border-2 border-amber-300 bg-gradient-to-b from-amber-400 to-amber-600 py-4 text-sm font-extrabold text-slate-950 shadow-lg transition hover:scale-[1.03]"
            >
              <Users className="h-5 w-5" /> 3 Players
            </button>
            <button
              onClick={() => startGame('4p')}
              className="flex items-center justify-center gap-2 rounded-2xl border-2 border-sky-300 bg-gradient-to-b from-sky-500 to-sky-700 py-4 text-sm font-extrabold text-white shadow-lg transition hover:scale-[1.03]"
            >
              <Users className="h-5 w-5" /> 4 Players
            </button>
          </div>
        </div>
      </div>
    );
  }

  const getTrackCellStyle = (r: number, c: number): { bg: string; arrow?: string } => {
    if (r === 7 && c >= 1 && c <= 5) return { bg: '#E53935' };
    if (c === 7 && r >= 1 && r <= 5) return { bg: '#43A047' };
    if (r === 7 && c >= 9 && c <= 13) return { bg: '#FDD835' };
    if (c === 7 && r >= 9 && r <= 13) return { bg: '#1E88E5' };
    if (r === 6 && c === 1) return { bg: '#E53935', arrow: '→' };
    if (r === 1 && c === 8) return { bg: '#43A047', arrow: '↓' };
    if (r === 8 && c === 13) return { bg: '#FDD835', arrow: '←' };
    if (r === 13 && c === 6) return { bg: '#1E88E5', arrow: '↑' };
    return { bg: '#FFFFFF' };
  };

  const renderPlayerCard = (color: Color) => {
    const active = currentColor === color && !winner;
    const playing = activeColors.includes(color);
    const st = COLOR_STYLES[color];
    const label = mode === 'ai' && color === 'green' ? 'CPU' : st.name;

    return (
      <div
        className={`flex items-center gap-2.5 rounded-2xl border-2 px-3 py-1.5 backdrop-blur-sm transition ${
          active
            ? 'border-amber-300 bg-[#0f172a]/90 shadow-[0_0_16px_rgba(251,191,36,0.6)] scale-[1.03]'
            : playing
            ? 'border-white/20 bg-[#0f172a]/70'
            : 'border-white/10 bg-[#0f172a]/40 opacity-40'
        }`}
      >
        <div
          className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white text-xs font-black text-white shadow"
          style={{ backgroundColor: st.primary }}
        >
          {label.slice(0, 2).toUpperCase()}
        </div>
        <div className="hidden sm:block text-left">
          <div className="text-xs font-extrabold text-white">{label}</div>
          <div className="text-[10px] font-semibold text-amber-300">
            {active ? 'Your Turn' : playing ? 'Waiting' : 'Off'}
          </div>
        </div>
        {playing && (
          <DiceBox
            value={active ? dice : 6}
            rolling={active && rolling}
            active={active && !hasRolled && !isAITurn}
            onClick={handleRoll}
            color={color}
          />
        )}
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-[540px] py-2">
      <div className="mb-3 flex items-center justify-between gap-2">
        <button
          onClick={() => setMode(null)}
          className="flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-[#0f172a]/80 px-3 py-2 text-xs font-bold text-white hover:bg-[#1e293b]"
        >
          <ArrowLeft className="h-4 w-4" /> Modes
        </button>

        <div className="flex items-center gap-2 rounded-full border border-amber-400/50 bg-[#0f172a]/85 px-4 py-1.5 text-xs font-bold text-amber-300 shadow">
          <Crown className="h-3.5 w-3.5" />
          <span>{message}</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setMuted((m) => !m)}
            title={muted ? 'Unmute Sound' : 'Mute Sound'}
            className="flex items-center justify-center rounded-xl border border-amber-400/40 bg-[#0f172a]/80 p-2 text-xs font-bold text-white hover:bg-[#1e293b]"
          >
            {muted ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4 text-emerald-400" />}
          </button>
          <button
            onClick={() => startGame(mode)}
            className="flex items-center justify-center rounded-xl border border-amber-400/40 bg-[#0f172a]/80 p-2 text-xs font-bold text-white hover:bg-[#1e293b]"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mb-2.5 flex items-center justify-between px-1">
        {renderPlayerCard('red')}
        {renderPlayerCard('green')}
      </div>

      <div className="relative mx-auto aspect-square w-full rounded-xl border-[6px] border-[#FFD54F] bg-[#1a237e] p-1 shadow-[0_14px_40px_rgba(0,0,0,0.75)]">
        <div className="relative h-full w-full bg-white">
          <div className="grid h-full w-full grid-cols-15 grid-rows-15">
            {Array.from({ length: 15 }).map((_, r) =>
              Array.from({ length: 15 }).map((__, c) => {
                const inBase =
                  (r < 6 && c < 6) ||
                  (r < 6 && c > 8) ||
                  (r > 8 && c > 8) ||
                  (r > 8 && c < 6);
                const inCenter = r >= 6 && r <= 8 && c >= 6 && c <= 8;
                if (inBase || inCenter) return <div key={`${r}-${c}`} />;

                const gIdx = OUTER_TRACK.findIndex(([tr, tc]) => tr === r && tc === c);
                const isSafe = gIdx !== -1 && SAFE_SQUARES.has(gIdx);
                const { bg, arrow } = getTrackCellStyle(r, c);
                const isColored = bg !== '#FFFFFF';

                return (
                  <div
                    key={`${r}-${c}`}
                    style={{ backgroundColor: bg }}
                    className="relative flex items-center justify-center border-[0.5px] border-slate-400/70"
                  >
                    {arrow ? (
                      <span className="text-[11px] font-black text-white">{arrow}</span>
                    ) : isSafe ? (
                      <Star
                        className={`h-3 w-3 ${isColored ? 'text-white fill-white/80' : 'text-slate-500 fill-slate-300'}`}
                      />
                    ) : null}
                  </div>
                );
              })
            )}
          </div>

          {([
            { color: 'red' as Color, pos: 'top-0 left-0' },
            { color: 'green' as Color, pos: 'top-0 right-0' },
            { color: 'yellow' as Color, pos: 'bottom-0 right-0' },
            { color: 'blue' as Color, pos: 'bottom-0 left-0' },
          ]).map(({ color, pos }) => (
            <div
              key={color}
              style={{ backgroundColor: COLOR_STYLES[color].primary }}
              className={`absolute ${pos} flex h-[40%] w-[40%] items-center justify-center border-[1.5px] border-slate-700/40 p-[7%]`}
            >
              <div className="grid h-full w-full grid-cols-2 grid-rows-2 place-items-center rounded-xl bg-white p-[10%] shadow-inner">
                {[0, 1, 2, 3].map((slot) => {
                  const baseTok = tokens.find(
                    (t) => t.color === color && t.id === slot && t.pos === -1
                  );
                  const movable =
                    !!baseTok &&
                    hasRolled &&
                    !rolling &&
                    !winner &&
                    !isAITurn &&
                    baseTok.color === currentColor &&
                    canMove(baseTok, dice);

                  return (
                    <div
                      key={slot}
                      style={{ borderColor: COLOR_STYLES[color].primary }}
                      className="flex h-[78%] w-[78%] items-center justify-center rounded-full border-[3px] bg-slate-50 shadow-inner"
                    >
                      {baseTok && (
                        <button
                          onClick={() => handleTokenClick(baseTok)}
                          disabled={!movable}
                          className="pointer-events-auto flex h-full w-full items-center justify-center"
                        >
                          <Pawn3D color={color} movable={movable} inBase />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

          <svg
            viewBox="0 0 100 100"
            className="pointer-events-none absolute left-[40%] top-[40%] h-[20%] w-[20%]"
          >
            <polygon points="0,0 100,0 50,50" fill="#43A047" stroke="#FFFFFF" strokeWidth="1" />
            <polygon points="100,0 100,100 50,50" fill="#FDD835" stroke="#FFFFFF" strokeWidth="1" />
            <polygon points="100,100 0,100 50,50" fill="#1E88E5" stroke="#FFFFFF" strokeWidth="1" />
            <polygon points="0,100 0,0 50,50" fill="#E53935" stroke="#FFFFFF" strokeWidth="1" />
            <circle cx="50" cy="50" r="11" fill="#FFFFFF" stroke="#FFB300" strokeWidth="2.5" />
          </svg>

          <div className="pointer-events-none absolute inset-0 z-20">
            {tokens.filter((tok) => tok.pos !== -1).map((tok) => {
              const { top, left } = getTokenCenter(tok);
              const movable =
                hasRolled &&
                !rolling &&
                !winner &&
                !isAITurn &&
                tok.color === currentColor &&
                canMove(tok, dice);

              return (
                <button
                  key={`${tok.color}-${tok.id}`}
                  onClick={() => handleTokenClick(tok)}
                  disabled={!movable}
                  style={{
                    top: `${top}%`,
                    left: `${left}%`,
                    transform: 'translate(-50%, -50%)',
                    zIndex: movable ? 40 : 20,
                  }}
                  className={`pointer-events-auto absolute flex items-center justify-center ${
                    movable ? 'cursor-pointer' : 'cursor-default'
                  }`}
                >
                  <Pawn3D color={tok.color} movable={movable} />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mt-2.5 flex items-center justify-between px-1">
        {renderPlayerCard('blue')}
        {renderPlayerCard('yellow')}
      </div>

      {winner && (
        <div className="mt-4 flex items-center justify-center gap-2 rounded-2xl border-2 border-amber-300 bg-gradient-to-r from-amber-500 to-orange-500 py-3 text-sm font-black text-slate-950 shadow-xl">
          <Trophy className="h-5 w-5" /> {COLOR_STYLES[winner].name} Wins the Match!
        </div>
      )}
    </div>
  );
}