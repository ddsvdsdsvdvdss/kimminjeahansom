
import { Vector2D, PlayerInput, ItemType } from '../types';
import { SETTINGS, CANVAS_WIDTH, CANVAS_HEIGHT, COLORS } from '../constants';
import { Particle, ParticleType } from './Particle';
import { audio } from './AudioManager';

export class Knight {
  pos: Vector2D;
  vel: Vector2D;
  width: number = 48;
  height: number = 80;
  hp: number = 100;
  maxHp: number = 100;
  color: string;
  isJumping: boolean = false;
  isAttacking: boolean = false;
  isStunned: boolean = false;
  isFallen: boolean = false;
  fallTimer: number = 0;
  stunTimer: number = 0;
  attackCooldown: number = 0;
  attackFrame: number = 0;
  facing: number = 1; 
  swayOffset: number = 0;
  leanAmount: number = 0;
  damageFlash: number = 0;
  id: number;
  particles: Particle[] = [];
  hiccupTimer: number = Math.random() * 100;
  comboCount: number = 0;
  comboTimer: number = 0;
  lastHitType: string = "";
  isDead: boolean = false;
  
  stumbleCheckTimer: number = 0;

  scale: number = 1;
  gravityMod: number = 1;
  speedMod: number = 1;
  isGhost: boolean = false;
  isReversed: boolean = false;
  isBouncy: boolean = false;
  drunkLevel: number = 1;
  isHallucinating: boolean = false;
  isRaging: boolean = false;
  hasShield: boolean = false;
  isFrozen: boolean = false;
  magnetTimer: number = 0;
  mirrorControls: boolean = false;
  invisibleTimer: number = 0;

  constructor(x: number, y: number, color: string, id: number) {
    this.pos = { x, y };
    this.vel = { x: 0, y: 0 };
    this.color = color;
    this.id = id;
    this.facing = id === 1 ? 1 : -1;
  }

  update(input: PlayerInput, opponent: Knight, items: any[]) {
    if (this.isDead) return;

    if (this.attackCooldown > 0) this.attackCooldown--;
    if (this.damageFlash > 0) this.damageFlash--;
    if (this.magnetTimer > 0) this.magnetTimer--;
    if (this.invisibleTimer > 0) this.invisibleTimer--;
    if (this.comboTimer > 0) {
      this.comboTimer--;
      if (this.comboTimer === 0) this.comboCount = 0;
    }
    
    if (this.isFrozen || this.stunTimer > 0) {
      if (this.stunTimer > 0) this.stunTimer--;
      this.applyPhysics();
      this.particles.forEach(p => p.update());
      return;
    }

    if (this.fallTimer > 0) {
      this.fallTimer--;
      if (this.fallTimer === 0) {
        this.isFallen = false;
        this.isStunned = false;
      }
    }

    let moveLeft = this.mirrorControls ? input.right : input.left;
    let moveRight = this.mirrorControls ? input.left : input.right;
    const horizontalInput = (moveLeft ? -1 : 0) + (moveRight ? 1 : 0);

    if (horizontalInput !== 0 && !this.isJumping && !this.isFallen) {
      this.stumbleCheckTimer++;
      if (this.stumbleCheckTimer >= 30) {
        this.stumbleCheckTimer = 0;
        if (Math.random() < 0.4) { 
          this.fall();
        }
      }
    } else {
      this.stumbleCheckTimer = 0;
    }

    const moveSpeed = (this.isFallen ? 0.25 : 0.8) * this.speedMod * this.drunkLevel;
    this.vel.x += horizontalInput * moveSpeed;
    if (horizontalInput !== 0) this.facing = horizontalInput;

    if (this.magnetTimer > 0) {
      items.forEach(item => {
        const dx = this.pos.x - item.pos.x;
        const dy = this.pos.y - item.pos.y;
        item.vel.x += dx * 0.01;
        item.vel.y += dy * 0.01;
      });
    }

    this.hiccupTimer--;
    if (this.hiccupTimer <= 0) {
      this.vel.y = -8 * this.gravityMod;
      this.vel.x += (Math.random() - 0.5) * 30;
      this.hiccupTimer = Math.random() * 120 + 20;
      this.spawnParticles(this.pos.x + this.width/2, this.pos.y, COLORS.beer, 5, ParticleType.BEER);
      audio.playHiccup();
      if (Math.random() > 0.8) this.lastHitType = "*HICCUP*";
    }

    if (input.jump && !this.isJumping) {
      const isSuper = Math.random() < 0.15;
      this.vel.y = (isSuper ? SETTINGS.jumpForce * 2.2 : SETTINGS.jumpForce) * this.gravityMod;
      this.isJumping = true;
      this.vel.x += (Math.random() - 0.5) * 20;
      audio.playJump();
      if (isSuper) this.spawnParticles(this.pos.x + 24, this.pos.y + 80, COLORS.gold, 20, ParticleType.SPARK);
      if (this.isFallen) this.fallTimer = Math.max(0, this.fallTimer - 15);
    }

    this.applyPhysics();
    this.pos.x += this.vel.x;
    this.pos.y += this.vel.y;

    if (this.pos.x < 0) { this.pos.x = 0; this.vel.x = Math.abs(this.vel.x) * 1.5; }
    if (this.pos.x + this.width * this.scale > CANVAS_WIDTH) { 
        this.pos.x = CANVAS_WIDTH - this.width * this.scale; 
        this.vel.x = -Math.abs(this.vel.x) * 1.5; 
    }

    this.leanAmount = this.vel.x * 0.15; 
    this.swayOffset = Math.sin(Date.now() * SETTINGS.swaySpeed) * (SETTINGS.swayAmount * this.drunkLevel);

    if (input.attack && this.attackCooldown === 0 && !this.isAttacking) {
      this.isAttacking = true;
      this.attackFrame = 0;
      this.attackCooldown = this.isRaging ? 10 : 20;
      audio.playAttack();
    }

    if (this.isAttacking) {
      this.attackFrame++;
      if (this.attackFrame === 6) {
        if (opponent.isAttacking && Math.abs(this.pos.x - opponent.pos.x) < 120) {
            this.clash(opponent);
        } else {
            const result = this.checkCombat(opponent);
            if (result) return result;
        }
      }
      if (this.attackFrame > 15) this.isAttacking = false;
    }

    this.particles.forEach(p => p.update());
    this.particles = this.particles.filter(p => p.life > 0);
  }

  fall() {
    this.isFallen = true;
    this.fallTimer = 300; 
    this.lastHitType = "K.O. FLOOR!";
    audio.playFall();
    this.spawnParticles(this.pos.x + 24, this.pos.y + 80, COLORS.dust, 15, ParticleType.DUST);
  }

  clash(opponent: Knight) {
    this.vel.x = -this.facing * 30;
    opponent.vel.x = -opponent.facing * 30;
    audio.playClash();
    this.spawnParticles(this.pos.x + (this.facing * 60), this.pos.y + 30, COLORS.clash, 30, ParticleType.SPARK);
    this.lastHitType = "CLASH!!";
    opponent.lastHitType = "CLASH!!";
  }

  private applyPhysics() {
    this.vel.y += SETTINGS.gravity * this.gravityMod;
    this.vel.x *= SETTINGS.friction;
    
    const groundLevel = CANVAS_HEIGHT - 60;
    const h = (this.isFallen ? this.width : this.height) * this.scale;
    if (this.pos.y + h > groundLevel) {
      this.pos.y = groundLevel - h;
      this.vel.y = this.isBouncy ? -this.vel.y * 0.9 : 0;
      this.isJumping = false;
    }
  }

  checkCombat(opponent: Knight) {
    const swordW = 110 * this.scale;
    const swordH = 40 * this.scale;
    let swordX = this.facing === 1 ? this.pos.x + (this.width*this.scale) - 10 : this.pos.x - swordW + 10;
    let swordY = this.isFallen ? CANVAS_HEIGHT - 80 : this.pos.y + 10;

    const hit = (
      swordX < opponent.pos.x + opponent.width * opponent.scale &&
      swordX + swordW > opponent.pos.x &&
      swordY < opponent.pos.y + opponent.height * opponent.scale &&
      swordY + swordH > opponent.pos.y
    );

    if (hit) {
      const dmg = (this.isFallen ? 8 : 15) * this.drunkLevel * (this.isRaging ? 2 : 1);
      opponent.takeDamage(dmg, this.facing);
      this.comboCount++;
      this.comboTimer = 60;
      this.lastHitType = this.comboCount > 2 ? `${this.comboCount} COMBO!` : "WHAM!";
      return { hitStop: 12, shake: 15 };
    }
    return null;
  }

  takeDamage(amount: number, fromFacing: number) {
    if (this.hasShield) {
        this.hasShield = false;
        this.lastHitType = "SHIELD BROKE!";
        this.vel.x += fromFacing * 10;
        audio.playClash();
        return;
    }
    this.hp = Math.max(0, this.hp - amount);
    this.damageFlash = 20;
    this.vel.x += fromFacing * 25;
    this.vel.y -= 8;
    audio.playHit();
    this.spawnParticles(this.pos.x + 24, this.pos.y + 40, COLORS.blood, amount, ParticleType.BLOOD);
    
    if (!this.isFallen && Math.random() > 0.5) this.fall();
    if (this.hp <= 0) this.isDead = true;
  }

  spawnParticles(x: number, y: number, color: string, count: number, type: ParticleType) {
    for (let i = 0; i < count; i++) {
      this.particles.push(new Particle(x, y, color, type));
    }
  }

  applyItem(type: ItemType) {
    this.lastHitType = "GOT " + ItemType[type] + "!";
    audio.playItem();
    switch(type) {
      case ItemType.ALE: this.drunkLevel += 1; this.hp = Math.min(100, this.hp + 10); break;
      case ItemType.MEAT: this.hp = Math.min(100, this.hp + 30); this.scale *= 1.2; break;
      case ItemType.BOMB: this.takeDamage(25, (Math.random()-0.5)*4); break;
      case ItemType.MAGNET: this.magnetTimer = 500; break;
      case ItemType.MIRROR: this.mirrorControls = !this.mirrorControls; break;
      case ItemType.MUSHROOM: this.isHallucinating = true; setTimeout(()=>this.isHallucinating=false, 8000); break;
      case ItemType.SHIELD: this.hasShield = true; break;
      case ItemType.FROZEN: this.isFrozen = true; setTimeout(()=>this.isFrozen=false, 150); break;
      case ItemType.RAGE_POTION: this.isRaging = true; setTimeout(()=>this.isRaging=false, 5000); break;
      case ItemType.INVISIBLE: this.invisibleTimer = 300; break;
      case ItemType.HEART: this.hp = 100; break;
      case ItemType.REVERSE: this.vel.x *= -3; break;
      case ItemType.GRAVITY: this.gravityMod = this.gravityMod === 1 ? -0.5 : 1; break;
      case ItemType.GIANT: this.scale = 2.5; break;
      case ItemType.TINY: this.scale = 0.5; break;
      default: this.vel.y -= 15; break;
    }
    this.spawnParticles(this.pos.x, this.pos.y, COLORS.gold, 15, ParticleType.SPARK);
  }

  draw(ctx: CanvasRenderingContext2D) {
    if (this.isDead) return;
    this.particles.forEach(p => p.draw(ctx));

    ctx.save();
    if (this.invisibleTimer > 0) ctx.globalAlpha = 0.15;
    else if (this.isGhost) ctx.globalAlpha = 0.3;

    const cx = this.pos.x + (this.width * this.scale) / 2;
    const cy = this.pos.y + (this.height * this.scale);
    ctx.translate(cx, cy);
    
    if (this.isFallen) {
        ctx.rotate(this.facing === 1 ? Math.PI / 2 : -Math.PI / 2);
        ctx.translate(0, -this.width * this.scale / 2);
    } else {
        ctx.rotate(this.swayOffset + this.leanAmount);
    }
    
    ctx.scale(this.scale, this.scale);
    ctx.translate(-cx, -cy);

    if (this.damageFlash > 0) ctx.filter = 'brightness(3) saturate(0)';
    if (this.isRaging) ctx.filter = 'sepia(1) hue-rotate(-50deg) saturate(5)';

    if (this.hasShield) {
        ctx.strokeStyle = '#60a5fa'; ctx.lineWidth = 4;
        ctx.strokeRect(this.pos.x - 5, this.pos.y - 5, this.width + 10, this.height + 10);
    }

    ctx.fillStyle = this.color;
    ctx.fillRect(this.pos.x, this.pos.y + 10, this.width, this.height - 30);
    ctx.fillStyle = COLORS.armor;
    ctx.fillRect(this.pos.x + 5, this.pos.y + 15, this.width - 10, 30);
    
    ctx.fillRect(this.pos.x + 4, this.pos.y - 18, this.width - 8, 30);
    ctx.fillStyle = '#000';
    ctx.fillRect(this.pos.x + (this.facing === 1 ? 20 : 4), this.pos.y - 8, 24, 6);

    if (this.isAttacking) {
      const angle = (this.attackFrame / 15) * Math.PI * 1.8 - (Math.PI/2);
      ctx.save();
      ctx.translate(this.pos.x + this.width/2, this.pos.y + 30);
      ctx.rotate(this.facing === 1 ? angle : -angle);
      ctx.fillStyle = this.isRaging ? '#f87171' : COLORS.armor;
      ctx.fillRect(0, -5, this.facing * 100, 12);
      ctx.restore();
    }

    ctx.restore();
  }
}
