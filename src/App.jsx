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
const LogOutIcon = (p) => (
  <Icon {...p}>
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
    <polyline points="16 17 21 12 16 7" />
    <line x1="21" y1="12" x2="9" y2="12" />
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
const RadarIcon = (p) => (
  <Icon {...p}>
    <path d="M19.07 4.93A10 10 0 0 0 6.99 3.34" />
    <path d="M4 6h.01" />
    <path d="M2.29 9.62A10 10 0 1 0 21.31 8.35" />
    <path d="M16.24 7.76A6 6 0 1 0 8.23 16.67" />
    <path d="M12 18h.01" />
    <path d="M17.99 11.66A6 6 0 0 1 15.77 16.67" />
    <circle cx="12" cy="12" r="2" />
    <path d="m13.41 10.59 5.66-5.66" />
  </Icon>
);
const FlameIcon = (p) => (
  <Icon {...p}>
    <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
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

  // Phát nốt nhạc êm tai có bộ lọc tần số thấp (phong cách Piano điện / Chuông gió)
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

  // Nhạc nền không lời êm dịu, du dương (Lo-fi Electric Piano) chạy xuyên suốt game
  startMenuBgm() {
    if (this.muted || !this.bgmEnabled || this.volume <= 0) return;
    if (this.bgmPlaying) return;
    const ctx = this._init();
    if (!ctx) return;

    this.bgmPlaying = true;

    // Vòng hợp âm 7 ấm áp: Cmaj7 -> Am7 -> Fmaj7 -> G6
    const chords = [
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [220.0, 261.63, 329.63, 392.0],  // Am7
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [196.0, 246.94, 293.66, 329.63], // G6
    ];
    const bassNotes = [130.81, 110.0, 87.31, 98.0];

    // Giai điệu ngũ cung nhẹ nhàng, thư giãn 32 bước (không gắt, không chói)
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

      // Đệm hợp âm piano điện rải nhẹ (arpeggio) mỗi đầu ô nhịp
      if (stepInBar === 0) {
        this._softNote(bassNotes[barIdx], 1.9, 0.085, 0, 'sine', 420);
        chords[barIdx].forEach((freq, i) => {
          this._softNote(freq, 1.8, 0.032, i * 0.045, 'triangle', 1100);
        });
      }

      // Nhấn nhẹ hòa âm ở giữa ô nhịp tạo nhịp điệu mượt mà
      if (stepInBar === 4) {
        const chord = chords[barIdx];
        this._softNote(chord[1], 0.85, 0.024, 0, 'sine', 950);
        this._softNote(chord[2], 0.85, 0.024, 0.03, 'sine', 950);
      }

      // Giai điệu chính êm ái như piano điện / kalimba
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

  // Hiệu ứng chung (đã tắt âm thanh khi kích chuột)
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

  // Hiệu ứng riêng cho từng trò chơi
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
  radarScan() {
    this._tone(920, 'sine', 0.18, 0.08, 0, 1280);
    this._tone(1280, 'sine', 0.16, 0.07, 0.14, 920);
  }
  missWater() { this._tone(230, 'sine', 0.18, 0.08, 0.02, 95); }
  hit() {
    this._tone(180, 'sawtooth', 0.22, 0.16, 0, 60);
    this._tone(520, 'square', 0.1, 0.1, 0.03, 280);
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
  { id: 'battleship', title: 'Hải Chiến 1v1', defaultDiff: 'medium', defaultDuration: 180 },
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
  battleship: {
    goal: 'Tìm và đánh chìm toàn bộ hạm đội tàu ẩn giấu trên lưới đại dương 7×7.',
    controls: [
      { label: 'Khai hỏa', desc: 'Chạm từng ô biển để bắn; trúng tàu hiện lửa đỏ, hụt hiện chấm nước.' },
      { label: 'Quét Radar (1 lần)', desc: 'Bật Radar rồi chọn 1 ô để dò vùng 3×3 xung quanh tìm tàu.' },
    ],
  },
};

const DIFF_LABELS = { easy: 'Dễ', medium: 'Trung bình', hard: 'Khó' };

// Kho ảnh mặc định đa dạng cho Xếp hình ghép mảnh (mỗi phòng mới luôn đổi đề)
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

// Avatar linh vật phong cách Cyber-Esports (tự nạp public/logo.png trên menu, fallback SVG)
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
          {/* Tóc dựng highlight neon */}
          <path d="M26 52 L34 22 L48 34 L58 15 L72 30 L88 24 L94 52 Z" fill="#1e1b4b" stroke="#22d3ee" strokeWidth="2" />
          <path d="M36 30 L45 38 M58 20 L62 34 M76 30 L84 36" stroke="#e879f9" strokeWidth="2.5" strokeLinecap="round" />
          {/* Khuôn mặt */}
          <ellipse cx="60" cy="66" rx="25" ry="24" fill="#fde6d0" stroke="#1e293b" strokeWidth="2" />
          {/* Băng đô đỏ mạch điện */}
          <path d="M32 50 Q60 40 88 50 L87 60 Q60 50 33 60 Z" fill="url(#bandana)" stroke="#fde047" strokeWidth="1.5" />
          <path d="M44 52 H56 M66 52 H78" stroke="#fef08a" strokeWidth="1.8" strokeDasharray="3 2" />
          {/* Đuôi băng đô */}
          <path d="M33 54 L16 46 L24 58 L16 66 L33 58 Z" fill="#ef4444" />
          {/* Mắt & nụ cười tự tin */}
          <ellipse cx="49" cy="67" rx="4.5" ry="5" fill="#1e1b4b" />
          <ellipse cx="71" cy="67" rx="4.5" ry="5" fill="#1e1b4b" />
          <circle cx="50.5" cy="65.5" r="1.8" fill="#ffffff" />
          <circle cx="72.5" cy="65.5" r="1.8" fill="#ffffff" />
          <path d="M48 78 Q60 87 72 78 Q60 82 48 78 Z" fill="#ffffff" stroke="#0f172a" strokeWidth="1.5" />
          {/* Áo giáp đỏ */}
          <path d="M34 94 Q60 84 86 94 L92 112 H28 Z" fill="#dc2626" stroke="#38bdf8" strokeWidth="2" />
          {/* Bóng đèn ý tưởng phát sáng */}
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

function generateRoomPuzzleSeed(excludeSeed = null) {
  let nextSeed = Math.floor(100000 + Math.random() * 900000);
  if (excludeSeed !== null && nextSeed === excludeSeed) {
    nextSeed = ((nextSeed + 7919) % 899999) + 100000;
  }
  return nextSeed;
}

// ============================================================================
// 5. TRÒ 1: XẾP HÌNH GHÉP MẢNH (CANVAS 60FPS CÓ TAI LỒI/KHẮC LÕM + KHAY THOÁNG)
// ============================================================================
function drawJigsawPath(ctx, x, y, w, h, top, right, bottom, left) {
  const tabW = w * 0.22;
  const tabH = h * 0.22;
  ctx.beginPath();
  ctx.moveTo(x, y);

  // Cạnh trên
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

  // Cạnh phải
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

  // Cạnh dưới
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

  // Cạnh trái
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
    // Tối ưu tỉ lệ giữa khung ghép (trên) và khay mảnh ghép (dưới) sao cho không cuộn và không sát nhau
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

    // Tạo hình tai lồi (+1) / khuyết lõm (-1) ăn khớp giữa các cạnh kề nhau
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

    // Sắp xếp khay dưới thoáng: ở chế độ Khó (64 mảnh) dùng 16 cột × 4 hàng với khoảng cách rộng 1.46×
    const trayCols = dim === 8 ? 16 : dim === 6 ? 12 : 8;
    const trayRows = Math.ceil(totalPieces / trayCols);
    const trayPadX = 14;
    const trayPadY = 10;
    const cellW = (canvasW - trayPadX * 2) / trayCols;
    const cellH = (trayH - trayPadY * 2) / trayRows;

    // Thu nhẹ mảnh khi nằm trong khay (chế độ Khó) để tai lồi/lõm tách rõ, dễ nhìn; khi kéo lên sẽ nở về kích thước thật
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

    // Nền khung ghép trên
    ctx.fillStyle = '#071124';
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.45)';
    ctx.lineWidth = 2;
    ctx.fillRect(boardX, boardY, boardSize, boardSize);
    ctx.strokeRect(boardX, boardY, boardSize, boardSize);

    // Lưới mờ hỗ trợ căn vị trí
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

    // Ảnh gốc mờ khi bấm xem gợi ý
    if (showRefImg && img) {
      ctx.save();
      ctx.globalAlpha = 0.4;
      ctx.drawImage(img, boardX, boardY, boardSize, boardSize);
      ctx.restore();
    }

    // Nền khay mảnh ghép phía dưới
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(6, trayY, canvasW - 12, trayH, 12);
    ctx.fill();
    ctx.stroke();

    // Vẽ các mảnh theo thứ tự zIndex (mảnh đã khóa vẽ dưới cùng)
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

  // Nạp ảnh & khởi tạo kích thước responsive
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

    // Nếu đang ở trong khay thì phóng về kích thước thật quanh con trỏ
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

    // Chạm nhanh 2 mảnh rời nhau để hoán đổi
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

    // Kiểm tra hút khớp vào đúng vị trí trên khung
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

    // Nếu đang có 2 thẻ mở chưa kịp úp -> úp ngay lập tức để người chơi bấm liên tục không bị khựng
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

  // Xáo trộn có kiểm tra chống vón cục (không để sẵn ống nào đồng nhất cả 4 tầng hoặc quá nhiều cặp liền kề)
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
    tubes.push([], []); // Giữ 2 ống trống xoay xở hợp lý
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

    // Đếm số tầng cùng màu liên tiếp trên miệng ống nguồn để rót 1 lượt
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
              {/* Miệng ống thủy tinh */}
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
      { id: 'target', r: 2, c: 1, len: 2, dir: 'h' },
      { id: 'b1', r: 0, c: 1, len: 2, dir: 'h' },
      { id: 'b2', r: 2, c: 0, len: 2, dir: 'v' },
      { id: 'b3', r: 0, c: 3, len: 3, dir: 'v' },
      { id: 'b4', r: 3, c: 2, len: 2, dir: 'h' },
      { id: 'b5', r: 1, c: 5, len: 3, dir: 'v' },
      { id: 'b6', r: 4, c: 4, len: 2, dir: 'h' },
      { id: 'b7', r: 5, c: 2, len: 3, dir: 'h' },
      { id: 'b8', r: 0, c: 4, len: 2, dir: 'v' },
    ],
    [
      { id: 'target', r: 2, c: 0, len: 2, dir: 'h' },
      { id: 'b1', r: 1, c: 2, len: 2, dir: 'v' },
      { id: 'b2', r: 0, c: 2, len: 2, dir: 'h' },
      { id: 'b3', r: 0, c: 4, len: 3, dir: 'v' },
      { id: 'b4', r: 3, c: 2, len: 3, dir: 'h' },
      { id: 'b5', r: 4, c: 0, len: 2, dir: 'v' },
      { id: 'b6', r: 3, c: 5, len: 3, dir: 'v' },
      { id: 'b7', r: 5, c: 3, len: 2, dir: 'h' },
      { id: 'b8', r: 1, c: 0, len: 2, dir: 'h' },
    ],
    [
      { id: 'target', r: 2, c: 1, len: 2, dir: 'h' },
      { id: 'b1', r: 1, c: 3, len: 2, dir: 'v' },
      { id: 'b2', r: 3, c: 3, len: 3, dir: 'h' },
      { id: 'b3', r: 0, c: 5, len: 3, dir: 'v' },
      { id: 'b4', r: 0, c: 2, len: 2, dir: 'h' },
      { id: 'b5', r: 4, c: 4, len: 2, dir: 'v' },
      { id: 'b6', r: 5, c: 1, len: 2, dir: 'h' },
      { id: 'b7', r: 1, c: 0, len: 3, dir: 'v' },
      { id: 'b8', r: 3, c: 1, len: 2, dir: 'v' },
    ],
    [
      { id: 'target', r: 2, c: 0, len: 2, dir: 'h' },
      { id: 'b1', r: 0, c: 2, len: 3, dir: 'v' },
      { id: 'b2', r: 3, c: 2, len: 2, dir: 'h' },
      { id: 'b3', r: 1, c: 4, len: 3, dir: 'v' },
      { id: 'b4', r: 4, c: 3, len: 2, dir: 'h' },
      { id: 'b5', r: 0, c: 3, len: 3, dir: 'h' },
      { id: 'b6', r: 3, c: 5, len: 2, dir: 'v' },
      { id: 'b7', r: 0, c: 0, len: 2, dir: 'v' },
      { id: 'b8', r: 5, c: 3, len: 2, dir: 'h' },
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
        {/* Cổng LỐI RA bên phải hàng 3 (index 2) */}
        <div
          className="absolute -right-7 top-[33.333%] h-[16.666%] flex items-center text-[10px] font-black text-emerald-400 tracking-tighter animate-pulse pointer-events-none"
        >
          RA»
        </div>

        <div
          ref={boardRef}
          className="relative w-full aspect-square bg-slate-950 rounded-2xl border-2 border-cyan-500/40 overflow-hidden touch-none"
        >
          {/* Lưới nền 6×6 */}
          <div className="absolute inset-0 grid grid-cols-6 grid-rows-6 pointer-events-none">
            {Array.from({ length: 36 }).map((_, i) => (
              <div key={i} className="border border-slate-800/70" />
            ))}
          </div>

          {/* Vạch phát sáng lối thoát */}
          <div className="absolute right-0 top-[33.333%] w-1.5 h-[16.666%] bg-emerald-400 shadow-[0_0_12px_#34d399] pointer-events-none" />

          {/* Các khối vật cản & Phi Cơ Đỏ */}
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
// 10. TRÒ 6: HẢI CHIẾN 1v1 (BATTLESHIP 7×7)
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

function BattleshipGame({ difficulty = 'medium', puzzleSeed = 0, onComplete, onProgress }) {
  const [{ grid, ships }, setFleet] = useState(() => generateFleet7x7(difficulty));
  const [shots, setShots] = useState({});
  const [radarLeft, setRadarLeft] = useState(1);
  const [radarMode, setRadarMode] = useState(false);
  const [radarHints, setRadarHints] = useState([]);
  const [finished, setFinished] = useState(false);

  const onProgressRef = useRef(onProgress);
  const onCompleteRef = useRef(onComplete);
  useEffect(() => { onProgressRef.current = onProgress; }, [onProgress]);
  useEffect(() => { onCompleteRef.current = onComplete; }, [onComplete]);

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
    onProgressRef.current?.(totalShipCells > 0 ? Math.round((hitCount / totalShipCells) * 100) : 0);
  }, [hitCount, totalShipCells]);

  const handleFire = (idx) => {
    if (finished) return;
    if (radarMode && radarLeft > 0) {
      sfx.radarScan();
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
      sfx.missWater();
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
          <RadarIcon className="w-3.5 h-3.5" /> {radarMode ? 'Chọn ô quét' : `Radar (${radarLeft})`}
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
              {st === 'hit' ? <FlameIcon className="w-4 h-4" /> : st === 'miss' ? '•' : isHint ? '!' : ''}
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
  roundCfg,
  timeLeft,
  elapsedInRound,
  myProgress,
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

  // Tự tính số lượng người chơi tối đa vừa khít chiều cao màn hình khi tắt Chat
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

  // Auto-scroll chat & đếm tin nhắn chưa đọc khi đang tắt chat
  useEffect(() => {
    if (chatOpen) {
      setUnreadCount(0);
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    } else if (messages.length > prevMsgLenRef.current) {
      setUnreadCount((c) => c + (messages.length - prevMsgLenRef.current));
    }
    prevMsgLenRef.current = messages.length;
  }, [messages.length, chatOpen]);

  // Sắp xếp động theo % hoàn thành giảm dần, bằng nhau thì ai đạt sớm hơn xếp trên
  const rankedPlayers = useMemo(() => {
    const list = [...players];
    list.sort((a, b) => {
      const pa = a.id === myUid ? Math.max(a.roundProgress || 0, myProgress) : (a.roundProgress || 0);
      const pb = b.id === myUid ? Math.max(b.roundProgress || 0, myProgress) : (b.roundProgress || 0);
      if (pb !== pa) return pb - pa;
      return (a.progressUpdatedAt || a.joinedAt || 0) - (b.progressUpdatedAt || b.joinedAt || 0);
    });
    return list;
  }, [players, myUid, myProgress]);

  // Ghi nhận hiệu ứng vượt hạng ▲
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

  const completedCount = rankedPlayers.filter((p) => (p.roundProgress || 0) >= 100 && !p.eliminated).length;
  const eliminatedCount = rankedPlayers.filter((p) => p.eliminated).length;
  const activeCount = Math.max(0, rankedPlayers.length - eliminatedCount);
  const solvingCount = Math.max(0, activeCount - completedCount);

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
      {/* THANH TIÊU ĐỀ + ĐỒNG HỒ GIỮA TRÊN CÙNG */}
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

        {/* Đồng hồ đếm ngược đặt chính giữa */}
        <div className="flex items-center gap-1.5 px-4 py-1 rounded-full bg-[#060d1c] border border-cyan-400/50 text-cyan-300 font-black text-base tracking-wider shadow-[0_0_14px_rgba(34,211,238,0.2)]">
          <ClockIcon className="w-4 h-4 text-amber-400" />
          {formatSeconds(timeLeft)}
        </div>

        {/* Nút điều khiển bên phải */}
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
              Vòng tiếp →
            </button>
          )}
        </div>
      </header>

      {/* NỘI DUNG 3 CỘT */}
      <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-[220px_1fr_270px] lg:grid-cols-[240px_1fr_290px] gap-2.5">
        {/* CỘT TRÁI: THÔNG TIN VÒNG + HƯỚNG DẪN */}
        <aside className="hidden md:flex flex-col gap-2.5 min-h-0 overflow-hidden">
          <div className="rounded-2xl bg-[#0b162b] border border-slate-800 p-3.5">
            <h3 className="text-[11px] font-black text-cyan-400 uppercase tracking-wider mb-1">
              THÔNG TIN VÒNG
            </h3>
            <p className="text-[11px] text-slate-400 leading-relaxed mb-3">{rules.goal}</p>
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-[#071020] border border-slate-800 p-2">
                <div className="text-[10px] text-slate-400 font-bold">Hoàn thành</div>
                <div className="text-lg font-black text-emerald-400">{completedCount}</div>
              </div>
              <div className="rounded-xl bg-[#071020] border border-slate-800 p-2">
                <div className="text-[10px] text-slate-400 font-bold">Đang giải</div>
                <div className="text-lg font-black text-cyan-400">{solvingCount}</div>
              </div>
              <div className="rounded-xl bg-[#071020] border border-slate-800 p-2">
                <div className="text-[10px] text-slate-400 font-bold">Bị loại</div>
                <div className="text-lg font-black text-rose-400">{eliminatedCount}</div>
              </div>
              <div className="rounded-xl bg-[#071020] border border-slate-800 p-2">
                <div className="text-[10px] text-slate-400 font-bold">Còn lại</div>
                <div className="text-lg font-black text-amber-400">{activeCount}</div>
              </div>
            </div>
          </div>

          <div className="flex-1 min-h-0 rounded-2xl bg-[#0b162b] border border-slate-800 p-3.5 overflow-y-auto">
            <h3 className="text-[11px] font-black text-amber-400 uppercase tracking-wider mb-2.5">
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
        </aside>

        {/* CỘT GIỮA: BÀN CHƠI CHÍNH */}
        <section className="min-h-0 rounded-2xl bg-[#0a1428] border border-cyan-500/20 p-2.5 sm:p-3 flex flex-col items-center justify-center overflow-hidden">
          {children}
        </section>

        {/* CỘT PHẢI: MỨC ĐỘ HOÀN THÀNH + KHUNG CHAT REALTIME */}
        <aside className="flex flex-col gap-2 min-h-0 overflow-hidden">
          {/* Bảng Mức độ hoàn thành */}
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

            {/* Thanh tiến độ cá nhân */}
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

            {/* Danh sách xếp hạng động */}
            <div className="space-y-1.5 overflow-hidden">
              {displayedPlayers.map((p, idx) => {
                const av = AVATARS.find((a) => a.id === p.avatar) || AVATARS[0];
                const pct = p.id === myUid ? Math.max(p.roundProgress || 0, myProgress) : (p.roundProgress || 0);
                const isMe = p.id === myUid;
                const climbed = Boolean(climbedIds[p.id]);
                return (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between px-2.5 py-1.5 rounded-xl border transition-all duration-300 ${
                      climbed
                        ? 'bg-emerald-500/20 border-emerald-400 scale-[1.02]'
                        : isMe
                        ? 'bg-cyan-500/15 border-cyan-400/60'
                        : 'bg-[#071020] border-slate-800/90'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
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
                    <span className="text-xs font-black text-cyan-300 shrink-0 ml-1">
                      {pct}%
                    </span>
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

          {/* Khung Chat Realtime hoặc nút mở lại */}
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

  // Điều khiển âm thanh & nhạc nền ở góc trên bên phải màn hình chính
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(80);
  const [bgmEnabled, setBgmEnabled] = useState(true);
  const [showAudioPopover, setShowAudioPopover] = useState(false);

  // Màn hình: home | host_setup | lobby | playing | results
  const [view, setView] = useState('home');

  // Trạng thái Người chơi (Home)
  const [pinInput, setPinInput] = useState('');
  const [authTab, setAuthTab] = useState('quick');
  const [playerName, setPlayerName] = useState('Huynh Đệ 01');
  const [selectedAvatar, setSelectedAvatar] = useState(AVATARS[0].id);

  // Cổng Quản Trị (Host)
  const [logoClicks, setLogoClicks] = useState(0);
  const [showHostAuth, setShowHostAuth] = useState(false);
  const [hostPasswordInput, setHostPasswordInput] = useState('');
  const [savedHostPassword, setSavedHostPassword] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.localStorage.getItem('hdtt_host_pw') || DEFAULT_HOST_PASSWORD;
    }
    return DEFAULT_HOST_PASSWORD;
  });

  // Modal Đổi mật khẩu Host (bấm icon bánh răng trong Cổng Quản Trị)
  const [showHostPwModal, setShowHostPwModal] = useState(false);
  const [oldPwInput, setOldPwInput] = useState('');
  const [newPwInput, setNewPwInput] = useState('');
  const [confirmPwInput, setConfirmPwInput] = useState('');

  const [hostName, setHostName] = useState('Huynh Đệ 01');
  const [hostJoinsPlay, setHostJoinsPlay] = useState(true);
  const [maxPlayers, setMaxPlayers] = useState(16);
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
  const [messages, setMessages] = useState([]);
  const [copied, setCopied] = useState(false);
  const [spectating, setSpectating] = useState(false);
  const [returnLobbyCountdown, setReturnLobbyCountdown] = useState(10);

  // Trạng thái Vòng Đang Chơi
  const [timeLeft, setTimeLeft] = useState(180);
  const [elapsedInRound, setElapsedInRound] = useState(0);
  const [myProgress, setMyProgress] = useState(0);
  const [roundDone, setRoundDone] = useState(false);

  // Toast
  const [toast, setToast] = useState(null);
  const toastRef = useRef(null);
  const fileInputRef = useRef(null);
  const lastUploadedPctRef = useRef(-1);

  const showToast = useCallback((msg) => {
    setToast(msg);
    if (toastRef.current) clearTimeout(toastRef.current);
    toastRef.current = setTimeout(() => setToast(null), 4000);
  }, []);

  // Đồng bộ âm lượng & nhạc nền không lời xuyên suốt toàn bộ game (chỉ bật/tắt ở màn hình chính)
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

  // Tự động kích hoạt nhạc nền xuyên suốt ngay từ lần chạm/nhấn đầu tiên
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

  // Dừng nhạc nền khi đóng ứng dụng
  useEffect(() => {
    return () => sfx.stopMenuBgm();
  }, []);

  // Tự động bo tròn & làm trong suốt Favicon (/logo.png) trên tab trình duyệt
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

  // Đăng nhập ẩn danh Firebase & tải mật khẩu Host đã lưu (nếu có)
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

  // Tự điền PIN từ link mời ?pin=XXXXXX
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const p = new URLSearchParams(window.location.search).get('pin');
    if (p && /^\d{6}$/.test(p)) setPinInput(p);
  }, []);

  // Lắng nghe phòng, người chơi và tin nhắn chat real-time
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
        // Nếu Host đang mở Cổng Quản Trị để chỉnh lại phòng hiện tại thì không tự kéo về lobby
        setView((curr) => {
          if (curr === 'host_setup' && data.status === 'lobby') return 'host_setup';
          if (data.status === 'lobby') return 'lobby';
          if (data.status === 'playing') return 'playing';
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

  // Reset bộ đếm khi sang vòng mới
  useEffect(() => {
    if (view === 'playing' && activeRoundCfg) {
      setRoundDone(false);
      setMyProgress(0);
      lastUploadedPctRef.current = -1;
      setTimeLeft(activeRoundCfg.duration || 180);
      setElapsedInRound(0);
    }
  }, [view, currentRoundIdx, activeRoundCfg?.id, activePuzzleSeed]);

  // Đồng hồ đếm ngược trong vòng thi đấu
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

  // Tự động đưa cả phòng trở lại Phòng chờ sau khi kết thúc bảng vàng chung cuộc (10 giây)
  const handleReturnRoomToLobby = useCallback(async () => {
    if (!isHost || !roomPin || !db) return;
    try {
      const nextSeed = generateRoomPuzzleSeed(roomData?.puzzleSeed || lastPuzzleSeed);
      setLastPuzzleSeed(nextSeed);

      // Reset điểm số và trạng thái bị loại cho tất cả người chơi trong phòng
      await Promise.all(
        players.map((p) =>
          updateDoc(getPlayerDocRef(roomPin, p.id), {
            roundsCompleted: 0,
            totalTime: 0,
            roundProgress: 0,
            eliminated: false,
            progressUpdatedAt: Date.now(),
          }).catch(() => {})
        )
      );

      await updateDoc(getRoomDocRef(roomPin), {
        status: 'lobby',
        currentRoundIndex: 0,
        puzzleSeed: nextSeed,
      });
      setSpectating(false);
      showToast('Đã đưa cả phòng về Phòng chờ và reset trạng thái!');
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

      // Nếu Host đang chỉnh sửa phòng hiện tại từ Lobby sau trận đấu -> cập nhật luôn phòng cũ giữ nguyên mã PIN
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
          totalTime: 0,
          roundProgress: 0,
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

  // --------------------------------------------------------------------------
  // HÀM XỬ LÝ NGƯỜI CHƠI, TIẾN ĐỘ, CHAT & PHÒNG ĐẤU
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

      // Kiểm tra giới hạn người chơi tối đa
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
        totalTime: 0,
        roundProgress: 0,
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

  // Cập nhật % tiến độ real-time lên Firestore (không làm re-mount game board)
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
        roundProgress: 100,
        progressUpdatedAt: Date.now(),
      });
    } catch (err) {
      console.error('Update progress error:', err);
    }
  }, [roomPin, user, players, elapsedInRound]);

  const handleNextRound = async () => {
    if (!isHost || !roomPin || !roomData) return;
    sfx.click();
    const nextIdx = (roomData.currentRoundIndex || 0) + 1;
    const totalR = roomData.rounds?.length || 1;

    // Nếu là chế độ Loại trực tiếp: loại nhóm cuối nếu phòng > 2 người đang còn sống
    if (roomData.mode === 'elimination' && nextIdx < totalR) {
      const alive = players.filter((p) => !p.eliminated);
      if (alive.length > 2) {
        const sortedAlive = [...alive].sort((a, b) => {
          if ((b.roundProgress || 0) !== (a.roundProgress || 0)) {
            return (b.roundProgress || 0) - (a.roundProgress || 0);
          }
          return (a.progressUpdatedAt || 0) - (b.progressUpdatedAt || 0);
        });
        const keepCount = Math.max(2, Math.ceil(sortedAlive.length * 0.6));
        const toEliminate = sortedAlive.slice(keepCount);
        await Promise.all(
          toEliminate.map((p) =>
            updateDoc(getPlayerDocRef(roomPin, p.id), { eliminated: true }).catch(() => {})
          )
        );
      }
    }

    if (nextIdx >= totalR) {
      await updateDoc(getRoomDocRef(roomPin), { status: 'finished' });
    } else {
      // Reset tiến độ vòng mới cho mọi người
      await Promise.all(
        players.map((p) =>
          updateDoc(getPlayerDocRef(roomPin, p.id), { roundProgress: 0 }).catch(() => {})
        )
      );
      await updateDoc(getRoomDocRef(roomPin), { currentRoundIndex: nextIdx });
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
    <div className="min-h-screen font-sans flex flex-col bg-[#050b18] text-slate-100 relative overflow-x-hidden">
      {/* Nút Chỉnh âm thanh ở góc trên bên phải màn hình chính */}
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

      {/* Toast thông báo */}
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-slate-900/95 text-white border border-cyan-400/50 shadow-2xl text-xs sm:text-sm font-bold text-center max-w-[90vw]">
          {toast}
        </div>
      )}

      {/* ==================================================================== */}
      {/* VIEW 1: MÀN HÌNH CHÍNH CYBER ARENA (KHÔNG CÒN PHẦN LUYỆN TẬP)        */}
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
      {/* VIEW 2: CỔNG QUẢN TRỊ (CÓ BÁNH RĂNG ĐỔI MẬT KHẨU + SỐ NGƯỜI TỐI ĐA) */}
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
              {/* Tên Host */}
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

              {/* Cài đặt số lượng người chơi tối đa */}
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

              {/* Chế độ giải đấu */}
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
                    onClick={() => { sfx.click(); setTournamentMode('total_time'); }}
                    className={`text-left p-2.5 rounded-xl border transition-all ${
                      tournamentMode === 'total_time'
                        ? 'bg-amber-500/15 border-amber-400'
                        : 'bg-[#091120] border-slate-700/80 hover:border-slate-600'
                    }`}
                  >
                    <div className="font-extrabold text-xs text-white">Tổng thời gian</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">Không loại, cộng giờ</div>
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
                        onChange={(e) => updateRoundField(idx, 'difficulty', e.target.value)}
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
          <div className="w-full max-w-xl rounded-3xl bg-[#0a1324] border border-cyan-500/30 p-6 text-center shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <span className="px-3 py-1 rounded-full bg-cyan-500/15 text-cyan-300 text-xs font-extrabold border border-cyan-500/30">
                {roomData?.mode === 'elimination' ? 'Loại trực tiếp' : 'Tổng thời gian'}
              </span>
              <div className="flex items-center gap-2">
                {isHost && (
                  <button
                    type="button"
                    onClick={() => { sfx.click(); setView('host_setup'); }}
                    className="flex items-center gap-1 px-3 py-1 rounded-full bg-amber-500/15 text-amber-300 text-xs font-bold border border-amber-500/30 hover:bg-amber-500/25"
                  >
                    <SettingsIcon className="w-3.5 h-3.5" /> Tùy chỉnh giải
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleCancelToHome}
                  className="flex items-center gap-1 px-3 py-1 rounded-full bg-rose-500/15 text-rose-300 text-xs font-bold border border-rose-500/30 hover:bg-rose-500/25"
                >
                  <LogOutIcon className="w-3.5 h-3.5" /> Thoát phòng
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
                {copied ? <CheckIcon className="w-4 h-4 text-emerald-400" /> : <CopyIcon className="w-4 h-4" />}
                {copied ? 'Đã copy link mời!' : 'Copy Link Mời Bạn Bè'}
              </button>
            </div>

            <div className="rounded-2xl bg-[#111c30] border border-slate-800 p-4 mb-5">
              <div className="flex items-center justify-between text-xs font-extrabold text-slate-400 mb-3">
                <span className="flex items-center gap-1.5">
                  <UsersIcon className="w-4 h-4 text-cyan-400" /> Người chơi ({players.length}/{roomData?.maxPlayers || maxPlayers})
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
                      {p.isHost && <CrownIcon className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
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
          roundCfg={activeRoundCfg}
          timeLeft={timeLeft}
          elapsedInRound={elapsedInRound}
          myProgress={myProgress}
          players={players}
          myUid={user?.uid}
          isHost={isHost}
          messages={messages}
          onSendMessage={handleSendChatMessage}
          onNextRound={handleNextRound}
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
      {/* VIEW 5: BẢNG VÀNG CHUNG CUỘC (GIỮ NGUYÊN PHÒNG → TỰ VỀ LOBBY)       */}
      {/* ==================================================================== */}
      {view === 'results' && (
        <main className="flex-1 flex flex-col items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-3xl bg-[#0a1324] border border-amber-500/30 p-6 text-center shadow-2xl">
            <TrophyIcon className="w-14 h-14 text-amber-400 mx-auto mb-2" />
            <h2 className="text-2xl font-black text-white">BẢNG VÀNG CHUNG CUỘC</h2>
            <p className="text-xs text-slate-400 mb-5">
              Phòng {roomPin} • Tự động về Phòng chờ sau <strong className="text-cyan-400">{returnLobbyCountdown}s</strong>
            </p>

            <div className="space-y-2.5 mb-6 max-h-[300px] overflow-y-auto pr-1">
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
