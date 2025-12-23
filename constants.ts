
import { GameSettings } from './types';

export const CANVAS_WIDTH = 800;
export const CANVAS_HEIGHT = 500;

export const SETTINGS: GameSettings = {
  gravity: 0.65,
  friction: 0.85, // More slippery for extra chaos
  acceleration: 1.0, // Faster acceleration
  jumpForce: -15,
  maxSpeed: 9,
  swaySpeed: 0.008,
  swayAmount: 0.35
};

export const COLORS = {
  bg: '#050505',
  wall: '#151515',
  floor: '#1a110a',
  floorLine: '#0a0502',
  p1: '#1e40af', 
  p2: '#991b1b',
  gold: '#fbbf24',
  armor: '#cbd5e1',
  armorDark: '#475569',
  blood: '#dc2626',
  beer: '#f59e0b',
  spark: '#ffffff',
  torch: 'rgba(255, 100, 0, 0.3)',
  dust: 'rgba(255, 255, 255, 0.15)',
  clash: '#fef08a'
};
