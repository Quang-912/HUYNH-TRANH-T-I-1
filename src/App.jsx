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
  query,
  orderBy,
  limit,
} from 'firebase/firestore';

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
const CUSTOM_FAVICON_URL = '/logo.png?v=3';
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
const getHostConfigDocRef = () => doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'host');

// ============================================================================
// 2. BỘ ICON SVG NỘI BỘ (TƯƠNG THÍCH 100% REACT 18 & REACT 19)
// ============================================================================
const Icon = ({ children, className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    {children}
  </svg>
);

const TrophyIcon = (p) => (
  <Icon {...p}>
    <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
    <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
    <path d="M4 22h16" />
    <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
    <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
    <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
  </Icon>
);
const UsersIcon = (p) => (
  <Icon {...p}>
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </Icon>
);
const PlayIcon = (p) => (
  <Icon {...p}>
    <polygon points="5 3 19 12 5 21 5 3" />
  </Icon>
);
const CrownIcon = (p) => (
  <Icon {...p}>
    <path d="m2 4 3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14" />
  </Icon>
);
const Volume2Icon = (p) => (
  <Icon {...p}>
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
    <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
    <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
  </Icon>
);
const VolumeXIcon = (p) => (
  <Icon {...p}>
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
    <line x1="22" y1="9" x2="16" y2="15" />
    <line x1="16" y1="9" x2="22" y2="15" />
  </Icon>
);
const CopyIcon = (p) => (
  <Icon {...p}>
    <rect x="9" y="9" width="13" height="13" rx="2" />
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
  </Icon>
);
const CheckIcon = (p) => (
  <Icon {...p}>
    <polyline points="20 6 9 17 4 12" />
  </Icon>
);
const ClockIcon = (p) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="10" />
    <polyline points="12 6 12 12 16 14" />
  </Icon>
);
const RotateCcwIcon = (p) => (
  <Icon {...p}>
    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
    <path d="M3 3v5h5" />
  </Icon>
);
const Undo2Icon = (p) => (
  <Icon {...p}>
    <path d="M9 14 4 9l5-5" />
    <path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5v0a5.5 5.5 0 0 1-5.5 5.5H11" />
  </Icon>
);
const ShuffleIcon = (p) => (
  <Icon {...p}>
    <polyline points="16 3 21 3 21 8" />
    <line x1="4" y1="20" x2="21" y2="3" />
    <polyline points="21 16 21 21 16 21" />
    <line x1="15" y1="15" x2="21" y2="21" />
    <line x1="4" y1="4" x2="9" y2="9" />
  </Icon>
);
const LightbulbIcon = (p) => (
  <Icon {...p}>
    <path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5" />
    <path d="M9 18h6" />
    <path d="M10 22h4" />
  </Icon>
);
const XIcon = (p) => (
  <Icon {...p}>
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </Icon>
);
const ArrowRightIcon = (p) => (
  <Icon {...p}>
    <line x1="5" y1="12" x2="19" y2="12" />
    <polyline points="12 5 19 12 12 19" />
  </Icon>
);
const LockIcon = (p) => (
  <Icon {...p}>
    <rect x="3" y="11" width="18" height="11" rx="2" />
    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
  </Icon>
);
const UploadIcon = (p) => (
  <Icon {...p}>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="17 8 12 3 7 8" />
    <line x1="12" y1="3" x2="12" y2="15" />
  </Icon>
);
const ChevronUpIcon = (p) => (
  <Icon {...p}>
    <polyline points="18 15 12 9 6 15" />
  </Icon>
);
const ChevronDownIcon = (p) => (
  <Icon {...p}>
    <polyline points="6 9 12 15 18 9" />
  </Icon>
);
const EyeIcon = (p) => (
  <Icon {...p}>
    <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
    <circle cx="12" cy="12" r="3" />
  </Icon>
);
const HomeIcon = (p) => (
  <Icon {...p}>
    <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    <polyline points="9 22 9 12 15 12 15 22" />
  </Icon>
);
const SettingsIcon = (p) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
  </Icon>
);
const MessageIcon = (p) => (
  <Icon {...p}>
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
  </Icon>
);
const SendIcon = (p) => (
  <Icon {...p}>
    <line x1="22" y1="2" x2="11" y2="13" />
    <polygon points="22 2 15 22 11 13 2 9 22 2" />
  </Icon>
);

// ============================================================================
// 3. BỘ TỔNG HỢP ÂM THANH WEB AUDIO API (CÓ NHẠC NỀN MENU + HIỆU ỨNG RIÊNG TỪNG TRÒ)
// ============================================================================
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.volume = 0.8;
    this.bgmEnabled = true;
    this.bgmTimer = null;
    this.bgmStep = 0;
    this.bgmPlaying = false;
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
    if (m) this.stopMenuBgm();
  }

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, Number(v) || 0));
    if (this.volume <= 0) this.stopMenuBgm();
  }

  setBgmEnabled(enabled) {
    this.bgmEnabled = Boolean(enabled);
    if (!this.bgmEnabled) this.stopMenuBgm();
  }

  _tone(freq, type = 'sine', duration = 0.1, volume = 0.12, delay = 0, endFreq = null) {
    const ctx = this._init();
    if (!ctx) return;
    const scaledVol = Math.max(0.0001, volume * this.volume);
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(scaledVol, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  _softNote(freq, duration = 0.45, volume = 0.08, delay = 0, type = 'sine', cutoff = 1400) {
    const ctx = this._init();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, now);
    filter.Q.setValueAtTime(0.7, now);

    const peak = Math.max(0.0001, volume * this.volume);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.035);
    gain.gain.exponentialRampToValueAtTime(peak * 0.45, now + duration * 0.45);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.04);
  }

  startMenuBgm() {
    if (this.muted || !this.bgmEnabled || this.volume <= 0) return;
    if (this.bgmPlaying) return;
    const ctx = this._init();
    if (!ctx) return;

    this.bgmPlaying = true;

    const chords = [
      [261.63, 329.63, 392.0, 493.88],
      [220.0, 261.63, 329.63, 392.0],
      [174.61, 220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66, 329.63],
    ];
    const bassNotes = [130.81, 110.0, 87.31, 98.0];

    const melody = [
      523.25, 0, 587.33, 659.25, 0, 783.99, 659.25, 0,
      659.25, 0, 587.33, 523.25, 0, 440.0, 523.25, 0,
      440.0, 0, 523.25, 587.33, 0, 659.25, 523.25, 0,
      587.33, 0, 523.25, 493.88, 392.0, 0, 440.0, 0,
    ];

    const playStep = () => {
      if (!this.bgmPlaying || this.muted || !this.bgmEnabled || this.volume <= 0) {
        this.stopMenuBgm();
        return;
      }
      const audioCtx = this._init();
      if (!audioCtx || audioCtx.state !== 'running') return;

      const step = this.bgmStep;
      const barIdx = Math.floor(step / 8) % chords.length;
      const stepInBar = step % 8;

      if (stepInBar === 0) {
        this._softNote(bassNotes[barIdx], 1.9, 0.085, 0, 'sine', 420);
        chords[barIdx].forEach((freq, i) => {
          this._softNote(freq, 1.8, 0.032, i * 0.045, 'triangle', 1100);
        });
      }

      if (stepInBar === 4) {
        const chord = chords[barIdx];
        this._softNote(chord[1], 0.85, 0.024, 0, 'sine', 950);
        this._softNote(chord[2], 0.85, 0.024, 0.03, 'sine', 950);
      }

      const mFreq = melody[step % melody.length];
      if (mFreq > 0) {
        this._softNote(mFreq, 0.55, 0.055, 0, 'triangle', 1650);
        this._softNote(mFreq * 0.5, 0.45, 0.022, 0.01, 'sine', 900);
      }

      this.bgmStep = (step + 1) % 32;
    };

    playStep();
    this.bgmTimer = setInterval(playStep, 270);
  }

  stopMenuBgm() {
    this.bgmPlaying = false;
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  click() {}
  wrong() { this._tone(210, 'sawtooth', 0.12, 0.09, 0, 140); }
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

  snapPiece() {
    this._tone(420, 'triangle', 0.06, 0.12, 0, 660);
    this._tone(880, 'sine', 0.09, 0.1, 0.04, 1120);
  }
  flipCard() { this._tone(360, 'sine', 0.05, 0.08, 0, 620); }
  flipBack() { this._tone(320, 'sine', 0.06, 0.06, 0, 210); }
  tubeLift() { this._tone(440, 'sine', 0.07, 0.08, 0, 560); }
  pourBubble() {
    this._tone(310, 'sine', 0.08, 0.09, 0, 480);
    this._tone(460, 'sine', 0.09, 0.09, 0.06, 650);
    this._tone(580, 'triangle', 0.08, 0.08, 0.12, 760);
  }
  blockSlide() { this._tone(220, 'triangle', 0.07, 0.1, 0, 310); }
  exitEscape() {
    this._tone(440, 'sawtooth', 0.12, 0.09, 0, 880);
    this._tone(660, 'triangle', 0.18, 0.12, 0.08, 1320);
  }
  pikachuLink() {
    this._tone(720, 'square', 0.06, 0.07, 0, 1080);
    this._tone(1040, 'triangle', 0.1, 0.1, 0.05, 1480);
  }
  shuffleBoard() {
    this._tone(300, 'triangle', 0.05, 0.08, 0, 420);
    this._tone(420, 'triangle', 0.05, 0.08, 0.05, 580);
    this._tone(580, 'triangle', 0.06, 0.08, 0.1, 740);
  }
  pathLight(stepIdx) {
    const base = 360 + (stepIdx % 12) * 32;
    this._tone(base, 'sine', 0.09, 0.06, 0, base + 40);
  }
  pathStep(stepIdx) {
    const scale = [392.0, 440.0, 493.88, 523.25, 587.33, 659.25, 783.99, 880.0, 987.77, 1046.5];
    const freq = scale[stepIdx % scale.length];
    this._softNote(freq, 0.18, 0.12, 0, 'triangle', 2400);
  }
  oddPop(stageIdx = 0) {
    const base = 580 + (stageIdx % 10) * 35;
    this._tone(base, 'sine', 0.07, 0.12, 0, base * 1.32);
    this._tone(base * 1.5, 'triangle', 0.08, 0.08, 0.03);
  }
}

const sfx = new SoundEngine();

// ============================================================================
// 4. DANH SÁCH NHÂN VẬT, TRÒ CHƠI, LUẬT CHƠI & LOGO LINH VẬT
// ============================================================================
const AVATARS = [
  { id: 'swordsman', name: 'Kiếm Sĩ', emoji: '⚔️', bg: 'from-amber-500/25 to-orange-600/25', border: 'border-cyan-400' },
  { id: 'heroine', name: 'Nữ Hiệp', emoji: '🌸', bg: 'from-pink-500/25 to-rose-600/25', border: 'border-cyan-400' },
  { id: 'pirate', name: 'Hải Tặc', emoji: '🏴‍☠️', bg: 'from-red-500/25 to-amber-600/25', border: 'border-cyan-400' },
  { id: 'mage', name: 'Pháp Sư', emoji: '🔮', bg: 'from-purple-500/25 to-indigo-600/25', border: 'border-cyan-400' },
  { id: 'archer', name: 'Xạ Thủ', emoji: '🏹', bg: 'from-emerald-500/25 to-teal-600/25', border: 'border-cyan-400' },
  { id: 'ninja', name: 'Ninja', emoji: '🥷', bg: 'from-slate-500/25 to-cyan-600/25', border: 'border-cyan-400' },
  { id: 'princess', name: 'Công Chúa', emoji: '👑', bg: 'from-fuchsia-500/25 to-pink-600/25', border: 'border-cyan-400' },
  { id: 'prince', name: 'Hoàng Tử', emoji: '🛡️', bg: 'from-sky-500/25 to-blue-600/25', border: 'border-cyan-400' },
  { id: 'hacker', name: 'Hacker', emoji: '💻', bg: 'from-lime-500/25 to-emerald-600/25', border: 'border-cyan-400' },
  { id: 'mecha', name: 'Cơ Giáp', emoji: '🤖', bg: 'from-orange-500/25 to-yellow-600/25', border: 'border-cyan-400' },
  { id: 'hero', name: 'Siêu Nhân', emoji: '⚡', bg: 'from-yellow-500/25 to-amber-600/25', border: 'border-cyan-400' },
  { id: 'warrior', name: 'Chiến Thần', emoji: '🔥', bg: 'from-rose-500/25 to-orange-600/25', border: 'border-cyan-400' },
];

const GAME_CATALOG = [
  { id: 'jigsaw', title: 'Xếp Hình Ghép Mảnh', defaultDiff: 'easy', defaultDuration: 240, hasUpload: true },
  { id: 'memory', title: 'Lật Thẻ Trí Nhớ', defaultDiff: 'medium', defaultDuration: 180 },
  { id: 'water_sort', title: 'Đổ Ống Màu', defaultDiff: 'easy', defaultDuration: 240 },
  { id: 'unblock', title: 'Tìm Lối Thoát', defaultDiff: 'medium', defaultDuration: 180 },
  { id: 'pokemon_link', title: 'Pikachu Hoa Quả', defaultDiff: 'easy', defaultDuration: 240 },
  { id: 'path_maze', title: 'Lối Đi Ánh Sáng', defaultDiff: 'medium', defaultDuration: 180, defaultShowSeconds: 3 },
  { id: 'proverb_scramble', title: 'Giải Mã Ca Dao & Thơ', defaultDiff: 'easy', defaultDuration: 240, defaultQuestionCount: 5 },
  { id: 'odd_one_out', title: 'Tìm Kẻ Lạc Loài', defaultDiff: 'easy', defaultDuration: 150 },
];

const GAME_RULES = {
  jigsaw: {
    goal: 'Ghép các mảnh có tai lồi/khuyết lõm khớp nhau để hoàn thiện bức ảnh gốc.',
    controls: [
      { label: 'Kéo & thả tự do', desc: 'Kéo mảnh lên khung hoặc ra ngoài; mảnh đúng cạnh tự hút khớp thành nhóm.' },
      { label: 'Chạm đổi chỗ', desc: 'Chạm 2 mảnh rời nhau để hoán đổi vị trí nhanh.' },
      { label: 'Xem ảnh gốc (2s)', desc: 'Bấm nút Ảnh gốc để hiện ảnh mờ hỗ trợ trên khung ghép.' },
    ],
  },
  memory: {
    goal: 'Ghi nhớ vị trí và lật mở tất cả các cặp biểu tượng giống nhau nhanh nhất.',
    controls: [
      { label: 'Lật thẻ siêu nhạy', desc: 'Chạm liên tiếp để mở 2 thẻ bất kỳ, không cần chờ úp xong.' },
      { label: 'Ghi điểm nhanh', desc: 'Mỗi cặp khớp tự khóa sáng màu xanh và cộng tiến độ %.' },
    ],
  },
  water_sort: {
    goal: 'Phân loại chất lỏng sao cho mỗi ống nghiệm chỉ chứa duy nhất 1 màu đồng nhất.',
    controls: [
      { label: 'Rót màu nhanh', desc: 'Chạm ống nguồn rồi chạm ống đích (chỉ rót vào ống trống hoặc cùng màu trên cùng).' },
      { label: 'Hoàn tác / Xếp lại', desc: 'Dùng Hoàn tác để lùi bước hoặc Xếp lại nếu bị kẹt.' },
    ],
  },
  unblock: {
    goal: 'Trượt các thanh chắn ngang/dọc để mở đường cho Phi Cơ Đỏ thoát qua cổng RA bên phải.',
    controls: [
      { label: 'Trượt thanh', desc: 'Nhấn giữ và kéo từng thanh theo đúng chiều ngang (↔) hoặc dọc (↕).' },
      { label: 'Đổi đề nhanh', desc: 'Bấm Đổi đề / Chơi lại nếu muốn thử bản đồ khác.' },
    ],
  },
  pokemon_link: {
    goal: 'Nối các cặp hoa quả giống nhau bằng đường gấp khúc tối đa 3 đoạn thẳng.',
    controls: [
      { label: 'Nối tia sét', desc: 'Chạm 2 ô hoa quả giống nhau có đường nối hợp lệ để xóa cặp.' },
      { label: 'Gợi ý & Đảo bảng', desc: 'Dùng Gợi ý khi bí nước hoặc Đảo bảng để xáo lại các ô còn lại.' },
    ],
  },
  path_maze: {
    goal: 'Ghi nhớ con đường ánh sáng nối từ START đến EXIT trước khi tắt đèn, rồi bấm lần lượt đúng thứ tự để thoát ải.',
    controls: [
      { label: 'Ghi nhớ nhanh', desc: 'Đường sáng chạy tuần tự từ START sang EXIT rồi tắt hẳn — không có nút gợi ý.' },
      { label: 'Bấm đúng thứ tự', desc: 'Đi từng ô liền kề ngang/dọc theo đúng thứ tự; đúng ô sẽ bật sáng xanh Neon.' },
      { label: 'Sai là đổi đề ngay', desc: 'Bấm nhầm ô hoặc sai thứ tự sẽ báo đỏ, hủy tiến độ và sinh con đường mới hoàn toàn.' },
    ],
  },
  proverb_scramble: {
    goal: 'Sắp xếp lại các tiếng bị xáo trộn để gõ chính xác câu ca dao, tục ngữ hoặc câu thơ Việt Nam trong thời gian giới hạn n giây.',
    controls: [
      { label: 'Gõ & bấm Submit (Enter)', desc: 'Không phân biệt hoa/thường, tự bỏ dấu cách thừa và dấu câu; gõ khớp từ nào thẻ từ sẽ sáng nhẹ.' },
      { label: 'Bỏ qua / Đổi câu thoải mái', desc: 'Không giới hạn lượt bỏ qua; hệ thống tự rút câu dự phòng xấp xỉ độ dài và không lặp lại.' },
      { label: 'Quy tắc hết giờ (n giây)', desc: 'Hoàn thành sớm ghi nhận thời gian chính xác 0.01s; hết giờ chưa xong sẽ tính đúng n giây tối đa.' },
    ],
  },
  odd_one_out: {
    goal: 'Tinh mắt phát hiện duy nhất 1 ô khác biệt (khác biểu tượng hoặc lệch tông màu nhẹ) trên bảng lưới để vượt qua đủ số màn mục tiêu.',
    controls: [
      { label: '2 thử thách xen kẽ', desc: 'Luân phiên giữa Biểu tượng tương đồng và Ô lệch tông màu sắc (độ lệch tinh tế dần ở các màn sau).' },
      { label: 'Phản xạ tốc độ', desc: 'Bấm đúng ô lạc loài sẽ lóe xanh Neon và chuyển màn ngay lập tức (< 0.15s).' },
      { label: 'Phạt khi bấm nhầm', desc: 'Bấm sai sẽ lóe đỏ, rung bảng, khóa thao tác 0.6s và cộng +2 giây phạt vào tổng thời gian vòng.' },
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

const LOGO_CANDIDATES = ['/logo.png?v=3', '/logo.png', '/logo.jpg', './logo.png'];

const MascotLogo = ({ onClick, size = 104 }) => {
  const [srcIdx, setSrcIdx] = useState(0);
  const imgFailed = srcIdx >= LOGO_CANDIDATES.length;

  return (
    <button
      type="button"
      onClick={onClick}
      title="Huynh Đệ Tranh Tài"
      className="relative inline-flex items-center justify-center rounded-full p-[3px] bg-gradient-to-tr from-cyan-400 via-fuchsia-500 to-amber-400 shadow-[0_0_32px_rgba(34,211,238,0.6)] hover:scale-105 active:scale-95 transition-transform focus:outline-none select-none overflow-hidden"
      style={{ width: size, height: size }}
    >
      {!imgFailed ? (
        <img
          src={LOGO_CANDIDATES[srcIdx]}
          alt="Huynh Đệ Tranh Tài"
          onError={() => setSrcIdx((i) => i + 1)}
          className="w-full h-full object-cover rounded-full bg-black"
        />
      ) : (
        <svg viewBox="0 0 120 120" className="w-full h-full rounded-full bg-[#091224]">
          <defs>
            <linearGradient id="cyberRing" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fde047" />
              <stop offset="50%" stopColor="#22d3ee" />
              <stop offset="100%" stopColor="#e879f9" />
            </linearGradient>
            <linearGradient id="bandana" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#ef4444" />
              <stop offset="50%" stopColor="#f97316" />
              <stop offset="100%" stopColor="#ef4444" />
            </linearGradient>
          </defs>
          <circle cx="60" cy="60" r="56" fill="#0b1530" stroke="url(#cyberRing)" strokeWidth="4" />
          <circle cx="60" cy="60" r="47" fill="none" stroke="#facc15" strokeWidth="2" strokeDasharray="10 6" opacity="0.8" />
          <path d="M26 52 L34 22 L48 34 L58 15 L72 30 L88 24 L94 52 Z" fill="#1e1b4b" stroke="#22d3ee" strokeWidth="2" />
          <path d="M36 30 L45 38 M58 20 L62 34 M76 30 L84 36" stroke="#e879f9" strokeWidth="2.5" strokeLinecap="round" />
          <ellipse cx="60" cy="66" rx="25" ry="24" fill="#fde6d0" stroke="#1e293b" strokeWidth="2" />
          <path d="M32 50 Q60 40 88 50 L87 60 Q60 50 33 60 Z" fill="url(#bandana)" stroke="#fde047" strokeWidth="1.5" />
          <path d="M44 52 H56 M66 52 H78" stroke="#fef08a" strokeWidth="1.8" strokeDasharray="3 2" />
          <path d="M33 54 L16 46 L24 58 L16 66 L33 58 Z" fill="#ef4444" />
          <ellipse cx="49" cy="67" rx="4.5" ry="5" fill="#1e1b4b" />
          <ellipse cx="71" cy="67" rx="4.5" ry="5" fill="#1e1b4b" />
          <circle cx="50.5" cy="65.5" r="1.8" fill="#ffffff" />
          <circle cx="72.5" cy="65.5" r="1.8" fill="#ffffff" />
          <path d="M48 78 Q60 87 72 78 Q60 82 48 78 Z" fill="#ffffff" stroke="#0f172a" strokeWidth="1.5" />
          <path d="M34 94 Q60 84 86 94 L92 112 H28 Z" fill="#dc2626" stroke="#38bdf8" strokeWidth="2" />
          <circle cx="96" cy="54" r="9" fill="#fde047" opacity="0.95" />
          <circle cx="96" cy="54" r="14" fill="#f59e0b" opacity="0.28" />
          <rect x="93" y="63" width="6" height="4" rx="1" fill="#94a3b8" />
        </svg>
      )}
    </button>
  );
};

const formatSeconds = (sec) => {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
};

const formatPreciseSeconds = (sec) => {
  const val = Math.max(0, Number(sec) || 0);
  const m = Math.floor(val / 60);
  const r = (val % 60).toFixed(2).padStart(5, '0');
  return m > 0 ? `${String(m).padStart(2, '0')}:${r}` : `${val.toFixed(2)}s`;
};

function compressUploadedImage(file, callback) {
  const reader = new FileReader();
  reader.onload = (ev) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 640;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      callback(canvas.toDataURL('image/jpeg', 0.8));
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
}

function generateRoomPuzzleSeed(excludeSeed = null) {
  let nextSeed = Math.floor(100000 + Math.random() * 900000);
  if (excludeSeed !== null && nextSeed === excludeSeed) {
    nextSeed = ((nextSeed + 7919) % 899999) + 100000;
  }
  return nextSeed;
}

// ============================================================================
// 4B. CƠ CHẾ TÍNH ĐIỂM THEO THỨ HẠNG TỪNG VÒNG (RANK-BASED SCORING SYSTEM)
// ============================================================================
function calcRoundScore(totalActive, rank, isCompleted) {
  if (totalActive <= 1) return isCompleted ? 1 : 0;
  return Math.max(0, totalActive - rank);
}

function rankRoundPlayers(playerList) {
  const list = [...playerList];
  list.sort((a, b) => {
    const aDone = (a.effectiveProgress ?? a.roundProgress ?? 0) >= 100;
    const bDone = (b.effectiveProgress ?? b.roundProgress ?? 0) >= 100;
    if (aDone !== bDone) return aDone ? -1 : 1;
    if (aDone && bDone) {
      const ta = a.effectiveFinishTime ?? a.roundFinishedTime ?? Number.MAX_SAFE_INTEGER;
      const tb = b.effectiveFinishTime ?? b.roundFinishedTime ?? Number.MAX_SAFE_INTEGER;
      if (ta !== tb) return ta - tb;
      return (a.progressUpdatedAt || a.joinedAt || 0) - (b.progressUpdatedAt || b.joinedAt || 0);
    }
    const pa = a.effectiveProgress ?? a.roundProgress ?? 0;
    const pb = b.effectiveProgress ?? b.roundProgress ?? 0;
    if (pb !== pa) return pb - pa;
    return (a.progressUpdatedAt || a.joinedAt || 0) - (b.progressUpdatedAt || b.joinedAt || 0);
  });
  return list;
}

function sortFinalPlayers(playerList) {
  const list = [...playerList];
  list.sort((a, b) => {
    const sa = a.totalScore || 0;
    const sb = b.totalScore || 0;
    if (sb !== sa) return sb - sa;
    const ta = a.totalTime || 0;
    const tb = b.totalTime || 0;
    if (ta !== tb) return ta - tb;
    return (b.roundsCompleted || 0) - (a.roundsCompleted || 0);
  });
  return list;
}

// ============================================================================
// 5. TRÒ 1: XẾP HÌNH GHÉP MẢNH (CANVAS 60FPS CÓ TAI LỒI/KHẮC LÕM + KHAY THOÁNG)
// ============================================================================
function drawJigsawPath(ctx, x, y, w, h, top, right, bottom, left) {
  const tabW = w * 0.22;
  const tabH = h * 0.22;
  ctx.beginPath();
  ctx.moveTo(x, y);

  if (top === 0) {
    ctx.lineTo(x + w, y);
  } else {
    const s = top;
    ctx.lineTo(x + w * 0.36, y);
    ctx.bezierCurveTo(
      x + w * 0.36, y - s * tabH * 0.9,
      x + w * 0.64, y - s * tabH * 0.9,
      x + w * 0.64, y
    );
    ctx.lineTo(x + w, y);
  }

  if (right === 0) {
    ctx.lineTo(x + w, y + h);
  } else {
    const s = right;
    ctx.lineTo(x + w, y + h * 0.36);
    ctx.bezierCurveTo(
      x + w + s * tabW * 0.9, y + h * 0.36,
      x + w + s * tabW * 0.9, y + h * 0.64,
      x + w, y + h * 0.64
    );
    ctx.lineTo(x + w, y + h);
  }

  if (bottom === 0) {
    ctx.lineTo(x, y + h);
  } else {
    const s = bottom;
    ctx.lineTo(x + w * 0.64, y + h);
    ctx.bezierCurveTo(
      x + w * 0.64, y + h + s * tabH * 0.9,
      x + w * 0.36, y + h + s * tabH * 0.9,
      x + w * 0.36, y + h
    );
    ctx.lineTo(x, y + h);
  }

  if (left === 0) {
    ctx.lineTo(x, y);
  } else {
    const s = left;
    ctx.lineTo(x, y + h * 0.64);
    ctx.bezierCurveTo(
      x - s * tabW * 0.9, y + h * 0.64,
      x - s * tabW * 0.9, y + h * 0.36,
      x, y + h * 0.36
    );
    ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function JigsawGame({ difficulty = 'easy', customImage = null, puzzleSeed = 0, onComplete, onProgress }) {
  const dim = difficulty === 'easy' ? 4 : difficulty === 'medium' ? 6 : 8;
  const totalPieces = dim * dim;

  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const imgRef = useRef(null);
  const piecesRef = useRef([]);
  const dragRef = useRef(null);
  const selectedIdRef = useRef(null);
  const solvedRef = useRef(false);
  const layoutRef = useRef({
    canvasW: 640,
    canvasH: 520,
    boardX: 160,
    boardY: 12,
    boardSize: 280,
    pieceSize: 70,
    trayY: 306,
    trayH: 204,
  });

  const [showRefImg, setShowRefImg] = useState(false);
  const [placedCount, setPlacedCount] = useState(0);
  const [imgLoaded, setImgLoaded] = useState(false);

  const onProgressRef = useRef(onProgress);
  const onCompleteRef = useRef(onComplete);
  useEffect(() => { onProgressRef.current = onProgress; }, [onProgress]);
  useEffect(() => { onCompleteRef.current = onComplete; }, [onComplete]);

  const imgSrc = useMemo(() => {
    if (customImage) return customImage;
    const idx = Math.abs(Number(puzzleSeed) || 0) % PUZZLE_PRESET_IMAGES.length;
    return PUZZLE_PRESET_IMAGES[idx];
  }, [customImage, puzzleSeed]);

  const computeLayout = useCallback((w, h) => {
    const pad = 10;
    const trayRatio = dim === 8 ? 0.5 : dim === 6 ? 0.44 : 0.36;
    const availBoardH = Math.max(150, h * (1 - trayRatio) - pad * 2);
    const boardSize = Math.floor(Math.min(w - pad * 2, availBoardH));
    const pieceSize = boardSize / dim;
    const boardX = Math.floor((w - boardSize) / 2);
    const boardY = pad;
    const trayY = boardY + boardSize + 12;
    const trayH = Math.max(90, h - trayY - pad);
    return { canvasW: w, canvasH: h, boardX, boardY, boardSize, pieceSize, trayY, trayH };
  }, [dim]);

  const initPieces = useCallback((layout) => {
    const { boardX, boardY, pieceSize, trayY, trayH, canvasW } = layout;

    const hEdges = Array.from({ length: dim + 1 }, (_, r) =>
      Array.from({ length: dim }, () => (r === 0 || r === dim ? 0 : Math.random() < 0.5 ? 1 : -1))
    );
    const vEdges = Array.from({ length: dim }, () =>
      Array.from({ length: dim + 1 }, (_, c) => (c === 0 || c === dim ? 0 : Math.random() < 0.5 ? 1 : -1))
    );

    const indices = Array.from({ length: totalPieces }, (_, i) => i);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }

    const trayCols = dim === 8 ? 16 : dim === 6 ? 12 : 8;
    const trayRows = Math.ceil(totalPieces / trayCols);
    const trayPadX = 14;
    const trayPadY = 10;
    const cellW = (canvasW - trayPadX * 2) / trayCols;
    const cellH = (trayH - trayPadY * 2) / trayRows;

    const maxTrayPiece = Math.min(cellW / 1.42, cellH / 1.42);
    const trayScale = Math.min(1, Math.max(0.56, maxTrayPiece / pieceSize));

    const list = [];
    indices.forEach((origIdx, order) => {
      const r = Math.floor(origIdx / dim);
      const c = origIdx % dim;
      const tr = Math.floor(order / trayCols);
      const tc = order % trayCols;
      const cx = trayPadX + tc * cellW + cellW / 2;
      const cy = trayY + trayPadY + tr * cellH + cellH / 2;
      const pw = pieceSize * trayScale;

      list.push({
        id: origIdx,
        row: r,
        col: c,
        top: hEdges[r][c],
        right: vEdges[r][c + 1],
        bottom: -hEdges[r + 1][c],
        left: -vEdges[r][c],
        x: cx - pw / 2,
        y: cy - pw / 2,
        targetX: boardX + c * pieceSize,
        targetY: boardY + r * pieceSize,
        inTray: true,
        trayScale,
        locked: false,
        zIndex: order,
      });
    });

    piecesRef.current = list;
    solvedRef.current = false;
    selectedIdRef.current = null;
    setPlacedCount(0);
    onProgressRef.current?.(0);
  }, [dim, totalPieces]);

  const drawScene = useCallback(() => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const { canvasW, canvasH, boardX, boardY, boardSize, pieceSize, trayY, trayH } = layoutRef.current;

    ctx.clearRect(0, 0, canvasW, canvasH);

    ctx.fillStyle = '#071124';
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.45)';
    ctx.lineWidth = 2;
    ctx.fillRect(boardX, boardY, boardSize, boardSize);
    ctx.strokeRect(boardX, boardY, boardSize, boardSize);

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1;
    for (let i = 1; i < dim; i++) {
      ctx.beginPath();
      ctx.moveTo(boardX + i * pieceSize, boardY);
      ctx.lineTo(boardX + i * pieceSize, boardY + boardSize);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(boardX, boardY + i * pieceSize);
      ctx.lineTo(boardX + boardSize, boardY + i * pieceSize);
      ctx.stroke();
    }

    if (showRefImg && img) {
      ctx.save();
      ctx.globalAlpha = 0.4;
      ctx.drawImage(img, boardX, boardY, boardSize, boardSize);
      ctx.restore();
    }

    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(6, trayY, canvasW - 12, trayH, 12);
    ctx.fill();
    ctx.stroke();

    const sorted = [...piecesRef.current].sort((a, b) => {
      if (a.locked !== b.locked) return a.locked ? -1 : 1;
      return a.zIndex - b.zIndex;
    });

    const srcStepX = img ? img.width / dim : 100;
    const srcStepY = img ? img.height / dim : 100;

    sorted.forEach((p) => {
      const scale = p.inTray ? p.trayScale : 1;
      const drawSize = pieceSize * scale;
      const isSelected = selectedIdRef.current === p.id;

      ctx.save();
      drawJigsawPath(ctx, p.x, p.y, drawSize, drawSize, p.top, p.right, p.bottom, p.left);
      ctx.save();
      ctx.clip();

      if (img) {
        const bleed = 0.28;
        ctx.drawImage(
          img,
          (p.col - bleed) * srcStepX,
          (p.row - bleed) * srcStepY,
          (1 + bleed * 2) * srcStepX,
          (1 + bleed * 2) * srcStepY,
          p.x - bleed * drawSize,
          p.y - bleed * drawSize,
          (1 + bleed * 2) * drawSize,
          (1 + bleed * 2) * drawSize
        );
      } else {
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(p.x - drawSize * 0.3, p.y - drawSize * 0.3, drawSize * 1.6, drawSize * 1.6);
      }
      ctx.restore();

      ctx.lineWidth = isSelected ? 2.5 : p.locked ? 0.8 : 1.4;
      ctx.strokeStyle = isSelected
        ? '#fde047'
        : p.locked
        ? 'rgba(255,255,255,0.22)'
        : 'rgba(226,232,240,0.85)';
      ctx.stroke();
      ctx.restore();
    });
  }, [dim, showRefImg]);

  useEffect(() => {
    setImgLoaded(false);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imgRef.current = img;
      setImgLoaded(true);
    };
    img.src = imgSrc;
  }, [imgSrc]);

  useEffect(() => {
    const el = containerRef.current;
    const canvas = canvasRef.current;
    if (!el || !canvas) return;

    const handleResize = () => {
      const rect = el.getBoundingClientRect();
      const w = Math.max(300, Math.floor(rect.width));
      const h = Math.max(360, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const newLayout = computeLayout(w, h);
      layoutRef.current = newLayout;
      initPieces(newLayout);
      drawScene();
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [computeLayout, initPieces, drawScene, puzzleSeed, dim]);

  useEffect(() => {
    drawScene();
  }, [imgLoaded, showRefImg, drawScene]);

  const getPointerPos = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const handlePointerDown = (e) => {
    if (solvedRef.current) return;
    const pos = getPointerPos(e);
    const candidates = piecesRef.current
      .filter((p) => !p.locked)
      .sort((a, b) => b.zIndex - a.zIndex);

    const hit = candidates.find((p) => {
      const s = layoutRef.current.pieceSize * (p.inTray ? p.trayScale : 1);
      return pos.x >= p.x - 4 && pos.x <= p.x + s + 4 && pos.y >= p.y - 4 && pos.y <= p.y + s + 4;
    });

    if (!hit) {
      selectedIdRef.current = null;
      drawScene();
      return;
    }

    canvasRef.current.setPointerCapture?.(e.pointerId);
    const maxZ = Math.max(...piecesRef.current.map((x) => x.zIndex), 0) + 1;
    hit.zIndex = maxZ;

    const fullSize = layoutRef.current.pieceSize;
    if (hit.inTray) {
      hit.inTray = false;
      hit.x = pos.x - fullSize / 2;
      hit.y = pos.y - fullSize / 2;
    }

    dragRef.current = {
      piece: hit,
      offsetX: pos.x - hit.x,
      offsetY: pos.y - hit.y,
      startX: pos.x,
      startY: pos.y,
      moved: false,
    };
    sfx.click();
    drawScene();
  };

  const handlePointerMove = (e) => {
    const drag = dragRef.current;
    if (!drag) return;
    const pos = getPointerPos(e);
    if (Math.hypot(pos.x - drag.startX, pos.y - drag.startY) > 5) {
      drag.moved = true;
    }
    const { canvasW, canvasH, pieceSize } = layoutRef.current;
    drag.piece.x = Math.max(0, Math.min(canvasW - pieceSize, pos.x - drag.offsetX));
    drag.piece.y = Math.max(0, Math.min(canvasH - pieceSize, pos.y - drag.offsetY));
    drawScene();
  };

  const handlePointerUp = () => {
    const drag = dragRef.current;
    if (!drag) return;
    const p = drag.piece;
    dragRef.current = null;

    if (!drag.moved) {
      if (selectedIdRef.current !== null && selectedIdRef.current !== p.id) {
        const other = piecesRef.current.find((x) => x.id === selectedIdRef.current && !x.locked);
        if (other) {
          const tx = p.x;
          const ty = p.y;
          p.x = other.x;
          p.y = other.y;
          other.x = tx;
          other.y = ty;
          other.inTray = false;
          sfx.click();
        }
        selectedIdRef.current = null;
      } else {
        selectedIdRef.current = p.id;
      }
    } else {
      selectedIdRef.current = null;
    }

    const snapDist = Math.max(18, layoutRef.current.pieceSize * 0.38);
    if (Math.hypot(p.x - p.targetX, p.y - p.targetY) <= snapDist) {
      p.x = p.targetX;
      p.y = p.targetY;
      p.locked = true;
      p.inTray = false;
      sfx.snapPiece();

      const lockedTotal = piecesRef.current.filter((x) => x.locked).length;
      setPlacedCount(lockedTotal);
      onProgressRef.current?.(Math.round((lockedTotal / totalPieces) * 100));

      if (lockedTotal === totalPieces && !solvedRef.current) {
        solvedRef.current = true;
        sfx.win();
        onProgressRef.current?.(100);
        onCompleteRef.current?.();
      }
    }

    drawScene();
  };

  const handlePreviewRef = () => {
    sfx.click();
    setShowRefImg(true);
    setTimeout(() => setShowRefImg(false), 2000);
  };

  return (
    <div className="flex flex-col w-full h-full min-h-0">
      <div className="shrink-0 flex items-center justify-between gap-2 mb-1.5">
        <span className="text-xs font-bold px-3 py-1 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
          🧩 {dim}×{dim} • Đã khớp: {placedCount}/{totalPieces} mảnh
        </span>
        <button
          type="button"
          onClick={handlePreviewRef}
          className="flex items-center gap-1 px-3 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-bold border border-amber-500/30"
        >
          <EyeIcon className="w-3.5 h-3.5" /> Ảnh gốc (2s)
        </button>
      </div>

      <div ref={containerRef} className="flex-1 min-h-0 w-full relative select-none touch-none">
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="block w-full h-full rounded-xl cursor-grab active:cursor-grabbing"
        />
      </div>
    </div>
  );
}

// ============================================================================
// 6. TRÒ 2: LẬT THẺ TRÍ NHỚ (4×4 DỄ, 6×6 TRUNG BÌNH, 8×8 KHÓ)
// ============================================================================
const MEMORY_ICONS = [
  '🐉', '🦁', '🦊', '🐼', '🐯', '🦄', '🐙', '🦋',
  '🦅', '🐺', '🐳', '🦉', '🦩', '🐝', '🐢', '🦖',
  '🔥', '⚡', '💎', '👑', '🚀', '🎯', '🎸', '🎮',
  '🌟', '🌙', '🌈', '🍀', '🌸', '🍕', '🍩', '🏆',
  '⚔️', '🛡️', '🧭', '🔮',
];

function createMemoryDeck(dim, puzzleSeed = 0) {
  const total = dim * dim;
  const pairs = total / 2;
  const shift = Math.abs(Number(puzzleSeed) || 0) % MEMORY_ICONS.length;
  const rotated = [...MEMORY_ICONS.slice(shift), ...MEMORY_ICONS.slice(0, shift)];

  const deck = [];
  for (let i = 0; i < pairs; i++) {
    const icon = rotated[i % rotated.length];
    deck.push({ uid: `${i}-a`, icon, matched: false });
    deck.push({ uid: `${i}-b`, icon, matched: false });
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function MemoryGame({ difficulty = 'medium', puzzleSeed = 0, onComplete, onProgress }) {
  const dim = difficulty === 'easy' ? 4 : difficulty === 'medium' ? 6 : 8;
  const totalPairs = (dim * dim) / 2;

  const [cards, setCards] = useState(() => createMemoryDeck(dim, puzzleSeed));
  const [openIndices, setOpenIndices] = useState([]);
  const [moves, setMoves] = useState(0);
  const [solved, setSolved] = useState(false);

  const flipBackTimerRef = useRef(null);
  const onProgressRef = useRef(onProgress);
  const onCompleteRef = useRef(onComplete);
  useEffect(() => { onProgressRef.current = onProgress; }, [onProgress]);
  useEffect(() => { onCompleteRef.current = onComplete; }, [onComplete]);

  useEffect(() => {
    if (flipBackTimerRef.current) clearTimeout(flipBackTimerRef.current);
    setCards(createMemoryDeck(dim, puzzleSeed));
    setOpenIndices([]);
    setMoves(0);
    setSolved(false);
    onProgressRef.current?.(0);
  }, [dim, puzzleSeed]);

  useEffect(() => {
    return () => {
      if (flipBackTimerRef.current) clearTimeout(flipBackTimerRef.current);
    };
  }, []);

  const matchedPairs = useMemo(
    () => cards.filter((c) => c.matched).length / 2,
    [cards]
  );

  useEffect(() => {
    onProgressRef.current?.(Math.round((matchedPairs / totalPairs) * 100));
  }, [matchedPairs, totalPairs]);

  const handleCardClick = (idx) => {
    if (solved || cards[idx].matched || openIndices.includes(idx)) return;

    let currentOpen = openIndices;
    if (currentOpen.length >= 2) {
      if (flipBackTimerRef.current) clearTimeout(flipBackTimerRef.current);
      currentOpen = [];
    }

    sfx.flipCard();
    const nextOpen = [...currentOpen, idx];
    setOpenIndices(nextOpen);

    if (nextOpen.length === 2) {
      setMoves((m) => m + 1);
      const [i1, i2] = nextOpen;
      if (cards[i1].icon === cards[i2].icon) {
        sfx.match();
        setCards((prev) => {
          const next = prev.map((c, ci) =>
            ci === i1 || ci === i2 ? { ...c, matched: true } : c
          );
          if (next.every((c) => c.matched)) {
            setSolved(true);
            sfx.win();
            onProgressRef.current?.(100);
            onCompleteRef.current?.();
          }
          return next;
        });
        setOpenIndices([]);
      } else {
        flipBackTimerRef.current = setTimeout(() => {
          sfx.flipBack();
          setOpenIndices([]);
        }, 650);
      }
    }
  };

  const maxBoardWidth = dim === 4 ? 'max-w-[380px]' : dim === 6 ? 'max-w-[460px]' : 'max-w-[520px]';
  const emojiSize = dim === 4 ? 'text-3xl sm:text-4xl' : dim === 6 ? 'text-2xl sm:text-3xl' : 'text-lg sm:text-xl';

  return (
    <div className={`flex flex-col items-center w-full ${maxBoardWidth} mx-auto`}>
      <div className="flex items-center justify-between w-full mb-2.5">
        <span className="text-xs font-bold px-3 py-1 rounded-full bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-500/30">
          🃏 {dim}×{dim} • Đã khớp: {matchedPairs}/{totalPairs} cặp
        </span>
        <span className="text-xs font-bold px-3 py-1 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
          Lượt lật: {moves}
        </span>
      </div>

      <div
        className={`grid w-full ${dim === 8 ? 'gap-1' : 'gap-1.5 sm:gap-2'} bg-slate-950 p-2 rounded-2xl border-2 border-slate-700`}
        style={{ gridTemplateColumns: `repeat(${dim}, minmax(0, 1fr))` }}
      >
        {cards.map((card, idx) => {
          const isOpen = card.matched || openIndices.includes(idx);
          return (
            <button
              key={card.uid}
              type="button"
              onClick={() => handleCardClick(idx)}
              className={`aspect-square rounded-lg sm:rounded-xl flex items-center justify-center border transition-all duration-150 select-none ${
                card.matched
                  ? 'bg-emerald-500/20 border-emerald-400 scale-[0.96]'
                  : isOpen
                  ? 'bg-cyan-500/25 border-cyan-300 scale-105 shadow-[0_0_10px_rgba(34,211,238,0.45)]'
                  : 'bg-gradient-to-br from-slate-800 to-slate-900 border-slate-700 hover:border-cyan-500/60 active:scale-95'
              }`}
            >
              {isOpen ? (
                <span className={`${emojiSize} leading-none`}>{card.icon}</span>
              ) : (
                <span className="text-cyan-500/40 font-black text-xs sm:text-sm">?</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// 7. TRÒ 3: ĐỔ ỐNG MÀU (WATER SORT PUZZLE - 5/7/8 MÀU + CHỐNG VÓN CỤC)
// ============================================================================
const LIQUID_COLORS = [
  { id: 'red', hex: '#ef4444' },
  { id: 'blue', hex: '#3b82f6' },
  { id: 'emerald', hex: '#10b981' },
  { id: 'amber', hex: '#f59e0b' },
  { id: 'purple', hex: '#a855f7' },
  { id: 'pink', hex: '#ec4899' },
  { id: 'cyan', hex: '#06b6d4' },
  { id: 'lime', hex: '#84cc16' },
];

function createWaterSortTubes(numColors) {
  const colors = LIQUID_COLORS.slice(0, numColors);
  const pool = [];
  colors.forEach((c) => {
    for (let k = 0; k < 4; k++) pool.push(c.id);
  });

  let bestTubes = null;
  for (let attempt = 0; attempt < 25; attempt++) {
    const arr = [...pool];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    const tubes = [];
    let clumped = 0;
    let preSolved = false;
    for (let t = 0; t < numColors; t++) {
      const slice = arr.slice(t * 4, t * 4 + 4);
      if (slice.every((x) => x === slice[0])) preSolved = true;
      for (let k = 1; k < 4; k++) if (slice[k] === slice[k - 1]) clumped++;
      tubes.push(slice);
    }
    tubes.push([], []);
    bestTubes = tubes;
    if (!preSolved && clumped <= Math.floor(numColors * 0.8)) break;
  }
  return bestTubes;
}

function isTubeSolved(tube) {
  return tube.length === 4 && tube.every((c) => c === tube[0]);
}

function WaterSortGame({ difficulty = 'easy', puzzleSeed = 0, onComplete, onProgress }) {
  const numColors = difficulty === 'easy' ? 5 : difficulty === 'medium' ? 7 : 8;

  const [initialTubes, setInitialTubes] = useState(() => createWaterSortTubes(numColors));
  const [tubes, setTubes] = useState(() => initialTubes.map((t) => [...t]));
  const [history, setHistory] = useState([]);
  const [selectedIdx, setSelectedIdx] = useState(null);
  const [pouringIdx, setPouringIdx] = useState(null);
  const [solved, setSolved] = useState(false);

  const onProgressRef = useRef(onProgress);
  const onCompleteRef = useRef(onComplete);
  useEffect(() => { onProgressRef.current = onProgress; }, [onProgress]);
  useEffect(() => { onCompleteRef.current = onComplete; }, [onComplete]);

  useEffect(() => {
    const fresh = createWaterSortTubes(numColors);
    setInitialTubes(fresh);
    setTubes(fresh.map((t) => [...t]));
    setHistory([]);
    setSelectedIdx(null);
    setPouringIdx(null);
    setSolved(false);
    onProgressRef.current?.(0);
  }, [numColors, puzzleSeed]);

  const solvedCount = useMemo(() => tubes.filter(isTubeSolved).length, [tubes]);

  useEffect(() => {
    onProgressRef.current?.(Math.round((solvedCount / numColors) * 100));
  }, [solvedCount, numColors]);

  const handleTubeClick = (idx) => {
    if (solved) return;
    if (selectedIdx === null) {
      if (tubes[idx].length === 0 || isTubeSolved(tubes[idx])) return;
      sfx.tubeLift();
      setSelectedIdx(idx);
      return;
    }

    if (selectedIdx === idx) {
      setSelectedIdx(null);
      return;
    }

    const from = tubes[selectedIdx];
    const to = tubes[idx];
    const topColor = from[from.length - 1];

    if (to.length >= 4 || (to.length > 0 && to[to.length - 1] !== topColor)) {
      sfx.wrong();
      setSelectedIdx(null);
      return;
    }

    let pourAmt = 0;
    for (let i = from.length - 1; i >= 0; i--) {
      if (from[i] === topColor) pourAmt++;
      else break;
    }
    const space = 4 - to.length;
    const actualPour = Math.min(pourAmt, space);

    const prevSnapshot = tubes.map((t) => [...t]);
    const nextTubes = tubes.map((t) => [...t]);
    for (let k = 0; k < actualPour; k++) {
      nextTubes[idx].push(nextTubes[selectedIdx].pop());
    }

    sfx.pourBubble();
    setHistory((h) => [...h.slice(-25), prevSnapshot]);
    setPouringIdx(idx);
    setTimeout(() => setPouringIdx(null), 240);
    setTubes(nextTubes);
    setSelectedIdx(null);

    const doneNow = nextTubes.filter(isTubeSolved).length;
    if (doneNow === numColors) {
      setSolved(true);
      sfx.win();
      onProgressRef.current?.(100);
      onCompleteRef.current?.();
    }
  };

  const handleUndo = () => {
    if (history.length === 0 || solved) return;
    sfx.click();
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setTubes(prev);
    setSelectedIdx(null);
  };

  const handleReset = () => {
    if (solved) return;
    sfx.click();
    setTubes(initialTubes.map((t) => [...t]));
    setHistory([]);
    setSelectedIdx(null);
  };

  const getColorHex = (id) => LIQUID_COLORS.find((c) => c.id === id)?.hex || '#94a3b8';

  return (
    <div className="flex flex-col items-center w-full max-w-2xl mx-auto">
      <div className="flex items-center justify-between w-full mb-4">
        <span className="text-xs font-bold px-3 py-1 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
          🧪 Hoàn thành: {solvedCount}/{numColors} ống màu
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={history.length === 0 || solved}
            onClick={handleUndo}
            className="flex items-center gap-1 px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-xs font-bold border border-slate-700"
          >
            <Undo2Icon className="w-3.5 h-3.5" /> Hoàn tác
          </button>
          <button
            type="button"
            disabled={solved}
            onClick={handleReset}
            className="flex items-center gap-1 px-3 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 disabled:opacity-40 text-amber-300 text-xs font-bold border border-amber-500/30"
          >
            <RotateCcwIcon className="w-3.5 h-3.5" /> Xếp lại
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-end justify-center gap-4 sm:gap-5 py-4 px-2">
        {tubes.map((tube, idx) => {
          const isSel = selectedIdx === idx;
          const isPouring = pouringIdx === idx;
          const doneTube = isTubeSolved(tube);
          return (
            <button
              key={idx}
              type="button"
              onClick={() => handleTubeClick(idx)}
              className={`relative w-12 sm:w-14 h-36 sm:h-40 rounded-b-3xl rounded-t-lg border-2 flex flex-col-reverse p-1 gap-0.5 bg-slate-900/80 transition-all duration-200 ${
                isSel
                  ? '-translate-y-5 border-cyan-300 shadow-[0_0_18px_rgba(34,211,238,0.6)]'
                  : doneTube
                  ? 'border-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.4)]'
                  : isPouring
                  ? 'scale-105 border-amber-300'
                  : 'border-slate-500/70 hover:border-slate-300'
              }`}
            >
              <div className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-[112%] h-2 rounded-full bg-slate-400/40 border border-slate-300/40 pointer-events-none" />
              {tube.map((colorId, ci) => (
                <div
                  key={ci}
                  className={`w-full h-1/4 transition-all duration-200 ${
                    ci === 0 ? 'rounded-b-2xl' : 'rounded-sm'
                  }`}
                  style={{ backgroundColor: getColorHex(colorId) }}
                />
              ))}
              {doneTube && (
                <span className="absolute -top-6 left-1/2 -translate-x-1/2 text-xs font-black text-emerald-400">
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
// 8. TRÒ 4: TÌM LỐI THOÁT (12 ĐỀ NHIỀU LỚP KIỂM CHỨNG GIẢI ĐƯỢC + ĐỔI ĐỀ)
// ============================================================================
const UNBLOCK_LEVELS = {
  easy: [
    [
      { id: 'target', r: 2, c: 1, len: 2, dir: 'h' },
      { id: 'b1', r: 0, c: 3, len: 3, dir: 'v' },
      { id: 'b2', r: 3, c: 2, len: 2, dir: 'h' },
      { id: 'b3', r: 3, c: 4, len: 3, dir: 'v' },
      { id: 'b4', r: 1, c: 0, len: 3, dir: 'v' },
      { id: 'b5', r: 0, c: 4, len: 2, dir: 'h' },
      { id: 'b6', r: 5, c: 0, len: 3, dir: 'h' },
    ],
    [
      { id: 'target', r: 2, c: 0, len: 2, dir: 'h' },
      { id: 'b1', r: 1, c: 2, len: 2, dir: 'v' },
      { id: 'b2', r: 0, c: 1, len: 2, dir: 'h' },
      { id: 'b3', r: 3, c: 2, len: 2, dir: 'h' },
      { id: 'b4', r: 1, c: 4, len: 3, dir: 'v' },
      { id: 'b5', r: 4, c: 3, len: 2, dir: 'h' },
      { id: 'b6', r: 0, c: 4, len: 2, dir: 'h' },
    ],
    [
      { id: 'target', r: 2, c: 1, len: 2, dir: 'h' },
      { id: 'b1', r: 0, c: 3, len: 3, dir: 'v' },
      { id: 'b2', r: 3, c: 2, len: 2, dir: 'h' },
      { id: 'b3', r: 2, c: 5, len: 3, dir: 'v' },
      { id: 'b4', r: 5, c: 3, len: 3, dir: 'h' },
      { id: 'b5', r: 4, c: 0, len: 2, dir: 'h' },
      { id: 'b6', r: 0, c: 0, len: 2, dir: 'v' },
    ],
    [
      { id: 'target', r: 2, c: 0, len: 2, dir: 'h' },
      { id: 'b1', r: 0, c: 2, len: 3, dir: 'v' },
      { id: 'b2', r: 3, c: 2, len: 2, dir: 'h' },
      { id: 'b3', r: 1, c: 4, len: 3, dir: 'v' },
      { id: 'b4', r: 4, c: 3, len: 2, dir: 'h' },
      { id: 'b5', r: 0, c: 3, len: 2, dir: 'h' },
      { id: 'b6', r: 0, c: 0, len: 2, dir: 'v' },
    ],
  ],
  medium: [
    [
      { id: 'target', r: 2, c: 0, len: 2, dir: 'h' },
      { id: 'b1', r: 1, c: 2, len: 2, dir: 'v' },
      { id: 'b2', r: 0, c: 3, len: 3, dir: 'v' },
      { id: 'b3', r: 3, c: 1, len: 3, dir: 'h' },
      { id: 'b4', r: 1, c: 4, len: 3, dir: 'v' },
      { id: 'b5', r: 4, c: 3, len: 2, dir: 'h' },
      { id: 'b6', r: 0, c: 0, len: 2, dir: 'h' },
      { id: 'b7', r: 4, c: 0, len: 2, dir: 'v' },
      { id: 'b8', r: 5, c: 1, len: 2, dir: 'h' },
    ],
    [
      { id: 'target', r: 2, c: 1, len: 2, dir: 'h' },
      { id: 'b1', r: 0, c: 3, len: 3, dir: 'v' },
      { id: 'b2', r: 3, c: 2, len: 2, dir: 'h' },
      { id: 'b3', r: 1, c: 4, len: 3, dir: 'v' },
      { id: 'b4', r: 4, c: 3, len: 2, dir: 'h' },
      { id: 'b5', r: 0, c: 0, len: 3, dir: 'v' },
      { id: 'b6', r: 0, c: 4, len: 2, dir: 'h' },
      { id: 'b7', r: 5, c: 1, len: 3, dir: 'h' },
      { id: 'b8', r: 3, c: 5, len: 3, dir: 'v' },
    ],
    [
      { id: 'target', r: 2, c: 0, len: 2, dir: 'h' },
      { id: 'b1', r: 1, c: 2, len: 2, dir: 'v' },
      { id: 'b2', r: 3, c: 1, len: 2, dir: 'h' },
      { id: 'b3', r: 1, c: 3, len: 2, dir: 'v' },
      { id: 'b4', r: 0, c: 4, len: 3, dir: 'v' },
      { id: 'b5', r: 3, c: 4, len: 2, dir: 'h' },
      { id: 'b6', r: 4, c: 0, len: 2, dir: 'v' },
      { id: 'b7', r: 4, c: 3, len: 2, dir: 'h' },
      { id: 'b8', r: 5, c: 1, len: 3, dir: 'h' },
      { id: 'b9', r: 0, c: 1, len: 2, dir: 'h' },
    ],
    [
      { id: 'target', r: 2, c: 1, len: 2, dir: 'h' },
      { id: 'b1', r: 0, c: 3, len: 3, dir: 'v' },
      { id: 'b2', r: 3, c: 2, len: 3, dir: 'h' },
      { id: 'b3', r: 1, c: 5, len: 3, dir: 'v' },
      { id: 'b4', r: 4, c: 3, len: 2, dir: 'h' },
      { id: 'b5', r: 5, c: 4, len: 2, dir: 'h' },
      { id: 'b6', r: 0, c: 0, len: 2, dir: 'v' },
      { id: 'b7', r: 4, c: 0, len: 2, dir: 'v' },
      { id: 'b8', r: 0, c: 4, len: 2, dir: 'h' },
    ],
  ],
  hard: [
    [
      { id: 'target', r: 2, c: 0, len: 2, dir: 'h' },
      { id: 'b1', r: 1, c: 2, len: 2, dir: 'v' },
      { id: 'b2', r: 0, c: 3, len: 2, dir: 'v' },
      { id: 'b3', r: 1, c: 4, len: 3, dir: 'v' },
      { id: 'b4', r: 3, c: 1, len: 2, dir: 'h' },
      { id: 'b5', r: 4, c: 2, len: 3, dir: 'h' },
      { id: 'b6', r: 5, c: 3, len: 3, dir: 'h' },
      { id: 'b7', r: 3, c: 0, len: 2, dir: 'v' },
      { id: 'b8', r: 0, c: 1, len: 2, dir: 'h' },
      { id: 'b9', r: 0, c: 4, len: 2, dir: 'h' },
    ],
    [
      { id: 'target', r: 2, c: 1, len: 2, dir: 'h' },
      { id: 'b1', r: 0, c: 0, len: 3, dir: 'v' },
      { id: 'b2', r: 0, c: 2, len: 2, dir: 'h' },
      { id: 'b3', r: 1, c: 3, len: 2, dir: 'v' },
      { id: 'b4', r: 0, c: 5, len: 3, dir: 'v' },
      { id: 'b5', r: 3, c: 0, len: 2, dir: 'h' },
      { id: 'b6', r: 3, c: 3, len: 3, dir: 'h' },
      { id: 'b7', r: 4, c: 2, len: 2, dir: 'v' },
      { id: 'b8', r: 4, c: 3, len: 2, dir: 'h' },
      { id: 'b9', r: 5, c: 4, len: 2, dir: 'h' },
    ],
    [
      { id: 'target', r: 2, c: 0, len: 2, dir: 'h' },
      { id: 'b1', r: 1, c: 2, len: 2, dir: 'v' },
      { id: 'b2', r: 1, c: 4, len: 3, dir: 'v' },
      { id: 'b3', r: 3, c: 1, len: 3, dir: 'h' },
      { id: 'b4', r: 4, c: 3, len: 2, dir: 'h' },
      { id: 'b5', r: 0, c: 2, len: 2, dir: 'h' },
      { id: 'b6', r: 0, c: 4, len: 2, dir: 'h' },
      { id: 'b7', r: 3, c: 0, len: 3, dir: 'v' },
      { id: 'b8', r: 5, c: 2, len: 3, dir: 'h' },
      { id: 'b9', r: 4, c: 5, len: 2, dir: 'v' },
    ],
    [
      { id: 'target', r: 2, c: 1, len: 2, dir: 'h' },
      { id: 'b1', r: 0, c: 3, len: 3, dir: 'v' },
      { id: 'b2', r: 0, c: 5, len: 3, dir: 'v' },
      { id: 'b3', r: 3, c: 3, len: 2, dir: 'h' },
      { id: 'b4', r: 4, c: 4, len: 2, dir: 'h' },
      { id: 'b5', r: 5, c: 4, len: 2, dir: 'h' },
      { id: 'b6', r: 0, c: 0, len: 3, dir: 'v' },
      { id: 'b7', r: 3, c: 0, len: 2, dir: 'v' },
      { id: 'b8', r: 0, c: 1, len: 2, dir: 'h' },
      { id: 'b9', r: 1, c: 4, len: 2, dir: 'v' },
    ],
  ],
};

function UnblockSlidingGame({ difficulty = 'medium', puzzleSeed = 0, onComplete, onProgress }) {
  const pool = UNBLOCK_LEVELS[difficulty] || UNBLOCK_LEVELS.medium;
  const [mapIdx, setMapIdx] = useState(() => Math.abs(Number(puzzleSeed) || 0) % pool.length);
  const [blocks, setBlocks] = useState(() => pool[mapIdx].map((b) => ({ ...b })));
  const [moves, setMoves] = useState(0);
  const [solved, setSolved] = useState(false);

  const boardRef = useRef(null);
  const dragRef = useRef(null);
  const onProgressRef = useRef(onProgress);
  const onCompleteRef = useRef(onComplete);
  useEffect(() => { onProgressRef.current = onProgress; }, [onProgress]);
  useEffect(() => { onCompleteRef.current = onComplete; }, [onComplete]);

  useEffect(() => {
    const nextIdx = Math.abs(Number(puzzleSeed) || 0) % pool.length;
    setMapIdx(nextIdx);
    setBlocks(pool[nextIdx].map((b) => ({ ...b })));
    setMoves(0);
    setSolved(false);
    onProgressRef.current?.(0);
  }, [difficulty, puzzleSeed, pool]);

  const computeBounds = (list, blockId) => {
    const target = list.find((b) => b.id === blockId);
    const grid = Array.from({ length: 6 }, () => Array(6).fill(null));
    list.forEach((b) => {
      if (b.id === blockId) return;
      for (let k = 0; k < b.len; k++) {
        const rr = b.r + (b.dir === 'v' ? k : 0);
        const cc = b.c + (b.dir === 'h' ? k : 0);
        if (rr >= 0 && rr < 6 && cc >= 0 && cc < 6) grid[rr][cc] = b.id;
      }
    });

    if (target.dir === 'h') {
      let minC = target.c;
      while (minC > 0 && !grid[target.r][minC - 1]) minC--;
      let maxC = target.c;
      while (maxC + target.len < 6 && !grid[target.r][maxC + target.len]) maxC++;
      return { min: minC, max: maxC };
    } else {
      let minR = target.r;
      while (minR > 0 && !grid[minR - 1][target.c]) minR--;
      let maxR = target.r;
      while (maxR + target.len < 6 && !grid[maxR + target.len][target.c]) maxR++;
      return { min: minR, max: maxR };
    }
  };

  const handleBlockPointerDown = (e, block) => {
    if (solved || !boardRef.current) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const rect = boardRef.current.getBoundingClientRect();
    const cellSize = rect.width / 6;
    const bounds = computeBounds(blocks, block.id);
    dragRef.current = {
      id: block.id,
      dir: block.dir,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origR: block.r,
      origC: block.c,
      cellSize,
      min: bounds.min,
      max: bounds.max,
    };
  };

  const handleBlockPointerMove = (e) => {
    const drag = dragRef.current;
    if (!drag) return;
    const deltaPx = drag.dir === 'h' ? e.clientX - drag.startClientX : e.clientY - drag.startClientY;
    const deltaCells = Math.round(deltaPx / drag.cellSize);

    setBlocks((prev) =>
      prev.map((b) => {
        if (b.id !== drag.id) return b;
        if (drag.dir === 'h') {
          const nc = Math.max(drag.min, Math.min(drag.max, drag.origC + deltaCells));
          return nc !== b.c ? { ...b, c: nc } : b;
        } else {
          const nr = Math.max(drag.min, Math.min(drag.max, drag.origR + deltaCells));
          return nr !== b.r ? { ...b, r: nr } : b;
        }
      })
    );
  };

  const handleBlockPointerUp = () => {
    const drag = dragRef.current;
    if (!drag) return;
    dragRef.current = null;

    const current = blocks.find((b) => b.id === drag.id);
    if (!current) return;
    const changed = current.r !== drag.origR || current.c !== drag.origC;
    if (changed) {
      setMoves((m) => m + 1);
      if (current.id === 'target' && current.c === 4) {
        setSolved(true);
        sfx.exitEscape();
        sfx.win();
        onProgressRef.current?.(100);
        onCompleteRef.current?.();
      } else {
        sfx.blockSlide();
        const targetBlock = blocks.find((b) => b.id === 'target');
        const pct = Math.min(90, Math.round(((targetBlock?.c || 0) / 4) * 75) + Math.min(15, moves * 3));
        onProgressRef.current?.(pct);
      }
    }
  };

  const handleSwitchPuzzle = () => {
    sfx.click();
    const nextIdx = (mapIdx + 1) % pool.length;
    setMapIdx(nextIdx);
    setBlocks(pool[nextIdx].map((b) => ({ ...b })));
    setMoves(0);
    setSolved(false);
    onProgressRef.current?.(0);
  };

  return (
    <div className="flex flex-col items-center w-full max-w-[400px] mx-auto select-none">
      <div className="flex items-center justify-between w-full mb-2.5">
        <span className="text-xs font-bold px-3 py-1 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30">
          🚀 Đề #{mapIdx + 1}/{pool.length} • Bước: {moves}
        </span>
        <button
          type="button"
          onClick={handleSwitchPuzzle}
          className="flex items-center gap-1 px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 text-xs font-bold border border-slate-700"
        >
          <RotateCcwIcon className="w-3.5 h-3.5" /> Đổi đề / Chơi lại
        </button>
      </div>

      <div className="relative w-full">
        <div
          className="absolute -right-7 top-[33.333%] h-[16.666%] flex items-center text-[10px] font-black text-emerald-400 tracking-tighter animate-pulse pointer-events-none"
        >
          RA»
        </div>

        <div
          ref={boardRef}
          className="relative w-full aspect-square bg-slate-950 rounded-2xl border-2 border-cyan-500/40 overflow-hidden touch-none"
        >
          <div className="absolute inset-0 grid grid-cols-6 grid-rows-6 pointer-events-none">
            {Array.from({ length: 36 }).map((_, i) => (
              <div key={i} className="border border-slate-800/70" />
            ))}
          </div>

          <div className="absolute right-0 top-[33.333%] w-1.5 h-[16.666%] bg-emerald-400 shadow-[0_0_12px_#34d399] pointer-events-none" />

          {blocks.map((b) => {
            const isTarget = b.id === 'target';
            const style = {
              left: `${(b.c / 6) * 100}%`,
              top: `${(b.r / 6) * 100}%`,
              width: `${((b.dir === 'h' ? b.len : 1) / 6) * 100}%`,
              height: `${((b.dir === 'v' ? b.len : 1) / 6) * 100}%`,
            };
            return (
              <div
                key={b.id}
                onPointerDown={(e) => handleBlockPointerDown(e, b)}
                onPointerMove={handleBlockPointerMove}
                onPointerUp={handleBlockPointerUp}
                onPointerCancel={handleBlockPointerUp}
                style={style}
                className="absolute p-1 transition-[left,top] duration-75 cursor-grab active:cursor-grabbing"
              >
                <div
                  className={`w-full h-full rounded-xl border-2 flex items-center justify-center font-black text-xs shadow-lg ${
                    isTarget
                      ? 'bg-gradient-to-r from-rose-500 to-red-600 border-amber-300 text-white shadow-[0_0_15px_rgba(244,63,94,0.6)]'
                      : b.dir === 'h'
                      ? 'bg-gradient-to-r from-sky-700 to-cyan-700 border-cyan-400/60 text-cyan-100'
                      : 'bg-gradient-to-b from-indigo-700 to-violet-700 border-violet-400/60 text-violet-100'
                  }`}
                >
                  {isTarget ? '🚀 PHI CƠ ➔' : b.dir === 'h' ? '↔' : '↕'}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 9. TRÒ 5: PIKACHU HOA QUẢ (6×6 DỄ, 8×8 TRUNG BÌNH, 10×10 KHÓ)
// ============================================================================
const POKEMON_TILES = [
  { id: 'apple', emoji: '🍎', bg: 'from-rose-400/90 to-red-600/90 border-rose-200' },
  { id: 'banana', emoji: '🍌', bg: 'from-yellow-300/90 to-amber-400/90 border-yellow-100' },
  { id: 'watermelon', emoji: '🍉', bg: 'from-emerald-400/90 to-rose-500/90 border-emerald-200' },
  { id: 'grape', emoji: '🍇', bg: 'from-purple-500/90 to-indigo-700/90 border-purple-200' },
  { id: 'strawberry', emoji: '🍓', bg: 'from-pink-400/90 to-rose-600/90 border-pink-200' },
  { id: 'orange', emoji: '🍊', bg: 'from-orange-400/90 to-amber-600/90 border-orange-200' },
  { id: 'lemon', emoji: '🍋', bg: 'from-lime-300/90 to-yellow-400/90 border-yellow-100' },
  { id: 'pineapple', emoji: '🍍', bg: 'from-amber-300/90 to-yellow-600/90 border-amber-200' },
  { id: 'mango', emoji: '🥭', bg: 'from-yellow-400/90 to-orange-500/90 border-amber-100' },
  { id: 'peach', emoji: '🍑', bg: 'from-rose-300/90 to-orange-400/90 border-rose-100' },
  { id: 'cherry', emoji: '🍒', bg: 'from-red-500/90 to-pink-700/90 border-red-200' },
  { id: 'kiwi', emoji: '🥝', bg: 'from-lime-400/90 to-emerald-600/90 border-lime-200' },
  { id: 'coconut', emoji: '🥥', bg: 'from-stone-300/90 to-amber-700/90 border-stone-200' },
  { id: 'pear', emoji: '🍐', bg: 'from-lime-300/90 to-green-500/90 border-lime-100' },
  { id: 'blueberry', emoji: '🫐', bg: 'from-sky-500/90 to-indigo-700/90 border-sky-200' },
  { id: 'green_apple', emoji: '🍏', bg: 'from-green-400/90 to-emerald-600/90 border-green-200' },
  { id: 'avocado', emoji: '🥑', bg: 'from-emerald-500/90 to-lime-700/90 border-emerald-200' },
  { id: 'melon', emoji: '🍈', bg: 'from-teal-300/90 to-emerald-500/90 border-teal-100' },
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
    if (nr === r2 && nc === c2) return [...cur.path, [nr, nc]];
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

function PokemonTileArt({ tile, dim }) {
  const sizeCls =
    dim === 6
      ? 'text-2xl sm:text-3xl'
      : dim === 8
      ? 'text-xl sm:text-2xl'
      : 'text-base sm:text-xl';
  return (
    <span className={`${sizeCls} leading-none drop-shadow-[0_2px_3px_rgba(0,0,0,0.45)] select-none pointer-events-none`}>
      {tile.emoji}
    </span>
  );
}

function PokemonLinkGame({ difficulty = 'easy', puzzleSeed = 0, onComplete, onProgress }) {
  const dim = difficulty === 'easy' ? 6 : difficulty === 'medium' ? 8 : 10;
  const totalCells = dim * dim;

  const [grid, setGrid] = useState(() => createPikachuGrid(dim, dim, puzzleSeed));
  const [selected, setSelected] = useState(null);
  const [hintPair, setHintPair] = useState([]);
  const [flashPath, setFlashPath] = useState(null);
  const [solved, setSolved] = useState(false);

  const onProgressRef = useRef(onProgress);
  const onCompleteRef = useRef(onComplete);
  useEffect(() => { onProgressRef.current = onProgress; }, [onProgress]);
  useEffect(() => { onCompleteRef.current = onComplete; }, [onComplete]);

  useEffect(() => {
    setGrid(createPikachuGrid(dim, dim, puzzleSeed));
    setSelected(null);
    setHintPair([]);
    setFlashPath(null);
    setSolved(false);
  }, [dim, puzzleSeed]);

  const remaining = useMemo(() => {
    let count = 0;
    for (let r = 1; r <= dim; r++)
      for (let c = 1; c <= dim; c++) if (grid[r][c]) count++;
    return count;
  }, [grid, dim]);

  useEffect(() => {
    onProgressRef.current?.(Math.round(((totalCells - remaining) / totalCells) * 100));
  }, [remaining, totalCells]);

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
      sfx.pikachuLink();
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
          for (let i = 1; i <= dim; i++)
            for (let j = 1; j <= dim; j++) if (next[i][j]) left++;
          if (left === 0) {
            setSolved(true);
            sfx.win();
            onProgressRef.current?.(100);
            onCompleteRef.current?.();
          }
          return next;
        });
      }, 200);
    } else {
      sfx.wrong();
      setSelected({ r, c });
    }
  };

  const handleShuffle = () => {
    sfx.shuffleBoard();
    const tiles = [];
    for (let r = 1; r <= dim; r++)
      for (let c = 1; c <= dim; c++) if (grid[r][c]) tiles.push(grid[r][c]);
    for (let i = tiles.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
    }
    const next = grid.map((row) => [...row]);
    let idx = 0;
    for (let r = 1; r <= dim; r++)
      for (let c = 1; c <= dim; c++) if (next[r][c]) next[r][c] = tiles[idx++];
    setGrid(next);
    setSelected(null);
    setHintPair([]);
  };

  const handleHint = () => {
    const cells = [];
    for (let r = 1; r <= dim; r++)
      for (let c = 1; c <= dim; c++) if (grid[r][c]) cells.push([r, c]);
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

  const totalRC = dim + 2;
  const maxBoardWidth = dim === 6 ? 'max-w-[440px]' : dim === 8 ? 'max-w-[500px]' : 'max-w-[540px]';

  return (
    <div className={`flex flex-col items-center w-full ${maxBoardWidth} mx-auto`}>
      <div className="flex items-center justify-between w-full mb-2">
        <span className="text-xs font-bold px-3 py-1 rounded-full bg-yellow-400/20 text-yellow-300 border border-yellow-400/30">
          🍓 {dim}×{dim} • Còn lại: {remaining / 2} cặp hoa quả
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleHint}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-bold border border-amber-500/30"
          >
            <LightbulbIcon className="w-3.5 h-3.5" /> Gợi ý
          </button>
          <button
            type="button"
            onClick={handleShuffle}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700"
          >
            <ShuffleIcon className="w-3.5 h-3.5" /> Đảo bảng
          </button>
        </div>
      </div>

      <div className="relative w-full bg-slate-950 p-1.5 rounded-2xl border-2 border-slate-700">
        <div
          className={`grid ${dim === 10 ? 'gap-0.5' : 'gap-1'}`}
          style={{ gridTemplateColumns: `repeat(${totalRC}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: totalRC }).map((_, r) =>
            Array.from({ length: totalRC }).map((__, c) => {
              const isBorder = r === 0 || r === totalRC - 1 || c === 0 || c === totalRC - 1;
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
                  className={`aspect-square rounded-md bg-gradient-to-br ${tile.bg} border flex items-center justify-center transition-all active:scale-90 ${
                    isSel
                      ? 'ring-2 ring-white scale-105 shadow-[0_0_12px_rgba(255,255,255,0.85)] z-10'
                      : isHint
                      ? 'ring-2 ring-emerald-400 animate-bounce'
                      : 'hover:brightness-110'
                  }`}
                >
                  <PokemonTileArt tile={tile} dim={dim} />
                </button>
              );
            })
          )}
        </div>

        {flashPath && (
          <svg
            className="absolute inset-0 w-full h-full pointer-events-none z-20 p-1.5"
            viewBox={`0 0 ${totalRC * 100} ${totalRC * 100}`}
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
// 10. TRÒ 6: LỐI ĐI ÁNH SÁNG (PATH MEMORY MAZE - RANDOM SELF-AVOIDING WALK)
// ============================================================================
function generateSelfAvoidingPath(dim, minLen, maxLen, seedVal, excludeSignature = '') {
  let s = (Math.abs(Number(seedVal) || 24681) * 2654435761) >>> 0;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  const dirs = [
    [0, 1],
    [1, 0],
    [-1, 0],
    [0, -1],
  ];

  const toSig = (path) => path.map((p) => `${p.r},${p.c}`).join('|');

  const tryWalk = (preferTurns) => {
    const startR = Math.floor(rand() * dim);
    const visited = Array.from({ length: dim }, () => Array(dim).fill(false));
    const path = [{ r: startR, c: 0 }];
    visited[startR][0] = true;
    let ops = 0;
    const maxOps = dim <= 5 ? 600 : dim <= 7 ? 1800 : 3200;

    const dfs = (r, c, prevDirIdx) => {
      ops++;
      if (ops > maxOps) return false;

      if (c === dim - 1 && path.length >= minLen && path.length <= maxLen) {
        return true;
      }
      if (path.length >= maxLen) return false;

      const remain = maxLen - path.length;
      if (dim - 1 - c > remain) return false;

      const candidates = [];
      for (let d = 0; d < 4; d++) {
        const nr = r + dirs[d][0];
        const nc = c + dirs[d][1];
        if (nr < 0 || nr >= dim || nc < 0 || nc >= dim || visited[nr][nc]) continue;
        if (nc === dim - 1 && path.length + 1 < minLen) continue;
        if (nc === 0 && path.length > 2) continue;

        let adjVisited = 0;
        for (let k = 0; k < 4; k++) {
          const ar = nr + dirs[k][0];
          const ac = nc + dirs[k][1];
          if (ar >= 0 && ar < dim && ac >= 0 && ac < dim && visited[ar][ac]) adjVisited++;
        }
        if (adjVisited > 1) continue;

        let weight = rand();
        if (preferTurns && prevDirIdx !== -1 && d !== prevDirIdx) weight += 0.35;
        if (!preferTurns && prevDirIdx !== -1 && d === prevDirIdx) weight += 0.35;
        if (d === 0 && path.length >= minLen - 2) weight += 0.4;
        candidates.push({ nr, nc, d, weight });
      }

      candidates.sort((a, b) => b.weight - a.weight);

      for (let i = 0; i < candidates.length; i++) {
        const { nr, nc, d } = candidates[i];
        visited[nr][nc] = true;
        path.push({ r: nr, c: nc });
        if (dfs(nr, nc, d)) return true;
        path.pop();
        visited[nr][nc] = false;
      }
      return false;
    };

    if (dfs(startR, 0, -1)) return path;
    return null;
  };

  const preferTurns = dim >= 7;
  for (let attempt = 0; attempt < 90; attempt++) {
    const res = tryWalk(preferTurns);
    if (res && toSig(res) !== excludeSignature) {
      return res;
    }
  }

  const fallback = [];
  let r = Math.floor(rand() * dim);
  let c = 0;
  fallback.push({ r, c });
  const stepDir = r < dim / 2 ? 1 : -1;
  while (c < dim - 1) {
    if (fallback.length < minLen - (dim - 1 - c) && r + stepDir >= 0 && r + stepDir < dim) {
      r += stepDir;
      fallback.push({ r, c });
    }
    c += 1;
    fallback.push({ r, c });
  }
  return fallback;
}

function PathMemoryMazeGame({ difficulty = 'medium', showSeconds = null, puzzleSeed = 0, onComplete, onProgress }) {
  const cfg = useMemo(() => {
    const base =
      difficulty === 'easy'
        ? { dim: 5, minLen: 7, maxLen: 9, defaultShowSec: 3.5 }
        : difficulty === 'hard'
        ? { dim: 9, minLen: 18, maxLen: 24, defaultShowSec: 2.5 }
        : { dim: 7, minLen: 12, maxLen: 15, defaultShowSec: 3.0 };
    const sec = Number(showSeconds) > 0 ? Number(showSeconds) : base.defaultShowSec;
    return {
      dim: base.dim,
      minLen: base.minLen,
      maxLen: base.maxLen,
      showMs: Math.max(500, Math.round(sec * 1000)),
    };
  }, [difficulty, showSeconds]);

  const [attemptNo, setAttemptNo] = useState(0);
  const [path, setPath] = useState(() =>
    generateSelfAvoidingPath(cfg.dim, cfg.minLen, cfg.maxLen, (Number(puzzleSeed) || 1) + 11)
  );
  const [phase, setPhase] = useState('memorize');
  const [revealedCount, setRevealedCount] = useState(0);
  const [memorizeTimeLeft, setMemorizeTimeLeft] = useState(cfg.showMs);
  const [stepIndex, setStepIndex] = useState(0);
  const [wrongCellKey, setWrongCellKey] = useState(null);
  const [shakeBoard, setShakeBoard] = useState(false);

  const timersRef = useRef([]);
  const countdownRef = useRef(null);
  const prevSigRef = useRef('');
  const onProgressRef = useRef(onProgress);
  const onCompleteRef = useRef(onComplete);
  useEffect(() => { onProgressRef.current = onProgress; }, [onProgress]);
  useEffect(() => { onCompleteRef.current = onComplete; }, [onComplete]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current = [];
    if (countdownRef.current) {
      clearInterval(countdownRef.current);
      countdownRef.current = null;
    }
  }, []);

  const startMemorizePhase = useCallback(
    (targetPath) => {
      clearTimers();
      setPhase('memorize');
      setStepIndex(0);
      setWrongCellKey(null);
      setShakeBoard(false);
      setRevealedCount(0);
      setMemorizeTimeLeft(cfg.showMs);
      onProgressRef.current?.(0);

      const revealSpan = Math.floor(cfg.showMs * 0.65);
      const stepDelay = Math.max(40, Math.floor(revealSpan / Math.max(1, targetPath.length)));

      targetPath.forEach((_, idx) => {
        const tid = setTimeout(() => {
          setRevealedCount(idx + 1);
          sfx.pathLight(idx);
        }, 120 + idx * stepDelay);
        timersRef.current.push(tid);
      });

      const startedAt = Date.now();
      countdownRef.current = setInterval(() => {
        const left = Math.max(0, cfg.showMs - (Date.now() - startedAt));
        setMemorizeTimeLeft(left);
        if (left <= 0 && countdownRef.current) {
          clearInterval(countdownRef.current);
          countdownRef.current = null;
        }
      }, 50);

      const endTid = setTimeout(() => {
        if (countdownRef.current) {
          clearInterval(countdownRef.current);
          countdownRef.current = null;
        }
        setMemorizeTimeLeft(0);
        setRevealedCount(0);
        setPhase('input');
      }, cfg.showMs);
      timersRef.current.push(endTid);
    },
    [cfg.showMs, clearTimers]
  );

  useEffect(() => {
    const fresh = generateSelfAvoidingPath(
      cfg.dim,
      cfg.minLen,
      cfg.maxLen,
      (Number(puzzleSeed) || 1) * 13 + cfg.dim * 7,
      prevSigRef.current
    );
    prevSigRef.current = fresh.map((p) => `${p.r},${p.c}`).join('|');
    setPath(fresh);
    setAttemptNo(0);
    startMemorizePhase(fresh);
    return () => clearTimers();
  }, [cfg.dim, cfg.minLen, cfg.maxLen, puzzleSeed, startMemorizePhase, clearTimers]);

  const pathOrderMap = useMemo(() => {
    const map = new Map();
    path.forEach((p, idx) => map.set(`${p.r}-${p.c}`, idx));
    return map;
  }, [path]);

  const startCell = path[0];
  const exitCell = path[path.length - 1];

  const handleCellClick = (r, c) => {
    if (phase !== 'input') return;

    const expected = path[stepIndex];
    if (expected && expected.r === r && expected.c === c) {
      const nextStep = stepIndex + 1;
      setStepIndex(nextStep);
      sfx.pathStep(stepIndex);

      const pct = Math.round((nextStep / path.length) * 100);
      onProgressRef.current?.(pct);

      if (nextStep >= path.length) {
        setPhase('won');
        sfx.win();
        onProgressRef.current?.(100);
        onCompleteRef.current?.();
      }
    } else {
      clearTimers();
      sfx.wrong();
      setPhase('error');
      setWrongCellKey(`${r}-${c}`);
      setShakeBoard(true);
      setStepIndex(0);
      onProgressRef.current?.(0);

      const nextAttempt = attemptNo + 1;
      setAttemptNo(nextAttempt);

      const t1 = setTimeout(() => setShakeBoard(false), 450);
      const t2 = setTimeout(() => {
        const nextPath = generateSelfAvoidingPath(
          cfg.dim,
          cfg.minLen,
          cfg.maxLen,
          (Number(puzzleSeed) || 1) + nextAttempt * 997 + Date.now(),
          prevSigRef.current
        );
        prevSigRef.current = nextPath.map((p) => `${p.r},${p.c}`).join('|');
        setPath(nextPath);
        startMemorizePhase(nextPath);
      }, 780);
      timersRef.current.push(t1, t2);
    }
  };

  const maxBoardWidth = cfg.dim === 5 ? 'max-w-[390px]' : cfg.dim === 7 ? 'max-w-[450px]' : 'max-w-[495px]';
  const memorizePct = Math.max(0, Math.min(100, (memorizeTimeLeft / cfg.showMs) * 100));

  return (
    <div className={`flex flex-col items-center w-full ${maxBoardWidth} mx-auto select-none`}>
      <style>{`
        @keyframes mazeShake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-6px); }
          40% { transform: translateX(6px); }
          60% { transform: translateX(-4px); }
          80% { transform: translateX(4px); }
        }
        .animate-maze-shake { animation: mazeShake 0.36s ease-in-out; }
      `}</style>

      <div className="flex flex-wrap items-center justify-between gap-2 w-full mb-2">
        <span className="text-xs font-black px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/35">
          Bước: {stepIndex} / {path.length}
        </span>
        <span className="text-xs font-bold px-3 py-1 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
          Lưới {cfg.dim}×{cfg.dim} • Thử lại: {attemptNo}
        </span>
      </div>

      <div
        className={`w-full mb-2.5 px-3 py-2 rounded-xl border transition-all duration-200 ${
          phase === 'memorize'
            ? 'bg-cyan-500/15 border-cyan-400/60 text-cyan-200'
            : phase === 'input'
            ? 'bg-emerald-500/15 border-emerald-400/60 text-emerald-300'
            : phase === 'error'
            ? 'bg-rose-500/20 border-rose-500 text-rose-300'
            : 'bg-amber-500/20 border-amber-400 text-amber-200'
        }`}
      >
        <div className="flex items-center justify-between gap-2 text-xs sm:text-sm font-black">
          <span>
            {phase === 'memorize' && '👀 ĐANG HIỆN ĐƯỜNG ĐI — GHI NHỚ NGAY!'}
            {phase === 'input' && '🏃 LƯỢT CỦA BẠN — BẤM THEO THỨ TỰ!'}
            {phase === 'error' && '❌ SAI ĐƯỜNG! ĐANG ĐỔI ĐỀ MỚI...'}
            {phase === 'won' && '🏆 ĐÃ CHẠM CỔNG EXIT — HOÀN THÀNH!'}
          </span>
          {phase === 'memorize' && (
            <span className="shrink-0 font-mono text-amber-300">
              {(memorizeTimeLeft / 1000).toFixed(1)}s
            </span>
          )}
        </div>
        {phase === 'memorize' && (
          <div className="w-full h-1.5 rounded-full bg-slate-900/90 mt-1.5 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-cyan-400 via-sky-300 to-amber-300 transition-[width] duration-75"
              style={{ width: `${memorizePct}%` }}
            />
          </div>
        )}
      </div>

      <div
        className={`grid w-full ${cfg.dim === 9 ? 'gap-1' : 'gap-1.5'} p-2.5 rounded-2xl bg-[#060d19] border-2 transition-colors duration-200 ${
          shakeBoard ? 'animate-maze-shake border-rose-500 shadow-[0_0_24px_rgba(239,68,68,0.65)]' : 'border-cyan-500/35'
        }`}
        style={{ gridTemplateColumns: `repeat(${cfg.dim}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: cfg.dim }).map((_, r) =>
          Array.from({ length: cfg.dim }).map((__, c) => {
            const key = `${r}-${c}`;
            const orderIdx = pathOrderMap.has(key) ? pathOrderMap.get(key) : -1;
            const isStart = startCell && startCell.r === r && startCell.c === c;
            const isExit = exitCell && exitCell.r === r && exitCell.c === c;
            const isMemorizeLit = phase === 'memorize' && orderIdx !== -1 && orderIdx < revealedCount;
            const isStepped = (phase === 'input' || phase === 'won') && orderIdx !== -1 && orderIdx < stepIndex;
            const isWrong = phase === 'error' && wrongCellKey === key;
            const locked = phase !== 'input';

            const labelSize = cfg.dim === 9 ? 'text-[8px]' : cfg.dim === 7 ? 'text-[9px]' : 'text-[10px]';

            return (
              <button
                key={key}
                type="button"
                disabled={locked}
                onClick={() => handleCellClick(r, c)}
                style={
                  isWrong
                    ? {
                        backgroundColor: '#ef4444',
                        borderColor: '#fecaca',
                        boxShadow: '0 0 20px #ef4444, inset 0 0 10px rgba(255,255,255,0.6)',
                      }
                    : isStepped
                    ? {
                        backgroundColor: '#10b981',
                        borderColor: '#a7f3d0',
                        boxShadow: '0 0 16px rgba(16,185,129,0.85), inset 0 0 8px rgba(255,255,255,0.45)',
                      }
                    : isMemorizeLit
                    ? {
                        backgroundColor: '#22d3ee',
                        borderColor: '#ffffff',
                        boxShadow: '0 0 18px rgba(34,211,238,0.9), inset 0 0 8px rgba(255,255,255,0.6)',
                      }
                    : undefined
                }
                className={`aspect-square rounded-lg border flex flex-col items-center justify-center font-black transition-all duration-150 ${
                  isWrong
                    ? 'scale-105 text-white z-10'
                    : isStepped
                    ? 'text-slate-950'
                    : isMemorizeLit
                    ? 'scale-[1.04] text-slate-950 z-10'
                    : isStart
                    ? 'bg-[#0b1930] border-cyan-400/75 text-cyan-300 hover:bg-slate-800/90'
                    : isExit
                    ? 'bg-[#0b1930] border-amber-400/75 text-amber-300 hover:bg-slate-800/90'
                    : 'bg-[#0a1426] border-slate-800 text-slate-600 hover:border-cyan-500/40'
                } ${locked ? 'cursor-not-allowed' : 'cursor-pointer active:scale-90'}`}
              >
                {isStart ? (
                  <span className={`${labelSize} leading-none tracking-tight`}>START</span>
                ) : isExit ? (
                  <span className={`${labelSize} leading-none tracking-tight`}>EXIT</span>
                ) : isMemorizeLit ? (
                  <span className={`${labelSize} leading-none opacity-85`}>{orderIdx + 1}</span>
                ) : isStepped ? (
                  <span className={`${labelSize} leading-none`}>✓</span>
                ) : null}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}

// ============================================================================
// 10B. TRÒ 7: GIẢI MÃ CA DAO TỤC NGỮ & THƠ VIỆT (PROVERB & POETRY SCRAMBLE)
// ============================================================================
const PROVERB_BANK = {
  easy: [
    { text: 'Ăn quả nhớ kẻ trồng cây', source: 'Tục ngữ Việt Nam' },
    { text: 'Có công mài sắt có ngày nên kim', source: 'Tục ngữ Việt Nam' },
    { text: 'Uống nước nhớ nguồn', source: 'Tục ngữ Việt Nam' },
    { text: 'Lá lành đùm lá rách', source: 'Tục ngữ Việt Nam' },
    { text: 'Ở hiền gặp lành', source: 'Tục ngữ Việt Nam' },
    { text: 'Tốt gỗ hơn tốt nước sơn', source: 'Tục ngữ Việt Nam' },
    { text: 'Tiên học lễ hậu học văn', source: 'Tục ngữ Việt Nam' },
    { text: 'Không thầy đố mày làm nên', source: 'Tục ngữ Việt Nam' },
    { text: 'Một cây làm chẳng nên non', source: 'Ca dao Việt Nam' },
    { text: 'Đói cho sạch rách cho thơm', source: 'Tục ngữ Việt Nam' },
    { text: 'Thương người như thể thương thân', source: 'Tục ngữ Việt Nam' },
    { text: 'Lời nói chẳng mất tiền mua', source: 'Ca dao Việt Nam' },
    { text: 'Học ăn học nói học gói học mở', source: 'Tục ngữ Việt Nam' },
    { text: 'Gần mực thì đen gần đèn thì sáng', source: 'Tục ngữ Việt Nam' },
    { text: 'Đi một ngày đàng học một sàng khôn', source: 'Tục ngữ Việt Nam' },
    { text: 'Chớ thấy sóng cả mà ngã tay chèo', source: 'Tục ngữ Việt Nam' },
    { text: 'Một con ngựa đau cả tàu bỏ cỏ', source: 'Tục ngữ Việt Nam' },
    { text: 'Ăn trông nồi ngồi trông hướng', source: 'Tục ngữ Việt Nam' },
    { text: 'Thất bại là mẹ thành công', source: 'Tục ngữ Việt Nam' },
    { text: 'Cần cù bù thông minh', source: 'Tục ngữ Việt Nam' },
    { text: 'Đoàn kết là sức mạnh', source: 'Tục ngữ Việt Nam' },
    { text: 'Giấy rách phải giữ lấy lề', source: 'Tục ngữ Việt Nam' },
    { text: 'Tích tiểu thành đại', source: 'Thành ngữ Việt Nam' },
    { text: 'Nhanh như chớp', source: 'Thành ngữ Việt Nam' },
  ],
  medium: [
    { text: 'Bầu ơi thương lấy bí cùng', source: 'Ca dao Việt Nam' },
    { text: 'Trong đầm gì đẹp bằng sen', source: 'Ca dao Việt Nam' },
    { text: 'Gần bùn mà chẳng hôi tanh mùi bùn', source: 'Ca dao Việt Nam' },
    { text: 'Công cha như núi Thái Sơn', source: 'Ca dao Việt Nam' },
    { text: 'Nhiễu điều phủ lấy giá gương', source: 'Ca dao Việt Nam' },
    { text: 'Anh em như thể tay chân', source: 'Ca dao Việt Nam' },
    { text: 'Thân em vừa trắng lại vừa tròn', source: 'Trích "Bánh trôi nước" – Hồ Xuân Hương' },
    { text: 'Trăm năm trong cõi người ta', source: 'Trích "Truyện Kiều" – Nguyễn Du' },
    { text: 'Cỏ non xanh tận chân trời', source: 'Trích "Truyện Kiều" – Nguyễn Du' },
    { text: 'Quê hương là chùm khế ngọt', source: 'Trích "Quê hương" – Đỗ Trung Quân' },
    { text: 'Tháp Mười đẹp nhất bông sen', source: 'Trích thơ Bảo Định Giang' },
    { text: 'Đêm nay Bác không ngủ', source: 'Trích "Đêm nay Bác không ngủ" – Minh Huệ' },
    { text: 'Sông núi nước Nam vua Nam ở', source: 'Trích "Nam quốc sơn hà" – Lý Thường Kiệt' },
    { text: 'Bước tới Đèo Ngang bóng xế tà', source: 'Trích "Qua Đèo Ngang" – Bà Huyện Thanh Quan' },
    { text: 'Mặt trời xuống biển như hòn lửa', source: 'Trích "Đoàn thuyền đánh cá" – Huy Cận' },
    { text: 'Đoàn thuyền đánh cá lại ra khơi', source: 'Trích "Đoàn thuyền đánh cá" – Huy Cận' },
    { text: 'Dù ai đi ngược về xuôi', source: 'Ca dao Việt Nam' },
    { text: 'Gió đưa cành trúc la đà', source: 'Ca dao Việt Nam' },
    { text: 'Cá không ăn muối cá ươn', source: 'Ca dao Việt Nam' },
    { text: 'Cày đồng đang buổi ban trưa', source: 'Ca dao Việt Nam' },
    { text: 'Ai ơi bưng bát cơm đầy', source: 'Ca dao Việt Nam' },
    { text: 'Uống nước nhớ kẻ đào giếng', source: 'Tục ngữ Việt Nam' },
    { text: 'Sông Mã xa rồi Tây Tiến ơi', source: 'Trích "Tây Tiến" – Quang Dũng' },
    { text: 'Rừng xanh hoa chuối đỏ tươi', source: 'Trích "Việt Bắc" – Tố Hữu' },
  ],
  hard: [
    { text: 'Trăm năm trong cõi người ta, chữ tài chữ mệnh khéo là ghét nhau', source: 'Trích "Truyện Kiều" – Nguyễn Du' },
    { text: 'Công cha như núi Thái Sơn, nghĩa mẹ như nước trong nguồn chảy ra', source: 'Ca dao Việt Nam' },
    { text: 'Sông núi nước Nam vua Nam ở, rành rành định phận ở sách trời', source: 'Trích "Nam quốc sơn hà" – Lý Thường Kiệt' },
    { text: 'Bước tới Đèo Ngang bóng xế tà, cỏ cây chen đá lá chen hoa', source: 'Trích "Qua Đèo Ngang" – Bà Huyện Thanh Quan' },
    { text: 'Trải qua một cuộc bể dâu, những điều trông thấy mà đau đớn lòng', source: 'Trích "Truyện Kiều" – Nguyễn Du' },
    { text: 'Buồn trông cửa bể chiều hôm, thuyền ai thấp thoáng cánh buồm xa xa', source: 'Trích "Truyện Kiều" – Nguyễn Du' },
    { text: 'Sóng gợn tràng giang buồn điệp điệp, con thuyền xuôi mái nước song song', source: 'Trích "Tràng giang" – Huy Cận' },
    { text: 'Rất đẹp hình anh lúc nắng chiều, bóng dài lên đỉnh dốc cheo leo', source: 'Trích "Lên Tây Bắc" – Tố Hữu' },
    { text: 'Quê hương anh nước mặn đồng chua, làng tôi nghèo đất cày lên sỏi đá', source: 'Trích "Đồng chí" – Chính Hữu' },
    { text: 'Đêm khuya văng vẳng trống canh dồn, trơ cái hồng nhan với nước non', source: 'Trích "Tự tình II" – Hồ Xuân Hương' },
    { text: 'Ao thu lạnh lẽo nước trong veo, một chiếc thuyền câu bé tẻo teo', source: 'Trích "Câu cá mùa thu" – Nguyễn Khuyến' },
    { text: 'Ta dại ta tìm nơi vắng vẻ, người khôn người đến chốn lao xao', source: 'Trích "Nhàn" – Nguyễn Bỉnh Khiêm' },
    { text: 'Dốc lên khúc khuỷu dốc thăm thẳm, heo hút cồn mây súng ngửi trời', source: 'Trích "Tây Tiến" – Quang Dũng' },
    { text: 'Ngoài thềm rơi chiếc lá đa, tiếng rơi rất mỏng như là rơi nghiêng', source: 'Trích "Đêm Côn Sơn" – Trần Đăng Khoa' },
    { text: 'Mặt trời xuống biển như hòn lửa, sóng đã cài then đêm sập cửa', source: 'Trích "Đoàn thuyền đánh cá" – Huy Cận' },
    { text: 'Đường vô xứ Nghệ quanh quanh, non xanh nước biếc như tranh họa đồ', source: 'Ca dao Việt Nam' },
    { text: 'Gió đưa cành trúc la đà, tiếng chuông Trấn Vũ canh gà Thọ Xương', source: 'Ca dao Việt Nam' },
    { text: 'Thiện căn ở tại lòng ta, chữ tâm kia mới bằng ba chữ tài', source: 'Trích "Truyện Kiều" – Nguyễn Du' },
    { text: 'Bây giờ mận mới hỏi đào, vườn hồng đã có ai vào hay chưa', source: 'Ca dao Việt Nam' },
    { text: 'Người lên ngựa kẻ chia bào, rừng phong thu đã nhuốm màu quan san', source: 'Trích "Truyện Kiều" – Nguyễn Du' },
    { text: 'Hôm nay trời nhẹ lên cao, tôi buồn không hiểu vì sao tôi buồn', source: 'Trích "Chiều" – Xuân Diệu' },
    { text: 'Gió theo lối gió mây đường mây, dòng nước buồn thiu hoa bắp lay', source: 'Trích "Đây thôn Vĩ Dạ" – Hàn Mặc Tử' },
    { text: 'Dữ dội và dịu êm, ồn ào và lặng lẽ, sông không hiểu nổi mình, sóng tìm ra tận bể', source: 'Trích bài thơ "Sóng" – Xuân Quỳnh' },
    { text: 'Đứng bên ni đồng ngó bên tê đồng mênh mông bát ngát', source: 'Ca dao Việt Nam' },
  ],
};

const PROVERB_MEDIUM_FINALE = {
  poems: [
    { text: 'Không có việc gì khó, chỉ sợ lòng không bền', source: 'Trích "Khuyên thanh niên" – Hồ Chí Minh' },
    { text: 'Quê hương là chùm khế ngọt, cho con trèo hái mỗi ngày', source: 'Trích "Quê hương" – Đỗ Trung Quân' },
    { text: 'Tháp Mười đẹp nhất bông sen, Việt Nam đẹp nhất có tên Bác Hồ', source: 'Trích thơ Bảo Định Giang' },
    { text: 'Trong đầm gì đẹp bằng sen, lá xanh bông trắng lại chen nhị vàng', source: 'Ca dao Việt Nam' },
    { text: 'Dù ai đi ngược về xuôi, nhớ ngày giỗ Tổ mùng mười tháng ba', source: 'Ca dao Việt Nam' },
    { text: 'Cày đồng đang buổi ban trưa, mồ hôi thánh thót như mưa ruộng cày', source: 'Ca dao Việt Nam' },
    { text: 'Bầu ơi thương lấy bí cùng, tuy rằng khác giống nhưng chung một giàn', source: 'Ca dao Việt Nam' },
    { text: 'Người ngắm trăng soi ngoài cửa sổ, trăng nhòm khe cửa ngắm nhà thơ', source: 'Trích "Ngắm trăng" – Hồ Chí Minh' },
    { text: 'Thân em vừa trắng lại vừa tròn, bảy nổi ba chìm với nước non', source: 'Trích "Bánh trôi nước" – Hồ Xuân Hương' },
    { text: 'Cỏ non xanh tận chân trời, cành lê trắng điểm một vài bông hoa', source: 'Trích "Truyện Kiều" – Nguyễn Du' },
  ],
  proverbs: [
    { text: 'Một cây làm chẳng nên non, ba cây chụm lại nên hòn núi cao', source: 'Ca dao Việt Nam' },
    { text: 'Lời nói chẳng mất tiền mua, lựa lời mà nói cho vừa lòng nhau', source: 'Ca dao Việt Nam' },
    { text: 'Chớ thấy sóng cả mà ngã tay chèo', source: 'Tục ngữ Việt Nam' },
    { text: 'Đi một ngày đàng học một sàng khôn', source: 'Tục ngữ Việt Nam' },
    { text: 'Kiến tha lâu cũng có ngày đầy tổ', source: 'Tục ngữ Việt Nam' },
    { text: 'Nước chảy đá mòn, có chí thì nên', source: 'Tục ngữ Việt Nam' },
    { text: 'Thua keo này ta bày keo khác', source: 'Tục ngữ Việt Nam' },
    { text: 'Cái khó ló cái khôn, gian nan rèn chí lớn', source: 'Tục ngữ Việt Nam' },
    { text: 'Ăn cỗ đi trước, lội nước theo sau', source: 'Tục ngữ Việt Nam' },
    { text: 'Biết người biết ta, trăm trận trăm thắng', source: 'Thành ngữ – Binh pháp' },
    { text: 'Uống nước nhớ nguồn, ăn quả nhớ kẻ trồng cây', source: 'Tục ngữ Việt Nam' },
    { text: 'Chim có tổ người có tông, như cây có cội như sông có nguồn', source: 'Ca dao Việt Nam' },
  ],
};

function hashSeedString(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h || 1;
}

function seededShuffleArray(arr, seedVal) {
  const copy = [...arr];
  let s = (Math.abs(Number(seedVal) || 1) * 2654435761) >>> 0;
  for (let i = copy.length - 1; i > 0; i--) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = Math.floor((s / 4294967296) * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function extractCleanWords(text) {
  return String(text || '')
    .replace(/[.,!?;:"'“”‘’()[\]—–-]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function normalizeVietnameseSentence(text) {
  return extractCleanWords(text)
    .join(' ')
    .toLowerCase()
    .normalize('NFC');
}

function ProverbScrambleGame({
  difficulty = 'easy',
  questionCount = null,
  puzzleSeed = 0,
  playerId = 'guest',
  timeLeft = 0,
  onComplete,
  onProgress,
}) {
  const bank = PROVERB_BANK[difficulty] || PROVERB_BANK.easy;
  const defaultCount = difficulty === 'easy' ? 5 : difficulty === 'medium' ? 7 : 10;
  const targetCount = Math.max(
    1,
    Math.min(bank.length, Number(questionCount) > 0 ? Math.floor(Number(questionCount)) : defaultCount)
  );

  const shuffledBank = useMemo(() => {
    const roomShuffled = seededShuffleArray(bank, (Number(puzzleSeed) || 1) * 31 + targetCount);
    const playerOrderSeed = hashSeedString(`${playerId}-${puzzleSeed}-${difficulty}`);
    return seededShuffleArray(roomShuffled, playerOrderSeed).map((item, idx) => ({
      ...item,
      qid: `${difficulty}-${idx}`,
      wordCount: extractCleanWords(item.text).length,
      isFinale: false,
    }));
  }, [bank, difficulty, puzzleSeed, playerId, targetCount]);

  const mediumFinaleConfig = useMemo(() => {
    if (difficulty !== 'medium') {
      return { count: 0, type: null, pool: [] };
    }
    const modeHash = hashSeedString(`${playerId}-${puzzleSeed}-medium-finale`);
    const useTwoProverbs = targetCount >= 3 && modeHash % 2 === 1;
    const type = useTwoProverbs ? 'proverbs' : 'poems';
    const count = useTwoProverbs ? 2 : 1;
    const rawPool = PROVERB_MEDIUM_FINALE[type];
    const mixed = seededShuffleArray(rawPool, modeHash + 97).map((item, idx) => ({
      ...item,
      qid: `medium-finale-${type}-${idx}`,
      wordCount: extractCleanWords(item.text).length,
      isFinale: true,
    }));
    return { count, type, pool: mixed };
  }, [difficulty, playerId, puzzleSeed, targetCount]);

  const initialQuestion = useMemo(() => {
    const isFirstFinale = mediumFinaleConfig.count > 0 && targetCount <= mediumFinaleConfig.count;
    return isFirstFinale ? mediumFinaleConfig.pool[0] || shuffledBank[0] || null : shuffledBank[0] || null;
  }, [mediumFinaleConfig, shuffledBank, targetCount]);

  const [currentQ, setCurrentQ] = useState(() => initialQuestion);
  const [solvedCount, setSolvedCount] = useState(0);
  const [skippedCount, setSkippedCount] = useState(0);
  const [inputValue, setInputValue] = useState('');
  const [reshuffleCount, setReshuffleCount] = useState(0);
  const [status, setStatus] = useState('idle');
  const [shakeErr, setShakeErr] = useState(false);

  const solvedIdsRef = useRef(new Set());
  const usedIdsRef = useRef(new Set());
  const inputRef = useRef(null);
  const timerRef = useRef(null);
  const onProgressRef = useRef(onProgress);
  const onCompleteRef = useRef(onComplete);
  useEffect(() => { onProgressRef.current = onProgress; }, [onProgress]);
  useEffect(() => { onCompleteRef.current = onComplete; }, [onComplete]);

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    solvedIdsRef.current = new Set();
    usedIdsRef.current = new Set(initialQuestion ? [initialQuestion.qid] : []);
    setCurrentQ(initialQuestion);
    setSolvedCount(0);
    setSkippedCount(0);
    setInputValue('');
    setReshuffleCount(0);
    setStatus('idle');
    setShakeErr(false);
    onProgressRef.current?.(0);
  }, [initialQuestion]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const pickNextQuestion = useCallback(
    (matchLengthOf = null, nextSolvedIndex = solvedCount) => {
      const shouldUseFinale =
        mediumFinaleConfig.count > 0 &&
        nextSolvedIndex >= targetCount - mediumFinaleConfig.count;
      const activePool = shouldUseFinale ? mediumFinaleConfig.pool : shuffledBank;

      let candidates = activePool.filter((q) => !usedIdsRef.current.has(q.qid));
      if (candidates.length === 0) {
        candidates = activePool.filter(
          (q) => !solvedIdsRef.current.has(q.qid) && q.qid !== currentQ?.qid
        );
        usedIdsRef.current = new Set([...solvedIdsRef.current]);
      }
      if (candidates.length === 0) return null;

      let chosen = candidates[0];
      if (matchLengthOf !== null) {
        const sortedByLen = [...candidates].sort(
          (a, b) => Math.abs(a.wordCount - matchLengthOf) - Math.abs(b.wordCount - matchLengthOf)
        );
        const topPool = sortedByLen.slice(0, Math.min(3, sortedByLen.length));
        chosen = topPool[Math.floor(Math.random() * topPool.length)];
      }
      usedIdsRef.current.add(chosen.qid);
      return chosen;
    },
    [shuffledBank, mediumFinaleConfig, targetCount, solvedCount, currentQ?.qid]
  );

  const scrambledChips = useMemo(() => {
    if (!currentQ) return [];
    const rawWords = extractCleanWords(currentQ.text);
    const chipSeed = hashSeedString(
      `${playerId}-${puzzleSeed}-${currentQ.qid}-${reshuffleCount}-${currentQ.text}`
    );
    let mixed = seededShuffleArray(
      rawWords.map((w, idx) => ({ id: `${currentQ.qid}-${idx}`, word: w, lower: w.toLowerCase() })),
      chipSeed
    );
    if (mixed.length > 1 && mixed.every((item, i) => item.word === rawWords[i])) {
      mixed = [...mixed.slice(1), mixed[0]];
    }
    return mixed;
  }, [currentQ, playerId, puzzleSeed, reshuffleCount]);

  const matchedChipIds = useMemo(() => {
    const typedWords = normalizeVietnameseSentence(inputValue).split(' ').filter(Boolean);
    const counts = new Map();
    typedWords.forEach((w) => counts.set(w, (counts.get(w) || 0) + 1));

    const matched = new Set();
    scrambledChips.forEach((chip) => {
      const remain = counts.get(chip.lower) || 0;
      if (remain > 0) {
        matched.add(chip.id);
        counts.set(chip.lower, remain - 1);
      }
    });
    return matched;
  }, [inputValue, scrambledChips]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!currentQ || status === 'correct' || status === 'done') return;

    const userNorm = normalizeVietnameseSentence(inputValue);
    const targetNorm = normalizeVietnameseSentence(currentQ.text);

    if (userNorm && userNorm === targetNorm) {
      sfx.match();
      setStatus('correct');
      setShakeErr(false);
      solvedIdsRef.current.add(currentQ.qid);

      const nextSolved = solvedCount + 1;
      setSolvedCount(nextSolved);
      const pct = Math.round((nextSolved / targetCount) * 100);
      onProgressRef.current?.(pct);

      timerRef.current = setTimeout(() => {
        if (nextSolved >= targetCount) {
          setStatus('done');
          sfx.win();
          onProgressRef.current?.(100);
          onCompleteRef.current?.();
        } else {
          const nextQ = pickNextQuestion(null, nextSolved);
          if (nextQ) setCurrentQ(nextQ);
          setInputValue('');
          setReshuffleCount(0);
          setStatus('idle');
          setTimeout(() => inputRef.current?.focus(), 30);
        }
      }, 1500);
    } else {
      sfx.wrong();
      setStatus('wrong');
      setShakeErr(false);
      requestAnimationFrame(() => setShakeErr(true));
      inputRef.current?.focus();
    }
  };

  const handleSkipQuestion = () => {
    if (!currentQ || status === 'correct' || status === 'done') return;
    sfx.shuffleBoard();
    const nextQ = pickNextQuestion(currentQ.wordCount, solvedCount);
    if (nextQ) {
      setCurrentQ(nextQ);
      setSkippedCount((c) => c + 1);
      setInputValue('');
      setReshuffleCount(0);
      setStatus('idle');
      setShakeErr(false);
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  };

  const handleReshuffleChips = () => {
    if (status === 'correct' || status === 'done') return;
    sfx.shuffleBoard();
    setReshuffleCount((c) => c + 1);
  };

  const handleClearInput = () => {
    if (status === 'correct' || status === 'done') return;
    setInputValue('');
    if (status === 'wrong') setStatus('idle');
    inputRef.current?.focus();
  };

  return (
    <div className="flex flex-col items-center justify-between w-full max-w-2xl h-full max-h-[540px] mx-auto py-1 select-none">
      <style>{`
        @keyframes proverbShake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-7px); }
          40% { transform: translateX(7px); }
          60% { transform: translateX(-5px); }
          80% { transform: translateX(5px); }
        }
        .animate-proverb-shake { animation: proverbShake 0.36s ease-in-out; }
      `}</style>

      <div className="w-full flex flex-wrap items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-black px-3 py-1 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/35">
            📜 Câu: {Math.min(solvedCount + 1, targetCount)} / {targetCount}
          </span>
          {currentQ?.isFinale && (
            <span className="text-[11px] font-black px-2.5 py-1 rounded-full bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-400/40">
              🔥 Câu Về Đích
            </span>
          )}
          {skippedCount > 0 && (
            <span className="hidden sm:inline-block text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
              Đã đổi: {skippedCount}
            </span>
          )}
        </div>

        <div
          className={`flex items-center gap-1.5 px-3.5 py-1 rounded-full border font-black text-base tracking-wider ${
            timeLeft <= 15
              ? 'bg-rose-500/20 border-rose-400 text-rose-300 animate-pulse'
              : 'bg-[#060d1c] border-cyan-400/50 text-amber-300 shadow-[0_0_12px_rgba(34,211,238,0.2)]'
          }`}
        >
          <ClockIcon className="w-4 h-4" />
          {formatSeconds(timeLeft)}
        </div>

        <button
          type="button"
          onClick={handleReshuffleChips}
          disabled={status === 'correct' || status === 'done'}
          className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-cyan-300 text-xs font-bold border border-slate-700 transition-colors"
        >
          <ShuffleIcon className="w-3.5 h-3.5" /> Đảo lại thẻ từ
        </button>
      </div>

      <div
        className={`w-full flex-1 min-h-0 flex flex-col items-center justify-center rounded-2xl p-4 sm:p-5 bg-[#060d19] border-2 transition-all duration-200 overflow-y-auto ${
          status === 'correct'
            ? 'border-emerald-400 shadow-[0_0_26px_rgba(16,185,129,0.45)] bg-emerald-950/20'
            : status === 'wrong'
            ? 'border-rose-500/70'
            : 'border-cyan-500/30'
        }`}
      >
        <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400 mb-3">
          {status === 'correct'
            ? '✨ CHÍNH XÁC TUYỆT ĐỐI!'
            : 'Sắp xếp & gõ lại câu ca dao / tục ngữ / thơ hoàn chỉnh:'}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5">
          {scrambledChips.map((chip) => {
            const isLit = status === 'correct' || matchedChipIds.has(chip.id);
            return (
              <span
                key={chip.id}
                className={`px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl font-extrabold text-sm sm:text-base border transition-all duration-150 ${
                  status === 'correct'
                    ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200 shadow-[0_0_12px_rgba(16,185,129,0.55)] scale-105'
                    : isLit
                    ? 'bg-cyan-500/25 border-cyan-300 text-cyan-100 shadow-[0_0_12px_rgba(34,211,238,0.45)] -translate-y-0.5'
                    : 'bg-[#0e1b33] border-slate-700 text-slate-100'
                }`}
              >
                {chip.word}
              </span>
            );
          })}
        </div>

        {status === 'correct' && currentQ && (
          <div className="mt-4 w-full max-w-xl px-4 py-3 rounded-xl bg-gradient-to-r from-emerald-500/20 via-teal-500/15 to-amber-500/20 border border-amber-400/50 text-center shadow-[0_0_20px_rgba(251,191,36,0.2)]">
            <div className="text-sm sm:text-base font-black text-emerald-300">
              “{currentQ.text}”
            </div>
            <div className="text-xs sm:text-sm font-bold text-amber-300 mt-1">
              — {currentQ.source}
            </div>
          </div>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        onKeyDown={(e) => e.stopPropagation()}
        className={`w-full mt-3 ${shakeErr ? 'animate-proverb-shake' : ''}`}
      >
        <div className="flex items-center justify-between mb-1.5 px-1 min-h-[18px]">
          {status === 'wrong' ? (
            <span className="text-xs font-black text-rose-400">
              ❌ Chưa chính xác! Hãy kiểm tra lại thứ tự từ hoặc dấu câu.
            </span>
          ) : (
            <span className="text-[11px] font-semibold text-slate-400">
              Đã khớp {matchedChipIds.size}/{scrambledChips.length} tiếng • Nhấn Enter để gửi nhanh
            </span>
          )}
        </div>

        <input
          ref={inputRef}
          type="text"
          autoFocus
          disabled={status === 'correct' || status === 'done'}
          value={inputValue}
          onChange={(e) => {
            setInputValue(e.target.value);
            if (status === 'wrong') setStatus('idle');
          }}
          onKeyDown={(e) => e.stopPropagation()}
          placeholder="Gõ câu trả lời hoàn chỉnh tại đây..."
          className={`w-full px-4 py-2.5 mb-2 rounded-xl font-bold text-sm sm:text-base text-white placeholder:text-slate-500 focus:outline-none border-2 transition-all ${
            status === 'correct'
              ? 'bg-emerald-950/50 border-emerald-400 shadow-[0_0_18px_rgba(16,185,129,0.5)]'
              : status === 'wrong'
              ? 'bg-rose-950/40 border-rose-500 shadow-[0_0_18px_rgba(239,68,68,0.45)]'
              : 'bg-[#071020] border-slate-700 focus:border-cyan-400'
          }`}
        />

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
          <button
            type="submit"
            disabled={status === 'correct' || status === 'done' || !inputValue.trim()}
            className="flex-1 py-2.5 px-5 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 hover:brightness-110 active:scale-95 disabled:opacity-45 text-slate-950 font-black text-sm shadow-[0_0_18px_rgba(34,211,238,0.35)] transition-all"
          >
            Submit ↵
          </button>

          <button
            type="button"
            onClick={handleSkipQuestion}
            disabled={status === 'correct' || status === 'done'}
            className="py-2.5 px-4 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 active:scale-95 disabled:opacity-45 text-amber-300 font-black text-sm border border-amber-400/50 transition-all shrink-0"
          >
            Bỏ qua / Đổi câu ↻
          </button>

          <button
            type="button"
            onClick={handleClearInput}
            disabled={!inputValue || status === 'correct' || status === 'done'}
            className="py-2.5 px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 font-bold text-sm border border-slate-700 transition-all shrink-0"
          >
            Xóa
          </button>
        </div>
      </form>
    </div>
  );
}

// ============================================================================
// 10C. TRÒ 8: TÌM KẺ LẠC LOÀI (ODD ONE OUT - ICON & COLOR SHADE ODDITY)
// ============================================================================
const ODD_ICON_PAIRS = {
  easy: [
    ['🍎', '🍅'], ['🐶', '🐱'], ['⭐', '🌙'], ['🔒', '🔓'], ['😀', '😎'],
    ['🚗', '🚕'], ['⚽', '🏀'], ['🌸', '🌻'], ['🔥', '💧'], ['💎', '🪙'],
    ['🍇', '🍒'], ['👑', '🎩'], ['🚀', '✈️'], ['🐢', '🐸'],
  ],
  medium: [
    ['😀', '😃'], ['🐶', '🐺'], ['🍎', '🍅'], ['🔒', '🔓'], ['⭐', '🌟'],
    ['🍊', '🍋'], ['🐱', '🐯'], ['😀', '😄'], ['🔵', '🟣'], ['🍀', '☘️'],
    ['🌕', '🌝'], ['🍪', '🍩'], ['🔔', '🔕'], ['❤️', '🩷'], ['📦', '📫'],
    ['🦊', '🦝'], ['🧁', '🍰'], ['🍓', '🍒'],
  ],
  hard: [
    ['😀', '😃'], ['😄', '😁'], ['🙂', '🙃'], ['🐶', '🐺'], ['🔒', '🔓'],
    ['⭐', '🌟'], ['🕐', '🕑'], ['🕒', '🕓'], ['🍀', '☘️'], ['🌕', '🌖'],
    ['🔵', '🔷'], ['🟢', '🟩'], ['🧡', '💛'], ['🔔', '🔕'], ['👁️', '👀'],
    ['😊', '☺️'], ['😐', '😑'], ['😣', '😖'], ['🥺', '🥹'], ['🍎', '🍅'],
    ['🐱', '🦁'], ['🟣', '🟪'],
  ],
};

function generateOddOneOutStages(difficulty, puzzleSeed) {
  const cfg =
    difficulty === 'easy'
      ? { dim: 4, totalStages: 10, baseLightDiff: 18, minLightDiff: 14 }
      : difficulty === 'hard'
      ? { dim: 8, totalStages: 20, baseLightDiff: 7, minLightDiff: 5 }
      : { dim: 6, totalStages: 15, baseLightDiff: 11, minLightDiff: 8.5 };

  let s = (Math.abs(Number(puzzleSeed) || 13579) * 2654435761 + cfg.dim * 97) >>> 0;
  const rand = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };

  const iconPool = seededShuffleArray(ODD_ICON_PAIRS[difficulty] || ODD_ICON_PAIRS.easy, s + 31);
  const totalCells = cfg.dim * cfg.dim;
  const stages = [];
  let iconCursor = 0;

  for (let i = 0; i < cfg.totalStages; i++) {
    const isColorStage = (i + (s % 2)) % 2 === 1;
    const oddIndex = Math.floor(rand() * totalCells);

    if (isColorStage) {
      const hue = Math.floor(rand() * 360);
      const sat = 65 + Math.floor(rand() * 22);
      const baseLight = 42 + Math.floor(rand() * 16);
      const progressRatio = cfg.totalStages > 1 ? i / (cfg.totalStages - 1) : 0;
      const deltaL = Number(
        (cfg.baseLightDiff - progressRatio * (cfg.baseLightDiff - cfg.minLightDiff)).toFixed(1)
      );
      const sign = rand() < 0.5 ? 1 : -1;
      const oddLight = Math.max(18, Math.min(82, baseLight + sign * deltaL));
      const hueShift = difficulty === 'easy' ? 6 : difficulty === 'medium' ? 3 : 1.5;
      const oddHue = (hue + sign * hueShift + 360) % 360;
      const roundedShape = rand() < 0.45 ? 'rounded-full' : 'rounded-xl';

      stages.push({
        stageNo: i + 1,
        type: 'color',
        dim: cfg.dim,
        oddIndex,
        baseColor: `hsl(${hue}, ${sat}%, ${baseLight}%)`,
        oddColor: `hsl(${oddHue}, ${sat}%, ${oddLight}%)`,
        shapeClass: roundedShape,
      });
    } else {
      const pair = iconPool[iconCursor % iconPool.length];
      iconCursor++;
      const swap = rand() < 0.5;
      stages.push({
        stageNo: i + 1,
        type: 'icon',
        dim: cfg.dim,
        oddIndex,
        baseIcon: swap ? pair[1] : pair[0],
        oddIcon: swap ? pair[0] : pair[1],
      });
    }
  }

  return { cfg, stages };
}

function OddOneOutGame({ difficulty = 'easy', puzzleSeed = 0, timeLeft = 0, onComplete, onProgress }) {
  const { cfg, stages } = useMemo(
    () => generateOddOneOutStages(difficulty, puzzleSeed),
    [difficulty, puzzleSeed]
  );

  const [stageIdx, setStageIdx] = useState(0);
  const [correctCell, setCorrectCell] = useState(null);
  const [wrongCell, setWrongCell] = useState(null);
  const [lockedUntil, setLockedUntil] = useState(false);
  const [shakeBoard, setShakeBoard] = useState(false);
  const [penaltyCount, setPenaltyCount] = useState(0);
  const [solved, setSolved] = useState(false);

  const timerRef = useRef(null);
  const penaltyCountRef = useRef(0);
  const onProgressRef = useRef(onProgress);
  const onCompleteRef = useRef(onComplete);
  useEffect(() => { onProgressRef.current = onProgress; }, [onProgress]);
  useEffect(() => { onCompleteRef.current = onComplete; }, [onComplete]);

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setStageIdx(0);
    setCorrectCell(null);
    setWrongCell(null);
    setLockedUntil(false);
    setShakeBoard(false);
    setPenaltyCount(0);
    penaltyCountRef.current = 0;
    setSolved(false);
    onProgressRef.current?.(0);
  }, [difficulty, puzzleSeed]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const currentStage = stages[Math.min(stageIdx, stages.length - 1)];
  const totalCells = cfg.dim * cfg.dim;

  const handleCellClick = (idx) => {
    if (solved || lockedUntil || correctCell !== null || !currentStage) return;

    if (idx === currentStage.oddIndex) {
      sfx.oddPop(stageIdx);
      setCorrectCell(idx);
      const nextCompleted = stageIdx + 1;
      const pct = Math.round((nextCompleted / cfg.totalStages) * 100);
      onProgressRef.current?.(pct);

      timerRef.current = setTimeout(() => {
        setCorrectCell(null);
        if (nextCompleted >= cfg.totalStages) {
          setSolved(true);
          sfx.win();
          onProgressRef.current?.(100);
          onCompleteRef.current?.(penaltyCountRef.current * 2);
        } else {
          setStageIdx(nextCompleted);
        }
      }, 120);
    } else {
      sfx.wrong();
      setWrongCell(idx);
      setLockedUntil(true);
      setShakeBoard(false);
      requestAnimationFrame(() => setShakeBoard(true));
      penaltyCountRef.current += 1;
      setPenaltyCount(penaltyCountRef.current);

      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        setWrongCell(null);
        setLockedUntil(false);
        setShakeBoard(false);
      }, 600);
    }
  };

  const maxBoardWidth =
    cfg.dim === 4 ? 'max-w-[380px]' : cfg.dim === 6 ? 'max-w-[440px]' : 'max-w-[490px]';
  const iconSizeCls =
    cfg.dim === 4
      ? 'text-3xl sm:text-4xl'
      : cfg.dim === 6
      ? 'text-xl sm:text-2xl'
      : 'text-base sm:text-xl';

  return (
    <div className={`flex flex-col items-center w-full ${maxBoardWidth} mx-auto select-none`}>
      <style>{`
        @keyframes oddShake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-6px); }
          40% { transform: translateX(6px); }
          60% { transform: translateX(-4px); }
          80% { transform: translateX(4px); }
        }
        .animate-odd-shake { animation: oddShake 0.34s ease-in-out; }
      `}</style>

      <div className="flex flex-wrap items-center justify-between gap-2 w-full mb-2">
        <span className="text-xs font-black px-3 py-1 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/35">
          👁️ Màn: {Math.min(stageIdx + 1, cfg.totalStages)} / {cfg.totalStages}
        </span>

        <div
          className={`flex items-center gap-1.5 px-3 py-1 rounded-full border font-black text-sm tracking-wider ${
            timeLeft <= 15
              ? 'bg-rose-500/20 border-rose-400 text-rose-300 animate-pulse'
              : 'bg-[#060d1c] border-cyan-400/50 text-amber-300'
          }`}
        >
          <ClockIcon className="w-3.5 h-3.5" />
          {formatSeconds(timeLeft)}
        </div>

        <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
          {currentStage?.type === 'color' ? '🎨 Lệch màu' : '🔍 Lệch icon'} • {cfg.dim}×{cfg.dim}
        </span>
      </div>

      <div className="w-full min-h-[26px] mb-2 flex items-center justify-center">
        {lockedUntil ? (
          <span className="px-3 py-0.5 rounded-full bg-rose-500/20 border border-rose-500/60 text-rose-300 text-xs font-black">
            ❌ Bấm nhầm! Khóa 0.6s (+2s phạt • Tổng phạt: +{penaltyCount * 2}s)
          </span>
        ) : penaltyCount > 0 ? (
          <span className="text-[11px] font-bold text-amber-300/90">
            Cẩn thận! Đã bị phạt +{penaltyCount * 2}s do bấm nhầm ({penaltyCount} lần)
          </span>
        ) : (
          <span className="text-[11px] font-semibold text-slate-400">
            Tìm duy nhất 1 ô khác biệt và bấm thật nhanh!
          </span>
        )}
      </div>

      <div
        className={`grid w-full aspect-square ${
          cfg.dim === 8 ? 'gap-1' : cfg.dim === 6 ? 'gap-1.5' : 'gap-2.5'
        } p-2.5 rounded-2xl bg-[#060d19] border-2 transition-colors duration-150 ${
          shakeBoard
            ? 'animate-odd-shake border-rose-500 shadow-[0_0_24px_rgba(239,68,68,0.65)]'
            : 'border-cyan-500/35'
        }`}
        style={{ gridTemplateColumns: `repeat(${cfg.dim}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: totalCells }).map((_, idx) => {
          const isOdd = idx === currentStage?.oddIndex;
          const isCorrect = correctCell === idx;
          const isWrong = wrongCell === idx;

          if (currentStage?.type === 'color') {
            const fill = isOdd ? currentStage.oddColor : currentStage.baseColor;
            return (
              <button
                key={`${stageIdx}-${idx}`}
                type="button"
                disabled={lockedUntil || solved}
                onClick={() => handleCellClick(idx)}
                style={{
                  backgroundColor: fill,
                  boxShadow: isCorrect
                    ? '0 0 18px #10b981, inset 0 0 8px rgba(255,255,255,0.65)'
                    : isWrong
                    ? '0 0 18px #ef4444'
                    : undefined,
                }}
                className={`w-full h-full ${currentStage.shapeClass} border-2 transition-transform duration-100 ${
                  isCorrect
                    ? 'border-[#10b981] scale-110 z-10'
                    : isWrong
                    ? 'border-[#ef4444] scale-95 z-10'
                    : 'border-white/15 hover:brightness-110 active:scale-95'
                } ${lockedUntil ? 'cursor-not-allowed' : 'cursor-pointer'}`}
              />
            );
          }

          return (
            <button
              key={`${stageIdx}-${idx}`}
              type="button"
              disabled={lockedUntil || solved}
              onClick={() => handleCellClick(idx)}
              style={
                isCorrect
                  ? { boxShadow: '0 0 18px #10b981' }
                  : isWrong
                  ? { boxShadow: '0 0 18px #ef4444' }
                  : undefined
              }
              className={`w-full h-full rounded-xl border-2 flex items-center justify-center transition-all duration-100 ${
                isCorrect
                  ? 'bg-emerald-500/25 border-[#10b981] scale-110 z-10'
                  : isWrong
                  ? 'bg-rose-500/25 border-[#ef4444] scale-95 z-10'
                  : 'bg-[#0b162b] border-slate-800 hover:border-cyan-400/50 active:scale-95'
              } ${lockedUntil ? 'cursor-not-allowed' : 'cursor-pointer'}`}
            >
              <span className={`${iconSizeCls} leading-none pointer-events-none`}>
                {isOdd ? currentStage?.oddIcon : currentStage?.baseIcon}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// 11. BỐ CỤC 3 CỘT CHUẨN ARENA (LUẬT TRÁI • GAME GIỮA • XẾP HẠNG + CHAT PHẢI)
// ============================================================================
function ArenaThreeColumnLayout({
  roundIndex,
  totalRounds,
  roundsList = [],
  roundCfg,
  timeLeft,
  elapsedInRound,
  myProgress,
  myFinishTime,
  players,
  myUid,
  isHost,
  messages,
  onSendMessage,
  onNextRound,
  onCancelToHome,
  children,
}) {
  const [chatOpen, setChatOpen] = useState(true);
  const [chatInput, setChatInput] = useState('');
  const [unreadCount, setUnreadCount] = useState(0);
  const [visibleCap, setVisibleCap] = useState(12);

  const chatEndRef = useRef(null);
  const prevMsgLenRef = useRef(messages.length);
  const prevRankMapRef = useRef({});
  const [climbedIds, setClimbedIds] = useState({});

  useEffect(() => {
    const updateCap = () => {
      if (typeof window === 'undefined') return;
      const avail = Math.max(200, window.innerHeight - 245);
      setVisibleCap(Math.max(5, Math.floor(avail / 40)));
    };
    updateCap();
    window.addEventListener('resize', updateCap);
    return () => window.removeEventListener('resize', updateCap);
  }, []);

  useEffect(() => {
    if (chatOpen) {
      setUnreadCount(0);
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    } else if (messages.length > prevMsgLenRef.current) {
      setUnreadCount((c) => c + (messages.length - prevMsgLenRef.current));
    }
    prevMsgLenRef.current = messages.length;
  }, [messages.length, chatOpen]);

  const rankedPlayers = useMemo(() => {
    const activeOnly = players.filter((p) => !p.eliminated);
    const enriched = activeOnly.map((p) => {
      const isMe = p.id === myUid;
      const effectiveProgress = isMe ? Math.max(p.roundProgress || 0, myProgress) : (p.roundProgress || 0);
      const effectiveFinishTime =
        isMe && myFinishTime !== null && myFinishTime !== undefined
          ? myFinishTime
          : p.roundFinishedTime ?? null;
      return { ...p, effectiveProgress, effectiveFinishTime };
    });
    const sorted = rankRoundPlayers(enriched);
    const totalN = sorted.length;
    return sorted.map((p, idx) => {
      const rank = idx + 1;
      const done = p.effectiveProgress >= 100;
      const projectedScore = calcRoundScore(totalN, rank, done);
      return { ...p, liveRank: rank, isCompletedNow: done, projectedScore };
    });
  }, [players, myUid, myProgress, myFinishTime]);

  useEffect(() => {
    const nextClimbed = {};
    const nextMap = {};
    rankedPlayers.forEach((p, idx) => {
      nextMap[p.id] = idx;
      if (prevRankMapRef.current[p.id] !== undefined && idx < prevRankMapRef.current[p.id]) {
        nextClimbed[p.id] = true;
      }
    });
    prevRankMapRef.current = nextMap;
    if (Object.keys(nextClimbed).length > 0) {
      setClimbedIds(nextClimbed);
      const t = setTimeout(() => setClimbedIds({}), 1400);
      return () => clearTimeout(t);
    }
  }, [rankedPlayers]);

  const maxVisible = chatOpen ? 5 : visibleCap;
  const displayedPlayers = rankedPlayers.slice(0, maxVisible);
  const hiddenCount = Math.max(0, rankedPlayers.length - displayedPlayers.length);

  const completedCount = rankedPlayers.filter((p) => p.isCompletedNow).length;
  const eliminatedCount = players.filter((p) => p.eliminated).length;
  const activeCount = rankedPlayers.length;
  const solvingCount = Math.max(0, activeCount - completedCount);
  const maxRoundPtsLabel = activeCount <= 1 ? '0 → 1đ' : `0 → ${activeCount - 1}đ`;

  const rules = GAME_RULES[roundCfg?.id] || {
    goal: 'Hoàn thành thử thách nhanh nhất để giành thứ hạng cao.',
    controls: [],
  };

  const handleChatSubmit = (e) => {
    e.preventDefault();
    const txt = chatInput.trim();
    if (!txt) return;
    onSendMessage?.(txt);
    setChatInput('');
  };

  return (
    <div className="w-full h-screen max-h-screen overflow-hidden flex flex-col bg-[#060d1c] text-slate-100 p-2 sm:p-3 gap-2">
      <header className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-2xl bg-[#0b162b] border border-cyan-500/25 shadow-lg">
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-400/40 text-cyan-300 font-black text-xs">
            V{roundIndex + 1}/{totalRounds}
          </span>
          <h2 className="font-black text-sm sm:text-base text-white tracking-wide">
            {roundCfg?.title}
          </h2>
          <span className="hidden sm:inline-block px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-400/30 text-[11px] font-bold">
            {DIFF_LABELS[roundCfg?.difficulty] || 'Dễ'} • Xong: {completedCount}/{activeCount}
          </span>
        </div>

        <div className="flex items-center gap-1.5 px-4 py-1 rounded-full bg-[#060d1c] border border-cyan-400/50 text-cyan-300 font-black text-base tracking-wider shadow-[0_0_14px_rgba(34,211,238,0.2)]">
          <ClockIcon className="w-4 h-4 text-amber-400" />
          {formatSeconds(timeLeft)}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCancelToHome}
            className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 font-bold text-xs"
          >
            <HomeIcon className="w-3.5 h-3.5" /> Hủy về trang chính
          </button>
          {isHost && (
            <button
              type="button"
              onClick={onNextRound}
              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 hover:brightness-110 text-slate-950 font-black text-xs"
            >
              Chốt điểm vòng →
            </button>
          )}
        </div>
      </header>

      <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-[220px_1fr_270px] lg:grid-cols-[240px_1fr_290px] gap-2.5">
        <aside className="hidden md:flex flex-col gap-2.5 min-h-0 overflow-hidden">
          <div className="rounded-2xl bg-[#0b162b] border border-slate-800 p-3.5">
            <div className="flex items-center justify-between gap-1 mb-1">
              <h3 className="text-[11px] font-black text-cyan-400 uppercase tracking-wider">
                THÔNG TIN VÒNG
              </h3>
              <span className="px-1.5 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/40 text-amber-300 text-[9px] font-black">
                Tính điểm ({maxRoundPtsLabel})
              </span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed mb-2.5">{rules.goal}</p>
            <div className="grid grid-cols-2 gap-1.5">
              <div className="rounded-xl bg-[#071020] border border-slate-800 p-2">
                <div className="text-[10px] text-slate-400 font-bold">Hoàn thành</div>
                <div className="text-base font-black text-emerald-400">{completedCount}</div>
              </div>
              <div className="rounded-xl bg-[#071020] border border-slate-800 p-2">
                <div className="text-[10px] text-slate-400 font-bold">Đang giải</div>
                <div className="text-base font-black text-cyan-400">{solvingCount}</div>
              </div>
              <div className="rounded-xl bg-[#071020] border border-slate-800 p-2">
                <div className="text-[10px] text-slate-400 font-bold">Bị loại</div>
                <div className="text-base font-black text-rose-400">{eliminatedCount}</div>
              </div>
              <div className="rounded-xl bg-[#071020] border border-slate-800 p-2">
                <div className="text-[10px] text-slate-400 font-bold">Thi đấu (N)</div>
                <div className="text-base font-black text-amber-400">{activeCount}</div>
              </div>
            </div>
          </div>

          <div className="flex-1 min-h-0 rounded-2xl bg-[#0b162b] border border-slate-800 p-3.5 overflow-y-auto space-y-3">
            {roundsList.length > 0 && (
              <div>
                <h3 className="text-[11px] font-black text-emerald-400 uppercase tracking-wider mb-1.5">
                  LỘ TRÌNH CÁC VÒNG ĐẤU
                </h3>
                <div className="space-y-1">
                  {roundsList.map((r, rIdx) => {
                    const isCur = rIdx === roundIndex;
                    const isPast = rIdx < roundIndex;
                    return (
                      <div
                        key={`${r.id}-${rIdx}`}
                        className={`flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg border text-[10px] ${
                          isCur
                            ? 'bg-cyan-500/15 border-cyan-400/60 text-white font-black'
                            : isPast
                            ? 'bg-[#071020]/60 border-slate-800 text-slate-500'
                            : 'bg-[#071020] border-slate-800/80 text-slate-300 font-semibold'
                        }`}
                      >
                        <span className="truncate">
                          {isPast ? '✓ ' : ''}V{rIdx + 1}: {r.title}
                        </span>
                        <span className="shrink-0 px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 text-[9px] font-bold">
                          0→N-1đ
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <h3 className="text-[11px] font-black text-amber-400 uppercase tracking-wider mb-2">
                HƯỚNG DẪN CHƠI
              </h3>
              <div className="space-y-2">
                {rules.controls.map((c, i) => (
                  <div key={i} className="rounded-xl bg-[#071020] border border-slate-800/90 p-2.5">
                    <div className="text-xs font-extrabold text-cyan-300">{c.label}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">{c.desc}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </aside>

        <section className="min-h-0 rounded-2xl bg-[#0a1428] border border-cyan-500/20 p-2.5 sm:p-3 flex flex-col items-center justify-center overflow-hidden">
          {children}
        </section>

        <aside className="flex flex-col gap-2 min-h-0 overflow-hidden">
          <div
            className={`rounded-2xl bg-[#0b162b] border border-cyan-500/25 p-3 flex flex-col overflow-hidden transition-all duration-300 ${
              chatOpen ? 'shrink-0' : 'flex-1 max-h-[calc(100vh-140px)]'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-black text-white uppercase tracking-wider">
                MỨC ĐỘ HOÀN THÀNH
              </span>
              <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 text-[10px] font-black">
                {chatOpen ? 'TOP 5 LIVE' : `HIỂN THỊ ${displayedPlayers.length}/${rankedPlayers.length}`}
              </span>
            </div>

            <div className="mb-2.5 p-2 rounded-xl bg-[#071020] border border-slate-800">
              <div className="flex items-center justify-between text-[11px] font-bold mb-1">
                <span className="text-slate-300">Bạn • {formatSeconds(elapsedInRound)}</span>
                <span className="text-emerald-400 font-black">{myProgress}%</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-400 to-cyan-400 transition-all duration-200"
                  style={{ width: `${Math.min(100, myProgress)}%` }}
                />
              </div>
            </div>

            <div className="space-y-1.5 overflow-hidden">
              {displayedPlayers.map((p, idx) => {
                const av = AVATARS.find((a) => a.id === p.avatar) || AVATARS[0];
                const pct = p.effectiveProgress;
                const isMe = p.id === myUid;
                const climbed = Boolean(climbedIds[p.id]);
                const curTotal = p.totalScore || 0;
                const statusBadge = p.isCompletedNow
                  ? `✓ ${p.effectiveFinishTime !== null ? formatPreciseSeconds(p.effectiveFinishTime) : '100%'} (+${p.projectedScore}đ)`
                  : `${pct}% (+${p.projectedScore}đ)`;

                return (
                  <div
                    key={p.id}
                    className={`flex flex-col px-2.5 py-1.5 rounded-xl border transition-all duration-300 ${
                      climbed
                        ? 'bg-emerald-500/20 border-emerald-400 scale-[1.02]'
                        : isMe
                        ? 'bg-cyan-500/15 border-cyan-400/60'
                        : 'bg-[#071020] border-slate-800/90'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className={`w-5 text-[11px] font-black shrink-0 ${
                            idx === 0 ? 'text-amber-400' : idx === 1 ? 'text-slate-300' : idx === 2 ? 'text-orange-400' : 'text-slate-500'
                          }`}
                        >
                          #{idx + 1}
                        </span>
                        <span className="text-sm shrink-0">{av.emoji}</span>
                        <span className="text-xs font-bold text-slate-200 truncate">
                          {p.name}
                        </span>
                        {climbed && <span className="text-[10px] font-black text-emerald-400">▲</span>}
                      </div>
                      <span className="text-[10px] font-black text-amber-300 shrink-0">
                        Tổng: {curTotal}đ
                      </span>
                    </div>
                    <div className="flex items-center justify-between pl-6 mt-0.5 text-[10px] font-bold">
                      <span className={p.isCompletedNow ? 'text-emerald-400' : 'text-cyan-300'}>
                        {statusBadge}
                      </span>
                      <span className="text-slate-500">
                        Dự kiến: {curTotal + p.projectedScore}đ
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {hiddenCount > 0 && (
              <p className="mt-2 text-[10px] text-slate-500 text-center font-semibold">
                +{hiddenCount} người chơi khác (vượt hạng sẽ tự hiện lên)
              </p>
            )}
          </div>

          {chatOpen ? (
            <div
              onKeyDown={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
              className="flex-1 min-h-[170px] rounded-2xl bg-[#0b162b] border border-cyan-500/25 flex flex-col overflow-hidden"
            >
              <div className="flex items-center justify-between px-3 py-2 border-b border-slate-800 bg-[#081123]">
                <span className="flex items-center gap-1.5 text-[11px] font-black text-cyan-300 uppercase">
                  <MessageIcon className="w-3.5 h-3.5" /> Trò chuyện phòng
                </span>
                <button
                  type="button"
                  onClick={() => { sfx.click(); setChatOpen(false); }}
                  className="px-2 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-bold"
                >
                  Ẩn chat
                </button>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto p-2.5 space-y-1.5">
                {messages.length === 0 ? (
                  <p className="text-[11px] text-slate-500 text-center mt-4">
                    Chưa có tin nhắn. Hãy cổ vũ huynh đệ nhé!
                  </p>
                ) : (
                  messages.map((m) => {
                    const av = AVATARS.find((a) => a.id === m.avatar) || AVATARS[0];
                    const isMine = m.senderId === myUid;
                    return (
                      <div
                        key={m.id}
                        className={`text-xs px-2.5 py-1.5 rounded-xl ${
                          isMine
                            ? 'bg-cyan-500/15 border border-cyan-500/30 text-slate-100'
                            : 'bg-[#071020] border border-slate-800 text-slate-200'
                        }`}
                      >
                        <span className="mr-1">{av.emoji}</span>
                        <span className="font-extrabold text-cyan-300 mr-1.5">{m.senderName}:</span>
                        <span className="break-words">{m.text}</span>
                      </div>
                    );
                  })
                )}
                <div ref={chatEndRef} />
              </div>

              <form onSubmit={handleChatSubmit} className="p-2 border-t border-slate-800 flex gap-1.5 bg-[#081123]">
                <input
                  type="text"
                  maxLength={140}
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => e.stopPropagation()}
                  placeholder="Nhắn tin..."
                  className="flex-1 min-w-0 px-2.5 py-1.5 rounded-xl bg-[#060d1c] border border-slate-700 focus:border-cyan-400 focus:outline-none text-xs text-white"
                />
                <button
                  type="submit"
                  className="px-2.5 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black flex items-center justify-center"
                  title="Gửi tin nhắn"
                >
                  <SendIcon className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => { sfx.click(); setChatOpen(true); }}
              className="shrink-0 w-full py-2.5 px-3 rounded-2xl bg-[#0b162b] hover:bg-slate-800 border border-cyan-500/30 text-cyan-300 font-bold text-xs flex items-center justify-center gap-2 transition-colors"
            >
              <MessageIcon className="w-4 h-4" />
              Mở khung trò chuyện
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
// 12. ỨNG DỤNG CHÍNH: HUYNH ĐỆ TRANH TÀI
// ============================================================================
export default function App() {
  const [user, setUser] = useState(null);

  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(80);
  const [bgmEnabled, setBgmEnabled] = useState(true);
  const [showAudioPopover, setShowAudioPopover] = useState(false);

  const [view, setView] = useState('home');

  const [pinInput, setPinInput] = useState('');
  const [authTab, setAuthTab] = useState('quick');
  const [playerName, setPlayerName] = useState('Huynh Đệ 01');
  const [selectedAvatar, setSelectedAvatar] = useState(AVATARS[0].id);

  const [logoClicks, setLogoClicks] = useState(0);
  const [showHostAuth, setShowHostAuth] = useState(false);
  const [hostPasswordInput, setHostPasswordInput] = useState('');
  const [savedHostPassword, setSavedHostPassword] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.localStorage.getItem('hdtt_host_pw') || DEFAULT_HOST_PASSWORD;
    }
    return DEFAULT_HOST_PASSWORD;
  });

  const [showHostPwModal, setShowHostPwModal] = useState(false);
  const [oldPwInput, setOldPwInput] = useState('');
  const [newPwInput, setNewPwInput] = useState('');
  const [confirmPwInput, setConfirmPwInput] = useState('');

  const [hostName, setHostName] = useState('Huynh Đệ 01');
  const [hostJoinsPlay, setHostJoinsPlay] = useState(true);
  const [maxPlayers, setMaxPlayers] = useState(16);
  const [tournamentMode, setTournamentMode] = useState('rank_points');
  const [lastPuzzleSeed, setLastPuzzleSeed] = useState(() => generateRoomPuzzleSeed());
  const [roundConfigs, setRoundConfigs] = useState(() =>
    GAME_CATALOG.slice(0, 5).map((g) => ({
      id: g.id,
      title: g.title,
      difficulty: g.defaultDiff,
      duration: g.defaultDuration,
      showSeconds: g.defaultShowSeconds ?? null,
      questionCount: g.defaultQuestionCount ?? null,
      customImage: null,
    }))
  );

  const [roomPin, setRoomPin] = useState('');
  const [isHost, setIsHost] = useState(false);
  const [roomData, setRoomData] = useState(null);
  const [players, setPlayers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [copied, setCopied] = useState(false);
  const [spectating, setSpectating] = useState(false);
  const [returnLobbyCountdown, setReturnLobbyCountdown] = useState(10);

  const [timeLeft, setTimeLeft] = useState(180);
  const [elapsedInRound, setElapsedInRound] = useState(0);
  const [roundFinishedElapsed, setRoundFinishedElapsed] = useState(null);
  const [myProgress, setMyProgress] = useState(0);
  const [roundDone, setRoundDone] = useState(false);

  const [toast, setToast] = useState(null);
  const toastRef = useRef(null);
  const fileInputRef = useRef(null);
  const lastUploadedPctRef = useRef(-1);
  const roundStartAtRef = useRef(Date.now());
  const roundSettledRef = useRef(false);

  const showToast = useCallback((msg) => {
    setToast(msg);
    if (toastRef.current) clearTimeout(toastRef.current);
    toastRef.current = setTimeout(() => setToast(null), 4000);
  }, []);

  useEffect(() => {
    sfx.setMuted(muted);
    sfx.setVolume(volume / 100);
    sfx.setBgmEnabled(bgmEnabled);
    if (!muted && bgmEnabled && volume > 0) {
      sfx.startMenuBgm();
    } else {
      sfx.stopMenuBgm();
    }
  }, [muted, volume, bgmEnabled]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const tryStartBgm = () => {
      if (!muted && bgmEnabled && volume > 0) {
        sfx.startMenuBgm();
      }
    };

    tryStartBgm();
    window.addEventListener('pointerdown', tryStartBgm, { passive: true });
    window.addEventListener('keydown', tryStartBgm, { passive: true });

    return () => {
      window.removeEventListener('pointerdown', tryStartBgm);
      window.removeEventListener('keydown', tryStartBgm);
    };
  }, [muted, bgmEnabled, volume]);

  useEffect(() => {
    return () => sfx.stopMenuBgm();
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.title = 'Huynh Đệ Tranh Tài';
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const size = 128;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        ctx.beginPath();
        ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(img, 0, 0, size, size);
        let link = document.querySelector("link[rel~='icon']");
        if (!link) {
          link = document.createElement('link');
          link.rel = 'icon';
          document.head.appendChild(link);
        }
        link.type = 'image/png';
        link.href = canvas.toDataURL('image/png');
      } catch (e) {
        // Bỏ qua nếu môi trường không cho phép đọc canvas
      }
    };
    img.src = CUSTOM_FAVICON_URL;
  }, []);

  useEffect(() => {
    if (!auth) return;
    signInAnonymously(auth).catch((e) => console.warn('Auth init warn:', e?.code || e));
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (u && db) {
        getDoc(getHostConfigDocRef())
          .then((snap) => {
            if (snap.exists() && snap.data()?.password) {
              setSavedHostPassword(snap.data().password);
            }
          })
          .catch(() => {});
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

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const p = new URLSearchParams(window.location.search).get('pin');
    if (p && /^\d{6}$/.test(p)) setPinInput(p);
  }, []);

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
        setView((curr) => {
          if (curr === 'host_setup' && data.status === 'lobby') return 'host_setup';
          if (data.status === 'lobby') return 'lobby';
          if (data.status === 'playing') return 'playing';
          if (data.status === 'round_summary') return 'round_summary';
          if (data.status === 'finished') return 'results';
          return curr;
        });
      },
      (err) => console.error('Room listener error:', err)
    );

    const unsubPlayers = onSnapshot(
      getPlayersColRef(roomPin),
      (snap) => {
        const list = [];
        snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
        setPlayers(sortFinalPlayers(list));
      },
      (err) => console.error('Players listener error:', err)
    );

    const unsubMessages = onSnapshot(
      query(getMessagesColRef(roomPin), orderBy('createdAt', 'asc'), limit(60)),
      (snap) => {
        const msgs = [];
        snap.forEach((d) => msgs.push({ id: d.id, ...d.data() }));
        setMessages(msgs);
      },
      (err) => console.error('Messages listener error:', err)
    );

    return () => {
      unsubRoom();
      unsubPlayers();
      unsubMessages();
    };
  }, [roomPin, user, showToast]);

  const currentRoundIdx = roomData?.currentRoundIndex ?? 0;
  const activeRoundCfg = roomData?.rounds?.[currentRoundIdx] || roundConfigs[0];
  const activePuzzleSeed = roomData?.puzzleSeed ?? lastPuzzleSeed;
  const mePlayer = useMemo(() => players.find((p) => p.id === user?.uid), [players, user?.uid]);
  const amEliminated = Boolean(mePlayer?.eliminated);

  useEffect(() => {
    if (view === 'playing' && activeRoundCfg) {
      setRoundDone(false);
      setMyProgress(0);
      setRoundFinishedElapsed(null);
      lastUploadedPctRef.current = -1;
      roundStartAtRef.current = Date.now();
      roundSettledRef.current = false;
      setTimeLeft(activeRoundCfg.duration || 180);
      setElapsedInRound(0);
    }
  }, [view, currentRoundIdx, activeRoundCfg?.id, activePuzzleSeed]);

  useEffect(() => {
    if (view !== 'playing' || roundDone || amEliminated) return;
    const t = setInterval(() => {
      setElapsedInRound((e) => e + 1);
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(t);
          setRoundDone(true);
          const maxSec = Number(activeRoundCfg?.duration) || 180;
          setRoundFinishedElapsed(maxSec);
          if (!roundSettledRef.current) {
            roundSettledRef.current = true;
            if (db && roomPin && user) {
              const me = players.find((p) => p.id === user.uid);
              if (me) {
                updateDoc(getPlayerDocRef(roomPin, user.uid), {
                  totalTime: Number(((me.totalTime || 0) + maxSec).toFixed(2)),
                  roundFinishedTime: null,
                  progressUpdatedAt: Date.now(),
                }).catch(() => {});
              }
            }
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [view, roundDone, amEliminated, activeRoundCfg?.duration, roomPin, user, players]);

  const handleReturnRoomToLobby = useCallback(async () => {
    if (!isHost || !db || !roomPin) return;
    try {
      const nextSeed = generateRoomPuzzleSeed(roomData?.puzzleSeed ?? lastPuzzleSeed);
      setLastPuzzleSeed(nextSeed);

      await Promise.all(
        players.map((p) =>
          updateDoc(getPlayerDocRef(roomPin, p.id), {
            roundsCompleted: 0,
            totalScore: 0,
            totalTime: 0,
            roundProgress: 0,
            roundFinishedTime: null,
            eliminated: false,
            progressUpdatedAt: 0,
          }).catch(() => {})
        )
      );

      await updateDoc(getRoomDocRef(roomPin), {
        status: 'lobby',
        currentRoundIndex: 0,
        lastRoundSummary: null,
        puzzleSeed: nextSeed,
      });
      setSpectating(false);
      showToast('Đã đưa cả phòng về Phòng chờ và reset điểm số!');
    } catch (err) {
      console.error('Return lobby error:', err);
    }
  }, [isHost, roomPin, roomData?.puzzleSeed, lastPuzzleSeed, players, showToast]);

  useEffect(() => {
    if (view !== 'results') {
      setReturnLobbyCountdown(10);
      return;
    }
    const timer = setInterval(() => {
      setReturnLobbyCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          if (isHost) handleReturnRoomToLobby();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [view, isHost, handleReturnRoomToLobby]);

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
          showSeconds: gameMeta.defaultShowSeconds ?? null,
          questionCount: gameMeta.defaultQuestionCount ?? null,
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
        showSeconds: g.defaultShowSeconds ?? null,
        questionCount: g.defaultQuestionCount ?? null,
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

  const handleSaveHostPassword = async (e) => {
    e.preventDefault();
    if (oldPwInput.trim().toUpperCase() !== savedHostPassword.toUpperCase()) {
      sfx.wrong();
      showToast('Mật khẩu hiện tại không đúng!');
      return;
    }
    const cleanNew = newPwInput.trim();
    if (cleanNew.length < 4) {
      sfx.wrong();
      showToast('Mật khẩu mới cần tối thiểu 4 ký tự!');
      return;
    }
    if (cleanNew !== confirmPwInput.trim()) {
      sfx.wrong();
      showToast('Xác nhận mật khẩu mới không khớp!');
      return;
    }
    setSavedHostPassword(cleanNew);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('hdtt_host_pw', cleanNew);
    }
    if (db) {
      try {
        await ensureSignedIn();
        await setDoc(getHostConfigDocRef(), { password: cleanNew, updatedAt: Date.now() }, { merge: true });
      } catch (err) {
        console.warn('Save host pw firestore warn:', err);
      }
    }
    sfx.match();
    setShowHostPwModal(false);
    setOldPwInput('');
    setNewPwInput('');
    setConfirmPwInput('');
    showToast('Đã đổi mật khẩu Chủ phòng thành công!');
  };

  const handleCreateOrUpdateRoom = async () => {
    try {
      const activeUser = await ensureSignedIn();
      const nextSeed = generateRoomPuzzleSeed(lastPuzzleSeed);
      const safeMaxPlayers = Math.max(2, Math.min(100, Number(maxPlayers) || 16));

      if (roomPin && isHost) {
        await updateDoc(getRoomDocRef(roomPin), {
          hostName: hostName.trim() || 'Chủ Phòng',
          hostJoinsPlay,
          maxPlayers: safeMaxPlayers,
          mode: tournamentMode,
          rounds: roundConfigs,
          puzzleSeed: nextSeed,
          status: 'lobby',
          currentRoundIndex: 0,
        });
        setLastPuzzleSeed(nextSeed);
        setView('lobby');
        sfx.match();
        showToast(`Đã cập nhật cài đặt & bộ đề mới cho phòng ${roomPin}!`);
        return;
      }

      const pin = String(Math.floor(100000 + Math.random() * 900000));
      await setDoc(getRoomDocRef(pin), {
        pin,
        hostId: activeUser.uid,
        hostName: hostName.trim() || 'Chủ Phòng',
        hostJoinsPlay,
        maxPlayers: safeMaxPlayers,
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
          totalScore: 0,
          totalTime: 0,
          roundProgress: 0,
          roundFinishedTime: null,
          eliminated: false,
          joinedAt: Date.now(),
        });
      }

      setLastPuzzleSeed(nextSeed);
      setIsHost(true);
      setRoomPin(pin);
      setView('lobby');
      sfx.win();
      showToast(`Đã tạo phòng ${pin} (tối đa ${safeMaxPlayers} người) với bộ đề mới!`);
    } catch (err) {
      console.error('Create room error:', err);
      const code = err?.code || '';
      if (code === 'auth/operation-not-allowed' || code === 'auth/admin-restricted-operation') {
        showToast('Hãy bật "Anonymous" trong Firebase → Authentication → Sign-in method!');
      } else if (code === 'permission-denied') {
        showToast('Thiếu quyền Firestore Rules! Hãy kiểm tra lại trên Firebase.');
      } else {
        showToast(`Lỗi Firebase (${code || 'kết nối'}): Vui lòng thử lại!`);
      }
    }
  };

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
    if (hostPasswordInput.trim().toUpperCase() === savedHostPassword.toUpperCase()) {
      sfx.match();
      setShowHostAuth(false);
      setHostPasswordInput('');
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
      const data = snap.data();
      const limitPlayers = data.maxPlayers || 16;

      const existingPlayerSnap = await getDoc(getPlayerDocRef(cleanPin, activeUser.uid));
      if (!existingPlayerSnap.exists() && players.length >= limitPlayers && roomPin === cleanPin) {
        sfx.wrong();
        showToast(`Phòng đã đủ tối đa ${limitPlayers} người chơi!`);
        return;
      }

      await setDoc(getPlayerDocRef(cleanPin, activeUser.uid), {
        name: playerName.trim() || 'Huynh Đệ',
        avatar: selectedAvatar,
        isHost: data.hostId === activeUser.uid,
        roundsCompleted: 0,
        totalScore: 0,
        totalTime: 0,
        roundProgress: 0,
        roundFinishedTime: null,
        eliminated: false,
        joinedAt: Date.now(),
      });
      setIsHost(data.hostId === activeUser.uid);
      setRoomPin(cleanPin);
      setSpectating(false);
      sfx.match();
    } catch (err) {
      console.error(err);
      showToast('Không thể tham gia phòng. Hãy kiểm tra lại kết nối Firebase!');
    }
  };

  const handleOnlineProgress = useCallback(
    (pct) => {
      const clamped = Math.max(0, Math.min(100, Math.round(pct)));
      setMyProgress(clamped);
      if (!db || !roomPin || !user) return;
      if (clamped === lastUploadedPctRef.current) return;
      lastUploadedPctRef.current = clamped;
      updateDoc(getPlayerDocRef(roomPin, user.uid), {
        roundProgress: clamped,
        progressUpdatedAt: Date.now(),
      }).catch(() => {});
    },
    [roomPin, user]
  );

  const handleCompleteOnlineRound = useCallback(async (extraPenaltySec = 0) => {
    if (roundSettledRef.current) return;
    roundSettledRef.current = true;

    const maxSec = Number(activeRoundCfg?.duration) || 180;
    const rawElapsed = (Date.now() - roundStartAtRef.current) / 1000 + Math.max(0, Number(extraPenaltySec) || 0);
    const exactSec = Math.min(
      maxSec,
      Math.max(0.01, Number(rawElapsed.toFixed(2)))
    );

    setRoundDone(true);
    setMyProgress(100);
    setRoundFinishedElapsed(exactSec);

    if (!db || !roomPin || !user) return;
    const me = players.find((p) => p.id === user.uid);
    if (!me) return;
    try {
      await updateDoc(getPlayerDocRef(roomPin, user.uid), {
        roundsCompleted: (me.roundsCompleted || 0) + 1,
        totalTime: Number(((me.totalTime || 0) + exactSec).toFixed(2)),
        roundProgress: 100,
        roundFinishedTime: exactSec,
        progressUpdatedAt: Date.now(),
      });
    } catch (err) {
      console.error('Update progress error:', err);
    }
  }, [roomPin, user, players, activeRoundCfg?.duration]);

  const handleFinishCurrentRound = async () => {
    if (!isHost || !db || !roomPin || !roomData) return;
    sfx.match();

    const activePlayers = players.filter((p) => !p.eliminated);
    const ranked = rankRoundPlayers(
      activePlayers.map((p) => ({
        ...p,
        effectiveProgress: p.roundProgress || 0,
        effectiveFinishTime: p.roundFinishedTime ?? null,
      }))
    );

    const totalN = ranked.length;
    const maxSec = Number(activeRoundCfg?.duration) || 180;
    const summaryEntries = [];

    await Promise.all(
      ranked.map((p, idx) => {
        const rank = idx + 1;
        const completed = (p.roundProgress || 0) >= 100;
        const roundScore = calcRoundScore(totalN, rank, completed);
        const newTotalScore = (p.totalScore || 0) + roundScore;
        const shouldAddFallbackTime = !completed && (p.roundFinishedTime === null || p.roundFinishedTime === undefined);
        const newTotalTime = shouldAddFallbackTime
          ? Number(((p.totalTime || 0) + maxSec).toFixed(2))
          : Number((p.totalTime || 0).toFixed(2));

        summaryEntries.push({
          id: p.id,
          name: p.name,
          avatar: p.avatar,
          rank,
          completed,
          finishTime: p.roundFinishedTime ?? null,
          progress: p.roundProgress || 0,
          roundScore,
          newTotalScore,
        });

        return updateDoc(getPlayerDocRef(roomPin, p.id), {
          totalScore: newTotalScore,
          totalTime: newTotalTime,
        }).catch(() => {});
      })
    );

    summaryEntries.sort((a, b) => a.rank - b.rank);

    await updateDoc(getRoomDocRef(roomPin), {
      status: 'round_summary',
      lastRoundSummary: {
        roundIndex: currentRoundIdx,
        roundTitle: activeRoundCfg?.title || `Vòng ${currentRoundIdx + 1}`,
        totalActive: totalN,
        entries: summaryEntries,
      },
    });
  };

  const handleAdvanceFromSummary = async () => {
    if (!isHost || !db || !roomPin || !roomData) return;
    sfx.click();
    const totalR = roomData.rounds?.length || 1;
    const nextIdx = currentRoundIdx + 1;

    if (roomData.mode === 'elimination' && nextIdx < totalR) {
      const entries = roomData.lastRoundSummary?.entries || [];
      if (entries.length > 2) {
        const keepCount = Math.max(2, Math.ceil(entries.length * 0.6));
        const toEliminate = entries.slice(keepCount);
        await Promise.all(
          toEliminate.map((entry) =>
            updateDoc(getPlayerDocRef(roomPin, entry.id), { eliminated: true }).catch(() => {})
          )
        );
      }
    }

    if (nextIdx >= totalR) {
      await updateDoc(getRoomDocRef(roomPin), { status: 'finished' });
    } else {
      await Promise.all(
        players.map((p) =>
          updateDoc(getPlayerDocRef(roomPin, p.id), {
            roundProgress: 0,
            roundFinishedTime: null,
          }).catch(() => {})
        )
      );
      await updateDoc(getRoomDocRef(roomPin), {
        status: 'playing',
        currentRoundIndex: nextIdx,
      });
    }
  };

  const handleSendChatMessage = async (text) => {
    if (!db || !roomPin || !user) return;
    const senderName = mePlayer?.name || playerName || 'Huynh Đệ';
    const senderAvatar = mePlayer?.avatar || selectedAvatar;
    try {
      await addDoc(getMessagesColRef(roomPin), {
        senderId: user.uid,
        senderName,
        avatar: senderAvatar,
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
    setRoundDone(false);
    setSpectating(false);
    setView('home');
    showToast('Đã thoát và trở về trang chính.');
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
      case 'path_maze':
        return (
          <PathMemoryMazeGame
            key={`${key}-${cfg.showSeconds ?? 'def'}`}
            difficulty={cfg.difficulty}
            showSeconds={cfg.showSeconds}
            puzzleSeed={seedValue}
            onComplete={onDone}
            onProgress={onProg}
          />
        );
      case 'proverb_scramble':
        return (
          <ProverbScrambleGame
            key={`${key}-${cfg.questionCount ?? 'def'}`}
            difficulty={cfg.difficulty}
            questionCount={cfg.questionCount}
            puzzleSeed={seedValue}
            playerId={user?.uid || 'guest'}
            timeLeft={timeLeft}
            onComplete={onDone}
            onProgress={onProg}
          />
        );
      case 'odd_one_out':
        return (
          <OddOneOutGame
            key={key}
            difficulty={cfg.difficulty}
            puzzleSeed={seedValue}
            timeLeft={timeLeft}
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
    <div className="min-h-screen font-sans flex flex-col bg-[#050b18] text-slate-100 relative overflow-x-hidden">
      {view === 'home' && (
        <div className="fixed top-4 right-4 z-40">
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                sfx.click();
                setShowAudioPopover((v) => !v);
              }}
              className="flex items-center gap-1.5 px-3 py-2 rounded-full bg-[#0c1830]/90 hover:bg-slate-800 border border-cyan-500/40 text-cyan-300 shadow-[0_0_16px_rgba(34,211,238,0.2)] transition-all"
              title="Chỉnh âm thanh"
            >
              {muted || volume === 0 ? <VolumeXIcon className="w-4 h-4 text-rose-400" /> : <Volume2Icon className="w-4 h-4" />}
              <span className="text-xs font-bold hidden sm:inline">Âm thanh</span>
            </button>

            {showAudioPopover && (
              <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-[#0b162b] border border-cyan-500/40 p-4 shadow-2xl">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-black text-white uppercase tracking-wider">Chỉnh âm thanh</span>
                  <button
                    type="button"
                    onClick={() => setMuted((m) => !m)}
                    className={`px-2 py-0.5 rounded-lg text-[11px] font-bold ${
                      muted ? 'bg-rose-500/20 text-rose-300' : 'bg-emerald-500/20 text-emerald-300'
                    }`}
                  >
                    {muted ? 'Đang tắt' : 'Đang bật'}
                  </button>
                </div>

                <div className="flex items-center gap-2.5 mb-3">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={muted ? 0 : volume}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setVolume(val);
                      if (val > 0 && muted) setMuted(false);
                    }}
                    className="flex-1 accent-cyan-400 cursor-pointer"
                  />
                  <span className="w-9 text-right text-xs font-black text-cyan-300">
                    {muted ? 0 : volume}%
                  </span>
                </div>

                <label className="flex items-center justify-between px-3 py-2 mb-2.5 rounded-xl bg-[#071020] border border-slate-800 cursor-pointer select-none">
                  <span className="text-xs font-bold text-slate-200">Nhạc nền xuyên suốt (không lời)</span>
                  <input
                    type="checkbox"
                    checked={bgmEnabled}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setBgmEnabled(next);
                      sfx.setBgmEnabled(next);
                      if (next && !muted && volume > 0) sfx.startMenuBgm();
                    }}
                    className="w-4 h-4 accent-cyan-400 rounded"
                  />
                </label>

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

      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-slate-900/95 text-white border border-cyan-400/50 shadow-2xl text-xs sm:text-sm font-bold text-center max-w-[90vw]">
          {toast}
        </div>
      )}

      {/* ==================================================================== */}
      {/* VIEW 1: MÀN HÌNH CHÍNH CYBER ARENA                                     */}
      {/* ==================================================================== */}
      {view === 'home' && (
        <main className="flex-1 flex flex-col items-center justify-center p-4 bg-[radial-gradient(ellipse_at_top,_rgba(6,182,212,0.18),_transparent_55%),radial-gradient(ellipse_at_bottom,_rgba(217,70,239,0.14),_transparent_55%)]">
          <div className="w-full max-w-[440px] p-[2px] rounded-[30px] bg-gradient-to-br from-cyan-400/70 via-fuchsia-500/40 to-amber-400/70 shadow-[0_0_50px_rgba(6,182,212,0.22)]">
            <div className="w-full h-full bg-[#091326]/95 backdrop-blur-xl rounded-[28px] p-6 sm:p-7">
              <div className="flex flex-col items-center text-center mb-5">
                <MascotLogo onClick={handleLogoTap} size={104} />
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
                    className="w-full text-center text-2xl font-black tracking-[0.35em] py-3 rounded-2xl bg-[#050c1a] border-2 border-cyan-500/40 focus:border-cyan-400 focus:outline-none text-cyan-300 placeholder:text-slate-600 shadow-inner"
                  />
                </div>

                <div className="grid grid-cols-2 p-1 rounded-xl bg-[#050c1a] border border-slate-800 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => { sfx.click(); setAuthTab('quick'); }}
                    className={`py-2 rounded-lg transition-all ${
                      authTab === 'quick' ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40' : 'text-slate-400'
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
                      authTab === 'guest' ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40' : 'text-slate-400'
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
                    className="w-full px-4 py-2.5 rounded-xl bg-[#050c1a] border border-slate-700 focus:border-cyan-400 focus:outline-none font-bold text-white text-sm"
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
                          onClick={() => { sfx.click(); setSelectedAvatar(av.id); }}
                          className={`flex flex-col items-center p-1.5 rounded-xl border transition-all ${
                            active
                              ? `bg-gradient-to-b ${av.bg} ${av.border} scale-105 shadow-[0_0_12px_rgba(34,211,238,0.35)]`
                              : 'bg-[#071124] border-slate-800 hover:border-slate-600'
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
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-400 via-cyan-400 to-sky-400 hover:brightness-110 active:scale-[0.99] text-slate-950 font-black text-base shadow-[0_0_24px_rgba(34,211,238,0.4)] flex items-center justify-center gap-2 transition-all"
                >
                  THAM GIA ĐẤU TRƯỜNG <ArrowRightIcon className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        </main>
      )}

      {/* ==================================================================== */}
      {/* VIEW 2: CỔNG QUẢN TRỊ (HOST)                                         */}
      {/* ==================================================================== */}
      {view === 'host_setup' && (
        <main className="flex-1 flex flex-col items-center justify-center p-4 sm:p-6">
          <div className="w-full max-w-4xl rounded-3xl bg-[#0a1324] border border-cyan-500/30 shadow-[0_0_40px_rgba(6,182,212,0.12)] p-5 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <div className="flex items-center gap-2.5">
                <CrownIcon className="w-6 h-6 text-amber-400" />
                <h1 className="text-lg sm:text-2xl font-black tracking-wide text-white uppercase">
                  CỔNG QUẢN TRỊ — HUYNH ĐỆ TRANH TÀI
                </h1>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => { sfx.click(); setShowHostPwModal(true); }}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 text-xs font-bold border border-amber-400/40 transition-colors"
                  title="Đổi mật khẩu Chủ phòng"
                >
                  <SettingsIcon className="w-4 h-4" /> Đổi mật khẩu Host
                </button>
                <button
                  type="button"
                  onClick={() => { sfx.click(); setView(roomPin ? 'lobby' : 'home'); }}
                  className="px-4 py-2 rounded-full bg-slate-800/90 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 transition-colors"
                >
                  {roomPin ? 'Quay lại Phòng chờ' : 'Về màn hình chính'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
              <div className="rounded-2xl bg-[#111c30] border border-slate-800 p-4">
                <label className="block text-[11px] font-extrabold text-slate-400 uppercase tracking-wider mb-2">
                  TÊN HIỂN THỊ CHỦ PHÒNG
                </label>
                <input
                  type="text"
                  value={hostName}
                  onChange={(e) => setHostName(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#091120] border border-slate-700 focus:border-cyan-400 focus:outline-none text-white font-bold text-sm"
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

              <div className="rounded-2xl bg-[#111c30] border border-slate-800 p-4">
                <label className="block text-[11px] font-extrabold text-slate-400 uppercase tracking-wider mb-2">
                  SỐ NGƯỜI CHƠI TỐI ĐA
                </label>
                <div className="flex items-center gap-2 mb-2.5">
                  <UsersIcon className="w-4 h-4 text-cyan-400 shrink-0" />
                  <input
                    type="number"
                    min={2}
                    max={100}
                    value={maxPlayers}
                    onChange={(e) => setMaxPlayers(Math.max(2, Math.min(100, Number(e.target.value) || 2)))}
                    className="w-full px-3 py-1.5 rounded-xl bg-[#091120] border border-slate-700 focus:border-cyan-400 focus:outline-none text-white font-black text-sm text-center"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[4, 8, 16, 30, 50].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => { sfx.click(); setMaxPlayers(num); }}
                      className={`px-2 py-1 rounded-lg text-[11px] font-black transition-all ${
                        maxPlayers === num
                          ? 'bg-cyan-400 text-slate-950'
                          : 'bg-[#091120] text-slate-400 hover:text-white border border-slate-700'
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl bg-[#111c30] border border-slate-800 p-4">
                <label className="block text-[11px] font-extrabold text-slate-400 uppercase tracking-wider mb-2">
                  CHẾ ĐỘ GIẢI ĐẤU
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => { sfx.click(); setTournamentMode('elimination'); }}
                    className={`text-left p-2.5 rounded-xl border transition-all ${
                      tournamentMode === 'elimination'
                        ? 'bg-amber-500/15 border-amber-400'
                        : 'bg-[#091120] border-slate-700/80 hover:border-slate-600'
                    }`}
                  >
                    <div className="font-extrabold text-xs text-white">Loại trực tiếp</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">Lọc Top mỗi vòng</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => { sfx.click(); setTournamentMode('rank_points'); }}
                    className={`text-left p-2.5 rounded-xl border transition-all ${
                      tournamentMode !== 'elimination'
                        ? 'bg-amber-500/15 border-amber-400'
                        : 'bg-[#091120] border-slate-700/80 hover:border-slate-600'
                    }`}
                  >
                    <div className="font-extrabold text-xs text-white">Tính điểm xếp hạng</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">Hạng 1 được N-1 điểm, giảm dần về 0</div>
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
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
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

              <div className="space-y-2.5 max-h-[280px] overflow-y-auto pr-1">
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
                          <ChevronUpIcon className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveRoundOrder(idx, 1)}
                          disabled={idx === roundConfigs.length - 1}
                          className="text-slate-400 hover:text-cyan-400 disabled:opacity-25"
                        >
                          <ChevronDownIcon className="w-4 h-4" />
                        </button>
                      </div>
                      <span className="text-xs font-black text-cyan-400">V{idx + 1}</span>
                      <span className="font-bold text-sm text-white truncate">{rc.title}</span>
                    </div>

                    <div className="flex items-center gap-2 ml-auto">
                      <select
                        value={rc.difficulty}
                        onChange={(e) => {
                          const nextDiff = e.target.value;
                          updateRoundField(idx, 'difficulty', nextDiff);
                          if (rc.id === 'proverb_scramble') {
                            const autoCount = nextDiff === 'easy' ? 5 : nextDiff === 'medium' ? 7 : 10;
                            updateRoundField(idx, 'questionCount', autoCount);
                          }
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-[#111c30] border border-slate-700 text-xs font-bold text-slate-200 focus:border-cyan-400 focus:outline-none"
                      >
                        <option value="easy">Dễ</option>
                        <option value="medium">Trung bình</option>
                        <option value="hard">Khó</option>
                      </select>

                      <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-[#111c30] border border-slate-700">
                        <ClockIcon className="w-3.5 h-3.5 text-slate-400" />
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

                      {rc.id === 'proverb_scramble' && (
                        <div
                          className="flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/40"
                          title="Số lượng câu hỏi cần giải trong vòng này"
                        >
                          <span className="text-[11px] font-bold text-emerald-300">Số câu:</span>
                          <input
                            type="number"
                            min={1}
                            max={20}
                            step={1}
                            value={
                              rc.questionCount ??
                              (rc.difficulty === 'easy' ? 5 : rc.difficulty === 'medium' ? 7 : 10)
                            }
                            onChange={(e) =>
                              updateRoundField(
                                idx,
                                'questionCount',
                                Math.max(1, Math.min(20, Math.floor(Number(e.target.value) || 1)))
                              )
                            }
                            className="w-10 bg-transparent text-xs font-black text-amber-300 text-center focus:outline-none"
                          />
                        </div>
                      )}

                      {rc.id === 'path_maze' && (
                        <div
                          className="flex items-center gap-1 px-2 py-1 rounded-lg bg-cyan-500/10 border border-cyan-500/40"
                          title="Thời gian hiện đường đi ánh sáng trước khi tắt"
                        >
                          <EyeIcon className="w-3.5 h-3.5 text-cyan-300" />
                          <span className="text-[11px] font-bold text-cyan-300 hidden sm:inline">Hiện ô:</span>
                          <input
                            type="number"
                            min={0.5}
                            max={15}
                            step={0.5}
                            value={rc.showSeconds ?? (rc.difficulty === 'easy' ? 3.5 : rc.difficulty === 'hard' ? 2.5 : 3)}
                            onChange={(e) =>
                              updateRoundField(
                                idx,
                                'showSeconds',
                                Math.max(0.5, Math.min(15, Number(e.target.value) || 3))
                              )
                            }
                            className="w-11 bg-transparent text-xs font-black text-amber-300 text-center focus:outline-none"
                          />
                          <span className="text-[11px] text-cyan-300">s</span>
                        </div>
                      )}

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
                          <UploadIcon className="w-3.5 h-3.5" />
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
              onClick={handleCreateOrUpdateRoom}
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 hover:brightness-110 active:scale-[0.99] text-slate-950 font-black text-base tracking-wide shadow-[0_0_25px_rgba(20,184,166,0.35)] transition-all"
            >
              {roomPin ? `LƯU CÀI ĐẶT & VỀ PHÒNG CHỜ (${roomPin})` : 'TẠO PHÒNG HUYNH ĐỆ TRANH TÀI'}
            </button>
          </div>
        </main>
      )}

      {/* ==================================================================== */}
      {/* VIEW 3: SẢNH CHỜ PHÒNG ĐẤU ONLINE (LOBBY)                            */}
      {/* ==================================================================== */}
      {view === 'lobby' && (
        <main className="flex-1 flex flex-col items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-3xl bg-[#0a1324] border border-cyan-500/30 p-6 text-center shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <span className="px-3 py-1 rounded-full bg-cyan-500/15 text-cyan-300 text-xs font-extrabold border border-cyan-500/30">
                {roomData?.mode === 'elimination' ? 'Loại trực tiếp • Tính điểm (0 → N-1đ)' : 'Tính điểm xếp hạng (0 → N-1đ)'}
              </span>
              <div className="flex items-center gap-2">
                {isHost && (
                  <button
                    type="button"
                    onClick={() => { sfx.click(); setView('host_setup'); }}
                    className="flex items-center gap-1 px-3 py-1 rounded-full bg-amber-500/15 text-amber-300 text-xs font-bold border border-amber-500/30 hover:bg-amber-500/25"
                  >
                    <SettingsIcon className="w-3.5 h-3.5" /> Cài đặt phòng
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleCancelToHome}
                  className="flex items-center gap-1 px-3 py-1 rounded-full bg-rose-500/15 text-rose-300 text-xs font-bold border border-rose-500/30 hover:bg-rose-500/25"
                >
                  <HomeIcon className="w-3.5 h-3.5" /> Hủy về trang chính
                </button>
              </div>
            </div>

            <div className="text-xs font-bold text-slate-400 uppercase tracking-widest">MÃ PIN PHÒNG</div>
            <div className="flex items-center justify-center gap-3 my-2">
              <span className="text-4xl sm:text-5xl font-black tracking-[0.2em] text-cyan-400">
                {roomPin}
              </span>
              <button
                type="button"
                onClick={copyInviteLink}
                className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
                title="Copy link mời"
              >
                {copied ? <CheckIcon className="w-5 h-5 text-emerald-400" /> : <CopyIcon className="w-5 h-5" />}
              </button>
            </div>
            <p className="text-xs text-slate-400 mb-5">
              Đề thi được đổi mới tự động cho mỗi phòng • Chia sẻ mã PIN <strong>{roomPin}</strong> cho bạn bè cùng vào.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5 text-left">
              <div className="rounded-2xl bg-[#111c30] border border-slate-800 p-4">
                <div className="flex items-center justify-between text-xs font-extrabold text-slate-400 mb-3">
                  <span className="flex items-center gap-1.5">
                    <UsersIcon className="w-4 h-4 text-cyan-400" /> Người chơi ({players.length}/{roomData?.maxPlayers || maxPlayers})
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 max-h-[210px] overflow-y-auto pr-1">
                  {players.map((p) => {
                    const av = AVATARS.find((a) => a.id === p.avatar) || AVATARS[0];
                    return (
                      <div
                        key={p.id}
                        className="flex items-center gap-2 bg-[#091120] px-2.5 py-2 rounded-xl border border-slate-800"
                      >
                        <span className="text-lg shrink-0">{av.emoji}</span>
                        <span className="text-xs font-bold text-slate-200 truncate">{p.name}</span>
                        {p.isHost && <CrownIcon className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl bg-[#111c30] border border-slate-800 p-4">
                <div className="flex items-center justify-between text-xs font-extrabold text-slate-400 mb-3">
                  <span>LỘ TRÌNH CÁC VÒNG ĐẤU ({roomData?.rounds?.length || 0})</span>
                  <span className="text-[10px] text-amber-300 font-black">N = {players.length}</span>
                </div>
                <div className="space-y-2 max-h-[210px] overflow-y-auto pr-1">
                  {(roomData?.rounds || []).map((r, idx) => (
                    <div
                      key={`${r.id}-${idx}`}
                      className="flex items-center justify-between gap-2 bg-[#091120] px-3 py-2 rounded-xl border border-slate-800"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-white truncate">
                          <span className="text-cyan-400 mr-1">V{idx + 1}.</span>
                          {r.title}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {DIFF_LABELS[r.difficulty] || 'Dễ'} • {r.duration}s
                        </div>
                      </div>
                      <span className="shrink-0 px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-300 text-[10px] font-black">
                        Tính điểm (0 → N-1đ)
                      </span>
                    </div>
                  ))}
                </div>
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
                <PlayIcon className="w-5 h-5" /> BẮT ĐẦU GIẢI ĐẤU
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
      {/* VIEW 4: MÀN HÌNH THI ĐẤU TRỰC TUYẾN 3 CỘT (PLAYING)                  */}
      {/* ==================================================================== */}
      {view === 'playing' && activeRoundCfg && (
        <ArenaThreeColumnLayout
          roundIndex={currentRoundIdx}
          totalRounds={roomData?.rounds?.length || 1}
          roundsList={roomData?.rounds || []}
          roundCfg={activeRoundCfg}
          timeLeft={timeLeft}
          elapsedInRound={elapsedInRound}
          myProgress={myProgress}
          myFinishTime={roundFinishedElapsed}
          players={players}
          myUid={user?.uid}
          isHost={isHost}
          messages={messages}
          onSendMessage={handleSendChatMessage}
          onNextRound={handleFinishCurrentRound}
          onCancelToHome={handleCancelToHome}
        >
          {amEliminated && !spectating ? (
            <div className="max-w-md text-center p-6 rounded-2xl bg-[#0e1a33] border border-rose-500/40 shadow-xl">
              <div className="text-4xl mb-2">🛡️</div>
              <h3 className="text-xl font-black text-rose-400">Bạn đã dừng bước ở vòng này!</h3>
              <p className="text-xs text-slate-400 mt-1 mb-5">
                Bạn muốn tiếp tục theo dõi huynh đệ thi đấu hay quay về phòng chờ?
              </p>
              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => { sfx.click(); setSpectating(true); }}
                  className="w-full py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-sm"
                >
                  1. Ở lại theo dõi trực tiếp & Chat (Spectate)
                </button>
                <button
                  type="button"
                  onClick={() => { sfx.click(); setView('lobby'); }}
                  className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-sm border border-slate-700"
                >
                  2. Quay về Phòng chờ (Lobby)
                </button>
                <button
                  type="button"
                  onClick={handleCancelToHome}
                  className="w-full py-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 font-bold text-sm border border-rose-500/30"
                >
                  3. Thoát ra Màn hình chính
                </button>
              </div>
            </div>
          ) : amEliminated && spectating ? (
            <div className="text-center p-6">
              <EyeIcon className="w-12 h-12 text-cyan-400 mx-auto mb-3 animate-pulse" />
              <h3 className="text-xl font-black text-white">CHẾ ĐỘ KHÁN GIẢ (SPECTATOR)</h3>
              <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                Bạn đang theo dõi trực tiếp bảng Mức độ hoàn thành và có thể nhắn tin cổ vũ mọi người ở cột bên phải. Khi giải kết thúc, cả phòng sẽ tự động quay về Phòng chờ!
              </p>
            </div>
          ) : !roundDone ? (
            renderGameBoard(activeRoundCfg, handleCompleteOnlineRound, handleOnlineProgress, activePuzzleSeed)
          ) : (
            <div className="py-10 text-center">
              <TrophyIcon className="w-14 h-14 text-amber-400 mx-auto mb-3" />
              <h3 className="text-xl font-black text-white">
                {myProgress >= 100
                  ? `Đã hoàn thành vòng ${currentRoundIdx + 1}!`
                  : `Hết giờ vòng ${currentRoundIdx + 1}!`}
              </h3>
              <p className="text-sm text-emerald-400 font-bold mt-1">
                Thời gian ghi nhận vòng này: {formatPreciseSeconds(roundFinishedElapsed ?? elapsedInRound)}
              </p>
              <p className="text-xs text-slate-400 mt-3">
                {isHost
                  ? 'Bấm "Chốt điểm vòng →" ở góc trên để tổng kết điểm vòng và chuyển sang vòng kế tiếp.'
                  : 'Đang chờ Chủ phòng chốt điểm vòng đấu...'}
              </p>
            </div>
          )}
        </ArenaThreeColumnLayout>
      )}

      {/* ==================================================================== */}
      {/* VIEW 4B: BẢNG TỔNG KẾT ĐIỂM SAU MỖI VÒNG ĐẤU (ROUND SUMMARY)         */}
      {/* ==================================================================== */}
      {view === 'round_summary' && roomData?.lastRoundSummary && (
        <main className="flex-1 flex flex-col items-center justify-center p-4">
          <div className="w-full max-w-xl rounded-3xl bg-[#0a1324] border border-cyan-500/40 p-6 shadow-2xl">
            <div className="text-center mb-5">
              <span className="px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-300 text-xs font-black uppercase tracking-wider">
                Tổng kết điểm • Vòng {roomData.lastRoundSummary.roundIndex + 1}/{roomData.rounds?.length || 1}
              </span>
              <h2 className="text-2xl font-black text-white mt-2">
                {roomData.lastRoundSummary.roundTitle}
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Quy tắc: {roomData.lastRoundSummary.totalActive} thí sinh • Điểm vòng = N - Hạng (từ 0 đến {Math.max(1, roomData.lastRoundSummary.totalActive - 1)} điểm)
              </p>
            </div>

            <div className="space-y-2 mb-6 max-h-[340px] overflow-y-auto pr-1">
              {(roomData.lastRoundSummary.entries || []).map((entry) => {
                const av = AVATARS.find((a) => a.id === entry.avatar) || AVATARS[0];
                const isMe = entry.id === user?.uid;
                const perfText = entry.completed
                  ? `✓ ${entry.finishTime !== null ? formatPreciseSeconds(entry.finishTime) : '100%'}`
                  : `${entry.progress}%`;
                return (
                  <div
                    key={entry.id}
                    className={`flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 px-4 py-3 rounded-2xl border ${
                      entry.rank === 1
                        ? 'bg-amber-500/15 border-amber-400'
                        : isMe
                        ? 'bg-cyan-500/15 border-cyan-400/60'
                        : 'bg-[#111c30] border-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-7 text-sm font-black shrink-0 ${
                          entry.rank === 1
                            ? 'text-amber-400'
                            : entry.rank === 2
                            ? 'text-slate-300'
                            : entry.rank === 3
                            ? 'text-orange-400'
                            : 'text-slate-500'
                        }`}
                      >
                        #{entry.rank}
                      </span>
                      <span className="text-xl shrink-0">{av.emoji}</span>
                      <span className="font-extrabold text-sm text-white truncate">{entry.name}</span>
                    </div>

                    <div className="flex items-center gap-2 text-xs sm:text-sm font-black ml-auto">
                      <span className={entry.completed ? 'text-emerald-400' : 'text-slate-300'}>
                        {perfText}
                      </span>
                      <span className="px-2 py-0.5 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-400/40">
                        +{entry.roundScore} điểm
                      </span>
                      <span className="text-slate-500">|</span>
                      <span className="text-amber-300">
                        Tổng: {entry.newTotalScore} điểm
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {isHost ? (
              <button
                type="button"
                onClick={handleAdvanceFromSummary}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-400 via-cyan-400 to-sky-400 hover:brightness-110 text-slate-950 font-black text-base shadow-lg"
              >
                {currentRoundIdx + 1 >= (roomData?.rounds?.length || 1)
                  ? 'XEM BẢNG VÀNG CHUNG CUỘC 🏆'
                  : `BẮT ĐẦU VÒNG ${currentRoundIdx + 2} →`}
              </button>
            ) : (
              <p className="text-center text-xs font-bold text-cyan-300 animate-pulse">
                Đang chờ Chủ phòng chuyển sang vòng tiếp theo...
              </p>
            )}
          </div>
        </main>
      )}

      {/* ==================================================================== */}
      {/* VIEW 5: BẢNG VÀNG CHUNG CUỘC (BỤC VINH QUANG TOP 3 THEO TỔNG ĐIỂM)   */}
      {/* ==================================================================== */}
      {view === 'results' && (
        <main className="flex-1 flex flex-col items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-3xl bg-[#0a1324] border border-amber-500/35 p-6 text-center shadow-2xl">
            <TrophyIcon className="w-12 h-12 text-amber-400 mx-auto mb-1.5" />
            <h2 className="text-2xl font-black text-white">BẢNG VÀNG CHUNG CUỘC</h2>
            <p className="text-xs text-slate-400 mb-5">
              Phòng {roomPin} • Xếp hạng theo Tổng Điểm (bằng điểm xét tổng thời gian) • Về Phòng chờ sau{' '}
              <strong className="text-cyan-400">{returnLobbyCountdown}s</strong>
            </p>

            {players.length > 0 && (
              <div className="grid grid-cols-3 gap-2.5 sm:gap-3 items-end mb-6">
                {[1, 0, 2].map((pIdx) => {
                  const p = players[pIdx];
                  if (!p) return <div key={pIdx} />;
                  const av = AVATARS.find((a) => a.id === p.avatar) || AVATARS[0];
                  const isFirst = pIdx === 0;
                  const isSecond = pIdx === 1;
                  return (
                    <div
                      key={p.id}
                      className={`flex flex-col items-center rounded-2xl border p-3 sm:p-4 transition-all ${
                        isFirst
                          ? 'bg-gradient-to-b from-amber-500/25 via-amber-500/10 to-[#111c30] border-amber-400 shadow-[0_0_24px_rgba(251,191,36,0.28)] pb-5 -mt-3'
                          : isSecond
                          ? 'bg-gradient-to-b from-slate-400/20 to-[#111c30] border-slate-400/60'
                          : 'bg-gradient-to-b from-orange-500/20 to-[#111c30] border-orange-400/60'
                      }`}
                    >
                      <span
                        className={`text-xs font-black px-2.5 py-0.5 rounded-full mb-1.5 ${
                          isFirst
                            ? 'bg-amber-400 text-slate-950'
                            : isSecond
                            ? 'bg-slate-300 text-slate-950'
                            : 'bg-orange-400 text-slate-950'
                        }`}
                      >
                        #{pIdx + 1}
                      </span>
                      <span className={isFirst ? 'text-4xl mb-1' : 'text-3xl mb-1'}>{av.emoji}</span>
                      <div className="font-extrabold text-xs sm:text-sm text-white truncate w-full">
                        {p.name}
                      </div>
                      <div
                        className={`mt-2 font-black tracking-tight ${
                          isFirst
                            ? 'text-xl sm:text-2xl text-amber-300'
                            : 'text-lg sm:text-xl text-cyan-300'
                        }`}
                      >
                        {p.totalScore || 0} ĐIỂM
                      </div>
                      <div className="text-[10px] sm:text-[11px] font-bold text-slate-400 mt-1">
                        {p.roundsCompleted || 0} vòng • {formatPreciseSeconds(p.totalTime || 0)}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {players.length > 3 && (
              <div className="space-y-2 mb-6 max-h-[210px] overflow-y-auto pr-1">
                {players.slice(3).map((p, idx) => {
                  const rank = idx + 4;
                  const av = AVATARS.find((a) => a.id === p.avatar) || AVATARS[0];
                  return (
                    <div
                      key={p.id}
                      className="flex items-center justify-between px-4 py-2.5 rounded-2xl border bg-[#111c30] border-slate-800"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-7 text-sm font-black text-slate-400 shrink-0">#{rank}</span>
                        <span className="text-xl shrink-0">{av.emoji}</span>
                        <div className="text-left min-w-0">
                          <div className="font-extrabold text-sm text-white truncate">{p.name}</div>
                          <div className="text-[11px] text-slate-400">
                            {p.roundsCompleted || 0} vòng • {formatPreciseSeconds(p.totalTime || 0)}
                          </div>
                        </div>
                      </div>
                      <span className="font-black text-amber-300 text-sm shrink-0 ml-2">
                        Tổng: {p.totalScore || 0} điểm
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5">
              {isHost && (
                <button
                  type="button"
                  onClick={handleReturnRoomToLobby}
                  className="flex-1 py-3 rounded-2xl bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 font-black text-sm"
                >
                  Về Phòng Chờ (Giải mới)
                </button>
              )}
              <button
                type="button"
                onClick={handleCancelToHome}
                className="flex-1 py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-sm border border-slate-700"
              >
                Rời phòng về Trang chính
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
                <LockIcon className="w-5 h-5 text-amber-400" /> Mở khóa Cổng Quản Trị
              </div>
              <button
                type="button"
                onClick={() => setShowHostAuth(false)}
                className="p-1 rounded-full hover:bg-slate-800 text-slate-400"
              >
                <XIcon className="w-5 h-5" />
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
      {/* MODAL ĐỔI MẬT KHẨU CHỦ PHÒNG (BẤM BÁNH RĂNG TRONG CỔNG QUẢN TRỊ)     */}
      {/* ==================================================================== */}
      {showHostPwModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-[#0a1324] border border-amber-500/40 p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2 font-black text-white">
                <SettingsIcon className="w-5 h-5 text-amber-400" /> Đổi mật khẩu Host
              </div>
              <button
                type="button"
                onClick={() => setShowHostPwModal(false)}
                className="p-1 rounded-full hover:bg-slate-800 text-slate-400"
              >
                <XIcon className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveHostPassword} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">Mật khẩu hiện tại</label>
                <input
                  type="password"
                  value={oldPwInput}
                  onChange={(e) => setOldPwInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#111c30] border border-slate-700 focus:border-amber-400 focus:outline-none text-white text-sm font-bold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">Mật khẩu mới</label>
                <input
                  type="password"
                  value={newPwInput}
                  onChange={(e) => setNewPwInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#111c30] border border-slate-700 focus:border-amber-400 focus:outline-none text-white text-sm font-bold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">Nhập lại mật khẩu mới</label>
                <input
                  type="password"
                  value={confirmPwInput}
                  onChange={(e) => setConfirmPwInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#111c30] border border-slate-700 focus:border-amber-400 focus:outline-none text-white text-sm font-bold"
                />
              </div>
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 font-black text-sm mt-2"
              >
                Lưu mật khẩu mới
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
