import React, { useState, useEffect, useMemo, useRef } from 'react';
import { initializeApp, getApps } from 'firebase/app';
import { getAuth, signInAnonymously as firebaseSignInAnonymously, onAuthStateChanged as firebaseOnAuthStateChanged } from 'firebase/auth';
import { getFirestore, doc as firebaseDoc, getDoc as firebaseGetDoc, setDoc as firebaseSetDoc, updateDoc as firebaseUpdateDoc, onSnapshot as firebaseOnSnapshot } from 'firebase/firestore';
import {
  Trophy, Users, Gavel, Shield, Play, FastForward, CheckCircle, Clock,
  DollarSign, Award, Search, Plus, UserPlus, ArrowRight, RotateCcw,
  Sparkles, Calendar, BarChart3, ChevronRight, Lock, AlertCircle, Crown,
  Sliders, Activity, Zap, Eye
} from 'lucide-react';

// ============================================================================
// HYBRID STORAGE: Firebase for cross-device multiplayer when configured;
// otherwise local browser storage for solo/local testing.
// ============================================================================
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || ''
};
const firebaseEnabled = Boolean(firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.projectId && firebaseConfig.appId);
const firebaseApp = firebaseEnabled ? (getApps().length ? getApps()[0] : initializeApp(firebaseConfig)) : null;
const auth = firebaseApp ? getAuth(firebaseApp) : { currentUser: null };
const db = firebaseApp ? getFirestore(firebaseApp) : {};
const appId = import.meta.env.VITE_GAME_APP_ID || 'pitchside-fc27-dynasty';

const LOCAL_UID_KEY = 'pitchside-pro-manager-id';
const getLocalUid = () => {
  let uid = localStorage.getItem(LOCAL_UID_KEY);
  if (!uid) { uid = `local-${Math.random().toString(36).slice(2, 12)}`; localStorage.setItem(LOCAL_UID_KEY, uid); }
  return uid;
};
const roomListeners = new Map();
const localDoc = (...parts) => ({ key: parts.join('/') });
const readRoom = (ref) => { try { return JSON.parse(localStorage.getItem(`pitchside-room:${ref.key}`) || 'null'); } catch { return null; } };
const emitRoom = (ref, data) => (roomListeners.get(ref.key) || []).forEach(fn => fn({ exists: () => !!data, data: () => data ? structuredClone(data) : undefined }));
const localSetDoc = async (ref, data) => { localStorage.setItem(`pitchside-room:${ref.key}`, JSON.stringify(data)); emitRoom(ref, data); };
const localGetDoc = async (ref) => { const data = readRoom(ref); return { exists: () => !!data, data: () => data ? structuredClone(data) : undefined }; };
const localUpdateDoc = async (ref, updates) => {
  const data = readRoom(ref);
  if (!data) throw new Error('Room not found in this browser.');
  for (const [path, value] of Object.entries(updates)) {
    const keys = path.split('.'); let target = data;
    for (const key of keys.slice(0, -1)) target = target[key] ??= {};
    target[keys[keys.length - 1]] = value;
  }
  await localSetDoc(ref, data);
};
const localOnSnapshot = (ref, next, error) => {
  try {
    const listeners = roomListeners.get(ref.key) || []; listeners.push(next); roomListeners.set(ref.key, listeners);
    const data = readRoom(ref); next({ exists: () => !!data, data: () => data ? structuredClone(data) : undefined });
    return () => { const current = roomListeners.get(ref.key) || []; roomListeners.set(ref.key, current.filter(fn => fn !== next)); };
  } catch (err) { if (error) error(err); return () => {}; }
};
const doc = (firestore, ...parts) => firebaseEnabled ? firebaseDoc(firestore, ...parts) : localDoc(...parts);
const setDoc = (...args) => firebaseEnabled ? firebaseSetDoc(...args) : localSetDoc(...args);
const getDoc = (...args) => firebaseEnabled ? firebaseGetDoc(...args) : localGetDoc(...args);
const updateDoc = (...args) => firebaseEnabled ? firebaseUpdateDoc(...args) : localUpdateDoc(...args);
const onSnapshot = (...args) => firebaseEnabled ? firebaseOnSnapshot(...args) : localOnSnapshot(...args);
const signInAnonymously = async () => {
  if (firebaseEnabled) return firebaseSignInAnonymously(auth);
  auth.currentUser = { uid: getLocalUid() };
  return { user: auth.currentUser };
};
const onAuthStateChanged = (_auth, callback) => {
  if (firebaseEnabled) return firebaseOnAuthStateChanged(auth, callback);
  const timer = window.setTimeout(() => callback(auth.currentUser || { uid: getLocalUid() }), 0);
  return () => window.clearTimeout(timer);
};
if (!firebaseEnabled) {
  window.addEventListener('storage', (event) => {
    if (event.key?.startsWith('pitchside-room:')) {
      const key = event.key.slice('pitchside-room:'.length);
      const data = (() => { try { return JSON.parse(event.newValue || 'null'); } catch { return null; } })();
      (roomListeners.get(key) || []).forEach(fn => fn({ exists: () => !!data, data: () => data ? structuredClone(data) : undefined }));
    }
  });
}

// ============================================================================
// EA SPORTS FC™ 27 ratings sourced from the public player ratings dataset.
// ============================================================================
const FC27_TOP_100 = [
  // MARQUEE TIER 1 (89 - 91 OVR)
  { id: 'fc1', name: 'Kylian Mbappé', pos: 'FWD', age: 27, ovr: 91, pac: 97, sho: 90, pas: 81, dri: 92, def: 36, phy: 78, basePrice: 48 },
  { id: 'fc2', name: 'Erling Haaland', pos: 'FWD', age: 26, ovr: 91, pac: 88, sho: 93, pas: 68, dri: 81, def: 45, phy: 88, basePrice: 48 },
  { id: 'fc3', name: 'Lamine Yamal', pos: 'FWD', age: 19, ovr: 90, pac: 90, sho: 83, pas: 86, dri: 93, def: 28, phy: 62, basePrice: 46 },
  { id: 'fc4', name: 'Harry Kane', pos: 'FWD', age: 33, ovr: 90, pac: 68, sho: 93, pas: 85, dri: 83, def: 49, phy: 83, basePrice: 38 },
  { id: 'fc5', name: 'Ousmane Dembélé', pos: 'FWD', age: 29, ovr: 90, pac: 94, sho: 84, pas: 84, dri: 92, def: 37, phy: 63, basePrice: 40 },
  { id: 'fc6', name: 'Rodri', pos: 'MID', age: 30, ovr: 90, pac: 66, sho: 80, pas: 87, dri: 84, def: 88, phy: 85, basePrice: 40 },
  { id: 'fc7', name: 'Jude Bellingham', pos: 'MID', age: 23, ovr: 90, pac: 81, sho: 87, pas: 84, dri: 89, def: 78, phy: 84, basePrice: 45 },
  { id: 'fc8', name: 'Thibaut Courtois', pos: 'GK', age: 34, ovr: 90, pac: 86, sho: 89, pas: 77, dri: 90, def: 47, phy: 86, basePrice: 28 },
  { id: 'fc9', name: 'Vitinha', pos: 'MID', age: 26, ovr: 89, pac: 76, sho: 81, pas: 89, dri: 91, def: 74, phy: 71, basePrice: 38 },
  { id: 'fc10', name: 'Gianluigi Donnarumma', pos: 'GK', age: 27, ovr: 89, pac: 90, sho: 85, pas: 74, dri: 90, def: 52, phy: 86, basePrice: 30 },
  { id: 'fc11', name: 'Gabriel', pos: 'DEF', age: 28, ovr: 89, pac: 71, sho: 52, pas: 64, dri: 64, def: 89, phy: 88, basePrice: 34 },
  { id: 'fc12', name: 'Willian Pacho', pos: 'DEF', age: 24, ovr: 89, pac: 82, sho: 42, pas: 72, dri: 74, def: 89, phy: 85, basePrice: 35 },
  { id: 'fc13', name: 'Bruno Fernandes', pos: 'MID', age: 31, ovr: 89, pac: 74, sho: 86, pas: 90, dri: 85, def: 69, phy: 76, basePrice: 34 },
  { id: 'fc14', name: 'Vini Jr.', pos: 'FWD', age: 26, ovr: 89, pac: 95, sho: 84, pas: 82, dri: 92, def: 29, phy: 69, basePrice: 42 },
  { id: 'fc15', name: 'Pedri', pos: 'MID', age: 23, ovr: 89, pac: 78, sho: 74, pas: 88, dri: 91, def: 74, phy: 68, basePrice: 39 },
  { id: 'fc16', name: 'Raphinha', pos: 'FWD', age: 29, ovr: 89, pac: 91, sho: 85, pas: 85, dri: 88, def: 54, phy: 75, basePrice: 36 },
  { id: 'fc17', name: 'Mohamed Salah', pos: 'FWD', age: 34, ovr: 89, pac: 88, sho: 88, pas: 83, dri: 89, def: 45, phy: 75, basePrice: 33 },
  { id: 'fc18', name: 'Virgil van Dijk', pos: 'DEF', age: 35, ovr: 89, pac: 76, sho: 60, pas: 72, dri: 72, def: 89, phy: 86, basePrice: 28 },
  { id: 'fc19', name: 'Alisson', pos: 'GK', age: 33, ovr: 89, pac: 86, sho: 85, pas: 85, dri: 89, def: 55, phy: 90, basePrice: 27 },
  { id: 'fc20', name: 'Federico Valverde', pos: 'MID', age: 28, ovr: 89, pac: 88, sho: 84, pas: 85, dri: 84, def: 82, phy: 85, basePrice: 37 },

  // MARQUEE TIER 2 (87 - 88 OVR)
  { id: 'fc21', name: 'Achraf Hakimi', pos: 'DEF', age: 27, ovr: 88, pac: 94, sho: 79, pas: 82, dri: 84, def: 80, phy: 80, basePrice: 33 },
  { id: 'fc22', name: 'Nuno Mendes', pos: 'DEF', age: 24, ovr: 88, pac: 94, sho: 68, pas: 80, dri: 85, def: 82, phy: 81, basePrice: 33 },
  { id: 'fc23', name: 'William Saliba', pos: 'DEF', age: 25, ovr: 88, pac: 81, sho: 42, pas: 71, dri: 74, def: 89, phy: 84, basePrice: 33 },
  { id: 'fc24', name: 'Alessandro Bastoni', pos: 'DEF', age: 27, ovr: 88, pac: 76, sho: 46, pas: 78, dri: 77, def: 89, phy: 84, basePrice: 32 },
  { id: 'fc25', name: 'Florian Wirtz', pos: 'MID', age: 23, ovr: 88, pac: 82, sho: 82, pas: 88, dri: 91, def: 52, phy: 66, basePrice: 36 },
  { id: 'fc26', name: 'Jamal Musiala', pos: 'MID', age: 23, ovr: 88, pac: 85, sho: 82, pas: 83, dri: 92, def: 58, phy: 65, basePrice: 36 },
  { id: 'fc27', name: 'Lautaro Martínez', pos: 'FWD', age: 28, ovr: 88, pac: 82, sho: 88, pas: 76, dri: 86, def: 54, phy: 84, basePrice: 33 },
  { id: 'fc28', name: 'Bukayo Saka', pos: 'FWD', age: 24, ovr: 88, pac: 86, sho: 84, pas: 85, dri: 89, def: 62, phy: 72, basePrice: 35 },
  { id: 'fc29', name: 'Cole Palmer', pos: 'MID', age: 24, ovr: 88, pac: 79, sho: 85, pas: 87, dri: 88, def: 52, phy: 68, basePrice: 34 },
  { id: 'fc30', name: 'Declan Rice', pos: 'MID', age: 27, ovr: 88, pac: 75, sho: 74, pas: 84, dri: 81, def: 86, phy: 85, basePrice: 32 },
  { id: 'fc31', name: 'Kevin De Bruyne', pos: 'MID', age: 35, ovr: 88, pac: 66, sho: 85, pas: 93, dri: 85, def: 62, phy: 74, basePrice: 25 },
  { id: 'fc32', name: 'Jan Oblak', pos: 'GK', age: 33, ovr: 88, pac: 86, sho: 89, pas: 78, dri: 87, def: 46, phy: 88, basePrice: 24 },
  { id: 'fc33', name: 'David Raya', pos: 'GK', age: 30, ovr: 88, pac: 87, sho: 85, pas: 87, dri: 88, def: 54, phy: 85, basePrice: 25 },
  { id: 'fc34', name: 'Rúben Dias', pos: 'DEF', age: 29, ovr: 87, pac: 67, sho: 42, pas: 70, dri: 69, def: 88, phy: 86, basePrice: 28 },
  { id: 'fc35', name: 'Jules Koundé', pos: 'DEF', age: 27, ovr: 87, pac: 84, sho: 52, pas: 76, dri: 79, def: 87, phy: 81, basePrice: 29 },
  { id: 'fc36', name: 'Nicolò Barella', pos: 'MID', age: 29, ovr: 87, pac: 81, sho: 79, pas: 85, dri: 86, def: 81, phy: 77, basePrice: 29 },
  { id: 'fc37', name: 'Martin Ødegaard', pos: 'MID', age: 27, ovr: 87, pac: 74, sho: 81, pas: 89, dri: 88, def: 65, phy: 66, basePrice: 30 },
  { id: 'fc38', name: 'Alexander Isak', pos: 'FWD', age: 26, ovr: 87, pac: 86, sho: 87, pas: 75, dri: 86, def: 42, phy: 76, basePrice: 31 },
  { id: 'fc39', name: 'Julián Álvarez', pos: 'FWD', age: 26, ovr: 87, pac: 84, sho: 86, pas: 81, dri: 86, def: 58, phy: 77, basePrice: 30 },
  { id: 'fc40', name: 'Khvicha Kvaratskhelia', pos: 'FWD', age: 25, ovr: 87, pac: 87, sho: 82, pas: 82, dri: 90, def: 46, phy: 74, basePrice: 30 },
  { id: 'fc41', name: 'Viktor Gyökeres', pos: 'FWD', age: 28, ovr: 87, pac: 86, sho: 88, pas: 73, dri: 82, def: 41, phy: 89, basePrice: 30 },
  { id: 'fc42', name: 'Robert Lewandowski', pos: 'FWD', age: 37, ovr: 87, pac: 71, sho: 89, pas: 79, dri: 84, def: 44, phy: 82, basePrice: 21 },
  { id: 'fc43', name: 'Michael Olise', pos: 'FWD', age: 24, ovr: 87, pac: 84, sho: 82, pas: 86, dri: 89, def: 48, phy: 68, basePrice: 31 },
  { id: 'fc44', name: 'João Neves', pos: 'MID', age: 21, ovr: 87, pac: 79, sho: 74, pas: 85, dri: 87, def: 83, phy: 79, basePrice: 32 },
  { id: 'fc45', name: 'Marc Guéhi', pos: 'DEF', age: 26, ovr: 87, pac: 80, sho: 44, pas: 73, dri: 74, def: 87, phy: 83, basePrice: 28 },
  { id: 'fc46', name: 'Gregor Kobel', pos: 'GK', age: 28, ovr: 87, pac: 87, sho: 85, pas: 73, dri: 88, def: 45, phy: 86, basePrice: 23 },
  { id: 'fc47', name: 'Mike Maignan', pos: 'GK', age: 31, ovr: 87, pac: 86, sho: 84, pas: 85, dri: 87, def: 51, phy: 85, basePrice: 23 },
  { id: 'fc48', name: 'Emiliano Martínez', pos: 'GK', age: 33, ovr: 87, pac: 86, sho: 84, pas: 83, dri: 86, def: 56, phy: 87, basePrice: 22 },

  // CORE STARS TIER 3 (85 - 86 OVR)
  { id: 'fc49', name: 'Trent Alexander-Arnold', pos: 'DEF', age: 27, ovr: 86, pac: 77, sho: 73, pas: 91, dri: 81, def: 79, phy: 73, basePrice: 26 },
  { id: 'fc50', name: 'Antonio Rüdiger', pos: 'DEF', age: 33, ovr: 86, pac: 81, sho: 55, pas: 71, dri: 69, def: 86, phy: 86, basePrice: 22 },
  { id: 'fc51', name: 'Joško Gvardiol', pos: 'DEF', age: 24, ovr: 86, pac: 81, sho: 64, pas: 77, dri: 79, def: 86, phy: 84, basePrice: 26 },
  { id: 'fc52', name: 'Theo Hernández', pos: 'DEF', age: 28, ovr: 86, pac: 93, sho: 76, pas: 78, dri: 83, def: 79, phy: 84, basePrice: 26 },
  { id: 'fc53', name: 'Federico Dimarco', pos: 'DEF', age: 28, ovr: 86, pac: 82, sho: 79, pas: 86, dri: 82, def: 80, phy: 76, basePrice: 25 },
  { id: 'fc54', name: 'Marquinhos', pos: 'DEF', age: 32, ovr: 86, pac: 77, sho: 54, pas: 75, dri: 74, def: 87, phy: 81, basePrice: 22 },
  { id: 'fc55', name: 'Alexis Mac Allister', pos: 'MID', age: 27, ovr: 86, pac: 71, sho: 82, pas: 86, dri: 84, def: 78, phy: 76, basePrice: 25 },
  { id: 'fc56', name: 'Frenkie de Jong', pos: 'MID', age: 29, ovr: 86, pac: 81, sho: 71, pas: 86, dri: 88, def: 78, phy: 77, basePrice: 25 },
  { id: 'fc57', name: 'Hakan Çalhanoğlu', pos: 'MID', age: 32, ovr: 86, pac: 69, sho: 83, pas: 89, dri: 83, def: 76, phy: 72, basePrice: 22 },
  { id: 'fc58', name: 'Bruno Guimarães', pos: 'MID', age: 28, ovr: 86, pac: 72, sho: 76, pas: 85, dri: 83, def: 81, phy: 82, basePrice: 25 },
  { id: 'fc59', name: 'Ryan Gravenberch', pos: 'MID', age: 24, ovr: 86, pac: 81, sho: 74, pas: 82, dri: 85, def: 81, phy: 82, basePrice: 26 },
  { id: 'fc60', name: 'Moisés Caicedo', pos: 'MID', age: 24, ovr: 86, pac: 78, sho: 68, pas: 80, dri: 81, def: 85, phy: 84, basePrice: 26 },
  { id: 'fc61', name: 'Phil Foden', pos: 'MID', age: 26, ovr: 86, pac: 82, sho: 83, pas: 84, dri: 89, def: 56, phy: 62, basePrice: 26 },
  { id: 'fc62', name: 'Rafael Leão', pos: 'FWD', age: 27, ovr: 86, pac: 94, sho: 81, pas: 79, dri: 88, def: 31, phy: 78, basePrice: 26 },
  { id: 'fc63', name: 'Rodrygo', pos: 'FWD', age: 25, ovr: 86, pac: 88, sho: 81, pas: 81, dri: 88, def: 38, phy: 66, basePrice: 26 },
  { id: 'fc64', name: 'Victor Osimhen', pos: 'FWD', age: 27, ovr: 86, pac: 90, sho: 85, pas: 68, dri: 80, def: 42, phy: 84, basePrice: 26 },
  { id: 'fc65', name: 'Marcus Thuram', pos: 'FWD', age: 29, ovr: 86, pac: 86, sho: 83, pas: 76, dri: 82, def: 45, phy: 85, basePrice: 24 },
  { id: 'fc66', name: 'Nico Williams', pos: 'FWD', age: 24, ovr: 86, pac: 94, sho: 78, pas: 80, dri: 88, def: 38, phy: 68, basePrice: 26 },
  { id: 'fc67', name: 'Ibrahima Konaté', pos: 'DEF', age: 27, ovr: 85, pac: 80, sho: 41, pas: 67, dri: 69, def: 86, phy: 86, basePrice: 22 },
  { id: 'fc68', name: 'Ronald Araújo', pos: 'DEF', age: 27, ovr: 85, pac: 83, sho: 51, pas: 68, dri: 68, def: 86, phy: 85, basePrice: 22 },
  { id: 'fc69', name: 'Éder Militão', pos: 'DEF', age: 28, ovr: 85, pac: 84, sho: 52, pas: 71, dri: 72, def: 86, phy: 83, basePrice: 22 },
  { id: 'fc70', name: 'Pau Cubarsí', pos: 'DEF', age: 19, ovr: 85, pac: 76, sho: 44, pas: 81, dri: 78, def: 85, phy: 78, basePrice: 25 },
  { id: 'fc71', name: 'Dani Carvajal', pos: 'DEF', age: 34, ovr: 85, pac: 77, sho: 61, pas: 79, dri: 79, def: 83, phy: 80, basePrice: 17 },
  { id: 'fc72', name: 'Aurélien Tchouaméni', pos: 'MID', age: 26, ovr: 85, pac: 73, sho: 72, pas: 80, dri: 78, def: 84, phy: 85, basePrice: 22 },
  { id: 'fc73', name: 'Eduardo Camavinga', pos: 'MID', age: 23, ovr: 85, pac: 81, sho: 70, pas: 81, dri: 85, def: 81, phy: 81, basePrice: 23 },
  { id: 'fc74', name: 'Dani Olmo', pos: 'MID', age: 28, ovr: 85, pac: 76, sho: 81, pas: 84, dri: 87, def: 55, phy: 66, basePrice: 22 },
  { id: 'fc75', name: 'Bernardo Silva', pos: 'MID', age: 32, ovr: 85, pac: 72, sho: 77, pas: 85, dri: 90, def: 69, phy: 67, basePrice: 20 },
  { id: 'fc76', name: 'Tijjani Reijnders', pos: 'MID', age: 28, ovr: 85, pac: 80, sho: 80, pas: 84, dri: 85, def: 76, phy: 77, basePrice: 22 },
  { id: 'fc77', name: 'Ademola Lookman', pos: 'FWD', age: 28, ovr: 85, pac: 88, sho: 84, pas: 79, dri: 87, def: 41, phy: 73, basePrice: 22 },
  { id: 'fc78', name: 'Antoine Griezmann', pos: 'FWD', age: 35, ovr: 85, pac: 73, sho: 84, pas: 86, dri: 86, def: 64, phy: 71, basePrice: 17 },
  { id: 'fc79', name: 'Diogo Costa', pos: 'GK', age: 26, ovr: 85, pac: 85, sho: 82, pas: 83, dri: 86, def: 49, phy: 84, basePrice: 20 },
  { id: 'fc80', name: 'Giorgi Mamardashvili', pos: 'GK', age: 25, ovr: 85, pac: 86, sho: 83, pas: 71, dri: 85, def: 46, phy: 86, basePrice: 20 },

  // DEPTH & RISING TALENTS TIER 4 (83 - 84 OVR)
  { id: 'fc81', name: 'Alphonso Davies', pos: 'DEF', age: 25, ovr: 84, pac: 95, sho: 69, pas: 77, dri: 84, def: 77, phy: 78, basePrice: 20 },
  { id: 'fc82', name: 'Micky van de Ven', pos: 'DEF', age: 25, ovr: 84, pac: 91, sho: 48, pas: 69, dri: 73, def: 84, phy: 82, basePrice: 20 },
  { id: 'fc83', name: 'Cristian Romero', pos: 'DEF', age: 28, ovr: 84, pac: 75, sho: 50, pas: 67, dri: 68, def: 85, phy: 84, basePrice: 19 },
  { id: 'fc84', name: 'Gleison Bremer', pos: 'DEF', age: 29, ovr: 84, pac: 78, sho: 51, pas: 63, dri: 66, def: 85, phy: 86, basePrice: 19 },
  { id: 'fc85', name: 'Jeremie Frimpong', pos: 'DEF', age: 25, ovr: 84, pac: 94, sho: 72, pas: 77, dri: 85, def: 74, phy: 69, basePrice: 20 },
  { id: 'fc86', name: 'Dean Huijsen', pos: 'DEF', age: 21, ovr: 84, pac: 77, sho: 56, pas: 79, dri: 76, def: 84, phy: 81, basePrice: 21 },
  { id: 'fc87', name: 'Gavi', pos: 'MID', age: 22, ovr: 84, pac: 78, sho: 69, pas: 81, dri: 85, def: 79, phy: 78, basePrice: 21 },
  { id: 'fc88', name: 'Xavi Simons', pos: 'MID', age: 23, ovr: 84, pac: 85, sho: 79, pas: 82, dri: 87, def: 54, phy: 65, basePrice: 21 },
  { id: 'fc89', name: 'Sandro Tonali', pos: 'MID', age: 26, ovr: 84, pac: 80, sho: 75, pas: 82, dri: 81, def: 81, phy: 83, basePrice: 19 },
  { id: 'fc90', name: 'Enzo Fernández', pos: 'MID', age: 25, ovr: 84, pac: 73, sho: 77, pas: 85, dri: 82, def: 78, phy: 77, basePrice: 19 },
  { id: 'fc91', name: 'Dominik Szoboszlai', pos: 'MID', age: 25, ovr: 84, pac: 82, sho: 83, pas: 84, dri: 82, def: 67, phy: 79, basePrice: 19 },
  { id: 'fc92', name: 'Warren Zaïre-Emery', pos: 'MID', age: 20, ovr: 84, pac: 81, sho: 73, pas: 81, dri: 83, def: 79, phy: 81, basePrice: 21 },
  { id: 'fc93', name: 'Ollie Watkins', pos: 'FWD', age: 30, ovr: 84, pac: 84, sho: 83, pas: 74, dri: 80, def: 46, phy: 79, basePrice: 18 },
  { id: 'fc94', name: 'Cody Gakpo', pos: 'FWD', age: 27, ovr: 84, pac: 84, sho: 82, pas: 79, dri: 83, def: 48, phy: 78, basePrice: 19 },
  { id: 'fc95', name: 'Luis Díaz', pos: 'FWD', age: 29, ovr: 84, pac: 90, sho: 80, pas: 77, dri: 87, def: 43, phy: 74, basePrice: 19 },
  { id: 'fc96', name: 'Benjamin Šeško', pos: 'FWD', age: 23, ovr: 84, pac: 86, sho: 83, pas: 69, dri: 79, def: 42, phy: 85, basePrice: 20 },
  { id: 'fc97', name: 'Kenan Yıldız', pos: 'FWD', age: 21, ovr: 84, pac: 85, sho: 80, pas: 79, dri: 86, def: 40, phy: 71, basePrice: 21 },
  { id: 'fc98', name: 'Unai Simón', pos: 'GK', age: 29, ovr: 84, pac: 84, sho: 82, pas: 79, dri: 85, def: 48, phy: 83, basePrice: 17 },
  { id: 'fc99', name: 'Lucas Chevalier', pos: 'GK', age: 24, ovr: 84, pac: 85, sho: 81, pas: 77, dri: 85, def: 47, phy: 82, basePrice: 18 },
  { id: 'fc100', name: 'Guglielmo Vicario', pos: 'GK', age: 29, ovr: 83, pac: 85, sho: 80, pas: 75, dri: 85, def: 46, phy: 81, basePrice: 15 }
];
const LEAGUE_OPTIONS = [
  { id: 'Premier League', name: 'Premier League', count: 100, flag: '🏴' },
  { id: 'LALIGA EA SPORTS', name: 'LaLiga', count: 100, flag: '🇪🇸' },
  { id: 'Bundesliga', name: 'Bundesliga', count: 100, flag: '🇩🇪' },
  { id: 'Serie A Enilive', name: 'Serie A', count: 100, flag: '🇮🇹' },
  { id: "Ligue 1 McDonald's", name: 'Ligue 1', count: 100, flag: '🇫🇷' }
];

const FORMATIONS = {
  '4-3-3': {
    label: '4-3-3 Attack',
    slots: [
      { id: 'gk', label: 'GK', req: 'GK', x: 50, y: 89 },
      { id: 'lb', label: 'LB', req: 'DEF', x: 16, y: 71 },
      { id: 'lcb', label: 'CB', req: 'DEF', x: 38, y: 74 },
      { id: 'rcb', label: 'CB', req: 'DEF', x: 62, y: 74 },
      { id: 'rb', label: 'RB', req: 'DEF', x: 84, y: 71 },
      { id: 'lcm', label: 'CM', req: 'MID', x: 28, y: 49 },
      { id: 'cdm', label: 'CDM', req: 'MID', x: 50, y: 55 },
      { id: 'rcm', label: 'CM', req: 'MID', x: 72, y: 49 },
      { id: 'lw', label: 'LW', req: 'FWD', x: 18, y: 23 },
      { id: 'st', label: 'ST', req: 'FWD', x: 50, y: 17 },
      { id: 'rw', label: 'RW', req: 'FWD', x: 82, y: 23 }
    ]
  },
  '4-4-2': {
    label: '4-4-2 Classic',
    slots: [
      { id: 'gk', label: 'GK', req: 'GK', x: 50, y: 89 },
      { id: 'lb', label: 'LB', req: 'DEF', x: 16, y: 71 },
      { id: 'lcb', label: 'CB', req: 'DEF', x: 38, y: 74 },
      { id: 'rcb', label: 'CB', req: 'DEF', x: 62, y: 74 },
      { id: 'rb', label: 'RB', req: 'DEF', x: 84, y: 71 },
      { id: 'lm', label: 'LM', req: 'MID', x: 18, y: 46 },
      { id: 'lcm', label: 'CM', req: 'MID', x: 39, y: 50 },
      { id: 'rcm', label: 'CM', req: 'MID', x: 61, y: 50 },
      { id: 'rm', label: 'RM', req: 'MID', x: 82, y: 46 },
      { id: 'ls', label: 'ST', req: 'FWD', x: 36, y: 20 },
      { id: 'rs', label: 'ST', req: 'FWD', x: 64, y: 20 }
    ]
  },
  '4-2-3-1': {
    label: '4-2-3-1 Control',
    slots: [
      { id: 'gk', label: 'GK', req: 'GK', x: 50, y: 89 },
      { id: 'lb', label: 'LB', req: 'DEF', x: 16, y: 72 },
      { id: 'lcb', label: 'CB', req: 'DEF', x: 38, y: 75 },
      { id: 'rcb', label: 'CB', req: 'DEF', x: 62, y: 75 },
      { id: 'rb', label: 'RB', req: 'DEF', x: 84, y: 72 },
      { id: 'ldm', label: 'CDM', req: 'MID', x: 36, y: 55 },
      { id: 'rdm', label: 'CDM', req: 'MID', x: 64, y: 55 },
      { id: 'lam', label: 'LAM', req: 'MID', x: 20, y: 35 },
      { id: 'cam', label: 'CAM', req: 'MID', x: 50, y: 37 },
      { id: 'ram', label: 'RAM', req: 'MID', x: 80, y: 35 },
      { id: 'st', label: 'ST', req: 'FWD', x: 50, y: 17 }
    ]
  },
  '3-5-2': {
    label: '3-5-2 Wingbacks',
    slots: [
      { id: 'gk', label: 'GK', req: 'GK', x: 50, y: 89 },
      { id: 'lcb', label: 'CB', req: 'DEF', x: 26, y: 73 },
      { id: 'cb', label: 'CB', req: 'DEF', x: 50, y: 75 },
      { id: 'rcb', label: 'CB', req: 'DEF', x: 74, y: 73 },
      { id: 'lwb', label: 'LWB', req: 'MID', x: 14, y: 47 },
      { id: 'lcm', label: 'CM', req: 'MID', x: 34, y: 52 },
      { id: 'cam', label: 'CAM', req: 'MID', x: 50, y: 39 },
      { id: 'rcm', label: 'CM', req: 'MID', x: 66, y: 52 },
      { id: 'rwb', label: 'RWB', req: 'MID', x: 86, y: 47 },
      { id: 'ls', label: 'ST', req: 'FWD', x: 36, y: 19 },
      { id: 'rs', label: 'ST', req: 'FWD', x: 64, y: 19 }
    ]
  }
};

const AI_CLUBS = [
  { name: 'Real Madrid XI', manager: 'Xabi AI', color: '#f59e0b' },
  { name: 'Paris Saint-AI', manager: 'Luis AI', color: '#3b82f6' },
  { name: 'FC Barcelona XI', manager: 'Hansi AI', color: '#ef4444' },
  { name: 'Arsenal Gunners', manager: 'Mikel AI', color: '#dc2626' },
  { name: 'Man City Blues', manager: 'Pep AI', color: '#06b6d4' },
  { name: 'Bayern Munich XI', manager: 'Vincent AI', color: '#e11d48' },
  { name: 'Inter Nerazzurri', manager: 'Cristian AI', color: '#6366f1' }
];

const TEAM_COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#f97316'];
const SEASON_BUDGET_BOOST = 50;
const REGEN_FIRST_NAMES = ['Mateo', 'Lucas', 'Enzo', 'Thiago', 'Noah', 'Liam', 'Hugo', 'Leo', 'Gabriel', 'Arthur', 'Rafael', 'Santi'];
const REGEN_LAST_NAMES = ['Silva', 'Hernández', 'Moreau', 'Rossi', 'Kovacic', 'Vargas', 'Lindqvist', 'Mendes', 'Gómez', 'De Vries', 'Costa', 'Bauer'];

// ============================================================================
// UTILITY & GAME ENGINE FUNCTIONS
// ============================================================================
function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

function getPosBadgeStyle(pos) {
  switch (pos) {
    case 'GK': return 'bg-amber-500/20 text-amber-300 border-amber-500/40';
    case 'DEF': return 'bg-sky-500/20 text-sky-300 border-sky-500/40';
    case 'MID': return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
    case 'FWD': return 'bg-rose-500/20 text-rose-300 border-rose-500/40';
    default: return 'bg-slate-700 text-slate-300';
  }
}

function getOvrBadgeStyle(ovr) {
  if (ovr >= 90) return 'bg-gradient-to-br from-amber-300 via-yellow-500 to-amber-600 text-slate-950 font-black shadow-amber-500/30 shadow-md';
  if (ovr >= 87) return 'bg-gradient-to-br from-emerald-400 to-teal-600 text-slate-950 font-black';
  if (ovr >= 84) return 'bg-gradient-to-br from-sky-400 to-blue-600 text-white font-bold';
  return 'bg-slate-700 text-slate-200 font-bold';
}

function calculateMarketValue(ovr, age) {
  let base = Math.max(4, Math.round(Math.pow(Math.max(0, ovr - 74), 1.45) * 1.15));
  if (age <= 22) base = Math.round(base * 1.2);
  else if (age >= 34) base = Math.round(base * 0.65);
  else if (age >= 31) base = Math.round(base * 0.82);
  return Math.max(4, Math.min(50, base));
}

function getAuctionOpeningPrice(player) {
  return Math.max(1, Math.round((player?.basePrice || 4) * 0.25));
}

function getStreamlinedAuctionPool(players) {
  const ranked = [...players].sort((a, b) => b.ovr - a.ovr || a.name.localeCompare(b.name));
  return [
    ...ranked.filter(p => p.pos === 'FWD').slice(0, 30),
    ...ranked.filter(p => p.pos === 'MID').slice(0, 30),
    ...ranked.filter(p => p.pos === 'DEF').slice(0, 30),
    ...ranked.filter(p => p.pos === 'GK').slice(0, 10)
  ];
}

// Auto-pick optimal 11 players for a given formation from a team's roster
function autoPickStartingXI(rosterIds, playersMap, formationKey = '4-3-3') {
  const formation = FORMATIONS[formationKey] || FORMATIONS['4-3-3'];
  const roster = (rosterIds || []).map(id => playersMap[id]).filter(Boolean).sort((a, b) => b.ovr - a.ovr);
  const used = new Set();
  const xi = new Array(formation.slots.length).fill(null);

  // Pass 1: Match exact position requirements
  formation.slots.forEach((slot, idx) => {
    const match = roster.find(p => !used.has(p.id) && p.pos === slot.req);
    if (match) {
      xi[idx] = match.id;
      used.add(match.id);
    }
  });

  // Pass 2: Fill any remaining slots with best available outfield/bench players
  formation.slots.forEach((slot, idx) => {
    if (!xi[idx]) {
      const fallback = roster.find(p => !used.has(p.id));
      if (fallback) {
        xi[idx] = fallback.id;
        used.add(fallback.id);
      }
    }
  });

  return xi.filter(Boolean);
}

function recommendFormation(rosterIds, playersMap) {
  const roster = (rosterIds || []).map(id => playersMap[id]).filter(Boolean);
  if (!roster.length) return '4-3-3';
  return Object.entries(FORMATIONS).map(([key, formation]) => {
    const remaining = [...roster];
    const score = formation.slots.reduce((total, slot) => {
      const exact = remaining.filter(p => p.pos === slot.req).sort((a, b) => b.ovr - a.ovr)[0];
      if (exact) {
        remaining.splice(remaining.indexOf(exact), 1);
        return total + exact.ovr + 5;
      }
      const fallback = remaining.filter(p => slot.req === 'GK' ? p.pos === 'GK' : p.pos !== 'GK').sort((a, b) => b.ovr - a.ovr)[0];
      if (!fallback) return total - 45;
      remaining.splice(remaining.indexOf(fallback), 1);
      return total + fallback.ovr - (fallback.pos === 'GK' ? 38 : 12);
    }, 0);
    return { key, score };
  }).sort((a, b) => b.score - a.score)[0].key;
}

function getAiPositionTargets(squadSize) {
  const size = Math.max(11, Number(squadSize) || 11);
  const gk = Math.max(1, Math.round(size * 0.1));
  const remaining = size - gk;
  const def = Math.round(remaining * 0.38);
  const mid = Math.round(remaining * 0.34);
  return { GK: gk, DEF: def, MID: mid, FWD: remaining - def - mid };
}

// Marquee-Tiered Queue Builder (All 89-91 OVR stars come first in Round 1!)
function buildMarqueeAuctionQueue(playersList) {
  const shuffle = items => {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  };
  const bands = [
    shuffle(playersList.filter(p => p.ovr >= 89)),
    shuffle(playersList.filter(p => p.ovr >= 86 && p.ovr < 89)),
    shuffle(playersList.filter(p => p.ovr >= 82 && p.ovr < 86)),
    shuffle(playersList.filter(p => p.ovr < 82))
  ];
  const queue = [];
  let cursor = 0;
  while (bands.some(band => band.length)) {
    const order = cursor++ % 4 === 0 ? [0, 1, 2, 3, 0] : [0, 1, 2, 3];
    order.forEach(index => { if (bands[index].length) queue.push(bands[index].shift()); });
  }
  return queue;
}

function generateWonderkids(seasonNum, existingCount) {
  const positions = ['GK', 'DEF', 'MID', 'FWD'];
  const kids = [];
  for (let i = 0; i < 12; i++) {
    const pos = positions[i % 4];
    const age = 17 + Math.floor(Math.random() * 3);
    const ovr = 79 + Math.floor(Math.random() * 5); // 79-83
    const fName = REGEN_FIRST_NAMES[Math.floor(Math.random() * REGEN_FIRST_NAMES.length)];
    const lName = REGEN_LAST_NAMES[Math.floor(Math.random() * REGEN_LAST_NAMES.length)];
    kids.push({
      id: `regen_s${seasonNum}_${existingCount + i}_${Date.now().toString(36)}`,
      name: `${fName} ${lName}`,
      pos,
      age,
      ovr,
      pac: pos === 'GK' ? ovr : Math.min(94, ovr + Math.floor(Math.random() * 9)),
      sho: pos === 'FWD' ? ovr + 2 : pos === 'MID' ? ovr - 4 : 48,
      pas: pos === 'MID' ? ovr + 3 : ovr - 3,
      dri: pos === 'FWD' || pos === 'MID' ? ovr + 3 : ovr - 6,
      def: pos === 'DEF' ? ovr + 2 : pos === 'MID' ? ovr - 5 : 36,
      phy: ovr - 2 + Math.floor(Math.random() * 6),
      basePrice: calculateMarketValue(ovr, age),
      apps: 0, goals: 0, assists: 0, cs: 0,
      isRegen: true
    });
  }
  return kids;
}

// Smart AI Bid Valuation
function computeAiMaxBid(team, player, squadSizeTarget, allPlayersMap) {
  const roster = (team.roster || []).map(id => allPlayersMap[id]).filter(Boolean);
  const spotsLeft = squadSizeTarget - roster.length;
  if (spotsLeft <= 0) return 0;

  const reserveNeeded = Math.max(0, (spotsLeft - 1) * 3);
  const spendable = team.budget - reserveNeeded;
  if (spendable < player.basePrice) return 0;

  const posCounts = { GK: 0, DEF: 0, MID: 0, FWD: 0 };
  roster.forEach(p => { posCounts[p.pos] = (posCounts[p.pos] || 0) + 1; });

  const minPosTargets = getAiPositionTargets(squadSizeTarget);
  const maxPosTargets = Object.fromEntries(Object.entries(minPosTargets).map(([pos, count]) => [pos, count + Math.max(1, Math.floor(squadSizeTarget * 0.12))]));

  if (posCounts[player.pos] >= maxPosTargets[player.pos] && spotsLeft <= 3) return 0;

  let multiplier = 1.05 + (Math.random() * 0.30);
  if (posCounts[player.pos] < minPosTargets[player.pos]) multiplier += 0.22;
  if (player.ovr >= 90) multiplier += 0.18;

  return Math.min(spendable, Math.round(player.basePrice * multiplier));
}

// ============================================================================
// ATTRIBUTE-DRIVEN MATCHDAY SCHEDULE & LIVE SIMULATION GENERATOR
// ============================================================================
function generateDoubleRoundRobinSchedule(teams, format = 'DOUBLE_ROUND_ROBIN') {
  const teamIds = Object.keys(teams);
  const list = [...teamIds];
  if (list.length % 2 !== 0) list.push('BYE');

  const n = list.length;
  const roundsPerHalf = n - 1;
  const half = n / 2;
  const matchdays = [];

  // First Half (Home)
  for (let r = 0; r < roundsPerHalf; r++) {
    const fixtures = [];
    for (let i = 0; i < half; i++) {
      const home = list[i];
      const away = list[n - 1 - i];
      if (home !== 'BYE' && away !== 'BYE') {
        fixtures.push({ homeId: home, awayId: away });
      }
    }
    matchdays.push({ matchday: r + 1, fixtures });
    // Rotate array keeping index 0 fixed
    list.splice(1, 0, list.pop());
  }

  if (format === 'SINGLE_ROUND_ROBIN' || format === 'ROUND_ROBIN_THEN_KNOCKOUT') return matchdays;

  // Second Half (Away Reverse)
  const firstHalfCount = matchdays.length;
  for (let r = 0; r < firstHalfCount; r++) {
    matchdays.push({
      matchday: firstHalfCount + r + 1,
      fixtures: matchdays[r].fixtures.map(f => ({ homeId: f.awayId, awayId: f.homeId }))
    });
  }

  return matchdays;
}

function generateKnockoutMatchday(teamIds, matchday) {
  const shuffled = [...teamIds].sort(() => Math.random() - 0.5);
  const byeIds = shuffled.length % 2 ? [shuffled.shift()] : [];
  const fixtures = [];
  for (let i = 0; i < shuffled.length; i += 2) fixtures.push({ homeId: shuffled[i], awayId: shuffled[i + 1] });
  return { matchday, fixtures, byeIds, stage: 'KNOCKOUT' };
}

// Pre-computes minute-by-minute events for a single matchday using PAC, SHO, PAS, DRI, DEF, PHY
function simulateMatchdayEvents(matchdayObj, teams, playersMap, seasonNum) {
  const results = [];

  const getSquadMetrics = (tid) => {
    const team = teams[tid];
    const fKey = team.formation || '4-3-3';
    const slots = (FORMATIONS[fKey] || FORMATIONS['4-3-3']).slots;
    const xiIds = (team.startingXI && team.startingXI.length === 11)
      ? team.startingXI
      : autoPickStartingXI(team.roster, playersMap, fKey);

    const xiPlayers = xiIds.map((pid, idx) => {
      const p = playersMap[pid];
      if (!p) return null;
      const reqPos = slots[idx]?.req || p.pos;
      // Out-of-position penalty if user puts a FWD at GK or DEF
      const oopFactor = (reqPos === 'GK' && p.pos !== 'GK') ? 0.55 : (reqPos !== p.pos ? 0.90 : 1.0);
      return { ...p, effectiveOvr: p.ovr * oopFactor };
    }).filter(Boolean);

    const benchPlayers = (team.roster || [])
      .filter(pid => !xiIds.includes(pid))
      .map(pid => playersMap[pid])
      .filter(Boolean);

    if (xiPlayers.length === 0) {
      return { xi: [], bench: [], att: 70, mid: 70, def: 70, gk: 70 };
    }

    const avgStat = (arr, fn, fb) => arr.length ? arr.reduce((s, p) => s + fn(p), 0) / arr.length : fb;
    const fwds = xiPlayers.filter(p => p.pos === 'FWD');
    const mids = xiPlayers.filter(p => p.pos === 'MID');
    const defs = xiPlayers.filter(p => p.pos === 'DEF');
    const gks = xiPlayers.filter(p => p.pos === 'GK');

    const att = avgStat(fwds.length ? fwds : xiPlayers, p => (p.sho * 0.45 + p.dri * 0.30 + p.pac * 0.25) * (p.effectiveOvr / p.ovr), 74);
    const mid = avgStat(mids.length ? mids : xiPlayers, p => (p.pas * 0.50 + p.dri * 0.30 + p.def * 0.20) * (p.effectiveOvr / p.ovr), 74);
    const def = avgStat(defs.length ? defs : xiPlayers, p => (p.def * 0.55 + p.phy * 0.30 + p.pac * 0.15) * (p.effectiveOvr / p.ovr), 74);
    const gk = gks.length ? gks[0].effectiveOvr : 62;

    return { xi: xiPlayers, bench: benchPlayers, att, mid, def, gk };
  };

  matchdayObj.fixtures.forEach((fix, idx) => {
    const hMet = getSquadMetrics(fix.homeId);
    const aMet = getSquadMetrics(fix.awayId);

    const homeAttackAdv = (hMet.att * 0.55 + hMet.mid * 0.45 + 2.2) - (aMet.def * 0.62 + aMet.gk * 0.38);
    const awayAttackAdv = (aMet.att * 0.55 + aMet.mid * 0.45) - (hMet.def * 0.62 + hMet.gk * 0.38);

    const homeGoalProbPerTick = Math.max(0.015, Math.min(0.14, 0.052 + homeAttackAdv * 0.0028));
    const awayGoalProbPerTick = Math.max(0.012, Math.min(0.13, 0.046 + awayAttackAdv * 0.0028));

    let homeGoals = 0;
    let awayGoals = 0;
    const timeline = []; // Minute-by-minute events (1 to 90)
    const momentumCurve = []; // 0 to 100 (50 = balanced, >50 = home dominance)

    const pickWeighted = (players, weightFn) => {
      if (!players.length) return null;
      const weights = players.map(p => Math.max(1, weightFn(p)));
      const total = weights.reduce((a, b) => a + b, 0);
      let r = Math.random() * total;
      for (let i = 0; i < players.length; i++) {
        r -= weights[i];
        if (r <= 0) return players[i];
      }
      return players[0];
    };

    for (let min = 2; min <= 90; min += 3) {
      const roll = Math.random();
      const baseMom = 52 + (hMet.mid - aMet.mid) * 1.4 + (Math.random() * 24 - 12);
      momentumCurve.push({ minute: min, homeMom: Math.max(15, Math.min(85, Math.round(baseMom))) });

      if (roll < homeGoalProbPerTick) {
        // Home Goal! Weighted by SHO, PAC, DRI
        homeGoals++;
        const scorer = pickWeighted(hMet.xi, p => {
          const posMult = p.pos === 'FWD' ? 4.5 : p.pos === 'MID' ? 2.2 : p.pos === 'DEF' ? 0.5 : 0.01;
          return posMult * Math.pow(p.sho / 65, 2.2) * (p.pac / 75);
        });
        const assister = Math.random() < 0.82
          ? pickWeighted(hMet.xi.filter(p => p.id !== scorer?.id), p => {
              const posMult = p.pos === 'MID' ? 4.2 : p.pos === 'FWD' ? 2.8 : p.pos === 'DEF' ? 1.8 : 0.1;
              return posMult * Math.pow(p.pas / 65, 2.3);
            })
          : null;

        timeline.push({
          minute: min,
          type: 'GOAL',
          side: 'HOME',
          teamId: fix.homeId,
          teamName: teams[fix.homeId].teamName,
          scorerId: scorer?.id,
          scorerName: scorer?.name || 'Forward',
          assisterId: assister?.id || null,
          assisterName: assister?.name || null,
          text: `GOAL! ${scorer?.name} (${scorer?.sho} SHO) fires into the corner${assister ? ` — pinpoint pass by ${assister.name} (${assister.pas} PAS)` : ''}!`
        });
      } else if (roll < homeGoalProbPerTick + awayGoalProbPerTick) {
        // Away Goal!
        awayGoals++;
        const scorer = pickWeighted(aMet.xi, p => {
          const posMult = p.pos === 'FWD' ? 4.5 : p.pos === 'MID' ? 2.2 : p.pos === 'DEF' ? 0.5 : 0.01;
          return posMult * Math.pow(p.sho / 65, 2.2) * (p.pac / 75);
        });
        const assister = Math.random() < 0.82
          ? pickWeighted(aMet.xi.filter(p => p.id !== scorer?.id), p => {
              const posMult = p.pos === 'MID' ? 4.2 : p.pos === 'FWD' ? 2.8 : p.pos === 'DEF' ? 1.8 : 0.1;
              return posMult * Math.pow(p.pas / 65, 2.3);
            })
          : null;

        timeline.push({
          minute: min,
          type: 'GOAL',
          side: 'AWAY',
          teamId: fix.awayId,
          teamName: teams[fix.awayId].teamName,
          scorerId: scorer?.id,
          scorerName: scorer?.name || 'Forward',
          assisterId: assister?.id || null,
          assisterName: assister?.name || null,
          text: `GOAL! ${scorer?.name} (${scorer?.sho} SHO) Clinical finish${assister ? ` assisted by ${assister.name} (${assister.pas} PAS)` : ''}!`
        });
      } else if (roll < homeGoalProbPerTick + awayGoalProbPerTick + 0.085) {
        // Highlight Save or Tackle (adds rich broadcast flavor)
        const isHomeChance = Math.random() < 0.52;
        if (isHomeChance) {
          const shooter = pickWeighted(hMet.xi.filter(p => p.pos !== 'GK'), p => p.sho + p.dri);
          const keeper = aMet.xi.find(p => p.pos === 'GK') || aMet.xi[0];
          timeline.push({
            minute: min,
            type: 'SAVE',
            side: 'AWAY',
            teamId: fix.awayId,
            teamName: teams[fix.awayId].teamName,
            text: `🧤 Reflex save by ${keeper?.name} (${keeper?.ovr} OVR) to deny ${shooter?.name}'s strike!`
          });
        } else {
          const dribbler = pickWeighted(aMet.xi.filter(p => p.pos !== 'GK'), p => p.dri + p.pac);
          const defender = pickWeighted(hMet.xi.filter(p => p.pos === 'DEF' || p.pos === 'MID'), p => p.def + p.phy);
          timeline.push({
            minute: min,
            type: 'TACKLE',
            side: 'HOME',
            teamId: fix.homeId,
            teamName: teams[fix.homeId].teamName,
            text: `🛡️ Crunch tackle by ${defender?.name} (${defender?.def} DEF) halts ${dribbler?.name} (${dribbler?.dri} DRI)!`
          });
        }
      }
    }

    // Track participants for apps, clean sheets & form rating
    const homeSubs = hMet.bench.slice(0, 2).map(p => p.id);
    const awaySubs = aMet.bench.slice(0, 2).map(p => p.id);

    results.push({
      id: `s${seasonNum}_md${matchdayObj.matchday}_m${idx}`,
      matchday: matchdayObj.matchday,
      homeId: fix.homeId,
      homeName: teams[fix.homeId].teamName,
      homeColor: teams[fix.homeId].color,
      awayId: fix.awayId,
      awayName: teams[fix.awayId].teamName,
      awayColor: teams[fix.awayId].color,
      homeGoals,
      awayGoals,
      homeParticipants: [...hMet.xi.map(p => p.id), ...homeSubs],
      awayParticipants: [...aMet.xi.map(p => p.id), ...awaySubs],
      timeline,
      momentumCurve
    });
  });

  return results;
}

// ============================================================================
// DYNAMIC PLAYER AGE & RATING PROGRESSION BETWEEN SEASONS
// ============================================================================
function progressPlayersForNextSeason(playersMap, lastSeasonStats) {
  const updatedPlayers = {};
  Object.values(playersMap).forEach(p => {
    const newAge = p.age + 1;
    const st = lastSeasonStats ? lastSeasonStats[p.id] : null;
    const form = st && st.apps > 0 ? (st.ratingSum / st.apps) : 6.7;

    let ovrDelta = 0;
    if (newAge <= 23) {
      if (form >= 8.0) ovrDelta = 4;
      else if (form >= 7.5) ovrDelta = 3;
      else if (form >= 6.8) ovrDelta = 2;
      else ovrDelta = 0;
    } else if (newAge <= 29) {
      if (form >= 8.0) ovrDelta = 3;
      else if (form >= 7.4) ovrDelta = 2;
      else if (form >= 6.8) ovrDelta = 1;
      else if (form < 6.2) ovrDelta = -2;
    } else if (newAge <= 33) {
      if (form >= 8.0) ovrDelta = 2;
      else if (form >= 7.3) ovrDelta = 1;
      else ovrDelta = -1;
    } else {
      if (form >= 7.7) ovrDelta = -1;
      else ovrDelta = -2;
    }

    const newOvr = Math.max(72, Math.min(95, p.ovr + ovrDelta));
    const actualDelta = newOvr - p.ovr;
    const clampAttr = (val) => Math.max(25, Math.min(99, val + actualDelta));

    updatedPlayers[p.id] = {
      ...p,
      age: newAge,
      ovr: newOvr,
      pac: p.pos === 'GK' ? clampAttr(p.pac) : Math.max(30, Math.min(99, p.pac + (newAge >= 32 ? actualDelta - 1 : actualDelta))),
      sho: clampAttr(p.sho),
      pas: clampAttr(p.pas),
      dri: clampAttr(p.dri),
      def: clampAttr(p.def),
      phy: clampAttr(p.phy),
      lastDelta: actualDelta,
      lastForm: st && st.apps > 0 ? Number(form.toFixed(2)) : null,
      basePrice: calculateMarketValue(newOvr, newAge),
      apps: (p.apps || 0) + (st ? st.apps : 0),
      goals: (p.goals || 0) + (st ? st.goals : 0),
      assists: (p.assists || 0) + (st ? st.assists : 0),
      cs: (p.cs || 0) + (st ? st.cs : 0)
    };
  });
  return updatedPlayers;
}

// ============================================================================
// MAIN REACT APPLICATION COMPONENT
// ============================================================================
export default function App() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);

  // Lobby Form State
  const [managerName, setManagerName] = useState('');
  const [teamName, setTeamName] = useState('');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [startingBudgetConfig, setStartingBudgetConfig] = useState(250);
  const [squadSizeConfig, setSquadSizeConfig] = useState(12);
  const [auctionSecondsConfig, setAuctionSecondsConfig] = useState(15);
  const [tournamentFormatConfig, setTournamentFormatConfig] = useState('DOUBLE_ROUND_ROBIN');
  const [maxManagersConfig, setMaxManagersConfig] = useState(8);
  const [aiFillConfig, setAiFillConfig] = useState(true);
  const [hostModeConfig, setHostModeConfig] = useState('player');
  const [playerPoolMode, setPlayerPoolMode] = useState('all-leagues');
  const [selectedLeague, setSelectedLeague] = useState('Premier League');

  // Room & Live Match Playback State
  const [roomCode, setRoomCode] = useState(null);
  const [roomData, setRoomData] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [loadingAction, setLoadingAction] = useState(false);

  // Navigation & Interactive UI States
  const [activeTab, setActiveTab] = useState('auction');
  const [customBidInput, setCustomBidInput] = useState('');
  const [selectedSlotIdx, setSelectedSlotIdx] = useState(null);
  const [flippedPlayerId, setFlippedPlayerId] = useState(null);
  const [selectedRetentions, setSelectedRetentions] = useState([]);
  const [poolSearch, setPoolSearch] = useState('');
  const [poolPosFilter, setPoolPosFilter] = useState('ALL');
  const [statsViewMode, setStatsViewMode] = useState('SEASON');
  const [nowTick, setNowTick] = useState(Date.now());

  // Live Matchday Clock & Speed Playback (Local client playback of current matchday)
  const [liveClockMin, setLiveClockMin] = useState(90);
  const [playSpeed, setPlaySpeed] = useState(2); // 1 | 2 | 4
  const [isPlayingMatchday, setIsPlayingMatchday] = useState(false);
  const [focusedFixtureIdx, setFocusedFixtureIdx] = useState(0);
  const lastAnimatedMatchdayRef = useRef(null);

  const hostLoopLock = useRef(false);

  // 1. Firebase Authentication (RULE 3)
  useEffect(() => {
    const initAuth = async () => {
      try {
        await signInAnonymously(auth);
      } catch (err) {
        console.error('Auth error:', err);
      }
    };
    initAuth();
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // 2. Real-Time Room Subscription
  useEffect(() => {
    if (!user || !roomCode) return;
    const roomRef = doc(db, 'artifacts', appId, 'public', 'data', 'fc27_rooms', roomCode);
    const unsub = onSnapshot(
      roomRef,
      (snap) => {
        if (snap.exists()) {
          setRoomData(snap.data());
          setErrorMsg('');
        } else {
          setErrorMsg('Room closed.');
          setRoomData(null);
          setRoomCode(null);
        }
      },
      (err) => {
        console.error('Snapshot error:', err);
        setErrorMsg('Reconnecting to live room...');
      }
    );
    return () => unsub();
  }, [user, roomCode]);

  // Phase-Driven Tab Synchronization
  useEffect(() => {
    if (!roomData) return;
    if (roomData.status === 'AUCTION') setActiveTab('auction');
    else if (roomData.status === 'TACTICS') setActiveTab('tactics');
    else if (roomData.status === 'LEAGUE') setActiveTab('matchday');
    else if (roomData.status === 'RETENTION') {
      setActiveTab('retention');
      const myT = roomData.teams?.[user?.uid];
      setSelectedRetentions(myT?.retainedIds || []);
    }
  }, [roomData?.status, roomData?.season]);

  // Trigger fast-paced 90-minute match clock whenever a new matchday is simulated
  useEffect(() => {
    const league = roomData?.league;
    if (!league || !league.latestMatchdayResults?.length) return;
    const key = `${roomData.season}_${league.completedMatchdays}`;
    if (lastAnimatedMatchdayRef.current !== key) {
      lastAnimatedMatchdayRef.current = key;
      setLiveClockMin(0);
      setIsPlayingMatchday(true);
      // Focus user's team fixture by default
      const myFixIdx = league.latestMatchdayResults.findIndex(
        m => m.homeId === user?.uid || m.awayId === user?.uid
      );
      setFocusedFixtureIdx(myFixIdx >= 0 ? myFixIdx : 0);
    }
  }, [roomData?.league?.completedMatchdays, roomData?.season, user?.uid]);

  // Match Clock Interval
  useEffect(() => {
    if (!isPlayingMatchday) return;
    const stepMs = playSpeed === 4 ? 110 : playSpeed === 2 ? 220 : 420;
    const timer = setInterval(() => {
      setLiveClockMin(prev => {
        if (prev >= 90) {
          setIsPlayingMatchday(false);
          return 90;
        }
        return Math.min(90, prev + 3);
      });
    }, stepMs);
    return () => clearInterval(timer);
  }, [isPlayingMatchday, playSpeed]);

  // Auction Countdown Ticker
  useEffect(() => {
    const interval = setInterval(() => setNowTick(Date.now()), 250);
    return () => clearInterval(interval);
  }, []);

  const isHost = user && roomData && roomData.hostId === user.uid;
  const myTeam = user && roomData?.teams ? roomData.teams[user.uid] : null;
  const playersMap = roomData?.players || {};
  const teamsMap = roomData?.teams || {};
  const teamList = useMemo(() => Object.values(teamsMap), [teamsMap]);
  const availablePositionCounts = useMemo(() => {
    const counts = { GK: 0, DEF: 0, MID: 0, FWD: 0 };
    Object.values(roomData?.players || {}).filter(p => p.status === 'AVAILABLE').forEach(p => { counts[p.pos] = (counts[p.pos] || 0) + 1; });
    return counts;
  }, [roomData?.players]);
  const auctionLotIndex = roomData?.settings?.playerPoolCount
    ? roomData.settings.playerPoolCount - ((roomData?.auction?.queue?.length || 0) + 1)
    : 0;
  const auctionBoardRefresh = Math.floor(auctionLotIndex / 5);
  const [budgetBoardOrder, setBudgetBoardOrder] = useState([]);
  const [auctioneerPlayerChoice, setAuctioneerPlayerChoice] = useState('');
  const [auctioneerPositionFilter, setAuctioneerPositionFilter] = useState('ALL');
  const [auctioneerPlayerSearch, setAuctioneerPlayerSearch] = useState('');
  useEffect(() => {
    if (!roomData || roomData.status !== 'AUCTION') return;
    const mine = teamList.find(t => t.id === user?.uid);
    const others = teamList.filter(t => t.id !== user?.uid).sort((a, b) => b.budget - a.budget);
    setBudgetBoardOrder([...(mine ? [mine.id] : []), ...others.map(t => t.id)]);
  // Freeze budget ranking until five new players have gone through the auction.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auctionBoardRefresh, roomData?.status, teamList.length, user?.uid]);
  const budgetBoardTeams = useMemo(() => {
    const byId = Object.fromEntries(teamList.map(t => [t.id, t]));
    const sorted = budgetBoardOrder.map(id => byId[id]).filter(Boolean);
    return sorted.length === teamList.length ? sorted : teamList;
  }, [teamList, budgetBoardOrder]);
  const auctioneerPickerPlayers = useMemo(() => Object.values(playersMap)
    .filter(p => p.status === 'AVAILABLE' && p.id !== roomData?.auction?.currentPlayerId)
    .filter(p => auctioneerPositionFilter === 'ALL' || p.pos === auctioneerPositionFilter)
    .filter(p => !auctioneerPlayerSearch.trim() || p.name.toLowerCase().includes(auctioneerPlayerSearch.trim().toLowerCase()))
    .sort((a, b) => b.ovr - a.ovr), [playersMap, roomData?.auction?.currentPlayerId, auctioneerPositionFilter, auctioneerPlayerSearch]);

  const currentAuctionPlayer = roomData?.auction?.currentPlayerId
    ? playersMap[roomData.auction.currentPlayerId]
    : null;

  const secondsLeft = useMemo(() => {
    if (!roomData?.auction?.endsAt || roomData.status !== 'AUCTION') return 0;
    return Math.max(0, Math.ceil((roomData.auction.endsAt - nowTick) / 1000));
  }, [roomData?.auction?.endsAt, roomData?.status, nowTick]);

  // ==========================================================================
  // HOST AUCTION TIMER & SMART AI BIDDING LOOP
  // ==========================================================================
  useEffect(() => {
    if (!isHost || !roomData || roomData.status !== 'AUCTION') return;

    const timer = setInterval(async () => {
      if (hostLoopLock.current) return;
      const auc = roomData.auction;
      if (!auc || !auc.currentPlayerId) return;

      const currentP = playersMap[auc.currentPlayerId];
      if (!currentP) return;

      const timeRemaining = auc.endsAt - Date.now();

      if (timeRemaining <= 0) {
        hostLoopLock.current = true;
        try {
          await resolveCurrentLotAndAdvance(roomData);
        } finally {
          hostLoopLock.current = false;
        }
        return;
      }

      // Smart AI Bidding
      const aiBidWindow = (roomData.settings.auctionSeconds || 15) * 700;
      if (timeRemaining < aiBidWindow && timeRemaining > 1500 && Math.random() < 0.48) {
        const aiTeams = Object.values(teamsMap).filter(t => t.isAI && t.id !== auc.highestBidderId);
        if (aiTeams.length > 0) {
          const nextMinBid = auc.highestBidderId ? auc.currentBid + 1 : getAuctionOpeningPrice(currentP);
          const targets = getAiPositionTargets(roomData.settings.squadSize);
          const candidateAi = aiTeams.map(team => {
            const counts = { GK: 0, DEF: 0, MID: 0, FWD: 0 };
            (team.roster || []).forEach(id => { const p = playersMap[id]; if (p) counts[p.pos] = (counts[p.pos] || 0) + 1; });
            const maxBid = computeAiMaxBid(team, currentP, roomData.settings.squadSize, playersMap);
            const need = Math.max(0, (targets[currentP.pos] - counts[currentP.pos]) / Math.max(1, targets[currentP.pos]));
            const strength = (team.roster || []).reduce((sum, id) => sum + (playersMap[id]?.ovr || 0), 0) / Math.max(1, team.roster.length);
            return { team, maxBid, score: need * 100 + strength * 0.15 + (maxBid >= nextMinBid ? 20 : 0) };
          }).filter(candidate => candidate.maxBid >= nextMinBid).sort((a, b) => b.score - a.score)[0]?.team;
          if (!candidateAi) return;
          const maxAiWilling = computeAiMaxBid(candidateAi, currentP, roomData.settings.squadSize, playersMap);

          if (maxAiWilling >= nextMinBid) {
            hostLoopLock.current = true;
            try {
              const bump = (maxAiWilling - nextMinBid >= 5 && Math.random() > 0.65) ? 2 : 1;
              const newBid = Math.min(maxAiWilling, nextMinBid + bump - 1);
              const roomRef = doc(db, 'artifacts', appId, 'public', 'data', 'fc27_rooms', roomCode);
              await updateDoc(roomRef, {
                'auction.currentBid': newBid,
                'auction.highestBidderId': candidateAi.id,
                'auction.highestBidderName': candidateAi.teamName,
                'auction.endsAt': Date.now() + Math.round((roomData.settings.auctionSeconds || 15) * 0.6 * 1000),
                'auction.bidHistory': [
                  { bidder: candidateAi.teamName, amount: newBid, time: Date.now() },
                  ...(auc.bidHistory || []).slice(0, 6)
                ]
              });
            } finally {
              hostLoopLock.current = false;
            }
          }
        }
      }
    }, 500);

    return () => clearInterval(timer);
  }, [isHost, roomData?.status, roomData?.auction?.currentPlayerId, roomData?.auction?.endsAt, roomCode]);

  // ==========================================================================
  // LOBBY & AUCTION HANDLERS
  // ==========================================================================
  const handleCreateRoom = async () => {
    if (!user) return;
    if (hostModeConfig === 'player' && (!managerName.trim() || !teamName.trim())) {
      setErrorMsg('Please enter both your Manager Name and Club Name.');
      return;
    }
    setLoadingAction(true);
    setErrorMsg('');
    try {
      const dataResponse = await fetch(`${import.meta.env.BASE_URL}fc27-current-men.json?v=20261204`);
      if (!dataResponse.ok) throw new Error('Player ratings could not be loaded. Please refresh and try again.');
      const sourcePool = await dataResponse.json();
      const modePlayers = playerPoolMode === 'all-leagues' ? sourcePool : sourcePool.filter(p => p.league === selectedLeague);
      const availablePool = getStreamlinedAuctionPool(modePlayers);
      if (availablePool.length < 100) throw new Error('This player pool does not have enough players for a complete auction.');
      const code = generateRoomCode();
      const initialPlayersObj = {};
      availablePool.forEach(p => {
        initialPlayersObj[p.id] = {
          ...p,
          apps: 0,
          goals: 0,
          assists: 0,
          cs: 0,
          status: 'AVAILABLE',
          ownerId: null,
          soldPrice: 0
        };
      });

      const newRoom = {
        code,
        hostId: user.uid,
        status: 'LOBBY',
        season: 1,
        settings: {
          startingBudget: startingBudgetConfig,
          hostMode: hostModeConfig,
          seasonBudgetBoost: SEASON_BUDGET_BOOST,
          playerPoolMode,
          selectedLeague: playerPoolMode === 'all-leagues' ? null : selectedLeague,
          playerPoolCount: availablePool.length,
          squadSize: squadSizeConfig,
          auctionSeconds: auctionSecondsConfig,
          tournamentFormat: tournamentFormatConfig,
          maxManagers: maxManagersConfig,
          fillWithAI: aiFillConfig
        },
        teams: hostModeConfig === 'auctioneer' ? {} : {
          [user.uid]: {
            id: user.uid,
            managerName: managerName.trim(),
            teamName: teamName.trim(),
            color: TEAM_COLORS[0],
            isAI: false,
            ready: true,
            budget: startingBudgetConfig,
            roster: [],
            formation: '4-3-3',
            startingXI: [],
            tacticsConfirmed: false,
            retainedIds: [],
            retentionConfirmed: false
          }
        },
        players: initialPlayersObj,
        auction: null,
        league: null,
        seasonHistory: []
      };

      const roomRef = doc(db, 'artifacts', appId, 'public', 'data', 'fc27_rooms', code);
      await setDoc(roomRef, newRoom);
      setRoomCode(code);
    } catch (err) {
      console.error(err);
      const reason = err?.code || err?.message || 'Unknown Firebase error';
      setErrorMsg(reason.includes('Player ratings') || reason.includes('needs at least') ? reason : `Failed to create room (${reason}). Check Firestore rules and Firebase Authentication settings.`);
    } finally {
      setLoadingAction(false);
    }
  };

  const handleJoinRoom = async () => {
    if (!user) return;
    const code = joinCodeInput.trim().toUpperCase();
    if (!managerName.trim() || !teamName.trim() || code.length !== 6) {
      setErrorMsg('Enter Manager Name, Club Name, and a valid 6-character Room Code.');
      return;
    }
    setLoadingAction(true);
    setErrorMsg('');
    try {
      const roomRef = doc(db, 'artifacts', appId, 'public', 'data', 'fc27_rooms', code);
      const snap = await getDoc(roomRef);
      if (!snap.exists()) {
        setErrorMsg('Room not found.');
        setLoadingAction(false);
        return;
      }
      const data = snap.data();
      if (data.teams?.[user.uid]) {
        setRoomCode(code);
        setLoadingAction(false);
        return;
      }
      if (data.status !== 'LOBBY') {
        setErrorMsg('Auction already started in this room.');
        setLoadingAction(false);
        return;
      }
      const currentCount = Object.keys(data.teams || {}).length;
      const maxManagers = data.settings.maxManagers || 8;
      if (currentCount >= maxManagers) {
        setErrorMsg(`Room is full (${maxManagers}/${maxManagers} managers).`);
        setLoadingAction(false);
        return;
      }

      await updateDoc(roomRef, {
        [`teams.${user.uid}`]: {
          id: user.uid,
          managerName: managerName.trim(),
          teamName: teamName.trim(),
          color: TEAM_COLORS[currentCount % TEAM_COLORS.length],
          isAI: false,
          ready: false,
          budget: data.settings.startingBudget,
          roster: [],
          formation: '4-3-3',
          startingXI: [],
          tacticsConfirmed: false,
          retainedIds: [],
          retentionConfirmed: false
        }
      });
      setRoomCode(code);
    } catch (err) {
      console.error(err);
      setErrorMsg('Unable to join room.');
    } finally {
      setLoadingAction(false);
    }
  };

  const handleStartAuction = async () => {
    if (!isHost || !roomData) return;
    setLoadingAction(true);
    try {
      const updatedTeams = { ...roomData.teams };
      let currentCount = Object.keys(updatedTeams).length;

      if (roomData.settings.fillWithAI) {
        let aiIdx = 0;
        while (currentCount < (roomData.settings.maxManagers || 4) && aiIdx < AI_CLUBS.length) {
          const aiT = AI_CLUBS[aiIdx++];
          const aiId = `ai_club_${aiIdx}`;
          updatedTeams[aiId] = {
            id: aiId,
            managerName: aiT.manager,
            teamName: aiT.name,
            color: aiT.color,
            isAI: true,
            ready: true,
            budget: roomData.settings.startingBudget,
            roster: [],
            formation: '4-3-3',
            startingXI: [],
            tacticsConfirmed: true,
            retainedIds: [],
            retentionConfirmed: true
          };
          currentCount++;
        }
      }

      // Guarantee all top stars are placed first in marquee tiers!
      const available = Object.values(roomData.players).filter(p => p.status === 'AVAILABLE');
      const orderedQueue = buildMarqueeAuctionQueue(available);
      const firstPlayer = orderedQueue[0];

      const roomRef = doc(db, 'artifacts', appId, 'public', 'data', 'fc27_rooms', roomCode);
      await updateDoc(roomRef, {
        status: 'AUCTION',
        teams: updatedTeams,
        auction: {
          currentPlayerId: firstPlayer.id,
          currentBid: getAuctionOpeningPrice(firstPlayer),
          highestBidderId: null,
          highestBidderName: null,
          endsAt: Date.now() + (roomData.settings.auctionSeconds || 15) * 1000,
          queue: orderedQueue.slice(1).map(p => p.id),
          bidHistory: []
        }
      });
    } finally {
      setLoadingAction(false);
    }
  };

  const placeBid = async (bumpAmount) => {
    if (!user || !roomData || !myTeam || roomData.status !== 'AUCTION') return;
    const auc = roomData.auction;
    const player = playersMap[auc.currentPlayerId];
    if (!player) return;

    const currentLeadingBid = auc.highestBidderId ? auc.currentBid : (getAuctionOpeningPrice(player) - 1);
    const bidAmount = currentLeadingBid + bumpAmount;

    const spotsLeft = roomData.settings.squadSize - (myTeam.roster?.length || 0);
    if (spotsLeft <= 0) {
      setErrorMsg('Your squad is already full!');
      return;
    }

    const maxAllowedBid = myTeam.budget - Math.max(0, (spotsLeft - 1) * 3);
    if (bidAmount > maxAllowedBid) {
      setErrorMsg(`Max bid is $${maxAllowedBid}M (must keep $3M per remaining roster spot).`);
      return;
    }

    setErrorMsg('');
    const roomRef = doc(db, 'artifacts', appId, 'public', 'data', 'fc27_rooms', roomCode);
    await updateDoc(roomRef, {
      'auction.currentBid': bidAmount,
      'auction.highestBidderId': user.uid,
      'auction.highestBidderName': myTeam.teamName,
      'auction.endsAt': Date.now() + Math.round((roomData.settings.auctionSeconds || 15) * 0.6 * 1000),
      'auction.bidHistory': [
        { bidder: myTeam.teamName, amount: bidAmount, time: Date.now() },
        ...(auc.bidHistory || []).slice(0, 6)
      ]
    });
    setCustomBidInput('');
  };

  const updateAuctioneerRoom = async (nextTeams, nextPlayers = roomData.players, nextAuction = roomData.auction) => {
    if (!isHost || roomData?.settings?.hostMode !== 'auctioneer') return;
    const roomRef = doc(db, 'artifacts', appId, 'public', 'data', 'fc27_rooms', roomCode);
    await updateDoc(roomRef, { teams: nextTeams, players: nextPlayers, auction: nextAuction });
  };

  const handleAuctioneerBudget = async (teamId, delta) => {
    const nextTeams = { ...roomData.teams, [teamId]: { ...roomData.teams[teamId], budget: Math.max(0, (roomData.teams[teamId].budget || 0) + delta) } };
    await updateAuctioneerRoom(nextTeams);
  };

  const handleAuctioneerRemovePlayer = async (teamId, playerId) => {
    const team = roomData.teams[teamId];
    const player = roomData.players[playerId];
    const nextTeams = { ...roomData.teams, [teamId]: { ...team, roster: (team.roster || []).filter(id => id !== playerId), startingXI: (team.startingXI || []).filter(id => id !== playerId), budget: (team.budget || 0) + (player?.soldPrice || 1) } };
    const nextPlayers = { ...roomData.players, [playerId]: { ...player, status: 'AVAILABLE', ownerId: null, soldPrice: 0 } };
    const nextAuction = roomData.auction ? { ...roomData.auction, queue: [...new Set([...(roomData.auction.queue || []), playerId])] } : null;
    await updateAuctioneerRoom(nextTeams, nextPlayers, nextAuction);
  };

  const handleAuctioneerAddPlayer = async (teamId, playerId) => {
    const team = roomData.teams[teamId];
    const player = roomData.players[playerId];
    if (!team || !player || playerId === roomData.auction?.currentPlayerId || (team.roster || []).length >= roomData.settings.squadSize) return;
    const nextTeams = { ...roomData.teams, [teamId]: { ...team, roster: [...team.roster, playerId], budget: Math.max(0, team.budget - 1) } };
    const nextPlayers = { ...roomData.players, [playerId]: { ...player, status: 'SOLD', ownerId: teamId, soldPrice: 1 } };
    const nextQueue = (roomData.auction?.queue || []).filter(id => id !== playerId); const nextAuction = roomData.auction ? { ...roomData.auction, queue: nextQueue } : null; const anyTeamNeedsPlayers = Object.values(nextTeams).some(t => (t.roster?.length || 0) < roomData.settings.squadSize); if (roomData.status === 'AUCTION' && !roomData.auction?.currentPlayerId && (!anyTeamNeedsPlayers || nextQueue.length === 0)) { await transitionToTacticsPhase(nextTeams, nextPlayers); return; }
    await updateAuctioneerRoom(nextTeams, nextPlayers, nextAuction);
  };

  const handleAuctioneerPickNext = async () => {
    const playerId = auctioneerPlayerChoice;
    if (!playerId || !roomData?.players?.[playerId]) return;
    const oldId = roomData.auction.currentPlayerId;
    const nextPlayers = { ...roomData.players };
    const nextTeams = { ...roomData.teams };
    const oldPlayer = oldId ? nextPlayers[oldId] : null;
    const leadingTeam = roomData.auction.highestBidderId ? nextTeams[roomData.auction.highestBidderId] : null;
    if (leadingTeam && oldPlayer) {
      nextTeams[leadingTeam.id] = { ...leadingTeam, roster: [...(leadingTeam.roster || []), oldId], budget: Math.max(0, leadingTeam.budget - roomData.auction.currentBid) };
      nextPlayers[oldId] = { ...oldPlayer, status: 'SOLD', ownerId: leadingTeam.id, soldPrice: roomData.auction.currentBid };
    } else if (oldId && oldPlayer) nextPlayers[oldId] = { ...oldPlayer, status: 'AVAILABLE' };
    const nextQueue = (roomData.auction.queue || []).filter(id => id !== playerId);
    const newAuction = { ...roomData.auction, currentPlayerId: playerId, currentBid: getAuctionOpeningPrice(nextPlayers[playerId]), highestBidderId: null, highestBidderName: null, endsAt: Date.now() + (roomData.settings.auctionSeconds || 15) * 1000, queue: !leadingTeam && oldId && oldId !== playerId ? [oldId, ...nextQueue] : nextQueue, bidHistory: [] };
    await updateAuctioneerRoom(nextTeams, nextPlayers, newAuction);
    setAuctioneerPlayerChoice('');
  };

  // Transitions from Auction -> Pre-Match Starting XI & Tactics Setup
  const transitionToTacticsPhase = async (updatedTeams, updatedPlayers) => {
    const finalizedTeams = { ...updatedTeams };
    Object.values(finalizedTeams).forEach(t => {
      const fKey = recommendFormation(t.roster, updatedPlayers);
      finalizedTeams[t.id] = {
        ...t,
        formation: fKey,
        startingXI: autoPickStartingXI(t.roster, updatedPlayers, fKey),
        tacticsConfirmed: !!t.isAI
      };
    });

    const roomRef = doc(db, 'artifacts', appId, 'public', 'data', 'fc27_rooms', roomCode);
    await updateDoc(roomRef, {
      status: 'TACTICS',
      teams: finalizedTeams,
      players: updatedPlayers,
      auction: null
    });
  };

  const resolveCurrentLotAndAdvance = async (latestRoomData) => {
    const auc = latestRoomData.auction;
    const currentId = auc.currentPlayerId;
    const currentP = latestRoomData.players[currentId];
    const updatedPlayers = { ...latestRoomData.players };
    const updatedTeams = { ...latestRoomData.teams };
    const squadTarget = latestRoomData.settings.squadSize;

    if (auc.highestBidderId && updatedTeams[auc.highestBidderId]) {
      const winner = updatedTeams[auc.highestBidderId];
      updatedTeams[auc.highestBidderId] = {
        ...winner,
        budget: Math.max(0, winner.budget - auc.currentBid),
        roster: [...(winner.roster || []), currentId]
      };
      updatedPlayers[currentId] = {
        ...currentP,
        status: 'SOLD',
        ownerId: auc.highestBidderId,
        soldPrice: auc.currentBid
      };
    } else {
      updatedPlayers[currentId] = { ...currentP, status: 'UNSOLD' };
    }

    const anyTeamNeedsPlayers = Object.values(updatedTeams).some(t => (t.roster?.length || 0) < squadTarget);
    let nextQueue = [...(auc.queue || [])];

    if (nextQueue.length === 0 && anyTeamNeedsPlayers) {
      const unsoldRecycled = Object.values(updatedPlayers).filter(p => p.status === 'UNSOLD');
      unsoldRecycled.forEach(p => {
        updatedPlayers[p.id] = { ...p, status: 'AVAILABLE' };
      });
      nextQueue = unsoldRecycled.map(p => p.id);
    }

    if (!anyTeamNeedsPlayers || nextQueue.length === 0) {
      await transitionToTacticsPhase(updatedTeams, updatedPlayers);
    } else {
      if (latestRoomData.settings.hostMode === 'auctioneer') {
        const roomRef = doc(db, 'artifacts', appId, 'public', 'data', 'fc27_rooms', latestRoomData.code);
        await updateDoc(roomRef, { teams: updatedTeams, players: updatedPlayers, auction: { currentPlayerId: null, currentBid: 0, highestBidderId: null, highestBidderName: null, endsAt: 0, queue: nextQueue, bidHistory: [], awaitingSelection: true } });
        setActiveTab('auctioneer');
        return;
      }
      const randomIndex = Math.floor(Math.random() * nextQueue.length);
      const nextPlayerId = nextQueue.splice(randomIndex, 1)[0];
      const nextP = updatedPlayers[nextPlayerId];
      const roomRef = doc(db, 'artifacts', appId, 'public', 'data', 'fc27_rooms', latestRoomData.code);
      await updateDoc(roomRef, {
        teams: updatedTeams,
        players: updatedPlayers,
        auction: {
          currentPlayerId: nextPlayerId,
          currentBid: getAuctionOpeningPrice(nextP),
          highestBidderId: null,
          highestBidderName: null,
          endsAt: Date.now() + (latestRoomData.settings.auctionSeconds || 15) * 1000,
          queue: nextQueue,
          bidHistory: []
        }
      });
    }
  };

  // Host Fast-Forward Remaining Picks -> Proceeds directly to Starting XI Tactics
  const handleFastForwardAuction = async () => {
    if (!isHost || !roomData || roomData.status !== 'AUCTION') return;
    setLoadingAction(true);
    try {
      const updatedTeams = JSON.parse(JSON.stringify(roomData.teams));
      const updatedPlayers = JSON.parse(JSON.stringify(roomData.players));
      const squadTarget = roomData.settings.squadSize;

      const pool = Object.values(updatedPlayers).filter(p => p.status === 'AVAILABLE');

      const minPos = getAiPositionTargets(squadTarget);

      let progress = true;
      while (progress && pool.length > 0) {
        progress = false;
        const orderedTeams = Object.values(updatedTeams).sort((a, b) => a.roster.length - b.roster.length);

        for (const team of orderedTeams) {
          if (team.roster.length >= squadTarget) continue;
          const spotsLeft = squadTarget - team.roster.length;

          const counts = { GK: 0, DEF: 0, MID: 0, FWD: 0 };
          team.roster.forEach(pid => {
            const pl = updatedPlayers[pid];
            if (pl) counts[pl.pos]++;
          });
          const neededPositions = Object.keys(minPos).filter(pos => counts[pos] < minPos[pos]);
          const neededPos = neededPositions.sort((a, b) => (counts[a] / minPos[a]) - (counts[b] / minPos[b]))[0];
          const positionalTargets = neededPos ? pool.filter(p => p.pos === neededPos) : [];
          const candidatePool = positionalTargets.length ? positionalTargets : pool.filter(p => !minPos[p.pos] || counts[p.pos] < minPos[p.pos] + 1);
          if (!candidatePool.length) continue;
          const bestPick = candidatePool[Math.floor(Math.random() * candidatePool.length)];
          const pickIdx = pool.findIndex(p => p.id === bestPick.id);
          if (pickIdx >= 0) {
            const chosen = pool.splice(pickIdx, 1)[0];
            const finalPrice = 1;
            team.budget = Math.max(0, team.budget - finalPrice);
            team.roster.push(chosen.id);
            updatedPlayers[chosen.id] = {
              ...chosen,
              status: 'SOLD',
              ownerId: team.id,
              soldPrice: finalPrice
            };
            progress = true;
          }
        }
      }

      await transitionToTacticsPhase(updatedTeams, updatedPlayers);
    } finally {
      setLoadingAction(false);
    }
  };

  // ==========================================================================
  // PRE-MATCH STARTING XI & TACTICS HANDLERS
  // ==========================================================================
  const handleChangeFormation = async (newFormation) => {
    if (!user || !roomData || !myTeam) return;
    const autoXI = autoPickStartingXI(myTeam.roster, playersMap, newFormation);
    setSelectedSlotIdx(null);
    const roomRef = doc(db, 'artifacts', appId, 'public', 'data', 'fc27_rooms', roomCode);
    await updateDoc(roomRef, {
      [`teams.${user.uid}.formation`]: newFormation,
      [`teams.${user.uid}.startingXI`]: autoXI,
      [`teams.${user.uid}.tacticsConfirmed`]: false
    });
  };

  const handleAssignPlayerToSlot = async (playerId, targetSlotIdx = selectedSlotIdx) => {
    if (!user || !roomData || !myTeam || targetSlotIdx === null) return;
    const currentXI = [...(myTeam.startingXI || [])];
    const existingIdx = currentXI.indexOf(playerId);

    if (existingIdx !== -1) {
      // Swap positions on the pitch
      const temp = currentXI[targetSlotIdx];
      currentXI[targetSlotIdx] = playerId;
      currentXI[existingIdx] = temp;
    } else {
      // Sub in from bench
      currentXI[targetSlotIdx] = playerId;
    }

    setSelectedSlotIdx(null);
    const roomRef = doc(db, 'artifacts', appId, 'public', 'data', 'fc27_rooms', roomCode);
    await updateDoc(roomRef, {
      [`teams.${user.uid}.startingXI`]: currentXI,
      [`teams.${user.uid}.tacticsConfirmed`]: false
    });
  };

  const handleConfirmTactics = async () => {
    if (!user || !roomData || !myTeam) return;
    const roomRef = doc(db, 'artifacts', appId, 'public', 'data', 'fc27_rooms', roomCode);
    await updateDoc(roomRef, {
      [`teams.${user.uid}.tacticsConfirmed`]: true
    });
  };

  // Launch League & Simulate Matchday 1
  const handleKickoffLeagueSeason = async () => {
    if (!isHost || !roomData) return;
    setLoadingAction(true);
    try {
      const format = roomData.settings.tournamentFormat || 'DOUBLE_ROUND_ROBIN';
      const schedule = format === 'SINGLE_ELIMINATION'
        ? [generateKnockoutMatchday(Object.keys(roomData.teams), 1)]
        : generateDoubleRoundRobinSchedule(roomData.teams, format);
      const standings = {};
      Object.values(roomData.teams).forEach(t => {
        standings[t.id] = {
          teamId: t.id,
          teamName: t.teamName,
          managerName: t.managerName,
          color: t.color,
          mp: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, gd: 0, pts: 0
        };
      });

      const seasonStats = {};
      Object.values(roomData.teams).forEach(t => {
        (t.roster || []).forEach(pid => {
          const p = playersMap[pid];
          if (p) {
            seasonStats[pid] = {
              playerId: pid,
              name: p.name,
              pos: p.pos,
              ovr: p.ovr,
              teamId: t.id,
              teamName: t.teamName,
              apps: 0,
              goals: 0,
              assists: 0,
              cs: 0,
              ratingSum: 0
            };
          }
        });
      });

      // Immediately simulate Matchday 1 so the Live Match Center launches into action
      const md1Results = simulateMatchdayEvents(schedule[0], roomData.teams, playersMap, roomData.season);
      applyMatchdayResultsToLeague(md1Results, standings, seasonStats);
      let firstKnockoutChampion = null;
      if (format === 'SINGLE_ELIMINATION') {
        const winners = md1Results.map(match => match.homeGoals === match.awayGoals
          ? ((roomData.teams[match.homeId]?.roster || []).reduce((sum, pid) => sum + (playersMap[pid]?.ovr || 0), 0) >= (roomData.teams[match.awayId]?.roster || []).reduce((sum, pid) => sum + (playersMap[pid]?.ovr || 0), 0) ? match.homeId : match.awayId)
          : (match.homeGoals > match.awayGoals ? match.homeId : match.awayId));
        const survivors = [...(schedule[0].byeIds || []), ...winners];
        if (survivors.length <= 1) firstKnockoutChampion = survivors[0] || null;
        else schedule.push(generateKnockoutMatchday(survivors, 2));
      }

      const roomRef = doc(db, 'artifacts', appId, 'public', 'data', 'fc27_rooms', roomCode);
      await updateDoc(roomRef, {
        status: 'LEAGUE',
        league: {
          schedule,
          format,
          knockoutRound: 0,
          totalMatchdays: schedule.length,
          completedMatchdays: 1,
          championId: firstKnockoutChampion,
          stage: firstKnockoutChampion ? 'COMPLETE' : format === 'SINGLE_ELIMINATION' ? 'KNOCKOUT' : 'ROUND_ROBIN',
          standings,
          seasonStats,
          latestMatchdayResults: md1Results,
          allResults: md1Results
        }
      });
    } finally {
      setLoadingAction(false);
    }
  };

  const applyMatchdayResultsToLeague = (mdResults, standings, seasonStats) => {
    mdResults.forEach(m => {
      const hSt = standings[m.homeId];
      const aSt = standings[m.awayId];
      hSt.mp++; aSt.mp++;
      hSt.gf += m.homeGoals; hSt.ga += m.awayGoals; hSt.gd = hSt.gf - hSt.ga;
      aSt.gf += m.awayGoals; aSt.ga += m.homeGoals; aSt.gd = aSt.gf - aSt.ga;

      if (m.homeGoals > m.awayGoals) { hSt.w++; hSt.pts += 3; aSt.l++; }
      else if (m.awayGoals > m.homeGoals) { aSt.w++; aSt.pts += 3; hSt.l++; }
      else { hSt.d++; hSt.pts += 1; aSt.d++; aSt.pts += 1; }

      // Apps, Clean Sheets & Base Form
      m.homeParticipants.forEach(pid => {
        const st = seasonStats[pid];
        if (!st) return;
        st.apps++;
        if (m.awayGoals === 0 && (st.pos === 'GK' || st.pos === 'DEF')) st.cs++;
        let rating = 6.3 + (m.homeGoals > m.awayGoals ? 0.5 : m.homeGoals === m.awayGoals ? 0.1 : -0.3) + (Math.random() * 0.8);
        if (m.awayGoals === 0 && (st.pos === 'GK' || st.pos === 'DEF')) rating += 0.5;
        st.ratingSum += Math.min(9.8, Math.max(4.8, rating));
      });

      m.awayParticipants.forEach(pid => {
        const st = seasonStats[pid];
        if (!st) return;
        st.apps++;
        if (m.homeGoals === 0 && (st.pos === 'GK' || st.pos === 'DEF')) st.cs++;
        let rating = 6.3 + (m.awayGoals > m.homeGoals ? 0.5 : m.awayGoals === m.homeGoals ? 0.1 : -0.3) + (Math.random() * 0.8);
        if (m.homeGoals === 0 && (st.pos === 'GK' || st.pos === 'DEF')) rating += 0.5;
        st.ratingSum += Math.min(9.8, Math.max(4.8, rating));
      });

      // Goals & Assists
      m.timeline.forEach(ev => {
        if (ev.type === 'GOAL') {
          if (ev.scorerId && seasonStats[ev.scorerId]) {
            seasonStats[ev.scorerId].goals++;
            seasonStats[ev.scorerId].ratingSum += 0.8;
          }
          if (ev.assisterId && seasonStats[ev.assisterId]) {
            seasonStats[ev.assisterId].assists++;
            seasonStats[ev.assisterId].ratingSum += 0.5;
          }
        }
      });
    });
  };

  // Simulate Next Matchday (or Fast-Sim Rest of Season)
  const handleSimulateNextMatchdays = async (simAllRemaining = false) => {
    if (!isHost || !roomData?.league) return;
    if (!simAllRemaining && isPlayingMatchday && liveClockMin < 90) {
      setErrorMsg('Finish the current matchday broadcast before starting the next one. Use Instant FT if your group is ready.');
      return;
    }
    const currentFixtures = roomData.league.latestMatchdayResults || [];
    const expectedFixtures = roomData.league.schedule?.[roomData.league.completedMatchdays - 1]?.fixtures?.length || 0;
    if (!simAllRemaining && currentFixtures.length < expectedFixtures) {
      setErrorMsg('The current matchday is still being simulated. Wait for all fixtures to finish.');
      return;
    }
    setLoadingAction(true);
    try {
      const league = JSON.parse(JSON.stringify(roomData.league));
      let nextMd = league.completedMatchdays + 1;
      const targetMd = nextMd;

      let latestResults = league.latestMatchdayResults;
      while (nextMd <= (simAllRemaining ? league.totalMatchdays : targetMd)) {
        const mdObj = league.schedule[nextMd - 1];
        if (!mdObj) break;
        const mdRes = simulateMatchdayEvents(mdObj, roomData.teams, playersMap, roomData.season);
        applyMatchdayResultsToLeague(mdRes, league.standings, league.seasonStats);
        league.allResults.push(...mdRes);
        latestResults = mdRes;
        league.completedMatchdays = nextMd;
        const rankedTeamIds = Object.values(league.standings).sort((a, b) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf).map(t => t.teamId);
        const winnerIds = mdRes.map(match => {
          if (match.homeGoals !== match.awayGoals) return match.homeGoals > match.awayGoals ? match.homeId : match.awayId;
          const squadScore = id => (roomData.teams[id]?.roster || []).reduce((sum, pid) => sum + (playersMap[pid]?.ovr || 0), 0);
          return squadScore(match.homeId) >= squadScore(match.awayId) ? match.homeId : match.awayId;
        });
        if (league.format === 'SINGLE_ELIMINATION' && league.stage !== 'COMPLETE') {
          const survivors = [...(mdObj.byeIds || []), ...winnerIds];
          if (survivors.length <= 1) {
            league.stage = 'COMPLETE';
            league.championId = survivors[0] || null;
            league.totalMatchdays = nextMd;
          } else {
            league.schedule.push(generateKnockoutMatchday(survivors, nextMd + 1));
            league.totalMatchdays = league.schedule.length;
          }
        } else if (league.format === 'ROUND_ROBIN_THEN_KNOCKOUT' && league.stage === 'ROUND_ROBIN' && nextMd === league.totalMatchdays) {
          const seeds = rankedTeamIds.slice(0, Math.min(4, rankedTeamIds.length));
          const isFinal = seeds.length < 4;
          const fixtures = isFinal ? [{ homeId: seeds[0], awayId: seeds[1] }] : [{ homeId: seeds[0], awayId: seeds[3] }, { homeId: seeds[1], awayId: seeds[2] }];
          league.schedule.push({ matchday: nextMd + 1, fixtures, stage: isFinal ? 'FINAL' : 'SEMIFINALS' });
          league.totalMatchdays = league.schedule.length;
          league.stage = 'KNOCKOUT';
        } else if (league.format === 'ROUND_ROBIN_THEN_KNOCKOUT' && league.stage === 'KNOCKOUT' && mdObj.stage === 'SEMIFINALS') {
          league.schedule.push({ matchday: nextMd + 1, fixtures: [{ homeId: winnerIds[0], awayId: winnerIds[1] }], stage: 'FINAL' });
          league.totalMatchdays = league.schedule.length;
        } else if (league.format === 'ROUND_ROBIN_THEN_KNOCKOUT' && mdObj.stage === 'FINAL') {
          league.stage = 'COMPLETE';
          league.championId = winnerIds[0] || null;
        }
        nextMd++;
      }

      league.latestMatchdayResults = latestResults;

      // If season just finished, record champion in seasonHistory
      let updatedHistory = [...(roomData.seasonHistory || [])];
      if (league.completedMatchdays >= league.totalMatchdays) {
        const sorted = Object.values(league.standings).sort((a, b) =>
          b.pts !== a.pts ? b.pts - a.pts : b.gd !== a.gd ? b.gd - a.gd : b.gf - a.gf
        );
        if (!updatedHistory.some(h => h.season === roomData.season)) {
          updatedHistory.push({
            season: roomData.season,
            champion: league.championId ? league.standings[league.championId] : sorted[0]
          });
        }
      }

      const roomRef = doc(db, 'artifacts', appId, 'public', 'data', 'fc27_rooms', roomCode);
      await updateDoc(roomRef, {
        league,
        seasonHistory: updatedHistory
      });
    } finally {
      setLoadingAction(false);
    }
  };

  // ==========================================================================
  // MULTI-SEASON PROGRESSION & 5-PLAYER RETENTION HANDLERS
  // ==========================================================================
  const handleAdvanceToOffseasonRetention = async () => {
    if (!isHost || !roomData?.league) return;
    setLoadingAction(true);
    try {
      const nextSeason = roomData.season + 1;
      const progressedPlayers = progressPlayersForNextSeason(roomData.players, roomData.league.seasonStats);
      const regens = generateWonderkids(nextSeason, Object.keys(progressedPlayers).length);
      regens.forEach(r => {
        progressedPlayers[r.id] = { ...r, status: 'AVAILABLE', ownerId: null, soldPrice: 0 };
      });

      const updatedTeams = {};
      const freshBudget = roomData.settings.startingBudget + (roomData.settings.seasonBudgetBoost ?? SEASON_BUDGET_BOOST);

      Object.values(roomData.teams).forEach(team => {
        if (team.isAI) {
          const rosterObjs = (team.roster || [])
            .map(pid => progressedPlayers[pid])
            .filter(Boolean)
            .sort((a, b) => b.ovr - a.ovr);

          const aiRetained = [];
          let spent = 0;
          const minReserve = (roomData.settings.squadSize - 5) * 3;
          for (const p of rosterObjs) {
            if (aiRetained.length < 5 && (spent + p.basePrice) <= (freshBudget - minReserve)) {
              aiRetained.push(p.id);
              spent += p.basePrice;
            }
          }
          updatedTeams[team.id] = {
            ...team,
            budget: freshBudget,
            retainedIds: aiRetained,
            retentionConfirmed: true
          };
        } else {
          updatedTeams[team.id] = {
            ...team,
            budget: freshBudget,
            retainedIds: [],
            retentionConfirmed: false
          };
        }
      });

      const roomRef = doc(db, 'artifacts', appId, 'public', 'data', 'fc27_rooms', roomCode);
      await updateDoc(roomRef, {
        status: 'RETENTION',
        season: nextSeason,
        players: progressedPlayers,
        teams: updatedTeams
      });
    } finally {
      setLoadingAction(false);
    }
  };

  const toggleRetainPlayer = (playerId) => {
    if (!myTeam || myTeam.retentionConfirmed) return;
    if (selectedRetentions.includes(playerId)) {
      setSelectedRetentions(prev => prev.filter(id => id !== playerId));
    } else {
      if (selectedRetentions.length >= 5) {
        setErrorMsg('Maximum 5 players can be retained per off-season.');
        return;
      }
      const pObj = playersMap[playerId];
      const costSoFar = selectedRetentions.reduce((s, id) => s + (playersMap[id]?.basePrice || 0), 0);
      const slotsRemaining = Math.max(0, roomData.settings.squadSize - (selectedRetentions.length + 1));
      const renewalBudget = roomData.settings.startingBudget + (roomData.settings.seasonBudgetBoost ?? SEASON_BUDGET_BOOST);
      if (costSoFar + pObj.basePrice > renewalBudget - (slotsRemaining * 3)) {
        setErrorMsg('Insufficient budget left to fill remaining squad slots if you retain this player.');
        return;
      }
      setErrorMsg('');
      setSelectedRetentions(prev => [...prev, playerId]);
    }
  };

  const confirmMyRetentions = async () => {
    if (!user || !roomData || !myTeam) return;
    const roomRef = doc(db, 'artifacts', appId, 'public', 'data', 'fc27_rooms', roomCode);
    await updateDoc(roomRef, {
      [`teams.${user.uid}.retainedIds`]: selectedRetentions,
      [`teams.${user.uid}.retentionConfirmed`]: true
    });
  };

  const handleLaunchNextSeasonAuction = async () => {
    if (!isHost || !roomData || roomData.status !== 'RETENTION') return;
    setLoadingAction(true);
    try {
      const updatedPlayers = { ...roomData.players };
      const updatedTeams = { ...roomData.teams };
      const freshBudget = roomData.settings.startingBudget + (roomData.settings.seasonBudgetBoost ?? SEASON_BUDGET_BOOST);

      Object.values(updatedPlayers).forEach(p => {
        updatedPlayers[p.id] = { ...p, status: 'AVAILABLE', ownerId: null, soldPrice: 0 };
      });

      Object.values(updatedTeams).forEach(team => {
        const keptIds = (team.retainedIds || []).slice(0, 5);
        let cost = 0;
        keptIds.forEach(pid => {
          if (updatedPlayers[pid]) {
            cost += updatedPlayers[pid].basePrice;
            updatedPlayers[pid] = {
              ...updatedPlayers[pid],
              status: 'SOLD',
              ownerId: team.id,
              soldPrice: updatedPlayers[pid].basePrice
            };
          }
        });
        updatedTeams[team.id] = {
          ...team,
          budget: Math.max(12, freshBudget - cost),
          roster: keptIds,
          retainedIds: [],
          retentionConfirmed: false
        };
      });

      const available = Object.values(updatedPlayers).filter(p => p.status === 'AVAILABLE');
      const orderedQueue = buildMarqueeAuctionQueue(available);
      const firstPlayer = orderedQueue[0];

      const roomRef = doc(db, 'artifacts', appId, 'public', 'data', 'fc27_rooms', roomCode);
      await updateDoc(roomRef, {
        status: 'AUCTION',
        players: updatedPlayers,
        teams: updatedTeams,
        league: null,
        auction: {
          currentPlayerId: firstPlayer.id,
          currentBid: getAuctionOpeningPrice(firstPlayer),
          highestBidderId: null,
          highestBidderName: null,
          endsAt: Date.now() + (roomData.settings.auctionSeconds || 15) * 1000,
          queue: orderedQueue.slice(1).map(p => p.id),
          bidHistory: []
        }
      });
    } finally {
      setLoadingAction(false);
    }
  };

  // ==========================================================================
  // LOADING SCREEN
  // ==========================================================================
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#070b14] text-slate-100 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-emerald-400 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-400 text-sm font-semibold tracking-wide">Preparing your matchday...</p>
        </div>
      </div>
    );
  }

  // ==========================================================================
  // VIEW 1: MULTIPLAYER LANDING / CREATE OR JOIN ROOM
  // ==========================================================================
  if (!roomCode || !roomData) {
    return (
      <div className="min-h-screen bg-[#070b14] text-slate-100 flex flex-col justify-between relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-emerald-900/20 via-[#070b14] to-[#070b14] pointer-events-none" />

        <header className="relative z-10 border-b border-slate-800/80 bg-[#0a101d]/80 backdrop-blur-md">
          <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center text-slate-950 shadow-lg shadow-emerald-500/20">
                <Trophy className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-xl font-black tracking-tight text-white">PITCHSIDE <span className="text-emerald-400">PRO</span></h1>
                <p className="text-xs text-slate-400">Football Auction & Dynasty League</p>
              </div>
            </div>
            <span className="text-xs font-bold px-3 py-1.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/30">
              LIVE AUCTION EDITION
            </span>
          </div>
        </header>

        <main className="relative z-10 max-w-5xl mx-auto w-full px-4 py-8">
          <div className="text-center max-w-2xl mx-auto mb-8">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 mb-3">
              <Sparkles className="w-3.5 h-3.5" /> Build a squad. Shape a dynasty. Own matchday.
            </span>
            <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-white mb-3">
              Every bid writes <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-amber-300">your story.</span>
            </h2>
            <p className="text-slate-400 text-sm">
              Scout the market, outbid your rivals, then lead your club from the first signing to the final whistle. Every season brings new pressure, new stars, and a legacy to defend.
            </p>
          </div>

          {errorMsg && (
            <div className="max-w-3xl mx-auto mb-5 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Player pool comes before club identity so every manager enters the same chosen mode. */}
          <section className="max-w-5xl mx-auto mb-6 rounded-2xl border border-slate-800 bg-[#0d1526] p-5 sm:p-6 shadow-xl">
            <div className="mb-4 flex items-center gap-2 text-emerald-400">
              <Trophy className="h-4 w-4" />
              <h3 className="text-xs font-black uppercase tracking-wider">Step 1: Choose your player pool</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <button type="button" onClick={() => setPlayerPoolMode('all-leagues')} className={`rounded-xl border p-4 text-left transition-all hover:-translate-y-0.5 ${playerPoolMode === 'all-leagues' ? 'border-emerald-400 bg-emerald-500/10 shadow-lg shadow-emerald-950/30' : 'border-slate-800 bg-slate-950/70 hover:border-slate-600'}`}>
                <span className="mb-2 block text-2xl">🌍</span><strong className="block text-sm text-white">World Draft</strong><span className="mt-1 block text-xs text-slate-400">100 stars · balanced across four positions</span>
              </button>
              {LEAGUE_OPTIONS.map(league => <button type="button" key={league.id} onClick={() => { setSelectedLeague(league.id); setPlayerPoolMode('league'); }} className={`rounded-xl border p-4 text-left transition-all hover:-translate-y-0.5 ${playerPoolMode === 'league' && selectedLeague === league.id ? 'border-emerald-400 bg-emerald-500/10 shadow-lg shadow-emerald-950/30' : 'border-slate-800 bg-slate-950/70 hover:border-slate-600'}`}>
                <span className="mb-2 block text-2xl">{league.flag}</span><strong className="block text-sm text-white">{league.name}</strong><span className="mt-1 block text-xs text-slate-400">Current season · 100-player auction shortlist</span>
              </button>)}
            </div>
            <p className="mt-3 text-[11px] text-slate-500">Each pool has 100 players: 30 attackers, 30 midfielders, 30 defenders and 10 goalkeepers. The league is set for the whole room.</p>
          </section>

          <section className="max-w-3xl mx-auto mb-6 rounded-2xl border border-slate-800 bg-[#0d1526] p-5">
            <h3 className="mb-3 text-xs font-black uppercase tracking-wider text-emerald-400">Step 2: Choose your role</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button type="button" onClick={() => setHostModeConfig('player')} className={`rounded-xl border p-4 text-left ${hostModeConfig === 'player' ? 'border-emerald-400 bg-emerald-500/10' : 'border-slate-800 bg-slate-950/70'}`}><strong className="block text-sm text-white">Player / Host</strong><span className="mt-1 block text-xs text-slate-400">Manage your own club and run the room.</span></button>
              <button type="button" onClick={() => { setHostModeConfig('auctioneer'); setAiFillConfig(false); }} className={`rounded-xl border p-4 text-left ${hostModeConfig === 'auctioneer' ? 'border-amber-400 bg-amber-500/10' : 'border-slate-800 bg-slate-950/70'}`}><strong className="block text-sm text-white">Auctioneer / Admin</strong><span className="mt-1 block text-xs text-slate-400">Run the auction without owning a club; manage budgets, squads and the player on the block.</span></button>
            </div>
          </section>

          {/* Manager Profile */}
          {hostModeConfig === 'player' && <div className="max-w-3xl mx-auto bg-[#0d1526] border border-slate-800 rounded-2xl p-5 mb-6 shadow-xl">
            <h3 className="text-xs font-black uppercase tracking-wider text-emerald-400 mb-3.5 flex items-center gap-2">
              <Shield className="w-4 h-4" /> Step 2: Manager & Club Identity
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Manager Name</label>
                <input
                  type="text"
                  placeholder="e.g., Carlo Ancelotti"
                  value={managerName}
                  onChange={e => setManagerName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Club Name</label>
                <input
                  type="text"
                  placeholder="e.g., Galacticos FC"
                  value={teamName}
                  onChange={e => setTeamName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 text-sm"
                />
              </div>
            </div>
          </div>}

          <div className="max-w-3xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Create Room */}
            <div className="bg-[#0d1526] border border-slate-800 rounded-2xl p-6 flex flex-col justify-between shadow-xl">
              <div>
                <h3 className="text-lg font-bold text-white mb-1 flex items-center gap-2">
                  <Plus className="w-5 h-5 text-emerald-400" /> Create Multiplayer Room
                </h3>
                <p className="text-xs text-slate-400 mb-4">Play solo vs smart AI managers or invite friends up to your club limit.</p>

                <div className="space-y-4 mb-6">
                  <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
                    <div className="flex items-center justify-between gap-3 mb-2">
                      <div>
                        <label htmlFor="round-budget" className="block text-xs font-bold text-slate-200">Starting Transfer Budget</label>
                        <span className="text-[11px] text-slate-500">Set the purse for every club</span>
                      </div>
                      <div className="flex items-center rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2.5">
                        <span className="text-sm font-bold text-emerald-300">$</span>
                        <input id="round-budget" type="number" min="100" max="1000" step="10" value={startingBudgetConfig}
                          onChange={e => setStartingBudgetConfig(Math.min(1000, Math.max(100, Number(e.target.value) || 100)))}
                          className="w-16 bg-transparent py-1.5 text-right text-sm font-black text-emerald-300 outline-none" />
                        <span className="ml-1 text-xs font-bold text-emerald-300">M</span>
                      </div>
                    </div>
                    <input aria-label="Starting budget amount" type="range" min="100" max="1000" step="10" value={startingBudgetConfig}
                      onChange={e => setStartingBudgetConfig(Number(e.target.value))} className="w-full accent-emerald-400" />
                    <div className="flex justify-between text-[10px] text-slate-600"><span>$100M</span><span>$1B</span></div>
                    <div className="mt-2 flex gap-1.5">
                      {[100, 250, 500, 1000].map(val => <button key={val} onClick={() => setStartingBudgetConfig(val)}
                        className={`flex-1 rounded-md border py-1 text-[10px] font-bold transition ${startingBudgetConfig === val ? 'border-emerald-500/60 text-emerald-300' : 'border-slate-800 text-slate-500 hover:text-slate-300'}`}>${val}M</button>)}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="round-squad-size" className="mb-1.5 block text-xs font-semibold text-slate-400">Squad Size</label>
                      <div className="flex items-center rounded-lg border border-slate-800 bg-slate-950 px-3">
                        <input id="round-squad-size" type="number" min="11" max="25" value={squadSizeConfig}
                          onChange={e => { const size = Math.min(25, Math.max(11, Number(e.target.value) || 11)); setSquadSizeConfig(size); setMaxManagersConfig(current => Math.min(current, Math.max(2, Math.floor(100 / size)))); }}
                          className="w-full bg-transparent py-2 text-sm font-bold text-white outline-none" />
                        <span className="text-[10px] text-slate-500">players</span>
                      </div>
                    </div>
                    <div>
                      <label htmlFor="round-timer" className="mb-1.5 block text-xs font-semibold text-slate-400">Bid Timer</label>
                      <select id="round-timer" value={auctionSecondsConfig} onChange={e => setAuctionSecondsConfig(Number(e.target.value))}
                        className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm font-bold text-white outline-none focus:border-emerald-500">
                        {[10, 15, 20, 30].map(seconds => <option key={seconds} value={seconds}>{seconds} seconds</option>)}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="round-format" className="mb-1.5 block text-xs font-semibold text-slate-400">Tournament Format</label>
                    <select id="round-format" value={tournamentFormatConfig} onChange={e => setTournamentFormatConfig(e.target.value)} className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm font-bold text-white outline-none focus:border-emerald-500">
                      <option value="DOUBLE_ROUND_ROBIN">Home & away league</option>
                      <option value="SINGLE_ROUND_ROBIN">Single round robin</option>
                      <option value="ROUND_ROBIN_THEN_KNOCKOUT">Round robin + top four playoffs</option>
                      <option value="SINGLE_ELIMINATION">Single elimination cup</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="round-managers" className="mb-1.5 block text-xs font-semibold text-slate-400">Maximum Clubs</label>
                    <div className="flex items-center gap-3 rounded-lg border border-slate-800 bg-slate-950 px-3 py-2">
                      <input id="round-managers" type="range" min="2" max={Math.min(8, Math.floor(100 / squadSizeConfig))} value={Math.min(maxManagersConfig, Math.floor(100 / squadSizeConfig))}
                        onChange={e => setMaxManagersConfig(Number(e.target.value))} className="w-full accent-emerald-400" />
                      <span className="min-w-16 text-right text-xs font-bold text-white">{maxManagersConfig} clubs</span>
                    </div>
                  </div>

                  <label className="flex items-center justify-between p-3 rounded-xl bg-slate-950 border border-slate-800 cursor-pointer">
                    <div>
                      <span className="text-xs font-bold text-slate-200 block">Fill Empty Slots with AI Managers</span>
                      <span className="text-[11px] text-slate-500">Auto-adds AI clubs to reach your club limit</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={aiFillConfig}
                      onChange={e => setAiFillConfig(e.target.checked)}
                      className="w-4 h-4 accent-emerald-500 rounded"
                    />
                  </label>
                </div>
              </div>

              <button
                onClick={handleCreateRoom}
                disabled={loadingAction}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-sm shadow-lg shadow-emerald-500/20 transition flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {loadingAction ? 'Creating Room...' : 'Create Room & Enter Lobby'} <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* Join Room */}
            <div className="bg-[#0d1526] border border-slate-800 rounded-2xl p-6 flex flex-col justify-between shadow-xl">
              <div>
                <h3 className="text-lg font-bold text-white mb-1 flex items-center gap-2">
                  <UserPlus className="w-5 h-5 text-sky-400" /> Join Friend's Room
                </h3>
                <p className="text-xs text-slate-400 mb-4">Enter a 6-character room code to join an active lobby.</p>

                <div className="mb-5">
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">6-Character Room Code</label>
                  <input
                    type="text"
                    maxLength={6}
                    placeholder="e.g., CLUB27"
                    value={joinCodeInput}
                    onChange={e => setJoinCodeInput(e.target.value.toUpperCase())}
                    className="w-full px-4 py-3.5 rounded-xl bg-slate-950 border border-slate-800 text-center text-2xl font-mono font-black tracking-[0.35em] text-sky-400 placeholder-slate-700 focus:outline-none focus:border-sky-500 uppercase"
                  />
                </div>

                <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800/80 space-y-2 text-xs text-slate-400">
                  <p className="font-bold text-slate-200">Season Loop Highlights:</p>
                  <ul className="space-y-1 list-disc list-inside text-[11px]">
                    <li>Shuffled live auction: 30 top-rated players per outfield position and 10 keepers.</li>
                    <li>Interactive 4-3-3, 4-4-2, 4-2-3-1 & 3-5-2 Starting XI builder.</li>
                    <li>Live 90-minute broadcast matchdays with 1x/2x/4x speed.</li>
                  </ul>
                </div>
              </div>

              <button
                onClick={handleJoinRoom}
                disabled={loadingAction}
                className="w-full py-3 px-4 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-sm shadow-lg shadow-sky-500/20 transition flex items-center justify-center gap-2 mt-6 disabled:opacity-50"
              >
                {loadingAction ? 'Joining...' : 'Join Multiplayer Room'} <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // ==========================================================================
  // VIEW 2: MULTIPLAYER LOBBY WAITING ROOM
  // ==========================================================================
  if (roomData.status === 'LOBBY') {
    const canStart = isHost && (teamList.length >= 2 || roomData.settings.fillWithAI);
    return (
      <div className="min-h-screen bg-[#070b14] text-slate-100 p-4 sm:p-8">
        <div className="max-w-4xl mx-auto">
          <div className="flex flex-wrap items-center justify-between gap-4 bg-[#0d1526] border border-slate-800 rounded-2xl p-5 mb-6">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">Multiplayer Room Lobby</span>
              <h1 className="text-2xl font-black text-white">Ready for Kickoff</h1>
            </div>
            <div className="bg-slate-950 border border-slate-800 px-4 py-2 rounded-xl text-center">
              <span className="block text-[10px] uppercase tracking-wider text-slate-500">Share Room Code</span>
              <span className="font-mono text-xl font-black tracking-widest text-amber-400">{roomData.code}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 bg-[#0d1526] border border-slate-800 rounded-2xl p-6">
              <h2 className="text-base font-bold text-white flex items-center gap-2 mb-4">
                <Users className="w-5 h-5 text-emerald-400" /> Managers in Lobby ({teamList.length}/{roomData.settings.maxManagers || 8})
              </h2>
              <div className="space-y-3">
                {teamList.map(t => (
                  <div key={t.id} className="flex items-center justify-between p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-slate-950 text-sm" style={{ backgroundColor: t.color }}>
                        {t.teamName.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white text-sm">{t.teamName}</span>
                          {t.id === roomData.hostId && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">HOST</span>
                          )}
                        </div>
                        <span className="text-xs text-slate-400">Manager: {t.managerName}</span>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                      <CheckCircle className="w-3.5 h-3.5" /> Ready
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-[#0d1526] border border-slate-800 rounded-2xl p-6 flex flex-col justify-between">
              <div className="space-y-3 text-sm">
                <h3 className="text-base font-bold text-white mb-2">Room Configuration</h3>
                <div className="flex justify-between py-2 border-b border-slate-800">
                  <span className="text-slate-400">Budget</span>
                  <span className="font-bold text-emerald-400">${roomData.settings.startingBudget}M</span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-800">
                  <span className="text-slate-400">Annual Renewal Boost</span>
                  <span className="font-bold text-emerald-300">+${roomData.settings.seasonBudgetBoost ?? SEASON_BUDGET_BOOST}M</span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-800">
                  <span className="text-slate-400">Squad Size</span>
                  <span className="font-bold text-white">{roomData.settings.squadSize} Players</span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-800">
                  <span className="text-slate-400">Bid Timer</span>
                  <span className="font-bold text-white">{roomData.settings.auctionSeconds || 15}s</span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-800">
                  <span className="text-slate-400">Club Limit</span>
                  <span className="font-bold text-white">{roomData.settings.maxManagers || 8} clubs</span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-800">
                  <span className="text-slate-400">Database</span>
                  <span className="font-bold text-amber-400">{roomData.settings.playerPoolMode === 'all-leagues' ? 'World Draft' : roomData.settings.selectedLeague?.replace(' EA SPORTS', '') || 'League Draft'}</span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-slate-400">AI Auto-Fill</span>
                  <span className="font-bold text-sky-400">{roomData.settings.fillWithAI ? `Enabled (${roomData.settings.maxManagers || 4} clubs)` : 'Off'}</span>
                </div>
              </div>

              <div className="mt-6">
                {isHost ? (
                  <button
                    onClick={handleStartAuction}
                    disabled={!canStart || loadingAction}
                    className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-sm shadow-lg shadow-emerald-500/20 transition flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <Gavel className="w-4 h-4" />
                    {loadingAction ? 'Launching...' : 'Start Marquee Auction'}
                  </button>
                ) : (
                  <p className="text-center text-xs text-slate-500">Waiting for host to start the auction...</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================================================
  // VIEW 3: MAIN GAME DASHBOARD (AUCTION / TACTICS / MATCHDAY / TABLE / STATS / RETENTION)
  // ==========================================================================
  const league = roomData.league;
  const sortedStandings = league?.standings
    ? Object.values(league.standings).sort((a, b) =>
        b.pts !== a.pts ? b.pts - a.pts : b.gd !== a.gd ? b.gd - a.gd : b.gf - a.gf
      )
    : [];

  const filteredPool = Object.values(playersMap)
    .filter(p => {
      if (poolPosFilter !== 'ALL' && p.pos !== poolPosFilter) return false;
      if (poolSearch.trim() && !p.name.toLowerCase().includes(poolSearch.toLowerCase())) return false;
      return true;
    })
    .sort((a, b) => b.ovr - a.ovr);

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 flex flex-col">
      {/* Broadcast Top Header */}
      <header className="sticky top-0 z-30 bg-[#0a101d]/95 backdrop-blur-md border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center text-slate-950 font-black">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-black text-white text-sm sm:text-base tracking-tight">PITCHSIDE PRO</span>
                <span className="px-2 py-0.5 rounded text-[11px] font-black bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  SEASON {roomData.season}
                </span>
                <span className="px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                  #{roomData.code}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Stage: <strong className="text-slate-200">{roomData.status}</strong> • {roomData.settings.playerPoolMode === 'all-leagues' ? 'World Draft' : roomData.settings.selectedLeague?.replace(' EA SPORTS', '') || 'League Draft'} · {roomData.settings.playerPoolCount || Object.keys(roomData.players || {}).length} players
              </p>
            </div>
          </div>

          {myTeam && (
            <div className="flex items-center gap-3 bg-slate-950 border border-slate-800 px-3.5 py-1.5 rounded-xl">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: myTeam.color }} />
                <span className="text-xs font-bold text-white hidden sm:inline">{myTeam.teamName}</span>
              </div>
              <div className="h-4 w-px bg-slate-800" />
              <div className="text-xs">
                <span className="text-slate-400">Budget: </span>
                <span className="font-black text-emerald-400">${myTeam.budget}M</span>
              </div>
              <div className="h-4 w-px bg-slate-800" />
              <div className="text-xs">
                <span className="text-slate-400">Roster: </span>
                <span className="font-bold text-white">{myTeam.roster?.length || 0}/{roomData.settings.squadSize}</span>
              </div>
            </div>
          )}
        </div>

        {/* Navigation Tabs */}
        <div className="max-w-7xl mx-auto px-4 flex items-center gap-1 overflow-x-auto border-t border-slate-800/60">
          {roomData.status === 'AUCTION' && (
            <button
              onClick={() => setActiveTab('auction')}
              className={`px-4 py-2.5 text-xs font-bold border-b-2 transition whitespace-nowrap flex items-center gap-1.5 ${
                activeTab === 'auction' ? 'border-amber-400 text-amber-400' : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Gavel className="w-3.5 h-3.5" /> Live Auction Block
            </button>
          )}
          {roomData.status === 'AUCTION' && myTeam && (
            <button onClick={() => setActiveTab('squad')} className={`px-4 py-2.5 text-xs font-bold border-b-2 transition whitespace-nowrap flex items-center gap-1.5 ${activeTab === 'squad' ? 'border-sky-400 text-sky-400' : 'border-transparent text-slate-400 hover:text-slate-200'}`}>
              <Users className="w-3.5 h-3.5" /> My Squad ({myTeam.roster?.length || 0})
            </button>
          )}
          {isHost && roomData.settings.hostMode === 'auctioneer' && (
            <button onClick={() => setActiveTab('auctioneer')} className={`px-4 py-2.5 text-xs font-bold border-b-2 transition whitespace-nowrap flex items-center gap-1.5 ${activeTab === 'auctioneer' ? 'border-amber-400 text-amber-400' : 'border-transparent text-slate-400 hover:text-slate-200'}`}><Shield className="w-3.5 h-3.5" /> Auctioneer Desk</button>
          )}
          {(roomData.status === 'TACTICS' || roomData.status === 'LEAGUE') && (
            <button
              onClick={() => setActiveTab('tactics')}
              className={`px-4 py-2.5 text-xs font-bold border-b-2 transition whitespace-nowrap flex items-center gap-1.5 ${
                activeTab === 'tactics' ? 'border-emerald-400 text-emerald-400' : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" /> Starting XI & Tactics
            </button>
          )}
          {roomData.status === 'LEAGUE' && league && (
            <>
              <button
                onClick={() => setActiveTab('matchday')}
                className={`px-4 py-2.5 text-xs font-bold border-b-2 transition whitespace-nowrap flex items-center gap-1.5 ${
                  activeTab === 'matchday' ? 'border-emerald-400 text-emerald-400' : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Activity className="w-3.5 h-3.5" /> Live Match Center (MD {league.completedMatchdays}/{league.totalMatchdays})
              </button>
              <button
                onClick={() => setActiveTab('standings')}
                className={`px-4 py-2.5 text-xs font-bold border-b-2 transition whitespace-nowrap flex items-center gap-1.5 ${
                  activeTab === 'standings' ? 'border-emerald-400 text-emerald-400' : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Trophy className="w-3.5 h-3.5" /> League Standings
              </button>
            </>
          )}
          {roomData.status === 'RETENTION' && (
            <button
              onClick={() => setActiveTab('retention')}
              className={`px-4 py-2.5 text-xs font-bold border-b-2 transition whitespace-nowrap flex items-center gap-1.5 ${
                activeTab === 'retention' ? 'border-amber-400 text-amber-400' : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Lock className="w-3.5 h-3.5" /> Off-Season Retention (Max 5)
            </button>
          )}
          <button
            onClick={() => setActiveTab('stats')}
            className={`px-4 py-2.5 text-xs font-bold border-b-2 transition whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'stats' ? 'border-emerald-400 text-emerald-400' : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" /> Player Stats & Ratings
          </button>
        </div>
      </header>

      {errorMsg && (
        <div className="max-w-7xl mx-auto w-full px-4 pt-3">
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center justify-between">
            <span className="flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {errorMsg}</span>
            <button onClick={() => setErrorMsg('')} className="text-rose-400 hover:text-white font-bold">Dismiss</button>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* PHASE 1: LIVE MARQUEE AUCTION BLOCK                                  */}
      {/* ==================================================================== */}
      {activeTab === 'auction' && roomData.status === 'AUCTION' && !currentAuctionPlayer && <main className="max-w-3xl mx-auto w-full px-4 py-20 text-center"><div className="rounded-2xl border border-amber-400/20 bg-[#0d1526] p-10"><div className="text-3xl">🎙️</div><h1 className="mt-3 text-2xl font-black text-white">The auctioneer is choosing the next player</h1><p className="mt-2 text-sm text-slate-400">The next lot will appear here shortly. Check your squad while you wait.</p><button onClick={() => setActiveTab('squad')} className="mt-5 rounded-xl border border-sky-400/30 bg-sky-500/10 px-5 py-3 text-sm font-bold text-sky-200">View my squad</button></div></main>}
      {activeTab === 'auction' && roomData.status === 'AUCTION' && currentAuctionPlayer && (
        <main className="max-w-7xl mx-auto w-full px-4 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-5">
            <div className="bg-gradient-to-br from-[#0d1526] via-[#0d1526] to-amber-950/20 border border-slate-800 rounded-2xl p-6 shadow-2xl">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-full text-xs font-black bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                    {currentAuctionPlayer.ovr >= 89 ? 'MARQUEE TIER 1 STAR' : currentAuctionPlayer.ovr >= 87 ? 'MARQUEE TIER 2' : 'ON THE BLOCK'}
                  </span>
                  <span className="text-xs text-slate-400">{roomData.auction?.queue?.length || 0} players in queue</span>
                </div>

                <div className={`px-4 py-1.5 rounded-xl border font-mono text-xl font-black flex items-center gap-2 ${
                  secondsLeft <= 5 ? 'bg-rose-500/20 border-rose-500 text-rose-400 animate-pulse' : 'bg-slate-950 border-slate-800 text-emerald-400'
                }`}>
                  <Clock className="w-4 h-4" /> 00:{secondsLeft.toString().padStart(2, '0')}
                </div>
              </div>

              {/* Player Card + EA FC 27 6-Stat Block */}
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-6 border-b border-slate-800">
                <div className="flex items-center gap-4">
                  <div className={`w-20 h-20 rounded-2xl flex flex-col items-center justify-center ${getOvrBadgeStyle(currentAuctionPlayer.ovr)}`}>
                    <span className="text-3xl leading-none">{currentAuctionPlayer.ovr}</span>
                    <span className="text-[10px] uppercase tracking-wider mt-1">OVR</span>
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`px-2.5 py-0.5 rounded text-xs font-extrabold border ${getPosBadgeStyle(currentAuctionPlayer.pos)}`}>
                        {currentAuctionPlayer.pos}
                      </span>
                      <span className="text-xs font-semibold text-slate-400">Age {currentAuctionPlayer.age}</span>
                      {currentAuctionPlayer.lastDelta !== undefined && currentAuctionPlayer.lastDelta !== 0 && (
                        <span className={`text-xs font-bold px-1.5 py-0.5 rounded ${
                          currentAuctionPlayer.lastDelta > 0 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
                        }`}>
                          {currentAuctionPlayer.lastDelta > 0 ? `▲+${currentAuctionPlayer.lastDelta}` : `▼${currentAuctionPlayer.lastDelta}`}
                        </span>
                      )}
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">{currentAuctionPlayer.name}</h2>
                  <p className="text-xs text-slate-400 mt-1">Opening Bid: <strong className="text-amber-300">${getAuctionOpeningPrice(currentAuctionPlayer)}M</strong> <span className="text-slate-600">· Market value ${currentAuctionPlayer.basePrice}M</span></p>
                  </div>
                </div>

                {/* 6 EA FC 27 Attributes */}
                <div className="grid grid-cols-6 gap-2 w-full md:w-auto bg-slate-950 border border-slate-800 p-3 rounded-xl text-center">
                  {[
                    { label: currentAuctionPlayer.pos === 'GK' ? 'DIV' : 'PAC', val: currentAuctionPlayer.pac },
                    { label: currentAuctionPlayer.pos === 'GK' ? 'HAN' : 'SHO', val: currentAuctionPlayer.sho },
                    { label: currentAuctionPlayer.pos === 'GK' ? 'KIC' : 'PAS', val: currentAuctionPlayer.pas },
                    { label: currentAuctionPlayer.pos === 'GK' ? 'REF' : 'DRI', val: currentAuctionPlayer.dri },
                    { label: currentAuctionPlayer.pos === 'GK' ? 'SPD' : 'DEF', val: currentAuctionPlayer.def },
                    { label: currentAuctionPlayer.pos === 'GK' ? 'POS' : 'PHY', val: currentAuctionPlayer.phy }
                  ].map(attr => (
                    <div key={attr.label} className="px-1.5">
                      <span className="block text-[10px] font-bold text-slate-500">{attr.label}</span>
                      <span className={`text-sm font-black ${attr.val >= 88 ? 'text-amber-400' : attr.val >= 80 ? 'text-emerald-400' : 'text-slate-200'}`}>
                        {attr.val}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Current Bid & Leader */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 my-5">
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">
                  <span className="text-xs text-slate-400 block mb-1">Current Highest Bid</span>
                  <span className="text-3xl font-black text-emerald-400">${roomData.auction.currentBid}M</span>
                </div>
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">
                  <span className="text-xs text-slate-400 block mb-1">Leading Club</span>
                  {roomData.auction.highestBidderName ? (
                    <span className="text-xl font-extrabold text-white flex items-center gap-2">
                      <Crown className="w-5 h-5 text-amber-400" />
                      {roomData.auction.highestBidderName}
                      {roomData.auction.highestBidderId === user?.uid && (
                        <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">YOU</span>
                      )}
                    </span>
                  ) : (
                    <span className="text-sm font-semibold text-slate-500 italic">Open for bids at ${getAuctionOpeningPrice(currentAuctionPlayer)}M</span>
                  )}
                </div>
              </div>

              {/* Streamlined +1M / +2M Bidding Controls */}
              {myTeam && (() => {
                const currentLeadingBid = roomData.auction.highestBidderId ? roomData.auction.currentBid : (getAuctionOpeningPrice(currentAuctionPlayer) - 1);
                const nextBid1 = currentLeadingBid + 1;
                const nextBid2 = currentLeadingBid + 2;
                const spotsLeft = roomData.settings.squadSize - (myTeam.roster?.length || 0);
                const maxAllowed = myTeam.budget - Math.max(0, (spotsLeft - 1) * 3);
                const isWinning = roomData.auction.highestBidderId === user?.uid;

                return (
                  <div className="space-y-3">
                    <div className="flex justify-between text-xs text-slate-400">
                      <span>Max Legal Bid: <strong className="text-white">${Math.max(0, maxAllowed)}M</strong></span>
                      <span>Remaining Slots: <strong className="text-white">{spotsLeft}</strong></span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      <button
                        onClick={() => placeBid(1)}
                        disabled={isWinning || spotsLeft <= 0 || nextBid1 > maxAllowed}
                        className="py-3.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-600 text-slate-950 font-black text-sm transition flex flex-col items-center justify-center shadow-lg shadow-emerald-500/20"
                      >
                        <span>+£1M Bid</span>
                        <span className="text-[10px] font-bold opacity-80">${nextBid1}M Total</span>
                      </button>
                      <button
                        onClick={() => placeBid(2)}
                        disabled={isWinning || spotsLeft <= 0 || nextBid2 > maxAllowed}
                        className="py-3.5 px-4 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:bg-slate-800 disabled:text-slate-600 text-slate-950 font-black text-sm transition flex flex-col items-center justify-center shadow-lg shadow-teal-500/20"
                      >
                        <span>+£2M Bid</span>
                        <span className="text-[10px] font-bold opacity-80">${nextBid2}M Total</span>
                      </button>
                      <button
                        onClick={() => placeBid(maxAllowed - currentLeadingBid)}
                        disabled={isWinning || spotsLeft <= 0 || maxAllowed <= currentLeadingBid}
                        className="py-3.5 px-4 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 disabled:opacity-40 text-amber-300 font-bold text-xs border border-amber-500/40 transition flex flex-col items-center justify-center col-span-2 sm:col-span-1"
                      >
                        <span>Max Bid (${maxAllowed}M)</span>
                        <span className="text-[10px] opacity-75">All-In</span>
                      </button>
                    </div>
                  </div>
                );
              })()}

              {/* Host Controls */}
              {isHost && (
                <div className="mt-6 pt-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-slate-500 font-semibold">Host Controls:</span>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => resolveCurrentLotAndAdvance(roomData)}
                      disabled={loadingAction}
                      className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 flex items-center gap-1.5"
                    >
                      <Gavel className="w-3.5 h-3.5 text-amber-400" /> Hammer / Skip Lot
                    </button>
                    <button
                      onClick={handleFastForwardAuction}
                      disabled={loadingAction}
                      className="px-3.5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-bold border border-amber-500/40 flex items-center gap-1.5"
                    >
                      <FastForward className="w-3.5 h-3.5" /> Fast-Forward Remaining Picks → Set Tactics
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Live Bid Feed */}
            <div className="bg-[#0d1526] border border-slate-800 rounded-2xl p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">Recent Bids</h3>
              {roomData.auction.bidHistory?.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {roomData.auction.bidHistory.map((b, i) => (
                    <div key={i} className="flex items-center justify-between text-xs py-1.5 px-3 rounded-lg bg-slate-950 border border-slate-800">
                      <span className="font-bold text-slate-200">{b.bidder}</span>
                      <span className="font-mono font-black text-emerald-400">${b.amount}M</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">No bids placed yet on {currentAuctionPlayer.name}.</p>
              )}
            </div>
          </div>

          {/* Right Column: Budgets & Roster Tracker */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-[#0d1526] border border-slate-800 rounded-2xl p-5">
              <h3 className="text-sm font-bold text-white mb-3.5 flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-emerald-400" /> Club Budgets & Squads
              </h3>
              <div className="mb-3 rounded-lg border border-slate-800 bg-slate-950/70 p-2.5 text-[10px] font-mono text-slate-400">
                Available: <span className="text-amber-300">GK {availablePositionCounts.GK}</span> · <span className="text-sky-300">DEF {availablePositionCounts.DEF}</span> · <span className="text-emerald-300">MID {availablePositionCounts.MID}</span> · <span className="text-rose-300">ATK {availablePositionCounts.FWD}</span>
              </div>
              <div className="space-y-2.5">
                {budgetBoardTeams.map(t => {
                  const rosterObjs = (t.roster || []).map(id => playersMap[id]).filter(Boolean);
                  const counts = { GK: 0, DEF: 0, MID: 0, FWD: 0 };
                  rosterObjs.forEach(p => { counts[p.pos]++; });
                  return (
                    <div key={t.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: t.color }} />
                          <span className="text-xs font-bold text-white">{t.teamName}</span>
                          {t.isAI && <span className="text-[10px] px-1.5 rounded bg-slate-800 text-slate-400">AI</span>}
                        </div>
                        <span className="text-xs font-black text-emerald-400">${t.budget}M</span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span>{rosterObjs.length}/{roomData.settings.squadSize} Signed</span>
                        <span className="font-mono">
                          <span className="text-amber-400">GK:{counts.GK}</span>{' '}
                          <span className="text-sky-400">DEF:{counts.DEF}</span>{' '}
                          <span className="text-emerald-400">MID:{counts.MID}</span>{' '}
                          <span className="text-rose-400">FWD:{counts.FWD}</span>
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </main>
      )}

      {activeTab === 'squad' && roomData.status === 'AUCTION' && myTeam && (
        <main className="max-w-7xl mx-auto w-full px-4 py-6 page-enter">
          <section className="rounded-2xl border border-sky-500/20 bg-[#0d1526] p-5 sm:p-7 shadow-xl">
            <div className="flex items-center justify-between gap-3 mb-5"><div><p className="text-xs font-black uppercase tracking-widest text-sky-300">Live auction · Your club</p><h1 className="mt-1 text-2xl font-black text-white">{myTeam.teamName} squad</h1></div><div className="rounded-xl bg-slate-950 px-4 py-2 text-right"><span className="block text-[10px] uppercase text-slate-500">Available budget</span><strong className="text-lg text-emerald-300">${myTeam.budget}M</strong></div></div>
            {!(myTeam.roster || []).length ? <p className="rounded-xl border border-dashed border-slate-700 p-8 text-center text-sm text-slate-400">Your squad is empty so far. Signed players will appear here as the auction moves on.</p> : <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">{myTeam.roster.map(id => playersMap[id]).filter(Boolean).map(p => <article key={p.id} className="rounded-xl border border-slate-800 bg-slate-950/70 p-4"><div className="flex items-start justify-between gap-2"><div><strong className="text-sm text-white">{p.name}</strong><p className="mt-1 text-xs text-slate-400">{p.pos} · Age {p.age} · OVR {p.ovr}</p></div><span className="rounded-md bg-emerald-500/10 px-2 py-1 text-xs font-black text-emerald-300">${p.soldPrice || 1}M</span></div></article>)}</div>}
          </section>
        </main>
      )}

      {activeTab === 'auctioneer' && isHost && roomData.settings.hostMode === 'auctioneer' && (
        <main className="max-w-7xl mx-auto w-full px-4 py-6 space-y-5 page-enter">
          <section className="rounded-2xl border border-amber-500/20 bg-[#0d1526] p-5 sm:p-7 shadow-xl">
            <p className="text-xs font-black uppercase tracking-widest text-amber-300">Auctioneer / admin</p><h1 className="mt-1 text-2xl font-black text-white">Room control desk</h1><p className="mt-1 text-sm text-slate-400">Adjust budgets, edit squads and set the next player on the block.</p>
            {roomData.status === 'AUCTION' && <div className="mt-5 flex flex-col gap-3"><div className="flex flex-wrap gap-2">{[["ALL","All"],["FWD","Attackers"],["MID","Midfielders"],["DEF","Defenders"],["GK","Keepers"]].map(([pos,label]) => <button type="button" key={pos} onClick={() => setAuctioneerPositionFilter(pos)} className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-bold text-slate-200 hover:border-amber-400">{label} · {pos === "ALL" ? Object.values(availablePositionCounts).reduce((sum,n) => sum+n,0) : availablePositionCounts[pos]}</button>)}<input aria-label="Search players" value={auctioneerPlayerSearch} onChange={e => setAuctioneerPlayerSearch(e.target.value)} placeholder="Search by name…" className="min-w-[180px] flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" /></div><select aria-label="Select next player" value={auctioneerPlayerChoice} onChange={e => setAuctioneerPlayerChoice(e.target.value)} className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"><option value="">Choose a player to bring up next…</option>{auctioneerPickerPlayers.map(p => <option key={p.id} value={p.id}>{p.name} · {p.pos} · OVR {p.ovr}</option>)}</select><button onClick={handleAuctioneerPickNext} disabled={!auctioneerPlayerChoice || loadingAction} className="rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-black text-slate-950 disabled:opacity-40">Bring to auction</button></div>}
          </section>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">{budgetBoardTeams.map(team => <section key={team.id} className="rounded-2xl border border-slate-800 bg-[#0d1526] p-4"><div className="flex items-center justify-between gap-3"><div><h2 className="font-black text-white">{team.teamName}</h2><p className="text-xs text-slate-400">{team.managerName} · {team.roster.length}/{roomData.settings.squadSize} players</p></div><div className="flex items-center gap-1"><button onClick={() => handleAuctioneerBudget(team.id, -10)} className="rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs text-white">−$10M</button><strong className="min-w-20 text-center text-emerald-300">${team.budget}M</strong><button onClick={() => handleAuctioneerBudget(team.id, 10)} className="rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs text-white">+$10M</button></div></div><div className="mt-3 flex gap-2"><select id={`admin-player-${team.id}`} className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-950 px-2 py-2 text-xs text-white"><option value="">Add an available player…</option>{Object.values(roomData.players).filter(p => p.status === 'AVAILABLE').sort((a,b) => b.ovr-a.ovr).map(p => <option key={p.id} value={p.id}>{p.name} · {p.pos} · {p.ovr}</option>)}</select><button onClick={() => { const el = document.getElementById(`admin-player-${team.id}`); if (el?.value) handleAuctioneerAddPlayer(team.id, el.value); }} className="rounded-lg bg-emerald-500 px-3 py-2 text-xs font-black text-slate-950">Add · $1M</button></div><div className="mt-3 flex flex-wrap gap-2">{(team.roster || []).map(id => roomData.players[id]).filter(Boolean).map(p => <span key={p.id} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-[11px] text-slate-300">{p.name}<button aria-label={`Remove ${p.name}`} onClick={() => handleAuctioneerRemovePlayer(team.id, p.id)} className="font-black text-rose-400">×</button></span>)}</div></section>)}</div>
        </main>
      )}

      {activeTab === 'tactics' && roomData.status === 'TACTICS' && isHost && roomData.settings.hostMode === 'auctioneer' && (() => {
 const allConfirmed = Object.values(teamsMap).every(team => team.isAI || team.tacticsConfirmed);
 const confirmedCount = Object.values(teamsMap).filter(team => team.isAI || team.tacticsConfirmed).length;
 return <main className="max-w-6xl mx-auto w-full px-4 py-6 space-y-5">
  <section className="rounded-2xl border border-amber-500/20 bg-[#0d1526] p-6">
   <h1 className="text-2xl font-black text-white">Auctioneer · season setup</h1>
   <p className="mt-2 text-sm text-slate-400">Lineups confirmed: {confirmedCount}/{teamList.length}</p>
   <div className="mt-4 grid gap-3 sm:grid-cols-2">{teamList.map(team => <article key={team.id} className="rounded-xl border border-slate-800 bg-slate-950 p-4"><div className="flex justify-between"><strong className="text-white">{team.teamName}</strong><span className={team.isAI || team.tacticsConfirmed ? 'text-emerald-300' : 'text-amber-300'}>{team.isAI || team.tacticsConfirmed ? 'Confirmed' : 'Waiting'}</span></div><p className="mt-2 text-xs text-slate-400">{(team.startingXI || []).map(id => playersMap[id]?.name).filter(Boolean).join(' · ') || 'Lineup not set'}</p></article>)}</div>
  </section>
  <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-500/20 bg-amber-500/5 p-5"><div><h2 className="font-black text-white">{allConfirmed ? 'All clubs are ready' : 'Waiting for lineup confirmations'}</h2><p className="mt-1 text-xs text-slate-400">{allConfirmed ? 'Starting simulates Matchday 1.' : 'Every club must confirm before the season starts.'}</p></div><button onClick={handleKickoffLeagueSeason} disabled={!allConfirmed || loadingAction} className="rounded-xl bg-amber-400 px-5 py-3 text-sm font-black text-slate-950 disabled:opacity-40"><Play className="mr-2 inline h-4 w-4"/>{loadingAction ? 'Preparing…' : 'Start season & simulate Matchday 1'}</button></section>
 </main>;
})()}

      {/* PHASE 2: STARTING XI & TACTICS */}
      {activeTab === 'tactics' && (roomData.status === 'TACTICS' || roomData.status === 'LEAGUE') && myTeam && (() => {
        const formationKey = myTeam.formation || '4-3-3';
        const formation = FORMATIONS[formationKey] || FORMATIONS['4-3-3'];
        const startingXI = myTeam.startingXI || [];
        const starters = new Set(startingXI);
        const bench = (myTeam.roster || []).filter(id => !starters.has(id)).map(id => playersMap[id]).filter(Boolean);
        const rosterPlayers = (myTeam.roster || []).map(id => playersMap[id]).filter(Boolean);
        const suggestedFormation = recommendFormation(myTeam.roster, playersMap);
        const selectedPlayer = selectedSlotIdx === null ? null : playersMap[startingXI[selectedSlotIdx]];
        const teamConfirmed = !!myTeam.tacticsConfirmed;
        const allConfirmed = Object.values(teamsMap).every(team => team.isAI || team.tacticsConfirmed);
        const xiPlayers = startingXI.map(id => playersMap[id]).filter(Boolean);
        const averageRating = xiPlayers.length ? (xiPlayers.reduce((sum, p) => sum + p.ovr, 0) / xiPlayers.length).toFixed(1) : '—';

        return (
          <main className="max-w-7xl mx-auto w-full px-4 py-6 space-y-6 page-enter">
            <section className="rounded-2xl border border-emerald-500/20 bg-gradient-to-br from-[#0d1c1a] via-[#0d1526] to-[#0d1526] p-5 sm:p-7 shadow-2xl shadow-emerald-950/20">
              <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
                <div>
                  <div className="flex items-center gap-2 text-emerald-300 text-xs font-black uppercase tracking-[.18em]"><Sparkles className="w-4 h-4"/> Matchday prep</div>
                  <h1 className="text-2xl sm:text-3xl font-black text-white mt-2">Build your Starting XI</h1>
                  <p className="text-sm text-slate-400 mt-1">Recommended shape: {suggestedFormation}. Tap a position to select a player or swap in a starter.</p>
                </div>
                <div className="flex gap-2">
                  <div className="rounded-xl border border-slate-700 bg-slate-950/70 px-4 py-2 text-center"><span className="block text-[10px] uppercase tracking-wider text-slate-500">Squad rating</span><strong className="text-lg text-amber-300">{averageRating}</strong></div>
                  <div className="rounded-xl border border-slate-700 bg-slate-950/70 px-4 py-2 text-center"><span className="block text-[10px] uppercase tracking-wider text-slate-500">Ready</span><strong className="text-lg text-emerald-300">{startingXI.length}/11</strong></div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 mb-4">
                <button type="button" onClick={() => handleChangeFormation(suggestedFormation)} disabled={roomData.status !== 'TACTICS'} className="mr-auto rounded-xl border border-amber-400/40 bg-amber-400/10 px-3.5 py-2 text-xs font-extrabold text-amber-200 transition hover:bg-amber-400/20 disabled:opacity-60">Suggested fit: {suggestedFormation}</button>
                {Object.entries(FORMATIONS).map(([key, option]) => (
                  <button key={key} onClick={() => handleChangeFormation(key)} disabled={roomData.status !== 'TACTICS'}
                    className={`px-3.5 py-2 rounded-xl border text-xs font-extrabold transition-all duration-200 ${formationKey === key ? 'bg-emerald-400 text-slate-950 border-emerald-300 shadow-lg shadow-emerald-500/20' : 'bg-slate-950/70 text-slate-300 border-slate-700 hover:border-emerald-500/60 hover:text-white'} disabled:opacity-60`}>
                    {key}<span className="hidden sm:inline text-[10px] ml-1.5 opacity-75">{option.label.replace(key, '').trim()}</span>
                  </button>
                ))}
              </div>

              <div className="grid lg:grid-cols-[1.35fr_.85fr] gap-5">
                <div className="pitch-surface relative min-h-[440px] sm:min-h-[540px] rounded-2xl overflow-hidden border border-emerald-200/20 shadow-inner">
                  <div className="pitch-halfway"/><div className="pitch-circle"/>
                  <div className="pitch-box pitch-box-top"/><div className="pitch-box pitch-box-bottom"/>
                  {formation.slots.map((slot, idx) => {
                    const player = playersMap[startingXI[idx]];
                    const isSelected = selectedSlotIdx === idx;
                    return <button key={slot.id} onClick={() => roomData.status === 'TACTICS' && setSelectedSlotIdx(isSelected ? null : idx)} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); const pid = e.dataTransfer.getData('text/player-id'); if (pid && roomData.status === 'TACTICS') handleAssignPlayerToSlot(pid, idx); }} disabled={roomData.status !== 'TACTICS'}
                      style={{ left: `${slot.x}%`, top: `${slot.y}%`, animationDelay: `${idx * 45}ms` }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1 group player-enter disabled:cursor-default`}>
                      <span className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full border-2 flex items-center justify-center text-xs font-black shadow-xl transition-all duration-200 group-hover:scale-110 ${isSelected ? 'border-amber-300 bg-amber-400 text-slate-950 scale-110 ring-4 ring-amber-300/20' : player ? 'border-emerald-200 bg-slate-950/90 text-white group-hover:border-white' : 'border-white/40 bg-slate-950/65 text-slate-300 group-hover:border-emerald-300'}`}>{player?.ovr ?? slot.label}</span>
                      <span className="max-w-[88px] truncate rounded-md bg-slate-950/85 px-1.5 py-0.5 text-[9px] sm:text-[10px] font-bold text-white">{player?.name || `Add ${slot.label}`}</span>
                    </button>;
                  })}
                  <span className="absolute bottom-3 left-1/2 -translate-x-1/2 text-[9px] font-black uppercase tracking-[.25em] text-white/40">{formationKey} • {formation.label}</span>
                </div>

                <aside className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-2 mb-3"><h2 className="font-black text-white">{selectedSlotIdx === null ? 'Your squad' : `Choose for ${formation.slots[selectedSlotIdx]?.label}`}</h2>{selectedSlotIdx !== null && <button onClick={() => setSelectedSlotIdx(null)} className="text-xs text-slate-400 hover:text-white">Cancel</button>}</div>
                  {selectedSlotIdx !== null && selectedPlayer && <button onClick={() => handleAssignPlayerToSlot(selectedPlayer.id)} className="w-full mb-2 flex items-center justify-between rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-3 text-left hover:bg-emerald-500/20 transition"><span className="text-xs text-emerald-200">Keep current player</span><strong className="text-white text-xs">{selectedPlayer.name}</strong></button>}
                  <div className="space-y-2 max-h-[440px] overflow-y-auto pr-1">
                    {rosterPlayers.filter(player => selectedSlotIdx === null || player.id !== startingXI[selectedSlotIdx]).map((player, idx) => (
                      <button key={player.id} draggable={roomData.status === 'TACTICS'} onDragStart={e => e.dataTransfer.setData('text/player-id', player.id)} onClick={() => selectedSlotIdx !== null && handleAssignPlayerToSlot(player.id)} disabled={roomData.status !== 'TACTICS'}
                        style={{ animationDelay: `${idx * 25}ms` }} className="w-full player-enter flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/80 p-2.5 text-left transition-all hover:-translate-y-0.5 hover:border-emerald-500/50 hover:bg-slate-800 disabled:cursor-default disabled:hover:translate-y-0">
                        <span className={`w-10 h-10 rounded-lg flex items-center justify-center font-black text-sm shrink-0 ${getOvrBadgeStyle(player.ovr)}`}>{player.ovr}</span>
                        <span className="min-w-0 flex-1"><strong className="block truncate text-xs text-white">{player.name}</strong><span className="text-[10px] text-slate-400">{player.pos} · Age {player.age}</span></span>
                        <span className="text-[10px] font-bold text-emerald-300">{selectedSlotIdx !== null ? (starters.has(player.id) ? 'Swap' : 'Select') : (starters.has(player.id) ? 'Starter' : 'Drag to XI')}</span>
                        <span role="button" tabIndex={0} onClick={e => { e.stopPropagation(); setFlippedPlayerId(current => current === player.id ? null : player.id); }} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); setFlippedPlayerId(current => current === player.id ? null : player.id); } }} className="rounded-md border border-slate-700 px-1.5 py-1 text-[9px] font-bold text-sky-300">{flippedPlayerId === player.id ? 'Card' : 'Stats'}</span>
                        {flippedPlayerId === player.id && <span className="absolute left-3 right-3 -bottom-14 z-20 grid grid-cols-6 gap-1 rounded-lg border border-sky-500/30 bg-slate-950 p-2 text-center shadow-xl">{[['PAC',player.pac],['SHO',player.sho],['PAS',player.pas],['DRI',player.dri],['DEF',player.def],['PHY',player.phy]].map(([label,value]) => <span key={label}><small className="block text-[8px] text-slate-500">{label}</small><strong className="text-[10px] text-white">{value}</strong></span>)}</span>}
                      </button>
                    ))}
                    {selectedSlotIdx !== null && rosterPlayers.length <= 1 && <p className="rounded-xl border border-dashed border-slate-700 p-4 text-xs text-slate-400">Add another player to your squad to make a swap.</p>}
                  </div>
                  <div className="mt-4 border-t border-slate-800 pt-4 flex flex-wrap items-center justify-between gap-3">
                    <span className={`text-xs font-bold flex items-center gap-1.5 ${teamConfirmed ? 'text-emerald-300' : 'text-amber-300'}`}><CheckCircle className="w-4 h-4"/>{teamConfirmed ? 'Lineup confirmed' : 'Lineup needs confirmation'}</span>
                    {roomData.status === 'TACTICS' && <button onClick={handleConfirmTactics} disabled={teamConfirmed || startingXI.length < 11 || loadingAction} className="rounded-xl bg-emerald-400 px-4 py-2.5 text-xs font-black text-slate-950 transition hover:bg-emerald-300 hover:shadow-lg hover:shadow-emerald-500/20 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400">{teamConfirmed ? 'Confirmed ✓' : 'Confirm lineup'}</button>}
                  </div>
                </aside>
              </div>
            </section>

            {roomData.status === 'TACTICS' && isHost && <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-500/20 bg-amber-500/5 p-4 sm:p-5">
              <div><h2 className="font-black text-white">Ready for kickoff?</h2><p className="text-xs text-slate-400 mt-1">{allConfirmed ? 'Every manager has confirmed their XI.' : 'Waiting for managers to confirm their XI.'}</p></div>
              <button onClick={handleKickoffLeagueSeason} disabled={!allConfirmed || loadingAction} className="flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-sm font-black text-slate-950 transition hover:bg-amber-300 hover:shadow-lg hover:shadow-amber-500/20 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500"><Play className="w-4 h-4"/>{loadingAction ? 'Preparing…' : 'Kick off season'}</button>
            </section>}
          </main>
        );
      })()}

      {/* ==================================================================== */}
      {/* PHASE 3: SEPARATE & INDEPENDENT LIVE MATCH CENTER                    */}
      {/* ==================================================================== */}
      {activeTab === 'matchday' && roomData.status === 'LEAGUE' && league && (() => {
        const currentMdFixtures = league.latestMatchdayResults || [];
        // Separate simulation mode: Default to the user's own match if available
        const myMatchIdx = currentMdFixtures.findIndex(m => m.homeId === user?.uid || m.awayId === user?.uid);
        const activeIdx = Math.min(Math.max(0, myMatchIdx >= 0 ? myMatchIdx : 0), currentMdFixtures.length - 1);
        const focusedMatch = currentMdFixtures[activeIdx] || currentMdFixtures[0];
        const seasonComplete = league.completedMatchdays >= league.totalMatchdays;
        const championRow = league.championId ? league.standings[league.championId] : sortedStandings[0];

        const getLiveScore = (match) => {
          if (!match) return { h: 0, a: 0 };
          let h = 0, a = 0;
          match.timeline.forEach(ev => {
            if (ev.minute <= liveClockMin && ev.type === 'GOAL') {
              if (ev.side === 'HOME') h++;
              else a++;
            }
          });
          return { h, a };
        };

        const focusedScore = getLiveScore(focusedMatch);
        const visibleEvents = focusedMatch
          ? focusedMatch.timeline.filter(ev => ev.minute <= liveClockMin).reverse()
          : [];
        const currentMomObj = focusedMatch?.momentumCurve
          ?.filter(m => m.minute <= liveClockMin)
          .pop() || { homeMom: 50 };

        return (
          <main className="max-w-7xl mx-auto w-full px-4 py-6 space-y-6">
            {/* Broadcast Control Strip */}
            <div className="bg-[#0d1526] border border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className={`px-3 py-1.5 rounded-xl font-mono text-sm font-black flex items-center gap-2 ${
                  liveClockMin < 90 ? 'bg-rose-500/20 text-rose-400 border border-rose-500/40' : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                }`}>
                  <span className={`w-2 h-2 rounded-full ${liveClockMin < 90 ? 'bg-rose-500 animate-ping' : 'bg-emerald-400'}`} />
                  {liveClockMin < 90 ? `INDEPENDENT LIVE ${liveClockMin}'` : 'FULL TIME (90\')'}
                </div>
                <div>
                  <h2 className="text-base font-black text-white">
                    Matchday {league.completedMatchdays} of {league.totalMatchdays} • Independent Simulation Mode
                  </h2>
                  <p className="text-[11px] text-slate-400">View and simulate your independent club fixture or browse other league results</p>
                </div>
              </div>

              {/* Speed & Next Round Controls */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center bg-slate-950 border border-slate-800 rounded-xl p-1">
                  {[1, 2, 4].map(spd => (
                    <button
                      key={spd}
                      onClick={() => { setPlaySpeed(spd); if (liveClockMin < 90) setIsPlayingMatchday(true); }}
                      className={`px-2.5 py-1 rounded-lg text-xs font-black transition ${
                        playSpeed === spd ? 'bg-emerald-500 text-slate-950' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {spd}x
                    </button>
                  ))}
                  <button
                    onClick={() => { setLiveClockMin(90); setIsPlayingMatchday(false); }}
                    className="px-2.5 py-1 rounded-lg text-xs font-bold text-amber-300 hover:bg-slate-800 ml-1"
                  >
                    Instant FT
                  </button>
                </div>

                {isHost && !seasonComplete && (
                  <>
                    <button
                      onClick={() => handleSimulateNextMatchdays(false)}
                      disabled={loadingAction || (isPlayingMatchday && liveClockMin < 90)}
                      className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-lg shadow-emerald-500/20"
                    >
                      <Zap className="w-3.5 h-3.5 fill-current" />
                      {loadingAction ? 'Simulating...' : isPlayingMatchday && liveClockMin < 90 ? 'Finish this matchday first' : `Play Matchday ${league.completedMatchdays + 1}`}
                    </button>
                    <button
                      onClick={() => handleSimulateNextMatchdays(true)}
                      disabled={loadingAction}
                      className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs border border-slate-700 flex items-center gap-1.5"
                    >
                      <FastForward className="w-3.5 h-3.5" /> Sim Rest of Season
                    </button>
                  </>
                )}

                {isHost && seasonComplete && (
                  <button
                    onClick={handleAdvanceToOffseasonRetention}
                    disabled={loadingAction}
                    className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-lg shadow-amber-500/20"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Season {roomData.season + 1} Retention Phase
                  </button>
                )}
              </div>
            </div>

            {/* Season Champion Banner when all matchdays conclude */}
            {seasonComplete && championRow && (
              <div className="bg-gradient-to-r from-amber-500/20 via-[#0d1526] to-emerald-500/20 border border-amber-500/40 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center shadow-lg">
                    <Trophy className="w-7 h-7" />
                  </div>
                  <div>
                    <span className="text-[11px] font-black uppercase tracking-wider text-amber-400">
                      Season {roomData.season} {league.format === 'SINGLE_ELIMINATION' || league.format === 'ROUND_ROBIN_THEN_KNOCKOUT' ? 'Tournament Champions' : 'League Champions'}
                    </span>
                    <h3 className="text-2xl font-black text-white">{championRow.teamName}</h3>
                    <p className="text-xs text-slate-300">
                      {championRow.pts} Points • {championRow.w}W {championRow.d}D {championRow.l}L • GD {championRow.gd > 0 ? `+${championRow.gd}` : championRow.gd}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setActiveTab('standings')}
                  className="px-4 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-white hover:border-amber-400"
                >
                  View Final Table →
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left 4 Cols: All Fixtures Scoreboard in Current Matchday */}
              <div className="lg:col-span-4 space-y-3">
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 px-1">
                  Matchday {league.completedMatchdays} Fixtures (Select to View)
                </h3>
                {currentMdFixtures.map((fix, idx) => {
                  const sc = getLiveScore(fix);
                  const isFocused = idx === activeIdx;
                  const isUserMatch = fix.homeId === user?.uid || fix.awayId === user?.uid;
                  return (
                    <button
                      key={fix.id}
                      onClick={() => setFocusedFixtureIdx(idx)}
                      className={`w-full text-left p-4 rounded-2xl border transition ${
                        isFocused
                          ? 'bg-emerald-500/10 border-emerald-500 shadow-lg shadow-emerald-500/10'
                          : 'bg-[#0d1526] border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[10px] font-bold mb-2">
                        <span className={liveClockMin < 90 ? 'text-rose-400' : 'text-emerald-400'}>
                          {liveClockMin < 90 ? `${liveClockMin}' LIVE` : 'FT'}
                        </span>
                        {isUserMatch && <span className="px-1.5 py-0.2 rounded bg-sky-500/20 text-sky-300">YOUR CLUB MATCH</span>}
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 w-2/5 truncate">
                          <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: fix.homeColor }} />
                          <span className="text-xs font-bold text-white truncate">{fix.homeName}</span>
                        </div>
                        <div className="px-3 py-1 rounded-lg bg-slate-950 border border-slate-800 font-mono text-sm font-black text-white">
                          {sc.h} - {sc.a}
                        </div>
                        <div className="flex items-center justify-end gap-2 w-2/5 truncate">
                          <span className="text-xs font-bold text-white truncate">{fix.awayName}</span>
                          <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: fix.awayColor }} />
                        </div>
                      </div>
                    </button>
                  );
                })}

                {/* Mini Live Table */}
                <div className="bg-[#0d1526] border border-slate-800 rounded-2xl p-4 mt-4">
                  <div className="flex items-center justify-between mb-2.5">
                    <span className="text-xs font-black uppercase tracking-wider text-slate-400">Live Standings</span>
                    <button onClick={() => setActiveTab('standings')} className="text-[11px] font-bold text-emerald-400 hover:underline">
                      Full Table
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {sortedStandings.map((row, i) => (
                      <div key={row.teamId} className="flex items-center justify-between text-xs py-1 px-2 rounded bg-slate-950/70">
                        <span className="truncate text-slate-200 font-semibold">
                          <strong className="text-slate-500 mr-1.5">{i + 1}.</strong>{row.teamName}
                        </span>
                        <span className="font-mono font-black text-emerald-400">{row.pts} pts</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right 8 Cols: Focused Stadium Broadcast Center */}
              {focusedMatch && (
                <div className="lg:col-span-8 bg-[#0d1526] border border-slate-800 rounded-2xl p-6 flex flex-col justify-between shadow-2xl">
                  <div>
                    {/* Stadium Scoreboard */}
                    <div className="bg-gradient-to-b from-slate-950 to-slate-900 border border-slate-800 rounded-2xl p-5 mb-5">
                      <div className="flex items-center justify-between gap-4">
                        <div className="text-center w-1/3">
                          <div className="w-11 h-11 rounded-2xl mx-auto mb-2 flex items-center justify-center font-black text-slate-950 text-sm" style={{ backgroundColor: focusedMatch.homeColor }}>
                            {focusedMatch.homeName.slice(0, 2).toUpperCase()}
                          </div>
                          <h4 className="font-black text-white text-sm sm:text-base truncate">{focusedMatch.homeName}</h4>
                          <span className="text-[10px] text-slate-500 uppercase">Home</span>
                        </div>

                        <div className="text-center">
                          <div className="px-5 py-2.5 rounded-2xl bg-slate-950 border border-slate-800 font-mono text-3xl sm:text-4xl font-black text-white tracking-wider">
                            {focusedScore.h} : {focusedScore.a}
                          </div>
                          <span className="inline-block mt-2 text-xs font-mono font-bold text-emerald-400">
                            {liveClockMin < 90 ? `${liveClockMin}'` : 'FULL TIME'}
                          </span>
                        </div>

                        <div className="text-center w-1/3">
                          <div className="w-11 h-11 rounded-2xl mx-auto mb-2 flex items-center justify-center font-black text-slate-950 text-sm" style={{ backgroundColor: focusedMatch.awayColor }}>
                            {focusedMatch.awayName.slice(0, 2).toUpperCase()}
                          </div>
                          <h4 className="font-black text-white text-sm sm:text-base truncate">{focusedMatch.awayName}</h4>
                          <span className="text-[10px] text-slate-500 uppercase">Away</span>
                        </div>
                      </div>

                      {/* Live Momentum Bar */}
                      <div className="mt-5">
                        <div className="flex justify-between text-[10px] font-bold uppercase text-slate-400 mb-1">
                          <span>Home Momentum ({currentMomObj.homeMom}%)</span>
                          <span>Away Momentum ({100 - currentMomObj.homeMom}%)</span>
                        </div>
                        <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden flex">
                          <div
                            className="h-full transition-all duration-300"
                            style={{ width: `${currentMomObj.homeMom}%`, backgroundColor: focusedMatch.homeColor }}
                          />
                          <div
                            className="h-full transition-all duration-300"
                            style={{ width: `${100 - currentMomObj.homeMom}%`, backgroundColor: focusedMatch.awayColor }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Live Commentary & Attribute Event Feed */}
                    <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-2">
                      <Eye className="w-4 h-4 text-emerald-400" /> Independent Match Commentary & Key Highlights
                    </h4>
                    <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
                      {visibleEvents.length === 0 ? (
                        <div className="p-6 text-center rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-400">
                          Kickoff! Independent match simulation underway...
                        </div>
                      ) : (
                        visibleEvents.map((ev, idx) => (
                          <div
                            key={idx}
                            className={`p-3.5 rounded-xl border text-xs flex items-start justify-between gap-3 ${
                              ev.type === 'GOAL'
                                ? 'bg-emerald-500/15 border-emerald-500/40 text-white'
                                : 'bg-slate-950 border-slate-800 text-slate-300'
                            }`}
                          >
                            <div>
                              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-0.5">
                                {ev.teamName}
                              </span>
                              <p className={ev.type === 'GOAL' ? 'font-bold text-emerald-200' : ''}>{ev.text}</p>
                            </div>
                            <span className="font-mono font-black text-xs px-2 py-0.5 rounded bg-slate-900 text-amber-400 shrink-0">
                              {ev.minute}'
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </main>
        );
      })()}

      {/* ==================================================================== */}
      {/* PHASE 4: FULL LEAGUE STANDINGS TABLE                                 */}
      {/* ==================================================================== */}
      {activeTab === 'standings' && league && (
        <main className="max-w-5xl mx-auto w-full px-4 py-6 space-y-6">
          <div className="bg-[#0d1526] border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
            <div className="p-5 border-b border-slate-800 flex items-center justify-between">
              <h2 className="text-lg font-black text-white flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-400" /> Season {roomData.season} League Standings
              </h2>
              <span className="text-xs text-slate-400">Matchday {league.completedMatchdays} / {league.totalMatchdays}</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-slate-950 text-slate-400 text-[11px] uppercase border-b border-slate-800">
                    <th className="py-3.5 px-4">Pos</th>
                    <th className="py-3.5 px-4">Club</th>
                    <th className="py-3.5 px-2 text-center">MP</th>
                    <th className="py-3.5 px-2 text-center">W</th>
                    <th className="py-3.5 px-2 text-center">D</th>
                    <th className="py-3.5 px-2 text-center">L</th>
                    <th className="py-3.5 px-2 text-center">GF</th>
                    <th className="py-3.5 px-2 text-center">GA</th>
                    <th className="py-3.5 px-2 text-center">GD</th>
                    <th className="py-3.5 px-4 text-right">Pts</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {sortedStandings.map((row, idx) => (
                    <tr key={row.teamId} className={idx === 0 ? 'bg-amber-500/10' : 'hover:bg-slate-800/30'}>
                      <td className="py-3.5 px-4 font-black text-slate-300">{idx === 0 ? '1 🏆' : idx + 1}</td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <span className="w-3 h-3 rounded-full" style={{ backgroundColor: row.color }} />
                          <div>
                            <span className="font-bold text-white block">{row.teamName}</span>
                            <span className="text-[11px] text-slate-500">{row.managerName}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-2 text-center text-slate-300">{row.mp}</td>
                      <td className="py-3.5 px-2 text-center text-emerald-400 font-bold">{row.w}</td>
                      <td className="py-3.5 px-2 text-center text-slate-400">{row.d}</td>
                      <td className="py-3.5 px-2 text-center text-rose-400">{row.l}</td>
                      <td className="py-3.5 px-2 text-center text-slate-300">{row.gf}</td>
                      <td className="py-3.5 px-2 text-center text-slate-300">{row.ga}</td>
                      <td className="py-3.5 px-2 text-center font-bold text-slate-200">{row.gd > 0 ? `+${row.gd}` : row.gd}</td>
                      <td className="py-3.5 px-4 text-right font-black text-white text-base">{row.pts}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      )}

      {/* ==================================================================== */}
      {/* PHASE 5: MULTI-SEASON RETENTION (KEEP UP TO 5 PLAYERS)               */}
      {/* ==================================================================== */}
      {activeTab === 'retention' && roomData.status === 'RETENTION' && (
        <main className="max-w-6xl mx-auto w-full px-4 py-6 space-y-6">
          <div className="bg-[#0d1526] border border-slate-800 rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-xs font-black uppercase tracking-wider text-amber-400">
                Season {roomData.season} Off-Season Transfer Window
              </span>
              <h2 className="text-2xl font-black text-white mt-0.5">Retain Up to 5 Players</h2>
              <p className="text-xs text-slate-400 mt-1">
                Ages (+1 yr) and player attributes update from last season's form. Unretained stars return to the Season {roomData.season} auction alongside 12 new wonderkids.
              </p>
              <p className="mt-2 text-xs font-semibold text-emerald-300">
                Season renewal boost: +${roomData.settings.seasonBudgetBoost ?? SEASON_BUDGET_BOOST}M for every club. Retained players still cost their updated base price.
              </p>
            </div>

            {isHost && (
              <button
                onClick={handleLaunchNextSeasonAuction}
                disabled={loadingAction}
                className="px-5 py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-sm shadow-lg shadow-emerald-500/20 flex items-center gap-2"
              >
                <Gavel className="w-4 h-4" />
                {loadingAction ? 'Launching...' : `Start Season ${roomData.season} Auction`}
              </button>
            )}
          </div>

          {myTeam && (
            <div className="bg-[#0d1526] border border-slate-800 rounded-2xl p-6">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 mb-5 border-b border-slate-800">
                <div>
                  <h3 className="text-base font-bold text-white">{myTeam.teamName} — Select Retentions</h3>
                  <p className="text-xs text-slate-400">
                    Retained: <strong className="text-emerald-400">{selectedRetentions.length}/5</strong> •
                    Retention Cost: <strong className="text-amber-400">${selectedRetentions.reduce((s, id) => s + (playersMap[id]?.basePrice || 0), 0)}M</strong> •
                    Budget Left for Auction: <strong className="text-white">
                      ${roomData.settings.startingBudget + (roomData.settings.seasonBudgetBoost ?? SEASON_BUDGET_BOOST) - selectedRetentions.reduce((s, id) => s + (playersMap[id]?.basePrice || 0), 0)}M
                    </strong>
                  </p>
                </div>

                {myTeam.retentionConfirmed ? (
                  <span className="px-4 py-2 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-xs font-bold flex items-center gap-1.5">
                    <CheckCircle className="w-4 h-4" /> Retentions Confirmed
                  </span>
                ) : (
                  <button
                    onClick={confirmMyRetentions}
                    className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs"
                  >
                    Lock In {selectedRetentions.length} Retentions
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {(myTeam.roster || [])
                  .map(pid => playersMap[pid])
                  .filter(Boolean)
                  .sort((a, b) => b.ovr - a.ovr)
                  .map(p => {
                    const isSelected = selectedRetentions.includes(p.id);
                    return (
                      <div
                        key={p.id}
                        onClick={() => toggleRetainPlayer(p.id)}
                        className={`p-4 rounded-xl border transition cursor-pointer flex items-center justify-between ${
                          isSelected ? 'bg-emerald-500/15 border-emerald-500' : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-11 h-11 rounded-xl flex items-center justify-center text-sm ${getOvrBadgeStyle(p.ovr)}`}>
                            {p.ovr}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-white text-sm">{p.name}</span>
                              {p.lastDelta !== 0 && p.lastDelta !== undefined && (
                                <span className={`text-[10px] font-black px-1.5 py-0.5 rounded ${
                                  p.lastDelta > 0 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
                                }`}>
                                  {p.lastDelta > 0 ? `▲+${p.lastDelta}` : `▼${p.lastDelta}`}
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-slate-400 flex items-center gap-2 mt-0.5">
                              <span className={`px-1.5 rounded text-[10px] font-bold border ${getPosBadgeStyle(p.pos)}`}>{p.pos}</span>
                              <span>Age {p.age}</span>
                              {p.lastForm && <span>Form: <strong className="text-slate-200">{p.lastForm}</strong></span>}
                            </div>
                          </div>
                        </div>

                        <div className="text-right">
                          <span className="block text-xs font-black text-amber-400">${p.basePrice}M</span>
                          <span className="text-[10px] font-bold uppercase text-slate-500">
                            {isSelected ? 'Keep' : 'Release'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}
        </main>
      )}

      {/* ==================================================================== */}
      {/* TAB: PLAYER STATS LEADERBOARD & EA FC 27 FULL DATABASE               */}
      {/* ==================================================================== */}
      {activeTab === 'stats' && (
        <main className="max-w-7xl mx-auto w-full px-4 py-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-black text-white flex items-center gap-2">
                <Award className="w-5 h-5 text-amber-400" /> Player Stats & Club Database
              </h2>
              <p className="text-xs text-slate-400">Live season goals, assists, clean sheets, form ratings, and persistent career totals.</p>
            </div>

            <div className="flex items-center gap-2 bg-[#0d1526] border border-slate-800 p-1 rounded-xl">
              {league && (
                <button
                  onClick={() => setStatsViewMode('SEASON')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                    statsViewMode === 'SEASON' ? 'bg-emerald-500 text-slate-950' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Season {roomData.season} Stats
                </button>
              )}
              <button
                onClick={() => setStatsViewMode('CAREER')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  statsViewMode === 'CAREER' || !league ? 'bg-emerald-500 text-slate-950' : 'text-slate-400 hover:text-white'
                }`}
              >
                Career & Player Ratings
              </button>
            </div>
          </div>

          {/* Season Leaderboard View */}
          {statsViewMode === 'SEASON' && league ? (() => {
            const list = Object.values(league.seasonStats || {}).map(st => ({
              ...st,
              avgForm: st.apps > 0 ? Number((st.ratingSum / st.apps).toFixed(2)) : 0
            }));
            return (
              <div className="bg-[#0d1526] border border-slate-800 rounded-2xl overflow-hidden">
                <div className="overflow-x-auto max-h-[540px]">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="sticky top-0 bg-slate-950 text-slate-400 uppercase text-[11px] border-b border-slate-800">
                      <tr>
                        <th className="py-3 px-4">Player</th>
                        <th className="py-3 px-3">Club</th>
                        <th className="py-3 px-2">Pos</th>
                        <th className="py-3 px-2">OVR</th>
                        <th className="py-3 px-3 text-center">Apps</th>
                        <th className="py-3 px-3 text-center">Goals</th>
                        <th className="py-3 px-3 text-center">Assists</th>
                        <th className="py-3 px-3 text-center">Clean Sheets</th>
                        <th className="py-3 px-4 text-right">Form Rating</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {list
                        .sort((a, b) => (b.goals * 2 + b.assists) - (a.goals * 2 + a.assists))
                        .map(p => (
                          <tr key={p.playerId} className="hover:bg-slate-800/30">
                            <td className="py-2.5 px-4 font-bold text-white">{p.name}</td>
                            <td className="py-2.5 px-3 text-slate-400">{p.teamName}</td>
                            <td className="py-2.5 px-2">
                              <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${getPosBadgeStyle(p.pos)}`}>{p.pos}</span>
                            </td>
                            <td className="py-2.5 px-2 font-bold text-slate-200">{p.ovr}</td>
                            <td className="py-2.5 px-3 text-center text-slate-300">{p.apps}</td>
                            <td className="py-2.5 px-3 text-center font-black text-emerald-400">{p.goals}</td>
                            <td className="py-2.5 px-3 text-center font-black text-sky-400">{p.assists}</td>
                            <td className="py-2.5 px-3 text-center font-bold text-amber-400">{p.cs}</td>
                            <td className="py-2.5 px-4 text-right font-mono font-bold text-purple-300">
                              {p.avgForm > 0 ? p.avgForm : '-'}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })() : (
            /* Full EA FC 27 Top 100 & Career Database View */
            <div className="bg-[#0d1526] border border-slate-800 rounded-2xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-2">
                  <Search className="w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search player..."
                    value={poolSearch}
                    onChange={e => setPoolSearch(e.target.value)}
                    className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div className="flex gap-1.5">
                  {['ALL', 'GK', 'DEF', 'MID', 'FWD'].map(pos => (
                    <button
                      key={pos}
                      onClick={() => setPoolPosFilter(pos)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                        poolPosFilter === pos ? 'bg-emerald-500 text-slate-950' : 'bg-slate-950 text-slate-400 border border-slate-800'
                      }`}
                    >
                      {pos}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto max-h-[520px]">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 bg-slate-950 text-slate-400 uppercase text-[11px] border-b border-slate-800">
                    <tr>
                      <th className="py-2.5 px-3">Player</th>
                      <th className="py-2.5 px-2">Pos</th>
                      <th className="py-2.5 px-2">Age</th>
                      <th className="py-2.5 px-2">OVR</th>
                      <th className="py-2.5 px-2 text-center">PAC</th>
                      <th className="py-2.5 px-2 text-center">SHO</th>
                      <th className="py-2.5 px-2 text-center">PAS</th>
                      <th className="py-2.5 px-2 text-center">DRI</th>
                      <th className="py-2.5 px-2 text-center">DEF</th>
                      <th className="py-2.5 px-2 text-center">PHY</th>
                      <th className="py-2.5 px-3">Career G/A/CS</th>
                      <th className="py-2.5 px-3">Club</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {filteredPool.map(p => {
                      const owner = p.ownerId ? teamsMap[p.ownerId] : null;
                      return (
                        <tr key={p.id} className="hover:bg-slate-800/30">
                          <td className="py-2.5 px-3 font-bold text-white">{p.name}</td>
                          <td className="py-2.5 px-2">
                            <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${getPosBadgeStyle(p.pos)}`}>{p.pos}</span>
                          </td>
                          <td className="py-2.5 px-2 text-slate-300">{p.age}</td>
                          <td className="py-2.5 px-2">
                            <span className={`px-2 py-0.5 rounded ${getOvrBadgeStyle(p.ovr)}`}>{p.ovr}</span>
                          </td>
                          <td className="py-2.5 px-2 text-center font-mono text-slate-300">{p.pac}</td>
                          <td className="py-2.5 px-2 text-center font-mono text-slate-300">{p.sho}</td>
                          <td className="py-2.5 px-2 text-center font-mono text-slate-300">{p.pas}</td>
                          <td className="py-2.5 px-2 text-center font-mono text-slate-300">{p.dri}</td>
                          <td className="py-2.5 px-2 text-center font-mono text-slate-300">{p.def}</td>
                          <td className="py-2.5 px-2 text-center font-mono text-slate-300">{p.phy}</td>
                          <td className="py-2.5 px-3 text-slate-400">{p.goals}G • {p.assists}A • {p.cs}CS</td>
                          <td className="py-2.5 px-3 font-semibold text-sky-400">
                            {owner ? `${owner.teamName} ($${p.soldPrice}M)` : `$${p.basePrice}M`}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
      )}
    </div>
  );
}
