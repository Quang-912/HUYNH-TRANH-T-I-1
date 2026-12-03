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
  Eye,
  Sparkles,
  Home,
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
  slide() { this._tone(260, 'triangle', 0.07, 0.09, 0, 350); }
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
  { id: 'unblock', title: 'Tìm Lối Thoát', defaultDiff: 'medium', defaultDuration: 180 },
  { id: 'pokemon_link', title: 'Nối Hình Pokémon', defaultDiff: 'easy', defaultDuration: 240 },
  { id: 'battleship', title: 'Hải Chiến 1v1', defaultDiff: 'medium', defaultDuration: 180 },
];

const DIFF_LABELS = { easy: 'Dễ', medium: 'Trung bình', hard: 'Khó' };

// Kho ảnh mặc định đa dạng cho Xếp hình ghép mảnh để mỗi phòng mới luôn đổi đề khác phòng trước
const PUZZLE_PRESET_IMAGES = [
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0284c7"/>
          <stop offset="58%" stop-color="#38bdf8"/>
          <stop offset="100%" stop-color="#fde68a"/>
        </linearGradient>
      </defs>
      <rect width="400" height="400" fill="url(#sky)"/>
      <circle cx="315" cy="82" r="42" fill="#fde047"/>
      <path d="M0 280 L105 150 L210 265 L315 165 L400 255 L400 400 L0 400 Z" fill="#0f766e"/>
      <path d="M0 318 Q110 262 220 318 T400 308 L400 400 L0 400 Z" fill="#10b981"/>
      <rect x="150" y="230" width="100" height="84" rx="8" fill="#fef3c7"/>
      <polygon points="135,235 200,178 265,235" fill="#ef4444"/>
      <rect x="184" y="274" width="32" height="40" rx="4" fill="#78350f"/>
      <circle cx="82" cy="95" r="24" fill="#ffffff" opacity="0.92"/>
      <circle cx="108" cy="95" r="28" fill="#ffffff" opacity="0.92"/>
      <circle cx="134" cy="98" r="20" fill="#ffffff" opacity="0.92"/>
      <text x="200" y="372" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="22" fill="#ffffff">HUYNH DE TRANH TAI #1</text>
    </svg>`
  )}`,
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">
      <defs>
        <linearGradient id="sunset" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#312e81"/>
          <stop offset="50%" stop-color="#be185d"/>
          <stop offset="100%" stop-color="#fb923c"/>
        </linearGradient>
      </defs>
      <rect width="400" height="400" fill="url(#sunset)"/>
      <circle cx="200" cy="185" r="78" fill="#fde047" opacity="0.9"/>
      <polygon points="0,330 95,190 190,330" fill="#1e1b4b"/>
      <polygon points="140,330 250,165 360,330" fill="#0f172a"/>
      <polygon points="255,330 340,210 425,330" fill="#1e293b"/>
      <rect x="0" y="325" width="400" height="75" fill="#090d16"/>
      <circle cx="70" cy="70" r="3" fill="#fff"/>
      <circle cx="135" cy="52" r="2.5" fill="#fef08a"/>
      <circle cx="330" cy="65" r="3" fill="#fff"/>
      <text x="200" y="372" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="22" fill="#fde047">ĐỈNH CAO HUYNH ĐỆ #2</text>
    </svg>`
  )}`,
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">
      <defs>
        <linearGradient id="cyber" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#042f2e"/>
          <stop offset="60%" stop-color="#0f766e"/>
          <stop offset="100%" stop-color="#14b8a6"/>
        </linearGradient>
      </defs>
      <rect width="400" height="400" fill="url(#cyber)"/>
      <circle cx="200" cy="190" r="105" fill="none" stroke="#5eead4" stroke-width="6" stroke-dasharray="18 10"/>
      <circle cx="200" cy="190" r="72" fill="#134e4a" stroke="#2dd4bf" stroke-width="4"/>
      <polygon points="200,122 255,220 145,220" fill="#fde047"/>
      <circle cx="200" cy="188" r="18" fill="#0f172a"/>
      <text x="200" y="372" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="22" fill="#ffffff">ĐẤU TRƯỜNG BÍ ẨN #3</text>
    </svg>`
  )}`,
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">
      <defs>
        <linearGradient id="royal" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#4c1d95"/>
          <stop offset="55%" stop-color="#7e22ce"/>
          <stop offset="100%" stop-color="#f59e0b"/>
        </linearGradient>
      </defs>
      <rect width="400" height="400" fill="url(#royal)"/>
      <polygon points="105,250 125,135 170,195 200,115 230,195 275,135 295,250" fill="#fbbf24" stroke="#fef08a" stroke-width="4"/>
      <rect x="105" y="250" width="190" height="32" rx="8" fill="#f59e0b"/>
      <circle cx="200" cy="266" r="7" fill="#ef4444"/>
      <circle cx="150" cy="266" r="6" fill="#38bdf8"/>
      <circle cx="250" cy="266" r="6" fill="#34d399"/>
      <text x="200" y="372" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="22" fill="#ffffff">VƯƠNG MIỆN CHIẾN THẮNG #4</text>
    </svg>`
  )}`,
];

const DEFAULT_PUZZLE_IMAGE = PUZZLE_PRESET_IMAGES[0];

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

// Hàm nén ảnh tải lên để chạy mượt và lưu gọn trong Firestore
function compressUploadedImage(file, onDone) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const maxDim = 480;
      const scale = Math.min(maxDim / img.width, maxDim / img.height, 1);
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      onDone(canvas.toDataURL('image/jpeg', 0.78));
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
}

// Tạo seed khác nhau cho mỗi phòng mới để đổi đề toàn bộ trò chơi so với phòng trước
function generateRoomPuzzleSeed(excludeSeed = null) {
  let nextSeed = Math.floor(100000 + Math.random() * 900000);
  if (excludeSeed !== null && nextSeed === excludeSeed) {
    nextSeed = (nextSeed + 7919) % 999999 + 1;
  }
  return nextSeed;
}

// ============================================================================
// 4. TRÒ 1: XẾP HÌNH GHÉP MẢNH (HOÁN ĐỔI ĐỦ MẢNH ẢNH TẢI LÊN — KHÔNG KHUYẾT Ô)
// ============================================================================
function createShuffledJigsaw(total, puzzleSeed = null) {
  const arr = Array.from({ length: total }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  // Đảm bảo không bị xếp đúng sẵn ngay từ đầu
  if (arr.every((v, i) => v === i) && total > 1) {
    [arr[0], arr[1]] = [arr[1], arr[0]];
  }
  // Nếu có seed mới và lỡ trùng chuỗi cũ thì đảo thêm lần nữa
  if (puzzleSeed !== null && total > 2 && arr[0] === puzzleSeed % total) {
    [arr[0], arr[arr.length - 1]] = [arr[arr.length - 1], arr[0]];
  }
  return arr;
}

function JigsawGame({
  difficulty = 'easy',
  customImage,
  puzzleSeed = 0,
  onComplete,
  allowLocalUpload = false,
  onLocalImageChange,
}) {
  const size = difficulty === 'easy' ? 3 : difficulty === 'medium' ? 4 : 5;
  const total = size * size;
  const imgSrc =
    customImage || PUZZLE_PRESET_IMAGES[Math.abs(Number(puzzleSeed) || 0) % PUZZLE_PRESET_IMAGES.length];

  const [pieces, setPieces] = useState(() => createShuffledJigsaw(total, puzzleSeed));
  const [selectedIdx, setSelectedIdx] = useState(null);
  const [moves, setMoves] = useState(0);
  const [showNumbers, setShowNumbers] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [solved, setSolved] = useState(false);
  const localUploadRef = useRef(null);

  useEffect(() => {
    setPieces(createShuffledJigsaw(total, puzzleSeed));
    setSelectedIdx(null);
    setMoves(0);
    setSolved(false);
  }, [total, puzzleSeed, customImage]);

  const correctCount = useMemo(
    () => pieces.filter((val, idx) => val === idx).length,
    [pieces]
  );

  const handlePieceClick = (idx) => {
    if (solved) return;
    if (selectedIdx === null) {
      sfx.click();
      setSelectedIdx(idx);
      return;
    }
    if (selectedIdx === idx) {
      setSelectedIdx(null);
      return;
    }

    sfx.slide();
    const next = [...pieces];
    [next[selectedIdx], next[idx]] = [next[idx], next[selectedIdx]];
    setPieces(next);
    setSelectedIdx(null);
    setMoves((m) => m + 1);

    if (next.every((val, i) => val === i)) {
      setSolved(true);
      sfx.win();
      onComplete?.();
    }
  };

  return (
    <div className="flex flex-col items-center w-full max-w-md mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-2 w-full mb-3">
        <span className="text-xs font-bold px-3 py-1 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
          Đúng: {correctCount}/{total} mảnh • Đổi: {moves}
        </span>
        <div className="flex flex-wrap gap-1.5">
          {allowLocalUpload && (
            <>
              <input
                ref={localUploadRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  compressUploadedImage(f, (dataUrl) => {
                    onLocalImageChange?.(dataUrl);
                    setPieces(createShuffledJigsaw(total, Date.now()));
                    setSelectedIdx(null);
                    setMoves(0);
                    setSolved(false);
                  });
                }}
              />
              <button
                type="button"
                onClick={() => localUploadRef.current?.click()}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 text-xs font-bold border border-emerald-500/40"
              >
                <Upload className="w-3.5 h-3.5" /> Tải ảnh
              </button>
            </>
          )}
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

      <p className="text-[11px] text-slate-400 mb-2">
        Chạm vào 2 mảnh ảnh bất kỳ để hoán đổi vị trí cho nhau
      </p>

      {showPreview ? (
        <div className="w-full max-w-[350px] aspect-square rounded-2xl overflow-hidden border-2 border-cyan-400 shadow-lg">
          <img src={imgSrc} alt="Ảnh gốc" className="w-full h-full object-cover" />
        </div>
      ) : (
        <div
          className="grid gap-1 w-full max-w-[350px] aspect-square bg-slate-950 p-2 rounded-2xl border-2 border-slate-700 shadow-xl"
          style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
        >
          {pieces.map((origIdx, idx) => {
            const origRow = Math.floor(origIdx / size);
            const origCol = origIdx % size;
            const posX = size > 1 ? (origCol / (size - 1)) * 100 : 0;
            const posY = size > 1 ? (origRow / (size - 1)) * 100 : 0;
            const isSelected = selectedIdx === idx;
            const isRightSpot = origIdx === idx;

            return (
              <button
                key={idx}
                type="button"
                onClick={() => handlePieceClick(idx)}
                className={`relative rounded-md overflow-hidden transition-all duration-100 ${
                  isSelected
                    ? 'ring-3 ring-amber-400 scale-95 z-10 shadow-[0_0_14px_rgba(251,191,36,0.75)]'
                    : isRightSpot
                    ? 'ring-2 ring-emerald-400/80'
                    : 'ring-1 ring-slate-600/80 hover:ring-cyan-400'
                }`}
                style={{
                  backgroundImage: `url("${imgSrc}")`,
                  backgroundSize: `${size * 100}% ${size * 100}%`,
                  backgroundPosition: `${posX}% ${posY}%`,
                }}
              >
                {showNumbers && (
                  <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-slate-950/75 text-white text-[10px] font-black">
                    {origIdx + 1}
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
// 5. TRÒ 2: LẬT THẺ TRÍ NHỚ (TĂNG ĐỘ NHẠY PHẢN HỒI NGAY LẬP TỨC)
// ============================================================================
const MEMORY_ICONS = ['🐉', '🦊', '🦁', '🐼', '🐯', '🦄', '🐙', '🦅', '🐺', '🦋', '🐢', '🐬'];

function generateMemoryDeck(pairCount, puzzleSeed = 0) {
  const offset = Math.abs(Number(puzzleSeed) || 0) % MEMORY_ICONS.length;
  const rotated = [...MEMORY_ICONS.slice(offset), ...MEMORY_ICONS.slice(0, offset)];
  const chosen = rotated.slice(0, pairCount);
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

function MemoryGame({ difficulty = 'medium', puzzleSeed = 0, onComplete }) {
  const pairCount = difficulty === 'easy' ? 6 : difficulty === 'medium' ? 8 : 10;
  const cols = difficulty === 'hard' ? 5 : 4;

  const [cards, setCards] = useState(() => generateMemoryDeck(pairCount, puzzleSeed));
  const [flipped, setFlipped] = useState([]);
  const [mismatchPair, setMismatchPair] = useState([]);
  const [moves, setMoves] = useState(0);
  const mismatchTimerRef = useRef(null);

  useEffect(() => {
    if (mismatchTimerRef.current) clearTimeout(mismatchTimerRef.current);
    setCards(generateMemoryDeck(pairCount, puzzleSeed));
    setFlipped([]);
    setMismatchPair([]);
    setMoves(0);
  }, [pairCount, puzzleSeed]);

  useEffect(() => {
    return () => {
      if (mismatchTimerRef.current) clearTimeout(mismatchTimerRef.current);
    };
  }, []);

  // Tăng độ nhạy: không khóa bàn chơi khi lật thẻ mới; nếu đang hiển thị cặp lệch và bấm thẻ khác thì lật ngay lập tức
  const handleFlip = (idx) => {
    if (cards[idx]?.matched || flipped.includes(idx)) return;

    sfx.click();

    let activeFlipped = flipped;
    if (flipped.length === 2) {
      if (mismatchTimerRef.current) clearTimeout(mismatchTimerRef.current);
      setMismatchPair([]);
      activeFlipped = [];
    }

    const nextFlipped = [...activeFlipped, idx];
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
        setMismatchPair([]);
        if (nextCards.every((c) => c.matched)) {
          sfx.win();
          onComplete?.();
        }
      } else {
        sfx.wrong();
        setMismatchPair([a, b]);
        mismatchTimerRef.current = setTimeout(() => {
          setFlipped((prev) => (prev.includes(a) && prev.includes(b) ? [] : prev));
          setMismatchPair([]);
        }, 360);
      }
    }
  };

  const matchedPairs = cards.filter((c) => c.matched).length / 2;

  return (
    <div className="flex flex-col items-center w-full max-w-md mx-auto">
      <div className="flex items-center justify-between w-full mb-3">
        <span className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
          Đã ghép: {matchedPairs}/{pairCount} cặp • Nhạy cao
        </span>
        <span className="text-xs font-bold text-slate-300">Lượt lật: {moves}</span>
      </div>

      <div
        className="grid gap-2 w-full bg-slate-950 p-3 rounded-2xl border border-slate-700"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      >
        {cards.map((card, i) => {
          const isOpen = card.matched || flipped.includes(i);
          const isMismatch = mismatchPair.includes(i);
          return (
            <button
              key={card.uid}
              type="button"
              onPointerDown={() => handleFlip(i)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleFlip(i);
                }
              }}
              className={`aspect-square rounded-xl flex items-center justify-center text-2xl sm:text-3xl font-bold transition-transform duration-75 touch-manipulation select-none ${
                card.matched
                  ? 'bg-emerald-500/25 border-2 border-emerald-400 scale-95'
                  : isMismatch
                  ? 'bg-rose-500/25 border-2 border-rose-400 scale-100'
                  : isOpen
                  ? 'bg-white border-2 border-cyan-400 scale-105 shadow-lg'
                  : 'bg-gradient-to-br from-slate-800 to-slate-900 border-2 border-slate-700 hover:border-cyan-500/60 active:scale-90 text-cyan-400/50'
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
// 6. TRÒ 3: ĐỔ ỐNG MÀU (WATER SORT PUZZLE)
// ============================================================================
const TUBE_COLORS = {
  R: 'bg-gradient-to-t from-red-600 to-rose-400',
  B: 'bg-gradient-to-t from-blue-600 to-sky-400',
  G: 'bg-gradient-to-t from-emerald-600 to-lime-400',
  Y: 'bg-gradient-to-t from-amber-500 to-yellow-300',
  P: 'bg-gradient-to-t from-purple-600 to-fuchsia-400',
  C: 'bg-gradient-to-t from-cyan-600 to-teal-300',
};

function generateWaterTubes(difficulty, puzzleSeed = 0) {
  const colorCount = difficulty === 'easy' ? 4 : difficulty === 'medium' ? 5 : 6;
  const allKeys = Object.keys(TUBE_COLORS);
  const shift = Math.abs(Number(puzzleSeed) || 0) % allKeys.length;
  const rotatedKeys = [...allKeys.slice(shift), ...allKeys.slice(0, shift)];
  const keys = rotatedKeys.slice(0, colorCount);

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

function WaterSortGame({ difficulty = 'easy', puzzleSeed = 0, onComplete }) {
  const [tubes, setTubes] = useState(() => generateWaterTubes(difficulty, puzzleSeed));
  const [history, setHistory] = useState([]);
  const [selected, setSelected] = useState(null);
  const [moves, setMoves] = useState(0);
  const [solved, setSolved] = useState(false);

  useEffect(() => {
    setTubes(generateWaterTubes(difficulty, puzzleSeed));
    setHistory([]);
    setSelected(null);
    setMoves(0);
    setSolved(false);
  }, [difficulty, puzzleSeed]);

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
              setTubes(generateWaterTubes(difficulty, Date.now()));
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
// 7. TRÒ 4: TÌM LỐI THOÁT BẰNG CÁCH TRƯỢT CÁC THANH (VẬT CẦN THOÁT PHONG CÁCH MỚI)
// ============================================================================
const UNBLOCK_LEVEL_VARIANTS = {
  easy: [
    [
      { id: 'target', r: 2, c: 1, len: 2, dir: 'h', isTarget: true },
      { id: 'b1', r: 1, c: 3, len: 3, dir: 'v' },
      { id: 'b2', r: 4, c: 2, len: 3, dir: 'h' },
      { id: 'b3', r: 0, c: 0, len: 2, dir: 'v' },
      { id: 'b4', r: 0, c: 2, len: 2, dir: 'h' },
      { id: 'b5', r: 3, c: 5, len: 2, dir: 'v' },
    ],
    [
      { id: 'target', r: 2, c: 0, len: 2, dir: 'h', isTarget: true },
      { id: 'b1', r: 0, c: 2, len: 2, dir: 'v' },
      { id: 'b2', r: 2, c: 2, len: 2, dir: 'v' },
      { id: 'b3', r: 1, c: 4, len: 3, dir: 'v' },
      { id: 'b4', r: 4, c: 1, len: 3, dir: 'h' },
      { id: 'b5', r: 0, c: 4, len: 2, dir: 'h' },
    ],
  ],
  medium: [
    [
      { id: 'target', r: 2, c: 0, len: 2, dir: 'h', isTarget: true },
      { id: 'b1', r: 0, c: 2, len: 3, dir: 'v' },
      { id: 'b2', r: 3, c: 1, len: 2, dir: 'h' },
      { id: 'b3', r: 3, c: 0, len: 2, dir: 'v' },
      { id: 'b4', r: 1, c: 4, len: 2, dir: 'v' },
      { id: 'b5', r: 0, c: 3, len: 2, dir: 'h' },
      { id: 'b6', r: 5, c: 2, len: 3, dir: 'h' },
      { id: 'b7', r: 4, c: 5, len: 2, dir: 'v' },
    ],
    [
      { id: 'target', r: 2, c: 1, len: 2, dir: 'h', isTarget: true },
      { id: 'b1', r: 0, c: 0, len: 3, dir: 'v' },
      { id: 'b2', r: 0, c: 1, len: 2, dir: 'h' },
      { id: 'b3', r: 1, c: 3, len: 3, dir: 'v' },
      { id: 'b4', r: 3, c: 0, len: 2, dir: 'h' },
      { id: 'b5', r: 4, c: 2, len: 2, dir: 'h' },
      { id: 'b6', r: 2, c: 5, len: 2, dir: 'v' },
    ],
  ],
  hard: [
    [
      { id: 'target', r: 2, c: 1, len: 2, dir: 'h', isTarget: true },
      { id: 'b1', r: 1, c: 0, len: 3, dir: 'v' },
      { id: 'b2', r: 0, c: 1, len: 2, dir: 'h' },
      { id: 'b3', r: 0, c: 3, len: 3, dir: 'v' },
      { id: 'b4', r: 1, c: 5, len: 2, dir: 'v' },
      { id: 'b5', r: 3, c: 2, len: 2, dir: 'h' },
      { id: 'b6', r: 3, c: 4, len: 2, dir: 'v' },
      { id: 'b7', r: 5, c: 2, len: 3, dir: 'h' },
      { id: 'b8', r: 4, c: 0, len: 2, dir: 'h' },
      { id: 'b9', r: 0, c: 4, len: 2, dir: 'h' },
    ],
    [
      { id: 'target', r: 2, c: 0, len: 2, dir: 'h', isTarget: true },
      { id: 'b1', r: 0, c: 2, len: 3, dir: 'v' },
      { id: 'b2', r: 1, c: 3, len: 2, dir: 'h' },
      { id: 'b3', r: 2, c: 3, len: 2, dir: 'v' },
      { id: 'b4', r: 3, c: 1, len: 2, dir: 'h' },
      { id: 'b5', r: 4, c: 0, len: 2, dir: 'v' },
      { id: 'b6', r: 4, c: 2, len: 2, dir: 'h' },
      { id: 'b7', r: 1, c: 5, len: 3, dir: 'v' },
      { id: 'b8', r: 5, c: 3, len: 3, dir: 'h' },
    ],
  ],
};

// Ảnh phong cách mới cho vật cần thoát (Siêu xe / Phi thuyền / Chiến xa neon)
const ESCAPE_VEHICLE_ART = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 120">
    <defs>
      <linearGradient id="hull" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#ffedd5"/>
        <stop offset="35%" stop-color="#fb7185"/>
        <stop offset="100%" stop-color="#be123c"/>
      </linearGradient>
      <linearGradient id="glass" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#67e8f9"/>
        <stop offset="100%" stop-color="#0284c7"/>
      </linearGradient>
    </defs>
    <path d="M18 32 L185 24 L226 52 L226 68 L185 96 L18 88 L8 60 Z" fill="url(#hull)" stroke="#fde047" stroke-width="4"/>
    <path d="M56 38 L156 34 L176 60 L156 86 L56 82 L44 60 Z" fill="url(#glass)" stroke="#fef08a" stroke-width="2.5"/>
    <path d="M68 46 L142 43 L152 54 L66 56 Z" fill="#ffffff" opacity="0.45"/>
    <polygon points="204,40 222,52 204,58" fill="#fef08a"/>
    <polygon points="204,62 222,68 204,80" fill="#fef08a"/>
    <circle cx="95" cy="60" r="10" fill="none" stroke="#fde047" stroke-width="2.5" stroke-dasharray="4 3"/>
    <circle cx="95" cy="60" r="4" fill="#fde047"/>
  </svg>`
)}`;

function UnblockSlidingGame({ difficulty = 'medium', puzzleSeed = 0, onComplete }) {
  const initialBlocks = useMemo(() => {
    const variants = UNBLOCK_LEVEL_VARIANTS[difficulty] || UNBLOCK_LEVEL_VARIANTS.medium;
    const chosen = variants[Math.abs(Number(puzzleSeed) || 0) % variants.length];
    return chosen.map((b) => ({ ...b }));
  }, [difficulty, puzzleSeed]);

  const [blocks, setBlocks] = useState(initialBlocks);
  const [history, setHistory] = useState([]);
  const [moves, setMoves] = useState(0);
  const [solved, setSolved] = useState(false);

  const boardRef = useRef(null);
  const dragRef = useRef(null);
  const [dragOffset, setDragOffset] = useState({ id: null, px: 0 });

  useEffect(() => {
    setBlocks(initialBlocks.map((b) => ({ ...b })));
    setHistory([]);
    setMoves(0);
    setSolved(false);
    setDragOffset({ id: null, px: 0 });
  }, [initialBlocks]);

  const getSlideLimits = useCallback((block, allBlocks) => {
    const occ = Array.from({ length: 6 }, () => Array(6).fill(false));
    allBlocks.forEach((b) => {
      if (b.id === block.id) return;
      for (let k = 0; k < b.len; k++) {
        const rr = b.dir === 'v' ? b.r + k : b.r;
        const cc = b.dir === 'h' ? b.c + k : b.c;
        if (rr >= 0 && rr < 6 && cc >= 0 && cc < 6) occ[rr][cc] = true;
      }
    });

    let minDelta = 0;
    let maxDelta = 0;
    if (block.dir === 'h') {
      for (let c = block.c - 1; c >= 0; c--) {
        if (occ[block.r][c]) break;
        minDelta--;
      }
      for (let c = block.c + block.len; c < 6; c++) {
        if (occ[block.r][c]) break;
        maxDelta++;
      }
    } else {
      for (let r = block.r - 1; r >= 0; r--) {
        if (occ[r][block.c]) break;
        minDelta--;
      }
      for (let r = block.r + block.len; r < 6; r++) {
        if (occ[r][block.c]) break;
        maxDelta++;
      }
    }
    return { minDelta, maxDelta };
  }, []);

  const handlePointerDown = (e, block) => {
    if (solved) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const rect = boardRef.current?.getBoundingClientRect();
    const cellSize = rect ? rect.width / 6 : 54;
    const { minDelta, maxDelta } = getSlideLimits(block, blocks);
    dragRef.current = {
      id: block.id,
      dir: block.dir,
      startX: e.clientX,
      startY: e.clientY,
      cellSize,
      minDelta,
      maxDelta,
      currentDelta: 0,
    };
    setDragOffset({ id: block.id, px: 0 });
  };

  const handlePointerMove = (e) => {
    const d = dragRef.current;
    if (!d) return;
    const rawPx = d.dir === 'h' ? e.clientX - d.startX : e.clientY - d.startY;
    const minPx = d.minDelta * d.cellSize;
    const maxPx = d.maxDelta * d.cellSize;
    const clampedPx = Math.max(minPx, Math.min(maxPx, rawPx));
    d.currentDelta = Math.round(clampedPx / d.cellSize);
    setDragOffset({ id: d.id, px: clampedPx });
  };

  const handlePointerUp = () => {
    const d = dragRef.current;
    if (!d) return;
    const delta = d.currentDelta;
    const blockId = d.id;
    dragRef.current = null;
    setDragOffset({ id: null, px: 0 });

    if (delta !== 0) {
      sfx.slide();
      setHistory((h) => [...h, blocks]);
      const next = blocks.map((b) => {
        if (b.id !== blockId) return b;
        return b.dir === 'h' ? { ...b, c: b.c + delta } : { ...b, r: b.r + delta };
      });
      setBlocks(next);
      setMoves((m) => m + 1);

      const target = next.find((b) => b.isTarget);
      if (target && target.c + target.len >= 6) {
        setSolved(true);
        sfx.win();
        setTimeout(() => onComplete?.(), 260);
      }
    }
  };

  return (
    <div className="flex flex-col items-center w-full max-w-md mx-auto select-none">
      <div className="flex items-center justify-between w-full mb-3">
        <span className="text-xs font-bold px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
          Bước trượt: {moves}
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={history.length === 0 || solved}
            onClick={() => {
              sfx.click();
              setBlocks(history[history.length - 1]);
              setHistory((h) => h.slice(0, -1));
            }}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-xs font-semibold border border-slate-700"
          >
            <Undo2 className="w-3.5 h-3.5" /> Hoàn tác
          </button>
          <button
            type="button"
            onClick={() => {
              sfx.click();
              setBlocks(initialBlocks.map((b) => ({ ...b })));
              setHistory([]);
              setMoves(0);
              setSolved(false);
            }}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Chơi lại
          </button>
        </div>
      </div>

      <p className="text-[11px] text-slate-400 mb-3 text-center">
        Kéo trượt các thanh chắn để đưa <strong className="text-rose-400">Phi Cơ Đỏ</strong> lao qua cổng thoát bên phải!
      </p>

      {/* Khung bảng 6x6 kèm Cửa thoát ở hàng 3 bên phải */}
      <div className="relative p-2.5 bg-slate-900 rounded-2xl border-4 border-cyan-500/40 shadow-2xl">
        <div
          className="absolute -right-3 flex items-center justify-center bg-emerald-400 text-slate-950 font-black text-[10px] px-1 py-2 rounded-r-lg shadow-lg z-20"
          style={{ top: 'calc(10px + 33.333% + 4px)', height: 'calc(16.666% - 8px)' }}
        >
          RA
        </div>

        <div
          ref={boardRef}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="relative w-[300px] h-[300px] sm:w-[348px] sm:h-[348px] bg-slate-950 rounded-xl overflow-hidden touch-none"
        >
          {/* Lưới nền 6x6 */}
          <div className="grid grid-cols-6 grid-rows-6 w-full h-full pointer-events-none">
            {Array.from({ length: 36 }).map((_, i) => (
              <div
                key={i}
                className={`border border-slate-800/60 ${
                  Math.floor(i / 6) === 2 ? 'bg-rose-500/[0.08]' : ''
                }`}
              />
            ))}
          </div>

          {/* Các thanh trượt */}
          {blocks.map((b) => {
            const isDragging = dragOffset.id === b.id;
            const tx = isDragging && b.dir === 'h' ? dragOffset.px : 0;
            const ty = isDragging && b.dir === 'v' ? dragOffset.px : 0;
            const leftPct = (b.c / 6) * 100;
            const topPct = (b.r / 6) * 100;
            const widthPct = ((b.dir === 'h' ? b.len : 1) / 6) * 100;
            const heightPct = ((b.dir === 'v' ? b.len : 1) / 6) * 100;

            return (
              <div
                key={b.id}
                onPointerDown={(e) => handlePointerDown(e, b)}
                style={{
                  left: `${leftPct}%`,
                  top: `${topPct}%`,
                  width: `${widthPct}%`,
                  height: `${heightPct}%`,
                  transform: `translate3d(${tx}px, ${ty}px, 0)`,
                }}
                className={`absolute p-1 ${
                  isDragging ? 'z-30' : 'z-10 transition-all duration-100'
                }`}
              >
                {b.isTarget ? (
                  <div className="relative w-full h-full rounded-xl bg-gradient-to-r from-rose-950 via-rose-900/90 to-amber-950/90 border-2 border-amber-300 flex items-center justify-center overflow-hidden shadow-[0_0_18px_rgba(244,63,94,0.75)] cursor-grab active:cursor-grabbing">
                    <img
                      src={ESCAPE_VEHICLE_ART}
                      alt="Vật cần thoát"
                      draggable={false}
                      className="w-full h-full object-contain px-1 pointer-events-none select-none"
                    />
                  </div>
                ) : (
                  <div
                    className={`w-full h-full rounded-xl border-2 flex items-center justify-center font-black shadow-md cursor-grab active:cursor-grabbing ${
                      b.dir === 'h'
                        ? 'bg-gradient-to-r from-amber-600 to-amber-500 border-amber-300/60 text-amber-950/70'
                        : 'bg-gradient-to-b from-amber-700 to-amber-600 border-amber-400/50 text-amber-950/70'
                    }`}
                  >
                    {b.dir === 'h' ? (
                      <span className="text-xs opacity-60">↔</span>
                    ) : (
                      <span className="text-xs opacity-60">↕</span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 8. TRÒ 5: NỐI HÌNH POKÉMON / PIKACHU (ONET CONNECT <= 3 ĐOẠN + TIA SÉT NỐI)
// ============================================================================
const POKEMON_TILES = [
  { id: 'pikachu', emoji: '⚡', label: 'Pika', bg: 'from-yellow-300 to-amber-400 text-amber-950 border-yellow-200' },
  { id: 'charmander', emoji: '🔥', label: 'Char', bg: 'from-orange-400 to-red-500 text-white border-orange-200' },
  { id: 'squirtle', emoji: '💧', label: 'Squi', bg: 'from-sky-400 to-blue-500 text-white border-sky-200' },
  { id: 'bulbasaur', emoji: '🌿', label: 'Bulb', bg: 'from-emerald-400 to-green-600 text-white border-emerald-200' },
  { id: 'gengar', emoji: '👻', label: 'Geng', bg: 'from-purple-500 to-indigo-600 text-white border-purple-300' },
  { id: 'eevee', emoji: '🦊', label: 'Eeve', bg: 'from-amber-300 to-orange-400 text-amber-950 border-amber-200' },
  { id: 'jiggly', emoji: '🎵', label: 'Jigg', bg: 'from-pink-300 to-rose-400 text-rose-950 border-pink-200' },
  { id: 'snorlax', emoji: '💤', label: 'Snor', bg: 'from-teal-500 to-cyan-700 text-white border-teal-300' },
  { id: 'psyduck', emoji: '🦆', label: 'Psyd', bg: 'from-yellow-200 to-lime-300 text-slate-900 border-yellow-100' },
  { id: 'dragonite', emoji: '🐉', label: 'Drag', bg: 'from-amber-400 to-orange-500 text-white border-amber-200' },
  { id: 'mew', emoji: '🔮', label: 'Mew', bg: 'from-fuchsia-300 to-pink-400 text-fuchsia-950 border-fuchsia-200' },
  { id: 'lapras', emoji: '❄️', label: 'Lapr', bg: 'from-cyan-300 to-sky-500 text-slate-950 border-cyan-100' },
];

function createPikachuGrid(rows, cols, puzzleSeed = 0) {
  const total = rows * cols;
  const pairs = total / 2;
  const shift = Math.abs(Number(puzzleSeed) || 0) % POKEMON_TILES.length;
  const rotatedTiles = [...POKEMON_TILES.slice(shift), ...POKEMON_TILES.slice(0, shift)];

  const pool = [];
  for (let i = 0; i < pairs; i++) {
    const poke = rotatedTiles[i % rotatedTiles.length];
    pool.push(poke, poke);
  }
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const grid = Array.from({ length: rows + 2 }, () => Array(cols + 2).fill(null));
  let idx = 0;
  for (let r = 1; r <= rows; r++) {
    for (let c = 1; c <= cols; c++) {
      grid[r][c] = pool[idx++];
    }
  }
  return grid;
}

function findPikachuPath(grid, r1, c1, r2, c2) {
  if (r1 === r2 && c1 === c2) return null;
  if (!grid[r1][c1] || !grid[r2][c2] || grid[r1][c1].id !== grid[r2][c2].id) return null;

  const R = grid.length;
  const C = grid[0].length;
  const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  const visited = Array.from({ length: R }, () =>
    Array.from({ length: C }, () => Array(4).fill(99))
  );
  const queue = [];

  for (let d = 0; d < 4; d++) {
    visited[r1][c1][d] = 0;
    queue.push({ r: r1, c: c1, d, turns: 0, path: [[r1, c1]] });
  }

  while (queue.length > 0) {
    const cur = queue.shift();
    const nr = cur.r + dirs[cur.d][0];
    const nc = cur.c + dirs[cur.d][1];
    if (nr < 0 || nr >= R || nc < 0 || nc >= C) continue;
    if (nr === r2 && nc === c2) {
      return [...cur.path, [nr, nc]];
    }
    if (grid[nr][nc] !== null) continue;

    for (let nd = 0; nd < 4; nd++) {
      const nt = nd === cur.d ? cur.turns : cur.turns + 1;
      if (nt <= 2 && nt < visited[nr][nc][nd]) {
        visited[nr][nc][nd] = nt;
        queue.push({ r: nr, c: nc, d: nd, turns: nt, path: [...cur.path, [nr, nc]] });
      }
    }
  }
  return null;
}

function PokemonLinkGame({ difficulty = 'easy', puzzleSeed = 0, onComplete }) {
  const rows = difficulty === 'easy' ? 4 : difficulty === 'medium' ? 5 : 6;
  const cols = difficulty === 'easy' ? 6 : difficulty === 'medium' ? 6 : 8;

  const [grid, setGrid] = useState(() => createPikachuGrid(rows, cols, puzzleSeed));
  const [selected, setSelected] = useState(null);
  const [hintPair, setHintPair] = useState([]);
  const [flashPath, setFlashPath] = useState(null);
  const [solved, setSolved] = useState(false);

  useEffect(() => {
    setGrid(createPikachuGrid(rows, cols, puzzleSeed));
    setSelected(null);
    setHintPair([]);
    setFlashPath(null);
    setSolved(false);
  }, [rows, cols, puzzleSeed]);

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

    const path = findPikachuPath(grid, selected.r, selected.c, r, c);
    if (path) {
      sfx.match();
      setFlashPath(path);
      const rA = selected.r;
      const cA = selected.c;
      setSelected(null);
      setHintPair([]);

      setTimeout(() => {
        setFlashPath(null);
        setGrid((prev) => {
          const next = prev.map((row) => [...row]);
          next[rA][cA] = null;
          next[r][c] = null;
          let left = 0;
          for (let i = 1; i <= rows; i++)
            for (let j = 1; j <= cols; j++) if (next[i][j]) left++;
          if (left === 0) {
            setSolved(true);
            sfx.win();
            onComplete?.();
          }
          return next;
        });
      }, 220);
    } else {
      sfx.wrong();
      setSelected({ r, c });
    }
  };

  const handleShuffle = () => {
    sfx.click();
    const tiles = [];
    for (let r = 1; r <= rows; r++)
      for (let c = 1; c <= cols; c++) if (grid[r][c]) tiles.push(grid[r][c]);
    for (let i = tiles.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
    }
    const next = grid.map((row) => [...row]);
    let idx = 0;
    for (let r = 1; r <= rows; r++)
      for (let c = 1; c <= cols; c++) if (next[r][c]) next[r][c] = tiles[idx++];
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
        if (findPikachuPath(grid, cells[i][0], cells[i][1], cells[j][0], cells[j][1])) {
          sfx.click();
          setHintPair([`${cells[i][0]}-${cells[i][1]}`, `${cells[j][0]}-${cells[j][1]}`]);
          return;
        }
      }
    }
    handleShuffle();
  };

  const totalR = rows + 2;
  const totalC = cols + 2;

  return (
    <div className="flex flex-col items-center w-full max-w-lg mx-auto">
      <div className="flex items-center justify-between w-full mb-3">
        <span className="text-xs font-bold px-3 py-1 rounded-full bg-yellow-400/20 text-yellow-300 border border-yellow-400/30">
          ⚡ Còn lại: {remaining / 2} cặp Pikachu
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

      <div className="relative w-full bg-slate-950 p-2 rounded-2xl border-2 border-slate-700">
        <div
          className="grid gap-1"
          style={{ gridTemplateColumns: `repeat(${totalC}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: totalR }).map((_, r) =>
            Array.from({ length: totalC }).map((__, c) => {
              const isBorder = r === 0 || r === totalR - 1 || c === 0 || c === totalC - 1;
              const tile = grid[r][c];
              if (isBorder || !tile) {
                return <div key={`${r}-${c}`} className="aspect-square" />;
              }
              const isSel = selected?.r === r && selected?.c === c;
              const isHint = hintPair.includes(`${r}-${c}`);
              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  onClick={() => handlePick(r, c)}
                  className={`aspect-square rounded-lg bg-gradient-to-br ${tile.bg} border-2 flex flex-col items-center justify-center transition-all active:scale-90 ${
                    isSel
                      ? 'ring-3 ring-white scale-105 shadow-[0_0_15px_rgba(255,255,255,0.8)] z-10'
                      : isHint
                      ? 'ring-3 ring-emerald-400 animate-bounce'
                      : 'hover:brightness-110'
                  }`}
                >
                  <span className="text-lg sm:text-xl leading-none">{tile.emoji}</span>
                  <span className="text-[8px] font-black uppercase tracking-tighter opacity-85 mt-0.5">
                    {tile.label}
                  </span>
                </button>
              );
            })
          )}
        </div>

        {flashPath && (
          <svg
            className="absolute inset-0 w-full h-full pointer-events-none z-20 p-2"
            viewBox={`0 0 ${totalC * 100} ${totalR * 100}`}
            preserveAspectRatio="none"
          >
            <polyline
              points={flashPath.map(([r, c]) => `${c * 100 + 50},${r * 100 + 50}`).join(' ')}
              fill="none"
              stroke="#fde047"
              strokeWidth="14"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// 9. TRÒ 6: HẢI CHIẾN 1v1 (BATTLESHIP 7x7)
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

function BattleshipGame({ difficulty = 'medium', puzzleSeed = 0, onComplete }) {
  const [{ grid, ships }, setFleet] = useState(() => generateFleet7x7(difficulty));
  const [shots, setShots] = useState({});
  const [radarLeft, setRadarLeft] = useState(1);
  const [radarMode, setRadarMode] = useState(false);
  const [radarHints, setRadarHints] = useState([]);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    setFleet(generateFleet7x7(difficulty));
    setShots({});
    setRadarLeft(1);
    setRadarMode(false);
    setRadarHints([]);
    setFinished(false);
  }, [difficulty, puzzleSeed]);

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
  const [authTab, setAuthTab] = useState('quick');
  const [playerName, setPlayerName] = useState('Huynh Đệ 01');
  const [selectedAvatar, setSelectedAvatar] = useState(AVATARS[0].id);

  // Cổng Quản Trị (Host) — Đúng giao diện nền tối gốc
  const [logoClicks, setLogoClicks] = useState(0);
  const [showHostAuth, setShowHostAuth] = useState(false);
  const [hostPassword, setHostPassword] = useState('');
  const [hostName, setHostName] = useState('Huynh Đệ 01');
  const [hostJoinsPlay, setHostJoinsPlay] = useState(true);
  const [tournamentMode, setTournamentMode] = useState('total_time');
  const [lastPuzzleSeed, setLastPuzzleSeed] = useState(() => generateRoomPuzzleSeed());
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

  // Toast
  const [toast, setToast] = useState(null);
  const toastRef = useRef(null);
  const fileInputRef = useRef(null);

  const showToast = useCallback((msg) => {
    setToast(msg);
    if (toastRef.current) clearTimeout(toastRef.current);
    toastRef.current = setTimeout(() => setToast(null), 4000);
  }, []);

  // Đăng nhập ẩn danh Firebase
  useEffect(() => {
    if (!auth) return;
    signInAnonymously(auth).catch((e) => console.warn('Auth init warn:', e?.code || e));
    const unsub = onAuthStateChanged(auth, (u) => setUser(u));
    return () => unsub();
  }, []);

  // Đảm bảo có user trước khi thao tác Firebase
  const ensureSignedIn = async () => {
    if (auth?.currentUser) return auth.currentUser;
    if (user) return user;
    if (!auth) throw new Error('Firebase chưa được cấu hình');
    const cred = await signInAnonymously(auth);
    setUser(cred.user);
    return cred.user;
  };

  // Tự điền PIN từ link mời ?pin=XXXXXX
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const p = new URLSearchParams(window.location.search).get('pin');
    if (p && /^\d{6}$/.test(p)) setPinInput(p);
  }, []);

  // Lắng nghe phòng & người chơi real-time
  useEffect(() => {
    if (!db || !roomPin || !user) return;

    const unsubRoom = onSnapshot(
      getRoomDocRef(roomPin),
      (snap) => {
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
      },
      (err) => {
        console.error('Room listener error:', err);
      }
    );

    const unsubPlayers = onSnapshot(
      getPlayersColRef(roomPin),
      (snap) => {
        const list = [];
        snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
        list.sort((a, b) => {
          if ((b.roundsCompleted || 0) !== (a.roundsCompleted || 0)) {
            return (b.roundsCompleted || 0) - (a.roundsCompleted || 0);
          }
          return (a.totalTime || 0) - (b.totalTime || 0);
        });
        setPlayers(list);
      },
      (err) => {
        console.error('Players listener error:', err);
      }
    );

    return () => {
      unsubRoom();
      unsubPlayers();
    };
  }, [roomPin, user, showToast]);

  const currentRoundIdx = roomData?.currentRoundIndex ?? 0;
  const activeRoundCfg = roomData?.rounds?.[currentRoundIdx] || roundConfigs[0];
  const activePuzzleSeed = roomData?.puzzleSeed ?? lastPuzzleSeed;

  useEffect(() => {
    if (view === 'playing' && activeRoundCfg) {
      setRoundDone(false);
      setTimeLeft(activeRoundCfg.duration || 180);
      setElapsedInRound(0);
    }
  }, [view, currentRoundIdx, activeRoundCfg, activePuzzleSeed]);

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

  const handleHostImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    compressUploadedImage(file, (compressed) => {
      setRoundConfigs((prev) =>
        prev.map((r) => (r.id === 'jigsaw' ? { ...r, customImage: compressed } : r))
      );
      sfx.match();
      showToast('Đã tải ảnh ghép mảnh thành công!');
    });
  };

  const handleCreateRoom = async () => {
    try {
      const activeUser = await ensureSignedIn();
      const pin = String(Math.floor(100000 + Math.random() * 900000));
      // Đổi seed mới hoàn toàn cho phòng sau, khác với phòng trước
      const nextSeed = generateRoomPuzzleSeed(lastPuzzleSeed);

      await setDoc(getRoomDocRef(pin), {
        pin,
        hostId: activeUser.uid,
        hostName: hostName.trim() || 'Chủ Phòng',
        hostJoinsPlay,
        mode: tournamentMode,
        status: 'lobby',
        rounds: roundConfigs,
        puzzleSeed: nextSeed,
        currentRoundIndex: 0,
        createdAt: Date.now(),
      });

      if (hostJoinsPlay) {
        await setDoc(getPlayerDocRef(pin, activeUser.uid), {
          name: hostName.trim() || 'Chủ Phòng',
          avatar: selectedAvatar,
          isHost: true,
          roundsCompleted: 0,
          totalTime: 0,
          joinedAt: Date.now(),
        });
      }

      setLastPuzzleSeed(nextSeed);
      setIsHost(true);
      setRoomPin(pin);
      setView('lobby');
      sfx.win();
      showToast(`Đã tạo phòng ${pin} với bộ đề mới!`);
    } catch (err) {
      console.error('Create room error:', err);
      const code = err?.code || '';
      if (code === 'auth/operation-not-allowed' || code === 'auth/admin-restricted-operation') {
        showToast('Hãy bật "Anonymous" trong Firebase → Authentication → Sign-in method!');
      } else if (code === 'permission-denied') {
        showToast('Thiếu quyền Firestore Rules! Hãy dán Rules và bấm Publish trên Firebase.');
      } else {
        showToast(`Lỗi Firebase (${code || 'kết nối'}): Hãy mở thử trên link Vercel!`);
      }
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
    try {
      const activeUser = await ensureSignedIn();
      const snap = await getDoc(getRoomDocRef(cleanPin));
      if (!snap.exists()) {
        sfx.wrong();
        showToast('Không tìm thấy phòng với mã PIN này!');
        return;
      }
      await setDoc(getPlayerDocRef(cleanPin, activeUser.uid), {
        name: playerName.trim() || 'Huynh Đệ',
        avatar: selectedAvatar,
        isHost: snap.data().hostId === activeUser.uid,
        roundsCompleted: 0,
        totalTime: 0,
        joinedAt: Date.now(),
      });
      setIsHost(snap.data().hostId === activeUser.uid);
      setRoomPin(cleanPin);
      sfx.match();
    } catch (err) {
      console.error(err);
      showToast('Không thể tham gia phòng. Hãy kiểm tra lại kết nối Firebase!');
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

  // Hủy / rời khỏi phòng chơi để trở về trang chính nhanh chóng
  const handleCancelToHome = async () => {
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
    setRoundDone(false);
    setView('home');
    showToast('Đã hủy và trở về trang chính.');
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

  const renderGameBoard = (cfg, onDone, isPractice = false, seedValue = 0) => {
    if (!cfg) return null;
    const key = `${cfg.id}-${currentRoundIdx}-${cfg.difficulty}-${seedValue}`;
    switch (cfg.id) {
      case 'jigsaw':
        return (
          <JigsawGame
            key={key}
            difficulty={cfg.difficulty}
            customImage={cfg.customImage}
            puzzleSeed={seedValue}
            onComplete={onDone}
            allowLocalUpload={isPractice}
            onLocalImageChange={(img) =>
              setPracticeConfig((prev) => (prev ? { ...prev, customImage: img } : prev))
            }
          />
        );
      case 'memory':
        return <MemoryGame key={key} difficulty={cfg.difficulty} puzzleSeed={seedValue} onComplete={onDone} />;
      case 'water_sort':
        return <WaterSortGame key={key} difficulty={cfg.difficulty} puzzleSeed={seedValue} onComplete={onDone} />;
      case 'unblock':
        return <UnblockSlidingGame key={key} difficulty={cfg.difficulty} puzzleSeed={seedValue} onComplete={onDone} />;
      case 'pokemon_link':
        return <PokemonLinkGame key={key} difficulty={cfg.difficulty} puzzleSeed={seedValue} onComplete={onDone} />;
      case 'battleship':
        return <BattleshipGame key={key} difficulty={cfg.difficulty} puzzleSeed={seedValue} onComplete={onDone} />;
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
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white border border-cyan-500/40 shadow-2xl text-xs sm:text-sm font-bold text-center max-w-[90vw]">
          {toast}
        </div>
      )}

      {/* ==================================================================== */}
      {/* VIEW 1: MÀN HÌNH NGƯỜI CHƠI (HOME — THẺ TRẮNG GỐC)                   */}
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

            {/* Nút luyện tập nhanh 6 trò chơi */}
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
      {/* VIEW 2: CỔNG QUẢN TRỊ — HUYNH ĐỆ TRANH TÀI (GIAO DIỆN NỀN TỐI GỐC)   */}
      {/* ==================================================================== */}
      {view === 'host_setup' && (
        <main className="flex-1 flex flex-col items-center justify-center p-4 sm:p-6">
          <div className="w-full max-w-4xl rounded-3xl bg-[#0a1324] border border-cyan-500/30 shadow-[0_0_40px_rgba(6,182,212,0.12)] p-5 sm:p-7">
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

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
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

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleHostImageUpload}
                className="hidden"
              />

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
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="px-3 py-1 rounded-full bg-cyan-500/15 text-cyan-300 text-xs font-extrabold border border-cyan-500/30">
                {roomData?.mode === 'elimination' ? 'Loại trực tiếp' : 'Tổng thời gian'}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCancelToHome}
                  className="flex items-center gap-1 px-3 py-1 rounded-full bg-amber-500/15 text-amber-300 text-xs font-bold border border-amber-500/30 hover:bg-amber-500/25"
                >
                  <Home className="w-3.5 h-3.5" /> Hủy / Trang chính
                </button>
                <button
                  type="button"
                  onClick={handleLeaveRoom}
                  className="flex items-center gap-1 px-3 py-1 rounded-full bg-rose-500/15 text-rose-300 text-xs font-bold border border-rose-500/30 hover:bg-rose-500/25"
                >
                  <LogOut className="w-3.5 h-3.5" /> Thoát phòng
                </button>
              </div>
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

              <div className="flex flex-wrap items-center gap-2">
                <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-amber-400 font-black text-sm">
                  <Clock className="w-4 h-4" /> {formatSeconds(timeLeft)}
                </span>
                <button
                  type="button"
                  onClick={handleCancelToHome}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 font-bold text-xs"
                >
                  <Home className="w-3.5 h-3.5" /> Hủy về trang chính
                </button>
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
              renderGameBoard(activeRoundCfg, handleCompleteOnlineRound, false, activePuzzleSeed)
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
              renderGameBoard(practiceConfig, () => setPracticeDone(true), true, lastPuzzleSeed)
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
