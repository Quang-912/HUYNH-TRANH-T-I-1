import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { initializeApp, getApps } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  updateDoc,
  onSnapshot,
  collection,
  deleteDoc,
} from 'firebase/firestore';
import {
  Trophy,
  Users,
  Play,
  Crown,
  Volume2,
  VolumeX,
  Copy,
  Check,
  Clock,
  LogOut,
  Search,
  Sparkles,
  LayoutGrid,
  FlaskConical,
  Anchor,
  RotateCcw,
  Undo2,
  Shuffle,
  Lightbulb,
  X,
  Radar,
  Flame,
  ArrowRight,
  Zap,
  Lock,
} from 'lucide-react';

// ============================================================================
// 1. FIREBASE CONFIGURATION & INITIALIZATION
// ============================================================================
const rawFirebaseConfig = {
  apiKey: "AIzaSyAz6UlovgthIALCqW5Htumsq-y4lnl9X-c",
  authDomain: "huynhdetranhtai.firebaseapp.com",
  projectId: "huynhdetranhtai",
  storageBucket: "huynhdetranhtai.firebasestorage.app",
  messagingSenderId: "536737703407",
  appId: "1:536737703407:web:2367e58d20475b9ca6021a",
};

const appId = 'huynh-de-tranh-tai';

let firebaseApp = null;
let auth = null;
let db = null;

if (rawFirebaseConfig && rawFirebaseConfig.apiKey) {
  try {
    firebaseApp = getApps().length ? getApps()[0] : initializeApp(rawFirebaseConfig);
    auth = getAuth(firebaseApp);
    db = getFirestore(firebaseApp);
  } catch (err) {
    console.error('Firebase init error:', err);
  }
}

const getRoomDocRef = (pin) => doc(db, 'artifacts', appId, 'public', 'data', 'rooms', pin);
const getPlayersColRef = (pin) => collection(db, 'artifacts', appId, 'public', 'data', 'rooms', pin, 'players');
const getPlayerDocRef = (pin, uid) => doc(db, 'artifacts', appId, 'public', 'data', 'rooms', pin, 'players', uid);

// ============================================================================
// 2. WEB AUDIO API SOUND SYNTHESIZER
// ============================================================================
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  _init() {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(m) {
    this.muted = m;
  }

  _tone(freq, type = 'sine', duration = 0.1, volume = 0.12, delay = 0, endFreq = null) {
    const ctx = this._init();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  click() {
    this._tone(580, 'sine', 0.05, 0.08, 0, 720);
  }

  match() {
    this._tone(523.25, 'triangle', 0.12, 0.14, 0);
    this._tone(659.25, 'triangle', 0.14, 0.14, 0.07);
    this._tone(783.99, 'sine', 0.18, 0.16, 0.14);
  }

  wrong() {
    this._tone(210, 'sawtooth', 0.12, 0.09, 0, 140);
  }

  pour() {
    this._tone(340, 'sine', 0.18, 0.1, 0, 560);
  }

  slide() {
    this._tone(260, 'triangle', 0.06, 0.08, 0, 340);
  }

  hit() {
    this._tone(180, 'sawtooth', 0.22, 0.18, 0, 60);
    this._tone(520, 'square', 0.1, 0.1, 0.03, 280);
  }

  splash() {
    this._tone(220, 'sine', 0.18, 0.08, 0.02, 95);
  }

  win() {
    [523.25, 659.25, 783.99, 1046.5].forEach((n, i) =>
      this._tone(n, 'triangle', 0.22, 0.15, i * 0.09)
    );
  }
}

const sfx = new SoundEngine();

// ============================================================================
// 3. CONSTANTS: AVATARS, ROUNDS & LOGO
// ============================================================================
const AVATARS = [
  { id: 'swordsman', name: 'Kiếm Sĩ', emoji: '⚔️', bg: 'from-amber-100 to-orange-200', border: 'border-amber-400' },
  { id: 'heroine', name: 'Nữ Hiệp', emoji: '🌸', bg: 'from-pink-100 to-rose-200', border: 'border-pink-400' },
  { id: 'pirate', name: 'Hải Tặc', emoji: '🏴‍☠️', bg: 'from-red-100 to-amber-200', border: 'border-red-400' },
  { id: 'mage', name: 'Pháp Sư', emoji: '🔮', bg: 'from-purple-100 to-indigo-200', border: 'border-purple-400' },
  { id: 'archer', name: 'Xạ Thủ', emoji: '🏹', bg: 'from-emerald-100 to-teal-200', border: 'border-emerald-400' },
  { id: 'ninja', name: 'Ninja', emoji: '🥷', bg: 'from-slate-200 to-cyan-200', border: 'border-cyan-500' },
  { id: 'princess', name: 'Công Chúa', emoji: '👑', bg: 'from-fuchsia-100 to-pink-200', border: 'border-fuchsia-400' },
  { id: 'prince', name: 'Hoàng Tử', emoji: '🛡️', bg: 'from-sky-100 to-blue-200', border: 'border-sky-400' },
  { id: 'hacker', name: 'Hacker', emoji: '💻', bg: 'from-lime-100 to-emerald-200', border: 'border-lime-500' },
  { id: 'mecha', name: 'Cơ Giáp', emoji: '🤖', bg: 'from-orange-100 to-yellow-200', border: 'border-orange-400' },
  { id: 'hero', name: 'Siêu Nhân', emoji: '⚡', bg: 'from-yellow-100 to-amber-200', border: 'border-yellow-500' },
  { id: 'warrior', name: 'Chiến Thần', emoji: '🔥', bg: 'from-rose-100 to-orange-200', border: 'border-rose-500' },
];

const ROUND_CATALOG = [
  {
    id: 'eagle_eye',
    title: 'Mắt Đại Bàng',
    shortDesc: 'Tìm nhanh biểu tượng khác biệt trong lưới qua 5 cấp độ',
    icon: Search,
    color: 'from-emerald-500 to-teal-600',
    duration: 60,
  },
  {
    id: 'potion_sort',
    title: 'Bậc Thầy Pha Chế',
    shortDesc: 'Phân loại dung dịch màu về đúng từng ống nghiệm',
    icon: FlaskConical,
    color: 'from-purple-500 to-indigo-600',
    duration: 90,
  },
  {
    id: 'matrix_3x3',
    title: 'Giải Mã Ma Trận 3x3',
    shortDesc: 'Trượt các ô số từ 1 đến 8 về đúng thứ tự chuẩn',
    icon: LayoutGrid,
    color: 'from-amber-500 to-orange-600',
    duration: 90,
  },
  {
    id: 'battleship_7x7',
    title: 'Thủy Chiến Đại Dương',
    shortDesc: 'Truy tìm và đánh chìm 4 chiến hạm địch trên bản đồ 7x7',
    icon: Anchor,
    color: 'from-sky-500 to-blue-700',
    duration: 90,
  },
  {
    id: 'beast_link',
    title: 'Đại Chiến Linh Thú',
    shortDesc: 'Nối các cặp Linh thú giống nhau để dọn sạch bảng đấu',
    icon: Sparkles,
    color: 'from-rose-500 to-pink-600',
    duration: 90,
  },
];

const MascotLogo = ({ onClick, size = 72 }) => (
  <button
    type="button"
    onClick={onClick}
    title="Huynh Đệ Tranh Tài"
    className="relative inline-flex items-center justify-center rounded-full p-1 bg-gradient-to-tr from-amber-400 via-orange-500 to-rose-500 shadow-lg hover:scale-105 active:scale-95 transition-transform focus:outline-none select-none"
    style={{ width: size, height: size }}
  >
    <svg viewBox="0 0 100 100" className="w-full h-full rounded-full bg-slate-900">
      <circle cx="50" cy="50" r="46" fill="#0f172a" />
      <circle cx="50" cy="54" r="30" fill="#fde68a" />
      <path d="M20 44 Q50 32 80 44 L80 52 Q50 40 20 52 Z" fill="#ef4444" />
      <circle cx="50" cy="43" r="6" fill="#fbbf24" />
      <path d="M22 42 Q30 16 50 18 Q70 16 78 42 Q64 30 50 32 Q36 30 22 42 Z" fill="#1e293b" />
      <circle cx="38" cy="58" r="4.5" fill="#0f172a" />
      <circle cx="62" cy="58" r="4.5" fill="#0f172a" />
      <circle cx="39.5" cy="56.5" r="1.5" fill="#ffffff" />
      <circle cx="63.5" cy="56.5" r="1.5" fill="#ffffff" />
      <path d="M40 69 Q50 77 60 69" stroke="#991b1b" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      <circle cx="78" cy="24" r="4" fill="#fde047" />
    </svg>
  </button>
);

// ============================================================================
// 4. MINI-GAME 1: MẮT ĐẠI BÀNG (SPOT THE ODD ONE OUT)
// ============================================================================
const EAGLE_LEVELS = [
  { grid: 3, normal: '🐱', odd: '🦊', label: 'Cấp 1/5' },
  { grid: 4, normal: '🍎', odd: '🍅', label: 'Cấp 2/5' },
  { grid: 4, normal: '😀', odd: '😃', label: 'Cấp 3/5' },
  { grid: 5, normal: '🍀', odd: '🌿', label: 'Cấp 4/5' },
  { grid: 5, normal: '🐼', odd: '🐨', label: 'Cấp 5/5' },
];

function EagleEyeGame({ onComplete, onScoreUpdate }) {
  const [levelIdx, setLevelIdx] = useState(0);
  const [oddPos, setOddPos] = useState(0);
  const [score, setScore] = useState(0);
  const [wrongIdx, setWrongIdx] = useState(null);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    const lvl = EAGLE_LEVELS[levelIdx];
    const total = lvl.grid * lvl.grid;
    setOddPos(Math.floor(Math.random() * total));
  }, [levelIdx]);

  const lvl = EAGLE_LEVELS[levelIdx];
  const totalCells = lvl.grid * lvl.grid;

  const handlePick = (idx) => {
    if (finished) return;
    if (idx === oddPos) {
      sfx.match();
      const nextScore = score + 200;
      setScore(nextScore);
      onScoreUpdate?.(nextScore);
      if (levelIdx + 1 >= EAGLE_LEVELS.length) {
        setFinished(true);
        sfx.win();
        onComplete?.(nextScore + 200);
      } else {
        setLevelIdx((v) => v + 1);
      }
    } else {
      sfx.wrong();
      setWrongIdx(idx);
      const nextScore = Math.max(0, score - 25);
      setScore(nextScore);
      onScoreUpdate?.(nextScore);
      setTimeout(() => setWrongIdx(null), 350);
    }
  };

  return (
    <div className="flex flex-col items-center w-full max-w-md mx-auto">
      <div className="flex items-center justify-between w-full mb-4 px-2">
        <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
          {lvl.label} — Tìm ô khác biệt!
        </span>
        <span className="font-extrabold text-emerald-700 text-sm">Điểm: {score}</span>
      </div>

      <div
        className="grid gap-2 w-full bg-slate-100 p-3 rounded-2xl border border-slate-200 shadow-inner"
        style={{ gridTemplateColumns: `repeat(${lvl.grid}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: totalCells }).map((_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => handlePick(i)}
            className={`aspect-square rounded-xl flex items-center justify-center text-2xl sm:text-3xl bg-white border-2 transition-all active:scale-90 hover:border-emerald-400 shadow-sm ${
              wrongIdx === i ? 'border-red-500 bg-red-50 animate-pulse' : 'border-slate-200'
            }`}
          >
            {i === oddPos ? lvl.odd : lvl.normal}
          </button>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// 5. MINI-GAME 2: BẬC THẦY PHA CHẾ (WATER SORT PUZZLE)
// ============================================================================
const POTION_COLORS = {
  R: { name: 'Đỏ', cls: 'bg-gradient-to-t from-red-600 to-rose-400' },
  B: { name: 'Xanh dương', cls: 'bg-gradient-to-t from-blue-600 to-sky-400' },
  G: { name: 'Xanh lá', cls: 'bg-gradient-to-t from-emerald-600 to-lime-400' },
  Y: { name: 'Vàng', cls: 'bg-gradient-to-t from-amber-500 to-yellow-300' },
};

function generatePotionTubes() {
  const pool = ['R', 'R', 'R', 'R', 'B', 'B', 'B', 'B', 'G', 'G', 'G', 'G', 'Y', 'Y', 'Y', 'Y'];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return [
    pool.slice(0, 4),
    pool.slice(4, 8),
    pool.slice(8, 12),
    pool.slice(12, 16),
    [],
    [],
  ];
}

function isPotionSolved(tubes) {
  return tubes.every((t) => t.length === 0 || (t.length === 4 && t.every((c) => c === t[0])));
}

function PotionSortGame({ onComplete, onScoreUpdate }) {
  const [tubes, setTubes] = useState(() => generatePotionTubes());
  const [history, setHistory] = useState([]);
  const [selected, setSelected] = useState(null);
  const [moves, setMoves] = useState(0);
  const [solved, setSolved] = useState(false);

  const handleTubeClick = (idx) => {
    if (solved) return;
    if (selected === null) {
      if (tubes[idx].length === 0) return;
      sfx.click();
      setSelected(idx);
      return;
    }
    if (selected === idx) {
      setSelected(null);
      return;
    }

    const from = tubes[selected];
    const to = tubes[idx];
    const topColor = from[from.length - 1];

    if (to.length >= 4 || (to.length > 0 && to[to.length - 1] !== topColor)) {
      sfx.wrong();
      setSelected(null);
      return;
    }

    const nextTubes = tubes.map((t) => [...t]);
    let poured = 0;
    while (
      nextTubes[selected].length > 0 &&
      nextTubes[selected][nextTubes[selected].length - 1] === topColor &&
      nextTubes[idx].length < 4
    ) {
      nextTubes[idx].push(nextTubes[selected].pop());
      poured++;
    }

    if (poured > 0) {
      sfx.pour();
      setHistory((h) => [...h, tubes]);
      setTubes(nextTubes);
      setMoves((m) => m + 1);
      setSelected(null);

      const completedCount = nextTubes.filter(
        (t) => t.length === 4 && t.every((c) => c === t[0])
      ).length;
      const liveScore = completedCount * 220;
      onScoreUpdate?.(liveScore);

      if (isPotionSolved(nextTubes)) {
        setSolved(true);
        sfx.win();
        const finalScore = Math.max(700, 1200 - moves * 15);
        onComplete?.(finalScore);
      }
    }
  };

  const handleUndo = () => {
    if (history.length === 0 || solved) return;
    sfx.click();
    setTubes(history[history.length - 1]);
    setHistory((h) => h.slice(0, -1));
    setSelected(null);
  };

  const handleReset = () => {
    sfx.click();
    setTubes(generatePotionTubes());
    setHistory([]);
    setSelected(null);
    setMoves(0);
    setSolved(false);
  };

  return (
    <div className="flex flex-col items-center w-full max-w-md mx-auto">
      <div className="flex items-center justify-between w-full mb-4 px-2">
        <span className="text-xs font-bold text-purple-700 bg-purple-100 px-3 py-1 rounded-full">
          Bước rót: {moves}
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleUndo}
            disabled={history.length === 0 || solved}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-xs font-semibold text-slate-700"
          >
            <Undo2 className="w-3.5 h-3.5" /> Hoàn tác
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Xếp lại
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4 sm:gap-6 py-4 px-3 bg-slate-900 rounded-2xl w-full justify-items-center border border-slate-700">
        {tubes.map((tube, idx) => {
          const isSelected = selected === idx;
          const isComplete = tube.length === 4 && tube.every((c) => c === tube[0]);
          return (
            <button
              key={idx}
              type="button"
              onClick={() => handleTubeClick(idx)}
              className={`relative w-14 sm:w-16 h-36 sm:h-40 rounded-b-3xl rounded-t-md border-2 flex flex-col-reverse overflow-hidden p-1 gap-1 transition-all ${
                isSelected
                  ? '-translate-y-3 border-amber-400 shadow-[0_0_16px_rgba(251,191,36,0.5)] bg-slate-800'
                  : isComplete
                  ? 'border-emerald-400 bg-slate-800/80'
                  : 'border-slate-500 bg-slate-800/50 hover:border-slate-300'
              }`}
            >
              {tube.map((colorKey, layerIdx) => (
                <div
                  key={layerIdx}
                  className={`w-full h-1/4 rounded-md ${POTION_COLORS[colorKey].cls} shadow-inner transition-all`}
                />
              ))}
              {isComplete && (
                <div className="absolute top-1 right-1 bg-emerald-500 text-white rounded-full p-0.5">
                  <Check className="w-3 h-3" />
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// 6. MINI-GAME 3: GIẢI MÃ MA TRẬN 3x3 (SLIDING PUZZLE)
// ============================================================================
const SOLVED_3X3 = [1, 2, 3, 4, 5, 6, 7, 8, 0];

function generateSolvable3x3() {
  const board = [...SOLVED_3X3];
  let emptyIdx = 8;
  let lastEmpty = -1;
  for (let step = 0; step < 35; step++) {
    const r = Math.floor(emptyIdx / 3);
    const c = emptyIdx % 3;
    const neighbors = [];
    if (r > 0) neighbors.push(emptyIdx - 3);
    if (r < 2) neighbors.push(emptyIdx + 3);
    if (c > 0) neighbors.push(emptyIdx - 1);
    if (c < 2) neighbors.push(emptyIdx + 1);
    const filtered = neighbors.filter((n) => n !== lastEmpty);
    const pick = filtered[Math.floor(Math.random() * filtered.length)];
    [board[emptyIdx], board[pick]] = [board[pick], board[emptyIdx]];
    lastEmpty = emptyIdx;
    emptyIdx = pick;
  }
  return board;
}

function Matrix3x3Game({ onComplete, onScoreUpdate }) {
  const [board, setBoard] = useState(() => generateSolvable3x3());
  const [moves, setMoves] = useState(0);
  const [solved, setSolved] = useState(false);

  const handleTileClick = (idx) => {
    if (solved) return;
    const emptyIdx = board.indexOf(0);
    const r1 = Math.floor(idx / 3);
    const c1 = idx % 3;
    const r2 = Math.floor(emptyIdx / 3);
    const c2 = emptyIdx % 3;

    if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return;

    sfx.slide();
    const next = [...board];
    [next[idx], next[emptyIdx]] = [next[emptyIdx], next[idx]];
    setBoard(next);
    const nextMoves = moves + 1;
    setMoves(nextMoves);

    const correctCount = next.filter((val, i) => val !== 0 && val === SOLVED_3X3[i]).length;
    onScoreUpdate?.(correctCount * 100);

    if (next.every((v, i) => v === SOLVED_3X3[i])) {
      setSolved(true);
      sfx.win();
      const finalScore = Math.max(600, 1200 - nextMoves * 10);
      onComplete?.(finalScore);
    }
  };

  return (
    <div className="flex flex-col items-center w-full max-w-xs mx-auto">
      <div className="flex items-center justify-between w-full mb-4">
        <span className="text-xs font-bold text-amber-800 bg-amber-100 px-3 py-1 rounded-full">
          Số bước: {moves}
        </span>
        <button
          type="button"
          onClick={() => {
            sfx.click();
            setBoard(generateSolvable3x3());
            setMoves(0);
            setSolved(false);
          }}
          className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
        >
          <Shuffle className="w-3.5 h-3.5" /> Đảo mới
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2.5 w-full bg-slate-900 p-3 rounded-2xl border-2 border-slate-700 shadow-lg">
        {board.map((val, i) => {
          const isCorrect = val !== 0 && val === SOLVED_3X3[i];
          return (
            <button
              key={i}
              type="button"
              disabled={val === 0}
              onClick={() => handleTileClick(i)}
              className={`aspect-square rounded-xl text-2xl sm:text-3xl font-black flex items-center justify-center transition-all ${
                val === 0
                  ? 'bg-slate-800/40 cursor-default'
                  : isCorrect
                  ? 'bg-gradient-to-br from-emerald-400 to-teal-600 text-white shadow-md active:scale-95'
                  : 'bg-gradient-to-br from-amber-400 to-orange-500 text-slate-900 shadow-md hover:brightness-110 active:scale-95'
              }`}
            >
              {val !== 0 ? val : ''}
            </button>
          );
        })}
      </div>
      <p className="text-xs text-slate-500 mt-3 text-center">
        Sắp xếp các số 1 → 8 theo hàng ngang, ô trống nằm góc dưới bên phải.
      </p>
    </div>
  );
}

// ============================================================================
// 7. MINI-GAME 4: THỦY CHIẾN ĐẠI DƯƠNG 7x7 (BATTLESHIP)
// ============================================================================
const SHIP_SIZES = [4, 3, 2, 2];

function generateFleet7x7() {
  const grid = Array(49).fill(0);
  const ships = [];

  SHIP_SIZES.forEach((size, shipIdx) => {
    let placed = false;
    let guard = 0;
    while (!placed && guard < 300) {
      guard++;
      const horizontal = Math.random() < 0.5;
      const r = Math.floor(Math.random() * (horizontal ? 7 : 8 - size));
      const c = Math.floor(Math.random() * (horizontal ? 8 - size : 7));
      const cells = [];
      let overlap = false;
      for (let k = 0; k < size; k++) {
        const idx = (r + (horizontal ? 0 : k)) * 7 + (c + (horizontal ? k : 0));
        if (grid[idx] !== 0) {
          overlap = true;
          break;
        }
        cells.push(idx);
      }
      if (!overlap) {
        cells.forEach((idx) => (grid[idx] = shipIdx + 1));
        ships.push({ id: shipIdx + 1, size, cells });
        placed = true;
      }
    }
  });
  return { grid, ships };
}

function Battleship7x7Game({ onComplete, onScoreUpdate }) {
  const [{ grid, ships }] = useState(() => generateFleet7x7());
  const [shots, setShots] = useState({});
  const [radarLeft, setRadarLeft] = useState(1);
  const [radarMode, setRadarMode] = useState(false);
  const [radarHintCells, setRadarHintCells] = useState([]);
  const [combo, setCombo] = useState(0);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const totalShipCells = useMemo(() => ships.reduce((s, sh) => s + sh.size, 0), [ships]);
  const hitCount = useMemo(
    () => Object.values(shots).filter((v) => v === 'hit').length,
    [shots]
  );
  const sunkCount = useMemo(
    () => ships.filter((sh) => sh.cells.every((c) => shots[c] === 'hit')).length,
    [ships, shots]
  );

  const handleCellClick = (idx) => {
    if (finished) return;

    if (radarMode && radarLeft > 0) {
      sfx.click();
      const r = Math.floor(idx / 7);
      const c = idx % 7;
      const found = [];
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < 7 && nc >= 0 && nc < 7) {
            const nIdx = nr * 7 + nc;
            if (grid[nIdx] !== 0 && !shots[nIdx]) found.push(nIdx);
          }
        }
      }
      setRadarHintCells(found);
      setRadarLeft(0);
      setRadarMode(false);
      return;
    }

    if (shots[idx]) return;

    const isHit = grid[idx] !== 0;
    const nextShots = { ...shots, [idx]: isHit ? 'hit' : 'miss' };
    setShots(nextShots);
    setRadarHintCells((prev) => prev.filter((x) => x !== idx));

    if (isHit) {
      sfx.hit();
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      const nextScore = score + 80 + nextCombo * 20;
      setScore(nextScore);
      onScoreUpdate?.(nextScore);

      const newHits = Object.values(nextShots).filter((v) => v === 'hit').length;
      if (newHits >= totalShipCells) {
        setFinished(true);
        sfx.win();
        onComplete?.(nextScore + 300);
      }
    } else {
      sfx.splash();
      setCombo(0);
    }
  };

  return (
    <div className="flex flex-col items-center w-full max-w-md mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-2 w-full mb-3 px-1">
        <div className="flex items-center gap-2 text-xs font-bold">
          <span className="px-2.5 py-1 rounded-full bg-sky-100 text-sky-800">
            Chìm: {sunkCount}/{ships.length} tàu
          </span>
          <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800">
            Trúng: {hitCount}/{totalShipCells}
          </span>
        </div>
        <button
          type="button"
          disabled={radarLeft === 0 || finished}
          onClick={() => {
            sfx.click();
            setRadarMode((m) => !m);
          }}
          className={`flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold transition-all ${
            radarMode
              ? 'bg-emerald-500 text-white ring-2 ring-emerald-300'
              : 'bg-slate-800 text-cyan-300 hover:bg-slate-700 disabled:opacity-40'
          }`}
        >
          <Radar className="w-3.5 h-3.5" />
          {radarMode ? 'Chọn tâm quét 3x3' : `Radar (${radarLeft})`}
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1.5 w-full bg-slate-900 p-2.5 rounded-2xl border-2 border-sky-800 shadow-lg">
        {Array.from({ length: 49 }).map((_, i) => {
          const state = shots[i];
          const isRadarHint = radarHintCells.includes(i);
          return (
            <button
              key={i}
              type="button"
              onClick={() => handleCellClick(i)}
              className={`aspect-square rounded-lg flex items-center justify-center text-sm sm:text-base font-bold transition-all active:scale-90 ${
                state === 'hit'
                  ? 'bg-gradient-to-br from-orange-500 to-red-600 text-white shadow-inner'
                  : state === 'miss'
                  ? 'bg-slate-800 text-sky-500/60'
                  : isRadarHint
                  ? 'bg-emerald-500/30 border-2 border-emerald-400 animate-pulse text-emerald-300'
                  : 'bg-sky-900/70 hover:bg-sky-700 border border-sky-700/60 text-sky-300'
              }`}
            >
              {state === 'hit' ? <Flame className="w-4 h-4" /> : state === 'miss' ? '•' : isRadarHint ? '!' : ''}
            </button>
          );
        })}
      </div>
      <p className="text-xs text-slate-500 mt-2.5 text-center">
        Đội tàu địch gồm: 1 tàu 4 ô, 1 tàu 3 ô và 2 tàu 2 ô.
      </p>
    </div>
  );
}

// ============================================================================
// 8. MINI-GAME 5: ĐẠI CHIẾN LINH THÚ (LINK / PAIR MATCH)
// ============================================================================
const BEAST_ICONS = ['🐉', '🦊', '🦁', '🐼', '🐯', '🦄', '🐙', '🦅', '🐺', '🦋'];

function generateBeastBoard() {
  const pairs = [...BEAST_ICONS, ...BEAST_ICONS];
  for (let i = pairs.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pairs[i], pairs[j]] = [pairs[j], pairs[i]];
  }
  return pairs.map((icon, idx) => ({ id: idx, icon, cleared: false }));
}

function BeastLinkGame({ onComplete, onScoreUpdate }) {
  const [tiles, setTiles] = useState(() => generateBeastBoard());
  const [selectedIdx, setSelectedIdx] = useState(null);
  const [score, setScore] = useState(0);
  const [hintPair, setHintPair] = useState([]);
  const [finished, setFinished] = useState(false);

  const handleTileClick = (idx) => {
    if (finished || tiles[idx].cleared) return;

    if (selectedIdx === null) {
      sfx.click();
      setSelectedIdx(idx);
      return;
    }
    if (selectedIdx === idx) {
      setSelectedIdx(null);
      return;
    }

    if (tiles[selectedIdx].icon === tiles[idx].icon) {
      sfx.match();
      const nextTiles = tiles.map((t, i) =>
        i === selectedIdx || i === idx ? { ...t, cleared: true } : t
      );
      setTiles(nextTiles);
      setSelectedIdx(null);
      setHintPair([]);
      const nextScore = score + 110;
      setScore(nextScore);
      onScoreUpdate?.(nextScore);

      if (nextTiles.every((t) => t.cleared)) {
        setFinished(true);
        sfx.win();
        onComplete?.(nextScore + 200);
      }
    } else {
      sfx.wrong();
      setSelectedIdx(idx);
    }
  };

  const handleHint = () => {
    const active = tiles.map((t, i) => ({ ...t, idx: i })).filter((t) => !t.cleared);
    for (let i = 0; i < active.length; i++) {
      for (let j = i + 1; j < active.length; j++) {
        if (active[i].icon === active[j].icon) {
          sfx.click();
          setHintPair([active[i].idx, active[j].idx]);
          return;
        }
      }
    }
  };

  const remaining = tiles.filter((t) => !t.cleared).length;

  return (
    <div className="flex flex-col items-center w-full max-w-md mx-auto">
      <div className="flex items-center justify-between w-full mb-3 px-1">
        <span className="text-xs font-bold text-rose-700 bg-rose-100 px-3 py-1 rounded-full">
          Còn lại: {remaining / 2} cặp Linh thú
        </span>
        <button
          type="button"
          onClick={handleHint}
          disabled={finished}
          className="flex items-center gap-1 px-3 py-1 rounded-full bg-amber-100 hover:bg-amber-200 text-amber-800 text-xs font-bold"
        >
          <Lightbulb className="w-3.5 h-3.5" /> Gợi ý
        </button>
      </div>

      <div className="grid grid-cols-5 gap-2 w-full bg-slate-900 p-3 rounded-2xl border border-rose-500/40 shadow-lg">
        {tiles.map((tile, i) => {
          const isSel = selectedIdx === i;
          const isHint = hintPair.includes(i);
          return (
            <button
              key={tile.id}
              type="button"
              disabled={tile.cleared}
              onClick={() => handleTileClick(i)}
              className={`aspect-square rounded-xl flex items-center justify-center text-2xl sm:text-3xl transition-all ${
                tile.cleared
                  ? 'opacity-0 pointer-events-none scale-75'
                  : isSel
                  ? 'bg-amber-300 border-2 border-white scale-105 shadow-lg'
                  : isHint
                  ? 'bg-emerald-200 border-2 border-emerald-400 animate-bounce'
                  : 'bg-white hover:bg-rose-50 border-2 border-slate-200 active:scale-90'
              }`}
            >
              {tile.icon}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// 9. MAIN APPLICATION COMPONENT
// ============================================================================
export default function App() {
  const [user, setUser] = useState(null);
  const [muted, setMuted] = useState(false);

  const [view, setView] = useState('home');
  const [pinInput, setPinInput] = useState('');
  const [playerName, setPlayerName] = useState('Huynh Đệ 01');
  const [selectedAvatar, setSelectedAvatar] = useState(AVATARS[0].id);

  const [logoClicks, setLogoClicks] = useState(0);
  const [showHostAuthModal, setShowHostAuthModal] = useState(false);
  const [hostPassword, setHostPassword] = useState('');
  const [selectedRounds, setSelectedRounds] = useState(ROUND_CATALOG.map((r) => r.id));

  const [roomPin, setRoomPin] = useState('');
  const [isHost, setIsHost] = useState(false);
  const [roomData, setRoomData] = useState(null);
  const [players, setPlayers] = useState([]);
  const [copied, setCopied] = useState(false);
  const [timeLeft, setTimeLeft] = useState(60);
  const [roundDone, setRoundDone] = useState(false);
  const [roundScore, setRoundScore] = useState(0);

  const [practiceRoundId, setPracticeRoundId] = useState(null);
  const [practiceScore, setPracticeScore] = useState(0);
  const [practiceDone, setPracticeDone] = useState(false);

  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);

  const showToast = useCallback((msg, type = 'info') => {
    setToast({ msg, type });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3200);
  }, []);

  useEffect(() => {
    if (!auth) return;
    signInAnonymously(auth).catch((err) => {
      console.warn('Anonymous auth warning:', err);
    });
    const unsub = onAuthStateChanged(auth, (u) => setUser(u));
    return () => unsub();
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const urlPin = params.get('pin');
    if (urlPin && /^\d{6}$/.test(urlPin)) {
      setPinInput(urlPin);
    }
  }, []);

  useEffect(() => {
    if (!db || !roomPin || !user) return;

    const unsubRoom = onSnapshot(
      getRoomDocRef(roomPin),
      (snap) => {
        if (!snap.exists()) {
          showToast('Phòng đã được đóng bởi Chủ phòng.', 'error');
          setRoomPin('');
          setRoomData(null);
          setView('home');
          return;
        }
        const data = snap.data();
        setRoomData(data);
        if (data.status === 'lobby') setView('lobby');
        else if (data.status === 'playing') setView('playing');
        else if (data.status === 'finished') setView('results');
      },
      (err) => console.error('Room listener error:', err)
    );

    const unsubPlayers = onSnapshot(
      getPlayersColRef(roomPin),
      (snap) => {
        const list = [];
        snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
        list.sort((a, b) => (b.score || 0) - (a.score || 0));
        setPlayers(list);
      },
      (err) => console.error('Players listener error:', err)
    );

    return () => {
      unsubRoom();
      unsubPlayers();
    };
  }, [roomPin, user, showToast]);

  const currentRoundIdx = roomData?.currentRoundIndex ?? 0;
  const activeRoundId = roomData?.rounds?.[currentRoundIdx] || ROUND_CATALOG[0].id;
  const activeRoundMeta = ROUND_CATALOG.find((r) => r.id === activeRoundId) || ROUND_CATALOG[0];

  useEffect(() => {
    if (view === 'playing') {
      setRoundDone(false);
      setRoundScore(0);
      setTimeLeft(activeRoundMeta.duration);
    }
  }, [view, currentRoundIdx, activeRoundMeta.duration]);

  useEffect(() => {
    if (view !== 'playing' || roundDone) return;
    const timer = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(timer);
          setRoundDone(true);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [view, roundDone]);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    sfx.setMuted(next);
  };

  const handleLogoClick = () => {
    sfx.click();
    const next = logoClicks + 1;
    if (next >= 5) {
      setLogoClicks(0);
      setShowHostAuthModal(true);
    } else {
      setLogoClicks(next);
    }
  };

  const handleHostPasswordSubmit = (e) => {
    e.preventDefault();
    if (hostPassword.trim().toUpperCase() === 'QUANGDEPTRAI') {
      sfx.match();
      setShowHostAuthModal(false);
      setHostPassword('');
      setView('host_setup');
    } else {
      sfx.wrong();
      showToast('Mật khẩu Chủ phòng không chính xác!', 'error');
    }
  };

  const handleCreateRoom = async () => {
    if (!db || !user) {
      showToast('Đang kết nối máy chủ, vui lòng thử lại sau 2 giây...', 'error');
      return;
    }
    if (selectedRounds.length === 0) {
      showToast('Hãy chọn ít nhất 1 vòng thi đấu!', 'error');
      return;
    }
    try {
      const pin = String(Math.floor(100000 + Math.random() * 900000));
      await setDoc(getRoomDocRef(pin), {
        pin,
        hostId: user.uid,
        status: 'lobby',
        rounds: selectedRounds,
        currentRoundIndex: 0,
        createdAt: Date.now(),
      });
      await setDoc(getPlayerDocRef(pin, user.uid), {
        name: playerName.trim() || 'Chủ Phòng',
        avatar: selectedAvatar,
        score: 0,
        isHost: true,
        joinedAt: Date.now(),
      });
      setIsHost(true);
      setRoomPin(pin);
      setView('lobby');
      sfx.win();
      showToast(`Đã tạo phòng ${pin} thành công!`, 'success');
    } catch (err) {
      console.error(err);
      showToast('Không thể tạo phòng. Hãy kiểm tra lại quyền Firestore Rules!', 'error');
    }
  };

  const handleJoinRoom = async (e) => {
    e.preventDefault();
    const cleanPin = pinInput.trim();
    if (!/^\d{6}$/.test(cleanPin)) {
      sfx.wrong();
      showToast('Vui lòng nhập đủ 6 chữ số mã PIN phòng!', 'error');
      return;
    }
    if (!db || !user) {
      showToast('Đang kết nối máy chủ, vui lòng thử lại...', 'error');
      return;
    }
    try {
      const snap = await getDoc(getRoomDocRef(cleanPin));
      if (!snap.exists()) {
        sfx.wrong();
        showToast('Không tìm thấy phòng với mã PIN này!', 'error');
        return;
      }
      await setDoc(getPlayerDocRef(cleanPin, user.uid), {
        name: playerName.trim() || 'Huynh Đệ',
        avatar: selectedAvatar,
        score: 0,
        isHost: false,
        joinedAt: Date.now(),
      });
      setIsHost(snap.data().hostId === user.uid);
      setRoomPin(cleanPin);
      sfx.match();
    } catch (err) {
      console.error(err);
      showToast('Lỗi khi tham gia phòng!', 'error');
    }
  };

  const handleStartMatch = async () => {
    if (!isHost || !roomPin) return;
    sfx.win();
    await updateDoc(getRoomDocRef(roomPin), { status: 'playing', currentRoundIndex: 0 });
  };

  const handleNextRound = async () => {
    if (!isHost || !roomPin || !roomData) return;
    sfx.click();
    const nextIdx = (roomData.currentRoundIndex || 0) + 1;
    if (nextIdx >= roomData.rounds.length) {
      await updateDoc(getRoomDocRef(roomPin), { status: 'finished' });
    } else {
      await updateDoc(getRoomDocRef(roomPin), { currentRoundIndex: nextIdx });
    }
  };

  const handleLeaveRoom = async () => {
    sfx.click();
    if (db && roomPin && user) {
      try {
        if (isHost) {
          await deleteDoc(getRoomDocRef(roomPin));
        } else {
          await deleteDoc(getPlayerDocRef(roomPin, user.uid));
        }
      } catch (err) {
        console.warn(err);
      }
    }
    setRoomPin('');
    setRoomData(null);
    setIsHost(false);
    setView('home');
  };

  const handleOnlineRoundComplete = async (earnedPoints) => {
    setRoundDone(true);
    setRoundScore(earnedPoints);
    if (!db || !roomPin || !user) return;
    try {
      const me = players.find((p) => p.id === user.uid);
      const total = (me?.score || 0) + earnedPoints;
      await updateDoc(getPlayerDocRef(roomPin, user.uid), { score: total });
    } catch (err) {
      console.error('Update score error:', err);
    }
  };

  const copyInviteLink = () => {
    if (typeof window === 'undefined') return;
    const url = `${window.location.origin}${window.location.pathname}?pin=${roomPin}`;
    navigator.clipboard?.writeText(url).then(() => {
      setCopied(true);
      sfx.click();
      showToast('Đã sao chép link mời bạn bè!', 'success');
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const renderMiniGame = (roundId, onDone, onLive) => {
    switch (roundId) {
      case 'eagle_eye':
        return <EagleEyeGame key={roundId + currentRoundIdx} onComplete={onDone} onScoreUpdate={onLive} />;
      case 'potion_sort':
        return <PotionSortGame key={roundId + currentRoundIdx} onComplete={onDone} onScoreUpdate={onLive} />;
      case 'matrix_3x3':
        return <Matrix3x3Game key={roundId + currentRoundIdx} onComplete={onDone} onScoreUpdate={onLive} />;
      case 'battleship_7x7':
        return <Battleship7x7Game key={roundId + currentRoundIdx} onComplete={onDone} onScoreUpdate={onLive} />;
      case 'beast_link':
        return <BeastLinkGame key={roundId + currentRoundIdx} onComplete={onDone} onScoreUpdate={onLive} />;
      default:
        return null;
    }
  };

  const currentAvatarObj = AVATARS.find((a) => a.id === selectedAvatar) || AVATARS[0];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-emerald-50/40 to-sky-100 text-slate-900 font-sans flex flex-col">
      <header className="w-full max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 border border-slate-200 shadow-sm text-xs font-extrabold text-slate-700">
            <Zap className="w-3.5 h-3.5 text-amber-500" />
            ARENA MINI-GAMES
          </span>
        </div>
        <div className="flex items-center gap-2">
          {view !== 'home' && (
            <button
              type="button"
              onClick={view === 'practice' ? () => setView('home') : handleLeaveRoom}
              className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-white hover:bg-rose-50 text-rose-600 border border-slate-200 text-xs font-bold shadow-sm"
            >
              <LogOut className="w-3.5 h-3.5" /> Thoát
            </button>
          )}
          <button
            type="button"
            onClick={toggleMute}
            className="p-2 rounded-full bg-white hover:bg-slate-100 border border-slate-200 shadow-sm text-slate-700"
            title={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl shadow-xl text-sm font-bold text-white flex items-center gap-2 bg-slate-900 border border-slate-700">
          <span>{toast.msg}</span>
        </div>
      )}

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 pb-10 flex flex-col items-center justify-center">
        {view === 'home' && (
          <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-slate-200/80 p-6 sm:p-7">
            <div className="flex flex-col items-center text-center mb-5">
              <MascotLogo onClick={handleLogoClick} size={76} />
              <h1 className="mt-3 text-2xl font-black tracking-tight text-slate-900">
                HUYNH ĐỆ TRANH TÀI
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                Nhập mã PIN 6 số từ Chủ phòng hoặc chọn Luyện tập 1 mình!
              </p>
            </div>

            <form onSubmit={handleJoinRoom} className="space-y-4">
              <div>
                <label className="block text-[11px] font-extrabold text-slate-500 uppercase tracking-wider mb-1">
                  Mã PIN Phòng (6 số)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                  placeholder="0 0 0 0 0 0"
                  className="w-full text-center text-2xl font-black tracking-[0.35em] py-3 rounded-2xl border-2 border-slate-300 focus:border-emerald-500 focus:outline-none text-emerald-700 placeholder:text-emerald-200"
                />
              </div>

              <div>
                <label className="block text-[11px] font-extrabold text-slate-500 uppercase tracking-wider mb-1">
                  Tên hiển thị
                </label>
                <input
                  type="text"
                  maxLength={18}
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-emerald-500 focus:outline-none font-bold text-slate-800 text-sm"
                />
              </div>

              <div>
                <label className="block text-[11px] font-extrabold text-slate-500 uppercase tracking-wider mb-1.5">
                  Chọn nhân vật ({currentAvatarObj.name})
                </label>
                <div className="grid grid-cols-6 gap-1.5">
                  {AVATARS.map((av) => {
                    const active = selectedAvatar === av.id;
                    return (
                      <button
                        key={av.id}
                        type="button"
                        onClick={() => {
                          sfx.click();
                          setSelectedAvatar(av.id);
                        }}
                        className={`flex flex-col items-center p-1.5 rounded-xl border-2 transition-all ${
                          active
                            ? `bg-gradient-to-b ${av.bg} ${av.border} scale-105 shadow-sm`
                            : 'bg-slate-50 border-transparent hover:bg-slate-100'
                        }`}
                      >
                        <span className="text-xl leading-none">{av.emoji}</span>
                        <span className="text-[9px] font-bold text-slate-700 truncate w-full text-center mt-1">
                          {av.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:brightness-105 active:scale-[0.99] text-white font-black text-base shadow-lg shadow-emerald-500/25 flex items-center justify-center gap-2 transition-all"
              >
                Tham gia đấu trường <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-slate-100">
              <p className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider mb-2.5 text-center">
                Hoặc Luyện Tập 1 Mình (5 Vòng Game)
              </p>
              <div className="grid grid-cols-5 gap-1.5">
                {ROUND_CATALOG.map((r) => {
                  const IconComp = r.icon;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => {
                        sfx.click();
                        setPracticeRoundId(r.id);
                        setPracticeScore(0);
                        setPracticeDone(false);
                        setView('practice');
                      }}
                      title={r.title}
                      className={`flex flex-col items-center justify-center p-2 rounded-xl bg-gradient-to-br ${r.color} text-white shadow-sm hover:scale-105 active:scale-95 transition-transform`}
                    >
                      <IconComp className="w-5 h-5" />
                      <span className="text-[9px] font-bold mt-1 truncate w-full text-center">
                        {r.title.split(' ')[0]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {view === 'host_setup' && (
          <div className="w-full max-w-lg bg-white rounded-3xl shadow-xl border border-slate-200 p-6">
            <div className="flex items-center gap-3 mb-5">
              <div className="p-2.5 rounded-2xl bg-amber-100 text-amber-600">
                <Crown className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl font-black text-slate-900">Cổng Chủ Phòng (Host)</h2>
                <p className="text-xs text-slate-500">Chọn các vòng thi đấu cho phòng của bạn</p>
              </div>
            </div>

            <div className="space-y-2.5 mb-6">
              {ROUND_CATALOG.map((r) => {
                const checked = selectedRounds.includes(r.id);
                const IconComp = r.icon;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => {
                      sfx.click();
                      setSelectedRounds((prev) =>
                        prev.includes(r.id) ? prev.filter((x) => x !== r.id) : [...prev, r.id]
                      );
                    }}
                    className={`w-full flex items-center gap-3 p-3 rounded-2xl border-2 text-left transition-all ${
                      checked
                        ? 'border-emerald-500 bg-emerald-50/70'
                        : 'border-slate-200 bg-slate-50 opacity-65'
                    }`}
                  >
                    <div className={`p-2 rounded-xl bg-gradient-to-br ${r.color} text-white`}>
                      <IconComp className="w-5 h-5" />
                    </div>
                    <div className="flex-1">
                      <div className="font-extrabold text-sm text-slate-900">{r.title}</div>
                      <div className="text-xs text-slate-500">{r.shortDesc}</div>
                    </div>
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center ${
                        checked ? 'bg-emerald-500 text-white' : 'bg-slate-200'
                      }`}
                    >
                      {checked && <Check className="w-3.5 h-3.5" />}
                    </div>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleCreateRoom}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-600 hover:brightness-105 text-white font-black text-base shadow-lg flex items-center justify-center gap-2"
            >
              <Play className="w-5 h-5" /> Tạo Phòng Thi Đấu Online
            </button>
          </div>
        )}

        {view === 'lobby' && (
          <div className="w-full max-w-lg bg-white rounded-3xl shadow-xl border border-slate-200 p-6 text-center">
            <span className="inline-block px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold mb-2">
              SẢNH CHỜ ĐẤU TRƯỜNG
            </span>
            <div className="text-4xl font-black tracking-[0.25em] text-slate-900 my-2">
              {roomPin}
            </div>
            <div className="flex justify-center gap-2 mb-5">
              <button
                type="button"
                onClick={copyInviteLink}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Đã copy link!' : 'Copy Link Mời Bạn Bè'}
              </button>
            </div>

            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 mb-5">
              <div className="flex items-center justify-between text-xs font-extrabold text-slate-500 mb-3">
                <span className="flex items-center gap-1">
                  <Users className="w-4 h-4" /> Người chơi ({players.length})
                </span>
                <span>{roomData?.rounds?.length || 0} vòng đấu</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {players.map((p) => {
                  const av = AVATARS.find((a) => a.id === p.avatar) || AVATARS[0];
                  return (
                    <div
                      key={p.id}
                      className="flex items-center gap-2 bg-white px-2.5 py-2 rounded-xl border border-slate-200 shadow-sm"
                    >
                      <span className="text-xl">{av.emoji}</span>
                      <span className="text-xs font-bold text-slate-800 truncate">{p.name}</span>
                      {p.isHost && <Crown className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
                    </div>
                  );
                })}
              </div>
            </div>

            {isHost ? (
              <button
                type="button"
                onClick={handleStartMatch}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-black text-base shadow-lg flex items-center justify-center gap-2"
              >
                <Play className="w-5 h-5" /> BẮT ĐẦU TRẬN ĐẤU
              </button>
            ) : (
              <p className="text-xs font-bold text-slate-500 animate-pulse">
                Đang chờ Chủ phòng bắt đầu trận đấu...
              </p>
            )}
          </div>
        )}

        {view === 'playing' && (
          <div className="w-full max-w-2xl bg-white rounded-3xl shadow-xl border border-slate-200 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-5 border-b border-slate-100">
              <div>
                <span className="text-[11px] font-extrabold text-emerald-600 uppercase">
                  Vòng {currentRoundIdx + 1}/{roomData?.rounds?.length || 1}
                </span>
                <h2 className="text-lg sm:text-xl font-black text-slate-900">
                  {activeRoundMeta.title}
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-900 text-amber-400 font-black text-sm">
                  <Clock className="w-4 h-4" /> {timeLeft}s
                </span>
                {isHost && (
                  <button
                    type="button"
                    onClick={handleNextRound}
                    className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow"
                  >
                    Vòng tiếp →
                  </button>
                )}
              </div>
            </div>

            {!roundDone ? (
              renderMiniGame(activeRoundId, handleOnlineRoundComplete, () => {})
            ) : (
              <div className="py-10 text-center">
                <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-3">
                  <Trophy className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-black text-slate-900">Hoàn thành vòng đấu!</h3>
                <p className="text-sm font-bold text-emerald-600 mt-1">
                  +{roundScore} điểm đã được cộng vào bảng xếp hạng
                </p>
                <p className="text-xs text-slate-500 mt-3">
                  {isHost
                    ? 'Bấm nút "Vòng tiếp →" ở góc trên để chuyển sang vòng kế tiếp.'
                    : 'Đang chờ Chủ phòng chuyển vòng tiếp theo...'}
                </p>
              </div>
            )}
          </div>
        )}

        {view === 'results' && (
          <div className="w-full max-w-lg bg-white rounded-3xl shadow-xl border border-slate-200 p-6 text-center">
            <Trophy className="w-14 h-14 text-amber-500 mx-auto mb-2" />
            <h2 className="text-2xl font-black text-slate-900">BẢNG VÀNG CHUNG CUỘC</h2>
            <p className="text-xs text-slate-500 mb-5">Phòng {roomPin}</p>

            <div className="space-y-2.5 mb-6">
              {players.map((p, idx) => {
                const av = AVATARS.find((a) => a.id === p.avatar) || AVATARS[0];
                return (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between px-4 py-3 rounded-2xl border ${
                      idx === 0
                        ? 'bg-amber-50 border-amber-300 shadow-sm'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-6 text-sm font-black text-slate-500">#{idx + 1}</span>
                      <span className="text-2xl">{av.emoji}</span>
                      <span className="font-extrabold text-sm text-slate-800">{p.name}</span>
                    </div>
                    <span className="font-black text-emerald-700">{p.score || 0} đ</span>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleLeaveRoom}
              className="w-full py-3 rounded-2xl bg-slate-900 text-white font-bold text-sm"
            >
              Về trang chủ
            </button>
          </div>
        )}

        {view === 'practice' && practiceRoundId && (
          <div className="w-full max-w-2xl bg-white rounded-3xl shadow-xl border border-slate-200 p-5 sm:p-6">
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-slate-100">
              <div>
                <span className="text-[11px] font-extrabold text-sky-600 uppercase">
                  Chế độ Luyện Tập
                </span>
                <h2 className="text-lg sm:text-xl font-black text-slate-900">
                  {ROUND_CATALOG.find((r) => r.id === practiceRoundId)?.title}
                </h2>
              </div>
              <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-800 font-black text-sm">
                {practiceScore} điểm
              </span>
            </div>

            {!practiceDone ? (
              renderMiniGame(
                practiceRoundId,
                (pts) => {
                  setPracticeScore(pts);
                  setPracticeDone(true);
                },
                (livePts) => setPracticeScore(livePts)
              )
            ) : (
              <div className="py-8 text-center">
                <Trophy className="w-14 h-14 text-amber-500 mx-auto mb-2" />
                <h3 className="text-2xl font-black text-slate-900">XUẤT SẮC!</h3>
                <p className="text-base font-extrabold text-emerald-600 mt-1">
                  Tổng điểm: {practiceScore}
                </p>
                <div className="flex justify-center gap-3 mt-5">
                  <button
                    type="button"
                    onClick={() => {
                      setPracticeScore(0);
                      setPracticeDone(false);
                    }}
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-sm"
                  >
                    Chơi lại
                  </button>
                  <button
                    type="button"
                    onClick={() => setView('home')}
                    className="px-5 py-2.5 rounded-xl bg-slate-200 text-slate-800 font-bold text-sm"
                  >
                    Chọn vòng khác
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {showHostAuthModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2 font-black text-slate-900">
                <Lock className="w-5 h-5 text-amber-500" /> Cổng Chủ Phòng
              </div>
              <button
                type="button"
                onClick={() => setShowHostAuthModal(false)}
                className="p-1 rounded-full hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleHostPasswordSubmit} className="space-y-4">
              <input
                type="password"
                autoFocus
                value={hostPassword}
                onChange={(e) => setHostPassword(e.target.value)}
                placeholder="Nhập mật khẩu Chủ phòng..."
                className="w-full px-4 py-3 rounded-xl border-2 border-slate-300 focus:border-amber-500 focus:outline-none font-bold"
              />
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 text-white font-black shadow"
              >
                Mở khóa Host
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
