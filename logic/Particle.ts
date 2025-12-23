
import { Vector2D } from '../types';

export enum ParticleType {
  BLOOD,
  BEER,
  SPARK,
  DUST,
  SHARD
}

export class Particle {
  pos: Vector2D;
  vel: Vector2D;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  type: ParticleType;
  gravity: number;

  constructor(x: number, y: number, color: string, type: ParticleType = ParticleType.DUST) {
    this.pos = { x, y };
    this.type = type;
    this.color = color;
    
    const angle = Math.random() * Math.PI * 2;
    let speed = Math.random() * 5 + 1;
    
    this.size = Math.random() * 4 + 2;
    this.maxLife = Math.random() * 0.5 + 0.5;
    this.life = this.maxLife;
    this.gravity = 0.25;

    if (type === ParticleType.BLOOD) {
      speed = Math.random() * 8 + 2;
      this.size = Math.random() * 3 + 1;
      this.gravity = 0.4;
    } else if (type === ParticleType.SPARK) {
      speed = Math.random() * 10 + 5;
      this.maxLife = 0.3;
      this.life = 0.3;
      this.size = 2;
    } else if (type === ParticleType.BEER) {
      this.size = Math.random() * 5 + 2;
      this.gravity = 0.15;
    }

    this.vel = {
      x: Math.cos(angle) * speed,
      y: Math.sin(angle) * speed - (type === ParticleType.BLOOD ? 3 : 0)
    };
  }

  update() {
    this.pos.x += this.vel.x;
    this.pos.y += this.vel.y;
    this.vel.y += this.gravity;
    
    if (this.type === ParticleType.BLOOD && this.pos.y > 440) {
      this.pos.y = 440;
      this.vel = { x: 0, y: 0 };
    } else {
      this.life -= 0.02;
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.globalAlpha = Math.min(1, this.life / this.maxLife);
    ctx.fillStyle = this.color;
    ctx.fillRect(this.pos.x, this.pos.y, this.size, this.size);
    ctx.globalAlpha = 1.0;
  }
}
