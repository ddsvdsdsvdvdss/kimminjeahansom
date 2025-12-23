
export interface Vector2D {
  x: number;
  y: number;
}

export interface PlayerInput {
  left: boolean;
  right: boolean;
  jump: boolean;
  attack: boolean;
}

export enum GameState {
  START = 'START',
  PLAYING = 'PLAYING',
  GAME_OVER = 'GAME_OVER'
}

export interface GameSettings {
  gravity: number;
  friction: number;
  acceleration: number;
  jumpForce: number;
  maxSpeed: number;
  swaySpeed: number;
  swayAmount: number;
}

export enum ItemType {
  // Classics
  ALE, MEAT, BOMB, ICE, GRAVITY, GIANT, TINY, GHOST, SPEED, STUN,
  // New Chaos (Up to 50+ elements)
  MAGNET, MIRROR, MUSHROOM, HAMMER, SHIELD, COIN, TELEPORT, NUKE, 
  TRAMPOLINE, FOG, TURTLE, RABBIT, FIRE, FROZEN, ANVIL, HEART,
  POISON, REVERSE, BOUNCE, LIGHTNING, QUAKE, MUD, SLIME, 
  SWORD_UP, BOOT, DIAMOND, DRAGON_BREATH, RAGE_POTION, 
  INVISIBLE, CHICKEN, GOLD_FEVER, SLOW_MO, PARTY_TIME,
  CURSE, BLESSING, METEOR, GRAVITY_ZERO, WEB, LAVA, SPIKE
}

export interface Item {
  pos: Vector2D;
  vel: Vector2D;
  type: ItemType;
  life: number;
  id: string;
}

export enum EnvEvent {
  NONE,
  EARTHQUAKE,
  MIDNIGHT,
  STORM,
  CHAOS_RAIN,
  DISCO
}
