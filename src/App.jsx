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
  RotateCcw,
  Undo2,
  Shuffle,
  Lightbulb,
  X,
  Radar,
  Flame,
  ArrowRight,
  Lock,
  Upload,
  ChevronUp,
  ChevronDown,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  Eye,
  Sparkles,
} from 'lucide-react';

// ============================================================================
// 1. CẤU HÌNH FIREBASE (ĐÃ GẮN SẴN MÃ DỰ ÁN CỦA BẠN)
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
// 2. BỘ TỔNG HỢP ÂM THANH WEB AUDIO API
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

  click() { this._tone(580, 'sine', 0.05, 0.08, 0, 740); }
  slide() { this._tone(280, 'triangle', 0.06, 0.08, 0, 360); }
  pour() { this._tone(340, 'sine', 0.18, 0.1, 0, 560); }
  wrong() { this._tone(210, 'sawtooth', 0.12, 0.09, 0, 140); }
  splash() { this._tone(220, 'sine', 0.18, 0.08, 0.02, 95); }
  hit() {
    this._tone(180, 'sawtooth', 0.22, 0.16, 0, 60);
    this._tone(520, 'square', 0.1, 0.1, 0.03, 280);
  }
  match() {
    this._tone(523.25, 'triangle', 0.11, 0.13, 0);
    this._tone(659.25, 'triangle', 0.13, 0.13, 0.07);
    this._tone(783.99, 'sine', 0.16, 0.15, 0.14);
  }
  win() {
    [523.25, 659.25, 783.99, 1046.5].forEach((n, i) =>
      this._tone(n, 'triangle', 0.22, 0.15, i * 0.09)
    );
  }
}

const sfx = new SoundEngine();

// ============================================================================
// 3. DANH SÁCH NHÂN VẬT, TRÒ CHƠI & LINH VẬT
// ============================================================================
const AVATARS = [
  { id: 'swordsman', name: 'Kiếm Sĩ', emoji: '⚔️', bg: 'from-amber-100 to-orange-200', border: 'border-emerald-500' },
  { id: 'heroine', name: 'Nữ Hiệp', emoji: '🌸', bg: 'from-pink-100 to-rose-200', border: 'border-emerald-500' },
  { id: 'pirate', name: 'Hải Tặc', emoji: '🏴‍☠️', bg: 'from-red-100 to-amber-200', border: 'border-emerald-500' },
  { id: 'mage', name: 'Pháp Sư', emoji: '🔮', bg: 'from-purple-100 to-indigo-200', border: 'border-emerald-500' },
  { id: 'archer', name: 'Xạ Thủ', emoji: '🏹', bg: 'from-emerald-100 to-teal-200', border: 'border-emerald-500' },
  { id: 'ninja', name: 'Ninja', emoji: '🥷', bg: 'from-slate-200 to-cyan-200', border: 'border-emerald-500' },
  { id: 'princess', name: 'Công Chúa', emoji: '👑', bg: 'from-fuchsia-100 to-pink-200', border: 'border-emerald-500' },
  { id: 'prince', name: 'Hoàng Tử', emoji: '🛡️', bg: 'from-sky-100 to-blue-200', border: 'border-emerald-500' },
  { id: 'hacker', name: 'Hacker', emoji: '💻', bg: 'from-lime-100 to-emerald-200', border: 'border-emerald-500' },
  { id: 'mecha', name: 'Cơ Giáp', emoji: '🤖', bg: 'from-orange-100 to-yellow-200', border: 'border-emerald-500' },
  { id: 'hero', name: 'Siêu Nhân', emoji: '⚡', bg: 'from-yellow-100 to-amber-200', border: 'border-emerald-500' },
  { id: 'warrior', name: 'Chiến Thần', emoji: '🔥', bg: 'from-rose-100 to-orange-200', border: 'border-emerald-500' },
];

const GAME_CATALOG = [
  { id: 'jigsaw', title: 'Xếp Hình Ghép Mảnh', defaultDiff: 'easy', defaultDuration: 240, hasUpload: true },
  { id: 'memory', title: 'Lật Thẻ Trí Nhớ', defaultDiff: 'medium', defaultDuration: 180 },
  { id: 'water_sort', title: 'Đổ Ống Màu', defaultDiff: 'easy', defaultDuration: 240 },
  { id: 'maze', title: 'Tìm Lối Thoát', defaultDiff: 'medium', defaultDuration: 180 },
  { id: 'pokemon_link', title: 'Nối Hình Pokémon', defaultDiff: 'easy', defaultDuration: 240 },
  { id: 'battleship', title: 'Hải Chiến 1v1', defaultDiff: 'medium', defaultDuration: 180 },
];

const DIFF_LABELS = { easy: 'Dễ', medium: 'Trung bình', hard: 'Khó' };

// Ảnh mặc định dạng SVG DataURL cho game Xếp Hình Ghép Mảnh
const DEFAULT_PUZZLE_IMAGE = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#0ea5e9"/>
        <stop offset="60%" stop-color="#38bdf8"/>
        <stop offset="100%" stop-color="#fde68a"/>
      </linearGradient>
    </defs>
    <rect width="400" height="400" fill="url(#sky)"/>
    <circle cx="315" cy="85" r="44" fill="#fde047"/>
    <path d="M0 280 L110 155 L215 265 L315 170 L400 260 L400 400 L0 400 Z" fill="#0f766e"/>
    <path d="M0 315 Q110 260 220 315 T400 305 L400 400 L0 400 Z" fill="#10b981"/>
    <rect x="155" y="235" width="90" height="80" rx="8" fill="#fef3c7"/>
    <polygon points="140,240 200,185 260,240" fill="#ef4444"/>
    <rect x="186" y="275" width="28" height="40" rx="4" fill="#78350f"/>
    <circle cx="85" cy="95" r="24" fill="#ffffff" opacity="0.9"/>
    <circle cx="110" cy="95" r="28" fill="#ffffff" opacity="0.9"/>
    <circle cx="135" cy="98" r="20" fill="#ffffff" opacity="0.9"/>
    <text x="200" y="370" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="24" fill="#ffffff">HUYNH DE TRANH TAI</text>
  </svg>`
)}`;

const MascotLogo = ({ onClick, size = 76 }) => (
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

const formatSeconds = (sec) => {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
};

// ============================================================================
// 4. GAME 1: XẾP HÌNH GHÉP MẢNH (JIGSAW / SLIDING IMAGE PUZZLE)
// ============================================================================
function createSolvableSlidingBoard(size, steps) {
  const total = size * size;
  const board = Array.from({ length: total }, (_, i) => (i + 1) % total);
  let emptyIdx = total - 1;
  let prevEmpty = -1;
  for (let s = 0; s < steps; s++) {
    const r = Math.floor(emptyIdx / size);
    const c = emptyIdx % size;
    const neighbors = [];
    if (r > 0) neighbors.push(emptyIdx - size);
    if (r < size - 1) neighbors.push(emptyIdx + size);
    if (c > 0) neighbors.push(emptyIdx - 1);
    if (c < size - 1) neighbors.push(emptyIdx + 1);
    const valid = neighbors.filter((n) => n !== prevEmpty);
    const pick = valid[Math.floor(Math.random() * valid.length)];
    [board[emptyIdx], board[pick]] = [board[pick], board[emptyIdx]];
    prevEmpty = emptyIdx;
    emptyIdx = pick;
  }
  return board;
}

function JigsawGame({ difficulty = 'easy', customImage, onComplete }) {
  const size = difficulty === 'easy' ? 3 : 4;
  const shuffleSteps = difficulty === 'easy' ? 30 : difficulty === 'medium' ? 55 : 90;
  const imgSrc = customImage || DEFAULT_PUZZLE_IMAGE;

  const [board, setBoard] = useState(() => createSolvableSlidingBoard(size, shuffleSteps));
  const [moves, setMoves] = useState(0);
  const [showNumbers, setShowNumbers] = useState(true);
  const [showPreview, setShowPreview] = useState(false);
  const [solved, setSolved] = useState(false);

  const handleTileClick = (idx) => {
    if (solved) return;
    const emptyIdx = board.indexOf(0);
    const r1 = Math.floor(idx / size);
    const c1 = idx % size;
    const r2 = Math.floor(emptyIdx / size);
    const c2 = emptyIdx % size;
    if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return;

    sfx.slide();
    const next = [...board];
    [next[idx], next[emptyIdx]] = [next[emptyIdx], next[idx]];
    setBoard(next);
    const nextMoves = moves + 1;
    setMoves(nextMoves);

    const isDone = next.every((val, i) => val === (i + 1) % (size * size));
    if (isDone) {
      setSolved(true);
      sfx.win();
      onComplete?.();
    }
  };

  return (
    <div className="flex flex-col items-center w-full max-w-md mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-2 w-full mb-3">
        <span className="text-xs font-bold px-3 py-1 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
          Lưới {size}x{size} • Bước: {moves}
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setShowNumbers((v) => !v)}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700"
          >
            {showNumbers ? 'Ẩn số' : 'Hiện số'}
          </button>
          <button
            type="button"
            onClick={() => setShowPreview((v) => !v)}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 text-xs font-semibold border border-slate-700"
          >
            <Eye className="w-3.5 h-3.5" /> Ảnh gốc
          </button>
        </div>
      </div>

      {showPreview ? (
        <div className="w-full max-w-[320px] aspect-square rounded-2xl overflow-hidden border-2 border-cyan-400 shadow-lg mb-2">
          <img src={imgSrc} alt="Ảnh gốc" className="w-full h-full object-cover" />
        </div>
      ) : (
        <div
          className="grid gap-1 w-full max-w-[340px] aspect-square bg-slate-950 p-2 rounded-2xl border-2 border-slate-700 shadow-xl"
          style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
        >
          {board.map((val, idx) => {
            if (val === 0) {
              return <div key={idx} className="rounded-lg bg-slate-900/60 border border-dashed border-slate-700" />;
            }
            const origIdx = val - 1;
            const origRow = Math.floor(origIdx / size);
            const origCol = origIdx % size;
            const posX = size > 1 ? (origCol / (size - 1)) * 100 : 0;
            const posY = size > 1 ? (origRow / (size - 1)) * 100 : 0;
            const isRightSpot = val === idx + 1;

            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleTileClick(idx)}
                className={`relative rounded-lg overflow-hidden border transition-transform active:scale-95 ${
                  isRightSpot ? 'border-emerald-400' : 'border-slate-600 hover:border-cyan-400'
                }`}
                style={{
                  backgroundImage: `url("${imgSrc}")`,
                  backgroundSize: `${size * 100}% ${size * 100}%`,
                  backgroundPosition: `${posX}% ${posY}%`,
                }}
              >
                {showNumbers && (
                  <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-slate-950/75 text-white text-[10px] font-black">
                    {val}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 5. GAME 2: LẬT THẺ TRÍ NHỚ (MEMORY CARD FLIP)
// ============================================================================
const MEMORY_ICONS = ['🐉', '🦊', '🦁', '🐼', '🐯', '🦄', '🐙', '🦅', '🐺', '🦋', '🐢', '🐬'];

function generateMemoryDeck(pairCount) {
  const chosen = MEMORY_ICONS.slice(0, pairCount);
  const deck = [...chosen, ...chosen].map((icon, i) => ({
    uid: i,
    icon,
    matched: false,
  }));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function MemoryGame({ difficulty = 'medium', onComplete }) {
  const pairCount = difficulty === 'easy' ? 6 : difficulty === 'medium' ? 8 : 10;
  const cols = difficulty === 'hard' ? 5 : 4;

  const [cards, setCards] = useState(() => generateMemoryDeck(pairCount));
  const [flipped, setFlipped] = useState([]);
  const [locked, setLocked] = useState(false);
  const [moves, setMoves] = useState(0);

  const handleFlip = (idx) => {
    if (locked || cards[idx].matched || flipped.includes(idx)) return;
    sfx.click();
    const nextFlipped = [...flipped, idx];
    setFlipped(nextFlipped);

    if (nextFlipped.length === 2) {
      setMoves((m) => m + 1);
      const [a, b] = nextFlipped;
      if (cards[a].icon === cards[b].icon) {
        sfx.match();
        const nextCards = cards.map((c, i) =>
          i === a || i === b ? { ...c, matched: true } : c
        );
        setCards(nextCards);
        setFlipped([]);
        if (nextCards.every((c) => c.matched)) {
          sfx.win();
          onComplete?.();
        }
      } else {
        setLocked(true);
        setTimeout(() => {
          setFlipped([]);
          setLocked(false);
        }, 650);
      }
    }
  };

  const matchedPairs = cards.filter((c) => c.matched).length / 2;

  return (
    <div className="flex flex-col items-center w-full max-w-md mx-auto">
      <div className="flex items-center justify-between w-full mb-3">
        <span className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
          Đã ghép: {matchedPairs}/{pairCount} cặp
        </span>
        <span className="text-xs font-bold text-slate-300">Lượt lật: {moves}</span>
      </div>

      <div
        className="grid gap-2 w-full bg-slate-950 p-3 rounded-2xl border border-slate-700"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      >
        {cards.map((card, i) => {
          const isOpen = card.matched || flipped.includes(i);
          return (
            <button
              key={card.uid}
              type="button"
              onClick={() => handleFlip(i)}
              className={`aspect-square rounded-xl flex items-center justify-center text-2xl sm:text-3xl font-bold transition-all duration-200 ${
                card.matched
                  ? 'bg-emerald-500/25 border-2 border-emerald-400 scale-95'
                  : isOpen
                  ? 'bg-white border-2 border-cyan-400 scale-105 shadow-lg'
                  : 'bg-gradient-to-br from-slate-800 to-slate-900 border-2 border-slate-700 hover:border-cyan-500/60 active:scale-95 text-cyan-400/50'
              }`}
            >
              {isOpen ? card.icon : '?'}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// 6. GAME 3: ĐỔ ỐNG MÀU (WATER SORT PUZZLE)
// ============================================================================
const TUBE_COLORS = {
  R: 'bg-gradient-to-t from-red-600 to-rose-400',
  B: 'bg-gradient-to-t from-blue-600 to-sky-400',
  G: 'bg-gradient-to-t from-emerald-600 to-lime-400',
  Y: 'bg-gradient-to-t from-amber-500 to-yellow-300',
  P: 'bg-gradient-to-t from-purple-600 to-fuchsia-400',
  C: 'bg-gradient-to-t from-cyan-600 to-teal-300',
};

function generateWaterTubes(difficulty) {
  const colorCount = difficulty === 'easy' ? 4 : difficulty === 'medium' ? 5 : 6;
  const keys = Object.keys(TUBE_COLORS).slice(0, colorCount);
  const pool = [];
  keys.forEach((k) => {
    for (let i = 0; i < 4; i++) pool.push(k);
  });
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const tubes = [];
  for (let i = 0; i < colorCount; i++) {
    tubes.push(pool.slice(i * 4, i * 4 + 4));
  }
  tubes.push([], []);
  return tubes;
}

function WaterSortGame({ difficulty = 'easy', onComplete }) {
  const [tubes, setTubes] = useState(() => generateWaterTubes(difficulty));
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

      const isDone = nextTubes.every(
        (t) => t.length === 0 || (t.length === 4 && t.every((c) => c === t[0]))
      );
      if (isDone) {
        setSolved(true);
        sfx.win();
        onComplete?.();
      }
    }
  };

  return (
    <div className="flex flex-col items-center w-full max-w-lg mx-auto">
      <div className="flex items-center justify-between w-full mb-4">
        <span className="text-xs font-bold px-3 py-1 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">
          Bước rót: {moves}
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={history.length === 0 || solved}
            onClick={() => {
              sfx.click();
              setTubes(history[history.length - 1]);
              setHistory((h) => h.slice(0, -1));
              setSelected(null);
            }}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-xs font-semibold border border-slate-700"
          >
            <Undo2 className="w-3.5 h-3.5" /> Hoàn tác
          </button>
          <button
            type="button"
            onClick={() => {
              sfx.click();
              setTubes(generateWaterTubes(difficulty));
              setHistory([]);
              setSelected(null);
              setMoves(0);
              setSolved(false);
            }}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Xếp lại
          </button>
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-4 sm:gap-5 py-5 px-4 bg-slate-950 rounded-2xl w-full border border-slate-700">
        {tubes.map((tube, idx) => {
          const isSel = selected === idx;
          const isFullDone = tube.length === 4 && tube.every((c) => c === tube[0]);
          return (
            <button
              key={idx}
              type="button"
              onClick={() => handleTubeClick(idx)}
              className={`relative w-12 sm:w-14 h-36 rounded-b-3xl rounded-t-md border-2 flex flex-col-reverse overflow-hidden p-1 gap-1 transition-all ${
                isSel
                  ? '-translate-y-3 border-amber-400 shadow-[0_0_16px_rgba(251,191,36,0.5)] bg-slate-800'
                  : isFullDone
                  ? 'border-emerald-400 bg-slate-800/80'
                  : 'border-slate-500 bg-slate-900 hover:border-slate-300'
              }`}
            >
              {tube.map((c, li) => (
                <div key={li} className={`w-full h-1/4 rounded-md ${TUBE_COLORS[c]}`} />
              ))}
              {isFullDone && (
                <div className="absolute top-1 right-1 bg-emerald-500 text-white rounded-full p-0.5">
                  <Check className="w-2.5 h-2.5" />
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
// 7. GAME 4: TÌM LỐI THOÁT (MAZE ESCAPE)
// ============================================================================
function generateMaze(size) {
  const grid = Array.from({ length: size }, () => Array(size).fill(1)); // 1 = tường, 0 = đường
  const dirs = [
    [-2, 0],
    [2, 0],
    [0, -2],
    [0, 2],
  ];
  const carve = (r, c) => {
    grid[r][c] = 0;
    const shuffled = [...dirs].sort(() => Math.random() - 0.5);
    for (const [dr, dc] of shuffled) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr > 0 && nr < size - 1 && nc > 0 && nc < size - 1 && grid[nr][nc] === 1) {
        grid[r + dr / 2][c + dc / 2] = 0;
        carve(nr, nc);
      }
    }
  };
  carve(1, 1);
  grid[1][1] = 0;
  grid[size - 2][size - 2] = 0;
  return grid;
}

function MazeEscapeGame({ difficulty = 'medium', onComplete }) {
  const size = difficulty === 'easy' ? 9 : difficulty === 'medium' ? 13 : 15;
  const [maze] = useState(() => generateMaze(size));
  const [pos, setPos] = useState({ r: 1, c: 1 });
  const [steps, setSteps] = useState(0);
  const [solved, setSolved] = useState(false);

  const move = useCallback(
    (dr, dc) => {
      if (solved) return;
      setPos((cur) => {
        const nr = cur.r + dr;
        const nc = cur.c + dc;
        if (nr < 0 || nr >= size || nc < 0 || nc >= size || maze[nr][nc] === 1) {
          return cur;
        }
        sfx.slide();
        setSteps((s) => s + 1);
        if (nr === size - 2 && nc === size - 2) {
          setSolved(true);
          sfx.win();
          setTimeout(() => onComplete?.(), 120);
        }
        return { r: nr, c: nc };
      });
    },
    [maze, size, solved, onComplete]
  );

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); move(-1, 0); }
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); move(1, 0); }
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); move(0, -1); }
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); move(0, 1); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [move]);

  return (
    <div className="flex flex-col items-center w-full max-w-md mx-auto">
      <div className="flex items-center justify-between w-full mb-3">
        <span className="text-xs font-bold px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
          Mê cung {size}x{size} • Bước: {steps}
        </span>
        <span className="text-xs text-slate-400">Dùng phím mũi tên / WASD hoặc nút bấm</span>
      </div>

      <div
        className="grid w-full max-w-[340px] aspect-square bg-slate-950 p-2 rounded-2xl border-2 border-slate-700"
        style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
      >
        {maze.map((row, r) =>
          row.map((cell, c) => {
            const isPlayer = pos.r === r && pos.c === c;
            const isGoal = r === size - 2 && c === size - 2;
            return (
              <div
                key={`${r}-${c}`}
                onClick={() => {
                  if (Math.abs(pos.r - r) + Math.abs(pos.c - c) === 1) {
                    move(r - pos.r, c - pos.c);
                  }
                }}
                className={`flex items-center justify-center text-xs sm:text-sm select-none ${
                  cell === 1
                    ? 'bg-slate-800 border border-slate-900/50'
                    : isPlayer
                    ? 'bg-cyan-500 rounded-sm shadow-[0_0_8px_#06b6d4]'
                    : isGoal
                    ? 'bg-emerald-500/30 border border-emerald-400 rounded-sm animate-pulse'
                    : 'bg-slate-950 cursor-pointer'
                }`}
              >
                {isPlayer ? '🏃' : isGoal ? '🏁' : ''}
              </div>
            );
          })
        )}
      </div>

      <div className="grid grid-cols-3 gap-2 mt-4 w-36">
        <div />
        <button type="button" onClick={() => move(-1, 0)} className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white flex justify-center active:scale-90 border border-slate-700">
          <ArrowUp className="w-5 h-5" />
        </button>
        <div />
        <button type="button" onClick={() => move(0, -1)} className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white flex justify-center active:scale-90 border border-slate-700">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <button type="button" onClick={() => move(1, 0)} className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white flex justify-center active:scale-90 border border-slate-700">
          <ArrowDown className="w-5 h-5" />
        </button>
        <button type="button" onClick={() => move(0, 1)} className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white flex justify-center active:scale-90 border border-slate-700">
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}

// ============================================================================
// 8. GAME 5: NỐI HÌNH POKÉMON (ONET CONNECT <= 3 ĐOẠN GẤP KHÚC)
// ============================================================================
const POKEMON_ICONS = ['⚡', '🔥', '💧', '🍃', '👻', '🐉', '🦊', '🐢', '🦋', '🌟', '❄️', '💎'];

function createOnetGrid(rows, cols) {
  const total = rows * cols;
  const pairs = total / 2;
  const pool = [];
  for (let i = 0; i < pairs; i++) {
    const icon = POKEMON_ICONS[i % POKEMON_ICONS.length];
    pool.push(icon, icon);
  }
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  // Bọc viền trống xung quanh để nối qua biên ngoài
  const grid = Array.from({ length: rows + 2 }, () => Array(cols + 2).fill(null));
  let idx = 0;
  for (let r = 1; r <= rows; r++) {
    for (let c = 1; c <= cols; c++) {
      grid[r][c] = pool[idx++];
    }
  }
  return grid;
}

function canConnectOnet(grid, r1, c1, r2, c2) {
  if (r1 === r2 && c1 === c2) return false;
  if (!grid[r1][c1] || grid[r1][c1] !== grid[r2][c2]) return false;

  const R = grid.length;
  const C = grid[0].length;
  const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  // BFS theo trạng thái (r, c, dir, turns)
  const visited = Array.from({ length: R }, () =>
    Array.from({ length: C }, () => Array(4).fill(99))
  );
  const queue = [];

  for (let d = 0; d < 4; d++) {
    visited[r1][c1][d] = 0;
    queue.push([r1, c1, d, 0]);
  }

  while (queue.length > 0) {
    const [r, c, d, turns] = queue.shift();
    const nr = r + dirs[d][0];
    const nc = c + dirs[d][1];
    if (nr < 0 || nr >= R || nc < 0 || nc >= C) continue;
    if (nr === r2 && nc === c2) return true;
    if (grid[nr][nc] !== null) continue;

    for (let nd = 0; nd < 4; nd++) {
      const nt = nd === d ? turns : turns + 1;
      if (nt <= 2 && nt < visited[nr][nc][nd]) {
        visited[nr][nc][nd] = nt;
        queue.push([nr, nc, nd, nt]);
      }
    }
  }
  return false;
}

function PokemonLinkGame({ difficulty = 'easy', onComplete }) {
  const rows = difficulty === 'easy' ? 4 : difficulty === 'medium' ? 5 : 6;
  const cols = difficulty === 'easy' ? 6 : 6;

  const [grid, setGrid] = useState(() => createOnetGrid(rows, cols));
  const [selected, setSelected] = useState(null);
  const [hintPair, setHintPair] = useState([]);
  const [solved, setSolved] = useState(false);

  const remaining = useMemo(() => {
    let count = 0;
    for (let r = 1; r <= rows; r++)
      for (let c = 1; c <= cols; c++) if (grid[r][c]) count++;
    return count;
  }, [grid, rows, cols]);

  const handlePick = (r, c) => {
    if (solved || !grid[r][c]) return;
    if (!selected) {
      sfx.click();
      setSelected({ r, c });
      return;
    }
    if (selected.r === r && selected.c === c) {
      setSelected(null);
      return;
    }

    if (canConnectOnet(grid, selected.r, selected.c, r, c)) {
      sfx.match();
      const next = grid.map((row) => [...row]);
      next[selected.r][selected.c] = null;
      next[r][c] = null;
      setGrid(next);
      setSelected(null);
      setHintPair([]);

      let left = 0;
      for (let i = 1; i <= rows; i++)
        for (let j = 1; j <= cols; j++) if (next[i][j]) left++;
      if (left === 0) {
        setSolved(true);
        sfx.win();
        onComplete?.();
      }
    } else {
      sfx.wrong();
      setSelected({ r, c });
    }
  };

  const handleShuffle = () => {
    sfx.click();
    const icons = [];
    for (let r = 1; r <= rows; r++)
      for (let c = 1; c <= cols; c++) if (grid[r][c]) icons.push(grid[r][c]);
    for (let i = icons.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [icons[i], icons[j]] = [icons[j], icons[i]];
    }
    const next = grid.map((row) => [...row]);
    let idx = 0;
    for (let r = 1; r <= rows; r++)
      for (let c = 1; c <= cols; c++) if (next[r][c]) next[r][c] = icons[idx++];
    setGrid(next);
    setSelected(null);
    setHintPair([]);
  };

  const handleHint = () => {
    const cells = [];
    for (let r = 1; r <= rows; r++)
      for (let c = 1; c <= cols; c++) if (grid[r][c]) cells.push([r, c]);
    for (let i = 0; i < cells.length; i++) {
      for (let j = i + 1; j < cells.length; j++) {
        if (canConnectOnet(grid, cells[i][0], cells[i][1], cells[j][0], cells[j][1])) {
          sfx.click();
          setHintPair([`${cells[i][0]}-${cells[i][1]}`, `${cells[j][0]}-${cells[j][1]}`]);
          return;
        }
      }
    }
    handleShuffle();
  };

  return (
    <div className="flex flex-col items-center w-full max-w-md mx-auto">
      <div className="flex items-center justify-between w-full mb-3">
        <span className="text-xs font-bold px-3 py-1 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30">
          Còn lại: {remaining / 2} cặp
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleHint}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-bold border border-amber-500/30"
          >
            <Lightbulb className="w-3.5 h-3.5" /> Gợi ý
          </button>
          <button
            type="button"
            onClick={handleShuffle}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700"
          >
            <Shuffle className="w-3.5 h-3.5" /> Đảo bảng
          </button>
        </div>
      </div>

      <div
        className="grid gap-1.5 w-full bg-slate-950 p-3 rounded-2xl border border-slate-700"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: rows }).map((_, ri) =>
          Array.from({ length: cols }).map((__, ci) => {
            const r = ri + 1;
            const c = ci + 1;
            const val = grid[r][c];
            const isSel = selected?.r === r && selected?.c === c;
            const isHint = hintPair.includes(`${r}-${c}`);
            return (
              <button
                key={`${r}-${c}`}
                type="button"
                disabled={!val}
                onClick={() => handlePick(r, c)}
                className={`aspect-square rounded-xl flex items-center justify-center text-2xl transition-all ${
                  !val
                    ? 'opacity-0 pointer-events-none'
                    : isSel
                    ? 'bg-amber-400 border-2 border-white scale-105 shadow-lg'
                    : isHint
                    ? 'bg-emerald-400/30 border-2 border-emerald-400 animate-bounce'
                    : 'bg-slate-800 hover:bg-slate-700 border border-slate-600 active:scale-90'
                }`}
              >
                {val}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}

// ============================================================================
// 9. GAME 6: HẢI CHIẾN 1v1 (BATTLESHIP 7x7)
// ============================================================================
function generateFleet7x7(difficulty) {
  const sizes = difficulty === 'easy' ? [4, 3, 2] : difficulty === 'medium' ? [4, 3, 2, 2] : [4, 3, 3, 2, 2];
  const grid = Array(49).fill(0);
  const ships = [];
  sizes.forEach((size, si) => {
    let placed = false;
    let guard = 0;
    while (!placed && guard < 300) {
      guard++;
      const horiz = Math.random() < 0.5;
      const r = Math.floor(Math.random() * (horiz ? 7 : 8 - size));
      const c = Math.floor(Math.random() * (horiz ? 8 - size : 7));
      const cells = [];
      let clash = false;
      for (let k = 0; k < size; k++) {
        const idx = (r + (horiz ? 0 : k)) * 7 + (c + (horiz ? k : 0));
        if (grid[idx] !== 0) { clash = true; break; }
        cells.push(idx);
      }
      if (!clash) {
        cells.forEach((idx) => (grid[idx] = si + 1));
        ships.push({ id: si + 1, size, cells });
        placed = true;
      }
    }
  });
  return { grid, ships };
}

function BattleshipGame({ difficulty = 'medium', onComplete }) {
  const [{ grid, ships }] = useState(() => generateFleet7x7(difficulty));
  const [shots, setShots] = useState({});
  const [radarLeft, setRadarLeft] = useState(1);
  const [radarMode, setRadarMode] = useState(false);
  const [radarHints, setRadarHints] = useState([]);
  const [finished, setFinished] = useState(false);

  const totalShipCells = useMemo(() => ships.reduce((s, sh) => s + sh.size, 0), [ships]);
  const hitCount = useMemo(() => Object.values(shots).filter((v) => v === 'hit').length, [shots]);
  const sunkCount = useMemo(
    () => ships.filter((sh) => sh.cells.every((c) => shots[c] === 'hit')).length,
    [ships, shots]
  );

  const handleFire = (idx) => {
    if (finished) return;
    if (radarMode && radarLeft > 0) {
      sfx.click();
      const r = Math.floor(idx / 7);
      const c = idx % 7;
      const found = [];
      for (let dr = -1; dr <= 1; dr++)
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < 7 && nc >= 0 && nc < 7) {
            const ni = nr * 7 + nc;
            if (grid[ni] !== 0 && !shots[ni]) found.push(ni);
          }
        }
      setRadarHints(found);
      setRadarLeft(0);
      setRadarMode(false);
      return;
    }

    if (shots[idx]) return;
    const isHit = grid[idx] !== 0;
    const nextShots = { ...shots, [idx]: isHit ? 'hit' : 'miss' };
    setShots(nextShots);
    setRadarHints((prev) => prev.filter((x) => x !== idx));

    if (isHit) {
      sfx.hit();
      const hitsNow = Object.values(nextShots).filter((v) => v === 'hit').length;
      if (hitsNow >= totalShipCells) {
        setFinished(true);
        sfx.win();
        onComplete?.();
      }
    } else {
      sfx.splash();
    }
  };

  return (
    <div className="flex flex-col items-center w-full max-w-md mx-auto">
      <div className="flex items-center justify-between w-full mb-3">
        <div className="flex gap-2 text-xs font-bold">
          <span className="px-2.5 py-1 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/30">
            Chìm: {sunkCount}/{ships.length} tàu
          </span>
          <span className="px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
            Trúng: {hitCount}/{totalShipCells}
          </span>
        </div>
        <button
          type="button"
          disabled={radarLeft === 0 || finished}
          onClick={() => { sfx.click(); setRadarMode((v) => !v); }}
          className={`flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold ${
            radarMode ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-cyan-300 border border-slate-700 disabled:opacity-40'
          }`}
        >
          <Radar className="w-3.5 h-3.5" /> {radarMode ? 'Chọn ô quét' : `Radar (${radarLeft})`}
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1.5 w-full bg-slate-950 p-2.5 rounded-2xl border-2 border-sky-800">
        {Array.from({ length: 49 }).map((_, i) => {
          const st = shots[i];
          const isHint = radarHints.includes(i);
          return (
            <button
              key={i}
              type="button"
              onClick={() => handleFire(i)}
              className={`aspect-square rounded-lg flex items-center justify-center font-bold transition-all active:scale-90 ${
                st === 'hit'
                  ? 'bg-gradient-to-br from-orange-500 to-red-600 text-white'
                  : st === 'miss'
                  ? 'bg-slate-900 text-sky-600/60'
                  : isHint
                  ? 'bg-emerald-500/30 border-2 border-emerald-400 text-emerald-300 animate-pulse'
                  : 'bg-sky-900/60 hover:bg-sky-800 border border-sky-700/50 text-sky-300'
              }`}
            >
              {st === 'hit' ? <Flame className="w-4 h-4" /> : st === 'miss' ? '•' : isHint ? '!' : ''}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// 10. ỨNG DỤNG CHÍNH: HUYNH ĐỆ TRANH TÀI
// ============================================================================
export default function App() {
  const [user, setUser] = useState(null);
  const [muted, setMuted] = useState(false);

  // Màn hình: home | host_setup | lobby | playing | results | practice
  const [view, setView] = useState('home');

  // Trạng thái Người chơi (Home)
  const [pinInput, setPinInput] = useState('');
  const [authTab, setAuthTab] = useState('quick'); // 'quick' | 'guest'
  const [playerName, setPlayerName] = useState('Huynh Đệ 01');
  const [selectedAvatar, setSelectedAvatar] = useState(AVATARS[0].id);

  // Cổng Quản Trị (Host) — Đúng chuẩn giao diện nền tối gốc
  const [logoClicks, setLogoClicks] = useState(0);
  const [showHostAuth, setShowHostAuth] = useState(false);
  const [hostPassword, setHostPassword] = useState('');
  const [hostName, setHostName] = useState('Huynh Đệ 01');
  const [hostJoinsPlay, setHostJoinsPlay] = useState(true);
  const [tournamentMode, setTournamentMode] = useState('total_time'); // 'elimination' | 'total_time'
  const [roundConfigs, setRoundConfigs] = useState(() =>
    GAME_CATALOG.slice(0, 5).map((g) => ({
      id: g.id,
      title: g.title,
      difficulty: g.defaultDiff,
      duration: g.defaultDuration,
      customImage: null,
    }))
  );

  // Trạng thái Phòng Online
  const [roomPin, setRoomPin] = useState('');
  const [isHost, setIsHost] = useState(false);
  const [roomData, setRoomData] = useState(null);
  const [players, setPlayers] = useState([]);
  const [copied, setCopied] = useState(false);

  // Trạng thái Vòng Đang Chơi
  const [timeLeft, setTimeLeft] = useState(180);
  const [elapsedInRound, setElapsedInRound] = useState(0);
  const [roundDone, setRoundDone] = useState(false);

  // Luyện tập nhanh
  const [practiceConfig, setPracticeConfig] = useState(null);
  const [practiceDone, setPracticeDone] = useState(false);

  // Thông báo Toast
  const [toast, setToast] = useState(null);
  const toastRef = useRef(null);
  const fileInputRef = useRef(null);

  const showToast = useCallback((msg) => {
    setToast(msg);
    if (toastRef.current) clearTimeout(toastRef.current);
    toastRef.current = setTimeout(() => setToast(null), 3200);
  }, []);

  // Đăng nhập ẩn danh Firebase
  useEffect(() => {
    if (!auth) return;
    signInAnonymously(auth).catch((e) => console.warn('Auth warn:', e));
    const unsub = onAuthStateChanged(auth, (u) => setUser(u));
    return () => unsub();
  }, []);

  // Tự điền PIN từ link mời ?pin=XXXXXX
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const p = new URLSearchParams(window.location.search).get('pin');
    if (p && /^\d{6}$/.test(p)) setPinInput(p);
  }, []);

  // Lắng nghe phòng & người chơi real-time
  useEffect(() => {
    if (!db || !roomPin || !user) return;

    const unsubRoom = onSnapshot(getRoomDocRef(roomPin), (snap) => {
      if (!snap.exists()) {
        showToast('Phòng đã được đóng bởi Chủ phòng.');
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
    });

    const unsubPlayers = onSnapshot(getPlayersColRef(roomPin), (snap) => {
      const list = [];
      snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
      list.sort((a, b) => {
        if ((b.roundsCompleted || 0) !== (a.roundsCompleted || 0)) {
          return (b.roundsCompleted || 0) - (a.roundsCompleted || 0);
        }
        return (a.totalTime || 0) - (b.totalTime || 0);
      });
      setPlayers(list);
    });

    return () => {
      unsubRoom();
      unsubPlayers();
    };
  }, [roomPin, user, showToast]);

  const currentRoundIdx = roomData?.currentRoundIndex ?? 0;
  const activeRoundCfg = roomData?.rounds?.[currentRoundIdx] || roundConfigs[0];

  // Reset đồng hồ khi sang vòng mới
  useEffect(() => {
    if (view === 'playing' && activeRoundCfg) {
      setRoundDone(false);
      setTimeLeft(activeRoundCfg.duration || 180);
      setElapsedInRound(0);
    }
  }, [view, currentRoundIdx, activeRoundCfg]);

  // Đếm ngược thời gian vòng đấu
  useEffect(() => {
    if (view !== 'playing' || roundDone) return;
    const t = setInterval(() => {
      setElapsedInRound((e) => e + 1);
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(t);
          setRoundDone(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [view, roundDone]);

  // --------------------------------------------------------------------------
  // HÀM XỬ LÝ CỔNG QUẢN TRỊ (HOST)
  // --------------------------------------------------------------------------
  const toggleGameInRounds = (gameMeta) => {
    sfx.click();
    setRoundConfigs((prev) => {
      const exists = prev.some((r) => r.id === gameMeta.id);
      if (exists) {
        if (prev.length <= 1) return prev;
        return prev.filter((r) => r.id !== gameMeta.id);
      }
      return [
        ...prev,
        {
          id: gameMeta.id,
          title: gameMeta.title,
          difficulty: gameMeta.defaultDiff,
          duration: gameMeta.defaultDuration,
          customImage: null,
        },
      ];
    });
  };

  const applyQuickRoundCount = (count) => {
    sfx.click();
    setRoundConfigs(
      GAME_CATALOG.slice(0, count).map((g) => ({
        id: g.id,
        title: g.title,
        difficulty: g.defaultDiff,
        duration: g.defaultDuration,
        customImage: null,
      }))
    );
  };

  const moveRoundOrder = (index, dir) => {
    sfx.click();
    setRoundConfigs((prev) => {
      const target = index + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });
  };

  const updateRoundField = (index, field, value) => {
    setRoundConfigs((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    );
  };

  // Nén ảnh tải lên cho Xếp Hình Ghép Mảnh để lưu vừa Firestore
  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 420;
        const scale = Math.min(maxDim / img.width, maxDim / img.height, 1);
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/jpeg', 0.72);
        setRoundConfigs((prev) =>
          prev.map((r) => (r.id === 'jigsaw' ? { ...r, customImage: compressed } : r))
        );
        sfx.match();
        showToast('Đã tải ảnh ghép mảnh thành công!');
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  };

  const handleCreateRoom = async () => {
    if (!db || !user) {
      showToast('Đang kết nối máy chủ Firebase, thử lại sau 2 giây...');
      return;
    }
    try {
      const pin = String(Math.floor(100000 + Math.random() * 900000));
      await setDoc(getRoomDocRef(pin), {
        pin,
        hostId: user.uid,
        hostName: hostName.trim() || 'Chủ Phòng',
        hostJoinsPlay,
        mode: tournamentMode,
        status: 'lobby',
        rounds: roundConfigs,
        currentRoundIndex: 0,
        createdAt: Date.now(),
      });

      if (hostJoinsPlay) {
        await setDoc(getPlayerDocRef(pin, user.uid), {
          name: hostName.trim() || 'Chủ Phòng',
          avatar: selectedAvatar,
          isHost: true,
          roundsCompleted: 0,
          totalTime: 0,
          joinedAt: Date.now(),
        });
      }

      setIsHost(true);
      setRoomPin(pin);
      setView('lobby');
      sfx.win();
      showToast(`Đã tạo phòng ${pin} thành công!`);
    } catch (err) {
      console.error(err);
      showToast('Không thể tạo phòng. Hãy kiểm tra lại quyền Firestore Rules!');
    }
  };

  // --------------------------------------------------------------------------
  // HÀM XỬ LÝ NGƯỜI CHƠI & PHÒNG ĐẤU
  // --------------------------------------------------------------------------
  const handleLogoTap = () => {
    sfx.click();
    const next = logoClicks + 1;
    if (next >= 5) {
      setLogoClicks(0);
      setShowHostAuth(true);
    } else {
      setLogoClicks(next);
    }
  };

  const handleHostPasswordSubmit = (e) => {
    e.preventDefault();
    if (hostPassword.trim().toUpperCase() === 'QUANGDEPTRAI') {
      sfx.match();
      setShowHostAuth(false);
      setHostPassword('');
      setView('host_setup');
    } else {
      sfx.wrong();
      showToast('Mật khẩu Chủ phòng không đúng!');
    }
  };

  const handleJoinRoom = async (e) => {
    e.preventDefault();
    const cleanPin = pinInput.trim();
    if (!/^\d{6}$/.test(cleanPin)) {
      sfx.wrong();
      showToast('Vui lòng nhập đủ 6 số mã PIN phòng!');
      return;
    }
    if (!db || !user) {
      showToast('Đang kết nối máy chủ Firebase...');
      return;
    }
    try {
      const snap = await getDoc(getRoomDocRef(cleanPin));
      if (!snap.exists()) {
        sfx.wrong();
        showToast('Không tìm thấy phòng với mã PIN này!');
        return;
      }
      await setDoc(getPlayerDocRef(cleanPin, user.uid), {
        name: playerName.trim() || 'Huynh Đệ',
        avatar: selectedAvatar,
        isHost: snap.data().hostId === user.uid,
        roundsCompleted: 0,
        totalTime: 0,
        joinedAt: Date.now(),
      });
      setIsHost(snap.data().hostId === user.uid);
      setRoomPin(cleanPin);
      sfx.match();
    } catch (err) {
      console.error(err);
      showToast('Lỗi khi tham gia phòng!');
    }
  };

  const handleCompleteOnlineRound = async () => {
    setRoundDone(true);
    if (!db || !roomPin || !user) return;
    const me = players.find((p) => p.id === user.uid);
    if (!me) return;
    try {
      await updateDoc(getPlayerDocRef(roomPin, user.uid), {
        roundsCompleted: (me.roundsCompleted || 0) + 1,
        totalTime: (me.totalTime || 0) + elapsedInRound,
      });
    } catch (err) {
      console.error('Update progress error:', err);
    }
  };

  const handleNextRound = async () => {
    if (!isHost || !roomPin || !roomData) return;
    sfx.click();
    const nextIdx = (roomData.currentRoundIndex || 0) + 1;
    if (nextIdx >= (roomData.rounds?.length || 1)) {
      await updateDoc(getRoomDocRef(roomPin), { status: 'finished' });
    } else {
      await updateDoc(getRoomDocRef(roomPin), { currentRoundIndex: nextIdx });
    }
  };

  const handleLeaveRoom = async () => {
    sfx.click();
    if (db && roomPin && user) {
      try {
        if (isHost) await deleteDoc(getRoomDocRef(roomPin));
        else await deleteDoc(getPlayerDocRef(roomPin, user.uid));
      } catch (err) {
        console.warn(err);
      }
    }
    setRoomPin('');
    setRoomData(null);
    setIsHost(false);
    setView('home');
  };

  const copyInviteLink = () => {
    if (typeof window === 'undefined') return;
    const url = `${window.location.origin}${window.location.pathname}?pin=${roomPin}`;
    navigator.clipboard?.writeText(url).then(() => {
      setCopied(true);
      sfx.click();
      showToast('Đã copy link mời bạn bè!');
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const renderGameBoard = (cfg, onDone) => {
    if (!cfg) return null;
    const key = `${cfg.id}-${currentRoundIdx}-${cfg.difficulty}`;
    switch (cfg.id) {
      case 'jigsaw':
        return <JigsawGame key={key} difficulty={cfg.difficulty} customImage={cfg.customImage} onComplete={onDone} />;
      case 'memory':
        return <MemoryGame key={key} difficulty={cfg.difficulty} onComplete={onDone} />;
      case 'water_sort':
        return <WaterSortGame key={key} difficulty={cfg.difficulty} onComplete={onDone} />;
      case 'maze':
        return <MazeEscapeGame key={key} difficulty={cfg.difficulty} onComplete={onDone} />;
      case 'pokemon_link':
        return <PokemonLinkGame key={key} difficulty={cfg.difficulty} onComplete={onDone} />;
      case 'battleship':
        return <BattleshipGame key={key} difficulty={cfg.difficulty} onComplete={onDone} />;
      default:
        return null;
    }
  };

  const currentAvatarObj = AVATARS.find((a) => a.id === selectedAvatar) || AVATARS[0];
  const isDarkView = view !== 'home';

  return (
    <div
      className={`min-h-screen font-sans flex flex-col transition-colors ${
        isDarkView
          ? 'bg-[#070f1d] text-slate-100'
          : 'bg-gradient-to-br from-slate-100 via-white to-emerald-50/40 text-slate-900'
      }`}
    >
      {/* Nút âm thanh nổi góc trên bên phải */}
      <div className="fixed top-3 right-3 z-40 flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            const next = !muted;
            setMuted(next);
            sfx.setMuted(next);
          }}
          className={`p-2 rounded-full border shadow-sm transition-colors ${
            isDarkView
              ? 'bg-slate-900/90 border-slate-700 text-slate-200 hover:bg-slate-800'
              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
          }`}
          title={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
      </div>

      {/* Toast thông báo */}
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white border border-cyan-500/40 shadow-2xl text-xs sm:text-sm font-bold">
          {toast}
        </div>
      )}

      {/* ==================================================================== */}
      {/* VIEW 1: MÀN HÌNH NGƯỜI CHƠI (HOME — ĐÚNG FORM GỐC TRẮNG SẠCH)        */}
      {/* ==================================================================== */}
      {view === 'home' && (
        <main className="flex-1 flex flex-col items-center justify-center p-4">
          <div className="w-full max-w-[420px] bg-white rounded-[28px] shadow-xl border-2 border-slate-800/80 p-6 sm:p-7">
            <div className="flex flex-col items-center text-center mb-5">
              <MascotLogo onClick={handleLogoTap} size={76} />
              <h1 className="mt-3 text-2xl font-black tracking-tight text-slate-900">
                HUYNH ĐỆ TRANH TÀI
              </h1>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Nhập mã PIN 6 số từ Chủ phòng để bước vào đấu trường trí tuệ!
              </p>
            </div>

            <form onSubmit={handleJoinRoom} className="space-y-4">
              <div>
                <label className="block text-[11px] font-extrabold text-slate-500 uppercase tracking-wider mb-1">
                  MÃ PIN PHÒNG (6 SỐ)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                  placeholder="0 0 0 0 0 0"
                  className="w-full text-center text-2xl font-black tracking-[0.35em] py-3 rounded-2xl border-2 border-slate-700 focus:border-emerald-500 focus:outline-none text-emerald-700 placeholder:text-emerald-300/80"
                />
              </div>

              {/* Tabs Đăng nhập nhanh / Tài khoản Khách */}
              <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 border border-slate-200 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => { sfx.click(); setAuthTab('quick'); }}
                  className={`py-2 rounded-lg transition-all ${
                    authTab === 'quick' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                  }`}
                >
                  Đăng nhập nhanh
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sfx.click();
                    setAuthTab('guest');
                    setPlayerName(`Khách ${Math.floor(10 + Math.random() * 89)}`);
                  }}
                  className={`py-2 rounded-lg transition-all ${
                    authTab === 'guest' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                  }`}
                >
                  Tài khoản Khách
                </button>
              </div>

              <div>
                <label className="block text-[11px] font-extrabold text-slate-500 uppercase tracking-wider mb-1">
                  TÊN HIỂN THỊ
                </label>
                <input
                  type="text"
                  maxLength={20}
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-emerald-500 focus:outline-none font-bold text-slate-800 text-sm"
                />
              </div>

              <div>
                <label className="block text-[11px] font-extrabold text-slate-500 uppercase tracking-wider mb-1.5">
                  CHỌN NHÂN VẬT ({currentAvatarObj.name.toUpperCase()})
                </label>
                <div className="grid grid-cols-6 gap-1.5">
                  {AVATARS.map((av) => {
                    const active = selectedAvatar === av.id;
                    return (
                      <button
                        key={av.id}
                        type="button"
                        onClick={() => { sfx.click(); setSelectedAvatar(av.id); }}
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
                className="w-full py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-600 active:scale-[0.99] text-slate-950 font-black text-base border-2 border-slate-900 shadow-md flex items-center justify-center gap-2 transition-all"
              >
                Tham gia đấu trường <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {/* Nút luyện tập nhanh 6 trò chơi để người dùng test ngay */}
            <div className="mt-5 pt-4 border-t border-slate-100">
              <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider text-center mb-2">
                Chơi thử nhanh 6 trò chơi (Luyện tập)
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {GAME_CATALOG.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => {
                      sfx.click();
                      setPracticeConfig({
                        id: g.id,
                        title: g.title,
                        difficulty: g.defaultDiff,
                        duration: g.defaultDuration,
                        customImage: null,
                      });
                      setPracticeDone(false);
                      setView('practice');
                    }}
                    className="px-2 py-1.5 rounded-xl bg-slate-100 hover:bg-emerald-100 text-slate-700 hover:text-emerald-800 text-[10px] font-bold truncate transition-colors"
                  >
                    {g.title}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </main>
      )}

      {/* ==================================================================== */}
      {/* VIEW 2: CỔNG QUẢN TRỊ — HUYNH ĐỆ TRANH TÀI (ĐÚNG GIAO DIỆN NỀN TỐI)  */}
      {/* ==================================================================== */}
      {view === 'host_setup' && (
        <main className="flex-1 flex flex-col items-center justify-center p-4 sm:p-6">
          <div className="w-full max-w-4xl rounded-3xl bg-[#0a1324] border border-cyan-500/30 shadow-[0_0_40px_rgba(6,182,212,0.12)] p-5 sm:p-7">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <div className="flex items-center gap-2.5">
                <Crown className="w-6 h-6 text-amber-400" />
                <h1 className="text-lg sm:text-2xl font-black tracking-wide text-white uppercase">
                  CỔNG QUẢN TRỊ — HUYNH ĐỆ TRANH TÀI
                </h1>
              </div>
              <button
                type="button"
                onClick={() => { sfx.click(); setView('home'); }}
                className="px-4 py-2 rounded-full bg-slate-800/90 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 transition-colors"
              >
                Về màn hình Người chơi
              </button>
            </div>

            {/* 2 Cột trên: Tên chủ phòng + Chế độ giải đấu */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
              {/* Tên hiển thị Chủ phòng */}
              <div className="rounded-2xl bg-[#111c30] border border-slate-800 p-4">
                <label className="block text-[11px] font-extrabold text-slate-400 uppercase tracking-wider mb-2">
                  TÊN HIỂN THỊ CHỦ PHÒNG
                </label>
                <input
                  type="text"
                  value={hostName}
                  onChange={(e) => setHostName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#091120] border border-slate-700 focus:border-cyan-400 focus:outline-none text-white font-bold text-sm"
                />
                <label className="mt-3 flex items-center gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={hostJoinsPlay}
                    onChange={(e) => setHostJoinsPlay(e.target.checked)}
                    className="w-4 h-4 accent-emerald-500 rounded"
                  />
                  <span className="text-xs font-bold text-emerald-400">
                    Chủ phòng cùng tham gia thi đấu
                  </span>
                </label>
              </div>

              {/* Chế độ giải đấu */}
              <div className="rounded-2xl bg-[#111c30] border border-slate-800 p-4">
                <label className="block text-[11px] font-extrabold text-slate-400 uppercase tracking-wider mb-2">
                  CHẾ ĐỘ GIẢI ĐẤU
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => { sfx.click(); setTournamentMode('elimination'); }}
                    className={`text-left p-3 rounded-xl border transition-all ${
                      tournamentMode === 'elimination'
                        ? 'bg-amber-500/15 border-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.2)]'
                        : 'bg-[#091120] border-slate-700/80 hover:border-slate-600'
                    }`}
                  >
                    <div className="font-extrabold text-sm text-white">Loại trực tiếp</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">Lấy Top N mỗi vòng</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => { sfx.click(); setTournamentMode('total_time'); }}
                    className={`text-left p-3 rounded-xl border transition-all ${
                      tournamentMode === 'total_time'
                        ? 'bg-amber-500/15 border-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.2)]'
                        : 'bg-[#091120] border-slate-700/80 hover:border-slate-600'
                    }`}
                  >
                    <div className="font-extrabold text-sm text-white">Tổng thời gian</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">Không loại, cộng giờ</div>
                  </button>
                </div>
              </div>
            </div>

            {/* Khung Chọn trò chơi & Thứ tự vòng */}
            <div className="rounded-2xl bg-[#111c30] border border-slate-800 p-4 mb-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <span className="text-xs font-extrabold text-slate-300 uppercase tracking-wider">
                  CHỌN TRÒ CHƠI & THỨ TỰ VÒNG ({roundConfigs.length} VÒNG)
                </span>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => applyQuickRoundCount(n)}
                      className={`w-7 h-7 rounded-lg text-xs font-black transition-all ${
                        roundConfigs.length === n
                          ? 'bg-cyan-400 text-slate-950 shadow'
                          : 'bg-[#091120] text-slate-400 hover:text-white border border-slate-700'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              {/* Các viên thuốc chọn/bỏ trò chơi */}
              <div className="flex flex-wrap gap-2 mb-4">
                {GAME_CATALOG.map((g) => {
                  const active = roundConfigs.some((r) => r.id === g.id);
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => toggleGameInRounds(g)}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${
                        active
                          ? 'bg-emerald-500/15 border-emerald-400 text-emerald-300'
                          : 'bg-[#091120] border-slate-700 text-slate-400 hover:border-slate-500'
                      }`}
                    >
                      {active ? `✓ ${g.title}` : `+ ${g.title}`}
                    </button>
                  );
                })}
              </div>

              {/* Input ẩn để tải ảnh Xếp hình */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />

              {/* Danh sách vòng đã chọn (có thể cuộn) */}
              <div className="space-y-2.5 max-h-[290px] overflow-y-auto pr-1">
                {roundConfigs.map((rc, idx) => (
                  <div
                    key={rc.id}
                    className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-[#091120] border border-slate-800"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="flex flex-col">
                        <button
                          type="button"
                          onClick={() => moveRoundOrder(idx, -1)}
                          disabled={idx === 0}
                          className="text-slate-400 hover:text-cyan-400 disabled:opacity-25"
                        >
                          <ChevronUp className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveRoundOrder(idx, 1)}
                          disabled={idx === roundConfigs.length - 1}
                          className="text-slate-400 hover:text-cyan-400 disabled:opacity-25"
                        >
                          <ChevronDown className="w-4 h-4" />
                        </button>
                      </div>
                      <span className="text-xs font-black text-cyan-400">V{idx + 1}</span>
                      <span className="font-bold text-sm text-white truncate">{rc.title}</span>
                    </div>

                    <div className="flex items-center gap-2 ml-auto">
                      <select
                        value={rc.difficulty}
                        onChange={(e) => updateRoundField(idx, 'difficulty', e.target.value)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#111c30] border border-slate-700 text-xs font-bold text-slate-200 focus:border-cyan-400 focus:outline-none"
                      >
                        <option value="easy">Dễ</option>
                        <option value="medium">Trung bình</option>
                        <option value="hard">Khó</option>
                      </select>

                      <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-[#111c30] border border-slate-700">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <input
                          type="number"
                          min={30}
                          max={600}
                          step={10}
                          value={rc.duration}
                          onChange={(e) =>
                            updateRoundField(idx, 'duration', Math.max(30, Number(e.target.value) || 60))
                          }
                          className="w-12 bg-transparent text-xs font-bold text-white text-center focus:outline-none"
                        />
                        <span className="text-[11px] text-slate-400">s</span>
                      </div>

                      {rc.id === 'jigsaw' && (
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                            rc.customImage
                              ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                              : 'bg-cyan-500/10 border-cyan-500/50 text-cyan-300 hover:bg-cyan-500/20'
                          }`}
                        >
                          <Upload className="w-3.5 h-3.5" />
                          {rc.customImage ? 'Đã tải ảnh' : 'Tải ảnh'}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Nút tạo phòng lớn màu xanh ngọc nổi bật */}
            <button
              type="button"
              onClick={handleCreateRoom}
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 hover:brightness-110 active:scale-[0.99] text-slate-950 font-black text-base tracking-wide shadow-[0_0_25px_rgba(20,184,166,0.35)] transition-all"
            >
              TẠO PHÒNG HUYNH ĐỆ TRANH TÀI
            </button>
          </div>
        </main>
      )}

      {/* ==================================================================== */}
      {/* VIEW 3: SẢNH CHỜ PHÒNG ĐẤU ONLINE (LOBBY)                            */}
      {/* ==================================================================== */}
      {view === 'lobby' && (
        <main className="flex-1 flex flex-col items-center justify-center p-4">
          <div className="w-full max-w-xl rounded-3xl bg-[#0a1324] border border-cyan-500/30 p-6 text-center shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <span className="px-3 py-1 rounded-full bg-cyan-500/15 text-cyan-300 text-xs font-extrabold border border-cyan-500/30">
                {roomData?.mode === 'elimination' ? 'Loại trực tiếp' : 'Tổng thời gian'}
              </span>
              <button
                type="button"
                onClick={handleLeaveRoom}
                className="flex items-center gap-1 px-3 py-1 rounded-full bg-rose-500/15 text-rose-300 text-xs font-bold border border-rose-500/30 hover:bg-rose-500/25"
              >
                <LogOut className="w-3.5 h-3.5" /> Thoát phòng
              </button>
            </div>

            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">MÃ PIN PHÒNG</p>
            <div className="text-4xl sm:text-5xl font-black tracking-[0.25em] text-cyan-400 my-2">
              {roomPin}
            </div>

            <div className="flex justify-center mb-5">
              <button
                type="button"
                onClick={copyInviteLink}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold border border-slate-700"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Đã copy link mời!' : 'Copy Link Mời Bạn Bè'}
              </button>
            </div>

            <div className="rounded-2xl bg-[#111c30] border border-slate-800 p-4 mb-5">
              <div className="flex items-center justify-between text-xs font-extrabold text-slate-400 mb-3">
                <span className="flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-cyan-400" /> Người chơi ({players.length})
                </span>
                <span>{roomData?.rounds?.length || 0} vòng thi đấu</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {players.map((p) => {
                  const av = AVATARS.find((a) => a.id === p.avatar) || AVATARS[0];
                  return (
                    <div
                      key={p.id}
                      className="flex items-center gap-2 bg-[#091120] px-3 py-2 rounded-xl border border-slate-800"
                    >
                      <span className="text-xl">{av.emoji}</span>
                      <span className="text-xs font-bold text-slate-200 truncate">{p.name}</span>
                      {p.isHost && <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                    </div>
                  );
                })}
              </div>
            </div>

            {isHost ? (
              <button
                type="button"
                onClick={async () => {
                  sfx.win();
                  await updateDoc(getRoomDocRef(roomPin), { status: 'playing', currentRoundIndex: 0 });
                }}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 font-black text-base shadow-lg flex items-center justify-center gap-2"
              >
                <Play className="w-5 h-5" /> BẮT ĐẦU GIẢI ĐẤU
              </button>
            ) : (
              <p className="text-xs font-bold text-cyan-300 animate-pulse">
                Đang chờ Chủ phòng bắt đầu trận đấu...
              </p>
            )}
          </div>
        </main>
      )}

      {/* ==================================================================== */}
      {/* VIEW 4: MÀN HÌNH THI ĐẤU TRỰC TUYẾN (PLAYING)                        */}
      {/* ==================================================================== */}
      {view === 'playing' && activeRoundCfg && (
        <main className="flex-1 flex flex-col items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-3xl bg-[#0a1324] border border-slate-800 p-5 sm:p-6 shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-5 border-b border-slate-800">
              <div>
                <span className="text-[11px] font-extrabold text-cyan-400 uppercase">
                  Vòng {currentRoundIdx + 1}/{roomData?.rounds?.length || 1} • Độ khó: {DIFF_LABELS[activeRoundCfg.difficulty]}
                </span>
                <h2 className="text-lg sm:text-xl font-black text-white">{activeRoundCfg.title}</h2>
              </div>

              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-amber-400 font-black text-sm">
                  <Clock className="w-4 h-4" /> {formatSeconds(timeLeft)}
                </span>
                {isHost && (
                  <button
                    type="button"
                    onClick={handleNextRound}
                    className="px-3 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs"
                  >
                    Vòng tiếp →
                  </button>
                )}
              </div>
            </div>

            {!roundDone ? (
              renderGameBoard(activeRoundCfg, handleCompleteOnlineRound)
            ) : (
              <div className="py-10 text-center">
                <Trophy className="w-14 h-14 text-amber-400 mx-auto mb-3" />
                <h3 className="text-xl font-black text-white">Đã hoàn thành vòng {currentRoundIdx + 1}!</h3>
                <p className="text-sm text-emerald-400 font-bold mt-1">
                  Thời gian vòng này: {formatSeconds(elapsedInRound)}
                </p>
                <p className="text-xs text-slate-400 mt-3">
                  {isHost
                    ? 'Bấm "Vòng tiếp →" ở góc trên để chuyển sang vòng kế tiếp.'
                    : 'Đang chờ Chủ phòng chuyển vòng tiếp theo...'}
                </p>
              </div>
            )}
          </div>
        </main>
      )}

      {/* ==================================================================== */}
      {/* VIEW 5: BẢNG VÀNG KẾT QUẢ CHUNG CUỘC (RESULTS)                       */}
      {/* ==================================================================== */}
      {view === 'results' && (
        <main className="flex-1 flex flex-col items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-3xl bg-[#0a1324] border border-amber-500/30 p-6 text-center shadow-2xl">
            <Trophy className="w-14 h-14 text-amber-400 mx-auto mb-2" />
            <h2 className="text-2xl font-black text-white">BẢNG VÀNG CHUNG CUỘC</h2>
            <p className="text-xs text-slate-400 mb-5">Phòng {roomPin}</p>

            <div className="space-y-2.5 mb-6">
              {players.map((p, idx) => {
                const av = AVATARS.find((a) => a.id === p.avatar) || AVATARS[0];
                return (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between px-4 py-3 rounded-2xl border ${
                      idx === 0
                        ? 'bg-amber-500/15 border-amber-400'
                        : 'bg-[#111c30] border-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-6 text-sm font-black text-amber-400">#{idx + 1}</span>
                      <span className="text-2xl">{av.emoji}</span>
                      <div className="text-left">
                        <div className="font-extrabold text-sm text-white">{p.name}</div>
                        <div className="text-[11px] text-slate-400">
                          Qua {p.roundsCompleted || 0} vòng
                        </div>
                      </div>
                    </div>
                    <span className="font-black text-cyan-400 text-sm">
                      {formatSeconds(p.totalTime || 0)}
                    </span>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleLeaveRoom}
              className="w-full py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-sm border border-slate-700"
            >
              Về màn hình chính
            </button>
          </div>
        </main>
      )}

      {/* ==================================================================== */}
      {/* VIEW 6: CHẾ ĐỘ LUYỆN TẬP NHANH (TEST TỪNG GAME)                      */}
      {/* ==================================================================== */}
      {view === 'practice' && practiceConfig && (
        <main className="flex-1 flex flex-col items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-3xl bg-[#0a1324] border border-slate-800 p-5 sm:p-6 shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-5 border-b border-slate-800">
              <div>
                <span className="text-[11px] font-extrabold text-emerald-400 uppercase flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" /> Chế độ Luyện tập
                </span>
                <h2 className="text-lg sm:text-xl font-black text-white">{practiceConfig.title}</h2>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={practiceConfig.difficulty}
                  onChange={(e) => {
                    setPracticeConfig((p) => ({ ...p, difficulty: e.target.value }));
                    setPracticeDone(false);
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-[#111c30] border border-slate-700 text-xs font-bold text-slate-200"
                >
                  <option value="easy">Dễ</option>
                  <option value="medium">Trung bình</option>
                  <option value="hard">Khó</option>
                </select>
                <button
                  type="button"
                  onClick={() => { sfx.click(); setView('home'); }}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold"
                >
                  Quay lại
                </button>
              </div>
            </div>

            {!practiceDone ? (
              renderGameBoard(practiceConfig, () => setPracticeDone(true))
            ) : (
              <div className="py-10 text-center">
                <Trophy className="w-14 h-14 text-amber-400 mx-auto mb-2" />
                <h3 className="text-2xl font-black text-white">CHIẾN THẮNG!</h3>
                <div className="flex justify-center gap-3 mt-5">
                  <button
                    type="button"
                    onClick={() => setPracticeDone(false)}
                    className="px-5 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-black text-sm"
                  >
                    Chơi lại
                  </button>
                  <button
                    type="button"
                    onClick={() => setView('home')}
                    className="px-5 py-2.5 rounded-xl bg-slate-800 text-white font-bold text-sm"
                  >
                    Chọn trò khác
                  </button>
                </div>
              </div>
            )}
          </div>
        </main>
      )}

      {/* ==================================================================== */}
      {/* MODAL NHẬP MẬT KHẨU CỔNG QUẢN TRỊ (BẤM 5 LẦN LOGO LINH VẬT)          */}
      {/* ==================================================================== */}
      {showHostAuth && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-[#0a1324] border border-cyan-500/40 p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2 font-black text-white">
                <Lock className="w-5 h-5 text-amber-400" /> Mở khóa Cổng Quản Trị
              </div>
              <button
                type="button"
                onClick={() => setShowHostAuth(false)}
                className="p-1 rounded-full hover:bg-slate-800 text-slate-400"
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
                className="w-full px-4 py-3 rounded-xl bg-[#111c30] border border-slate-700 focus:border-cyan-400 focus:outline-none text-white font-bold"
              />
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 font-black"
              >
                Vào Cổng Quản Trị
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
