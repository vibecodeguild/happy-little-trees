// Premade canvases and theme packs. Every scene is built from the same
// parametric elements the user can edit — nothing is baked pixels, so a
// premade canvas is a real head start, not a locked background.
import { createElement } from './elements.js';

const el = (kind, over) => createElement(kind, over);

export const THEMES = [
  { id: 'classic', name: 'Classic Bob', icon: '🎨' },
  { id: 'winter', name: 'Winter Holiday', icon: '🎄' },
  { id: 'halloween', name: 'Halloween', icon: '🎃' },
  { id: 'vaporwave', name: 'Vaporwave', icon: '🌴' },
  { id: 'autumn', name: 'Autumn', icon: '🍂' },
];

// Quick-pick swatches per theme, for painting without mixing.
export const THEME_SWATCHES = {
  classic: ['#7fb2dd', '#f3ecd7', '#5c6480', '#f7f8fc', '#2f4f3a', '#6b9b62', '#7ba7c9', '#6f8f4c', '#5b4232', '#3a3a3a'],
  winter: ['#2c3e5f', '#aeb9d6', '#6b7a99', '#eef3fb', '#274036', '#dfe8f2', '#8fb3d9', '#e8edf5', '#ffd98a', '#f4f6ff'],
  halloween: ['#2a1e3f', '#e8823a', '#241d33', '#c9b458', '#2f3020', '#57573a', '#f5f1d8', '#7a3fa0', '#1c1526', '#ff7518'],
  vaporwave: ['#1a0b33', '#ff5f9e', '#7a2b8f', '#ff9de2', '#19c8d8', '#b7fff4', '#ff2e88', '#3c1a5e', '#ffd1e8', '#00ffcc'],
  autumn: ['#9fc0dd', '#f7e2b6', '#b98a3e', '#a8853f', '#b5561f', '#e8a838', '#8f2f1b', '#95491c', '#e3b95c', '#6b4a2f'],
};

function mountainMajesty() {
  return [
    el('sky', { seed: 11 }),
    el('celestial', { x: 0.82, y: 0.14, scale: 0.8, seed: 12 }),
    el('cloud', { x: 0.3, y: 0.13, scale: 1.1, seed: 13 }),
    el('cloud', { x: 0.62, y: 0.2, scale: 0.8, seed: 14 }),
    el('mountain', { x: 0.38, y: 0.58, scale: 1.25, seed: 15 }),
    el('mountain', { x: 0.72, y: 0.58, scale: 0.9, flip: true, seed: 16,
      colors: { rock: '#6d7591', snow: '#eef0f8' } }),
    el('lake', { y: 0.58, scale: 1, seed: 17 }),
    el('meadow', { y: 0.78, seed: 18 }),
    el('evergreen', { x: 0.12, y: 0.97, scale: 1.15, seed: 19 }),
    el('evergreen', { x: 0.2, y: 0.93, scale: 0.85, seed: 20 }),
    el('evergreen', { x: 0.9, y: 0.98, scale: 1.05, flip: true, seed: 21 }),
    el('bush', { x: 0.3, y: 0.9, seed: 22 }),
  ];
}

function lakesideRetreat() {
  return [
    el('sky', { seed: 31, colors: { top: '#8fb6d4', horizon: '#f8dcb8' } }),
    el('celestial', { x: 0.2, y: 0.16, scale: 0.9, seed: 32, colors: { disk: '#fff3cf', glow: '#ffcf8a' } }),
    el('cloud', { x: 0.66, y: 0.12, scale: 1, seed: 33 }),
    el('hills', { x: 0.25, y: 0.52, scale: 1.1, seed: 34, colors: { grass: '#8a9a5b' } }),
    el('hills', { x: 0.78, y: 0.53, scale: 0.9, seed: 35, colors: { grass: '#7d9155' } }),
    el('lake', { y: 0.55, scale: 1.05, seed: 36 }),
    el('meadow', { y: 0.76, seed: 37 }),
    el('cabin', { x: 0.68, y: 0.84, scale: 1.1, seed: 38 }),
    el('evergreen', { x: 0.84, y: 0.9, scale: 0.9, seed: 39 }),
    el('evergreen', { x: 0.93, y: 0.95, scale: 1.1, seed: 40 }),
    el('leafyTree', { x: 0.12, y: 0.95, scale: 1.15, seed: 41 }),
    el('bush', { x: 0.5, y: 0.88, seed: 42 }),
    el('birds', { x: 0.45, y: 0.2, seed: 43 }),
  ];
}

function rollingMeadow() {
  return [
    el('sky', { seed: 51 }),
    el('cloud', { x: 0.25, y: 0.15, scale: 1.2, seed: 52 }),
    el('cloud', { x: 0.7, y: 0.1, scale: 0.9, seed: 53 }),
    el('hills', { x: 0.3, y: 0.55, scale: 1.2, seed: 54 }),
    el('hills', { x: 0.8, y: 0.57, scale: 1, seed: 55, colors: { grass: '#8aa060' } }),
    el('meadow', { y: 0.62, seed: 56 }),
    el('leafyTree', { x: 0.72, y: 0.88, scale: 1.3, seed: 57 }),
    el('bush', { x: 0.2, y: 0.82, seed: 58 }),
    el('bush', { x: 0.32, y: 0.9, scale: 1.3, seed: 59 }),
    el('birds', { x: 0.4, y: 0.18, seed: 60 }),
  ];
}

function silentSnowfall() {
  return [
    el('sky', { seed: 71, colors: { top: '#2c3e5f', horizon: '#aeb9d6' } }),
    el('celestial', { x: 0.78, y: 0.14, scale: 0.85, seed: 72, colors: { disk: '#f4f6ff', glow: '#b8c6ff' } }),
    el('mountain', { x: 0.4, y: 0.56, scale: 1.2, seed: 73, colors: { rock: '#5d6c8c', snow: '#eef3fb' } }),
    el('mountain', { x: 0.75, y: 0.56, scale: 0.85, flip: true, seed: 74, colors: { rock: '#4d5975', snow: '#dfe6f4' } }),
    el('lake', { y: 0.56, scale: 0.9, seed: 75, colors: { water: '#8fb3d9', sparkle: '#f0f6ff' } }),
    el('meadow', { y: 0.74, seed: 76, colors: { grass: '#dfe6f2', light: '#ffffff' } }),
    el('cabin', { x: 0.28, y: 0.85, scale: 1.15, seed: 77, colors: { wall: '#5d4a38', roof: '#e8edf6', window: '#ffd98a' } }),
    el('evergreen', { x: 0.85, y: 0.92, scale: 1.1, seed: 78, colors: { foliage: '#274036', highlight: '#dfe8f2', trunk: '#3b2c20' } }),
    el('evergreen', { x: 0.93, y: 0.97, scale: 0.8, seed: 79, colors: { foliage: '#203830', highlight: '#e8eff8', trunk: '#3b2c20' } }),
    el('evergreen', { x: 0.1, y: 0.98, scale: 1.2, flip: true, seed: 80, colors: { foliage: '#274036', highlight: '#dfe8f2', trunk: '#3b2c20' } }),
  ];
}

function spookyHollow() {
  return [
    el('sky', { seed: 91, colors: { top: '#2a1e3f', horizon: '#e8823a' } }),
    el('celestial', { x: 0.7, y: 0.18, scale: 1.1, seed: 92, colors: { disk: '#f5f1d8', glow: '#c9b458' } }),
    el('cloud', { x: 0.3, y: 0.14, scale: 1, seed: 93, colors: { body: '#4a3a63', shadow: '#2c2145' } }),
    el('mountain', { x: 0.35, y: 0.6, scale: 1, seed: 94, colors: { rock: '#241d33', snow: '#2c2440' } }),
    el('meadow', { y: 0.66, seed: 95, colors: { grass: '#2f3020', light: '#57573a' } }),
    el('deadTree', { x: 0.75, y: 0.92, scale: 1.35, seed: 96 }),
    el('deadTree', { x: 0.16, y: 0.85, scale: 0.9, flip: true, seed: 97 }),
    el('bush', { x: 0.4, y: 0.88, seed: 98, colors: { foliage: '#1e2015', light: '#3f4126' } }),
    el('birds', { x: 0.5, y: 0.24, seed: 99, colors: { ink: '#14101e' } }),
  ];
}

function synthwaveRidge() {
  return [
    el('sky', { seed: 111, colors: { top: '#1a0b33', horizon: '#ff5f9e' } }),
    el('celestial', { x: 0.5, y: 0.3, scale: 2.2, seed: 112, colors: { disk: '#ffd1e8', glow: '#ff2e88' } }),
    el('mountain', { x: 0.28, y: 0.6, scale: 1.05, seed: 113, colors: { rock: '#7a2b8f', snow: '#ff9de2' } }),
    el('mountain', { x: 0.74, y: 0.6, scale: 0.95, flip: true, seed: 114, colors: { rock: '#521f70', snow: '#ff7ad2' } }),
    el('lake', { y: 0.6, scale: 1.1, seed: 115, colors: { water: '#19c8d8', sparkle: '#b7fff4' } }),
    el('meadow', { y: 0.82, seed: 116, colors: { grass: '#3c1a5e', light: '#ff5f9e' } }),
    el('evergreen', { x: 0.1, y: 0.98, scale: 1.1, seed: 117, colors: { foliage: '#2a1048', highlight: '#ff5f9e', trunk: '#1c0b30' } }),
    el('evergreen', { x: 0.92, y: 0.97, scale: 0.95, flip: true, seed: 118, colors: { foliage: '#2a1048', highlight: '#00ffcc', trunk: '#1c0b30' } }),
  ];
}

function goldenValley() {
  return [
    el('sky', { seed: 131, colors: { top: '#9fc0dd', horizon: '#f7e2b6' } }),
    el('cloud', { x: 0.6, y: 0.12, scale: 1, seed: 132 }),
    el('hills', { x: 0.7, y: 0.5, scale: 1.1, seed: 133, colors: { grass: '#b98a3e' } }),
    el('hills', { x: 0.2, y: 0.52, scale: 0.9, seed: 134, colors: { grass: '#a87f3a' } }),
    el('meadow', { y: 0.58, seed: 135, colors: { grass: '#a8853f', light: '#e3b95c' } }),
    el('river', { x: 0.5, y: 0.58, scale: 1, seed: 136, colors: { water: '#7ba7c9', sparkle: '#f4e9c8' } }),
    el('leafyTree', { x: 0.16, y: 0.9, scale: 1.25, seed: 137, colors: { foliage: '#b5561f', light: '#e8a838', trunk: '#5b4232' } }),
    el('leafyTree', { x: 0.85, y: 0.85, scale: 1, flip: true, seed: 138, colors: { foliage: '#8f2f1b', light: '#d98a2b', trunk: '#4a3527' } }),
    el('bush', { x: 0.88, y: 0.95, scale: 1.2, seed: 139, colors: { foliage: '#95491c', light: '#d9942e' } }),
    el('birds', { x: 0.42, y: 0.2, seed: 140 }),
  ];
}

export const PREMADE_SCENES = [
  { id: 'mountain-majesty', name: 'Mountain Majesty', theme: 'classic', tagline: 'A mighty peak and a quiet lake.', build: mountainMajesty },
  { id: 'lakeside-retreat', name: 'Lakeside Retreat', theme: 'classic', tagline: 'A cozy cabin by golden water.', build: lakesideRetreat },
  { id: 'rolling-meadow', name: 'Rolling Meadow', theme: 'classic', tagline: 'Soft hills and a happy little tree.', build: rollingMeadow },
  { id: 'silent-snowfall', name: 'Silent Snowfall', theme: 'winter', tagline: 'Moonlit snow and a warm window.', build: silentSnowfall },
  { id: 'spooky-hollow', name: 'Spooky Hollow', theme: 'halloween', tagline: 'Twisted trees under a harvest moon.', build: spookyHollow },
  { id: 'synthwave-ridge', name: 'Synthwave Ridge', theme: 'vaporwave', tagline: 'Neon peaks. Bob would approve. Probably.', build: synthwaveRidge },
  { id: 'golden-valley', name: 'Golden Valley', theme: 'autumn', tagline: 'Every leaf on fire, gently.', build: goldenValley },
];

export const sceneById = (id) => PREMADE_SCENES.find((s) => s.id === id);
