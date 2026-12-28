import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Play, RotateCcw, Trophy } from 'lucide-react';

interface EndlessRunnerProps {
  dark: boolean;
  onBack: () => void;
}

type Obstacle = {
  lane: number; // 0 = left, 1 = center, 2 = right
  y: number;
  type: 'barrier' | 'coin';
};

export default function EndlessRunner({ dark, onBack }: EndlessRunnerProps) {
  const [started, setStarted] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [lane, setLane] = useState(1);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState<number>(() => {
    try {
      return Number(localStorage.getItem('cb_runner_best') || 0);
    } catch {
      return 0;
    }
  });
  const [coins, setCoins] = useState(0);
  const [obstacles, setObstacles] = useState<Obstacle[]>([]);

  const laneRef = useRef(lane);
  const speedRef = useRef(3.2);
  const scoreRef = useRef(0);
  const coinsRef = useRef(0);
  const gameOverRef = useRef(false);

  useEffect(() => {
    laneRef.current = lane;
  }, [lane]);

  const startGame = () => {
    setStarted(true);
    setGameOver(false);
    gameOverRef.current = false;
    setLane(1);
    laneRef.current = 1;
    setScore(0);
    scoreRef.current = 0;
    setCoins(0);
    coinsRef.current = 0;
    speedRef.current = 3.2;
    setObstacles([]);
  };

  // Keyboard controls
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!started || gameOverRef.current) return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        setLane((l) => Math.max(0, l - 1));
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        setLane((l) => Math.min(2, l + 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [started]);

  // Game loop
  useEffect(() => {
    if (!started || gameOver) return;

    let frameId: number;
    let lastSpawn = performance.now();

    const tick = (now: number) => {
      if (gameOverRef.current) return;

      // Increase speed & score continuously (no level limit)
      speedRef.current = Math.min(10, speedRef.current + 0.0018);
      scoreRef.current += 0.15 * (speedRef.current / 3.2);
      setScore(Math.floor(scoreRef.current));

      // Spawn obstacles or coins
      const spawnInterval = Math.max(380, 950 - speedRef.current * 55);
      if (now - lastSpawn > spawnInterval) {
        lastSpawn = now;
        const obsLane = Math.floor(Math.random() * 3);
        const isCoin = Math.random() < 0.35;
        setObstacles((prev) => [
          ...prev,
          { lane: obsLane, y: -12, type: isCoin ? 'coin' : 'barrier' },
        ]);
      }

      // Move & check collision
      setObstacles((prev) => {
        const next: Obstacle[] = [];
        for (const o of prev) {
          const newY = o.y + speedRef.current * 0.48;
          // Player zone is around y = 76 to 90
          if (newY >= 76 && newY <= 90 && o.lane === laneRef.current) {
            if (o.type === 'coin') {
              coinsRef.current += 1;
              scoreRef.current += 15;
              setCoins(coinsRef.current);
              continue; // collected
            } else {
              // Hit barrier
              gameOverRef.current = true;
              setGameOver(true);
              const finalScore = Math.floor(scoreRef.current);
              setBest((b) => {
                const nb = Math.max(b, finalScore);
                try {
                  localStorage.setItem('cb_runner_best', String(nb));
                } catch {}
                return nb;
              });
              continue;
            }
          }
          if (newY < 110) next.push({ ...o, y: newY });
        }
        return next;
      });

      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [started, gameOver]);

  const lanePercent = (l: number) => (l === 0 ? '16.6%' : l === 1 ? '50%' : '83.3%');

  return (
    <div className="mx-auto max-w-md">
      <div className="mb-4 flex items-center justify-between">
        <button
          onClick={onBack}
          className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
            dark
              ? 'border-white/15 bg-white/5 hover:bg-white/10'
              : 'border-slate-300 bg-white hover:bg-slate-100'
          }`}
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </button>

        <div className="flex items-center gap-3 text-xs font-bold">
          <span className="text-amber-400">🪙 {coins}</span>
          <span className="text-indigo-400">Score: {score}</span>
          <span className="flex items-center gap-1 text-emerald-400">
            <Trophy className="h-3.5 w-3.5" /> {best}
          </span>
        </div>
      </div>

      {/* Game Track */}
      <div
        className={`relative h-[460px] w-full overflow-hidden rounded-3xl border-2 select-none ${
          dark
            ? 'border-indigo-500/40 bg-gradient-to-b from-slate-950 via-indigo-950/60 to-slate-900'
            : 'border-indigo-300 bg-gradient-to-b from-sky-100 via-slate-200 to-slate-300'
        }`}
      >
        {/* 3 Lanes */}
        <div className="absolute inset-0 grid grid-cols-3 pointer-events-none">
          <div className="border-r border-dashed border-white/15" />
          <div className="border-r border-dashed border-white/15" />
          <div />
        </div>

        {/* Obstacles & Coins */}
        {obstacles.map((o, idx) => (
          <div
            key={idx}
            style={{
              left: lanePercent(o.lane),
              top: `${o.y}%`,
              transform: 'translate(-50%, -50%)',
            }}
            className="absolute transition-none"
          >
            {o.type === 'coin' ? (
              <div className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-yellow-300 bg-amber-400 text-sm font-black text-slate-900 shadow-lg shadow-amber-500/40">
                ★
              </div>
            ) : (
              <div className="h-10 w-16 rounded-xl border-2 border-rose-300 bg-gradient-to-b from-rose-500 to-red-700 shadow-lg shadow-rose-600/50" />
            )}
          </div>
        ))}

        {/* Player */}
        <div
          style={{
            left: lanePercent(lane),
            top: '83%',
            transform: 'translate(-50%, -50%)',
          }}
          className="absolute flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-cyan-300 bg-gradient-to-br from-indigo-500 to-cyan-500 text-xl shadow-xl shadow-cyan-500/40 transition-all duration-100"
        >
          🏃
        </div>

        {/* Start Overlay */}
        {!started && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/70 p-6 text-center backdrop-blur-sm">
            <h2 className="mb-1 text-2xl font-black text-white">Endless Dash</h2>
            <p className="mb-5 text-xs text-slate-300">
              No level limit! Dodge barriers, grab stars & beat your high score.
            </p>
            <button
              onClick={startGame}
              className="flex items-center gap-2 rounded-2xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-600/40 hover:bg-indigo-500"
            >
              <Play className="h-4 w-4" /> Start Running
            </button>
          </div>
        )}

        {/* Game Over Overlay */}
        {gameOver && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/80 p-6 text-center backdrop-blur-sm">
            <h2 className="mb-1 text-2xl font-black text-rose-400">Crashed!</h2>
            <p className="mb-1 text-sm font-semibold text-white">Score: {score}</p>
            <p className="mb-5 text-xs text-amber-300">Best: {best} • Coins: {coins}</p>
            <button
              onClick={startGame}
              className="flex items-center gap-2 rounded-2xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white hover:bg-emerald-500"
            >
              <RotateCcw className="h-4 w-4" /> Play Again
            </button>
          </div>
        )}
      </div>

      {/* Mobile Touch Controls */}
      <div className="mt-4 grid grid-cols-2 gap-3">
        <button
          onClick={() => setLane((l) => Math.max(0, l - 1))}
          className="rounded-2xl border border-indigo-500/30 bg-indigo-600/20 py-3 text-sm font-bold active:scale-95"
        >
          ⬅️ Left
        </button>
        <button
          onClick={() => setLane((l) => Math.min(2, l + 1))}
          className="rounded-2xl border border-indigo-500/30 bg-indigo-600/20 py-3 text-sm font-bold active:scale-95"
        >
          Right ➡️
        </button>
      </div>
    </div>
  );
}