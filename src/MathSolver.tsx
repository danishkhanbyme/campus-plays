import { useState, useEffect, useCallback } from 'react';
import { ArrowLeft, Trophy, Timer, Zap, RotateCcw } from 'lucide-react';

type Difficulty = 'easy' | 'medium' | 'hard';

interface Question {
  text: string;
  answer: number;
  options: number[];
}

function generateQuestion(diff: Difficulty): Question {
  const ops = diff === 'easy' ? ['+', '-'] : ['+', '-', '×'];
  const op = ops[Math.floor(Math.random() * ops.length)];

  let a = 0;
  let b = 0;
  let answer = 0;

  if (op === '+') {
    const max = diff === 'easy' ? 20 : diff === 'medium' ? 60 : 150;
    a = Math.floor(Math.random() * max) + 1;
    b = Math.floor(Math.random() * max) + 1;
    answer = a + b;
  } else if (op === '-') {
    const max = diff === 'easy' ? 25 : diff === 'medium' ? 75 : 150;
    a = Math.floor(Math.random() * max) + 5;
    b = Math.floor(Math.random() * a) + 1;
    answer = a - b;
  } else {
    const maxA = diff === 'medium' ? 12 : 20;
    const maxB = diff === 'medium' ? 10 : 15;
    a = Math.floor(Math.random() * maxA) + 2;
    b = Math.floor(Math.random() * maxB) + 2;
    answer = a * b;
  }

  const optionsSet = new Set<number>([answer]);
  while (optionsSet.size < 4) {
    const offset = Math.floor(Math.random() * 14) - 7;
    const fake = answer + (offset === 0 ? 3 : offset);
    if (fake >= 0) optionsSet.add(fake);
  }

  const options = Array.from(optionsSet).sort(() => Math.random() - 0.5);
  return { text: `${a} ${op} ${b}`, answer, options };
}

export default function MathSolver({ dark, onBack }: { dark: boolean; onBack: () => void }) {
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [started, setStarted] = useState(false);
  const [timeLeft, setTimeLeft] = useState(60);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(() => Number(localStorage.getItem('math_solver_best') || 0));
  const [question, setQuestion] = useState<Question>(() => generateQuestion('easy'));
  const [feedback, setFeedback] = useState<'none' | 'correct' | 'wrong'>('none');

  const startGame = (diff: Difficulty) => {
    setDifficulty(diff);
    setStarted(true);
    setTimeLeft(60);
    setScore(0);
    setStreak(0);
    setFeedback('none');
    setQuestion(generateQuestion(diff));
  };

  useEffect(() => {
    if (!started || timeLeft <= 0) return;
    const timer = setInterval(() => {
      setTimeLeft((t) => t - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [started, timeLeft]);

  useEffect(() => {
    if (score > best) {
      setBest(score);
      localStorage.setItem('math_solver_best', String(score));
    }
  }, [score, best]);

  const handleAnswer = useCallback(
    (chosen: number) => {
      if (timeLeft <= 0 || feedback !== 'none') return;
      if (chosen === question.answer) {
        const bonus = streak >= 3 ? 5 : 0;
        const base = difficulty === 'easy' ? 10 : difficulty === 'medium' ? 15 : 25;
        setScore((s) => s + base + bonus);
        setStreak((st) => st + 1);
        setFeedback('correct');
        setTimeout(() => {
          setQuestion(generateQuestion(difficulty));
          setFeedback('none');
        }, 250);
      } else {
        setStreak(0);
        setFeedback('wrong');
        setTimeout(() => {
          setQuestion(generateQuestion(difficulty));
          setFeedback('none');
        }, 350);
      }
    },
    [difficulty, feedback, question.answer, streak, timeLeft]
  );

  const gameOver = started && timeLeft <= 0;

  return (
    <div className="mx-auto max-w-xl py-4">
      <div className="mb-6 flex items-center justify-between">
        <button
          onClick={onBack}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            dark ? 'bg-white/10 hover:bg-white/20 text-white' : 'bg-slate-200 hover:bg-slate-300 text-slate-800'
          }`}
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </button>
        <div className="flex items-center gap-3 text-xs font-bold">
          <span className="rounded-full bg-amber-500/20 px-3 py-1 text-amber-400">
            <Trophy className="mr-1 inline h-3.5 w-3.5" /> Best: {best}
          </span>
          {started && (
            <span className={`rounded-full px-3 py-1 ${timeLeft <= 10 ? 'bg-rose-500/20 text-rose-400' : 'bg-sky-500/20 text-sky-400'}`}>
              <Timer className="mr-1 inline h-3.5 w-3.5" /> {timeLeft}s
            </span>
          )}
        </div>
      </div>

      <div
        className={`rounded-3xl border p-8 text-center shadow-xl backdrop-blur-md ${
          dark ? 'border-white/10 bg-slate-900/75 text-white' : 'border-slate-200 bg-white/85 text-slate-900'
        }`}
      >
        {!started ? (
          <>
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/20 text-4xl">
              🧮
            </div>
            <h2 className="text-3xl font-extrabold">Math Solver</h2>
            <p className={`mt-2 text-sm ${dark ? 'text-slate-400' : 'text-slate-600'}`}>
              Solve as many equations as you can in 60 seconds!
            </p>
            <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {(['easy', 'medium', 'hard'] as Difficulty[]).map((d) => (
                <button
                  key={d}
                  onClick={() => startGame(d)}
                  className={`rounded-2xl border py-4 text-sm font-bold uppercase tracking-wider transition hover:scale-[1.03] ${
                    d === 'easy'
                      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400'
                      : d === 'medium'
                      ? 'border-amber-500/40 bg-amber-500/15 text-amber-400'
                      : 'border-rose-500/40 bg-rose-500/15 text-rose-400'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </>
        ) : gameOver ? (
          <>
            <h2 className="text-3xl font-extrabold">Time&apos;s Up!</h2>
            <p className="mt-2 text-sm text-slate-400 uppercase tracking-wider">{difficulty} Mode</p>
            <div className="my-6 text-5xl font-black text-emerald-400">{score}</div>
            <p className={`mb-6 text-xs ${dark ? 'text-slate-400' : 'text-slate-600'}`}>
              Best Score: {best}
            </p>
            <div className="flex justify-center gap-3">
              <button
                onClick={() => startGame(difficulty)}
                className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-6 py-3 text-sm font-bold text-white shadow-lg hover:scale-[1.02] transition"
              >
                <RotateCcw className="h-4 w-4" /> Play Again
              </button>
              <button
                onClick={() => setStarted(false)}
                className={`rounded-xl px-5 py-3 text-sm font-bold transition ${
                  dark ? 'bg-white/10 hover:bg-white/20' : 'bg-slate-200 hover:bg-slate-300'
                }`}
              >
                Change Level
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="mb-4 flex items-center justify-center gap-3 text-xs font-bold">
              <span className="rounded-full bg-emerald-500/20 px-3 py-1 text-emerald-400">
                Score: {score}
              </span>
              <span className="rounded-full bg-amber-500/20 px-3 py-1 text-amber-400">
                <Zap className="mr-1 inline h-3.5 w-3.5" /> Streak: {streak}
              </span>
            </div>

            <div
              className={`my-8 rounded-2xl border py-8 text-5xl font-black tracking-wider transition ${
                feedback === 'correct'
                  ? 'border-emerald-500 bg-emerald-500/15 text-emerald-400'
                  : feedback === 'wrong'
                  ? 'border-rose-500 bg-rose-500/15 text-rose-400'
                  : dark
                  ? 'border-white/10 bg-slate-950/60'
                  : 'border-slate-200 bg-slate-50'
              }`}
            >
              {question.text} = ?
            </div>

            <div className="grid grid-cols-2 gap-3">
              {question.options.map((opt) => (
                <button
                  key={opt}
                  onClick={() => handleAnswer(opt)}
                  className={`rounded-2xl border py-4 text-2xl font-extrabold transition hover:scale-[1.03] active:scale-[0.98] ${
                    dark
                      ? 'border-white/15 bg-slate-800/80 hover:border-emerald-400 hover:bg-emerald-500/15'
                      : 'border-slate-300 bg-white hover:border-emerald-500 hover:bg-emerald-50'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}