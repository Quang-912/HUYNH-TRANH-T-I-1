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
      this.
