import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { initializeApp, getApps } from 'firebase/app';
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from 'firebase/auth';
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
  Puzzle,
  LayoutGrid,
  FlaskConical,
  Move,
  Anchor,
  Eye,
  RotateCcw,
  Undo2,
  Shuffle,
  Lightbulb,
  ChevronUp,
  ChevronDown,
  Upload,
  HelpCircle,
  X,
  Crosshair,
  Radar,
  Plane,
  Flame,
  UserX,
  Settings,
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
  appId: "1:536737703407:web:2367e58d20475b9ca6021a"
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
    this.ambienceTimer = null;
    this.ambienceBeat = 0;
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
    if (m) this.stopBattleAmbience();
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

  _noise(duration = 0.15, filterFreq = 1200, volume = 0.15, delay = 0, filterType = 'bandpass') {
    const ctx = this._init();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + duration + 0.02);
  }

  click() {
    this._tone(580, 'sine', 0.05, 0.08, 0, 720);
  }

  flip() {
    this._noise(0.06, 2600, 0.11);
    this._tone(440, 'triangle', 0.08, 0.12, 0, 680);
    this._tone(740, 'sine', 0.09, 0.1, 0.035, 920);
  }

  match() {
    this._tone(523.25, 'triangle', 0.12, 0.14, 0);
    this._tone(659.25, 'triangle', 0.14, 0.14, 0.07);
    this._tone(783.99, 'sine', 0.2, 0.16, 0.14);
  }

  wrong() {
    this._tone(210, 'sawtooth', 0.12, 0.09, 0, 150);
  }

  snap() {
    this._tone(660, 'sine', 0.06, 0.13, 0, 1100);
    this._tone(990, 'triangle', 0.09, 0.12, 0.04);
  }

  pour() {
    this._noise(0.24, 900, 0.09, 0, 'bandpass');
    this._tone(320, 'sine', 0.24, 0.09, 0, 560);
  }

  slide() {
    this._noise(0.06, 800, 0.06, 0, 'lowpass');
    this._tone(240, 'triangle', 0.06, 0.07, 0, 310);
  }

  win() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => this._tone(n, 'triangle', 0.24, 0.16, i * 0.09));
  }

  cannon() {
    this._tone(160, 'sawtooth', 0.18, 0.18, 0, 42);
    this._noise(0.22, 600, 0.22, 0, 'lowpass');
    this._tone(900, 'sine', 0.15, 0.06, 0.04, 320);
  }

  splash() {
    this._noise(0.32, 750, 0.16, 0.04, 'bandpass');
    this._tone(220, 'sine', 0.2, 0.08, 0.04, 90);
  }

  hit(combo = 1) {
    const pitchBoost = Math.min(combo * 45, 260);
    this._tone(180 + pitchBoost * 0.3, 'sawtooth', 0.25, 0.2, 0, 55);
    this._noise(0.35, 950 + pitchBoost, 0.26, 0.02, 'lowpass');
    this._tone(520 + pitchBoost, 'square', 0.12, 0.11, 0.03, 280);
  }

  sink() {
    this._tone(130, 'sawtooth', 0.55, 0.24, 0, 32);
    this._noise(0.65, 520, 0.28, 0.04, 'lowpass');
    this._tone(380, 'triangle', 0.45, 0.14, 0.15, 75);
    this._noise(0.5, 1100, 0.14, 0.25, 'bandpass');
  }

  radar() {
    this._tone(880, 'sine', 0.32, 0.14, 0, 1760);
    this._tone(1320, 'sine', 0.28, 0.1, 0.12, 660);
  }

  missile() {
    this._tone(1100, 'sawtooth', 0.32, 0.12, 0, 260);
    this._noise(0.3, 1800, 0.14, 0, 'bandpass');
    this._tone(140, 'sawtooth', 0.42, 0.26, 0.28, 38);
    this._noise(0.5, 650, 0.3, 0.28, 'lowpass');
  }

  startBattleAmbience() {
    this.stopBattleAmbience();
    if (this.muted) return;
    this.ambienceTimer = setInterval(() => {
      if (this.muted) return;
      this.ambienceBeat = (this.ambienceBeat + 1) % 4;
      this._tone(this.ambienceBeat === 0 ? 62 : 52, 'sine', 0.18, 0.07, 0, 34);
      if (this.ambienceBeat === 2) {
        this._tone(1180, 'sine', 0.09, 0.03, 0, 1280);
      }
    }, 900);
  }

  stopBattleAmbience() {
    if (this.ambienceTimer) {
      clearInterval(this.ambienceTimer);
      this.ambienceTimer = null;
    }
  }
}

const sfx = new SoundEngine();

// ============================================================================
// 3. CONSTANTS, CHARACTER AVATARS, THEMES & HELPERS
// ============================================================================
const HOST_PASSCODE = 'QUANGDEPTRAI';

const AVATAR_PRESETS = [
  {
    id: 'av1',
    name: 'Kiếm Sĩ',
    emoji: '⚔️',
    img: 'https://api.dicebear.com/9.x/adventurer/svg?seed=KiemSi&backgroundColor=b6e3f4',
    bg: 'from-sky-400 to-blue-600',
  },
  {
    id: 'av2',
    name: 'Nữ Hiệp',
    emoji: '🌸',
    img: 'https://api.dicebear.com/9.x/adventurer/svg?seed=NuHiep&backgroundColor=ffd5dc',
    bg: 'from-pink-400 to-rose-600',
  },
  {
    id: 'av3',
    name: 'Hải Tặc',
    emoji: '🏴‍☠️',
    img: 'https://api.dicebear.com/9.x/adventurer/svg?seed=HaiTac&backgroundColor=ffdfbf',
    bg: 'from-orange-400 to-amber-600',
  },
  {
    id: 'av4',
    name: 'Pháp Sư',
    emoji: '🔮',
    img: 'https://api.dicebear.com/9.x/adventurer/svg?seed=PhapSu&backgroundColor=d1d4f9',
    bg: 'from-indigo-400 to-purple-600',
  },
  {
    id: 'av5',
    name: 'Xạ Thủ',
    emoji: '🎯',
    img: 'https://api.dicebear.com/9.x/adventurer/svg?seed=XaThu&backgroundColor=c0aede',
    bg: 'from-violet-400 to-fuchsia-600',
  },
  {
    id: 'av6',
    name: 'Ninja',
    emoji: '🥷',
    img: 'https://api.dicebear.com/9.x/adventurer/svg?seed=NinjaPro&backgroundColor=b6e3f4',
    bg: 'from-slate-500 to-slate-800',
  },
  {
    id: 'av7',
    name: 'Công Chúa',
    emoji: '👑',
    img: 'https://api.dicebear.com/9.x/lorelei/svg?seed=CongChua&backgroundColor=ffd5dc',
    bg: 'from-rose-400 to-pink-600',
  },
  {
    id: 'av8',
    name: 'Hoàng Tử',
    emoji: '🛡️',
    img: 'https://api.dicebear.com/9.x/lorelei/svg?seed=HoangTu&backgroundColor=c0aede',
    bg: 'from-cyan-400 to-indigo-600',
  },
  {
    id: 'av9',
    name: 'Hacker',
    emoji: '💻',
    img: 'https://api.dicebear.com/9.x/adventurer/svg?seed=HackerVN&backgroundColor=d1d4f9',
    bg: 'from-emerald-400 to-teal-600',
  },
  {
    id: 'av10',
    name: 'Cơ Giáp',
    emoji: '🤖',
    img: 'https://api.dicebear.com/9.x/bottts/svg?seed=Mecha01&backgroundColor=b6e3f4',
    bg: 'from-sky-500 to-cyan-700',
  },
  {
    id: 'av11',
    name: 'Siêu Nhân',
    emoji: '⚡',
    img: 'https://api.dicebear.com/9.x/bottts/svg?seed=CyberHero&backgroundColor=ffdfbf',
    bg: 'from-yellow-400 to-orange-600',
  },
  {
    id: 'av12',
    name: 'Chiến Thần',
    emoji: '🐉',
    img: 'https://api.dicebear.com/9.x/adventurer/svg?seed=ChienThan&backgroundColor=ffdfbf',
    bg: 'from-red-500 to-orange-700',
  },
];

const DIFFICULTY_LABELS = {
  easy: 'Dễ',
  medium: 'Trung bình',
  hard: 'Khó',
};

const ARENA_THEMES = [
  {
    id: 'cyberpunk',
    name: 'Neon Cyberpunk',
    palette: ['#06b6d4', '#ec4899', '#8b5cf6', '#f59e0b'],
    waterColors: ['#ef4444', '#3b82f6', '#22c55e', '#f59e0b', '#a855f7', '#06b6d4', '#ec4899', '#84cc16', '#f97316', '#6366f1'],
  },
  {
    id: 'solar',
    name: 'Thái Dương Hỏa Ngục',
    palette: ['#f97316', '#ef4444', '#facc15', '#7c2d12'],
    waterColors: ['#f43f5e', '#fb923c', '#facc15', '#10b981', '#0ea5e9', '#8b5cf6', '#ec4899', '#14b8a6', '#eab308', '#6366f1'],
  },
  {
    id: 'matrix',
    name: 'Ma Trận Lượng Tử',
    palette: ['#22c55e', '#10b981', '#06b6d4', '#064e3b'],
    waterColors: ['#22c55e', '#06b6d4', '#3b82f6', '#a855f7', '#f43f5e', '#f59e0b', '#84cc16', '#ec4899', '#14b8a6', '#e11d48'],
  },
  {
    id: 'galaxy',
    name: 'Thiên Hà Vô Cực',
    palette: ['#8b5cf6', '#6366f1', '#ec4899', '#1e1b4b'],
    waterColors: ['#a855f7', '#ec4899', '#3b82f6', '#06b6d4', '#f59e0b', '#10b981', '#ef4444', '#84cc16', '#f97316', '#14b8a6'],
  },
  {
    id: 'aurora',
    name: 'Băng Giá Cực Quang',
    palette: ['#38bdf8', '#34d399', '#818cf8', '#0c4a6e'],
    waterColors: ['#0ea5e9', '#34d399', '#818cf8', '#f472b6', '#fbbf24', '#fb7185', '#2dd4bf', '#a78bfa', '#fb923c', '#4ade80'],
  },
];

const ROUND_INFO = [
  {
    id: 1,
    shortName: 'Xếp Hình Ghép Mảnh',
    desc: 'Ghép các mảnh theo khớp nối cạnh để hoàn thiện bức ảnh.',
    icon: Puzzle,
    iconColor: 'text-emerald-400',
    controls: [
      { title: 'Kéo thả tự do', tip: 'Kéo mảnh lên khung hoặc ngoài khung đều được.' },
      { title: 'Gom cụm tự động', tip: '2 mảnh liền kề chạm đúng sẽ tự dính thành cụm và kéo đi cùng nhau.' },
    ],
  },
  {
    id: 2,
    shortName: 'Lật Thẻ Trí Nhớ',
    desc: 'Lật từng cặp thẻ bài minh họa giống hệt nhau nhanh nhất.',
    icon: LayoutGrid,
    iconColor: 'text-pink-400',
    controls: [
      { title: 'Chạm / Click nhanh', tip: 'Hiệu ứng lật 3D mượt mà, mở ngay cặp mới không cần chờ úp lại.' },
      { title: 'Ghi nhớ vị trí', tip: 'Tìm hết toàn bộ các cặp hình để về đích.' },
    ],
  },
  {
    id: 3,
    shortName: 'Đổ Ống Màu',
    desc: 'Rót phân loại chất lỏng để mỗi ống chỉ chứa 1 màu đồng nhất.',
    icon: FlaskConical,
    iconColor: 'text-cyan-400',
    controls: [
      { title: 'Chọn ống nguồn → ống đích', tip: 'Chỉ rót được vào ống trống hoặc cùng màu trên cùng.' },
      { title: 'Hoàn tác / Chơi lại', tip: 'Dùng nút Hoàn tác hoặc Chơi lại nếu bị kẹt.' },
    ],
  },
  {
    id: 4,
    shortName: 'Tìm Lối Thoát',
    desc: 'Trượt các khối chắn đường để đưa Khối Đỏ thoát ra cửa LỐI RA >>>.',
    icon: Move,
    iconColor: 'text-orange-400',
    controls: [
      { title: 'Kéo trượt theo trục', tip: 'Khối ngang trượt trái/phải, khối dọc trượt lên/xuống.' },
      { title: 'Mục tiêu', tip: 'Đưa khối mục tiêu đỏ vượt qua cổng thoát bên phải hàng 3.' },
    ],
  },
  {
    id: 5,
    shortName: 'Nối Hình Pokémon',
    desc: 'Nối 2 Pokémon giống nhau bằng đường gấp tối đa 3 đoạn thẳng.',
    icon: Sparkles,
    iconColor: 'text-yellow-400',
    controls: [
      { title: 'Nối tối đa 2 góc vuông', tip: 'Đường nối được phép đi vòng ra viền ngoài bảng.' },
      { title: 'Đảo & Gợi ý', tip: 'Có 3 lượt Đảo vị trí và 2 lượt Gợi ý (+2s).' },
    ],
  },
  {
    id: 6,
    shortName: 'Hải Chiến 1v1',
    desc: 'Đấu đối kháng theo lượt, bắn trúng được bắn tiếp để đánh chìm hạm đội địch.',
    icon: Anchor,
    iconColor: 'text-sky-400',
    controls: [
      { title: 'Bắn trúng bắn tiếp', tip: 'Ô trúng hiện X đỏ, tàu chìm hiện đầu lâu 💀.' },
      { title: 'Kỹ năng đặc biệt', tip: 'Tích ⚡ để dùng Sonar, Pháo Chùm và Không Kích.' },
    ],
  },
];

const DEFAULT_ROUNDS_CONFIG = {
  1: { difficulty: 'easy', timeLimit: 240, quota: 10 },
  2: { difficulty: 'medium', timeLimit: 180, quota: 8 },
  3: { difficulty: 'easy', timeLimit: 240, quota: 6 },
  4: { difficulty: 'medium', timeLimit: 180, quota: 4 },
  5: { difficulty: 'easy', timeLimit: 240, quota: 2 },
  6: { difficulty: 'medium', timeLimit: 300, quota: 1 },
};

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generatePinCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function formatMMSS(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function createThemeArtwork(themeIndex = 0) {
  const theme = ARENA_THEMES[themeIndex % ARENA_THEMES.length];
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 480;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 640, 480);
  grad.addColorStop(0, '#090d1f');
  grad.addColorStop(0.45, theme.palette[3]);
  grad.addColorStop(1, '#020617');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 640, 480);

  const sun = ctx.createRadialGradient(320, 175, 18, 320, 175, 130);
  sun.addColorStop(0, '#fef08a');
  sun.addColorStop(0.4, theme.palette[0]);
  sun.addColorStop(0.8, theme.palette[1]);
  sun.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sun;
  ctx.beginPath();
  ctx.arc(320, 175, 130, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.moveTo(0, 360);
  ctx.lineTo(110, 220);
  ctx.lineTo(220, 310);
  ctx.lineTo(340, 195);
  ctx.lineTo(470, 300);
  ctx.lineTo(560, 210);
  ctx.lineTo(640, 290);
  ctx.lineTo(640, 480);
  ctx.lineTo(0, 480);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = theme.palette[0];
  ctx.lineWidth = 2;
  for (let y = 340; y <= 480; y += 22) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(640, y);
    ctx.stroke();
  }
  for (let x = -120; x <= 760; x += 64) {
    ctx.beginPath();
    ctx.moveTo(320, 340);
    ctx.lineTo(x, 480);
    ctx.stroke();
  }

  const badges = [
    { x: 90, y: 85, color: theme.palette[0], r: 34 },
    { x: 550, y: 85, color: theme.palette[1], r: 34 },
    { x: 110, y: 400, color: theme.palette[2], r: 28 },
    { x: 530, y: 400, color: '#facc15', r: 28 },
  ];
  badges.forEach((b, idx) => {
    ctx.save();
    ctx.strokeStyle = b.color;
    ctx.fillStyle = b.color + '44';
    ctx.lineWidth = 4;
    ctx.beginPath();
    if (idx % 2 === 0) ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    else ctx.rect(b.x - b.r, b.y - b.r, b.r * 2, b.r * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  });

  ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
  ctx.fillRect(140, 248, 360, 56);
  ctx.strokeStyle = theme.palette[0];
  ctx.lineWidth = 3;
  ctx.strokeRect(140, 248, 360, 56);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HUYNH ĐỆ TRANH TÀI', 320, 284);

  return canvas.toDataURL('image/png');
}

// ============================================================================
// 4. SHARED UI COMPONENTS (CHARACTER AVATAR & CYBERPUNK MASCOT LOGO)
// ============================================================================
function PlayerAvatar({ avatarId, size = 'md' }) {
  const preset = AVATAR_PRESETS.find((a) => a.id === avatarId) || AVATAR_PRESETS[0];
  const [imgFailed, setImgFailed] = useState(false);

  const dims =
    size === 'sm'
      ? 'w-7 h-7 text-sm'
      : size === 'lg'
      ? 'w-14 h-14 text-2xl'
      : size === 'xl'
      ? 'w-16 h-16 text-3xl'
      : 'w-10 h-10 text-lg';

  return (
    <div
      className={`${dims} rounded-full bg-gradient-to-br ${preset.bg} flex items-center justify-center border-2 border-white shadow-sm shrink-0 select-none overflow-hidden`}
      title={preset.name}
    >
      {!imgFailed && preset.img ? (
        <img
          src={preset.img}
          alt={preset.name}
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span>{preset.emoji}</span>
      )}
    </div>
  );
}

function ArenaMascotLogo({ onClick, size = 128 }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="relative inline-flex items-center justify-center rounded-full focus:outline-none group transition-transform hover:scale-105"
      style={{ width: size, height: size }}
      aria-label="Huynh Đệ Tranh Tài"
    >
      <svg viewBox="0 0 240 240" className="w-full h-full drop-shadow-[0_8px_18px_rgba(14,165,233,0.45)]">
        <defs>
          <radialGradient id="spaceBg" cx="50%" cy="48%" r="50%">
            <stop offset="0%" stopColor="#1e3a8a" />
            <stop offset="60%" stopColor="#0f172a" />
            <stop offset="100%" stopColor="#020617" />
          </radialGradient>
          <linearGradient id="goldTechRing" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fde047" />
            <stop offset="50%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#22d3ee" />
          </linearGradient>
          <linearGradient id="cyberHair" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#e879f9" />
            <stop offset="45%" stopColor="#1e1b4b" />
            <stop offset="100%" stopColor="#22d3ee" />
          </linearGradient>
          <linearGradient id="bandanaRed" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#dc2626" />
            <stop offset="50%" stopColor="#ef4444" />
            <stop offset="100%" stopColor="#f97316" />
          </linearGradient>
          <radialGradient id="bulbGlow" cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor="#fef9c3" />
            <stop offset="45%" stopColor="#fbbf24" />
            <stop offset="100%" stopColor="#f97316" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="energyBlue" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#0284c7" />
            <stop offset="50%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#e0f2fe" />
          </linearGradient>
          <linearGradient id="skinTone" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fde3cf" />
            <stop offset="100%" stopColor="#f3be9e" />
          </linearGradient>
        </defs>

        <circle cx="118" cy="126" r="96" fill="url(#spaceBg)" stroke="url(#goldTechRing)" strokeWidth="7" />
        <circle cx="118" cy="126" r="85" fill="none" stroke="#38bdf8" strokeWidth="2.5" strokeDasharray="16 8" opacity="0.85" />
        <circle cx="118" cy="126" r="103" fill="none" stroke="#c084fc" strokeWidth="2" strokeDasharray="24 14" opacity="0.65" />

        <circle cx="54" cy="116" r="2.2" fill="#fde047" />
        <circle cx="66" cy="148" r="1.8" fill="#38bdf8" />
        <circle cx="48" cy="138" r="1.5" fill="#ffffff" />
        <circle cx="182" cy="150" r="2" fill="#fde047" />
        <path d="M58 128 L61 135 L68 138 L61 141 L58 148 L55 141 L48 138 L55 135 Z" fill="#fde047" opacity="0.9" />

        <path d="M62 94 Q34 86 20 96 Q38 112 58 108 Z" fill="url(#bandanaRed)" stroke="#450a0a" strokeWidth="2.5" />
        <path d="M60 102 Q36 112 24 132 Q48 130 62 114 Z" fill="#e11d48" stroke="#450a0a" strokeWidth="2.5" />

        <path d="M74 176 L88 158 L148 158 L162 178 Q120 202 74 176 Z" fill="#b91c1c" stroke="#1e293b" strokeWidth="3" />
        <path d="M88 158 L104 182 L134 182 L148 158" fill="#0f172a" />
        <rect x="105" y="144" width="26" height="22" rx="8" fill="#e8ae8c" />

        <ellipse cx="75" cy="118" rx="9" ry="13" fill="#f3be9e" stroke="#1e293b" strokeWidth="2.5" />
        <ellipse cx="161" cy="116" rx="8" ry="12" fill="#f3be9e" stroke="#1e293b" strokeWidth="2.5" />

        <path
          d="M78 96 Q78 146 118 154 Q158 146 158 96 Q158 66 118 66 Q78 66 78 96 Z"
          fill="url(#skinTone)"
          stroke="#1e293b"
          strokeWidth="3"
        />

        <path d="M85 120 L94 128 L94 142" fill="none" stroke="#38bdf8" strokeWidth="2" opacity="0.8" />
        <path d="M150 118 L143 127 L143 140" fill="none" stroke="#f472b6" strokeWidth="2" opacity="0.8" />

        <path d="M90 98 Q102 91 112 97" fill="none" stroke="#0f172a" strokeWidth="4.5" strokeLinecap="round" />
        <path d="M126 96 Q137 89 149 95" fill="none" stroke="#0f172a" strokeWidth="4.5" strokeLinecap="round" />
        <ellipse cx="101" cy="111" rx="9.5" ry="7.5" fill="#ffffff" stroke="#0f172a" strokeWidth="2" />
        <ellipse cx="137" cy="110" rx="9.5" ry="7.5" fill="#ffffff" stroke="#0f172a" strokeWidth="2" />
        <circle cx="103" cy="111" r="5" fill="#312e81" />
        <circle cx="139" cy="110" r="5" fill="#312e81" />
        <circle cx="104.5" cy="109" r="2" fill="#38bdf8" />
        <circle cx="140.5" cy="108" r="2" fill="#38bdf8" />

        <path d="M102 132 Q120 144 138 130 Q120 135 102 132 Z" fill="#ffffff" stroke="#0f172a" strokeWidth="2.5" strokeLinejoin="round" />

        <path d="M74 88 Q118 68 162 84 L160 100 Q118 84 75 102 Z" fill="url(#bandanaRed)" stroke="#1e293b" strokeWidth="2.8" />
        <path d="M84 92 L106 84 L112 88 L138 82 L152 88" fill="none" stroke="#fde047" strokeWidth="2" strokeLinecap="round" />
        <circle cx="106" cy="84" r="2.2" fill="#fef08a" />
        <circle cx="138" cy="82" r="2.2" fill="#fef08a" />

        <path
          d="M66 90 L54 68 L74 62 L68 42 L94 46 L104 26 L124 40 L146 28 L152 48 L174 44 L166 68 L178 82 L162 86 Q118 66 74 88 Z"
          fill="url(#cyberHair)"
          stroke="#0f172a"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path d="M76 64 L96 48 L112 56" fill="none" stroke="#f0abfc" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M126 42 L144 34 L152 54" fill="none" stroke="#22d3ee" strokeWidth="2.5" strokeLinecap="round" />

        <path d="M108 162 Q122 152 136 160 L146 176 L112 184 Z" fill="url(#skinTone)" stroke="#1e293b" strokeWidth="2.5" />
        <rect x="104" y="176" width="28" height="16" rx="5" fill="#0f172a" stroke="#38bdf8" strokeWidth="2.2" />
        <rect x="112" y="180" width="12" height="8" rx="2" fill="#38bdf8" />

        <path
          d="M54 176 Q92 208 134 186 Q178 164 198 118 Q186 168 138 198 Q88 218 54 176 Z"
          fill="url(#energyBlue)"
          opacity="0.92"
        />

        <circle cx="188" cy="96" r="30" fill="url(#bulbGlow)" />
        <path
          d="M178 96 A13 13 0 1 1 198 96 Q195 105 194 110 L182 110 Q181 105 178 96 Z"
          fill="#fde047"
          stroke="#ea580c"
          strokeWidth="2.2"
        />
        <rect x="183" y="110" width="10" height="6" rx="2" fill="#64748b" />
        <path d="M188 70 L188 62 M206 78 L213 73 M170 78 L163 73 M210 96 L218 96" stroke="#fde047" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    </button>
  );
}

// ============================================================================
// 5. MINI-GAME 1: XẾP HÌNH GHÉP MẢNH (JIGSAW - 1 SCREEN & CLUSTER DRAG)
// ============================================================================
function drawJigsawPath(ctx, x, y, w, h, tabs) {
  const tabW = w * 0.22;
  const tabH = h * 0.22;
  ctx.beginPath();
  ctx.moveTo(x, y);

  if (tabs.top === 0) {
    ctx.lineTo(x + w, y);
  } else {
    const dir = tabs.top;
    ctx.lineTo(x + w * 0.35, y);
    ctx.bezierCurveTo(x + w * 0.35, y - dir * tabH, x + w * 0.65, y - dir * tabH, x + w * 0.65, y);
    ctx.lineTo(x + w, y);
  }

  if (tabs.right === 0) {
    ctx.lineTo(x + w, y + h);
  } else {
    const dir = tabs.right;
    ctx.lineTo(x + w, y + h * 0.35);
    ctx.bezierCurveTo(x + w + dir * tabW, y + h * 0.35, x + w + dir * tabW, y + h * 0.65, x + w, y + h * 0.65);
    ctx.lineTo(x + w, y + h);
  }

  if (tabs.bottom === 0) {
    ctx.lineTo(x, y + h);
  } else {
    const dir = tabs.bottom;
    ctx.lineTo(x + w * 0.65, y + h);
    ctx.bezierCurveTo(x + w * 0.65, y + h + dir * tabH, x + w * 0.35, y + h + dir * tabH, x + w * 0.35, y + h);
    ctx.lineTo(x, y + h);
  }

  if (tabs.left === 0) {
    ctx.lineTo(x, y);
  } else {
    const dir = tabs.left;
    ctx.lineTo(x, y + h * 0.65);
    ctx.bezierCurveTo(x - dir * tabW, y + h * 0.65, x - dir * tabW, y + h * 0.35, x, y + h * 0.35);
    ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function JigsawGame({ difficulty, imageUrl, onProgress, onComplete }) {
  const { cols, rows, trayCols, boardMaxH } = useMemo(() => {
    if (difficulty === 'easy') return { cols: 6, rows: 4, trayCols: 8, boardMaxH: 'min(42vh, 270px)' };
    if (difficulty === 'medium') return { cols: 8, rows: 6, trayCols: 12, boardMaxH: 'min(39vh, 260px)' };
    return { cols: 8, rows: 8, trayCols: 16, boardMaxH: 'min(37vh, 268px)' };
  }, [difficulty]);

  const totalPieces = cols * rows;
  const workspaceRef = useRef(null);
  const boardRef = useRef(null);
  const completedRef = useRef(false);
  const onProgressRef = useRef(onProgress);
  const onCompleteRef = useRef(onComplete);
  useEffect(() => {
    onProgressRef.current = onProgress;
    onCompleteRef.current = onComplete;
  }, [onProgress, onComplete]);

  const [pieces, setPieces] = useState([]);
  const [trayOrder, setTrayOrder] = useState([]);
  const [peeking, setPeeking] = useState(false);
  const [boardRect, setBoardRect] = useState({ left: 0, top: 0, width: 320, height: 240 });
  const [dragging, setDragging] = useState(null);
  const zCounterRef = useRef(20);

  const measureBoard = useCallback(() => {
    if (!workspaceRef.current || !boardRef.current) return;
    const ws = workspaceRef.current.getBoundingClientRect();
    const bd = boardRef.current.getBoundingClientRect();
    setBoardRect({
      left: bd.left - ws.left,
      top: bd.top - ws.top,
      width: bd.width,
      height: bd.height,
    });
  }, []);

  useEffect(() => {
    measureBoard();
    window.addEventListener('resize', measureBoard);
    const t = setTimeout(measureBoard, 120);
    return () => {
      window.removeEventListener('resize', measureBoard);
      clearTimeout(t);
    };
  }, [measureBoard, cols, rows]);

  useEffect(() => {
    completedRef.current = false;
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      const srcW = 640;
      const srcH = Math.round((640 * rows) / cols);
      const off = document.createElement('canvas');
      off.width = srcW;
      off.height = srcH;
      const octx = off.getContext('2d');

      const scale = Math.max(srcW / img.width, srcH / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      octx.drawImage(img, (srcW - dw) / 2, (srcH - dh) / 2, dw, dh);

      const cellW = srcW / cols;
      const cellH = srcH / rows;
      const padX = cellW * 0.28;
      const padY = cellH * 0.28;

      const hTabs = Array.from({ length: rows }, () =>
        Array.from({ length: cols - 1 }, () => (Math.random() > 0.5 ? 1 : -1))
      );
      const vTabs = Array.from({ length: rows - 1 }, () =>
        Array.from({ length: cols }, () => (Math.random() > 0.5 ? 1 : -1))
      );

      const created = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const tabs = {
            top: r === 0 ? 0 : -vTabs[r - 1][c],
            bottom: r === rows - 1 ? 0 : vTabs[r][c],
            left: c === 0 ? 0 : -hTabs[r][c - 1],
            right: c === cols - 1 ? 0 : hTabs[r][c],
          };
          const pc = document.createElement('canvas');
          pc.width = Math.ceil(cellW + padX * 2);
          pc.height = Math.ceil(cellH + padY * 2);
          const pctx = pc.getContext('2d');

          pctx.save();
          drawJigsawPath(pctx, padX, padY, cellW, cellH, tabs);
          pctx.clip();
          pctx.drawImage(off, padX - c * cellW, padY - r * cellH);
          pctx.restore();

          pctx.save();
          drawJigsawPath(pctx, padX, padY, cellW, cellH, tabs);
          pctx.strokeStyle = 'rgba(255,255,255,0.45)';
          pctx.lineWidth = 1.6;
          pctx.stroke();
          pctx.restore();

          const id = r * cols + c;
          created.push({
            id,
            row: r,
            col: c,
            imgData: pc.toDataURL('image/png'),
            inTray: true,
            x: 0,
            y: 0,
            groupId: id,
            zIndex: 10,
          });
        }
      }

      const ids = created.map((p) => p.id);
      for (let i = ids.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [ids[i], ids[j]] = [ids[j], ids[i]];
      }
      setPieces(created);
      setTrayOrder(ids);
      onProgressRef.current?.(0);
    };
    img.src = imageUrl;
    return () => {
      cancelled = true;
    };
  }, [imageUrl, cols, rows]);

  const cellW = boardRect.width / cols;
  const cellH = boardRect.height / rows;
  const padX = cellW * 0.28;
  const padY = cellH * 0.28;

  const connectedPairs = useMemo(() => {
    if (!pieces.length) return 0;
    const counts = {};
    pieces.forEach((p) => {
      if (!p.inTray) counts[p.groupId] = (counts[p.groupId] || 0) + 1;
    });
    return Object.values(counts).reduce((sum, n) => sum + Math.max(0, n - 1), 0);
  }, [pieces]);

  useEffect(() => {
    if (!pieces.length) return;
    const pct = Math.min(99, Math.round((connectedPairs / Math.max(1, totalPieces - 1)) * 100));
    const uniqueGroups = new Set(pieces.map((p) => (p.inTray ? `tray-${p.id}` : `g-${p.groupId}`)));
    if (uniqueGroups.size === 1 && !pieces[0].inTray) {
      if (!completedRef.current) {
        completedRef.current = true;
        onProgressRef.current?.(100);
        sfx.win();
        onCompleteRef.current?.();
      }
    } else {
      onProgressRef.current?.(pct);
    }
  }, [pieces, connectedPairs, totalPieces]);

  const startDragFromTray = (e, pieceId) => {
    e.preventDefault();
    if (!workspaceRef.current) return;
    measureBoard();
    const ws = workspaceRef.current.getBoundingClientRect();
    const pointerX = e.clientX - ws.left;
    const pointerY = e.clientY - ws.top;
    const newX = pointerX - cellW / 2;
    const newY = pointerY - cellH / 2;
    const nextZ = ++zCounterRef.current;

    setPieces((prev) =>
      prev.map((p) => (p.id === pieceId ? { ...p, inTray: false, x: newX, y: newY, zIndex: nextZ } : p))
    );
    setDragging({
      groupId: pieceId,
      startPointerX: e.clientX,
      startPointerY: e.clientY,
      origins: { [pieceId]: { x: newX, y: newY } },
    });
    sfx.click();
  };

  const startDragFree = (e, piece) => {
    e.preventDefault();
    e.stopPropagation();
    const nextZ = ++zCounterRef.current;
    const origins = {};
    setPieces((prev) =>
      prev.map((p) => {
        if (!p.inTray && p.groupId === piece.groupId) {
          origins[p.id] = { x: p.x, y: p.y };
          return { ...p, zIndex: nextZ };
        }
        return p;
      })
    );
    setDragging({
      groupId: piece.groupId,
      startPointerX: e.clientX,
      startPointerY: e.clientY,
      origins,
    });
    sfx.click();
  };

  useEffect(() => {
    if (!dragging) return;

    const handleMove = (e) => {
      const dx = e.clientX - dragging.startPointerX;
      const dy = e.clientY - dragging.startPointerY;
      setPieces((prev) =>
        prev.map((p) => {
          const orig = dragging.origins[p.id];
          if (!orig) return p;
          return { ...p, x: orig.x + dx, y: orig.y + dy };
        })
      );
    };

    const handleUp = () => {
      setPieces((prev) => {
        const next = prev.map((p) => ({ ...p }));
        const movedGroupId = dragging.groupId;
        const snapThreshold = Math.max(18, Math.min(cellW, cellH) * 0.42);
        let snapped = false;

        const movedPieces = next.filter((p) => !p.inTray && p.groupId === movedGroupId);
        const otherPieces = next.filter((p) => !p.inTray && p.groupId !== movedGroupId);

        for (const mp of movedPieces) {
          for (const op of otherPieces) {
            const dr = mp.row - op.row;
            const dc = mp.col - op.col;
            if (Math.abs(dr) + Math.abs(dc) === 1) {
              const expectedX = op.x + dc * cellW;
              const expectedY = op.y + dr * cellH;
              if (Math.hypot(mp.x - expectedX, mp.y - expectedY) <= snapThreshold) {
                const shiftX = expectedX - mp.x;
                const shiftY = expectedY - mp.y;
                const targetGroup = op.groupId;
                next.forEach((item) => {
                  if (!item.inTray && item.groupId === movedGroupId) {
                    item.x += shiftX;
                    item.y += shiftY;
                    item.groupId = targetGroup;
                  }
                });
                snapped = true;
                break;
              }
            }
          }
          if (snapped) break;
        }

        if (!snapped && movedPieces.length > 0) {
          const anchor = movedPieces[0];
          const trueX = boardRect.left + anchor.col * cellW;
          const trueY = boardRect.top + anchor.row * cellH;
          if (Math.hypot(anchor.x - trueX, anchor.y - trueY) <= snapThreshold * 0.65) {
            const shiftX = trueX - anchor.x;
            const shiftY = trueY - anchor.y;
            next.forEach((item) => {
              if (!item.inTray && item.groupId === movedGroupId) {
                item.x += shiftX;
                item.y += shiftY;
              }
            });
            snapped = true;
          }
        }

        if (snapped) sfx.snap();
        return next;
      });
      setDragging(null);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
  }, [dragging, cellW, cellH, boardRect]);

  const handleRecallSingles = () => {
    sfx.click();
    setPieces((prev) => {
      const counts = {};
      prev.forEach((p) => {
        if (!p.inTray) counts[p.groupId] = (counts[p.groupId] || 0) + 1;
      });
      return prev.map((p) => (!p.inTray && counts[p.groupId] === 1 ? { ...p, inTray: true } : p));
    });
  };

  const handlePeek = () => {
    if (peeking) return;
    sfx.click();
    setPeeking(true);
    setTimeout(() => setPeeking(false), 2000);
  };

  const pieceMap = useMemo(() => {
    const map = {};
    pieces.forEach((p) => (map[p.id] = p));
    return map;
  }, [pieces]);

  return (
    <div className="flex flex-col items-center w-full select-none">
      <div className="w-full max-w-[680px] flex flex-wrap items-center justify-between gap-2 mb-1.5">
        <span className="text-xs font-bold text-slate-700 bg-slate-100 border border-slate-300 px-3 py-1 rounded-full">
          Đã ghép nối: <strong className="text-emerald-600">{connectedPairs}</strong> / {totalPieces - 1} khớp
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleRecallSingles}
            className="px-3 py-1 rounded-full text-xs font-bold bg-white border border-slate-300 text-slate-700 hover:bg-slate-100"
          >
            Thu mảnh lẻ về khay
          </button>
          <button
            type="button"
            onClick={handlePeek}
            className="px-3 py-1 rounded-full text-xs font-bold bg-cyan-50 border border-cyan-400 text-cyan-700 hover:bg-cyan-100 flex items-center gap-1"
          >
            <Eye className="w-3.5 h-3.5" /> Xem ảnh gốc (2s)
          </button>
        </div>
      </div>

      <div
        ref={workspaceRef}
        className="relative w-full max-w-[680px] rounded-2xl bg-[#081326] border-2 border-slate-800 shadow-[0_10px_30px_rgba(2,6,23,0.45)] p-2 sm:p-2.5 flex flex-col items-center gap-2 overflow-hidden touch-none"
      >
        <div
          ref={boardRef}
          className="relative max-w-full rounded-xl bg-[#16273e] border-2 border-cyan-400/80 shadow-[0_0_22px_rgba(34,211,238,0.22)] overflow-hidden shrink-0"
          style={{
            height: boardMaxH,
            aspectRatio: `${cols} / ${rows}`,
          }}
        >
          <div
            className="absolute inset-0 pointer-events-none opacity-15"
            style={{
              backgroundImage:
                'linear-gradient(to right, #38bdf8 1px, transparent 1px), linear-gradient(to bottom, #38bdf8 1px, transparent 1px)',
              backgroundSize: `${100 / cols}% ${100 / rows}%`,
            }}
          />
          {peeking && (
            <img
              src={imageUrl}
              alt="Ảnh gốc"
              className="absolute inset-0 w-full h-full object-cover opacity-55 pointer-events-none z-10"
            />
          )}
        </div>

        <div className="w-full rounded-xl bg-[#122238] border border-cyan-400/55 p-1.5">
          <div
            className="grid gap-0.5 sm:gap-1"
            style={{
              gridTemplateColumns: `repeat(${trayCols}, minmax(0, 1fr))`,
            }}
          >
            {trayOrder.map((pid) => {
              const p = pieceMap[pid];
              if (!p) return null;
              return (
                <div
                  key={pid}
                  className="aspect-square flex items-center justify-center relative rounded bg-slate-900/40"
                >
                  {p.inTray ? (
                    <img
                      src={p.imgData}
                      alt=""
                      draggable={false}
                      onPointerDown={(e) => startDragFromTray(e, p.id)}
                      className="w-full h-full object-contain cursor-grab active:cursor-grabbing hover:scale-110 transition-transform"
                    />
                  ) : (
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-600/60" />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {pieces
          .filter((p) => !p.inTray)
          .map((p) => (
            <img
              key={p.id}
              src={p.imgData}
              alt=""
              draggable={false}
              onPointerDown={(e) => startDragFree(e, p)}
              className="absolute cursor-grab active:cursor-grabbing drop-shadow-[0_4px_8px_rgba(0,0,0,0.65)]"
              style={{
                left: p.x - padX,
                top: p.y - padY,
                width: cellW + padX * 2,
                height: cellH + padY * 2,
                zIndex: p.zIndex,
              }}
            />
          ))}
      </div>
    </div>
  );
}

// ============================================================================
// 6. MINI-GAME 2: LẬT THẺ TRÍ NHỚ (MEMORY MATCH - 3D FLIP + ILLUSTRATIONS)
// ============================================================================
const MEMORY_CARDS_CATALOG = [
  { id: 'c1', art: '🦊', label: 'Cáo Đỏ', bg: 'from-orange-500 to-amber-600', ring: 'border-orange-300' },
  { id: 'c2', art: '🐉', label: 'Rồng Lửa', bg: 'from-emerald-500 to-teal-700', ring: 'border-emerald-300' },
  { id: 'c3', art: '🦄', label: 'Kỳ Lân', bg: 'from-pink-500 to-fuchsia-700', ring: 'border-pink-300' },
  { id: 'c4', art: '🪐', label: 'Hành Tinh', bg: 'from-indigo-500 to-purple-700', ring: 'border-indigo-300' },
  { id: 'c5', art: '🌋', label: 'Núi Lửa', bg: 'from-red-500 to-orange-700', ring: 'border-red-300' },
  { id: 'c6', art: '🏰', label: 'Lâu Đài', bg: 'from-violet-500 to-indigo-700', ring: 'border-violet-300' },
  { id: 'c7', art: '🧋', label: 'Trà Sữa', bg: 'from-amber-400 to-yellow-600', ring: 'border-amber-200' },
  { id: 'c8', art: '🚀', label: 'Tên Lửa', bg: 'from-sky-500 to-blue-700', ring: 'border-sky-300' },
  { id: 'c9', art: '🐙', label: 'Bạch Tuộc', bg: 'from-rose-500 to-pink-700', ring: 'border-rose-300' },
  { id: 'c10', art: '🦋', label: 'Bướm Xanh', bg: 'from-cyan-400 to-blue-600', ring: 'border-cyan-200' },
  { id: 'c11', art: '💎', label: 'Kim Cương', bg: 'from-teal-400 to-cyan-600', ring: 'border-teal-200' },
  { id: 'c12', art: '🎸', label: 'Đàn Guitar', bg: 'from-red-600 to-rose-800', ring: 'border-red-300' },
  { id: 'c13', art: '🦁', label: 'Sư Tử', bg: 'from-yellow-500 to-orange-600', ring: 'border-yellow-200' },
  { id: 'c14', art: '🐳', label: 'Cá Voi', bg: 'from-blue-500 to-indigo-700', ring: 'border-blue-300' },
  { id: 'c15', art: '🍕', label: 'Pizza', bg: 'from-amber-500 to-red-600', ring: 'border-amber-300' },
  { id: 'c16', art: '👑', label: 'Vương Miện', bg: 'from-yellow-400 to-amber-600', ring: 'border-yellow-200' },
  { id: 'c17', art: '🦅', label: 'Đại Bàng', bg: 'from-slate-500 to-slate-800', ring: 'border-slate-300' },
  { id: 'c18', art: '🌈', label: 'Cầu Vồng', bg: 'from-fuchsia-500 to-cyan-500', ring: 'border-pink-200' },
  { id: 'c19', art: '🍩', label: 'Bánh Donut', bg: 'from-pink-400 to-rose-600', ring: 'border-pink-200' },
  { id: 'c20', art: '🦖', label: 'Khủng Long', bg: 'from-lime-500 to-emerald-700', ring: 'border-lime-300' },
  { id: 'c21', art: '🎯', label: 'Hồng Tâm', bg: 'from-rose-600 to-red-800', ring: 'border-rose-300' },
  { id: 'c22', art: '⚡', label: 'Tia Sét', bg: 'from-amber-400 to-orange-600', ring: 'border-yellow-200' },
  { id: 'c23', art: '🛸', label: 'Đĩa Bay', bg: 'from-emerald-400 to-cyan-700', ring: 'border-emerald-200' },
  { id: 'c24', art: '🐼', label: 'Gấu Trúc', bg: 'from-zinc-500 to-slate-800', ring: 'border-zinc-300' },
];

function MemoryMatchGame({ difficulty, onProgress, onComplete }) {
  const pairCount = difficulty === 'easy' ? 8 : difficulty === 'medium' ? 12 : 18;
  const colsClass = difficulty === 'easy' ? 'grid-cols-4' : 'grid-cols-6';

  const onProgressRef = useRef(onProgress);
  const onCompleteRef = useRef(onComplete);
  useEffect(() => {
    onProgressRef.current = onProgress;
    onCompleteRef.current = onComplete;
  }, [onProgress, onComplete]);

  const [cards, setCards] = useState([]);
  const [flipped, setFlipped] = useState([]);
  const [matched, setMatched] = useState(new Set());
  const hideTimerRef = useRef(null);
  const doneRef = useRef(false);

  useEffect(() => {
    doneRef.current = false;
    const pool = [...MEMORY_CARDS_CATALOG].sort(() => Math.random() - 0.5).slice(0, pairCount);
    const deck = [...pool, ...pool]
      .map((pic, i) => ({ uid: `${pic.id}-${i}-${Math.random()}`, picId: pic.id, pic }))
      .sort(() => Math.random() - 0.5);
    setCards(deck);
    setFlipped([]);
    setMatched(new Set());
    onProgressRef.current?.(0);
    return () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, [pairCount]);

  const handleCardPress = (e, idx) => {
    e.preventDefault();
    if (doneRef.current) return;
    const card = cards[idx];
    if (!card || matched.has(card.picId) || flipped.includes(idx)) return;

    sfx.flip();

    if (flipped.length === 2) {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
      setFlipped([idx]);
      return;
    }

    const nextFlipped = [...flipped, idx];
    setFlipped(nextFlipped);

    if (nextFlipped.length === 2) {
      const [i1, i2] = nextFlipped;
      if (cards[i1].picId === cards[i2].picId) {
        const nextMatched = new Set(matched);
        nextMatched.add(cards[i1].picId);
        setMatched(nextMatched);
        setFlipped([]);
        sfx.match();
        const pct = Math.round((nextMatched.size / pairCount) * 100);
        onProgressRef.current?.(pct);
        if (nextMatched.size === pairCount && !doneRef.current) {
          doneRef.current = true;
          sfx.win();
          setTimeout(() => onCompleteRef.current?.(), 250);
        }
      } else {
        const delay = difficulty === 'hard' ? 520 : 750;
        hideTimerRef.current = setTimeout(() => {
          setFlipped([]);
        }, delay);
      }
    }
  };

  return (
    <div className="w-full max-w-[580px] select-none">
      <div className="flex items-center justify-between mb-2.5 text-xs font-bold text-slate-700">
        <span className="bg-slate-100 border border-slate-300 px-3 py-1 rounded-full">
          Đã ghép: <strong className="text-emerald-600">{matched.size}</strong> / {pairCount} cặp
        </span>
        <span className="text-slate-500">Chạm nhanh để lật thẻ 3D</span>
      </div>

      <div className={`grid ${colsClass} gap-2 sm:gap-2.5`}>
        {cards.map((card, idx) => {
          const isOpen = flipped.includes(idx) || matched.has(card.picId);
          const isDone = matched.has(card.picId);
          const { pic } = card;

          return (
            <button
              key={card.uid}
              type="button"
              onPointerDown={(e) => handleCardPress(e, idx)}
              className="aspect-square touch-manipulation focus:outline-none group"
              style={{ perspective: '800px' }}
            >
              <div
                className="relative w-full h-full transition-transform duration-300 ease-out"
                style={{
                  transformStyle: 'preserve-3d',
                  transform: isOpen ? 'rotateY(180deg)' : 'rotateY(0deg)',
                }}
              >
                <div
                  className="absolute inset-0 rounded-2xl border-2 border-slate-700 bg-gradient-to-br from-slate-800 to-slate-950 group-hover:border-cyan-400 flex items-center justify-center shadow-md"
                  style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
                >
                  <div className="w-8 h-8 rounded-full bg-slate-800/80 border border-cyan-500/40 flex items-center justify-center">
                    <Sparkles className="w-4 h-4 text-cyan-400/80" />
                  </div>
                </div>

                <div
                  className={`absolute inset-0 rounded-2xl border-2 bg-gradient-to-br ${pic.bg} flex flex-col items-center justify-center p-1 overflow-hidden ${
                    isDone
                      ? 'border-emerald-300 opacity-85 shadow-[0_0_12px_rgba(52,211,153,0.45)]'
                      : `${pic.ring} shadow-[0_0_16px_rgba(34,211,238,0.5)]`
                  }`}
                  style={{
                    backfaceVisibility: 'hidden',
                    WebkitBackfaceVisibility: 'hidden',
                    transform: 'rotateY(180deg)',
                  }}
                >
                  <span className="text-2xl sm:text-3xl drop-shadow-md leading-none">{pic.art}</span>
                  <span className="text-[9px] sm:text-[10px] font-black text-white/95 mt-1 truncate max-w-full drop-shadow">
                    {pic.label}
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// 7. MINI-GAME 3: ĐỔ ỐNG MÀU (WATER SORT PUZZLE - 8/10 COLORS + POUR FX)
// ============================================================================
const TUBE_CAPACITY = 4;

function generateSolvableWaterSort(colorCount, emptyCount, seed) {
  const rng = mulberry32(seed || Date.now());
  const tubes = [];
  for (let c = 0; c < colorCount; c++) {
    tubes.push([c, c, c, c]);
  }
  for (let e = 0; e < emptyCount; e++) {
    tubes.push([]);
  }

  const steps = colorCount * 28;
  for (let s = 0; s < steps; s++) {
    const nonEmpty = [];
    const notFull = [];
    tubes.forEach((t, idx) => {
      if (t.length > 0) nonEmpty.push(idx);
      if (t.length < TUBE_CAPACITY) notFull.push(idx);
    });
    const from = nonEmpty[Math.floor(rng() * nonEmpty.length)];
    const validTargets = notFull.filter((idx) => idx !== from);
    if (!validTargets.length) continue;
    const to = validTargets[Math.floor(rng() * validTargets.length)];
    tubes[to].push(tubes[from].pop());
  }

  const filled = tubes.filter((t) => t.length > 0);
  const empties = tubes.filter((t) => t.length === 0);
  while (empties.length < emptyCount && filled.length > colorCount) {
    const sparseIdx = filled.findIndex((t) => t.length < TUBE_CAPACITY);
    if (sparseIdx === -1) break;
    const sparse = filled.splice(sparseIdx, 1)[0];
    while (sparse.length > 0) {
      const target = filled.find((t) => t.length < TUBE_CAPACITY);
      if (target) target.push(sparse.pop());
      else break;
    }
    empties.push([]);
  }
  return [...filled, ...empties];
}

function isTubeSolved(tube) {
  return tube.length === 0 || (tube.length === TUBE_CAPACITY && tube.every((c) => c === tube[0]));
}

function WaterSortGame({ difficulty, themeIndex = 0, seed = 12345, onProgress, onComplete }) {
  const { colorCount, emptyCount } = useMemo(() => {
    if (difficulty === 'easy') return { colorCount: 8, emptyCount: 2 };
    if (difficulty === 'medium') return { colorCount: 10, emptyCount: 2 };
    return { colorCount: 10, emptyCount: 1 };
  }, [difficulty]);

  const onProgressRef = useRef(onProgress);
  const onCompleteRef = useRef(onComplete);
  useEffect(() => {
    onProgressRef.current = onProgress;
    onCompleteRef.current = onComplete;
  }, [onProgress, onComplete]);

  const palette = ARENA_THEMES[themeIndex % ARENA_THEMES.length].waterColors;
  const initialTubes = useMemo(
    () => generateSolvableWaterSort(colorCount, emptyCount, seed),
    [colorCount, emptyCount, seed]
  );

  const [tubes, setTubes] = useState(initialTubes);
  const [history, setHistory] = useState([]);
  const [selected, setSelected] = useState(null);
  const [pouring, setPouring] = useState(null);
  const doneRef = useRef(false);

  useEffect(() => {
    doneRef.current = false;
    setTubes(initialTubes.map((t) => [...t]));
    setHistory([]);
    setSelected(null);
    setPouring(null);
    onProgressRef.current?.(0);
  }, [initialTubes]);

  const evaluateProgress = useCallback(
    (nextTubes) => {
      const solvedFull = nextTubes.filter((t) => t.length === TUBE_CAPACITY && t.every((c) => c === t[0])).length;
      const pct = Math.round((solvedFull / colorCount) * 100);
      onProgressRef.current?.(pct);
      if (nextTubes.every(isTubeSolved) && !doneRef.current) {
        doneRef.current = true;
        sfx.win();
        setTimeout(() => onCompleteRef.current?.(), 350);
      }
    },
    [colorCount]
  );

  const handleTubeClick = (idx) => {
    if (doneRef.current || pouring) return;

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

    const src = tubes[selected];
    const dst = tubes[idx];
    const topColor = src[src.length - 1];
    const canPour =
      src.length > 0 &&
      dst.length < TUBE_CAPACITY &&
      (dst.length === 0 || dst[dst.length - 1] === topColor);

    if (!canPour) {
      sfx.wrong();
      setSelected(tubes[idx].length > 0 ? idx : null);
      return;
    }

    let count = 0;
    for (let i = src.length - 1; i >= 0; i--) {
      if (src[i] === topColor) count++;
      else break;
    }
    const moveCount = Math.min(count, TUBE_CAPACITY - dst.length);

    sfx.pour();
    setPouring({ from: selected, to: idx, color: palette[topColor % palette.length] });

    const prevSnapshot = tubes.map((t) => [...t]);
    const nextTubes = tubes.map((t) => [...t]);
    for (let k = 0; k < moveCount; k++) {
      nextTubes[idx].push(nextTubes[selected].pop());
    }

    setTimeout(() => {
      setHistory((h) => [...h.slice(-25), prevSnapshot]);
      setTubes(nextTubes);
      setSelected(null);
      setPouring(null);
      evaluateProgress(nextTubes);
    }, 220);
  };

  const handleUndo = () => {
    if (!history.length || pouring) return;
    sfx.click();
    const last = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setTubes(last);
    setSelected(null);
    evaluateProgress(last);
  };

  const handleReset = () => {
    if (pouring) return;
    sfx.click();
    setTubes(initialTubes.map((t) => [...t]));
    setHistory([]);
    setSelected(null);
    onProgressRef.current?.(0);
  };

  return (
    <div className="w-full max-w-[620px] flex flex-col items-center select-none">
      <div className="w-full flex items-center justify-between mb-3">
        <span className="text-xs font-bold text-slate-700 bg-slate-100 border border-slate-300 px-3 py-1 rounded-full">
          {colorCount} màu • {emptyCount} ống rỗng
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleUndo}
            disabled={!history.length}
            className="px-3 py-1 rounded-full text-xs font-bold bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 disabled:opacity-40 flex items-center gap-1"
          >
            <Undo2 className="w-3.5 h-3.5" /> Hoàn tác
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="px-3 py-1 rounded-full text-xs font-bold bg-rose-50 border border-rose-300 text-rose-700 hover:bg-rose-100 flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Chơi lại
          </button>
        </div>
      </div>

      <div className="w-full rounded-2xl bg-[#0b1528] border-2 border-slate-800 p-4 sm:p-5 flex flex-wrap justify-center gap-x-4 gap-y-6">
        {tubes.map((tube, idx) => {
          const isSel = selected === idx;
          const isPourFrom = pouring?.from === idx;
          const isPourTo = pouring?.to === idx;
          const solved = tube.length === TUBE_CAPACITY && tube.every((c) => c === tube[0]);

          return (
            <button
              key={idx}
              type="button"
              onClick={() => handleTubeClick(idx)}
              className={`relative w-12 sm:w-14 h-36 sm:h-40 rounded-b-3xl rounded-t-md border-2 transition-all duration-200 flex flex-col-reverse overflow-visible focus:outline-none ${
                isPourFrom
                  ? '-translate-y-5 rotate-12 border-cyan-300 shadow-[0_0_20px_rgba(34,211,238,0.7)]'
                  : isPourTo
                  ? 'border-emerald-300 shadow-[0_0_22px_rgba(52,211,153,0.75)] scale-105'
                  : isSel
                  ? '-translate-y-4 border-cyan-400 shadow-[0_0_18px_rgba(34,211,238,0.6)]'
                  : solved
                  ? 'border-emerald-400/80 shadow-[0_0_12px_rgba(16,185,129,0.35)]'
                  : 'border-slate-500/70 hover:border-cyan-300/80'
              } bg-slate-900/70`}
            >
              {isPourTo && (
                <div
                  className="absolute -top-6 left-1/2 -translate-x-1/2 w-2 h-12 rounded-full animate-pulse pointer-events-none"
                  style={{
                    backgroundColor: pouring.color,
                    boxShadow: `0 0 14px ${pouring.color}`,
                  }}
                />
              )}

              <div className="absolute -top-1.5 -left-1 -right-1 h-2 rounded-full bg-slate-400/40 border border-slate-300/50 pointer-events-none" />

              <div className="w-full h-full rounded-b-[20px] overflow-hidden flex flex-col-reverse p-0.5 gap-0.5">
                {tube.map((colorIdx, layerIdx) => (
                  <div
                    key={layerIdx}
                    className="w-full h-1/4 rounded-sm transition-all duration-200"
                    style={{
                      backgroundColor: palette[colorIdx % palette.length],
                      boxShadow: `inset 0 2px 4px rgba(255,255,255,0.35)`,
                    }}
                  />
                ))}
              </div>

              {solved && (
                <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[11px] font-black text-emerald-400">
                  ✓
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// 8. MINI-GAME 4: TÌM LỐI THOÁT (SLIDING BLOCK ESCAPE 6x6)
// ============================================================================
const ESCAPE_LEVELS = {
  easy: {
    optimal: 8,
    blocks: [
      { id: 'target', x: 1, y: 2, len: 2, dir: 'h', isTarget: true, color: '#f97316' },
      { id: 'b1', x: 0, y: 0, len: 2, dir: 'h', color: '#38bdf8' },
      { id: 'b2', x: 0, y: 1, len: 3, dir: 'v', color: '#a855f7' },
      { id: 'b3', x: 3, y: 1, len: 3, dir: 'v', color: '#22c55e' },
      { id: 'b4', x: 5, y: 0, len: 3, dir: 'v', color: '#eab308' },
      { id: 'b5', x: 2, y: 4, len: 2, dir: 'h', color: '#ec4899' },
      { id: 'b6', x: 4, y: 4, len: 2, dir: 'h', color: '#06b6d4' },
    ],
  },
  medium: {
    optimal: 14,
    blocks: [
      { id: 'target', x: 0, y: 2, len: 2, dir: 'h', isTarget: true, color: '#f97316' },
      { id: 'b1', x: 0, y: 0, len: 2, dir: 'v', color: '#38bdf8' },
      { id: 'b2', x: 1, y: 0, len: 2, dir: 'h', color: '#a855f7' },
      { id: 'b3', x: 2, y: 1, len: 3, dir: 'v', color: '#22c55e' },
      { id: 'b4', x: 4, y: 0, len: 3, dir: 'v', color: '#eab308' },
      { id: 'b5', x: 5, y: 1, len: 3, dir: 'v', color: '#ec4899' },
      { id: 'b6', x: 0, y: 4, len: 3, dir: 'h', color: '#06b6d4' },
      { id: 'b7', x: 3, y: 3, len: 2, dir: 'v', color: '#818cf8' },
      { id: 'b8', x: 3, y: 5, len: 3, dir: 'h', color: '#34d399' },
    ],
  },
  hard: {
    optimal: 22,
    blocks: [
      { id: 'target', x: 1, y: 2, len: 2, dir: 'h', isTarget: true, color: '#f97316' },
      { id: 'b1', x: 0, y: 0, len: 2, dir: 'h', color: '#38bdf8' },
      { id: 'b2', x: 2, y: 0, len: 2, dir: 'v', color: '#a855f7' },
      { id: 'b3', x: 3, y: 0, len: 3, dir: 'v', color: '#22c55e' },
      { id: 'b4', x: 0, y: 1, len: 3, dir: 'v', color: '#eab308' },
      { id: 'b5', x: 5, y: 1, len: 3, dir: 'v', color: '#ec4899' },
      { id: 'b6', x: 1, y: 3, len: 2, dir: 'h', color: '#06b6d4' },
      { id: 'b7', x: 0, y: 4, len: 2, dir: 'v', color: '#818cf8' },
      { id: 'b8', x: 2, y: 4, len: 2, dir: 'v', color: '#fb7185' },
      { id: 'b9', x: 3, y: 4, len: 2, dir: 'h', color: '#34d399' },
      { id: 'b10', x: 3, y: 5, len: 3, dir: 'h', color: '#facc15' },
    ],
  },
};

function SlidingEscapeGame({ difficulty, onProgress, onComplete }) {
  const level = ESCAPE_LEVELS[difficulty] || ESCAPE_LEVELS.medium;
  const onProgressRef = useRef(onProgress);
  const onCompleteRef = useRef(onComplete);
  useEffect(() => {
    onProgressRef.current = onProgress;
    onCompleteRef.current = onComplete;
  }, [onProgress, onComplete]);

  const [blocks, setBlocks] = useState(() => level.blocks.map((b) => ({ ...b })));
  const [moves, setMoves] = useState(0);
  const [exiting, setExiting] = useState(false);
  const [dragVisual, setDragVisual] = useState(null);
  const dragRef = useRef(null);
  const gridRef = useRef(null);
  const doneRef = useRef(false);

  useEffect(() => {
    doneRef.current = false;
    dragRef.current = null;
    setBlocks(level.blocks.map((b) => ({ ...b })));
    setMoves(0);
    setExiting(false);
    setDragVisual(null);
    onProgressRef.current?.(0);
  }, [level]);

  const buildOccupancy = useCallback((list, ignoreId) => {
    const grid = Array.from({ length: 6 }, () => Array(6).fill(false));
    list.forEach((b) => {
      if (b.id === ignoreId) return;
      for (let i = 0; i < b.len; i++) {
        const cx = b.dir === 'h' ? b.x + i : b.x;
        const cy = b.dir === 'v' ? b.y + i : b.y;
        if (cx >= 0 && cx < 6 && cy >= 0 && cy < 6) grid[cy][cx] = true;
      }
    });
    return grid;
  }, []);

  const getBounds = useCallback(
    (block, list) => {
      const occ = buildOccupancy(list, block.id);
      if (block.dir === 'h') {
        let minX = block.x;
        while (minX > 0 && !occ[block.y][minX - 1]) minX--;
        let maxX = block.x;
        while (maxX + block.len < 6 && !occ[block.y][maxX + block.len]) maxX++;
        return { min: minX, max: maxX };
      } else {
        let minY = block.y;
        while (minY > 0 && !occ[minY - 1][block.x]) minY--;
        let maxY = block.y;
        while (maxY + block.len < 6 && !occ[maxY + block.len][block.x]) maxY++;
        return { min: minY, max: maxY };
      }
    },
    [buildOccupancy]
  );

  const handlePointerDown = (e, block) => {
    if (doneRef.current || exiting || !gridRef.current) return;
    e.preventDefault();
    const rect = gridRef.current.getBoundingClientRect();
    const cellPx = rect.width / 6;
    const bounds = getBounds(block, blocks);
    const origPos = block.dir === 'h' ? block.x : block.y;

    dragRef.current = {
      id: block.id,
      dir: block.dir,
      startClient: block.dir === 'h' ? e.clientX : e.clientY,
      origPos,
      currentPos: origPos,
      min: bounds.min,
      max: bounds.max,
      cellPx,
    };
    setDragVisual({ id: block.id, dir: block.dir, pos: origPos });
  };

  useEffect(() => {
    const onMove = (e) => {
      const d = dragRef.current;
      if (!d) return;
      const deltaPx = (d.dir === 'h' ? e.clientX : e.clientY) - d.startClient;
      const rawPos = d.origPos + deltaPx / d.cellPx;
      const clamped = Math.max(d.min, Math.min(d.max, rawPos));
      d.currentPos = clamped;
      setDragVisual({ id: d.id, dir: d.dir, pos: clamped });
    };

    const onUp = () => {
      const d = dragRef.current;
      if (!d) return;
      dragRef.current = null;
      setDragVisual(null);

      const snapped = Math.round(d.currentPos);
      if (snapped !== d.origPos) {
        sfx.slide();
        setMoves((m) => m + 1);
      }

      setBlocks((prev) => {
        const next = prev.map((b) =>
          b.id === d.id
            ? b.dir === 'h'
              ? { ...b, x: snapped }
              : { ...b, y: snapped }
            : b
        );
        const target = next.find((b) => b.isTarget);
        if (target) {
          const pct = Math.min(95, Math.round(((target.x + 1) / 5) * 90));
          onProgressRef.current?.(pct);
          if (target.x === 4 && !doneRef.current) {
            doneRef.current = true;
            setExiting(true);
            onProgressRef.current?.(100);
            sfx.win();
            setTimeout(() => onCompleteRef.current?.(), 520);
          }
        }
        return next;
      });
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, []);

  return (
    <div className="flex flex-col items-center w-full select-none">
      <div className="w-full max-w-[400px] flex items-center justify-between mb-3 text-xs font-bold">
        <div className="flex items-center gap-2">
          <span className="bg-slate-900 text-cyan-300 border border-cyan-500/40 px-3 py-1 rounded-full">
            Bước: <strong>{moves}</strong>
          </span>
          <span className="bg-slate-100 text-slate-700 border border-slate-300 px-3 py-1 rounded-full">
            Tối ưu: <strong>{level.optimal}</strong>
          </span>
        </div>
        <button
          type="button"
          onClick={() => {
            sfx.click();
            setBlocks(level.blocks.map((b) => ({ ...b })));
            setMoves(0);
            onProgressRef.current?.(0);
          }}
          className="px-3 py-1 rounded-full bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 flex items-center gap-1"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Chơi lại
        </button>
      </div>

      <div className="relative flex items-center">
        <div
          ref={gridRef}
          className="relative w-[300px] h-[300px] sm:w-[360px] sm:h-[360px] rounded-2xl bg-[#071124] border-2 border-cyan-400/80 shadow-[0_0_28px_rgba(34,211,238,0.28)] overflow-hidden touch-none"
        >
          <div className="grid grid-cols-6 grid-rows-6 w-full h-full">
            {Array.from({ length: 36 }).map((_, i) => {
              const row = Math.floor(i / 6);
              return (
                <div
                  key={i}
                  className={`border border-slate-800/80 flex items-center justify-center ${
                    row === 2 ? 'bg-orange-500/5' : ''
                  }`}
                >
                  {row === 2 && <span className="text-orange-500/25 text-xs font-black animate-pulse">›</span>}
                </div>
              );
            })}
          </div>

          {blocks.map((b) => {
            const isDragged = dragVisual?.id === b.id;
            const posX = isDragged && b.dir === 'h' ? dragVisual.pos : b.x;
            const posY = isDragged && b.dir === 'v' ? dragVisual.pos : b.y;
            const finalX = b.isTarget && exiting ? 6.2 : posX;

            return (
              <div
                key={b.id}
                onPointerDown={(e) => handlePointerDown(e, b)}
                className={`absolute p-1 cursor-grab active:cursor-grabbing ${
                  isDragged ? 'z-30' : 'z-20 transition-all duration-150'
                }`}
                style={{
                  left: `${(finalX / 6) * 100}%`,
                  top: `${(posY / 6) * 100}%`,
                  width: `${((b.dir === 'h' ? b.len : 1) / 6) * 100}%`,
                  height: `${((b.dir === 'v' ? b.len : 1) / 6) * 100}%`,
                }}
              >
                <div
                  className="w-full h-full rounded-xl flex items-center justify-center font-black text-white border-2"
                  style={{
                    background: b.isTarget
                      ? 'linear-gradient(135deg, #f97316, #dc2626)'
                      : `linear-gradient(135deg, ${b.color}cc, ${b.color}66)`,
                    borderColor: b.isTarget ? '#fed7aa' : b.color,
                    boxShadow: isDragged
                      ? `0 0 22px ${b.color}`
                      : b.isTarget
                      ? '0 0 18px rgba(249,115,22,0.8)'
                      : `0 0 10px ${b.color}55`,
                  }}
                >
                  {b.isTarget && <span className="text-lg tracking-widest drop-shadow">▶▶</span>}
                </div>
              </div>
            );
          })}
        </div>

        <div
          className="ml-1.5 px-2 py-2 rounded-r-xl bg-gradient-to-r from-orange-600 to-red-600 text-white text-[10px] sm:text-xs font-black tracking-wider shadow-[0_0_18px_rgba(249,115,22,0.8)] animate-pulse"
          style={{ transform: 'translateY(-16.6%)' }}
        >
          LỐI RA &gt;&gt;&gt;
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 9. MINI-GAME 5: NỐI HÌNH POKÉMON (ONET CONNECT / PIKACHU)
// ============================================================================
const POKEMON_TILES = [
  { id: 25, name: 'Pikachu', emoji: '⚡' },
  { id: 1, name: 'Bulbasaur', emoji: '🌱' },
  { id: 4, name: 'Charmander', emoji: '🔥' },
  { id: 7, name: 'Squirtle', emoji: '💧' },
  { id: 133, name: 'Eevee', emoji: '🦊' },
  { id: 94, name: 'Gengar', emoji: '👻' },
  { id: 143, name: 'Snorlax', emoji: '💤' },
  { id: 150, name: 'Mewtwo', emoji: '🔮' },
  { id: 6, name: 'Charizard', emoji: '🐉' },
  { id: 448, name: 'Lucario', emoji: '🥋' },
  { id: 39, name: 'Jigglypuff', emoji: '🎤' },
  { id: 52, name: 'Meowth', emoji: '🐱' },
  { id: 54, name: 'Psyduck', emoji: '🦆' },
  { id: 131, name: 'Lapras', emoji: '🦕' },
  { id: 149, name: 'Dragonite', emoji: '🐲' },
  { id: 151, name: 'Mew', emoji: '✨' },
  { id: 175, name: 'Togepi', emoji: '🥚' },
  { id: 282, name: 'Gardevoir', emoji: '🌸' },
  { id: 384, name: 'Rayquaza', emoji: '🌪️' },
  { id: 658, name: 'Greninja', emoji: '🐸' },
  { id: 9, name: 'Blastoise', emoji: '🐢' },
  { id: 3, name: 'Venusaur', emoji: '🌺' },
  { id: 59, name: 'Arcanine', emoji: '🐕' },
  { id: 130, name: 'Gyarados', emoji: '🌊' },
  { id: 212, name: 'Scizor', emoji: '🦀' },
  { id: 248, name: 'Tyranitar', emoji: '🦖' },
  { id: 376, name: 'Metagross', emoji: '🤖' },
  { id: 445, name: 'Garchomp', emoji: '🦈' },
];

function findOnetPath(board, r1, c1, r2, c2) {
  const rows = board.length;
  const cols = board[0].length;
  if (r1 === r2 && c1 === c2) return null;
  if (board[r1][c1] === null || board[r1][c1] !== board[r2][c2]) return null;

  const P_ROWS = rows + 2;
  const P_COLS = cols + 2;
  const sr = r1 + 1;
  const sc = c1 + 1;
  const tr = r2 + 1;
  const tc = c2 + 1;

  const isFree = (r, c) => {
    if (r === tr && c === tc) return true;
    if (r === 0 || r === P_ROWS - 1 || c === 0 || c === P_COLS - 1) return true;
    return board[r - 1][c - 1] === null;
  };

  const dr = [-1, 0, 1, 0];
  const dc = [0, 1, 0, -1];
  const visited = Array.from({ length: P_ROWS }, () =>
    Array.from({ length: P_COLS }, () => Array(4).fill(99))
  );

  const queue = [];
  for (let d = 0; d < 4; d++) {
    const nr = sr + dr[d];
    const nc = sc + dc[d];
    if (nr >= 0 && nr < P_ROWS && nc >= 0 && nc < P_COLS && isFree(nr, nc)) {
      visited[nr][nc][d] = 0;
      queue.push({ r: nr, c: nc, d, turns: 0, path: [[sr, sc], [nr, nc]] });
    }
  }

  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    if (cur.r === tr && cur.c === tc) return cur.path;

    for (let nd = 0; nd < 4; nd++) {
      const nt = cur.d === nd ? cur.turns : cur.turns + 1;
      if (nt > 2) continue;
      const nr = cur.r + dr[nd];
      const nc = cur.c + dc[nd];
      if (nr < 0 || nr >= P_ROWS || nc < 0 || nc >= P_COLS) continue;
      if (!isFree(nr, nc)) continue;
      if (visited[nr][nc][nd] <= nt) continue;
      visited[nr][nc][nd] = nt;
      queue.push({
        r: nr,
        c: nc,
        d: nd,
        turns: nt,
        path: cur.d === nd ? [...cur.path.slice(0, -1), [nr, nc]] : [...cur.path, [nr, nc]],
      });
    }
  }
  return null;
}

function findAnyValidPair(board) {
  const byType = {};
  for (let r = 0; r < board.length; r++) {
    for (let c = 0; c < board[0].length; c++) {
      const val = board[r][c];
      if (val !== null) {
        if (!byType[val]) byType[val] = [];
        byType[val].push([r, c]);
      }
    }
  }
  for (const list of Object.values(byType)) {
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const path = findOnetPath(board, list[i][0], list[i][1], list[j][0], list[j][1]);
        if (path) return { a: list[i], b: list[j], path };
      }
    }
  }
  return null;
}

function shuffleRemainingBoard(board) {
  const coords = [];
  const vals = [];
  for (let r = 0; r < board.length; r++) {
    for (let c = 0; c < board[0].length; c++) {
      if (board[r][c] !== null) {
        coords.push([r, c]);
        vals.push(board[r][c]);
      }
    }
  }
  for (let i = vals.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [vals[i], vals[j]] = [vals[j], vals[i]];
  }
  const next = board.map((row) => [...row]);
  coords.forEach(([r, c], idx) => {
    next[r][c] = vals[idx];
  });
  return next;
}

function applyGravity(board, dir) {
  if (!dir || dir === 'none') return board;
  const rows = board.length;
  const cols = board[0].length;
  const next = Array.from({ length: rows }, () => Array(cols).fill(null));

  if (dir === 'down') {
    for (let c = 0; c < cols; c++) {
      let writeR = rows - 1;
      for (let r = rows - 1; r >= 0; r--) {
        if (board[r][c] !== null) next[writeR--][c] = board[r][c];
      }
    }
  } else if (dir === 'up') {
    for (let c = 0; c < cols; c++) {
      let writeR = 0;
      for (let r = 0; r < rows; r++) {
        if (board[r][c] !== null) next[writeR++][c] = board[r][c];
      }
    }
  } else if (dir === 'left') {
    for (let r = 0; r < rows; r++) {
      let writeC = 0;
      for (let c = 0; c < cols; c++) {
        if (board[r][c] !== null) next[r][writeC++] = board[r][c];
      }
    }
  } else if (dir === 'right') {
    for (let r = 0; r < rows; r++) {
      let writeC = cols - 1;
      for (let c = cols - 1; c >= 0; c--) {
        if (board[r][c] !== null) next[r][writeC--] = board[r][c];
      }
    }
  }
  return next;
}

function OnetConnectGame({ difficulty, seed = 9999, onProgress, onComplete, onPenalty }) {
  const config = useMemo(() => {
    if (difficulty === 'easy') return { rows: 6, cols: 8, types: 12, gravity: 'none' };
    if (difficulty === 'medium') return { rows: 8, cols: 12, types: 18, gravity: 'down' };
    const dirs = ['left', 'right', 'up', 'down'];
    return { rows: 9, cols: 16, types: 28, gravity: dirs[seed % dirs.length] };
  }, [difficulty, seed]);

  const onProgressRef = useRef(onProgress);
  const onCompleteRef = useRef(onComplete);
  useEffect(() => {
    onProgressRef.current = onProgress;
    onCompleteRef.current = onComplete;
  }, [onProgress, onComplete]);

  const totalPairs = (config.rows * config.cols) / 2;
  const [board, setBoard] = useState([]);
  const [selected, setSelected] = useState(null);
  const [beamPath, setBeamPath] = useState(null);
  const [hintPair, setHintPair] = useState(null);
  const [shufflesLeft, setShufflesLeft] = useState(3);
  const [hintsLeft, setHintsLeft] = useState(2);
  const [notice, setNotice] = useState('');
  const [failedImgs, setFailedImgs] = useState({});
  const doneRef = useRef(false);

  useEffect(() => {
    doneRef.current = false;
    const rng = mulberry32(seed);
    const vals = [];
    for (let i = 0; i < totalPairs; i++) {
      const t = i % config.types;
      vals.push(t, t);
    }
    for (let i = vals.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [vals[i], vals[j]] = [vals[j], vals[i]];
    }
    let grid = Array.from({ length: config.rows }, (_, r) =>
      Array.from({ length: config.cols }, (_, c) => vals[r * config.cols + c])
    );
    if (!findAnyValidPair(grid)) grid = shuffleRemainingBoard(grid);
    setBoard(grid);
    setSelected(null);
    setBeamPath(null);
    setHintPair(null);
    setShufflesLeft(3);
    setHintsLeft(2);
    onProgressRef.current?.(0);
  }, [config, seed, totalPairs]);

  const remainingPairs = useMemo(() => {
    let count = 0;
    board.forEach((row) => row.forEach((v) => { if (v !== null) count++; }));
    return count / 2;
  }, [board]);

  const showNotice = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 1800);
  };

  const handleTileClick = (r, c) => {
    if (doneRef.current || beamPath) return;
    if (board[r]?.[c] === null || board[r]?.[c] === undefined) return;

    if (!selected) {
      sfx.click();
      setSelected([r, c]);
      return;
    }

    if (selected[0] === r && selected[1] === c) {
      setSelected(null);
      return;
    }

    const path = findOnetPath(board, selected[0], selected[1], r, c);
    if (!path) {
      sfx.wrong();
      setSelected([r, c]);
      return;
    }

    sfx.match();
    setBeamPath(path);
    setHintPair(null);
    const [r1, c1] = selected;
    setSelected(null);

    setTimeout(() => {
      setBoard((prev) => {
        const cleared = prev.map((row) => [...row]);
        cleared[r1][c1] = null;
        cleared[r][c] = null;
        let next = applyGravity(cleared, config.gravity);

        let leftCount = 0;
        next.forEach((row) => row.forEach((v) => { if (v !== null) leftCount++; }));
        const pct = Math.round(((totalPairs - leftCount / 2) / totalPairs) * 100);
        onProgressRef.current?.(pct);

        if (leftCount === 0 && !doneRef.current) {
          doneRef.current = true;
          sfx.win();
          setTimeout(() => onCompleteRef.current?.(), 250);
          return next;
        }

        if (leftCount > 0 && !findAnyValidPair(next)) {
          let tries = 0;
          while (!findAnyValidPair(next) && tries < 10) {
            next = shuffleRemainingBoard(next);
            tries++;
          }
          showNotice('Tự động đảo vị trí!');
        }
        return next;
      });
      setBeamPath(null);
    }, 240);
  };

  const handleManualShuffle = () => {
    if (shufflesLeft <= 0 || doneRef.current) return;
    sfx.click();
    setShufflesLeft((s) => s - 1);
    setSelected(null);
    setHintPair(null);
    setBoard((prev) => {
      let next = shuffleRemainingBoard(prev);
      let tries = 0;
      while (!findAnyValidPair(next) && tries < 10) {
        next = shuffleRemainingBoard(next);
        tries++;
      }
      return next;
    });
  };

  const handleHint = () => {
    if (hintsLeft <= 0 || doneRef.current) return;
    const found = findAnyValidPair(board);
    if (!found) return;
    sfx.radar();
    setHintsLeft((h) => h - 1);
    setHintPair([found.a, found.b]);
    if (onPenalty) onPenalty(2);
    showNotice('Gợi ý (+2s)');
  };

  const pRows = config.rows + 2;
  const pCols = config.cols + 2;

  return (
    <div className="w-full flex flex-col items-center select-none">
      <div className="w-full max-w-[680px] flex flex-wrap items-center justify-between gap-2 mb-2 text-xs font-bold">
        <span className="bg-slate-100 border border-slate-300 text-slate-700 px-3 py-1 rounded-full">
          Còn lại: <strong className="text-emerald-600">{remainingPairs}</strong> cặp
          {config.gravity !== 'none' && (
            <span className="ml-2 text-cyan-700">• Dồn: {config.gravity.toUpperCase()}</span>
          )}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleManualShuffle}
            disabled={shufflesLeft <= 0}
            className="px-2.5 py-1 rounded-full bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 disabled:opacity-40 flex items-center gap-1"
          >
            <Shuffle className="w-3.5 h-3.5" /> Đảo ({shufflesLeft})
          </button>
          <button
            type="button"
            onClick={handleHint}
            disabled={hintsLeft <= 0}
            className="px-2.5 py-1 rounded-full bg-amber-50 border border-amber-400 text-amber-800 hover:bg-amber-100 disabled:opacity-40 flex items-center gap-1"
          >
            <Lightbulb className="w-3.5 h-3.5" /> Gợi ý ({hintsLeft})
          </button>
        </div>
      </div>

      {notice && (
        <div className="mb-1.5 px-3 py-0.5 rounded-full bg-emerald-500 text-white text-xs font-black animate-bounce">
          {notice}
        </div>
      )}

      <div className="relative w-full max-w-[680px] rounded-2xl bg-[#071225] border-2 border-cyan-500/60 p-2 sm:p-3 overflow-x-auto">
        <div
          className="relative mx-auto"
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${pCols}, minmax(0, 1fr))`,
            gap: difficulty === 'hard' ? '2px' : '4px',
            minWidth: difficulty === 'hard' ? '520px' : 'auto',
          }}
        >
          {beamPath && (
            <svg
              viewBox={`0 0 ${pCols * 100} ${pRows * 100}`}
              className="absolute inset-0 w-full h-full pointer-events-none z-30"
              preserveAspectRatio="none"
            >
              <polyline
                fill="none"
                stroke="#4ade80"
                strokeWidth="18"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={beamPath.map(([r, c]) => `${c * 100 + 50},${r * 100 + 50}`).join(' ')}
                style={{ filter: 'drop-shadow(0 0 10px #22c55e)' }}
              />
            </svg>
          )}

          {Array.from({ length: pRows }).map((_, pr) =>
            Array.from({ length: pCols }).map((__, pc) => {
              const isBorder = pr === 0 || pr === pRows - 1 || pc === 0 || pc === pCols - 1;
              if (isBorder) {
                return <div key={`${pr}-${pc}`} className="aspect-square pointer-events-none" />;
              }
              const r = pr - 1;
              const c = pc - 1;
              const val = board[r]?.[c];
              if (val === null || val === undefined) {
                return <div key={`${pr}-${pc}`} className="aspect-square" />;
              }
              const poke = POKEMON_TILES[val % POKEMON_TILES.length];
              const isSel = selected && selected[0] === r && selected[1] === c;
              const isHint =
                hintPair &&
                ((hintPair[0][0] === r && hintPair[0][1] === c) ||
                  (hintPair[1][0] === r && hintPair[1][1] === c));

              return (
                <button
                  key={`${pr}-${pc}`}
                  type="button"
                  onClick={() => handleTileClick(r, c)}
                  title={poke.name}
                  className={`aspect-square rounded-lg border flex items-center justify-center p-0.5 transition-all ${
                    isSel
                      ? 'bg-pink-500/30 border-pink-400 scale-105 shadow-[0_0_12px_rgba(244,114,182,0.9)] z-20'
                      : isHint
                      ? 'bg-amber-400/30 border-amber-300 animate-pulse shadow-[0_0_12px_rgba(251,191,36,0.9)] z-20'
                      : 'bg-slate-800/90 border-slate-600/80 hover:border-cyan-400'
                  }`}
                >
                  {!failedImgs[poke.id] ? (
                    <img
                      src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${poke.id}.png`}
                      alt={poke.name}
                      onError={() => setFailedImgs((prev) => ({ ...prev, [poke.id]: true }))}
                      className="w-full h-full object-contain pointer-events-none"
                    />
                  ) : (
                    <span className="text-base sm:text-lg leading-none">{poke.emoji}</span>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 10. MINI-GAME 6: HẢI CHIẾN 1v1 (BATTLESHIP DUEL - TURN SWAP + SKILLS)
// ============================================================================
const FLEET_TEMPLATE = [
  { id: 'carrier', name: 'Tàu Sân Bay', size: 5 },
  { id: 'battleship', name: 'Thiết Giáp Hạm', size: 4 },
  { id: 'cruiser', name: 'Tàu Tuần Dương', size: 3 },
  { id: 'sub', name: 'Tàu Ngầm', size: 3 },
  { id: 'destroyer', name: 'Tàu Khu Trục', size: 2 },
];

const BS_SIZE = 10;

function randomPlaceFleet() {
  const grid = Array.from({ length: BS_SIZE }, () => Array(BS_SIZE).fill(null));
  const ships = [];
  for (const tpl of FLEET_TEMPLATE) {
    let placed = false;
    let tries = 0;
    while (!placed && tries < 200) {
      tries++;
      const horizontal = Math.random() > 0.5;
      const r = Math.floor(Math.random() * (horizontal ? BS_SIZE : BS_SIZE - tpl.size + 1));
      const c = Math.floor(Math.random() * (horizontal ? BS_SIZE - tpl.size + 1 : BS_SIZE));
      let ok = true;
      const cells = [];
      for (let i = 0; i < tpl.size; i++) {
        const nr = horizontal ? r : r + i;
        const nc = horizontal ? c + i : c;
        if (grid[nr][nc]) {
          ok = false;
          break;
        }
        cells.push([nr, nc]);
      }
      if (ok) {
        cells.forEach(([nr, nc]) => (grid[nr][nc] = tpl.id));
        ships.push({ ...tpl, cells });
        placed = true;
      }
    }
  }
  return { grid, ships };
}

function BattleshipDuel1v1({ playerName, onProgress, onComplete }) {
  const onProgressRef = useRef(onProgress);
  const onCompleteRef = useRef(onComplete);
  useEffect(() => {
    onProgressRef.current = onProgress;
    onCompleteRef.current = onComplete;
  }, [onProgress, onComplete]);

  const [phase, setPhase] = useState('setup');
  const [myGrid, setMyGrid] = useState(() => Array.from({ length: BS_SIZE }, () => Array(BS_SIZE).fill(null)));
  const [myShips, setMyShips] = useState([]);
  const [shipIdx, setShipIdx] = useState(0);
  const [horizontal, setHorizontal] = useState(true);

  const [enemyData, setEnemyData] = useState(() => randomPlaceFleet());
  const [myShots, setMyShots] = useState({});
  const [enemyShots, setEnemyShots] = useState({});
  const [turn, setTurn] = useState('player');
  const [energy, setEnergy] = useState(3);
  const [skill, setSkill] = useState('normal');
  const [airstrikeAxis, setAirstrikeAxis] = useState('row');
  const [sonarRevealed, setSonarRevealed] = useState({});
  const [combo, setCombo] = useState(0);
  const [banner, setBanner] = useState('Sắp xếp hạm đội của bạn!');
  const [hoverCell, setHoverCell] = useState(null);
  const [bomberAnim, setBomberAnim] = useState(null);

  const aiQueueRef = useRef([]);
  const doneRef = useRef(false);
  const totalTargets = FLEET_TEMPLATE.reduce((s, f) => s + f.size, 0);

  useEffect(() => {
    sfx.startBattleAmbience();
    return () => sfx.stopBattleAmbience();
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'r' || e.key === 'R') {
        if (phase === 'setup') setHorizontal((h) => !h);
        else if (skill === 'airstrike') setAirstrikeAxis((a) => (a === 'row' ? 'col' : 'row'));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, skill]);

  const getSunkShipIds = (ships, shotsMap) => {
    const sunk = new Set();
    ships.forEach((sh) => {
      if (sh.cells.every(([r, c]) => shotsMap[`${r},${c}`] === 'hit')) {
        sunk.add(sh.id);
      }
    });
    return sunk;
  };

  const enemySunkIds = useMemo(() => getSunkShipIds(enemyData.ships, myShots), [enemyData, myShots]);
  const mySunkIds = useMemo(() => getSunkShipIds(myShips, enemyShots), [myShips, enemyShots]);

  const handlePlaceShip = (r, c) => {
    if (phase !== 'setup' || shipIdx >= FLEET_TEMPLATE.length) return;
    const tpl = FLEET_TEMPLATE[shipIdx];
    const cells = [];
    for (let i = 0; i < tpl.size; i++) {
      const nr = horizontal ? r : r + i;
      const nc = horizontal ? c + i : c;
      if (nr >= BS_SIZE || nc >= BS_SIZE || myGrid[nr][nc]) {
        sfx.wrong();
        return;
      }
      cells.push([nr, nc]);
    }
    sfx.snap();
    const nextGrid = myGrid.map((row) => [...row]);
    cells.forEach(([nr, nc]) => (nextGrid[nr][nc] = tpl.id));
    setMyGrid(nextGrid);
    setMyShips((prev) => [...prev, { ...tpl, cells }]);
    setShipIdx((i) => i + 1);
  };

  const handleAutoSetup = () => {
    sfx.click();
    const { grid, ships } = randomPlaceFleet();
    setMyGrid(grid);
    setMyShips(ships);
    setShipIdx(FLEET_TEMPLATE.length);
  };

  const startBattle = () => {
    if (myShips.length < FLEET_TEMPLATE.length) return;
    sfx.cannon();
    setEnemyData(randomPlaceFleet());
    setPhase('battle');
    setTurn('player');
    setBanner('LƯỢT CỦA BẠN — Khai hỏa vào Radar địch!');
  };

  const fireAtEnemy = (r, c) => {
    if (phase !== 'battle' || turn !== 'player' || doneRef.current) return;

    if (skill === 'sonar') {
      if (energy < 3) return;
      sfx.radar();
      setEnergy((e) => e - 3);
      const revealed = {};
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < BS_SIZE && nc >= 0 && nc < BS_SIZE) {
            revealed[`${nr},${nc}`] = Boolean(enemyData.grid[nr][nc]);
          }
        }
      }
      setSonarRevealed(revealed);
      setSkill('normal');
      setBanner('Quét Sonar 3×3 hoàn tất! Hãy ngắm bắn ngay!');
      setTimeout(() => setSonarRevealed({}), 2500);
      return;
    }

    let targets = [[r, c]];
    if (skill === 'cluster') {
      if (energy < 5) return;
      setEnergy((e) => e - 5);
      targets = [
        [r, c],
        [r - 1, c],
        [r + 1, c],
        [r, c - 1],
        [r, c + 1],
      ].filter(([nr, nc]) => nr >= 0 && nr < BS_SIZE && nc >= 0 && nc < BS_SIZE);
      sfx.missile();
    } else if (skill === 'airstrike') {
      if (energy < 9) return;
      setEnergy((e) => e - 9);
      targets = Array.from({ length: BS_SIZE }, (_, i) => (airstrikeAxis === 'row' ? [r, i] : [i, c]));
      setBomberAnim({ axis: airstrikeAxis, index: airstrikeAxis === 'row' ? r : c });
      setTimeout(() => setBomberAnim(null), 700);
      sfx.missile();
    } else {
      if (myShots[`${r},${c}`]) return;
      sfx.cannon();
    }

    const nextShots = { ...myShots };
    let anyHit = false;
    let newHits = 0;

    targets.forEach(([nr, nc]) => {
      const key = `${nr},${nc}`;
      if (nextShots[key]) return;
      if (enemyData.grid[nr][nc]) {
        nextShots[key] = 'hit';
        anyHit = true;
        newHits++;
      } else {
        nextShots[key] = 'miss';
      }
    });

    setMyShots(nextShots);
    setSkill('normal');

    const prevSunk = getSunkShipIds(enemyData.ships, myShots).size;
    const afterSunk = getSunkShipIds(enemyData.ships, nextShots).size;
    const totalHits = Object.values(nextShots).filter((v) => v === 'hit').length;
    onProgressRef.current?.(Math.round((totalHits / totalTargets) * 100));

    if (afterSunk > prevSunk) sfx.sink();
    else if (anyHit) sfx.hit(combo + 1);
    else sfx.splash();

    if (totalHits >= totalTargets) {
      doneRef.current = true;
      setPhase('ended');
      setBanner('CHIẾN THẮNG! Bạn đã đánh chìm toàn bộ hạm đội địch!');
      sfx.win();
      setTimeout(() => onCompleteRef.current?.(), 900);
      return;
    }

    if (anyHit) {
      setCombo((cb) => cb + 1);
      setEnergy((en) => Math.min(12, en + newHits * 2));
      setBanner(afterSunk > prevSunk ? '💀 ĐÁNH CHÌM TÀU ĐỊCH! Bạn được bắn tiếp!' : '🔥 BẮN TRÚNG! Bạn được bắn tiếp!');
    } else {
      setCombo(0);
      setEnergy((en) => Math.min(12, en + 1));
      setBanner('💦 Trượt rồi! Chuyển lượt sang Đô Đốc AI...');
      setTurn('enemy');
    }
  };

  useEffect(() => {
    if (phase !== 'battle' || turn !== 'enemy' || doneRef.current) return;

    const timer = setTimeout(() => {
      let target = null;
      while (aiQueueRef.current.length > 0 && !target) {
        const cand = aiQueueRef.current.shift();
        if (!enemyShots[`${cand[0]},${cand[1]}`]) target = cand;
      }
      if (!target) {
        const avail = [];
        for (let r = 0; r < BS_SIZE; r++) {
          for (let c = 0; c < BS_SIZE; c++) {
            if (!enemyShots[`${r},${c}`]) avail.push([r, c]);
          }
        }
        if (!avail.length) return;
        target = avail[Math.floor(Math.random() * avail.length)];
      }

      const [r, c] = target;
      const key = `${r},${c}`;
      const isHit = Boolean(myGrid[r][c]);
      const nextEnemyShots = { ...enemyShots, [key]: isHit ? 'hit' : 'miss' };
      setEnemyShots(nextEnemyShots);

      const prevSunk = getSunkShipIds(myShips, enemyShots).size;
      const afterSunk = getSunkShipIds(myShips, nextEnemyShots).size;

      if (afterSunk > prevSunk) sfx.sink();
      else if (isHit) sfx.hit(1);
      else sfx.splash();

      if (isHit) {
        [
          [r - 1, c],
          [r + 1, c],
          [r, c - 1],
          [r, c + 1],
        ].forEach(([nr, nc]) => {
          if (nr >= 0 && nr < BS_SIZE && nc >= 0 && nc < BS_SIZE && !nextEnemyShots[`${nr},${nc}`]) {
            aiQueueRef.current.push([nr, nc]);
          }
        });

        const enemyHits = Object.values(nextEnemyShots).filter((v) => v === 'hit').length;
        if (enemyHits >= totalTargets) {
          setBanner('💥 Hạm đội bạn đã bị đánh chìm! Đang tái lập chiến trường...');
          setTimeout(() => {
            const fresh = randomPlaceFleet();
            setMyGrid(fresh.grid);
            setMyShips(fresh.ships);
            setEnemyShots({});
            aiQueueRef.current = [];
            setTurn('player');
            setBanner('Hạm đội dự bị đã sẵn sàng — LƯỢT CỦA BẠN!');
          }, 1500);
        } else {
          setBanner('⚠️ Đối thủ bắn trúng tàu bạn và tiếp tục khai hỏa!');
        }
      } else {
        setTurn('player');
        setBanner('LƯỢT CỦA BẠN — Khai hỏa vào Radar địch!');
      }
    }, 780);

    return () => clearTimeout(timer);
  }, [phase, turn, enemyShots, myGrid, myShips, totalTargets]);

  const renderBoard = ({ isEnemy, large }) => {
    const grid = isEnemy ? enemyData.grid : myGrid;
    const shots = isEnemy ? myShots : enemyShots;
    const sunkIds = isEnemy ? enemySunkIds : mySunkIds;
    const canFire = isEnemy && phase === 'battle' && turn === 'player';

    return (
      <div
        className={`relative rounded-2xl bg-[#07182d] border-2 transition-all duration-300 ${
          isEnemy ? 'border-orange-400' : 'border-cyan-400'
        } ${large ? 'p-2.5 w-full max-w-[355px] shadow-[0_0_24px_rgba(249,115,22,0.28)]' : 'p-1.5 w-[150px] sm:w-[175px] opacity-90'}`}
      >
        <div
          className={`text-center font-black uppercase tracking-wider mb-1.5 rounded-lg py-0.5 ${
            large ? 'text-xs' : 'text-[10px]'
          } ${isEnemy ? 'bg-orange-500/20 text-orange-300' : 'bg-cyan-500/20 text-cyan-300'}`}
        >
          {isEnemy ? 'RADAR ĐỐI THỦ' : 'HẠM ĐỘI CỦA BẠN'}
        </div>

        <div
          className="relative grid grid-cols-10 gap-0.5 bg-slate-900/80 p-1 rounded-xl"
          onContextMenu={(e) => {
            e.preventDefault();
            if (phase === 'setup') setHorizontal((h) => !h);
            if (skill === 'airstrike') setAirstrikeAxis((a) => (a === 'row' ? 'col' : 'row'));
          }}
        >
          {isEnemy && bomberAnim && (
            <div className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none">
              <Plane className="w-20 h-20 text-sky-300/80 drop-shadow-[0_0_16px_#38bdf8] animate-ping" />
            </div>
          )}

          {Array.from({ length: BS_SIZE }).map((_, r) =>
            Array.from({ length: BS_SIZE }).map((__, c) => {
              const key = `${r},${c}`;
              const shipId = grid[r]?.[c];
              const shot = shots[key];
              const isSunk = shipId && sunkIds.has(shipId);
              const isSonarShip = isEnemy && sonarRevealed[key] === true;
              const isHovered = canFire && hoverCell && hoverCell[0] === r && hoverCell[1] === c;

              return (
                <button
                  key={key}
                  type="button"
                  onMouseEnter={() => isEnemy && setHoverCell([r, c])}
                  onMouseLeave={() => isEnemy && setHoverCell(null)}
                  onClick={() => {
                    if (!isEnemy && phase === 'setup') handlePlaceShip(r, c);
                    else if (canFire) fireAtEnemy(r, c);
                  }}
                  className={`aspect-square rounded-sm border flex items-center justify-center relative transition-colors ${
                    isSunk
                      ? 'bg-red-900/90 border-red-400'
                      : shot === 'hit'
                      ? 'bg-red-500/35 border-red-400'
                      : !isEnemy && shipId
                      ? 'bg-sky-500/55 border-sky-300'
                      : isSonarShip
                      ? 'bg-emerald-400/50 border-emerald-300 animate-pulse'
                      : 'bg-[#0e2744] border-slate-700/70 hover:border-cyan-400'
                  }`}
                >
                  {isSunk ? (
                    <span className={large ? 'text-sm leading-none' : 'text-[9px] leading-none'}>💀</span>
                  ) : shot === 'hit' ? (
                    <span className={`font-black text-red-400 leading-none ${large ? 'text-base' : 'text-[10px]'}`}>
                      ✕
                    </span>
                  ) : shot === 'miss' ? (
                    <span
                      className={`rounded-full bg-slate-200 border border-slate-400 ${
                        large ? 'w-2.5 h-2.5' : 'w-1.5 h-1.5'
                      }`}
                    />
                  ) : isHovered ? (
                    <Crosshair className="w-4 h-4 text-cyan-300 animate-spin" />
                  ) : null}
                </button>
              );
            })
          )}
        </div>
      </div>
    );
  };

  if (phase === 'setup') {
    const currentShip = FLEET_TEMPLATE[shipIdx];
    return (
      <div className="w-full flex flex-col items-center gap-3 select-none">
        <div className="w-full max-w-[420px] flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
          <span className="bg-sky-100 text-sky-900 border border-sky-300 px-3 py-1 rounded-full">
            {currentShip
              ? `Đặt: ${currentShip.name} (${currentShip.size} ô) — ${horizontal ? 'Ngang' : 'Dọc'}`
              : 'Đã xếp đủ 5 tàu!'}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setHorizontal((h) => !h)}
              className="px-2.5 py-1 rounded-full bg-white border border-slate-300 text-slate-700 hover:bg-slate-100"
            >
              Xoay (R)
            </button>
            <button
              type="button"
              onClick={handleAutoSetup}
              className="px-2.5 py-1 rounded-full bg-cyan-50 border border-cyan-400 text-cyan-800 hover:bg-cyan-100"
            >
              Xếp ngẫu nhiên
            </button>
          </div>
        </div>

        {renderBoard({ isEnemy: false, large: true })}

        <button
          type="button"
          disabled={myShips.length < FLEET_TEMPLATE.length}
          onClick={startBattle}
          className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-red-600 text-white font-black text-sm shadow-lg disabled:opacity-40 hover:brightness-110"
        >
          SẴN SÀNG KHAI HỎA ⚓
        </button>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col items-center gap-2.5 select-none">
      <div
        className={`w-full max-w-[580px] text-center py-1.5 px-3 rounded-xl text-xs font-black tracking-wide border ${
          turn === 'player'
            ? 'bg-emerald-50 border-emerald-400 text-emerald-800'
            : 'bg-rose-50 border-rose-400 text-rose-800 animate-pulse'
        }`}
      >
        {banner}
      </div>

      <div className="w-full flex flex-col sm:flex-row items-center justify-center gap-3">
        <div className="flex flex-col items-center gap-2.5">
          <div className="flex items-center gap-2 text-xs font-black bg-slate-900 text-amber-300 px-3 py-1 rounded-full border border-amber-400/50">
            <Zap className="w-3.5 h-3.5 fill-amber-400" /> {playerName}: ⚡{energy}
          </div>

          {turn === 'player'
            ? renderBoard({ isEnemy: false, large: false })
            : renderBoard({ isEnemy: true, large: false })}

          <div className="grid grid-cols-4 sm:grid-cols-2 gap-1.5">
            {[
              { id: 'normal', label: 'Đạn', cost: 0, icon: Crosshair },
              { id: 'sonar', label: 'Sonar', cost: 3, icon: Radar },
              { id: 'cluster', label: 'Chùm +', cost: 5, icon: Flame },
              { id: 'airstrike', label: 'Không Kích', cost: 9, icon: Plane },
            ].map((sk) => {
              const Icon = sk.icon;
              const active = skill === sk.id;
              const disabled = energy < sk.cost || turn !== 'player';
              return (
                <button
                  key={sk.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    sfx.click();
                    setSkill(sk.id);
                  }}
                  className={`px-2 py-1.5 rounded-xl border-2 text-[10px] font-black flex flex-col items-center gap-0.5 transition-all ${
                    active
                      ? 'bg-cyan-500 text-white border-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.8)]'
                      : 'bg-slate-900 text-slate-200 border-slate-700 hover:border-cyan-400 disabled:opacity-35'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{sk.label}</span>
                  <span className="text-[9px] text-amber-300">⚡{sk.cost}</span>
                </button>
              );
            })}
          </div>
          {skill === 'airstrike' && (
            <button
              type="button"
              onClick={() => setAirstrikeAxis((a) => (a === 'row' ? 'col' : 'row'))}
              className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-800 border border-sky-300"
            >
              Hướng quét: {airstrikeAxis === 'row' ? 'Hàng ngang ↔' : 'Cột dọc ↕'}
            </button>
          )}
        </div>

        <div className="flex-1 flex justify-center w-full">
          {turn === 'player'
            ? renderBoard({ isEnemy: true, large: true })
            : renderBoard({ isEnemy: false, large: true })}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-1.5 text-[10px] font-bold">
        {enemyData.ships.map((sh) => {
          const sunk = enemySunkIds.has(sh.id);
          return (
            <span
              key={sh.id}
              className={`px-2 py-0.5 rounded-full border ${
                sunk
                  ? 'bg-red-100 border-red-300 text-red-700 line-through'
                  : 'bg-slate-100 border-slate-300 text-slate-700'
              }`}
            >
              {sunk ? '💀 ' : '🚢 '}
              {sh.name} ({sh.size})
            </span>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// 11. MAIN APPLICATION: HUYNH ĐỆ TRANH TÀI (4 SCREENS + HOST PORTAL + MODES)
// ============================================================================
export default function App() {
  const [user, setUser] = useState(null);
  const [isHostPortal, setIsHostPortal] = useState(() => {
    if (typeof window === 'undefined') return false;
    const p = window.location.pathname.toLowerCase();
    return p.includes('/host') || p.includes('/admin');
  });
  const [hostUnlocked, setHostUnlocked] = useState(false);
  const [hostPassInput, setHostPassInput] = useState('');
  const [hostPassError, setHostPassError] = useState('');
  const mascotClickRef = useRef({ count: 0, last: 0 });

  const [pinInput, setPinInput] = useState(() => {
    if (typeof window === 'undefined') return '';
    const params = new URLSearchParams(window.location.search);
    return (params.get('pin') || params.get('room') || '').replace(/\D/g, '').slice(0, 6);
  });
  const [joinTab, setJoinTab] = useState('quick');
  const [playerName, setPlayerName] = useState('Huynh Đệ 01');
  const [playerAvatar, setPlayerAvatar] = useState('av1');
  const [joinError, setJoinError] = useState('');

  const [hostJoinsGame, setHostJoinsGame] = useState(true);
  const [tournamentMode, setTournamentMode] = useState('elimination');
  const [selectedRoundIds, setSelectedRoundIds] = useState([1, 2, 3, 4, 5]);
  const [roundsConfig, setRoundsConfig] = useState(DEFAULT_ROUNDS_CONFIG);
  const [customJigsawImg, setCustomJigsawImg] = useState(null);
  const lastThemeRef = useRef(-1);

  const [roomPin, setRoomPin] = useState('');
  const [roomData, setRoomData] = useState(null);
  const [players, setPlayers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [muted, setMuted] = useState(false);
  const [copiedType, setCopiedType] = useState('');
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [showHostDrawer, setShowHostDrawer] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const [penaltySec, setPenaltySec] = useState(0);

  useEffect(() => {
    if (!auth) {
      setUser({ uid: `local-${Math.random().toString(36).slice(2, 10)}` });
      return;
    }
    const unsub = onAuthStateChanged(auth, (u) => {
      if (u) setUser(u);
    });
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (e) {
        console.error('Auth error:', e);
      }
    };
    initAuth();
    return () => unsub();
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.altKey && (e.key === 'h' || e.key === 'H')) {
        e.preventDefault();
        setIsHostPortal((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleMascotClick = () => {
    const now = Date.now();
    if (now - mascotClickRef.current.last > 1200) {
      mascotClickRef.current.count = 1;
    } else {
      mascotClickRef.current.count += 1;
    }
    mascotClickRef.current.last = now;
    if (mascotClickRef.current.count >= 5) {
      mascotClickRef.current.count = 0;
      setIsHostPortal(true);
    }
  };

  useEffect(() => {
    if (!roomPin || !db) return;
    const unsubRoom = onSnapshot(getRoomDocRef(roomPin), (snap) => {
      if (snap.exists()) setRoomData(snap.data());
    });
    const unsubPlayers = onSnapshot(getPlayersColRef(roomPin), (snap) => {
      const list = [];
      snap.forEach((d) => list.push({ uid: d.id, ...d.data() }));
      list.sort((a, b) => (a.joinedAt || 0) - (b.joinedAt || 0));
      setPlayers(list);
    });
    return () => {
      unsubRoom();
      unsubPlayers();
    };
  }, [roomPin]);

  const isHost = Boolean(roomData && user && roomData.hostUid === user.uid);
  const myPlayer = useMemo(() => players.find((p) => p.uid === user?.uid) || null, [players, user]);

  useEffect(() => {
    if (roomData && user && !isHost && players.length > 0 && !myPlayer) {
      setRoomPin('');
      setRoomData(null);
      setJoinError('Bạn đã bị Chủ phòng mời rời khỏi phòng đấu.');
    }
  }, [roomData, user, isHost, players, myPlayer]);

  const activeRoundOrder = roomData?.roundOrder || selectedRoundIds;
  const currentRoundIdx = roomData?.currentRoundIndex ?? 0;
  const activeGameId = activeRoundOrder[currentRoundIdx] || 1;
  const activeGameInfo = ROUND_INFO.find((r) => r.id === activeGameId) || ROUND_INFO[0];
  const activeRoundCfg = roomData?.roundsConfig?.[activeGameId] || DEFAULT_ROUNDS_CONFIG[activeGameId];

  useEffect(() => {
    if (!roomData || roomData.status !== 'playing') return;
    setPenaltySec(0);
    const updateClock = () => {
      const elapsed = (Date.now() - (roomData.roundStartAt || Date.now())) / 1000;
      const left = Math.max(0, (activeRoundCfg?.timeLimit || 180) - elapsed);
      setTimeLeft(left);
    };
    updateClock();
    const interval = setInterval(updateClock, 250);
    return () => clearInterval(interval);
  }, [roomData?.status, roomData?.roundStartAt, activeRoundCfg?.timeLimit]);

  const endCurrentRound = useCallback(async () => {
    if (!roomData || !isHost) return;
    const limit = activeRoundCfg?.timeLimit || 180;
    const quota = activeRoundCfg?.quota || 10;
    const isMarathon = roomData.mode === 'marathon';

    const alivePlayers = players.filter((p) => !p.eliminated);
    const finished = alivePlayers
      .filter((p) => p.roundDone === currentRoundIdx)
      .sort((a, b) => (a.roundTime || limit) - (b.roundTime || limit));

    const qualifiedUids = new Set(
      isMarathon ? alivePlayers.map((p) => p.uid) : finished.slice(0, quota).map((p) => p.uid)
    );

    const updates = players.map(async (p) => {
      if (p.eliminated) return;
      const didFinish = p.roundDone === currentRoundIdx;
      const rTime = didFinish ? Number((p.roundTime || limit).toFixed(2)) : limit;
      const newTotal = Number(((p.totalTime || 0) + rTime).toFixed(2));
      const newRoundsPassed = (p.roundsPassed || 0) + (didFinish ? 1 : 0);
      const nowEliminated = !isMarathon && !qualifiedUids.has(p.uid);

      if (db) {
        await updateDoc(getPlayerDocRef(roomPin, p.uid), {
          totalTime: newTotal,
          roundsPassed: newRoundsPassed,
          eliminated: nowEliminated,
          lastRoundQualified: !nowEliminated,
        });
      } else {
        setPlayers((prev) =>
          prev.map((pl) =>
            pl.uid === p.uid
              ? {
                  ...pl,
                  totalTime: newTotal,
                  roundsPassed: newRoundsPassed,
                  eliminated: nowEliminated,
                  lastRoundQualified: !nowEliminated,
                }
              : pl
          )
        );
      }
    });

    await Promise.all(updates);

    const isLastRound = currentRoundIdx >= activeRoundOrder.length - 1;
    const nextStatus = isLastRound ? 'finished' : 'round_summary';
    if (db) {
      await updateDoc(getRoomDocRef(roomPin), { status: nextStatus });
    } else {
      setRoomData((prev) => ({ ...prev, status: nextStatus }));
    }
  }, [roomData, isHost, activeRoundCfg, players, currentRoundIdx, roomPin, activeRoundOrder.length]);

  useEffect(() => {
    if (!isHost || roomData?.status !== 'playing') return;
    const alive = players.filter((p) => !p.eliminated);
    const doneCount = alive.filter((p) => p.roundDone === currentRoundIdx).length;
    const quota = activeRoundCfg?.quota || 10;
    const allDone = alive.length > 0 && doneCount >= alive.length;
    const quotaMet = roomData.mode === 'elimination' && doneCount >= quota;

    if (timeLeft <= 0 || allDone || quotaMet) {
      endCurrentRound();
    }
  }, [isHost, roomData?.status, roomData?.mode, timeLeft, players, currentRoundIdx, activeRoundCfg?.quota, endCurrentRound]);

  const handleCreateRoom = async () => {
    if (!user) return;
    sfx.click();
    const pin = generatePinCode();
    let nextTheme = Math.floor(Math.random() * ARENA_THEMES.length);
    if (nextTheme === lastThemeRef.current) {
      nextTheme = (nextTheme + 1) % ARENA_THEMES.length;
    }
    lastThemeRef.current = nextTheme;

    const jigsawImg = customJigsawImg || createThemeArtwork(nextTheme);
    const newRoom = {
      pin,
      hostUid: user.uid,
      status: 'lobby',
      mode: tournamentMode,
      themeIndex: nextTheme,
      roundOrder: selectedRoundIds,
      roundsConfig,
      currentRoundIndex: 0,
      roundStartAt: 0,
      jigsawImage: jigsawImg,
      seed: Math.floor(10000 + Math.random() * 89999),
      createdAt: Date.now(),
    };

    const hostPlayerObj = {
      uid: user.uid,
      name: playerName.trim() || 'Chủ Phòng',
      avatar: playerAvatar,
      isHost: true,
      joinedAt: Date.now(),
      eliminated: false,
      progress: 0,
      roundDone: -1,
      roundTime: 0,
      totalTime: 0,
      roundsPassed: 0,
    };

    if (db) {
      await setDoc(getRoomDocRef(pin), newRoom);
      if (hostJoinsGame) {
        await setDoc(getPlayerDocRef(pin, user.uid), hostPlayerObj);
      }
    } else {
      setRoomData(newRoom);
      setPlayers(hostJoinsGame ? [hostPlayerObj] : []);
    }

    setRoomPin(pin);
    setIsHostPortal(false);
  };

  const handleJoinRoom = async (e) => {
    e.preventDefault();
    setJoinError('');
    const cleanPin = pinInput.trim();
    if (cleanPin.length !== 6) {
      setJoinError('Vui lòng nhập đủ 6 chữ số Mã PIN phòng.');
      return;
    }
    if (!playerName.trim()) {
      setJoinError('Vui lòng nhập tên hiển thị của bạn.');
      return;
    }
    sfx.click();

    if (!db) {
      setJoinError('Chưa kết nối Firebase (Chế độ Offline chỉ hỗ trợ test qua Cổng Host).');
      return;
    }

    try {
      const snap = await getDoc(getRoomDocRef(cleanPin));
      if (!snap.exists()) {
        setJoinError('Không tìm thấy phòng với mã PIN này.');
        return;
      }
      const data = snap.data();
      if (data.status !== 'lobby') {
        setJoinError('Trận đấu đã bắt đầu hoặc đã kết thúc.');
        return;
      }
      await setDoc(getPlayerDocRef(cleanPin, user.uid), {
        uid: user.uid,
        name: playerName.trim(),
        avatar: playerAvatar,
        isHost: false,
        joinedAt: Date.now(),
        eliminated: false,
        progress: 0,
        roundDone: -1,
        roundTime: 0,
        totalTime: 0,
        roundsPassed: 0,
      });
      setRoomPin(cleanPin);
    } catch (err) {
      setJoinError('Lỗi kết nối phòng: ' + err.message);
    }
  };

  const startRoundAtIndex = async (idx) => {
    if (!isHost || !roomData) return;
    sfx.click();
    const resetPromises = players.map(async (p) => {
      if (db) {
        await updateDoc(getPlayerDocRef(roomPin, p.uid), { progress: 0, roundTime: 0 });
      }
    });
    await Promise.all(resetPromises);

    const payload = {
      status: 'playing',
      currentRoundIndex: idx,
      roundStartAt: Date.now(),
      seed: Math.floor(10000 + Math.random() * 89999),
    };
    if (db) {
      await updateDoc(getRoomDocRef(roomPin), payload);
    } else {
      setPlayers((prev) => prev.map((p) => ({ ...p, progress: 0, roundTime: 0 })));
      setRoomData((prev) => ({ ...prev, ...payload }));
    }
  };

  const handleKickPlayer = async (uid) => {
    if (!isHost || uid === user?.uid) return;
    sfx.click();
    if (db) await deleteDoc(getPlayerDocRef(roomPin, uid));
    else setPlayers((prev) => prev.filter((p) => p.uid !== uid));
  };

  const handleLeaveRoom = async () => {
    sfx.click();
    if (db && roomPin && myPlayer && !isHost) {
      await deleteDoc(getPlayerDocRef(roomPin, user.uid)).catch(() => {});
    }
    setRoomPin('');
    setRoomData(null);
    setPlayers([]);
  };

  const liveCtxRef = useRef({});
  liveCtxRef.current = { myPlayer, currentRoundIdx, roomPin, user, roomData, penaltySec };
  const lastProgressRef = useRef(-1);

  const handlePlayerProgress = useCallback((pct) => {
    const { myPlayer: mp, currentRoundIdx: rIdx, roomPin: pin, user: u } = liveCtxRef.current;
    if (!mp || mp.roundDone === rIdx || mp.eliminated) return;
    if (Math.abs(pct - lastProgressRef.current) < 4 && pct < 100) return;
    lastProgressRef.current = pct;
    if (db) {
      updateDoc(getPlayerDocRef(pin, u.uid), { progress: pct }).catch(() => {});
    } else {
      setPlayers((prev) => prev.map((p) => (p.uid === u.uid ? { ...p, progress: pct } : p)));
    }
  }, []);

  const handlePlayerComplete = useCallback(() => {
    const { myPlayer: mp, currentRoundIdx: rIdx, roomPin: pin, user: u, roomData: rd, penaltySec: pen } =
      liveCtxRef.current;
    if (!mp || mp.roundDone === rIdx || mp.eliminated) return;
    const elapsed = Number(Math.max(0.01, (Date.now() - (rd?.roundStartAt || Date.now())) / 1000 + pen).toFixed(2));
    if (db) {
      updateDoc(getPlayerDocRef(pin, u.uid), {
        progress: 100,
        roundDone: rIdx,
        roundTime: elapsed,
      }).catch(() => {});
    } else {
      setPlayers((prev) =>
        prev.map((p) => (p.uid === u.uid ? { ...p, progress: 100, roundDone: rIdx, roundTime: elapsed } : p))
      );
    }
  }, []);

  const copyToClipboard = (text, type) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    sfx.click();
    setCopiedType(type);
    setTimeout(() => setCopiedType(''), 1800);
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    sfx.setMuted(next);
  };

  const handleJigsawUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setCustomJigsawImg(ev.target.result);
    reader.readAsDataURL(file);
  };

  const toggleRoundSelection = (id) => {
    setSelectedRoundIds((prev) => {
      if (prev.includes(id)) {
        if (prev.length <= 1) return prev;
        return prev.filter((x) => x !== id);
      }
      return [...prev, id];
    });
  };

  const moveRoundOrder = (idx, delta) => {
    setSelectedRoundIds((prev) => {
      const target = idx + delta;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      [copy[idx], copy[target]] = [copy[target], copy[idx]];
      return copy;
    });
  };

  const liveRanking = useMemo(() => {
    const activeList = players.filter((p) => !p.eliminated);
    return [...activeList].sort((a, b) => {
      const aDone = a.roundDone === currentRoundIdx;
      const bDone = b.roundDone === currentRoundIdx;
      if (aDone && !bDone) return -1;
      if (!aDone && bDone) return 1;
      if (aDone && bDone) return (a.roundTime || 9999) - (b.roundTime || 9999);
      return (b.progress || 0) - (a.progress || 0);
    });
  }, [players, currentRoundIdx]);

  const finalRanking = useMemo(() => {
    return [...players].sort((a, b) => {
      if ((b.roundsPassed || 0) !== (a.roundsPassed || 0)) {
        return (b.roundsPassed || 0) - (a.roundsPassed || 0);
      }
      return (a.totalTime || 99999) - (b.totalTime || 99999);
    });
  }, [players]);

  // ==========================================================================
  // SCREEN A: HOST PORTAL
  // ==========================================================================
  if (!roomPin && isHostPortal) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
        <div className="w-full max-w-3xl bg-slate-900 border-2 border-cyan-500/50 rounded-3xl p-5 sm:p-7 shadow-[0_0_40px_rgba(6,182,212,0.2)]">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2.5">
              <Crown className="w-6 h-6 text-amber-400" />
              <h1 className="text-xl font-black text-white">CỔNG QUẢN TRỊ — HUYNH ĐỆ TRANH TÀI</h1>
            </div>
            <button
              type="button"
              onClick={() => setIsHostPortal(false)}
              className="text-xs font-bold px-3 py-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300"
            >
              Về màn hình Người chơi
            </button>
          </div>

          {!hostUnlocked ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (hostPassInput.trim() === HOST_PASSCODE) {
                  setHostUnlocked(true);
                  setHostPassError('');
                  setHostPassInput('');
                } else {
                  setHostPassError('Mật khẩu quản trị không chính xác. Vui lòng thử lại.');
                }
              }}
              className="max-w-sm mx-auto py-8 text-center space-y-4"
            >
              <Lock className="w-10 h-10 text-cyan-400 mx-auto" />
              <p className="text-sm text-slate-300">Nhập mật khẩu Chủ phòng để tiếp tục</p>
              <input
                type="password"
                autoComplete="off"
                value={hostPassInput}
                onChange={(e) => setHostPassInput(e.target.value)}
                placeholder="••••••••••••"
                className="w-full px-4 py-3 rounded-xl bg-slate-800 border border-slate-700 text-center font-bold tracking-widest focus:border-cyan-400 focus:outline-none"
              />
              {hostPassError && <p className="text-xs text-rose-400 font-bold">{hostPassError}</p>}
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 font-black text-white hover:brightness-110"
              >
                Xác nhận mở khóa
              </button>
            </form>
          ) : (
            <div className="space-y-5">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="bg-slate-800/70 p-4 rounded-2xl border border-slate-700 space-y-3">
                  <label className="text-xs font-bold text-slate-400 uppercase">Tên hiển thị Chủ phòng</label>
                  <input
                    type="text"
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm font-bold"
                  />
                  <label className="flex items-center gap-2 text-xs font-bold text-emerald-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hostJoinsGame}
                      onChange={(e) => setHostJoinsGame(e.target.checked)}
                      className="w-4 h-4 accent-emerald-500"
                    />
                    Chủ phòng cùng tham gia thi đấu
                  </label>
                </div>

                <div className="bg-slate-800/70 p-4 rounded-2xl border border-slate-700 space-y-2.5">
                  <label className="text-xs font-bold text-slate-400 uppercase">Chế độ giải đấu</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setTournamentMode('elimination')}
                      className={`p-2.5 rounded-xl border text-left transition-all ${
                        tournamentMode === 'elimination'
                          ? 'bg-cyan-500/20 border-cyan-400 text-white'
                          : 'bg-slate-900 border-slate-700 text-slate-400'
                      }`}
                    >
                      <div className="text-xs font-black">Loại trực tiếp</div>
                      <div className="text-[10px] opacity-80">Lấy Top N mỗi vòng</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTournamentMode('marathon')}
                      className={`p-2.5 rounded-xl border text-left transition-all ${
                        tournamentMode === 'marathon'
                          ? 'bg-amber-500/20 border-amber-400 text-white'
                          : 'bg-slate-900 border-slate-700 text-slate-400'
                      }`}
                    >
                      <div className="text-xs font-black">Tổng thời gian</div>
                      <div className="text-[10px] opacity-80">Không loại, cộng giờ</div>
                    </button>
                  </div>
                </div>
              </div>

              <div className="bg-slate-800/70 p-4 rounded-2xl border border-slate-700 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-300 uppercase">
                    Chọn trò chơi & Thứ tự vòng ({selectedRoundIds.length} vòng)
                  </span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setSelectedRoundIds(ROUND_INFO.slice(0, n).map((r) => r.id))}
                        className={`w-6 h-6 rounded-lg text-xs font-black ${
                          selectedRoundIds.length === n
                            ? 'bg-cyan-500 text-slate-950'
                            : 'bg-slate-900 text-slate-400 hover:bg-slate-700'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {ROUND_INFO.map((r) => {
                    const active = selectedRoundIds.includes(r.id);
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => toggleRoundSelection(r.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                          active
                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                            : 'bg-slate-900 border-slate-700 text-slate-400'
                        }`}
                      >
                        {active ? '✓ ' : '+ '}
                        {r.shortName}
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                  {selectedRoundIds.map((rid, idx) => {
                    const info = ROUND_INFO.find((r) => r.id === rid);
                    const cfg = roundsConfig[rid];
                    return (
                      <div
                        key={rid}
                        className="flex flex-wrap items-center justify-between gap-2 bg-slate-900/90 border border-slate-700 rounded-xl p-2.5 text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <div className="flex flex-col">
                            <button
                              type="button"
                              onClick={() => moveRoundOrder(idx, -1)}
                              className="text-slate-400 hover:text-white"
                            >
                              <ChevronUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveRoundOrder(idx, 1)}
                              className="text-slate-400 hover:text-white"
                            >
                              <ChevronDown className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <span className="font-black text-cyan-400">V{idx + 1}</span>
                          <span className="font-bold text-white">{info.shortName}</span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            value={cfg.difficulty}
                            onChange={(e) =>
                              setRoundsConfig((prev) => ({
                                ...prev,
                                [rid]: { ...prev[rid], difficulty: e.target.value },
                              }))
                            }
                            className="bg-slate-800 border border-slate-700 rounded-lg px-2 py-1 text-xs font-bold"
                          >
                            <option value="easy">Dễ</option>
                            <option value="medium">Trung bình</option>
                            <option value="hard">Khó</option>
                          </select>

                          <label className="flex items-center gap-1 text-slate-400">
                            <Clock className="w-3 h-3" />
                            <input
                              type="number"
                              min={30}
                              max={900}
                              value={cfg.timeLimit}
                              onChange={(e) =>
                                setRoundsConfig((prev) => ({
                                  ...prev,
                                  [rid]: { ...prev[rid], timeLimit: Number(e.target.value) || 120 },
                                }))
                              }
                              className="w-14 bg-slate-800 border border-slate-700 rounded-lg px-1.5 py-1 text-center text-white font-bold"
                            />
                            s
                          </label>

                          {tournamentMode === 'elimination' && (
                            <label className="flex items-center gap-1 text-slate-400">
                              Top
                              <input
                                type="number"
                                min={1}
                                max={1000}
                                value={cfg.quota}
                                onChange={(e) =>
                                  setRoundsConfig((prev) => ({
                                    ...prev,
                                    [rid]: { ...prev[rid], quota: Number(e.target.value) || 1 },
                                  }))
                                }
                                className="w-12 bg-slate-800 border border-slate-700 rounded-lg px-1.5 py-1 text-center text-emerald-300 font-bold"
                              />
                            </label>
                          )}

                          {rid === 1 && (
                            <label className="cursor-pointer px-2 py-1 rounded-lg bg-cyan-500/20 border border-cyan-400/50 text-cyan-300 flex items-center gap-1 hover:bg-cyan-500/30">
                              <Upload className="w-3 h-3" />
                              {customJigsawImg ? 'Đã tải ảnh' : 'Tải ảnh'}
                              <input type="file" accept="image/*" onChange={handleJigsawUpload} className="hidden" />
                            </label>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={handleCreateRoom}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 font-black text-base shadow-[0_0_24px_rgba(16,185,129,0.4)] hover:brightness-110"
              >
                TẠO PHÒNG HUYNH ĐỆ TRANH TÀI
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ==========================================================================
  // SCREEN B: PLAYER JOIN SCREEN
  // ==========================================================================
  if (!roomPin) {
    return (
      <div className="min-h-screen bg-[#f4f7fb] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-3xl border-2 border-slate-900 shadow-[0_8px_0_#0f172a] p-6 sm:p-7">
          <div className="text-center mb-4">
            <div className="flex justify-center mb-2">
              <ArenaMascotLogo onClick={handleMascotClick} size={126} />
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 uppercase">
              HUYNH ĐỆ TRANH TÀI
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1">
              Nhập mã PIN 6 số từ Chủ phòng để bước vào đấu trường trí tuệ!
            </p>
          </div>

          <form onSubmit={handleJoinRoom} className="space-y-3.5">
            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-slate-600 mb-1.5">
                Mã PIN Phòng (6 số)
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                className="w-full py-3 px-4 rounded-2xl border-2 border-slate-900 bg-slate-50 text-center text-3xl font-black tracking-[0.35em] text-emerald-600 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-200"
              />
            </div>

            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-100 border border-slate-300">
              <button
                type="button"
                onClick={() => setJoinTab('quick')}
                className={`py-2 rounded-xl text-xs font-black transition-all ${
                  joinTab === 'quick' ? 'bg-white text-slate-900 shadow-sm border border-slate-300' : 'text-slate-500'
                }`}
              >
                Đăng nhập nhanh
              </button>
              <button
                type="button"
                onClick={() => setJoinTab('guest')}
                className={`py-2 rounded-xl text-xs font-black transition-all ${
                  joinTab === 'guest' ? 'bg-white text-slate-900 shadow-sm border border-slate-300' : 'text-slate-500'
                }`}
              >
                Tài khoản Khách
              </button>
            </div>

            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-slate-600 mb-1.5">
                Tên hiển thị
              </label>
              <input
                type="text"
                maxLength={22}
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder="Nhập tên của bạn..."
                className="w-full py-2.5 px-4 rounded-xl border-2 border-slate-300 font-bold text-slate-800 focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-slate-600 mb-1.5">
                Chọn Nhân Vật ({AVATAR_PRESETS.find((a) => a.id === playerAvatar)?.name})
              </label>
              <div className="grid grid-cols-6 gap-2 bg-slate-50 p-2 rounded-2xl border border-slate-200">
                {AVATAR_PRESETS.map((av) => (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => {
                      sfx.click();
                      setPlayerAvatar(av.id);
                    }}
                    className={`flex flex-col items-center rounded-xl p-1 transition-all ${
                      playerAvatar === av.id
                        ? 'bg-emerald-100 ring-2 ring-slate-900 scale-105'
                        : 'opacity-80 hover:opacity-100 hover:bg-white'
                    }`}
                  >
                    <PlayerAvatar avatarId={av.id} size="md" />
                    <span className="text-[9px] font-bold text-slate-700 mt-0.5 truncate max-w-full">{av.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {joinError && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-700 text-xs font-bold text-center">
                {joinError}
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-base border-2 border-slate-900 shadow-[0_4px_0_#0f172a] active:translate-y-0.5 transition-all flex items-center justify-center gap-2"
            >
              Tham gia đấu trường <ArrowRight className="w-5 h-5" />
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ==========================================================================
  // SCREEN C: LOBBY SCREEN
  // ==========================================================================
  if (roomData?.status === 'lobby') {
    const inviteUrl =
      typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}?pin=${roomPin}` : '';
    const filteredPlayers = players.filter((p) =>
      p.name.toLowerCase().includes(searchTerm.trim().toLowerCase())
    );

    return (
      <div className="min-h-screen bg-[#f5f7fb] text-slate-900 p-3 sm:p-6">
        <div className="max-w-6xl mx-auto space-y-4">
          <header className="bg-white rounded-3xl border-2 border-slate-900 shadow-[0_5px_0_#0f172a] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <PlayerAvatar avatarId={myPlayer?.avatar || playerAvatar} size="lg" />
              <div>
                <div className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                  HUYNH ĐỆ TRANH TÀI • MÃ PIN PHÒNG
                </div>
                <div className="text-3xl sm:text-4xl font-black tracking-widest text-emerald-600 leading-none">
                  {roomPin}
                </div>
                <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 border border-slate-900 text-xs font-black">
                    Bạn: {myPlayer?.name || playerName}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-lime-100 border border-slate-900 text-xs font-bold text-emerald-800">
                    Đã kết nối
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="text-right">
                <div className="text-[11px] font-black uppercase text-slate-500">NGƯỜI CHƠI ĐÃ VÀO</div>
                <div className="text-2xl sm:text-3xl font-black text-sky-600">
                  {players.length} / 100
                </div>
              </div>
              <button
                type="button"
                onClick={handleLeaveRoom}
                className="px-4 py-2 rounded-xl bg-white border-2 border-slate-900 font-black text-xs hover:bg-rose-50 flex items-center gap-1.5"
              >
                <LogOut className="w-4 h-4" /> Rời phòng
              </button>
            </div>
          </header>

          <div className="bg-white rounded-2xl border-2 border-slate-900 shadow-[0_4px_0_#0f172a] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-black text-sm">Mời huynh đệ cùng tranh tài</div>
              <div className="text-xs text-slate-500">
                Chia sẻ mã PIN hoặc link trực tiếp để bạn bè vào thẳng sảnh chờ
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => copyToClipboard(roomPin, 'pin')}
                className="px-4 py-2 rounded-xl bg-white border-2 border-slate-900 text-xs font-black hover:bg-slate-100 flex items-center gap-1.5"
              >
                {copiedType === 'pin' ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                Copy PIN
              </button>
              <button
                type="button"
                onClick={() => copyToClipboard(inviteUrl, 'link')}
                className="px-4 py-2 rounded-xl bg-sky-500 border-2 border-slate-900 text-white text-xs font-black hover:bg-sky-400 flex items-center gap-1.5"
              >
                {copiedType === 'link' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                Copy Link
              </button>
              {isHost && (
                <button
                  type="button"
                  onClick={() => startRoundAtIndex(0)}
                  className="px-5 py-2 rounded-xl bg-emerald-500 border-2 border-slate-900 text-slate-950 text-xs font-black hover:bg-emerald-400 flex items-center gap-1.5 shadow-[0_2px_0_#0f172a]"
                >
                  <Play className="w-4 h-4 fill-slate-950" /> Bắt đầu Vòng 1
                </button>
              )}
            </div>
          </div>

          <div className="grid lg:grid-cols-12 gap-4">
            <section className="lg:col-span-7 bg-white rounded-3xl border-2 border-slate-900 shadow-[0_5px_0_#0f172a] p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <Users className="w-5 h-5 text-indigo-600" />
                  <h2 className="font-black text-base uppercase">NGƯỜI ĐÃ THAM GIA</h2>
                  <span className="px-2.5 py-0.5 rounded-full bg-sky-200 border border-slate-900 text-xs font-black">
                    {players.length} thí sinh
                  </span>
                </div>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Tìm tên thí sinh..."
                    className="pl-8 pr-3 py-1.5 rounded-full border-2 border-slate-900 text-xs font-bold focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2 max-h-[380px] overflow-y-auto pr-1">
                {filteredPlayers.map((p, idx) => {
                  const isMe = p.uid === user?.uid;
                  return (
                    <div
                      key={p.uid}
                      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border-2 border-slate-900 text-xs font-black ${
                        isMe ? 'bg-lime-200' : 'bg-white'
                      }`}
                    >
                      <span className="text-slate-500">#{idx + 1}</span>
                      <PlayerAvatar avatarId={p.avatar} size="sm" />
                      <span>
                        {p.name}
                        {isMe ? ' (Bạn)' : ''}
                      </span>
                      {p.isHost && <Crown className="w-3.5 h-3.5 text-amber-500" />}
                      {isHost && !isMe && (
                        <button
                          type="button"
                          onClick={() => handleKickPlayer(p.uid)}
                          title="Mời ra khỏi phòng"
                          className="text-rose-500 hover:text-rose-700 ml-1"
                        >
                          <UserX className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
                {filteredPlayers.length === 0 && (
                  <p className="text-xs text-slate-400 font-bold py-6">Chưa có thí sinh nào phù hợp.</p>
                )}
              </div>
            </section>

            <section className="lg:col-span-5 bg-white rounded-3xl border-2 border-slate-900 shadow-[0_5px_0_#0f172a] p-4 sm:p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-black text-base uppercase">LỘ TRÌNH CÁC VÒNG ĐẤU</h2>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-300 border border-slate-900 text-xs font-black">
                  {activeRoundOrder.length} VÒNG
                </span>
              </div>

              <div className="space-y-2.5">
                {activeRoundOrder.map((rid, idx) => {
                  const info = ROUND_INFO.find((r) => r.id === rid) || ROUND_INFO[0];
                  const Icon = info.icon;
                  const cfg = roomData.roundsConfig?.[rid] || DEFAULT_ROUNDS_CONFIG[rid];
                  return (
                    <div
                      key={`${rid}-${idx}`}
                      className={`p-3 rounded-2xl border-2 flex items-center justify-between gap-3 ${
                        idx === 0 ? 'bg-sky-50 border-sky-500' : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 rounded-xl bg-slate-900 flex items-center justify-center shrink-0">
                          <Icon className={`w-6 h-6 ${info.iconColor}`} />
                        </div>
                        <div className="min-w-0">
                          <div className="font-black text-sm truncate">
                            Vòng {idx + 1}: {info.shortName}
                          </div>
                          <span className="inline-block px-2 py-0.5 rounded-md bg-cyan-500 text-white text-[10px] font-black mt-0.5">
                            {DIFFICULTY_LABELS[cfg.difficulty]}
                          </span>
                          <p className="text-[11px] text-slate-500 truncate mt-0.5">{info.desc}</p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="px-2.5 py-0.5 rounded-full bg-lime-200 border border-slate-900 text-[11px] font-black">
                          {roomData.mode === 'marathon' ? 'Tính giờ' : `Top ${cfg.quota}`}
                        </div>
                        <div className="text-[11px] font-bold text-slate-500 mt-1">{cfg.timeLimit}s</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================================================
  // SCREEN D: ROUND SUMMARY
  // ==========================================================================
  if (roomData?.status === 'round_summary') {
    const sorted = [...players].sort((a, b) => {
      if (a.eliminated !== b.eliminated) return a.eliminated ? 1 : -1;
      return (a.totalTime || 0) - (b.totalTime || 0);
    });

    return (
      <div className="min-h-screen bg-slate-950 text-white p-4 sm:p-6 flex items-center justify-center">
        <div className="w-full max-w-2xl bg-slate-900 border-2 border-cyan-500/50 rounded-3xl p-6 space-y-5">
          <div className="text-center">
            <span className="px-3 py-1 rounded-full bg-cyan-500/20 text-cyan-300 text-xs font-black">
              KẾT THÚC VÒNG {currentRoundIdx + 1} / {activeRoundOrder.length}
            </span>
            <h2 className="text-2xl font-black mt-2">{activeGameInfo.shortName}</h2>
            <p className="text-xs text-slate-400 mt-1">
              {roomData.mode === 'marathon'
                ? 'Chế độ Tổng thời gian — Tất cả thí sinh tiếp tục sang vòng kế tiếp!'
                : `Top ${activeRoundCfg?.quota} thí sinh nhanh nhất giành quyền đi tiếp!`}
            </p>
          </div>

          <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
            {sorted.map((p, idx) => (
              <div
                key={p.uid}
                className={`flex items-center justify-between px-4 py-2.5 rounded-2xl border ${
                  p.eliminated
                    ? 'bg-rose-950/30 border-rose-800/60 opacity-65'
                    : 'bg-emerald-950/30 border-emerald-500/40'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="font-black text-sm text-slate-400 w-7">#{idx + 1}</span>
                  <PlayerAvatar avatarId={p.avatar} size="sm" />
                  <span className="font-bold text-sm">{p.name}</span>
                </div>
                <div className="flex items-center gap-3 text-xs font-black">
                  <span className="text-slate-300">Tổng: {(p.totalTime || 0).toFixed(2)}s</span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full ${
                      p.eliminated ? 'bg-rose-500/20 text-rose-300' : 'bg-emerald-500/20 text-emerald-300'
                    }`}
                  >
                    {p.eliminated ? 'BỊ LOẠI' : 'ĐI TIẾP ✓'}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-center">
            {isHost ? (
              <button
                type="button"
                onClick={() => startRoundAtIndex(currentRoundIdx + 1)}
                className="px-7 py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 font-black text-sm hover:brightness-110 flex items-center gap-2"
              >
                Chuyển sang Vòng {currentRoundIdx + 2} <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <span className="text-xs font-bold text-slate-400 animate-pulse">
                Đang chờ Chủ phòng bắt đầu vòng tiếp theo...
              </span>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ==========================================================================
  // SCREEN E: FINAL LEADERBOARD
  // ==========================================================================
  if (roomData?.status === 'finished') {
    const top1 = finalRanking[0];
    const top2 = finalRanking[1];
    const top3 = finalRanking[2];
    const rest = finalRanking.slice(3);

    return (
      <div className="min-h-screen bg-[#060d1b] text-white p-4 sm:p-6 flex flex-col items-center">
        <div className="w-full max-w-4xl space-y-5">
          <div className="bg-[#111e33] border border-slate-700/80 rounded-3xl p-6 text-center shadow-2xl">
            <span className="inline-block px-3.5 py-1 rounded-full bg-rose-300/20 text-rose-200 border border-rose-400/40 text-xs font-black tracking-wider">
              KẾT THÚC GIẢI ĐẤU
            </span>
            <h1 className="text-2xl sm:text-4xl font-black tracking-tight mt-2">
              BẢNG XẾP HẠNG CHUNG CUỘC
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Cảm ơn bạn đã tham gia Huynh Đệ Tranh Tài!
            </p>
            <div className="flex justify-center gap-3 mt-4">
              <button
                type="button"
                onClick={handleLeaveRoom}
                className="px-6 py-2.5 rounded-full bg-sky-500 hover:bg-sky-400 text-white font-black text-xs sm:text-sm shadow-lg"
              >
                Tham gia phòng khác
              </button>
              {isHost && (
                <button
                  type="button"
                  onClick={() => startRoundAtIndex(0)}
                  className="px-6 py-2.5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs sm:text-sm shadow-lg"
                >
                  Chơi lại từ Vòng 1
                </button>
              )}
            </div>
          </div>

          <div className="bg-[#111e33] border border-slate-700/80 rounded-3xl p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-amber-300">
              <Trophy className="w-4 h-4" /> BỤC VINH QUANG CHUNG CUỘC
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
              <div className="order-2 sm:order-1 rounded-2xl bg-slate-800/60 border-2 border-slate-400/60 p-5 text-center flex flex-col items-center">
                <span className="text-2xl mb-2">🥈</span>
                {top2 ? (
                  <>
                    <PlayerAvatar avatarId={top2.avatar} size="lg" />
                    <div className="font-black text-base mt-2">{top2.name}</div>
                    <div className="text-xs text-slate-300 font-bold mt-0.5">{(top2.totalTime || 0).toFixed(2)}s</div>
                    <span className="mt-2 px-3 py-0.5 rounded-full bg-lime-400 text-slate-950 text-xs font-black">
                      {top2.roundsPassed || 0} vòng
                    </span>
                  </>
                ) : (
                  <span className="text-xs text-slate-500 py-6">Trống</span>
                )}
              </div>

              <div className="order-1 sm:order-2 rounded-2xl bg-gradient-to-b from-amber-500/20 to-slate-900 border-2 border-amber-400 shadow-[0_0_30px_rgba(251,191,36,0.3)] p-6 text-center flex flex-col items-center">
                <span className="text-3xl mb-2">🥇</span>
                {top1 ? (
                  <>
                    <PlayerAvatar avatarId={top1.avatar} size="xl" />
                    <div className="font-black text-lg text-amber-300 mt-2">{top1.name}</div>
                    <div className="text-sm text-white font-bold mt-0.5">{(top1.totalTime || 0).toFixed(2)}s</div>
                    <span className="mt-2 px-3.5 py-0.5 rounded-full bg-lime-400 text-slate-950 text-xs font-black">
                      {top1.roundsPassed || 0} vòng
                    </span>
                  </>
                ) : (
                  <span className="text-xs text-slate-500 py-6">Trống</span>
                )}
              </div>

              <div className="order-3 rounded-2xl bg-orange-950/30 border-2 border-orange-400/60 p-5 text-center flex flex-col items-center">
                <span className="text-2xl mb-2">🥉</span>
                {top3 ? (
                  <>
                    <PlayerAvatar avatarId={top3.avatar} size="lg" />
                    <div className="font-black text-base mt-2">{top3.name}</div>
                    <div className="text-xs text-slate-300 font-bold mt-0.5">{(top3.totalTime || 0).toFixed(2)}s</div>
                    <span className="mt-2 px-3 py-0.5 rounded-full bg-lime-400 text-slate-950 text-xs font-black">
                      {top3.roundsPassed || 0} vòng
                    </span>
                  </>
                ) : (
                  <span className="text-xs text-slate-500 py-6">Trống</span>
                )}
              </div>
            </div>

            {rest.length > 0 && (
              <div className="space-y-2 pt-2">
                {rest.map((p, idx) => (
                  <div
                    key={p.uid}
                    className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-slate-900/80 border border-slate-800 text-xs sm:text-sm"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-black text-amber-400 w-7">#{idx + 4}</span>
                      <PlayerAvatar avatarId={p.avatar} size="sm" />
                      <span className="font-bold">{p.name}</span>
                    </div>
                    <div className="text-slate-300 font-bold">
                      {p.roundsPassed || 0} vòng • {(p.totalTime || 0).toFixed(2)}s
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ==========================================================================
  // SCREEN F: IN-GAME 3-COLUMN ARENA + LIVE TOP
  // ==========================================================================
  const alivePlayers = players.filter((p) => !p.eliminated);
  const completedCount = alivePlayers.filter((p) => p.roundDone === currentRoundIdx).length;
  const solvingCount = Math.max(0, alivePlayers.length - completedCount);
  const eliminatedCount = players.length - alivePlayers.length;
  const isSpectating = !myPlayer || myPlayer.eliminated || myPlayer.roundDone === currentRoundIdx;

  const timerColor =
    timeLeft <= 15
      ? 'border-rose-500 text-rose-600 bg-rose-50 animate-pulse'
      : timeLeft <= 45
      ? 'border-amber-500 text-amber-700 bg-amber-50'
      : 'border-slate-900 text-sky-700 bg-white';

  return (
    <div className="min-h-screen bg-[#f5f7fb] text-slate-900 flex flex-col">
      <header className="bg-white border-b-2 border-slate-900 px-3 sm:px-5 py-2 flex items-center justify-between gap-2 sticky top-0 z-40">
        <div className="flex items-center gap-2 min-w-0">
          <span className="px-2.5 py-0.5 rounded-full bg-cyan-200 border-2 border-slate-900 text-xs font-black shrink-0">
            V{currentRoundIdx + 1}/{activeRoundOrder.length}
          </span>
          <span className="font-black text-xs sm:text-sm truncate">{activeGameInfo.shortName}</span>
          <span className="hidden sm:inline-block px-2.5 py-0.5 rounded-full bg-lime-200 border border-slate-900 text-xs font-black shrink-0">
            Suất: {completedCount}/{roomData?.mode === 'marathon' ? alivePlayers.length : activeRoundCfg?.quota}
          </span>
        </div>

        <div className={`px-4 py-1 rounded-full border-2 font-black text-base sm:text-lg tracking-wider ${timerColor}`}>
          {formatMMSS(timeLeft)}
        </div>

        <div className="flex items-center gap-1.5">
          {isHost && (
            <button
              type="button"
              onClick={() => setShowHostDrawer((s) => !s)}
              className="px-2.5 py-1.5 rounded-xl bg-amber-100 border-2 border-slate-900 text-xs font-black hover:bg-amber-200 flex items-center gap-1"
            >
              <Settings className="w-3.5 h-3.5" /> Host
            </button>
          )}
          <button
            type="button"
            onClick={toggleMute}
            className="p-2 rounded-xl bg-white border-2 border-slate-900 hover:bg-slate-100"
            title={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
          >
            {muted ? <VolumeX className="w-4 h-4 text-rose-500" /> : <Volume2 className="w-4 h-4 text-emerald-600" />}
          </button>
          <button
            type="button"
            onClick={() => setShowGuideModal(true)}
            className="px-3 py-1.5 rounded-xl bg-white border-2 border-slate-900 text-xs font-black hover:bg-slate-100 flex items-center gap-1"
          >
            <HelpCircle className="w-4 h-4" /> <span className="hidden sm:inline">Hướng Dẫn</span>
          </button>
        </div>
      </header>

      {isHost && showHostDrawer && (
        <div className="bg-slate-900 text-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 font-bold">
            <Crown className="w-4 h-4 text-amber-400" />
            <span>Quản trị nhanh phòng {roomPin}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={endCurrentRound}
              className="px-3 py-1 rounded-lg bg-rose-500 hover:bg-rose-400 text-white font-black"
            >
              Kết thúc vòng ngay
            </button>
            <button
              type="button"
              onClick={() => setShowHostDrawer(false)}
              className="px-2 py-1 rounded-lg bg-slate-700"
            >
              Đóng
            </button>
          </div>
        </div>
      )}

      <main className="flex-1 max-w-[1440px] w-full mx-auto p-2.5 sm:p-4 grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 items-start">
        <aside className="lg:col-span-3 xl:col-span-2 space-y-3 order-2 lg:order-1">
          <div className="bg-white rounded-3xl border-2 border-slate-900 shadow-[0_4px_0_#0f172a] p-3.5">
            <h3 className="font-black text-xs uppercase text-slate-800 mb-2">THÔNG TIN VÒNG</h3>
            <div className="grid grid-cols-2 gap-2">
              <div className="p-2 rounded-xl bg-emerald-50 border border-emerald-200">
                <div className="text-[10px] font-bold text-slate-500">Hoàn thành</div>
                <div className="text-lg font-black text-emerald-600">{completedCount}</div>
              </div>
              <div className="p-2 rounded-xl bg-sky-50 border border-sky-200">
                <div className="text-[10px] font-bold text-slate-500">Đang giải</div>
                <div className="text-lg font-black text-sky-600">{solvingCount}</div>
              </div>
              <div className="p-2 rounded-xl bg-rose-50 border border-rose-200">
                <div className="text-[10px] font-bold text-slate-500">Bị loại</div>
                <div className="text-lg font-black text-rose-600">{eliminatedCount}</div>
              </div>
              <div className="p-2 rounded-xl bg-amber-50 border border-amber-200">
                <div className="text-[10px] font-bold text-slate-500">Còn lại</div>
                <div className="text-lg font-black text-amber-600">{alivePlayers.length}</div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-3xl border-2 border-slate-900 shadow-[0_4px_0_#0f172a] p-3.5 space-y-2.5">
            <h3 className="font-black text-xs uppercase text-slate-800">HƯỚNG DẪN</h3>
            <p className="text-xs text-slate-600 leading-relaxed">{activeGameInfo.desc}</p>
            <div className="space-y-2">
              {activeGameInfo.controls.map((ct, idx) => (
                <div key={idx} className="p-2 rounded-xl bg-sky-50 border border-sky-200">
                  <div className="text-[11px] font-black text-sky-900">{ct.title}</div>
                  <div className="text-[11px] text-slate-600 mt-0.5">{ct.tip}</div>
                </div>
              ))}
            </div>
          </div>
        </aside>

        <section className="lg:col-span-6 xl:col-span-7 bg-white rounded-3xl border-2 border-slate-900 shadow-[0_5px_0_#0f172a] p-3 sm:p-4 flex flex-col items-center justify-center min-h-[480px] order-1 lg:order-2">
          {isSpectating ? (
            <div className="text-center space-y-3 py-10">
              <div className="w-16 h-16 rounded-full bg-emerald-100 border-2 border-slate-900 flex items-center justify-center mx-auto">
                {myPlayer?.roundDone === currentRoundIdx ? (
                  <Trophy className="w-8 h-8 text-emerald-600" />
                ) : (
                  <Eye className="w-8 h-8 text-sky-600" />
                )}
              </div>
              <h2 className="text-xl font-black">
                {myPlayer?.roundDone === currentRoundIdx
                  ? `BẠN ĐÃ HOÀN THÀNH TRONG ${(myPlayer.roundTime || 0).toFixed(2)}s!`
                  : myPlayer?.eliminated
                  ? 'CHẾ ĐỘ KHÁN GIẢ (ĐÃ BỊ LOẠI)'
                  : 'CHẾ ĐỘ QUẢN TRÒ / KHÁN GIẢ'}
              </h2>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Theo dõi trực tiếp tiến độ các thí sinh còn lại ở bảng LIVE TOP bên phải. Vòng đấu sẽ tự động kết thúc khi đủ suất hoặc hết giờ.
              </p>
            </div>
          ) : (
            <>
              {activeGameId === 1 && (
                <JigsawGame
                  difficulty={activeRoundCfg.difficulty}
                  imageUrl={roomData.jigsawImage || createThemeArtwork(roomData.themeIndex)}
                  onProgress={handlePlayerProgress}
                  onComplete={handlePlayerComplete}
                />
              )}
              {activeGameId === 2 && (
                <MemoryMatchGame
                  difficulty={activeRoundCfg.difficulty}
                  onProgress={handlePlayerProgress}
                  onComplete={handlePlayerComplete}
                />
              )}
              {activeGameId === 3 && (
                <WaterSortGame
                  difficulty={activeRoundCfg.difficulty}
                  themeIndex={roomData.themeIndex}
                  seed={roomData.seed}
                  onProgress={handlePlayerProgress}
                  onComplete={handlePlayerComplete}
                />
              )}
              {activeGameId === 4 && (
                <SlidingEscapeGame
                  difficulty={activeRoundCfg.difficulty}
                  onProgress={handlePlayerProgress}
                  onComplete={handlePlayerComplete}
                />
              )}
              {activeGameId === 5 && (
                <OnetConnectGame
                  difficulty={activeRoundCfg.difficulty}
                  seed={roomData.seed}
                  onProgress={handlePlayerProgress}
                  onComplete={handlePlayerComplete}
                  onPenalty={(s) => setPenaltySec((prev) => prev + s)}
                />
              )}
              {activeGameId === 6 && (
                <BattleshipDuel1v1
                  playerName={myPlayer?.name || playerName}
                  onProgress={handlePlayerProgress}
                  onComplete={handlePlayerComplete}
                />
              )}
            </>
          )}
        </section>

        <aside className="lg:col-span-3 xl:col-span-3 bg-white rounded-3xl border-2 border-slate-900 shadow-[0_4px_0_#0f172a] p-3.5 order-3">
          <div className="flex items-center justify-between mb-2.5">
            <h3 className="font-black text-xs uppercase tracking-wider">LIVE TOP</h3>
            <span className="px-2 py-0.5 rounded-full bg-sky-100 border border-sky-400 text-[10px] font-black text-sky-800">
              TRỰC TIẾP
            </span>
          </div>

          <div className="space-y-1.5 max-h-[500px] overflow-y-auto pr-1">
            {liveRanking.map((p, idx) => {
              const isDone = p.roundDone === currentRoundIdx;
              const isMe = p.uid === user?.uid;
              return (
                <div
                  key={p.uid}
                  className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border transition-all duration-300 ${
                    isMe
                      ? 'bg-lime-100 border-slate-900'
                      : isDone
                      ? 'bg-emerald-50 border-emerald-200'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`text-xs font-black w-6 shrink-0 ${
                        idx === 0 ? 'text-amber-500' : idx === 1 ? 'text-slate-500' : idx === 2 ? 'text-orange-500' : 'text-slate-400'
                      }`}
                    >
                      #{idx + 1}
                    </span>
                    <PlayerAvatar avatarId={p.avatar} size="sm" />
                    <span className="text-xs font-bold truncate">{p.name}</span>
                  </div>

                  <div className="text-right shrink-0">
                    {isDone ? (
                      <span className="text-[11px] font-black text-emerald-600">
                        ✓ {(p.roundTime || 0).toFixed(2)}s
                      </span>
                    ) : (
                      <span className="text-xs font-black text-sky-600">{p.progress || 0}%</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
      </main>

      {showGuideModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-3xl border-2 border-slate-900 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-black text-base">{activeGameInfo.shortName}</h3>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="p-1 rounded-full hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-slate-600">{activeGameInfo.desc}</p>
            <div className="space-y-2">
              {activeGameInfo.controls.map((c, i) => (
                <div key={i} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-xs font-black text-slate-900">{c.title}</div>
                  <div className="text-xs text-slate-600 mt-0.5">{c.tip}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
