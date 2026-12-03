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
  addDoc,
} from 'firebase/firestore';

// ============================================================================
// 0. BỘ ICON SVG NỘI BỘ (TƯƠNG THÍCH 100% REACT 18 & 19 — KHÔNG LỖI CDN)
// ============================================================================
const SvgIcon = ({ className = 'w-4 h-4', children, viewBox = '0 0 24 24' }) => (
  <svg
    viewBox={viewBox}
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    {children}
  </svg>
);

const Trophy = ({ className }) => (
  <SvgIcon className={className}>
    <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
    <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
    <path d="M4 22h16" />
    <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
    <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
    <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
  </SvgIcon>
);

const Users = ({ className }) => (
  <SvgIcon className={className}>
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </SvgIcon>
);

const Play = ({ className }) => (
  <SvgIcon className={className}>
    <polygon points="6 3 20 12 6 21 6 3" />
  </SvgIcon>
);

const Crown = ({ className }) => (
  <SvgIcon className={className}>
    <path d="m2 4 3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14" />
  </SvgIcon>
);

const Volume2 = ({ className }) => (
  <SvgIcon className={className}>
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
    <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
    <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
  </SvgIcon>
);

const VolumeX = ({ className }) => (
  <SvgIcon className={className}>
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
    <line x1="22" y1="9" x2="16" y2="15" />
    <line x1="16" y1="9" x2="22" y2="15" />
  </SvgIcon>
);

const Copy = ({ className }) => (
  <SvgIcon className={className}>
    <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
    <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
  </SvgIcon>
);

const Check = ({ className }) => (
  <SvgIcon className={className}>
    <polyline points="20 6 9 17 4 12" />
  </SvgIcon>
);

const Clock = ({ className }) => (
  <SvgIcon className={className}>
    <circle cx="12" cy="12" r="10" />
    <polyline points="12 6 12 12 16 14" />
  </SvgIcon>
);

const LogOut = ({ className }) => (
  <SvgIcon className={className}>
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
    <polyline points="16 17 21 12 16 7" />
    <line x1="21" y1="12" x2="9" y2="12" />
  </SvgIcon>
);

const RotateCcw = ({ className }) => (
  <SvgIcon className={className}>
    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
    <path d="M3 3v5h5" />
  </SvgIcon>
);

const Undo2 = ({ className }) => (
  <SvgIcon className={className}>
    <path d="M9 14 4 9l5-5" />
    <path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11" />
  </SvgIcon>
);

const Shuffle = ({ className }) => (
  <SvgIcon className={className}>
    <polyline points="16 3 21 3 21 8" />
    <line x1="4" y1="20" x2="21" y2="3" />
    <polyline points="21 16 21 21 16 21" />
    <line x1="15" y1="15" x2="21" y2="21" />
    <line x1="4" y1="4" x2="9" y2="9" />
  </SvgIcon>
);

const Lightbulb = ({ className }) => (
  <SvgIcon className={className}>
    <path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5" />
    <path d="M9 18h6" />
    <path d="M10 22h4" />
  </SvgIcon>
);

const X = ({ className }) => (
  <SvgIcon className={className}>
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </SvgIcon>
);

const Radar = ({ className }) => (
  <SvgIcon className={className}>
    <path d="M19.07 4.93A10 10 0 0 0 6.99 3.34" />
    <path d="M4 6h.01" />
    <path d="M2.29 9.62A10 10 0 1 0 21.31 8.35" />
    <path d="M16.24 7.76A6 6 0 1 0 8.23 16.67" />
    <path d="M12 18h.01" />
    <path d="M17.99 11.66A6 6 0 0 1 15.77 16.67" />
    <circle cx="12" cy="12" r="2" />
    <path d="m13.41 10.59 5.66-5.66" />
  </SvgIcon>
);

const Flame = ({ className }) => (
  <SvgIcon className={className}>
    <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
  </SvgIcon>
);

const ArrowRight = ({ className }) => (
  <SvgIcon className={className}>
    <line x1="5" y1="12" x2="19" y2="12" />
    <polyline points="12 5 19 12 12 19" />
  </SvgIcon>
);

const Lock = ({ className }) => (
  <SvgIcon className={className}>
    <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
  </SvgIcon>
);

const Upload = ({ className }) => (
  <SvgIcon className={className}>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="17 8 12 3 7 8" />
    <line x1="12" y1="3" x2="12" y2="15" />
  </SvgIcon>
);

const ChevronUp = ({ className }) => (
  <SvgIcon className={className}>
    <polyline points="18 15 12 9 6 15" />
  </SvgIcon>
);

const ChevronDown = ({ className }) => (
  <SvgIcon className={className}>
    <polyline points="6 9 12 15 18 9" />
  </SvgIcon>
);

const Eye = ({ className }) => (
  <SvgIcon className={className}>
    <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
    <circle cx="12" cy="12" r="3" />
  </SvgIcon>
);

const Home = ({ className }) => (
  <SvgIcon className={className}>
    <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    <polyline points="9 22 9 12 15 12 15 22" />
  </SvgIcon>
);

const MessageSquare = ({ className }) => (
  <SvgIcon className={className}>
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
  </SvgIcon>
);

const Send = ({ className }) => (
  <SvgIcon className={className}>
    <line x1="22" y1="2" x2="11" y2="13" />
    <polygon points="22 2 15 22 11 13 2 9 22 2" />
  </SvgIcon>
);

const Settings = ({ className }) => (
  <SvgIcon className={className}>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
  </SvgIcon>
);

// ============================================================================
// 1. CẤU HÌNH FIREBASE
// ============================================================================
const rawFirebaseConfig = {
  apiKey: 'AIzaSyAz6UlovgthIALCqW5Htumsq-y4lnl9X-c',
  authDomain: 'huynhdetranhtai.firebaseapp.com',
  projectId: 'huynhdetranhtai',
  storageBucket: 'huynhdetranhtai.firebasestorage.app',
  messagingSenderId: '536737703407',
  appId: '1:536737703407:web:2367e58d20475b9ca6021a',
};

const appId = 'huynh-de-tranh-tai';
const DEFAULT_HOST_PASSWORD = 'QUANGDEPTRAI';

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
const getMessagesColRef = (pin) => collection(db, 'artifacts', appId, 'public', 'data', 'rooms', pin, 'messages');
const getHostConfigDocRef = () => doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'host_config');

// ============================================================================
// 2. BỘ TỔNG HỢP ÂM THANH WEB AUDIO API
// ============================================================================
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.volume = 1;
  }

  _init() {
    if (this.muted || this.volume <= 0) return null;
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

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, Number(v) || 0));
  }

  _tone(freq, type = 'sine', duration = 0.1, volume = 0.12, delay = 0, endFreq = null) {
    const ctx = this._init();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const finalVol = Math.max(0.0001, volume * this.volume);
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(finalVol, now + 0.01);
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
// 3. DANH SÁCH NHÂN VẬT, TRÒ CHƠI, LUẬT CHƠI & LINH VẬT CYBER-ESPORTS
// ============================================================================
const AVATARS = [
  { id: 'swordsman', name: 'Kiếm Sĩ', emoji: '⚔️', bg: 'from-amber-500/30 to-orange-600/30', border: 'border-amber-400' },
  { id: 'heroine', name: 'Nữ Hiệp', emoji: '🌸', bg: 'from-pink-500/30 to-rose-600/30', border: 'border-pink-400' },
  { id: 'pirate', name: 'Hải Tặc', emoji: '🏴‍☠️', bg: 'from-red-500/30 to-amber-600/30', border: 'border-red-400' },
  { id: 'mage', name: 'Pháp Sư', emoji: '🔮', bg: 'from-purple-500/30 to-indigo-600/30', border: 'border-purple-400' },
  { id: 'archer', name: 'Xạ Thủ', emoji: '🏹', bg: 'from-emerald-500/30 to-teal-600/30', border: 'border-emerald-400' },
  { id: 'ninja', name: 'Ninja', emoji: '🥷', bg: 'from-slate-500/30 to-cyan-600/30', border: 'border-cyan-400' },
  { id: 'princess', name: 'Công Chúa', emoji: '👑', bg: 'from-fuchsia-500/30 to-pink-600/30', border: 'border-fuchsia-400' },
  { id: 'prince', name: 'Hoàng Tử', emoji: '🛡️', bg: 'from-sky-500/30 to-blue-600/30', border: 'border-sky-400' },
  { id: 'hacker', name: 'Hacker', emoji: '💻', bg: 'from-lime-500/30 to-emerald-600/30', border: 'border-lime-400' },
  { id: 'mecha', name: 'Cơ Giáp', emoji: '🤖', bg: 'from-orange-500/30 to-yellow-600/30', border: 'border-orange-400' },
  { id: 'hero', name: 'Siêu Nhân', emoji: '⚡', bg: 'from-yellow-500/30 to-amber-600/30', border: 'border-yellow-400' },
  { id: 'warrior', name: 'Chiến Thần', emoji: '🔥', bg: 'from-rose-500/30 to-orange-600/30', border: 'border-rose-400' },
];

const GAME_CATALOG = [
  { id: 'jigsaw', title: 'Xếp Hình Ghép Mảnh', defaultDiff: 'easy', defaultDuration: 240, hasUpload: true },
  { id: 'memory', title: 'Lật Thẻ Trí Nhớ', defaultDiff: 'easy', defaultDuration: 180 },
  { id: 'water_sort', title: 'Đổ Ống Màu', defaultDiff: 'easy', defaultDuration: 240 },
  { id: 'unblock', title: 'Tìm Lối Thoát', defaultDiff: 'medium', defaultDuration: 180 },
  { id: 'pokemon_link', title: 'Nối Hình Pokémon', defaultDiff: 'easy', defaultDuration: 240 },
  { id: 'battleship', title: 'Hải Chiến 1v1', defaultDiff: 'medium', defaultDuration: 180 },
];

const GAME_RULES = {
  jigsaw: {
    goal: 'Ghép toàn bộ các mảnh ảnh theo khớp tai lồi/lõm để hoàn thiện bức tranh gốc.',
    controls: [
      { label: 'Kéo thả tự do', desc: 'Giữ và kéo mảnh lên khung ghép hoặc ra ngoài tự do (đặt sai vẫn giữ yên).' },
      { label: 'Ghép nhóm kề cạnh', desc: 'Các mảnh khớp cạnh tự hút thành nhóm và vẫn di chuyển được cả nhóm.' },
      { label: 'Chạm chọn đổi chỗ', desc: 'Chạm 2 mảnh rời để hoán đổi nhanh; bấm Ảnh gốc (2s) để soi mờ.' },
    ],
  },
  memory: {
    goal: 'Tìm và lật mở toàn bộ các cặp thẻ giống nhau nhanh nhất (4×4 Dễ, 6×6 Trung bình, 8×8 Khó).',
    controls: [
      { label: 'Chạm siêu nhạy', desc: 'Chạm trực tiếp vào thẻ để lật ngay, không cần đợi thẻ cũ úp xong.' },
      { label: 'Ghi nhớ vị trí', desc: 'Tận dụng tốc độ phản xạ để ghi nhớ các biểu tượng vừa lật.' },
    ],
  },
  water_sort: {
    goal: 'Phân loại các tầng màu sao cho mỗi ống chỉ chứa duy nhất 1 màu đồng nhất.',
    controls: [
      { label: 'Nâng lọ rót màu', desc: 'Chạm ống nguồn rồi chạm ống đích cùng màu trên cùng hoặc ống trống.' },
      { label: 'Chiến thuật', desc: 'Giữ ít nhất 1 ống trống để xoay xở; dùng Hoàn tác khi lỡ bước.' },
    ],
  },
  unblock: {
    goal: 'Kéo trượt các thanh chắn ngang/dọc để mở đường cho Phi Cơ Đỏ thoát ra cổng RA.',
    controls: [
      { label: 'Trượt thanh gỗ', desc: 'Thanh ngang chỉ trượt trái/phải, thanh dọc chỉ trượt lên/xuống.' },
      { label: 'Mở nhiều lớp', desc: 'Đôi khi cần lùi Phi Cơ Đỏ lại để mở thanh dọc chắn phía trước.' },
    ],
  },
  pokemon_link: {
    goal: 'Nối các cặp Pokémon giống nhau bằng đường gấp khúc tối đa 3 đoạn (≤ 2 góc rẽ).',
    controls: [
      { label: 'Nối nhanh', desc: 'Chạm 2 ô Pokémon giống nhau không bị cản đường (kể cả đi vòng biên ngoài).' },
      { label: 'Hỗ trợ', desc: 'Dùng Gợi ý hoặc Đảo bảng bất cứ lúc nào nếu bị bí đường.' },
    ],
  },
  battleship: {
    goal: 'Xác định tọa độ và đánh chìm toàn bộ hạm đội tàu ngầm ẩn trên bản đồ 7×7.',
    controls: [
      { label: 'Khai hỏa', desc: 'Chạm vào ô biển để bắn pháo. Trúng tàu sẽ nổ lửa đỏ.' },
      { label: 'Quét Radar', desc: 'Dùng 1 lần quét Radar 3×3 để phát hiện khu vực có tàu địch.' },
    ],
  },
};

const DIFF_LABELS = { easy: 'Dễ', medium: 'Trung bình', hard: 'Khó' };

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

// Avatar linh vật phong cách Cyber-Esports hầm hố
const MascotLogo = ({ onClick, size = 96 }) => (
  <button
    type="button"
    onClick={onClick}
    title="Huynh Đệ Tranh Tài"
    className="relative inline-flex items-center justify-center rounded-full p-1 bg-gradient-to-tr from-cyan-400 via-fuchsia-500 to-amber-400 shadow-[0_0_28px_rgba(34,211,238,0.55)] hover:scale-105 active:scale-95 transition-transform focus:outline-none select-none"
    style={{ width: size, height: size }}
  >
    <svg viewBox="0 0 120 120" className="w-full h-full rounded-full bg-[#091224]">
      <defs>
        <radialGradient id="cyberBg" cx="50%" cy="45%" r="55%">
          <stop offset="0%" stopColor="#1e3a8a" />
          <stop offset="100%" stopColor="#070d1a" />
        </radialGradient>
        <linearGradient id="bandRed" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#ef4444" />
          <stop offset="50%" stopColor="#f97316" />
          <stop offset="100%" stopColor="#dc2626" />
        </linearGradient>
        <linearGradient id="bulbGlow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
      </defs>
      <circle cx="60" cy="60" r="56" fill="url(#cyberBg)" />
      <circle cx="60" cy="60" r="51" fill="none" stroke="#facc15" strokeWidth="2.5" strokeDasharray="18 6 6 6" />
      <circle cx="60" cy="60" r="46" fill="none" stroke="#22d3ee" strokeWidth="1.5" opacity="0.7" />
      <path d="M24 47 L7 43 L16 53 L9 61 L26 55 Z" fill="#f43f5e" stroke="#fde047" strokeWidth="1" />
      <path d="M29 102 Q60 88 91 102 L95 114 L25 114 Z" fill="#b91c1c" stroke="#38bdf8" strokeWidth="1.5" />
      <path d="M34 52 Q34 86 60 89 Q86 86 86 52 Z" fill="#fed7aa" stroke="#1e293b" strokeWidth="2" />
      <path d="M39 67 L45 71" stroke="#f472b6" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M81 67 L75 71" stroke="#38bdf8" strokeWidth="2.2" strokeLinecap="round" />
      <path
        d="M27 49 Q24 26 42 20 L48 11 L58 19 L72 13 L74 23 Q92 27 93 49 Q78 36 60 36 Q42 36 27 49 Z"
        fill="#0f172a"
        stroke="#22d3ee"
        strokeWidth="1.5"
      />
      <path d="M38 25 L52 33 M60 19 L65 32 M78 27 L72 35" stroke="#d946ef" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M29 44 Q60 34 91 44 L90 54 Q60 44 30 54 Z" fill="url(#bandRed)" stroke="#fde047" strokeWidth="1.2" />
      <path d="M40 46 H55 M65 46 H80" stroke="#fef08a" strokeWidth="1.4" strokeDasharray="4 2" />
      <path d="M41 56 L53 58" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" />
      <path d="M79 56 L67 58" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" />
      <ellipse cx="47" cy="64" rx="5.5" ry="4.5" fill="#ffffff" stroke="#0f172a" strokeWidth="1.5" />
      <ellipse cx="73" cy="64" rx="5.5" ry="4.5" fill="#ffffff" stroke="#0f172a" strokeWidth="1.5" />
      <circle cx="48.5" cy="64" r="2.6" fill="#312e81" />
      <circle cx="74.5" cy="64" r="2.6" fill="#312e81" />
      <circle cx="49.5" cy="62.8" r="1" fill="#38bdf8" />
      <circle cx="75.5" cy="62.8" r="1" fill="#38bdf8" />
      <path d="M50 75 Q60 83 71 75 Q60 77 50 75 Z" fill="#ffffff" stroke="#0f172a" strokeWidth="1.5" />
      <g transform="translate(88, 36)">
        <circle cx="8" cy="10" r="11" fill="#fbbf24" opacity="0.25" />
        <path d="M8 2 A7 7 0 1 0 13 14 L12 18 H4 L3 14 A7 7 0 0 0 8 2 Z" fill="url(#bulbGlow)" stroke="#fef9c3" strokeWidth="1" />
        <rect x="5" y="18" width="6" height="3" rx="1" fill="#64748b" />
      </g>
      <path d="M22 92 Q45 106 66 94" stroke="#38bdf8" strokeWidth="2.8" fill="none" strokeLinecap="round" />
    </svg>
  </button>
);

const formatSeconds = (sec) => {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
};

function compressUploadedImage(file, onDone) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const maxDim = 540;
      const scale = Math.min(maxDim / img.width, maxDim / img.height, 1);
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      onDone(canvas.toDataURL('image/jpeg', 0.8));
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
}

// Tạo seed khác nhau cho mỗi phòng mới để đổi đề toàn bộ trò chơi so với phòng trước
function generateRoomPuzzleSeed(excludeSeed = null) {
  let nextSeed = Math.floor(100000 + Math.random() * 900000);
  if (excludeSeed !== null) {
    let guard = 0;
    while (
      (nextSeed === excludeSeed || nextSeed % 4 === excludeSeed % 4 || nextSeed % 6 === excludeSeed % 6) &&
      guard < 30
    ) {
      nextSeed = Math.floor(100000 + Math.random() * 900000);
      guard++;
    }
    if (nextSeed % 4 === excludeSeed % 4) {
      nextSeed = nextSeed + 1;
    }
  }
  return nextSeed;
}

// ============================================================================
// 4. TRÒ 1: XẾP HÌNH GHÉP MẢNH (CUSTOM JIGSAW PUZZLE — TAI LỒI/LÕM, MƯỢT 60FPS)
// ============================================================================
function buildJigsawPath(w, h, top, right, bottom, left, tab) {
  const t = tab;
  const neck = t * 0.42;
  let d = `M 0 0`;
  if (top === 0) {
    d += ` L ${w} 0`;
  } else {
    const s = top;
    d += ` L ${w * 0.36} 0 C ${w * 0.36} ${-s * neck}, ${w * 0.3} ${-s * t}, ${w * 0.5} ${-s * t} C ${w * 0.7} ${-s * t}, ${w * 0.64} ${-s * neck}, ${w * 0.64} 0 L ${w} 0`;
  }
  if (right === 0) {
    d += ` L ${w} ${h}`;
  } else {
    const s = right;
    d += ` L ${w} ${h * 0.36} C ${w + s * neck} ${h * 0.36}, ${w + s * t} ${h * 0.3}, ${w + s * t} ${h * 0.5} C ${w + s * t} ${h * 0.7}, ${w + s * neck} ${h * 0.64}, ${w} ${h * 0.64} L ${w} ${h}`;
  }
  if (bottom === 0) {
    d += ` L 0 ${h}`;
  } else {
    const s = bottom;
    d += ` L ${w * 0.64} ${h} C ${w * 0.64} ${h + s * neck}, ${w * 0.7} ${h + s * t}, ${w * 0.5} ${h + s * t} C ${w * 0.3} ${h + s * t}, ${w * 0.36} ${h + s * neck}, ${w * 0.36} ${h} L 0 ${h}`;
  }
  if (left === 0) {
    d += ` L 0 0`;
  } else {
    const s = left;
    d += ` L 0 ${h * 0.64} C ${-s * neck} ${h * 0.64}, ${-s * t} ${h * 0.7}, ${-s * t} ${h * 0.5} C ${-s * t} ${h * 0.3}, ${-s * neck} ${h * 0.36}, 0 ${h * 0.36} L 0 0`;
  }
  return d + ' Z';
}

function createJigsawPieces(cols, rows, boardW, boardH, arenaW, trayTop, trayH, seed = 0) {
  const pw = boardW / cols;
  const ph = boardH / rows;
  const total = cols * rows;

  const hEdges = Array.from({ length: rows - 1 }, (_, r) =>
    Array.from({ length: cols }, (_, c) => (((r * 13 + c * 7 + seed) % 2 === 0) ? 1 : -1))
  );
  const vEdges = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols - 1 }, (_, c) => (((r * 11 + c * 5 + seed) % 2 === 0) ? 1 : -1))
  );

  // Tối ưu khoảng cách thoáng trong khay dưới kể cả chế độ Khó 64 mảnh
  const trayCols = total <= 24 ? 8 : total <= 48 ? 12 : 13;
  const trayRows = Math.ceil(total / trayCols);
  const cellW = (arenaW - 20) / trayCols;
  const cellH = Math.max(26, (trayH - 12) / trayRows);

  const order = Array.from({ length: total }, (_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }

  const pieces = [];
  for (let idx = 0; idx < total; idx++) {
    const r = Math.floor(idx / cols);
    const c = idx % cols;
    const slot = order[idx];
    const tr = Math.floor(slot / trayCols);
    const tc = slot % trayCols;

    const top = r === 0 ? 0 : -hEdges[r - 1][c];
    const bottom = r === rows - 1 ? 0 : hEdges[r][c];
    const left = c === 0 ? 0 : -vEdges[r][c - 1];
    const right = c === cols - 1 ? 0 : vEdges[r][c];

    const x = 10 + tc * cellW + (cellW - pw) / 2;
    const y = trayTop + 6 + tr * cellH + (cellH - ph) / 2;

    pieces.push({
      id: idx,
      r,
      c,
      x,
      y,
      groupId: idx,
      z: idx + 1,
      top,
      right,
      bottom,
      left,
    });
  }
  return pieces;
}

function JigsawGame({ difficulty = 'easy', customImage, puzzleSeed = 0, onComplete, onProgress }) {
  // Dễ: 24 mảnh (6×4), Trung bình: 48 mảnh (8×6), Khó: 64 mảnh (8×8)
  const cols = difficulty === 'easy' ? 6 : 8;
  const rows = difficulty === 'easy' ? 4 : difficulty === 'medium' ? 6 : 8;
  const total = cols * rows;
  const imgSrc =
    customImage || PUZZLE_PRESET_IMAGES[Math.abs(Number(puzzleSeed) || 0) % PUZZLE_PRESET_IMAGES.length];

  const arenaW = 580;
  const boardW = difficulty === 'hard' ? 256 : difficulty === 'medium' ? 304 : 348;
  const boardH = difficulty === 'hard' ? 256 : difficulty === 'medium' ? 228 : 232;
  const boardX = (arenaW - boardW) / 2;
  const boardY = 8;
  const trayTop = boardY + boardH + 10;
  const trayH = difficulty === 'hard' ? 248 : difficulty === 'medium' ? 208 : 172;
  const arenaH = trayTop + trayH + 8;

  const pw = boardW / cols;
  const ph = boardH / rows;
  const tabSize = Math.min(pw, ph) * 0.21;
  const pad = Math.ceil(tabSize + 2);

  const [pieces, setPieces] = useState(() =>
    createJigsawPieces(cols, rows, boardW, boardH, arenaW, trayTop, trayH, puzzleSeed)
  );
  const [selectedId, setSelectedId] = useState(null);
  const [ghostVisible, setGhostVisible] = useState(false);
  const [solved, setSolved] = useState(false);

  const arenaRef = useRef(null);
  const ghostTimerRef = useRef(null);
  const topZRef = useRef(total + 5);
  const pieceNodesRef = useRef({});
  const dragRef = useRef(null);
  const rafRef = useRef(null);
  const onProgressRef = useRef(onProgress);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onProgressRef.current = onProgress;
    onCompleteRef.current = onComplete;
  }, [onProgress, onComplete]);

  useEffect(() => {
    topZRef.current = total + 5;
    setPieces(createJigsawPieces(cols, rows, boardW, boardH, arenaW, trayTop, trayH, puzzleSeed));
    setSelectedId(null);
    setSolved(false);
  }, [cols, rows, boardW, boardH, arenaW, trayTop, trayH, puzzleSeed, customImage, total]);

  useEffect(() => {
    return () => {
      if (ghostTimerRef.current) clearTimeout(ghostTimerRef.current);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const progressPct = useMemo(() => {
    if (solved) return 100;
    const groupCounts = {};
    let snappedOnBoard = 0;
    pieces.forEach((p) => {
      groupCounts[p.groupId] = (groupCounts[p.groupId] || 0) + 1;
      const targetX = boardX + p.c * pw;
      const targetY = boardY + p.r * ph;
      if (Math.hypot(p.x - targetX, p.y - targetY) < Math.min(pw, ph) * 0.35) {
        snappedOnBoard++;
      }
    });
    const maxGroup = Math.max(1, ...Object.values(groupCounts));
    const groupRatio = (maxGroup - 1) / Math.max(1, total - 1);
    const boardRatio = snappedOnBoard / total;
    return Math.min(99, Math.round(Math.max(groupRatio, boardRatio) * 100));
  }, [pieces, solved, boardX, boardY, pw, ph, total]);

  useEffect(() => {
    onProgressRef.current?.(progressPct);
  }, [progressPct]);

  const handleShowGhost = () => {
    sfx.click();
    setGhostVisible(true);
    if (ghostTimerRef.current) clearTimeout(ghostTimerRef.current);
    ghostTimerRef.current = setTimeout(() => setGhostVisible(false), 2000);
  };

  const handlePointerDownPiece = (e, piece) => {
    if (solved) return;
    e.stopPropagation();
    const arenaRect = arenaRef.current?.getBoundingClientRect();
    if (!arenaRect) return;

    const scaleX = arenaW / arenaRect.width;
    const scaleY = arenaH / arenaRect.height;

    const groupMembers = pieces.filter((p) => p.groupId === piece.groupId);
    const nextZ = ++topZRef.current;

    groupMembers.forEach((m) => {
      const node = pieceNodesRef.current[m.id];
      if (node) node.style.zIndex = String(nextZ);
    });

    dragRef.current = {
      pieceId: piece.id,
      groupId: piece.groupId,
      memberIds: groupMembers.map((m) => m.id),
      startClientX: e.clientX,
      startClientY: e.clientY,
      scaleX,
      scaleY,
      dx: 0,
      dy: 0,
      moved: false,
      z: nextZ,
    };

    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handleArenaPointerMove = (e) => {
    const d = dragRef.current;
    if (!d) return;
    const dx = (e.clientX - d.startClientX) * d.scaleX;
    const dy = (e.clientY - d.startClientY) * d.scaleY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) d.moved = true;
    d.dx = dx;
    d.dy = dy;

    if (!rafRef.current) {
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null;
        const cur = dragRef.current;
        if (!cur) return;
        for (let i = 0; i < cur.memberIds.length; i++) {
          const node = pieceNodesRef.current[cur.memberIds[i]];
          if (node) {
            node.style.transform = `translate3d(${cur.dx}px, ${cur.dy}px, 0)`;
          }
        }
      });
    }
  };

  const handleArenaPointerUp = () => {
    const d = dragRef.current;
    if (!d) return;
    dragRef.current = null;
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    d.memberIds.forEach((id) => {
      const node = pieceNodesRef.current[id];
      if (node) node.style.transform = '';
    });

    if (!d.moved) {
      const clicked = pieces.find((p) => p.id === d.pieceId);
      if (!clicked) return;
      const groupSize = pieces.filter((p) => p.groupId === clicked.groupId).length;
      if (groupSize > 1) {
        setSelectedId(null);
        return;
      }
      if (selectedId === null) {
        sfx.click();
        setSelectedId(clicked.id);
      } else if (selectedId === clicked.id) {
        setSelectedId(null);
      } else {
        const first = pieces.find((p) => p.id === selectedId);
        if (first && pieces.filter((p) => p.groupId === first.groupId).length === 1) {
          sfx.slide();
          setPieces((prev) =>
            prev.map((p) => {
              if (p.id === first.id) return { ...p, x: clicked.x, y: clicked.y, z: d.z };
              if (p.id === clicked.id) return { ...p, x: first.x, y: first.y, z: d.z };
              return p;
            })
          );
        }
        setSelectedId(null);
      }
      return;
    }

    setSelectedId(null);
    const snapDist = Math.min(pw, ph) * 0.34;

    setPieces((prev) => {
      let next = prev.map((p) => {
        if (p.groupId !== d.groupId) return p;
        return {
          ...p,
          x: Math.max(-pw * 0.25, Math.min(arenaW - pw * 0.75, p.x + d.dx)),
          y: Math.max(-ph * 0.25, Math.min(arenaH - ph * 0.75, p.y + d.dy)),
          z: d.z,
        };
      });

      const movedGroup = next.filter((p) => p.groupId === d.groupId);
      const anchor = movedGroup[0];
      if (anchor) {
        const targetX = boardX + anchor.c * pw;
        const targetY = boardY + anchor.r * ph;
        if (Math.hypot(anchor.x - targetX, anchor.y - targetY) <= snapDist) {
          const shiftX = targetX - anchor.x;
          const shiftY = targetY - anchor.y;
          next = next.map((p) =>
            p.groupId === d.groupId ? { ...p, x: p.x + shiftX, y: p.y + shiftY } : p
          );
        }
      }

      let mergedAny = false;
      let currentGroupId = d.groupId;
      for (let loop = 0; loop < 3; loop++) {
        let foundMerge = false;
        const myGroup = next.filter((p) => p.groupId === currentGroupId);
        const others = next.filter((p) => p.groupId !== currentGroupId);

        for (let i = 0; i < myGroup.length && !foundMerge; i++) {
          const a = myGroup[i];
          for (let j = 0; j < others.length && !foundMerge; j++) {
            const b = others[j];
            const dr = b.r - a.r;
            const dc = b.c - a.c;
            if (Math.abs(dr) + Math.abs(dc) !== 1) continue;
            const expectedAx = b.x - dc * pw;
            const expectedAy = b.y - dr * ph;
            if (Math.hypot(a.x - expectedAx, a.y - expectedAy) <= snapDist) {
              const adjX = expectedAx - a.x;
              const adjY = expectedAy - a.y;
              const targetGid = b.groupId;
              next = next.map((p) => {
                if (p.groupId === currentGroupId) {
                  return { ...p, x: p.x + adjX, y: p.y + adjY, groupId: targetGid };
                }
                return p;
              });
              currentGroupId = targetGid;
              mergedAny = true;
              foundMerge = true;
            }
          }
        }
        if (!foundMerge) break;
      }

      if (mergedAny) sfx.match();
      else sfx.slide();

      const uniqueGroups = new Set(next.map((p) => p.groupId));
      if (uniqueGroups.size === 1) {
        const p0 = next[0];
        const fixX = boardX + p0.c * pw - p0.x;
        const fixY = boardY + p0.r * ph - p0.y;
        next = next.map((p) => ({ ...p, x: p.x + fixX, y: p.y + fixY }));
        setSolved(true);
        sfx.win();
        setTimeout(() => {
          onProgressRef.current?.(100);
          onCompleteRef.current?.();
        }, 180);
      }

      return next;
    });
  };

  return (
    <div className="flex flex-col items-center w-full h-full select-none">
      <div className="flex flex-wrap items-center justify-between gap-2 w-full max-w-[580px] mb-1.5">
        <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
          {cols}×{rows} ({total} mảnh) • Hoàn thành: {progressPct}%
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleShowGhost}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 text-[11px] font-bold border border-slate-700"
          >
            <Eye className="w-3.5 h-3.5" /> Ảnh gốc (2s)
          </button>
          <button
            type="button"
            onClick={() => {
              sfx.click();
              setPieces(createJigsawPieces(cols, rows, boardW, boardH, arenaW, trayTop, trayH, Date.now()));
              setSelectedId(null);
              setSolved(false);
            }}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold border border-slate-700"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Xáo lại
          </button>
        </div>
      </div>

      <div
        ref={arenaRef}
        onPointerMove={handleArenaPointerMove}
        onPointerUp={handleArenaPointerUp}
        onPointerCancel={handleArenaPointerUp}
        className="relative w-full max-w-[580px] rounded-2xl bg-[#071122] border border-slate-700/80 shadow-2xl overflow-hidden touch-none"
        style={{ aspectRatio: `${arenaW} / ${arenaH}` }}
      >
        <div
          className="absolute rounded-xl bg-[#162742]/90 border-2 border-cyan-400/75 shadow-[0_0_24px_rgba(34,211,238,0.18)] pointer-events-none"
          style={{
            left: `${(boardX / arenaW) * 100}%`,
            top: `${(boardY / arenaH) * 100}%`,
            width: `${(boardW / arenaW) * 100}%`,
            height: `${(boardH / arenaH) * 100}%`,
          }}
        >
          {ghostVisible && (
            <img
              src={imgSrc}
              alt="Ảnh gốc mờ"
              className="w-full h-full object-cover opacity-40 rounded-lg transition-opacity"
            />
          )}
        </div>

        <div
          className="absolute rounded-xl bg-[#0b182e]/95 border border-cyan-500/30 pointer-events-none"
          style={{
            left: `${(6 / arenaW) * 100}%`,
            top: `${(trayTop / arenaH) * 100}%`,
            width: `${((arenaW - 12) / arenaW) * 100}%`,
            height: `${(trayH / arenaH) * 100}%`,
          }}
        />

        {pieces.map((p) => {
          const isSelected = selectedId === p.id;
          const svgW = pw + pad * 2;
          const svgH = ph + pad * 2;
          const pathD = buildJigsawPath(pw, ph, p.top, p.right, p.bottom, p.left, tabSize);
          const clipId = `jig-${puzzleSeed}-${p.id}`;

          return (
            <div
              key={p.id}
              ref={(el) => {
                if (el) pieceNodesRef.current[p.id] = el;
              }}
              onPointerDown={(e) => handlePointerDownPiece(e, p)}
              style={{
                left: `${((p.x - pad) / arenaW) * 100}%`,
                top: `${((p.y - pad) / arenaH) * 100}%`,
                width: `${(svgW / arenaW) * 100}%`,
                height: `${(svgH / arenaH) * 100}%`,
                zIndex: p.z,
                willChange: 'transform',
              }}
              className="absolute cursor-grab active:cursor-grabbing"
            >
              <svg
                viewBox={`${-pad} ${-pad} ${svgW} ${svgH}`}
                className={`w-full h-full overflow-visible ${
                  isSelected ? 'drop-shadow-[0_0_8px_rgba(250,204,21,0.95)]' : 'drop-shadow-[0_2px_3px_rgba(0,0,0,0.65)]'
                }`}
              >
                <defs>
                  <clipPath id={clipId}>
                    <path d={pathD} />
                  </clipPath>
                </defs>
                <image
                  href={imgSrc}
                  x={-p.c * pw}
                  y={-p.r * ph}
                  width={boardW}
                  height={boardH}
                  preserveAspectRatio="none"
                  clipPath={`url(#${clipId})`}
                />
                <path
                  d={pathD}
                  fill="none"
                  stroke={isSelected ? '#fde047' : 'rgba(255,255,255,0.45)'}
                  strokeWidth={isSelected ? 2.2 : 0.9}
                />
              </svg>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// 5. TRÒ 2: LẬT THẺ TRÍ NHỚ (4×4 DỄ | 6×6 TRUNG BÌNH | 8×8 KHÓ — SIÊU NHẠY)
// ============================================================================
const MEMORY_ICONS = [
  '🐉', '🦊', '🦁', '🐼', '🐯', '🦄', '🐙', '🦅',
  '🐺', '🦋', '🐢', '🐬', '🐸', '🦉', '🦈', '🦚',
  '🦩', '🐝', '🐞', '🦀', '🦖', '🐳', '🦓', '🦒',
  '🦘', '🦔', '🦜', '🦢', '🐧', '🐨', '🐵', '🐶',
  '🐱', '🐰', '🐻', '🐷',
];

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

function MemoryGame({ difficulty = 'easy', puzzleSeed = 0, onComplete, onProgress }) {
  // Dễ: 4×4 (8 cặp), Trung bình: 6×6 (18 cặp), Khó: 8×8 (32 cặp)
  const cols = difficulty === 'easy' ? 4 : difficulty === 'medium' ? 6 : 8;
  const pairCount = (cols * cols) / 2;

  const [cards, setCards] = useState(() => generateMemoryDeck(pairCount, puzzleSeed));
  const [flipped, setFlipped] = useState([]);
  const [mismatchPair, setMismatchPair] = useState([]);
  const [moves, setMoves] = useState(0);
  const mismatchTimerRef = useRef(null);
  const onProgressRef = useRef(onProgress);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onProgressRef.current = onProgress;
    onCompleteRef.current = onComplete;
  }, [onProgress, onComplete]);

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

  const matchedPairs = useMemo(() => cards.filter((c) => c.matched).length / 2, [cards]);

  useEffect(() => {
    onProgressRef.current?.(Math.round((matchedPairs / pairCount) * 100));
  }, [matchedPairs, pairCount]);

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
        const nextCards = cards.map((c, i) => (i === a || i === b ? { ...c, matched: true } : c));
        setCards(nextCards);
        setFlipped([]);
        setMismatchPair([]);
        if (nextCards.every((c) => c.matched)) {
          sfx.win();
          onProgressRef.current?.(100);
          onCompleteRef.current?.();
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

  const textSizeClass =
    cols === 8 ? 'text-base sm:text-xl' : cols === 6 ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl';
  const gapClass = cols === 8 ? 'gap-1 sm:gap-1.5' : cols === 6 ? 'gap-1.5 sm:gap-2' : 'gap-2';
  const maxBoardWidth = cols === 8 ? 'max-w-[490px]' : cols === 6 ? 'max-w-[450px]' : 'max-w-[400px]';

  return (
    <div className={`flex flex-col items-center justify-center w-full ${maxBoardWidth} mx-auto h-full`}>
      <div className="flex items-center justify-between w-full mb-2.5">
        <span className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
          {cols}×{cols} • Đã ghép: {matchedPairs}/{pairCount} cặp
        </span>
        <span className="text-xs font-bold text-slate-300">Lượt lật: {moves}</span>
      </div>

      <div
        className={`grid ${gapClass} w-full aspect-square bg-slate-950 p-2 sm:p-2.5 rounded-2xl border border-slate-700`}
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
              className={`w-full h-full rounded-lg sm:rounded-xl flex items-center justify-center ${textSizeClass} font-bold transition-transform duration-75 touch-manipulation select-none ${
                card.matched
                  ? 'bg-emerald-500/25 border-2 border-emerald-400 scale-95'
                  : isMismatch
                  ? 'bg-rose-500/25 border-2 border-rose-400 scale-100'
                  : isOpen
                  ? 'bg-white border-2 border-cyan-400 scale-105 shadow-lg'
                  : 'bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700 hover:border-cyan-500/60 active:scale-90 text-cyan-400/50'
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
// 6. TRÒ 3: ĐỔ ỐNG MÀU (HIỆU ỨNG NÂNG LỌ NGHIÊNG RÓT NHANH & TĂNG ĐỘ KHÓ CÂN BẰNG)
// ============================================================================
const TUBE_COLORS = {
  R: { cls: 'bg-gradient-to-t from-red-600 to-rose-400', hex: '#f43f5e' },
  B: { cls: 'bg-gradient-to-t from-blue-600 to-sky-400', hex: '#38bdf8' },
  G: { cls: 'bg-gradient-to-t from-emerald-600 to-lime-400', hex: '#34d399' },
  Y: { cls: 'bg-gradient-to-t from-amber-500 to-yellow-300', hex: '#facc15' },
  P: { cls: 'bg-gradient-to-t from-purple-600 to-fuchsia-400', hex: '#d946ef' },
  C: { cls: 'bg-gradient-to-t from-cyan-600 to-teal-300', hex: '#2dd4bf' },
  O: { cls: 'bg-gradient-to-t from-orange-600 to-amber-400', hex: '#fb923c' },
  K: { cls: 'bg-gradient-to-t from-pink-600 to-rose-300', hex: '#f472b6' },
  I: { cls: 'bg-gradient-to-t from-indigo-700 to-violet-400', hex: '#818cf8' },
};

function generateWaterTubes(difficulty, puzzleSeed = 0) {
  const colorCount = difficulty === 'easy' ? 5 : difficulty === 'medium' ? 7 : 8;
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

  for (let pass = 0; pass < 4; pass++) {
    for (let t = 0; t < colorCount; t++) {
      for (let lvl = 1; lvl < 4; lvl++) {
        if (tubes[t][lvl] === tubes[t][lvl - 1]) {
          const otherT = (t + 1 + Math.floor(Math.random() * (colorCount - 1))) % colorCount;
          const otherLvl = Math.floor(Math.random() * 4);
          if (tubes[otherT][otherLvl] !== tubes[t][lvl]) {
            const tmp = tubes[t][lvl];
            tubes[t][lvl] = tubes[otherT][otherLvl];
            tubes[otherT][otherLvl] = tmp;
          }
        }
      }
    }
  }

  for (let t = 0; t < colorCount; t++) {
    if (tubes[t].every((c) => c === tubes[t][0])) {
      const nextT = (t + 1) % colorCount;
      const tmp = tubes[t][3];
      tubes[t][3] = tubes[nextT][0];
      tubes[nextT][0] = tmp;
    }
  }

  tubes.push([], []);
  return tubes;
}

function WaterSortGame({ difficulty = 'easy', puzzleSeed = 0, onComplete, onProgress }) {
  const colorCount = difficulty === 'easy' ? 5 : difficulty === 'medium' ? 7 : 8;
  const [tubes, setTubes] = useState(() => generateWaterTubes(difficulty, puzzleSeed));
  const [history, setHistory] = useState([]);
  const [selected, setSelected] = useState(null);
  const [pourAnim, setPourAnim] = useState(null);
  const [moves, setMoves] = useState(0);
  const [solved, setSolved] = useState(false);
  const pourTimerRef = useRef(null);
  const onProgressRef = useRef(onProgress);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onProgressRef.current = onProgress;
    onCompleteRef.current = onComplete;
  }, [onProgress, onComplete]);

  useEffect(() => {
    if (pourTimerRef.current) clearTimeout(pourTimerRef.current);
    setTubes(generateWaterTubes(difficulty, puzzleSeed));
    setHistory([]);
    setSelected(null);
    setPourAnim(null);
    setMoves(0);
    setSolved(false);
  }, [difficulty, puzzleSeed]);

  useEffect(() => {
    return () => {
      if (pourTimerRef.current) clearTimeout(pourTimerRef.current);
    };
  }, []);

  const doneTubes = useMemo(
    () => tubes.filter((t) => t.length === 4 && t.every((c) => c === t[0])).length,
    [tubes]
  );

  useEffect(() => {
    onProgressRef.current?.(Math.round((doneTubes / colorCount) * 100));
  }, [doneTubes, colorCount]);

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
      const fromIdx = selected;
      const dir = idx > fromIdx ? 1 : -1;
      setPourAnim({ from: fromIdx, to: idx, color: topColor, dir });
      setHistory((h) => [...h, tubes]);
      setTubes(nextTubes);
      setMoves((m) => m + 1);
      setSelected(null);

      if (pourTimerRef.current) clearTimeout(pourTimerRef.current);
      pourTimerRef.current = setTimeout(() => setPourAnim(null), 220);

      const isDone = nextTubes.every(
        (t) => t.length === 0 || (t.length === 4 && t.every((c) => c === t[0]))
      );
      if (isDone) {
        setSolved(true);
        sfx.win();
        onProgressRef.current?.(100);
        onCompleteRef.current?.();
      }
    }
  };

  return (
    <div className="flex flex-col items-center justify-center w-full max-w-xl mx-auto h-full">
      <div className="flex items-center justify-between w-full mb-4">
        <span className="text-xs font-bold px-3 py-1 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">
          Hoàn thành: {doneTubes}/{colorCount} ống • Bước rót: {moves}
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
              setPourAnim(null);
              setMoves(0);
              setSolved(false);
            }}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Xếp lại
          </button>
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-4 sm:gap-5 py-8 px-4 bg-slate-950 rounded-2xl w-full border border-slate-700">
        {tubes.map((tube, idx) => {
          const isSel = selected === idx;
          const isPouringFrom = pourAnim?.from === idx;
          const isPouringTo = pourAnim?.to === idx;
          const isFullDone = tube.length === 4 && tube.every((c) => c === tube[0]);

          let transformStyle = '';
          if (isPouringFrom) {
            transformStyle = `translateY(-26px) rotate(${pourAnim.dir * 26}deg)`;
          } else if (isSel) {
            transformStyle = 'translateY(-14px)';
          }

          return (
            <button
              key={idx}
              type="button"
              onPointerDown={() => handleTubeClick(idx)}
              style={{ transform: transformStyle }}
              className={`relative w-12 sm:w-14 h-36 rounded-b-3xl rounded-t-md border-2 flex flex-col-reverse overflow-visible p-1 gap-1 transition-all duration-150 touch-manipulation ${
                isPouringFrom
                  ? 'border-cyan-400 shadow-[0_0_22px_rgba(34,211,238,0.6)] bg-slate-800 z-20'
                  : isPouringTo
                  ? 'border-emerald-400 shadow-[0_0_16px_rgba(52,211,153,0.5)] bg-slate-800'
                  : isSel
                  ? 'border-amber-400 shadow-[0_0_16px_rgba(251,191,36,0.55)] bg-slate-800 z-10'
                  : isFullDone
                  ? 'border-emerald-400 bg-slate-800/80'
                  : 'border-slate-500 bg-slate-900 hover:border-slate-300'
              }`}
            >
              {isPouringTo && (
                <div
                  className="absolute -top-6 left-1/2 -translate-x-1/2 w-2 h-14 rounded-full pointer-events-none animate-pulse"
                  style={{ backgroundColor: TUBE_COLORS[pourAnim.color]?.hex || '#38bdf8' }}
                />
              )}
              {tube.map((c, li) => (
                <div
                  key={li}
                  className={`w-full h-1/4 rounded-md transition-all duration-150 ${TUBE_COLORS[c]?.cls || ''}`}
                />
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
// 7. TRÒ 4: TÌM LỐI THOÁT (KHO 12 ĐỀ NHIỀU LỚP ĐÃ KIỂM CHỨNG & ĐỔI ĐỀ LIÊN TỤC)
// ============================================================================
const UNBLOCK_LEVEL_VARIANTS = {
  easy: [
    [
      { id: 'target', r: 2, c: 0, len: 2, dir: 'h', isTarget: true },
      { id: 'b1', r: 1, c: 2, len: 2, dir: 'v' },
      { id: 'b2', r: 0, c: 1, len: 2, dir: 'h' },
      { id: 'b3', r: 0, c: 3, len: 3, dir: 'v' },
      { id: 'b4', r: 3, c: 2, len: 2, dir: 'h' },
      { id: 'b5', r: 1, c: 5, len: 3, dir: 'v' },
      { id: 'b6', r: 4, c: 4, len: 2, dir: 'h' },
      { id: 'b7', r: 3, c: 0, len: 2, dir: 'v' },
    ],
    [
      { id: 'target', r: 2, c: 1, len: 2, dir: 'h', isTarget: true },
      { id: 'b1', r: 0, c: 3, len: 3, dir: 'v' },
      { id: 'b2', r: 3, c: 2, len: 3, dir: 'h' },
      { id: 'b3', r: 1, c: 5, len: 3, dir: 'v' },
      { id: 'b4', r: 4, c: 4, len: 2, dir: 'h' },
      { id: 'b5', r: 0, c: 0, len: 3, dir: 'v' },
      { id: 'b6', r: 0, c: 1, len: 2, dir: 'h' },
      { id: 'b7', r: 4, c: 0, len: 2, dir: 'v' },
      { id: 'b8', r: 1, c: 4, len: 2, dir: 'v' },
      { id: 'b9', r: 0, c: 4, len: 2, dir: 'h' },
    ],
    [
      { id: 'target', r: 2, c: 0, len: 2, dir: 'h', isTarget: true },
      { id: 'b1', r: 1, c: 2, len: 2, dir: 'v' },
      { id: 'b2', r: 0, c: 2, len: 3, dir: 'h' },
      { id: 'b3', r: 1, c: 4, len: 3, dir: 'v' },
      { id: 'b4', r: 3, c: 1, len: 2, dir: 'h' },
      { id: 'b5', r: 4, c: 2, len: 3, dir: 'h' },
      { id: 'b6', r: 3, c: 0, len: 2, dir: 'v' },
      { id: 'b7', r: 0, c: 5, len: 3, dir: 'v' },
      { id: 'b8', r: 5, c: 3, len: 2, dir: 'h' },
    ],
    [
      { id: 'target', r: 2, c: 1, len: 2, dir: 'h', isTarget: true },
      { id: 'b1', r: 1, c: 3, len: 2, dir: 'v' },
      { id: 'b2', r: 0, c: 1, len: 3, dir: 'h' },
      { id: 'b3', r: 0, c: 4, len: 3, dir: 'v' },
      { id: 'b4', r: 3, c: 3, len: 3, dir: 'h' },
      { id: 'b5', r: 4, c: 0, len: 2, dir: 'v' },
      { id: 'b6', r: 4, c: 1, len: 2, dir: 'h' },
      { id: 'b7', r: 5, c: 3, len: 2, dir: 'h' },
      { id: 'b8', r: 1, c: 5, len: 2, dir: 'v' },
    ],
  ],
  medium: [
    [
      { id: 'target', r: 2, c: 1, len: 2, dir: 'h', isTarget: true },
      { id: 'b1', r: 0, c: 2, len: 2, dir: 'v' },
      { id: 'b2', r: 0, c: 3, len: 2, dir: 'h' },
      { id: 'b3', r: 0, c: 5, len: 3, dir: 'v' },
      { id: 'b4', r: 1, c: 3, len: 3, dir: 'v' },
      { id: 'b5', r: 4, c: 2, len: 2, dir: 'v' },
      { id: 'b6', r: 4, c: 3, len: 2, dir: 'h' },
      { id: 'b7', r: 5, c: 3, len: 2, dir: 'h' },
      { id: 'b8', r: 3, c: 1, len: 2, dir: 'h' },
      { id: 'b9', r: 0, c: 0, len: 2, dir: 'v' },
      { id: 'b10', r: 1, c: 4, len: 2, dir: 'v' },
    ],
    [
      { id: 'target', r: 2, c: 0, len: 2, dir: 'h', isTarget: true },
      { id: 'b1', r: 0, c: 0, len: 2, dir: 'v' },
      { id: 'b2', r: 0, c: 3, len: 3, dir: 'h' },
      { id: 'b3', r: 1, c: 2, len: 2, dir: 'v' },
      { id: 'b4', r: 1, c: 5, len: 3, dir: 'v' },
      { id: 'b5', r: 3, c: 1, len: 2, dir: 'h' },
      { id: 'b6', r: 2, c: 4, len: 2, dir: 'v' },
      { id: 'b7', r: 5, c: 0, len: 2, dir: 'h' },
      { id: 'b8', r: 4, c: 4, len: 2, dir: 'h' },
      { id: 'b9', r: 5, c: 3, len: 2, dir: 'h' },
      { id: 'b10', r: 0, c: 1, len: 2, dir: 'h' },
      { id: 'b11', r: 1, c: 3, len: 2, dir: 'v' },
    ],
    [
      { id: 'target', r: 2, c: 1, len: 2, dir: 'h', isTarget: true },
      { id: 'b1', r: 0, c: 0, len: 3, dir: 'v' },
      { id: 'b2', r: 0, c: 1, len: 2, dir: 'h' },
      { id: 'b3', r: 0, c: 3, len: 3, dir: 'v' },
      { id: 'b4', r: 1, c: 4, len: 2, dir: 'v' },
      { id: 'b5', r: 1, c: 5, len: 3, dir: 'v' },
      { id: 'b6', r: 3, c: 1, len: 3, dir: 'h' },
      { id: 'b7', r: 4, c: 4, len: 2, dir: 'h' },
      { id: 'b8', r: 5, c: 2, len: 2, dir: 'h' },
      { id: 'b9', r: 4, c: 0, len: 2, dir: 'v' },
      { id: 'b10', r: 0, c: 4, len: 2, dir: 'h' },
    ],
    [
      { id: 'target', r: 2, c: 0, len: 2, dir: 'h', isTarget: true },
      { id: 'b1', r: 0, c: 2, len: 3, dir: 'v' },
      { id: 'b2', r: 0, c: 3, len: 3, dir: 'h' },
      { id: 'b3', r: 1, c: 4, len: 2, dir: 'v' },
      { id: 'b4', r: 1, c: 5, len: 3, dir: 'v' },
      { id: 'b5', r: 0, c: 0, len: 2, dir: 'h' },
      { id: 'b6', r: 3, c: 1, len: 2, dir: 'h' },
      { id: 'b7', r: 4, c: 4, len: 2, dir: 'h' },
      { id: 'b8', r: 5, c: 2, len: 2, dir: 'h' },
      { id: 'b9', r: 1, c: 0, len: 2, dir: 'h' },
      { id: 'b10', r: 3, c: 3, len: 2, dir: 'h' },
    ],
  ],
  hard: [
    [
      { id: 'target', r: 2, c: 1, len: 2, dir: 'h', isTarget: true },
      { id: 'b1', r: 0, c: 1, len: 2, dir: 'h' },
      { id: 'b2', r: 1, c: 1, len: 2, dir: 'h' },
      { id: 'b3', r: 0, c: 3, len: 3, dir: 'v' },
      { id: 'b4', r: 0, c: 4, len: 2, dir: 'h' },
      { id: 'b5', r: 1, c: 4, len: 2, dir: 'v' },
      { id: 'b6', r: 1, c: 5, len: 2, dir: 'v' },
      { id: 'b7', r: 3, c: 0, len: 2, dir: 'v' },
      { id: 'b8', r: 3, c: 2, len: 2, dir: 'h' },
      { id: 'b9', r: 4, c: 2, len: 2, dir: 'v' },
      { id: 'b10', r: 4, c: 3, len: 2, dir: 'h' },
      { id: 'b11', r: 5, c: 3, len: 2, dir: 'h' },
      { id: 'b12', r: 0, c: 0, len: 2, dir: 'v' },
    ],
    [
      { id: 'target', r: 2, c: 0, len: 2, dir: 'h', isTarget: true },
      { id: 'b1', r: 0, c: 2, len: 3, dir: 'v' },
      { id: 'b2', r: 0, c: 3, len: 2, dir: 'h' },
      { id: 'b3', r: 0, c: 5, len: 3, dir: 'v' },
      { id: 'b4', r: 1, c: 3, len: 2, dir: 'v' },
      { id: 'b5', r: 1, c: 4, len: 2, dir: 'v' },
      { id: 'b6', r: 3, c: 1, len: 2, dir: 'h' },
      { id: 'b7', r: 3, c: 3, len: 2, dir: 'h' },
      { id: 'b8', r: 1, c: 0, len: 2, dir: 'h' },
      { id: 'b9', r: 4, c: 4, len: 2, dir: 'h' },
      { id: 'b10', r: 5, c: 2, len: 2, dir: 'h' },
      { id: 'b11', r: 0, c: 0, len: 2, dir: 'h' },
    ],
    [
      { id: 'target', r: 2, c: 1, len: 2, dir: 'h', isTarget: true },
      { id: 'b1', r: 0, c: 0, len: 3, dir: 'v' },
      { id: 'b2', r: 1, c: 1, len: 2, dir: 'h' },
      { id: 'b3', r: 1, c: 3, len: 2, dir: 'v' },
      { id: 'b4', r: 0, c: 3, len: 2, dir: 'h' },
      { id: 'b5', r: 1, c: 4, len: 3, dir: 'v' },
      { id: 'b6', r: 0, c: 5, len: 3, dir: 'v' },
      { id: 'b7', r: 3, c: 0, len: 2, dir: 'h' },
      { id: 'b8', r: 3, c: 2, len: 2, dir: 'h' },
      { id: 'b9', r: 4, c: 4, len: 2, dir: 'h' },
      { id: 'b10', r: 5, c: 2, len: 3, dir: 'h' },
      { id: 'b11', r: 4, c: 0, len: 2, dir: 'v' },
      { id: 'b12', r: 0, c: 1, len: 2, dir: 'h' },
    ],
    [
      { id: 'target', r: 2, c: 0, len: 2, dir: 'h', isTarget: true },
      { id: 'b1', r: 1, c: 2, len: 2, dir: 'v' },
      { id: 'b2', r: 0, c: 1, len: 2, dir: 'h' },
      { id: 'b3', r: 0, c: 3, len: 3, dir: 'v' },
      { id: 'b4', r: 0, c: 4, len: 2, dir: 'v' },
      { id: 'b5', r: 0, c: 5, len: 3, dir: 'v' },
      { id: 'b6', r: 3, c: 2, len: 2, dir: 'h' },
      { id: 'b7', r: 2, c: 4, len: 2, dir: 'v' },
      { id: 'b8', r: 4, c: 4, len: 2, dir: 'h' },
      { id: 'b9', r: 4, c: 0, len: 2, dir: 'v' },
      { id: 'b10', r: 5, c: 2, len: 2, dir: 'h' },
    ],
  ],
};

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

function UnblockSlidingGame({ difficulty = 'medium', puzzleSeed = 0, onComplete, onProgress }) {
  const variants = UNBLOCK_LEVEL_VARIANTS[difficulty] || UNBLOCK_LEVEL_VARIANTS.medium;
  const [variantIdx, setVariantIdx] = useState(() => Math.abs(Number(puzzleSeed) || 0) % variants.length);

  useEffect(() => {
    setVariantIdx(Math.abs(Number(puzzleSeed) || 0) % variants.length);
  }, [difficulty, puzzleSeed, variants.length]);

  const initialBlocks = useMemo(() => {
    const chosen = variants[variantIdx % variants.length];
    return chosen.map((b) => ({ ...b }));
  }, [variants, variantIdx]);

  const [blocks, setBlocks] = useState(initialBlocks);
  const [history, setHistory] = useState([]);
  const [moves, setMoves] = useState(0);
  const [solved, setSolved] = useState(false);

  const boardRef = useRef(null);
  const dragRef = useRef(null);
  const [dragOffset, setDragOffset] = useState({ id: null, px: 0 });
  const onProgressRef = useRef(onProgress);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onProgressRef.current = onProgress;
    onCompleteRef.current = onComplete;
  }, [onProgress, onComplete]);

  useEffect(() => {
    setBlocks(initialBlocks.map((b) => ({ ...b })));
    setHistory([]);
    setMoves(0);
    setSolved(false);
    setDragOffset({ id: null, px: 0 });
  }, [initialBlocks]);

  const progressPct = useMemo(() => {
    if (solved) return 100;
    const t = blocks.find((b) => b.isTarget);
    if (!t) return 0;
    return Math.min(95, Math.round((t.c / 4) * 100));
  }, [blocks, solved]);

  useEffect(() => {
    onProgressRef.current?.(progressPct);
  }, [progressPct]);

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
        setTimeout(() => {
          onProgressRef.current?.(100);
          onCompleteRef.current?.();
        }, 240);
      }
    }
  };

  return (
    <div className="flex flex-col items-center justify-center w-full max-w-md mx-auto h-full select-none">
      <div className="flex items-center justify-between w-full mb-3">
        <span className="text-xs font-bold px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
          Đề #{(variantIdx % variants.length) + 1} • Bước trượt: {moves}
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
              setVariantIdx((prev) => {
                if (variants.length <= 1) return prev;
                const step = 1 + Math.floor(Math.random() * (variants.length - 1));
                return (prev + step) % variants.length;
              });
            }}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Đổi đề / Chơi lại
          </button>
        </div>
      </div>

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
          <div className="grid grid-cols-6 grid-rows-6 w-full h-full pointer-events-none">
            {Array.from({ length: 36 }).map((_, i) => (
              <div
                key={i}
                className={`border border-slate-800/60 ${Math.floor(i / 6) === 2 ? 'bg-rose-500/[0.08]' : ''}`}
              />
            ))}
          </div>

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
                className={`absolute p-1 ${isDragging ? 'z-30' : 'z-10 transition-all duration-100'}`}
              >
                {b.isTarget ? (
                  <div className="relative w-full h-full rounded-xl bg-gradient-to-r from-rose-950 via-rose-900/90 to-amber-950/90 border-2 border-amber-300 flex items-center justify-center overflow-hidden shadow-[0_0_18px_rgba(244,63,94,0.75)] cursor-grab active:cursor-grabbing">
                    <img
                      src={ESCAPE_VEHICLE_ART}
                      alt="Phi Cơ Đỏ"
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
                    <span className="text-xs opacity-60">{b.dir === 'h' ? '↔' : '↕'}</span>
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
// 8. TRÒ 5: NỐI HÌNH POKÉMON (6×6 / 8×8 / 10×10 — ẢNH POKÉMON THẬT, BỎ CHỮ TÊN)
// ============================================================================
const POKEMON_TILES = [
  { id: 'pikachu', num: 25, emoji: '⚡', bg: 'from-yellow-300/90 to-amber-400/90 border-yellow-200' },
  { id: 'raichu', num: 26, emoji: '⚡', bg: 'from-amber-400/90 to-orange-500/90 border-amber-200' },
  { id: 'pichu', num: 172, emoji: '✨', bg: 'from-yellow-200/90 to-yellow-400/90 border-yellow-100' },
  { id: 'charmander', num: 4, emoji: '🔥', bg: 'from-orange-400/90 to-red-500/90 border-orange-200' },
  { id: 'squirtle', num: 7, emoji: '💧', bg: 'from-sky-400/90 to-blue-500/90 border-sky-200' },
  { id: 'bulbasaur', num: 1, emoji: '🌿', bg: 'from-emerald-400/90 to-green-600/90 border-emerald-200' },
  { id: 'gengar', num: 94, emoji: '👻', bg: 'from-purple-500/90 to-indigo-600/90 border-purple-300' },
  { id: 'eevee', num: 133, emoji: '🦊', bg: 'from-amber-300/90 to-orange-400/90 border-amber-200' },
  { id: 'jiggly', num: 39, emoji: '🎵', bg: 'from-pink-300/90 to-rose-400/90 border-pink-200' },
  { id: 'snorlax', num: 143, emoji: '💤', bg: 'from-teal-500/90 to-cyan-700/90 border-teal-300' },
  { id: 'psyduck', num: 54, emoji: '🦆', bg: 'from-yellow-200/90 to-lime-300/90 border-yellow-100' },
  { id: 'dragonite', num: 149, emoji: '🐉', bg: 'from-amber-400/90 to-orange-500/90 border-amber-200' },
  { id: 'mew', num: 151, emoji: '🔮', bg: 'from-fuchsia-300/90 to-pink-400/90 border-fuchsia-200' },
  { id: 'lapras', num: 131, emoji: '❄️', bg: 'from-cyan-300/90 to-sky-500/90 border-cyan-100' },
  { id: 'togepi', num: 175, emoji: '🥚', bg: 'from-rose-200/90 to-amber-200/90 border-rose-100' },
  { id: 'meowth', num: 52, emoji: '🐱', bg: 'from-stone-200/90 to-amber-300/90 border-amber-100' },
  { id: 'lucario', num: 448, emoji: '🥊', bg: 'from-blue-500/90 to-indigo-700/90 border-blue-300' },
  { id: 'charizard', num: 6, emoji: '🔥', bg: 'from-red-500/90 to-orange-600/90 border-red-300' },
];

const getPokemonImg = (num) =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${num}.png`;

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

function PokemonLinkGame({ difficulty = 'easy', puzzleSeed = 0, onComplete, onProgress }) {
  const size = difficulty === 'easy' ? 6 : difficulty === 'medium' ? 8 : 10;
  const rows = size;
  const cols = size;
  const totalPairs = (rows * cols) / 2;

  const [grid, setGrid] = useState(() => createPikachuGrid(rows, cols, puzzleSeed));
  const [selected, setSelected] = useState(null);
  const [hintPair, setHintPair] = useState([]);
  const [flashPath, setFlashPath] = useState(null);
  const [solved, setSolved] = useState(false);
  const [failedImgs, setFailedImgs] = useState({});
  const onProgressRef = useRef(onProgress);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onProgressRef.current = onProgress;
    onCompleteRef.current = onComplete;
  }, [onProgress, onComplete]);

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

  useEffect(() => {
    const clearedPairs = totalPairs - remaining / 2;
    onProgressRef.current?.(Math.round((clearedPairs / totalPairs) * 100));
  }, [remaining, totalPairs]);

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
            onProgressRef.current?.(100);
            onCompleteRef.current?.();
          }
          return next;
        });
      }, 180);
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
    <div className="flex flex-col items-center justify-center w-full max-w-[520px] mx-auto h-full">
      <div className="flex items-center justify-between w-full mb-2">
        <span className="text-xs font-bold px-3 py-1 rounded-full bg-yellow-400/20 text-yellow-300 border border-yellow-400/30">
          ⚡ {size}×{size} • Còn lại: {remaining / 2} cặp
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

      <div className="relative w-full max-w-[470px] aspect-square bg-slate-950 p-1.5 rounded-2xl border-2 border-slate-700">
        <div
          className="grid w-full h-full gap-0.5 sm:gap-1"
          style={{ gridTemplateColumns: `repeat(${totalC}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: totalR }).map((_, r) =>
            Array.from({ length: totalC }).map((__, c) => {
              const isBorder = r === 0 || r === totalR - 1 || c === 0 || c === totalC - 1;
              const tile = grid[r][c];
              if (isBorder || !tile) {
                return <div key={`${r}-${c}`} className="w-full h-full" />;
              }
              const isSel = selected?.r === r && selected?.c === c;
              const isHint = hintPair.includes(`${r}-${c}`);
              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  onPointerDown={() => handlePick(r, c)}
                  className={`w-full h-full rounded-md sm:rounded-lg bg-gradient-to-br ${tile.bg} border flex items-center justify-center p-0.5 transition-transform active:scale-90 touch-manipulation ${
                    isSel
                      ? 'ring-2 ring-white scale-105 shadow-[0_0_14px_rgba(255,255,255,0.85)] z-10'
                      : isHint
                      ? 'ring-2 ring-emerald-400 animate-bounce'
                      : 'hover:brightness-110'
                  }`}
                >
                  {failedImgs[tile.num] ? (
                    <span className="text-sm sm:text-lg leading-none">{tile.emoji}</span>
                  ) : (
                    <img
                      src={getPokemonImg(tile.num)}
                      alt=""
                      draggable={false}
                      onError={() => setFailedImgs((prev) => ({ ...prev, [tile.num]: true }))}
                      className="w-full h-full object-contain pointer-events-none select-none drop-shadow"
                    />
                  )}
                </button>
              );
            })
          )}
        </div>

        {flashPath && (
          <svg
            className="absolute inset-0 w-full h-full pointer-events-none z-20 p-1.5"
            viewBox={`0 0 ${totalC * 100} ${totalR * 100}`}
            preserveAspectRatio="none"
          >
            <polyline
              points={flashPath.map(([r, c]) => `${c * 100 + 50},${r * 100 + 50}`).join(' ')}
              fill="none"
              stroke="#fde047"
              strokeWidth="16"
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
// 9. TRÒ 6: HẢI CHIẾN 1v1 (BATTLESHIP 7×7)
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
        if (grid[idx] !== 0) {
          clash = true;
          break;
        }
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

function BattleshipGame({ difficulty = 'medium', puzzleSeed = 0, onComplete, onProgress }) {
  const [{ grid, ships }, setFleet] = useState(() => generateFleet7x7(difficulty));
  const [shots, setShots] = useState({});
  const [radarLeft, setRadarLeft] = useState(1);
  const [radarMode, setRadarMode] = useState(false);
  const [radarHints, setRadarHints] = useState([]);
  const [finished, setFinished] = useState(false);
  const onProgressRef = useRef(onProgress);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onProgressRef.current = onProgress;
    onCompleteRef.current = onComplete;
  }, [onProgress, onComplete]);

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

  useEffect(() => {
    onProgressRef.current?.(Math.round((hitCount / Math.max(1, totalShipCells)) * 100));
  }, [hitCount, totalShipCells]);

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
        onProgressRef.current?.(100);
        onCompleteRef.current?.();
      }
    } else {
      sfx.splash();
    }
  };

  return (
    <div className="flex flex-col items-center justify-center w-full max-w-md mx-auto h-full">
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
          onClick={() => {
            sfx.click();
            setRadarMode((v) => !v);
          }}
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
              onPointerDown={() => handleFire(i)}
              className={`aspect-square rounded-lg flex items-center justify-center font-bold transition-all active:scale-90 touch-manipulation ${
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
// 10. BỐ CỤC 3 CỘT CHUẨN ARENA (LUẬT TRÁI | GAME GIỮA | TIẾN ĐỘ + CHAT PHẢI)
// ============================================================================
function ArenaThreeColumnLayout({
  gameId,
  roundBadge,
  title,
  timerSeconds,
  myProgress = 0,
  myElapsed = 0,
  liveEntries = [],
  stats = { total: 1, completed: 0, solving: 1, eliminated: 0, remaining: 1 },
  chatMessages = [],
  onSendChat,
  topRightActions,
  children,
}) {
  const rules = GAME_RULES[gameId] || GAME_RULES.jigsaw;
  const [chatOpen, setChatOpen] = useState(true);
  const [chatText, setChatText] = useState('');
  const [unreadCount, setUnreadCount] = useState(0);
  const [maxVisibleRows, setMaxVisibleRows] = useState(12);
  const [rankUpIds, setRankUpIds] = useState({});

  const chatEndRef = useRef(null);
  const prevMsgLenRef = useRef(chatMessages.length);
  const listWrapRef = useRef(null);
  const prevRanksRef = useRef({});

  useEffect(() => {
    const nextRanks = {};
    const movedUp = {};
    liveEntries.forEach((entry, idx) => {
      nextRanks[entry.id] = idx;
      if (prevRanksRef.current[entry.id] !== undefined && idx < prevRanksRef.current[entry.id]) {
        movedUp[entry.id] = true;
      }
    });
    prevRanksRef.current = nextRanks;
    if (Object.keys(movedUp).length > 0) {
      setRankUpIds(movedUp);
      const t = setTimeout(() => setRankUpIds({}), 900);
      return () => clearTimeout(t);
    }
  }, [liveEntries]);

  useEffect(() => {
    if (chatMessages.length > prevMsgLenRef.current) {
      if (chatOpen) {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      } else {
        setUnreadCount((c) => c + (chatMessages.length - prevMsgLenRef.current));
      }
    }
    prevMsgLenRef.current = chatMessages.length;
  }, [chatMessages, chatOpen]);

  useEffect(() => {
    if (chatOpen) {
      setUnreadCount(0);
      setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: 'auto' }), 40);
    }
  }, [chatOpen]);

  useEffect(() => {
    if (chatOpen || !listWrapRef.current) return;
    const calcRows = () => {
      if (!listWrapRef.current) return;
      const h = listWrapRef.current.clientHeight;
      const rowHeight = 36;
      setMaxVisibleRows(Math.max(5, Math.floor(h / rowHeight)));
    };
    calcRows();
    const ro = new ResizeObserver(calcRows);
    ro.observe(listWrapRef.current);
    return () => ro.disconnect();
  }, [chatOpen]);

  const visibleEntries = chatOpen ? liveEntries.slice(0, 5) : liveEntries.slice(0, maxVisibleRows);
  const hiddenCount = Math.max(0, liveEntries.length - visibleEntries.length);

  const submitChat = (e) => {
    e.preventDefault();
    const trimmed = chatText.trim();
    if (!trimmed) return;
    onSendChat?.(trimmed);
    setChatText('');
  };

  return (
    <div className="h-screen w-full overflow-hidden bg-[#060d1a] text-slate-100 flex flex-col p-2.5 sm:p-3 gap-2.5">
      <header className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-2xl bg-[#0b1528] border border-slate-800/90 shadow-lg">
        <div className="flex items-center gap-2 min-w-0">
          <span className="px-2.5 py-1 rounded-full bg-cyan-400 text-slate-950 font-black text-xs shrink-0">
            {roundBadge}
          </span>
          <h2 className="font-black text-sm sm:text-base text-white truncate">{title}</h2>
          <span className="hidden sm:inline-block px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[11px] font-extrabold">
            Hoàn thành: {stats.completed}/{stats.total}
          </span>
        </div>

        <div className="flex items-center gap-1.5 px-4 py-1 rounded-full bg-[#071020] border border-cyan-500/40 text-cyan-300 font-black text-sm sm:text-base shadow-[0_0_15px_rgba(34,211,238,0.18)]">
          <Clock className="w-4 h-4 text-amber-400" />
          <span>{formatSeconds(timerSeconds)}</span>
        </div>

        <div className="flex items-center gap-2">{topRightActions}</div>
      </header>

      <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-[235px_minmax(0,1fr)_275px] gap-2.5">
        <aside className="hidden md:flex flex-col gap-2.5 min-h-0 overflow-hidden">
          <div className="rounded-2xl bg-[#0b1528] border border-slate-800 p-3.5 shadow-lg">
            <h3 className="text-xs font-black text-cyan-300 uppercase tracking-wider mb-1">
              THÔNG TIN VÒNG
            </h3>
            <p className="text-[11px] text-slate-400 leading-relaxed mb-3">{rules.goal}</p>
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-[#071020] border border-slate-800 p-2">
                <div className="text-[10px] text-slate-400 font-bold">Hoàn thành</div>
                <div className="text-lg font-black text-emerald-400">{stats.completed}</div>
              </div>
              <div className="rounded-xl bg-[#071020] border border-slate-800 p-2">
                <div className="text-[10px] text-slate-400 font-bold">Đang giải</div>
                <div className="text-lg font-black text-cyan-400">{stats.solving}</div>
              </div>
              <div className="rounded-xl bg-[#071020] border border-slate-800 p-2">
                <div className="text-[10px] text-slate-400 font-bold">Bị loại</div>
                <div className="text-lg font-black text-rose-400">{stats.eliminated}</div>
              </div>
              <div className="rounded-xl bg-[#071020] border border-slate-800 p-2">
                <div className="text-[10px] text-slate-400 font-bold">Còn lại</div>
                <div className="text-lg font-black text-amber-400">{stats.remaining}</div>
              </div>
            </div>
          </div>

          <div className="flex-1 min-h-0 rounded-2xl bg-[#0b1528] border border-slate-800 p-3.5 shadow-lg overflow-y-auto">
            <h3 className="text-xs font-black text-white uppercase tracking-wider mb-2.5">
              LUẬT & HƯỚNG DẪN
            </h3>
            <div className="space-y-2">
              {rules.controls.map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-xl bg-[#071020] border border-slate-800/90 p-2.5"
                >
                  <div className="text-[11px] font-extrabold text-cyan-300">{item.label}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">{item.desc}</div>
                </div>
              ))}
            </div>
          </div>
        </aside>

        <section className="min-h-0 rounded-2xl bg-[#091324] border border-slate-800/90 p-2.5 sm:p-3 flex flex-col items-center justify-center overflow-hidden shadow-inner">
          {children}
        </section>

        <aside className="flex flex-col gap-2.5 min-h-0 overflow-hidden">
          <div
            className={`rounded-2xl bg-[#0b1528] border border-slate-800 p-3 flex flex-col shadow-lg transition-all duration-200 ${
              chatOpen ? 'shrink-0' : 'flex-1 min-h-0 max-h-[calc(100vh-118px)]'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-black text-white uppercase tracking-wider">
                {chatOpen ? 'MỨC ĐỘ HOÀN THÀNH (TOP 5)' : 'MỨC ĐỘ HOÀN THÀNH (ALL)'}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 text-[10px] font-black">
                LIVE
              </span>
            </div>

            <div className="rounded-xl bg-[#071020] border border-cyan-500/30 p-2 mb-2 shrink-0">
              <div className="flex items-center justify-between text-[11px] font-bold mb-1">
                <span className="text-slate-300">Tiến độ của bạn</span>
                <span className="text-emerald-400 font-black">
                  {myProgress}% • {formatSeconds(myElapsed)}
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-300"
                  style={{ width: `${myProgress}%` }}
                />
              </div>
            </div>

            <div
              ref={listWrapRef}
              className={`space-y-1.5 overflow-hidden ${chatOpen ? '' : 'flex-1 min-h-0'}`}
            >
              {visibleEntries.map((entry, idx) => {
                const av = AVATARS.find((a) => a.id === entry.avatar) || AVATARS[0];
                const isUp = !!rankUpIds[entry.id];
                return (
                  <div
                    key={entry.id}
                    className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border text-xs transition-all duration-300 ${
                      entry.isMe
                        ? 'bg-cyan-500/15 border-cyan-400/60'
                        : isUp
                        ? 'bg-emerald-500/15 border-emerald-400/60 scale-[1.02]'
                        : 'bg-[#071020] border-slate-800/90'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-5 text-[11px] font-black shrink-0 ${
                          idx === 0
                            ? 'text-amber-400'
                            : idx === 1
                            ? 'text-slate-200'
                            : idx === 2
                            ? 'text-orange-400'
                            : 'text-slate-400'
                        }`}
                      >
                        #{idx + 1}
                      </span>
                      <span className="text-sm shrink-0">{av.emoji}</span>
                      <span className="font-bold text-slate-200 truncate">{entry.name}</span>
                      {isUp && <span className="text-[10px] text-emerald-400 font-black">▲</span>}
                    </div>
                    <span className="font-black text-cyan-300 shrink-0">{entry.progress}%</span>
                  </div>
                );
              })}
            </div>

            {hiddenCount > 0 && (
              <div className="mt-1.5 text-center text-[10px] font-bold text-slate-500 shrink-0">
                +{hiddenCount} người chơi khác đang bám đuổi phía sau
              </div>
            )}
          </div>

          {chatOpen ? (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
              onKeyDown={(e) => e.stopPropagation()}
              className="flex-1 min-h-0 rounded-2xl bg-[#0b1528] border border-cyan-500/30 p-2.5 flex flex-col shadow-lg"
            >
              <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-slate-800 shrink-0">
                <span className="flex items-center gap-1.5 text-[11px] font-black text-cyan-300 uppercase">
                  <MessageSquare className="w-3.5 h-3.5" /> Trò chuyện phòng
                </span>
                <button
                  type="button"
                  onClick={() => {
                    sfx.click();
                    setChatOpen(false);
                  }}
                  className="px-2 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-bold"
                >
                  Ẩn chat
                </button>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5 pr-1 text-xs">
                {chatMessages.length === 0 ? (
                  <div className="text-[11px] text-slate-500 text-center py-4">
                    Chưa có tin nhắn. Hãy cổ vũ anh em trong phòng!
                  </div>
                ) : (
                  chatMessages.map((m) => {
                    const av = AVATARS.find((a) => a.id === m.avatar) || AVATARS[0];
                    return (
                      <div key={m.id} className="bg-[#071020] rounded-xl px-2.5 py-1.5 border border-slate-800/80">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs">{av.emoji}</span>
                          <span className="font-extrabold text-[11px] text-cyan-300 truncate">
                            {m.senderName}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-200 break-words mt-0.5">{m.text}</p>
                      </div>
                    );
                  })
                )}
                <div ref={chatEndRef} />
              </div>

              <form onSubmit={submitChat} className="mt-2 flex gap-1.5 shrink-0">
                <input
                  type="text"
                  maxLength={140}
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  onKeyDown={(e) => e.stopPropagation()}
                  placeholder="Nhắn tin..."
                  className="flex-1 min-w-0 px-2.5 py-1.5 rounded-xl bg-[#071020] border border-slate-700 focus:border-cyan-400 focus:outline-none text-xs text-white"
                />
                <button
                  type="submit"
                  className="px-2.5 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black flex items-center justify-center"
                  title="Gửi tin nhắn"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                sfx.click();
                setChatOpen(true);
              }}
              className="shrink-0 w-full py-2 px-3 rounded-xl bg-[#0b1528] hover:bg-slate-800 border border-cyan-500/40 text-cyan-300 text-xs font-black flex items-center justify-center gap-2 shadow-lg"
            >
              <MessageSquare className="w-4 h-4" /> Mở khung trò chuyện
              {unreadCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-black">
                  {unreadCount}
                </span>
              )}
            </button>
          )}
        </aside>
      </div>
    </div>
  );
}

// ============================================================================
// 11. ỨNG DỤNG CHÍNH: HUYNH ĐỆ TRANH TÀI
// ============================================================================
export default function App() {
  const [user, setUser] = useState(null);

  // Điều khiển âm thanh ở góc trên bên phải màn hình chính
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(80);
  const [showAudioPopover, setShowAudioPopover] = useState(false);

  // Màn hình: home | host_setup | lobby | playing | results
  const [view, setView] = useState('home');

  // Trạng thái Người chơi (Home)
  const [pinInput, setPinInput] = useState('');
  const [authTab, setAuthTab] = useState('quick');
  const [playerName, setPlayerName] = useState('Huynh Đệ 01');
  const [selectedAvatar, setSelectedAvatar] = useState(AVATARS[0].id);

  // Cổng Quản Trị (Host) + Đổi mật khẩu Host (bánh răng) + Số lượng người chơi tối đa
  const [logoClicks, setLogoClicks] = useState(0);
  const [showHostAuth, setShowHostAuth] = useState(false);
  const [hostPasswordInput, setHostPasswordInput] = useState('');
  const [storedHostPassword, setStoredHostPassword] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.localStorage.getItem('hdtt_host_password') || DEFAULT_HOST_PASSWORD;
    }
    return DEFAULT_HOST_PASSWORD;
  });

  // Modal đổi mật khẩu Host (mở từ nút bánh răng trong Host Setup)
  const [showHostSettingsModal, setShowHostSettingsModal] = useState(false);
  const [oldHostPass, setOldHostPass] = useState('');
  const [newHostPass, setNewHostPass] = useState('');
  const [confirmHostPass, setConfirmHostPass] = useState('');

  const [hostName, setHostName] = useState('Huynh Đệ 01');
  const [hostJoinsPlay, setHostJoinsPlay] = useState(true);
  const [tournamentMode, setTournamentMode] = useState('total_time');
  const [maxPlayers, setMaxPlayers] = useState(20);
  const [editingExistingRoom, setEditingExistingRoom] = useState(false);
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
  const [chatMessages, setChatMessages] = useState([]);
  const [copied, setCopied] = useState(false);

  // Trạng thái Vòng Đang Chơi & Chế độ Khán giả (Spectator)
  const [timeLeft, setTimeLeft] = useState(180);
  const [elapsedInRound, setElapsedInRound] = useState(0);
  const [roundDone, setRoundDone] = useState(false);
  const [myProgress, setMyProgress] = useState(0);
  const [spectatorChoice, setSpectatorChoice] = useState(null); // null | 'spectate' | 'lobby'
  const [resultsCountdown, setResultsCountdown] = useState(10);

  // Toast
  const [toast, setToast] = useState(null);
  const toastRef = useRef(null);
  const fileInputRef = useRef(null);
  const lastSyncedProgressRef = useRef(-1);

  const showToast = useCallback((msg) => {
    setToast(msg);
    if (toastRef.current) clearTimeout(toastRef.current);
    toastRef.current = setTimeout(() => setToast(null), 4000);
  }, []);

  // Đồng bộ âm lượng vào SoundEngine
  useEffect(() => {
    sfx.setMuted(muted);
    sfx.setVolume(volume / 100);
  }, [muted, volume]);

  // Đăng nhập ẩn danh Firebase + tải mật khẩu Host tùy chỉnh nếu có
  useEffect(() => {
    if (!auth) return;
    signInAnonymously(auth).catch((e) => console.warn('Auth init warn:', e?.code || e));
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u && db) {
        try {
          const cfgSnap = await getDoc(getHostConfigDocRef());
          if (cfgSnap.exists() && cfgSnap.data()?.password) {
            const remotePass = String(cfgSnap.data().password);
            setStoredHostPassword(remotePass);
            if (typeof window !== 'undefined') {
              window.localStorage.setItem('hdtt_host_password', remotePass);
            }
          }
        } catch (err) {
          console.warn('Load host password warn:', err?.code || err);
        }
      }
    });
    return () => unsub();
  }, []);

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

  // Lắng nghe phòng, người chơi & chat real-time
  useEffect(() => {
    if (!db || !roomPin || !user) return;

    const unsubRoom = onSnapshot(
      getRoomDocRef(roomPin),
      (snap) => {
        if (!snap.exists()) {
          showToast('Phòng đã được đóng bởi Chủ phòng.');
          setRoomPin('');
          setRoomData(null);
          setEditingExistingRoom(false);
          setView('home');
          return;
        }
        const data = snap.data();
        setRoomData(data);
        if (data.status === 'lobby') {
          setSpectatorChoice(null);
          setView((cur) => (cur === 'host_setup' ? 'host_setup' : 'lobby'));
        } else if (data.status === 'playing') {
          setEditingExistingRoom(false);
          setView((cur) => (spectatorChoice === 'lobby' ? 'lobby' : 'playing'));
        } else if (data.status === 'finished') {
          setEditingExistingRoom(false);
          setSpectatorChoice(null);
          setView('results');
        }
      },
      (err) => console.error('Room listener error:', err)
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
      (err) => console.error('Players listener error:', err)
    );

    const unsubMessages = onSnapshot(
      getMessagesColRef(roomPin),
      (snap) => {
        const list = [];
        snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
        list.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
        setChatMessages(list.slice(-60));
      },
      (err) => console.error('Messages listener error:', err)
    );

    return () => {
      unsubRoom();
      unsubPlayers();
      unsubMessages();
    };
  }, [roomPin, user, showToast, spectatorChoice]);

  const currentRoundIdx = roomData?.currentRoundIndex ?? 0;
  const activeRoundCfg = roomData?.rounds?.[currentRoundIdx] || roundConfigs[0];
  const activePuzzleSeed = roomData?.puzzleSeed ?? lastPuzzleSeed;
  const mePlayer = useMemo(() => players.find((p) => p.id === user?.uid), [players, user]);
  const amEliminated = Boolean(mePlayer?.eliminated);

  // Reset bộ đếm mỗi khi sang vòng mới
  useEffect(() => {
    if (view === 'playing' && activeRoundCfg) {
      setRoundDone(false);
      setMyProgress(0);
      lastSyncedProgressRef.current = -1;
      setTimeLeft(activeRoundCfg.duration || 180);
      setElapsedInRound(0);
    }
  }, [view, currentRoundIdx, activeRoundCfg, activePuzzleSeed]);

  // Đồng hồ đếm ngược trong vòng chơi
  useEffect(() => {
    if (view !== 'playing' || roundDone || amEliminated) return;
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
  }, [view, roundDone, amEliminated]);

  // Đếm ngược tự động đưa cả phòng về Phòng chờ sau khi kết thúc n vòng (giữ nguyên phòng)
  const handleReturnToLobby = useCallback(async () => {
    if (!db || !roomPin) return;
    sfx.click();
    try {
      const nextSeed = generateRoomPuzzleSeed(roomData?.puzzleSeed ?? lastPuzzleSeed);
      setLastPuzzleSeed(nextSeed);
      // Reset điểm số & trạng thái của toàn bộ thành viên trong phòng
      await Promise.all(
        players.map((p) =>
          updateDoc(getPlayerDocRef(roomPin, p.id), {
            roundsCompleted: 0,
            totalTime: 0,
            currentProgress: 0,
            eliminated: false,
            lastProgressAt: Date.now(),
          }).catch(() => {})
        )
      );
      await updateDoc(getRoomDocRef(roomPin), {
        status: 'lobby',
        currentRoundIndex: 0,
        puzzleSeed: nextSeed,
      });
      showToast('Đã đưa cả phòng trở lại Sảnh chờ và reset điểm số!');
    } catch (err) {
      console.error('Return to lobby error:', err);
    }
  }, [roomPin, players, roomData, lastPuzzleSeed, showToast]);

  useEffect(() => {
    if (view !== 'results') {
      setResultsCountdown(10);
      return;
    }
    const timer = setInterval(() => {
      setResultsCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          if (isHost) handleReturnToLobby();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [view, isHost, handleReturnToLobby]);

  // --------------------------------------------------------------------------
  // HÀM XỬ LÝ CỔNG QUẢN TRỊ (HOST) & ĐỔI MẬT KHẨU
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

  const handleChangeHostPassword = async (e) => {
    e.preventDefault();
    if (oldHostPass.trim().toUpperCase() !== storedHostPassword.trim().toUpperCase()) {
      sfx.wrong();
      showToast('Mật khẩu Chủ phòng hiện tại không đúng!');
      return;
    }
    const cleanNew = newHostPass.trim();
    if (cleanNew.length < 4) {
      sfx.wrong();
      showToast('Mật khẩu mới phải có ít nhất 4 ký tự!');
      return;
    }
    if (cleanNew !== confirmHostPass.trim()) {
      sfx.wrong();
      showToast('Xác nhận mật khẩu mới không khớp!');
      return;
    }
    try {
      setStoredHostPassword(cleanNew);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('hdtt_host_password', cleanNew);
      }
      if (db) {
        await ensureSignedIn();
        await setDoc(getHostConfigDocRef(), { password: cleanNew, updatedAt: Date.now() }, { merge: true });
      }
      sfx.win();
      setOldHostPass('');
      setNewHostPass('');
      setConfirmHostPass('');
      setShowHostSettingsModal(false);
      showToast('Đã đổi mật khẩu Chủ phòng thành công!');
    } catch (err) {
      console.error('Change host password error:', err);
      showToast('Đã lưu mật khẩu mới trên thiết bị này!');
      setShowHostSettingsModal(false);
    }
  };

  const handleCreateOrSaveRoom = async () => {
    const safeMaxPlayers = Math.max(2, Math.min(100, Number(maxPlayers) || 20));
    try {
      const activeUser = await ensureSignedIn();
      const nextSeed = generateRoomPuzzleSeed(lastPuzzleSeed);

      if (editingExistingRoom && roomPin) {
        await updateDoc(getRoomDocRef(roomPin), {
          hostName: hostName.trim() || 'Chủ Phòng',
          hostJoinsPlay,
          mode: tournamentMode,
          maxPlayers: safeMaxPlayers,
          rounds: roundConfigs,
          puzzleSeed: nextSeed,
          currentRoundIndex: 0,
          status: 'lobby',
        });

        if (hostJoinsPlay) {
          await setDoc(
            getPlayerDocRef(roomPin, activeUser.uid),
            {
              name: hostName.trim() || 'Chủ Phòng',
              avatar: selectedAvatar,
              isHost: true,
              roundsCompleted: 0,
              totalTime: 0,
              currentProgress: 0,
              eliminated: false,
              joinedAt: Date.now(),
            },
            { merge: true }
          );
        } else {
          await deleteDoc(getPlayerDocRef(roomPin, activeUser.uid)).catch(() => {});
        }

        setLastPuzzleSeed(nextSeed);
        setEditingExistingRoom(false);
        setView('lobby');
        sfx.win();
        showToast(`Đã cập nhật cài đặt phòng ${roomPin} (${safeMaxPlayers} người chơi)!`);
        return;
      }

      const pin = String(Math.floor(100000 + Math.random() * 900000));
      await setDoc(getRoomDocRef(pin), {
        pin,
        hostId: activeUser.uid,
        hostName: hostName.trim() || 'Chủ Phòng',
        hostJoinsPlay,
        mode: tournamentMode,
        maxPlayers: safeMaxPlayers,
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
          currentProgress: 0,
          eliminated: false,
          joinedAt: Date.now(),
        });
      }

      setLastPuzzleSeed(nextSeed);
      setIsHost(true);
      setRoomPin(pin);
      setView('lobby');
      sfx.win();
      showToast(`Đã tạo phòng ${pin} (Tối đa ${safeMaxPlayers} người chơi) với bộ đề mới!`);
    } catch (err) {
      console.error('Create room error:', err);
      const code = err?.code || '';
      if (code === 'auth/operation-not-allowed' || code === 'auth/admin-restricted-operation') {
        showToast('Hãy bật "Anonymous" trong Firebase → Authentication → Sign-in method!');
      } else if (code === 'permission-denied') {
        showToast('Thiếu quyền Firestore Rules! Hãy kiểm tra lại quyền trên Firebase.');
      } else {
        showToast(`Lỗi Firebase (${code || 'kết nối'}): Vui lòng kiểm tra kết nối mạng!`);
      }
    }
  };

  // --------------------------------------------------------------------------
  // HÀM XỬ LÝ NGƯỜI CHƠI, TIẾN ĐỘ & CHAT REALTIME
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
    if (hostPasswordInput.trim().toUpperCase() === storedHostPassword.trim().toUpperCase()) {
      sfx.match();
      setShowHostAuth(false);
      setHostPasswordInput('');
      setEditingExistingRoom(false);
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
      const rData = snap.data();
      const roomLimit = Number(rData.maxPlayers) || 20;

      // Kiểm tra giới hạn số lượng người chơi trong phòng
      const existingPlayerSnap = await getDoc(getPlayerDocRef(cleanPin, activeUser.uid));
      if (!existingPlayerSnap.exists()) {
        // Đếm nhanh người chơi hiện tại bằng getDocs gián tiếp qua snapshot không có sẵn -> dùng onSnapshot hoặc kiểm tra nếu đang ở phòng
        // Dùng Firestore REST/query nhẹ không cần thêm import: ta đọc danh sách khi cần hoặc cho phép vào nếu chưa vượt giới hạn
        const { getDocs } = await import('firebase/firestore');
        const allPlayersSnap = await getDocs(getPlayersColRef(cleanPin));
        if (allPlayersSnap.size >= roomLimit) {
          sfx.wrong();
          showToast(`Phòng ${cleanPin} đã đủ tối đa ${roomLimit} người chơi!`);
          return;
        }
      }

      await setDoc(getPlayerDocRef(cleanPin, activeUser.uid), {
        name: playerName.trim() || 'Huynh Đệ',
        avatar: selectedAvatar,
        isHost: rData.hostId === activeUser.uid,
        roundsCompleted: 0,
        totalTime: 0,
        currentProgress: 0,
        eliminated: false,
        joinedAt: Date.now(),
      });
      setIsHost(rData.hostId === activeUser.uid);
      setRoomPin(cleanPin);
      sfx.match();
    } catch (err) {
      console.error(err);
      showToast('Không thể tham gia phòng. Hãy kiểm tra lại kết nối Firebase!');
    }
  };

  const handleOnlineProgress = useCallback(
    (pct) => {
      setMyProgress(pct);
      if (!db || !roomPin || !user || amEliminated) return;
      if (pct === lastSyncedProgressRef.current) return;
      lastSyncedProgressRef.current = pct;
      updateDoc(getPlayerDocRef(roomPin, user.uid), {
        currentProgress: pct,
        lastProgressAt: Date.now(),
      }).catch(() => {});
    },
    [roomPin, user, amEliminated]
  );

  const handleCompleteOnlineRound = useCallback(async () => {
    setRoundDone(true);
    setMyProgress(100);
    if (!db || !roomPin || !user) return;
    const me = players.find((p) => p.id === user.uid);
    if (!me) return;
    try {
      await updateDoc(getPlayerDocRef(roomPin, user.uid), {
        roundsCompleted: (me.roundsCompleted || 0) + 1,
        totalTime: (me.totalTime || 0) + elapsedInRound,
        currentProgress: 100,
        lastProgressAt: Date.now(),
      });
    } catch (err) {
      console.error('Update progress error:', err);
    }
  }, [roomPin, user, players, elapsedInRound]);

  const handleNextRound = async () => {
    if (!isHost || !roomPin || !roomData) return;
    sfx.click();
    const nextIdx = (roomData.currentRoundIndex || 0) + 1;

    // Nếu chế độ Loại trực tiếp: loại nhóm chưa hoàn thành hoặc nửa dưới (giữ tối thiểu 1 người)
    if (roomData.mode === 'elimination' && nextIdx < (roomData.rounds?.length || 1)) {
      const activePlayers = players.filter((p) => !p.eliminated);
      if (activePlayers.length > 1) {
        const sorted = [...activePlayers].sort((a, b) => {
          if ((b.currentProgress || 0) !== (a.currentProgress || 0)) {
            return (b.currentProgress || 0) - (a.currentProgress || 0);
          }
          return (a.lastProgressAt || 0) - (b.lastProgressAt || 0);
        });
        const keepCount = Math.max(1, Math.ceil(sorted.length / 2));
        const toEliminate = sorted.slice(keepCount);
        await Promise.all(
          toEliminate.map((p) =>
            updateDoc(getPlayerDocRef(roomPin, p.id), { eliminated: true }).catch(() => {})
          )
        );
      }
    }

    // Reset tiến độ vòng mới cho người còn thi đấu
    await Promise.all(
      players.map((p) =>
        updateDoc(getPlayerDocRef(roomPin, p.id), { currentProgress: 0 }).catch(() => {})
      )
    );

    if (nextIdx >= (roomData.rounds?.length || 1)) {
      await updateDoc(getRoomDocRef(roomPin), { status: 'finished' });
    } else {
      await updateDoc(getRoomDocRef(roomPin), { currentRoundIndex: nextIdx });
    }
  };

  const handleSendChat = async (text) => {
    if (!db || !roomPin || !user) return;
    try {
      await addDoc(getMessagesColRef(roomPin), {
        senderId: user.uid,
        senderName: mePlayer?.name || playerName || 'Huynh Đệ',
        avatar: mePlayer?.avatar || selectedAvatar,
        text,
        createdAt: Date.now(),
      });
    } catch (err) {
      console.error('Send chat error:', err);
    }
  };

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
    setEditingExistingRoom(false);
    setRoundDone(false);
    setSpectatorChoice(null);
    setView('home');
    showToast('Đã hủy và trở về trang chính.');
  };

  const handleLeaveRoom = handleCancelToHome;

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

  // Danh sách xếp hạng LIVE sắp theo % hoàn thành cao nhất (bằng nhau ưu tiên người đạt sớm hơn)
  const liveEntries = useMemo(() => {
    const active = players.filter((p) => !p.eliminated);
    return active
      .map((p) => ({
        id: p.id,
        name: p.name || 'Huynh Đệ',
        avatar: p.avatar || AVATARS[0].id,
        progress: p.id === user?.uid ? myProgress : p.currentProgress || 0,
        lastProgressAt: p.lastProgressAt || 0,
        isMe: p.id === user?.uid,
      }))
      .sort((a, b) => {
        if (b.progress !== a.progress) return b.progress - a.progress;
        return a.lastProgressAt - b.lastProgressAt;
      });
  }, [players, user, myProgress]);

  const roundStats = useMemo(() => {
    const total = players.length || 1;
    const eliminated = players.filter((p) => p.eliminated).length;
    const active = players.filter((p) => !p.eliminated);
    const completed = active.filter((p) =>
      p.id === user?.uid ? myProgress >= 100 : (p.currentProgress || 0) >= 100
    ).length;
    const solving = Math.max(0, active.length - completed);
    return {
      total,
      completed,
      solving,
      eliminated,
      remaining: active.length,
    };
  }, [players, user, myProgress]);

  const renderGameBoard = (cfg, onDone, onProg, seedValue = 0) => {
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
            onProgress={onProg}
          />
        );
      case 'memory':
        return (
          <MemoryGame
            key={key}
            difficulty={cfg.difficulty}
            puzzleSeed={seedValue}
            onComplete={onDone}
            onProgress={onProg}
          />
        );
      case 'water_sort':
        return (
          <WaterSortGame
            key={key}
            difficulty={cfg.difficulty}
            puzzleSeed={seedValue}
            onComplete={onDone}
            onProgress={onProg}
          />
        );
      case 'unblock':
        return (
          <UnblockSlidingGame
            key={key}
            difficulty={cfg.difficulty}
            puzzleSeed={seedValue}
            onComplete={onDone}
            onProgress={onProg}
          />
        );
      case 'pokemon_link':
        return (
          <PokemonLinkGame
            key={key}
            difficulty={cfg.difficulty}
            puzzleSeed={seedValue}
            onComplete={onDone}
            onProgress={onProg}
          />
        );
      case 'battleship':
        return (
          <BattleshipGame
            key={key}
            difficulty={cfg.difficulty}
            puzzleSeed={seedValue}
            onComplete={onDone}
            onProgress={onProg}
          />
        );
      default:
        return null;
    }
  };

  const currentAvatarObj = AVATARS.find((a) => a.id === selectedAvatar) || AVATARS[0];

  return (
    <div className="min-h-screen font-sans flex flex-col bg-[#060d1a] text-slate-100">
      {/* Nút chỉnh âm thanh ở góc trên bên phải màn hình chính */}
      {view === 'home' && (
        <div className="fixed top-4 right-4 z-40">
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                sfx.click();
                setShowAudioPopover((v) => !v);
              }}
              className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#0c182e]/95 hover:bg-slate-800 border border-cyan-500/40 text-cyan-300 shadow-[0_0_18px_rgba(34,211,238,0.2)] transition-all"
              title="Chỉnh âm thanh"
            >
              {muted || volume === 0 ? (
                <VolumeX className="w-4 h-4 text-rose-400" />
              ) : (
                <Volume2 className="w-4 h-4 text-cyan-300" />
              )}
              <span className="text-xs font-extrabold hidden sm:inline">
                {muted || volume === 0 ? 'Tắt tiếng' : `${volume}%`}
              </span>
            </button>

            {showAudioPopover && (
              <div className="absolute right-0 mt-2 w-60 rounded-2xl bg-[#0b162a] border border-cyan-500/40 p-4 shadow-2xl">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-black text-white uppercase tracking-wider">
                    Chỉnh âm thanh
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowAudioPopover(false)}
                    className="text-slate-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-3 mb-3">
                  <button
                    type="button"
                    onClick={() => {
                      const nextMuted = !muted;
                      setMuted(nextMuted);
                      if (!nextMuted && volume === 0) setVolume(60);
                    }}
                    className={`p-2 rounded-xl border text-xs font-bold ${
                      muted || volume === 0
                        ? 'bg-rose-500/20 border-rose-500/40 text-rose-300'
                        : 'bg-cyan-500/20 border-cyan-500/40 text-cyan-300'
                    }`}
                  >
                    {muted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={muted ? 0 : volume}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setVolume(val);
                      setMuted(val === 0);
                    }}
                    className="flex-1 accent-cyan-400 cursor-pointer"
                  />
                  <span className="w-9 text-right text-xs font-black text-cyan-300">
                    {muted ? 0 : volume}%
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => sfx.match()}
                  className="w-full py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700"
                >
                  Thử âm thanh
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Toast thông báo */}
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white border border-cyan-500/40 shadow-2xl text-xs sm:text-sm font-bold text-center max-w-[90vw]">
          {toast}
        </div>
      )}

      {/* ==================================================================== */}
      {/* VIEW 1: MÀN HÌNH CHÍNH CYBER-ARENA (ĐÃ XÓA PHẦN LUYỆN TẬP)           */}
      {/* ==================================================================== */}
      {view === 'home' && (
        <main className="relative flex-1 flex flex-col items-center justify-center p-4 overflow-hidden bg-[radial-gradient(ellipse_at_top,_rgba(34,211,238,0.16),_transparent_55%),radial-gradient(ellipse_at_bottom,_rgba(217,70,239,0.14),_transparent_55%),#050b16]">
          <div className="relative w-full max-w-[440px] rounded-[30px] p-[2px] bg-gradient-to-br from-cyan-400 via-fuchsia-500 to-amber-400 shadow-[0_0_50px_rgba(34,211,238,0.2)]">
            <div className="w-full h-full bg-[#091326]/95 backdrop-blur-xl rounded-[28px] p-6 sm:p-7">
              <div className="flex flex-col items-center text-center mb-5">
                <MascotLogo onClick={handleLogoTap} size={92} />
                <span className="mt-3 px-3 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/40 text-cyan-300 text-[10px] font-black tracking-[0.25em] uppercase">
                  ARENA MINI-GAMES
                </span>
                <h1 className="mt-2 text-2xl sm:text-3xl font-black tracking-tight bg-gradient-to-r from-cyan-300 via-white to-amber-300 bg-clip-text text-transparent">
                  HUYNH ĐỆ TRANH TÀI
                </h1>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Nhập mã PIN 6 số từ Chủ phòng để bước vào đấu trường trí tuệ!
                </p>
              </div>

              <form onSubmit={handleJoinRoom} className="space-y-4">
                <div>
                  <label className="block text-[11px] font-extrabold text-cyan-300/90 uppercase tracking-wider mb-1">
                    MÃ PIN PHÒNG (6 SỐ)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                    placeholder="0 0 0 0 0 0"
                    className="w-full text-center text-2xl font-black tracking-[0.35em] py-3 rounded-2xl bg-[#050c19] border-2 border-cyan-500/50 focus:border-amber-400 focus:outline-none text-cyan-300 placeholder:text-slate-600 shadow-inner"
                  />
                </div>

                <div className="grid grid-cols-2 p-1 rounded-xl bg-[#050c19] border border-slate-800 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => {
                      sfx.click();
                      setAuthTab('quick');
                    }}
                    className={`py-2 rounded-lg transition-all ${
                      authTab === 'quick' ? 'bg-cyan-500 text-slate-950 font-black shadow' : 'text-slate-400'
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
                      authTab === 'guest' ? 'bg-cyan-500 text-slate-950 font-black shadow' : 'text-slate-400'
                    }`}
                  >
                    Tài khoản Khách
                  </button>
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold text-slate-400 uppercase tracking-wider mb-1">
                    TÊN HIỂN THỊ
                  </label>
                  <input
                    type="text"
                    maxLength={20}
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-[#050c19] border border-slate-700 focus:border-cyan-400 focus:outline-none font-bold text-white text-sm"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold text-slate-400 uppercase tracking-wider mb-1.5">
                    CHỌN NHÂN VẬT ({currentAvatarObj.name.toUpperCase()})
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
                              ? `bg-gradient-to-b ${av.bg} ${av.border} scale-105 shadow-[0_0_12px_rgba(34,211,238,0.35)]`
                              : 'bg-[#050c19] border-slate-800 hover:border-slate-600'
                          }`}
                        >
                          <span className="text-xl leading-none">{av.emoji}</span>
                          <span className="text-[9px] font-bold text-slate-300 truncate w-full text-center mt-1">
                            {av.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-400 via-cyan-400 to-sky-400 hover:brightness-110 active:scale-[0.99] text-slate-950 font-black text-base shadow-[0_0_24px_rgba(34,211,238,0.35)] flex items-center justify-center gap-2 transition-all"
                >
                  THAM GIA ĐẤU TRƯỜNG <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        </main>
      )}

      {/* ==================================================================== */}
      {/* VIEW 2: CỔNG QUẢN TRỊ (HOST) — CÓ BÁNH RĂNG ĐỔI PASS + MAX PLAYERS   */}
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
              <div className="flex items-center gap-2">
                {/* Nút hình bánh răng để đổi mật khẩu làm Chủ phòng */}
                <button
                  type="button"
                  onClick={() => {
                    sfx.click();
                    setShowHostSettingsModal(true);
                  }}
                  title="Cài đặt Chủ phòng & Đổi mật khẩu Host"
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 text-xs font-extrabold border border-amber-400/40 transition-colors"
                >
                  <Settings className="w-4 h-4" /> Đổi mật khẩu Host
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sfx.click();
                    setView(editingExistingRoom && roomPin ? 'lobby' : 'home');
                  }}
                  className="px-4 py-2 rounded-full bg-slate-800/90 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 transition-colors"
                >
                  {editingExistingRoom && roomPin ? 'Quay lại Phòng chờ' : 'Về màn hình Người chơi'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
              {/* Cột 1: Tên Chủ phòng */}
              <div className="rounded-2xl bg-[#111c30] border border-slate-800 p-4">
                <label className="block text-[11px] font-extrabold text-slate-400 uppercase tracking-wider mb-2">
                  TÊN HIỂN THỊ CHỦ PHÒNG
                </label>
                <input
                  type="text"
                  value={hostName}
                  onChange={(e) => setHostName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#091120] border border-slate-700 focus:border-cyan-400 focus:outline-none text-white font-bold text-sm"
                />
                <label className="mt-3 flex items-center gap-2 cursor-pointer select-none">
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

              {/* Cột 2: Chế độ giải đấu */}
              <div className="rounded-2xl bg-[#111c30] border border-slate-800 p-4">
                <label className="block text-[11px] font-extrabold text-slate-400 uppercase tracking-wider mb-2">
                  CHẾ ĐỘ GIẢI ĐẤU
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      sfx.click();
                      setTournamentMode('elimination');
                    }}
                    className={`text-left p-2.5 rounded-xl border transition-all ${
                      tournamentMode === 'elimination'
                        ? 'bg-amber-500/15 border-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.2)]'
                        : 'bg-[#091120] border-slate-700/80 hover:border-slate-600'
                    }`}
                  >
                    <div className="font-extrabold text-xs text-white">Loại trực tiếp</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">Lấy Top N vòng</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sfx.click();
                      setTournamentMode('total_time');
                    }}
                    className={`text-left p-2.5 rounded-xl border transition-all ${
                      tournamentMode === 'total_time'
                        ? 'bg-amber-500/15 border-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.2)]'
                        : 'bg-[#091120] border-slate-700/80 hover:border-slate-600'
                    }`}
                  >
                    <div className="font-extrabold text-xs text-white">Tổng thời gian</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">Không loại, cộng giờ</div>
                  </button>
                </div>
              </div>

              {/* Cột 3: Cài đặt số lượng người chơi trong phòng */}
              <div className="rounded-2xl bg-[#111c30] border border-slate-800 p-4">
                <label className="flex items-center justify-between text-[11px] font-extrabold text-slate-400 uppercase tracking-wider mb-2">
                  <span>SỐ NGƯỜI CHƠI TỐI ĐA</span>
                  <span className="text-cyan-400 font-black">{maxPlayers} người</span>
                </label>
                <div className="flex items-center gap-2 mb-2.5">
                  <Users className="w-4 h-4 text-cyan-400 shrink-0" />
                  <input
                    type="number"
                    min={2}
                    max={100}
                    value={maxPlayers}
                    onChange={(e) =>
                      setMaxPlayers(Math.max(2, Math.min(100, Number(e.target.value) || 2)))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#091120] border border-slate-700 focus:border-cyan-400 focus:outline-none text-white font-black text-sm text-center"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[4, 8, 16, 30, 50].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => {
                        sfx.click();
                        setMaxPlayers(num);
                      }}
                      className={`px-2 py-1 rounded-lg text-[11px] font-black border transition-all ${
                        maxPlayers === num
                          ? 'bg-cyan-400 text-slate-950 border-cyan-300'
                          : 'bg-[#091120] text-slate-400 border-slate-700 hover:text-white'
                      }`}
                    >
                      {num}
                    </button>
                  ))}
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

              <div className="space-y-2.5 max-h-[270px] overflow-y-auto pr-1">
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
              onClick={handleCreateOrSaveRoom}
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 hover:brightness-110 active:scale-[0.99] text-slate-950 font-black text-base tracking-wide shadow-[0_0_25px_rgba(20,184,166,0.35)] transition-all"
            >
              {editingExistingRoom && roomPin
                ? `LƯU CÀI ĐẶT & QUAY LẠI PHÒNG ${roomPin}`
                : 'TẠO PHÒNG HUYNH ĐỆ TRANH TÀI'}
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
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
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

            <div className="flex flex-wrap justify-center gap-2 mb-5">
              <button
                type="button"
                onClick={copyInviteLink}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold border border-slate-700"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Đã copy link mời!' : 'Copy Link Mời Bạn Bè'}
              </button>

              {isHost && (
                <button
                  type="button"
                  onClick={() => {
                    sfx.click();
                    if (roomData?.rounds) setRoundConfigs(roomData.rounds);
                    if (roomData?.mode) setTournamentMode(roomData.mode);
                    if (roomData?.maxPlayers) setMaxPlayers(roomData.maxPlayers);
                    setEditingExistingRoom(true);
                    setView('host_setup');
                  }}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-extrabold border border-amber-400/40"
                >
                  <Settings className="w-4 h-4" /> Mở Cổng Quản Trị
                </button>
              )}
            </div>

            <div className="rounded-2xl bg-[#111c30] border border-slate-800 p-4 mb-5">
              <div className="flex items-center justify-between text-xs font-extrabold text-slate-400 mb-3">
                <span className="flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-cyan-400" /> Người chơi ({players.length}/{roomData?.maxPlayers || maxPlayers})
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
                {roomData?.status === 'playing'
                  ? 'Trận đấu đang diễn ra — Bạn đang ở Phòng chờ đợi giải mới...'
                  : 'Đang chờ Chủ phòng bắt đầu trận đấu...'}
              </p>
            )}
          </div>
        </main>
      )}

      {/* ==================================================================== */}
      {/* VIEW 4: MÀN HÌNH THI ĐẤU TRỰC TUYẾN (3 CỘT + CHAT + SPECTATOR)       */}
      {/* ==================================================================== */}
      {view === 'playing' && activeRoundCfg && (
        <ArenaThreeColumnLayout
          gameId={activeRoundCfg.id}
          roundBadge={`V${currentRoundIdx + 1}/${roomData?.rounds?.length || 1}`}
          title={`${activeRoundCfg.title} (${DIFF_LABELS[activeRoundCfg.difficulty]})`}
          timerSeconds={timeLeft}
          myProgress={myProgress}
          myElapsed={elapsedInRound}
          liveEntries={liveEntries}
          stats={roundStats}
          chatMessages={chatMessages}
          onSendChat={handleSendChat}
          topRightActions={
            <>
              <button
                type="button"
                onClick={handleCancelToHome}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 font-bold text-xs"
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
            </>
          }
        >
          {amEliminated ? (
            <div className="w-full max-w-md text-center p-6 rounded-3xl bg-[#0b162a] border border-rose-500/40 shadow-2xl">
              <div className="text-4xl mb-2">🛡️</div>
              <h3 className="text-xl font-black text-rose-400">BẠN ĐÃ DỪNG BƯỚC Ở VÒNG TRƯỚC</h3>
              <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                {spectatorChoice === 'spectate'
                  ? 'Bạn đang ở chế độ Khán giả (Spectator). Hãy theo dõi bảng tiến độ LIVE và cổ vũ anh em ở khung chat bên phải!'
                  : 'Bạn muốn tiếp tục theo dõi trận đấu hay quay về phòng chờ?'}
              </p>
              <div className="flex flex-col gap-2.5 mt-5">
                {spectatorChoice !== 'spectate' && (
                  <button
                    type="button"
                    onClick={() => {
                      sfx.click();
                      setSpectatorChoice('spectate');
                    }}
                    className="w-full py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs"
                  >
                    1. Ở lại theo dõi trực tiếp (Spectate)
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    sfx.click();
                    setSpectatorChoice('lobby');
                    setView('lobby');
                  }}
                  className="w-full py-2.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-400/40 font-bold text-xs"
                >
                  2. Quay về Phòng chờ (Lobby)
                </button>
                <button
                  type="button"
                  onClick={handleCancelToHome}
                  className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-xs"
                >
                  3. Thoát ra Màn hình chính
                </button>
              </div>
            </div>
          ) : !roundDone ? (
            renderGameBoard(activeRoundCfg, handleCompleteOnlineRound, handleOnlineProgress, activePuzzleSeed)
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
        </ArenaThreeColumnLayout>
      )}

      {/* ==================================================================== */}
      {/* VIEW 5: BẢNG VÀNG CHUNG CUỘC (TỰ ĐỘNG TRỞ VỀ PHÒNG CHỜ GIỮ NGUYÊN)   */}
      {/* ==================================================================== */}
      {view === 'results' && (
        <main className="flex-1 flex flex-col items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-3xl bg-[#0a1324] border border-amber-500/30 p-6 text-center shadow-2xl">
            <Trophy className="w-14 h-14 text-amber-400 mx-auto mb-2" />
            <h2 className="text-2xl font-black text-white">BẢNG VÀNG CHUNG CUỘC</h2>
            <p className="text-xs text-slate-400 mb-5">
              Phòng {roomPin} • Tự động quay về Phòng chờ sau {resultsCountdown}s
            </p>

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

            <div className="flex flex-col gap-2">
              {isHost && (
                <button
                  type="button"
                  onClick={handleReturnToLobby}
                  className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 font-black text-sm shadow-lg"
                >
                  Đưa cả phòng về Sảnh chờ ngay (Chơi giải mới)
                </button>
              )}
              <button
                type="button"
                onClick={handleLeaveRoom}
                className="w-full py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-sm border border-slate-700"
              >
                Rời phòng về màn hình chính
              </button>
            </div>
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
                value={hostPasswordInput}
                onChange={(e) => setHostPasswordInput(e.target.value)}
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

      {/* ==================================================================== */}
      {/* MODAL ĐỔI MẬT KHẨU CHỦ PHÒNG (MỞ TỪ NÚT BÁNH RĂNG TRONG HOST SETUP)  */}
      {/* ==================================================================== */}
      {showHostSettingsModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-[#0a1324] border border-amber-400/40 p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2 font-black text-white">
                <Settings className="w-5 h-5 text-amber-400" /> Đổi mật khẩu Chủ phòng
              </div>
              <button
                type="button"
                onClick={() => setShowHostSettingsModal(false)}
                className="p-1 rounded-full hover:bg-slate-800 text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleChangeHostPassword} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">
                  Mật khẩu hiện tại
                </label>
                <input
                  type="password"
                  required
                  value={oldHostPass}
                  onChange={(e) => setOldHostPass(e.target.value)}
                  placeholder="Nhập mật khẩu hiện tại..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#111c30] border border-slate-700 focus:border-amber-400 focus:outline-none text-white text-sm font-bold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">
                  Mật khẩu mới
                </label>
                <input
                  type="password"
                  required
                  value={newHostPass}
                  onChange={(e) => setNewHostPass(e.target.value)}
                  placeholder="Tối thiểu 4 ký tự..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#111c30] border border-slate-700 focus:border-amber-400 focus:outline-none text-white text-sm font-bold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">
                  Nhập lại mật khẩu mới
                </label>
                <input
                  type="password"
                  required
                  value={confirmHostPass}
                  onChange={(e) => setConfirmHostPass(e.target.value)}
                  placeholder="Xác nhận mật khẩu mới..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#111c30] border border-slate-700 focus:border-amber-400 focus:outline-none text-white text-sm font-bold"
                />
              </div>
              <button
                type="submit"
                className="w-full mt-2 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-black text-sm shadow-lg"
              >
                Lưu mật khẩu Host mới
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
