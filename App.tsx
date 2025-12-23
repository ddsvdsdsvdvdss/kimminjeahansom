
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Knight } from './logic/Knight';
import { PlayerInput, GameState, Item, ItemType, EnvEvent } from './types';
import { CANVAS_WIDTH, CANVAS_HEIGHT, COLORS } from './constants';
import { audio } from './logic/AudioManager';

const App: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gameState, setGameState] = useState<GameState>(GameState.START);
  const [winner, setWinner] = useState<number | null>(null);
  const [p1Hp, setP1Hp] = useState(100);
  const [p2Hp, setP2Hp] = useState(100);
  const [shake, setShake] = useState(0);
  const [hitStop, setHitStop] = useState(0);
  const [items, setItemState] = useState<Item[]>([]);
  const [notif, setNotif] = useState<{text: string, x: number, y: number, life: number} | null>(null);
  const [envEvent, setEnvEvent] = useState<EnvEvent>(EnvEvent.NONE);
  const [eventTimer, setEventTimer] = useState(0);

  const playersRef = useRef<{ p1: Knight; p2: Knight } | null>(null);
  const inputsRef = useRef<{ p1: PlayerInput; p2: PlayerInput }>({
    p1: { left: false, right: false, jump: false, attack: false },
    p2: { left: false, right: false, jump: false, attack: false },
  });

  const initGame = useCallback(() => {
    audio.init();
    audio.playStart();
    audio.startBgm();
    playersRef.current = {
      p1: new Knight(150, 200, COLORS.p1, 1),
      p2: new Knight(600, 200, COLORS.p2, 2),
    };
    setGameState(GameState.PLAYING);
    setWinner(null);
    setP1Hp(100);
    setP2Hp(100);
    setItemState([]);
    setNotif(null);
    setEnvEvent(EnvEvent.NONE);
  }, []);

  // Update Audio Theme when environment changes
  useEffect(() => {
    audio.setEnv(envEvent);
  }, [envEvent]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const p1 = inputsRef.current.p1;
      const p2 = inputsRef.current.p2;
      switch (e.code) {
        case 'KeyA': p1.left = true; break;
        case 'KeyD': p1.right = true; break;
        case 'KeyW': p1.jump = true; break;
        case 'KeyF': p1.attack = true; break;
        case 'ArrowLeft': p2.left = true; break;
        case 'ArrowRight': p2.right = true; break;
        case 'ArrowUp': p2.jump = true; break;
        case 'KeyL': p2.attack = true; break;
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      const p1 = inputsRef.current.p1;
      const p2 = inputsRef.current.p2;
      switch (e.code) {
        case 'KeyA': p1.left = false; break;
        case 'KeyD': p1.right = false; break;
        case 'KeyW': p1.jump = false; break;
        case 'KeyF': p1.attack = false; break;
        case 'ArrowLeft': p2.left = false; break;
        case 'ArrowRight': p2.right = false; break;
        case 'ArrowUp': p2.jump = false; break;
        case 'KeyL': p2.attack = false; break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  useEffect(() => {
    let animationFrameId: number;
    const gameLoop = () => {
      if (hitStop > 0) {
        setHitStop(h => h - 1);
        animationFrameId = requestAnimationFrame(gameLoop);
        return;
      }

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (!ctx || !playersRef.current || gameState !== GameState.PLAYING) return;

      const { p1, p2 } = playersRef.current;
      
      if (eventTimer > 0) {
        setEventTimer(t => t - 1);
        if (eventTimer === 1) setEnvEvent(EnvEvent.NONE);
      } else if (Math.random() < 0.002) {
        const events = [EnvEvent.EARTHQUAKE, EnvEvent.MIDNIGHT, EnvEvent.DISCO, EnvEvent.CHAOS_RAIN];
        setEnvEvent(events[Math.floor(Math.random() * events.length)]);
        setEventTimer(300);
      }

      if (envEvent === EnvEvent.EARTHQUAKE) setShake(5);

      if (Math.random() < 0.025) {
        const typeKeys = Object.keys(ItemType).filter(k => isNaN(Number(k)));
        const randomType = ItemType[typeKeys[Math.floor(Math.random() * typeKeys.length)] as keyof typeof ItemType];
        setItemState(prev => [...prev, {
          id: Math.random().toString(),
          pos: { x: 50 + Math.random() * (CANVAS_WIDTH - 100), y: -50 },
          vel: { x: (Math.random()-0.5)*4, y: 1 + Math.random() * 3 },
          type: randomType,
          life: 400
        }]);
      }

      setItemState(prev => prev.map(item => ({
        ...item,
        pos: { x: item.pos.x + item.vel.x, y: item.pos.y + item.vel.y },
        vel: { ...item.vel, y: item.vel.y + (envEvent === EnvEvent.CHAOS_RAIN ? 0.4 : 0.1) },
        life: item.life - 1
      })).filter(item => item.life > 0 && item.pos.y < CANVAS_HEIGHT - 40));

      const currentItems = [...items]; 

      currentItems.forEach(item => {
        [p1, p2].forEach(p => {
          const dx = Math.abs(p.pos.x + p.width/2 - item.pos.x);
          const dy = Math.abs(p.pos.y + p.height/2 - item.pos.y);
          if (dx < 50 && dy < 50) {
            p.applyItem(item.type);
            setItemState(prev => prev.filter(i => i.id !== item.id));
          }
        });
      });

      const p1Combat = p1.update(inputsRef.current.p1, p2, items);
      const p2Combat = p2.update(inputsRef.current.p2, p1, items);

      if (p1.lastHitType !== "") { setNotif({text: p1.lastHitType, x: p1.pos.x, y: p1.pos.y - 40, life: 60}); p1.lastHitType = ""; }
      if (p2.lastHitType !== "") { setNotif({text: p2.lastHitType, x: p2.pos.x, y: p2.pos.y - 40, life: 60}); p2.lastHitType = ""; }

      const combatResult = p1Combat || p2Combat;
      if (combatResult) { setShake(combatResult.shake); setHitStop(combatResult.hitStop); }

      setP1Hp(p1.hp); setP2Hp(p2.hp);
      if (p1.hp <= 0 || p2.hp <= 0) { 
        setGameState(GameState.GAME_OVER); 
        setWinner(p1.hp <= 0 ? 2 : 1); 
        audio.playGameOver();
      }

      // --- RENDER ---
      ctx.save();
      if (shake > 0) {
        ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
        setShake(s => Math.max(0, s - 1));
      }

      if (p1.isHallucinating || p2.isHallucinating) {
          ctx.filter = `hue-rotate(${Date.now() % 360}deg) saturate(3) blur(1px)`;
      }

      ctx.fillStyle = envEvent === EnvEvent.MIDNIGHT ? '#000' : '#1a0f00';
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      
      if (envEvent === EnvEvent.DISCO) {
          ctx.fillStyle = `hsla(${Date.now() % 360}, 100%, 50%, 0.2)`;
          ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      }

      ctx.fillStyle = '#3d2511';
      ctx.fillRect(50, 380, 100, 60); ctx.fillRect(650, 380, 100, 60);
      
      const glow = Math.abs(Math.sin(Date.now() * 0.01)) * 40;
      const grad = ctx.createRadialGradient(400, 200, 0, 400, 200, 300 + glow);
      grad.addColorStop(0, envEvent === EnvEvent.MIDNIGHT ? 'rgba(255, 100, 0, 0.2)' : 'rgba(255, 150, 0, 0.4)');
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      ctx.fillStyle = '#1a110a';
      ctx.fillRect(0, CANVAS_HEIGHT - 60, CANVAS_WIDTH, 60);

      items.forEach(item => {
        ctx.save();
        ctx.translate(item.pos.x, item.pos.y);
        ctx.rotate(Date.now() * 0.01);
        ctx.fillStyle = COLORS.beer;
        ctx.fillRect(-8, -8, 16, 16);
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.strokeRect(-8, -8, 16, 16);
        ctx.restore();
        ctx.fillStyle = '#fff'; ctx.font = "8px 'Press Start 2P'"; ctx.textAlign = 'center';
        ctx.fillText(ItemType[item.type], item.pos.x, item.pos.y - 15);
      });

      p1.draw(ctx);
      p2.draw(ctx);

      if (envEvent !== EnvEvent.NONE) {
          ctx.fillStyle = '#fff'; ctx.font = "bold 20px 'Press Start 2P'"; ctx.textAlign = 'center';
          ctx.fillText(`EVENT: ${EnvEvent[envEvent]}`, CANVAS_WIDTH/2, 150);
      }

      if (notif && notif.life > 0) {
        ctx.save();
        ctx.globalAlpha = notif.life / 60;
        ctx.fillStyle = '#fff'; ctx.font = "bold 14px 'Press Start 2P'";
        ctx.fillText(notif.text, notif.x, notif.y);
        ctx.restore();
        setNotif(prev => prev ? {...prev, y: prev.y - 1.2, life: prev.life - 1} : null);
      }

      ctx.restore();
      animationFrameId = requestAnimationFrame(gameLoop);
    };

    animationFrameId = requestAnimationFrame(gameLoop);
    return () => cancelAnimationFrame(animationFrameId);
  }, [gameState, shake, hitStop, items, notif, envEvent, eventTimer]);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-black text-white p-4 font-serif select-none overflow-hidden">
      <div className="mb-4 text-center">
        <h1 className="text-4xl font-black italic text-amber-500 animate-pulse">DRUNKEN CHAOS: 50+ ELEMENTS</h1>
        <p className="text-[10px] tracking-widest text-amber-800 uppercase font-black">40% Stumble Rate. 5s Recovery. Infinite Chaos.</p>
      </div>

      <div className="relative border-[10px] border-[#3d2511] rounded shadow-2xl bg-black">
        <div className="absolute top-0 left-0 w-full p-4 flex justify-between z-50 pointer-events-none">
          <div className="w-64">
            <div className="h-6 bg-black border-2 border-blue-900"><div className="h-full bg-blue-500" style={{ width: `${p1Hp}%` }} /></div>
          </div>
          <div className="w-64 text-right">
            <div className="h-6 bg-black border-2 border-red-900"><div className="h-full bg-red-500 ml-auto" style={{ width: `${p2Hp}%` }} /></div>
          </div>
        </div>

        {gameState !== GameState.PLAYING && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 z-[100] p-10 text-center">
            <h2 className="text-6xl font-black text-amber-500 mb-6 italic">{gameState === GameState.START ? "BRAWL!" : "GAME OVER!"}</h2>
            <div className="text-amber-100/40 mb-10 text-xs leading-loose">
                {gameState === GameState.START ? "40% STUMBLE ON MOVE. CRAWL & ATTACK ALLOWED. 5S TO STAND UP." : (winner === 1 ? "AZURE REIGNS!" : "CRIMSON REIGNS!")}
            </div>
            <button onClick={initGame} className="px-12 py-6 bg-amber-600 hover:bg-white hover:text-amber-900 text-white font-black text-2xl transition-all border-b-8 border-amber-900">
              START CHAOS
            </button>
          </div>
        )}

        <canvas ref={canvasRef} width={CANVAS_WIDTH} height={CANVAS_HEIGHT} className="block" />
      </div>
      
      <div className="mt-4 text-amber-900 text-[8px] flex gap-10 font-bold">
          <span>P1: WASD + F</span>
          <span>P2: ARROWS + L</span>
          <span className="text-amber-600 animate-bounce">DYNAMIC BGM & AMBIENCE ACTIVE!</span>
      </div>
    </div>
  );
};

export default App;
