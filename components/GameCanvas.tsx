import React, { useRef, useEffect } from 'react';
import { 
  TILE_SIZE, GRAVITY, FRICTION, MOVE_SPEED, MAX_SPEED, JUMP_FORCE, DOUBLE_JUMP_FORCE,
  WALL_JUMP_FORCE, WALL_SLIDE_SPEED, COLORS, KEYS, COYOTE_TIME, JUMP_BUFFER, ENEMY_SPEED 
} from '../constants';
import { GameState, LevelData, Vector2, Particle, Enemy } from '../types';

interface GameCanvasProps {
  level: LevelData;
  gameState: GameState;
  isPaused: boolean;
  onDeath: () => void;
  onWin: () => void;
}

export const GameCanvas: React.FC<GameCanvasProps> = ({ level, gameState, isPaused, onDeath, onWin }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>();
  const audioCtxRef = useRef<AudioContext | null>(null);
  
  // Mutable game state
  const physics = useRef({
    pos: { x: 0, y: 0 },
    vel: { x: 0, y: 0 },
    trail: [] as Vector2[],
    particles: [] as Particle[],
    enemies: [] as Enemy[],
    initialEnemyCount: 0,
    collected: new Set<string>(),
    score: 0,
    startTime: 0,
    currentTime: 0,
    isGrounded: false,
    isWallSliding: false,
    jumpsRemaining: 0,
    wallDir: 0,
    canInput: true,
    keys: { left: false, right: false, down: false },
    isJumpHeld: false,
    jumpBufferTimer: 0,
    coyoteTimer: 0,
    frameCount: 0
  });

  // Initialize Audio Context with User Interaction Unlock
  useEffect(() => {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (AudioContextClass) {
      audioCtxRef.current = new AudioContextClass();
    }

    // Browser policy: AudioContext starts suspended. Resume on first interaction.
    const unlockAudio = () => {
      if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume();
      }
      // Remove listeners once unlocked
      window.removeEventListener('keydown', unlockAudio);
      window.removeEventListener('click', unlockAudio);
      window.removeEventListener('touchstart', unlockAudio);
    };

    window.addEventListener('keydown', unlockAudio);
    window.addEventListener('click', unlockAudio);
    window.addEventListener('touchstart', unlockAudio);

    return () => {
      window.removeEventListener('keydown', unlockAudio);
      window.removeEventListener('click', unlockAudio);
      window.removeEventListener('touchstart', unlockAudio);
      audioCtxRef.current?.close();
    };
  }, []);

  const playSfx = (type: 'jump' | 'double_jump' | 'collect' | 'death' | 'enemy_kill' | 'win') => {
    if (!audioCtxRef.current) return;
    
    const ctx = audioCtxRef.current;
    // Double check resume in case listeners missed it
    if (ctx.state === 'suspended') ctx.resume();

    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();
    
    osc.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    const now = ctx.currentTime;

    switch (type) {
      case 'jump':
        // Fast rising sine - Quick and snappy
        osc.type = 'sine';
        osc.frequency.setValueAtTime(200, now);
        osc.frequency.exponentialRampToValueAtTime(600, now + 0.1);
        gainNode.gain.setValueAtTime(0.15, now);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.1);
        break;
        
      case 'double_jump':
        // Higher pitch square wave - "Tech" feel
        osc.type = 'square'; 
        osc.frequency.setValueAtTime(400, now);
        osc.frequency.exponentialRampToValueAtTime(800, now + 0.08);
        gainNode.gain.setValueAtTime(0.08, now); 
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc.start(now);
        osc.stop(now + 0.08);
        break;

      case 'collect':
        // High ping - Satisfying coin sound
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1200, now);
        osc.frequency.exponentialRampToValueAtTime(1800, now + 0.1);
        gainNode.gain.setValueAtTime(0.1, now);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        osc.start(now);
        osc.stop(now + 0.15);
        break;

      case 'enemy_kill':
        // Low crunch - Sawtooth dropping fast
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.exponentialRampToValueAtTime(10, now + 0.1);
        gainNode.gain.setValueAtTime(0.15, now);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.1);
        break;

      case 'death':
        // Power down effect - Longer slide down
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(200, now);
        osc.frequency.exponentialRampToValueAtTime(10, now + 0.4);
        gainNode.gain.setValueAtTime(0.2, now);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
        osc.start(now);
        osc.stop(now + 0.4);
        break;

      case 'win':
        // Victory Arpeggio
        const notes = [523.25, 659.25, 783.99, 1046.50, 1567.98]; // C Major extended
        notes.forEach((freq, i) => {
            const o = ctx.createOscillator();
            const g = ctx.createGain();
            o.connect(g);
            g.connect(ctx.destination);
            o.type = 'triangle';
            o.frequency.value = freq;
            const start = now + i * 0.08;
            g.gain.setValueAtTime(0, start);
            g.gain.linearRampToValueAtTime(0.1, start + 0.02);
            g.gain.exponentialRampToValueAtTime(0.001, start + 0.3);
            o.start(start);
            o.stop(start + 0.3);
        });
        break;
    }
  };

  useEffect(() => {
    resetPlayer();
  }, [level, gameState]);

  const resetPlayer = () => {
    // Find start position and spawn enemies
    let startX = 50;
    let startY = 50;
    physics.current.enemies = [];

    if (level && level.grid) {
      level.grid.forEach((row, y) => {
        for (let x = 0; x < row.length; x++) {
          const char = row[x];
          const centerX = x * TILE_SIZE + TILE_SIZE / 2;
          const centerY = y * TILE_SIZE + TILE_SIZE / 2;

          if (char === '@') {
            startX = centerX;
            startY = centerY;
          } else if (char === '^') {
            // Spawn enemy instead of static spike
            physics.current.enemies.push({
              id: Math.random(),
              x: centerX,
              y: centerY,
              vx: ENEMY_SPEED, // Initial direction
              width: TILE_SIZE * 0.8,
              height: TILE_SIZE * 0.8,
              dead: false,
              rotation: 0
            });
          }
        }
      });
    }

    physics.current.initialEnemyCount = physics.current.enemies.length;
    physics.current.pos = { x: startX, y: startY };
    physics.current.vel = { x: 0, y: 0 };
    physics.current.trail = [];
    physics.current.particles = [];
    physics.current.collected.clear();
    physics.current.score = 0;
    physics.current.startTime = Date.now();
    physics.current.currentTime = 0;
    physics.current.isGrounded = false;
    physics.current.isWallSliding = false;
    physics.current.jumpsRemaining = 2;
    physics.current.canInput = true;
    physics.current.isJumpHeld = false;
    physics.current.jumpBufferTimer = 0;
    physics.current.coyoteTimer = 0;
    physics.current.keys = { left: false, right: false, down: false };
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }

      if (KEYS.LEFT.includes(e.key)) physics.current.keys.left = true;
      if (KEYS.RIGHT.includes(e.key)) physics.current.keys.right = true;
      
      if (KEYS.JUMP.includes(e.key)) {
        if (!physics.current.isJumpHeld) {
          physics.current.jumpBufferTimer = JUMP_BUFFER;
        }
        physics.current.isJumpHeld = true;
      }

      if (KEYS.DOWN.includes(e.key)) physics.current.keys.down = true;
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (KEYS.LEFT.includes(e.key)) physics.current.keys.left = false;
      if (KEYS.RIGHT.includes(e.key)) physics.current.keys.right = false;
      
      if (KEYS.JUMP.includes(e.key)) {
        physics.current.isJumpHeld = false;
      }

      if (KEYS.DOWN.includes(e.key)) physics.current.keys.down = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  const spawnParticles = (x: number, y: number, color: string, count: number, speed: number = 2) => {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const vel = Math.random() * speed;
      
      physics.current.particles.push({
        id: Math.random(),
        x,
        y,
        vx: Math.cos(angle) * vel,
        vy: Math.sin(angle) * vel,
        life: 1.0,
        maxLife: 1.0,
        color,
        size: Math.random() * 5 + 2,
      });
    }
  };

  const checkCollision = (newX: number, newY: number): boolean => {
    const playerSize = TILE_SIZE * 0.6;
    const playerRadius = playerSize / 2;
    
    const points = [
      { x: newX - playerRadius, y: newY - playerRadius },
      { x: newX + playerRadius, y: newY - playerRadius },
      { x: newX - playerRadius, y: newY + playerRadius },
      { x: newX + playerRadius, y: newY + playerRadius },
    ];

    for (const point of points) {
      const tileX = Math.floor(point.x / TILE_SIZE);
      const tileY = Math.floor(point.y / TILE_SIZE);

      if (tileY >= 0 && tileY < level.grid.length && tileX >= 0 && tileX < level.grid[0].length) {
        const char = level.grid[tileY][tileX];
        if (char === '#') return true;
      }
    }
    return false;
  };

  // Helper for Enemy AI collision
  const checkEnemyWorldCollision = (x: number, y: number, radius: number): boolean => {
    // Check center and edges
    const tileX = Math.floor(x / TILE_SIZE);
    const tileY = Math.floor(y / TILE_SIZE);
    
    // Wall check
    if (tileY >= 0 && tileY < level.grid.length && tileX >= 0 && tileX < level.grid[0].length) {
       if (level.grid[tileY][tileX] === '#') return true;
    }

    // Edge/Ledge check (look down)
    const belowTileY = tileY + 1;
    if (belowTileY < level.grid.length) {
        if (level.grid[belowTileY][tileX] === '.') return true; // Turn around at cliff
    } else {
        return true; // End of map
    }

    return false;
  }

  const update = () => {
    if (gameState !== GameState.PLAYING || !level || isPaused) return;

    const p = physics.current;
    const playerSize = TILE_SIZE * 0.6; 
    const playerRadius = playerSize / 2;
    
    if (p.canInput) p.currentTime = Date.now() - p.startTime;

    // --- Player Movement ---
    if (p.canInput) {
      if (p.keys.right) p.vel.x += MOVE_SPEED;
      else if (p.keys.left) p.vel.x -= MOVE_SPEED;
      else p.vel.x *= FRICTION;
    }

    if (!p.isGrounded) p.vel.x *= 0.95;
    p.vel.x = Math.max(Math.min(p.vel.x, MAX_SPEED), -MAX_SPEED);
    p.vel.y += GRAVITY;
    p.vel.y = Math.min(p.vel.y, 16); 

    // --- Interactive Items (Static) ---
    const checkInteractive = (x: number, y: number) => {
       const checkPoints = [{x, y}]; // Check center for collection

       for(const pt of checkPoints) {
           const tileX = Math.floor(pt.x / TILE_SIZE);
           const tileY = Math.floor(pt.y / TILE_SIZE);
           
           if (tileY >= 0 && tileY < level.grid.length && tileX >= 0 && tileX < level.grid[0].length) {
             const char = level.grid[tileY][tileX];
             const key = `${tileX},${tileY}`;
             
             if (char === '!') {
               spawnParticles(p.pos.x, p.pos.y, COLORS.PARTICLE_GOAL, 80, 8);
               playSfx('win');
               onWin();
               p.canInput = false;
             } else if (char === '*' && !p.collected.has(key)) {
                 p.collected.add(key);
                 p.score += 1;
                 playSfx('collect');
                 spawnParticles(x, y, COLORS.PARTICLE_COLLECT, 15, 3);
             }
           }
       }
    };

    // --- Player Physics Integration ---
    if (!checkCollision(p.pos.x + p.vel.x, p.pos.y)) {
      p.pos.x += p.vel.x;
    } else {
      p.vel.x = 0;
    }

    if (!checkCollision(p.pos.x, p.pos.y + p.vel.y)) {
      p.pos.y += p.vel.y;
      p.isGrounded = false;
    } else {
      if (Math.abs(p.vel.y) < TILE_SIZE) {
          const sign = Math.sign(p.vel.y);
          for (let i = 0; i < Math.ceil(Math.abs(p.vel.y)) + 2; i++) {
             if (!checkCollision(p.pos.x, p.pos.y + sign)) {
                 p.pos.y += sign;
             } else {
                 break;
             }
          }
      }
      if (p.vel.y > 0) {
        p.isGrounded = true; 
        p.jumpsRemaining = 2; 
        if (p.vel.y > 5) spawnParticles(p.pos.x, p.pos.y + playerRadius, COLORS.PARTICLE_JUMP, 5, 2);
      }
      p.vel.y = 0;
    }

    // --- Enemy Update & Collision ---
    p.enemies.forEach(enemy => {
        if (enemy.dead) return;

        // Rotation for visual
        enemy.rotation += 0.2;

        // Movement (Patrol)
        const nextX = enemy.x + enemy.vx;
        
        // Check world collision for enemy (walls or cliffs)
        // Look slightly ahead
        const lookAheadX = enemy.x + (Math.sign(enemy.vx) * (enemy.width/2 + 5));
        
        if (checkEnemyWorldCollision(lookAheadX, enemy.y, enemy.width/2)) {
            enemy.vx *= -1; // Flip direction
        } else {
            enemy.x = nextX;
        }

        // Player vs Enemy Collision
        // AABB Collision (Simple box)
        const dx = Math.abs(p.pos.x - enemy.x);
        const dy = Math.abs(p.pos.y - enemy.y);
        const combinedHalfWidth = (playerSize / 2) + (enemy.width / 2);
        const combinedHalfHeight = (playerSize / 2) + (enemy.height / 2);

        if (dx < combinedHalfWidth - 5 && dy < combinedHalfHeight - 5) {
            // Collision happened. Determine if kill or death.
            // Logic: Player must be falling (vy > 0) and Player bottom must be roughly above Enemy center
            const playerBottom = p.pos.y + playerRadius;
            
            if (p.vel.y > 0 && playerBottom < enemy.y + 10) {
                // KILL ENEMY
                enemy.dead = true;
                playSfx('enemy_kill');
                p.vel.y = JUMP_FORCE * 0.8; // Bounce player up
                p.jumpsRemaining = 1; // Restore a jump
                spawnParticles(enemy.x, enemy.y, COLORS.PARTICLE_ENEMY_DEATH, 30, 4);
            } else if (p.canInput) {
                // KILL PLAYER
                spawnParticles(p.pos.x, p.pos.y, COLORS.PARTICLE_DEATH, 50, 6);
                playSfx('death');
                onDeath();
                p.canInput = false;
                p.vel = { x: 0, y: 0 };
            }
        }
    });

    // --- Timers & Jump Logic ---
    if (p.isGrounded) p.coyoteTimer = COYOTE_TIME;
    else if (p.coyoteTimer > 0) p.coyoteTimer--;
    if (p.jumpBufferTimer > 0) p.jumpBufferTimer--;

    const touchingLeft = checkCollision(p.pos.x - playerRadius - 2, p.pos.y);
    const touchingRight = checkCollision(p.pos.x + playerRadius + 2, p.pos.y);
    const isTouchingWall = (touchingLeft || touchingRight) && !p.isGrounded;
    p.wallDir = touchingLeft ? -1 : (touchingRight ? 1 : 0);
    p.isWallSliding = isTouchingWall && p.vel.y > 0;

    if (p.isWallSliding) {
      p.vel.y = Math.min(p.vel.y, WALL_SLIDE_SPEED);
      if (Math.random() > 0.7) spawnParticles(p.pos.x + (p.wallDir * playerRadius), p.pos.y + playerRadius, COLORS.PARTICLE_JUMP, 2, 1);
    }

    if (p.jumpBufferTimer > 0) {
      let jumped = false;
      if (p.coyoteTimer > 0) {
        p.vel.y = JUMP_FORCE;
        p.isGrounded = false;
        p.jumpsRemaining--; 
        p.coyoteTimer = 0; 
        jumped = true;
        playSfx('jump');
        spawnParticles(p.pos.x, p.pos.y + playerRadius, COLORS.PARTICLE_JUMP, 12, 3);
      } else if (isTouchingWall) {
        p.vel.y = WALL_JUMP_FORCE.y;
        p.vel.x = -p.wallDir * WALL_JUMP_FORCE.x;
        p.isWallSliding = false;
        p.jumpsRemaining = 1; 
        jumped = true;
        playSfx('jump');
        spawnParticles(p.pos.x, p.pos.y, COLORS.PARTICLE_JUMP, 15, 4);
      } else if (p.jumpsRemaining > 0) {
        p.vel.y = DOUBLE_JUMP_FORCE;
        p.jumpsRemaining--; 
        jumped = true;
        playSfx('double_jump');
        spawnParticles(p.pos.x, p.pos.y + playerRadius, COLORS.PARTICLE_DOUBLE_JUMP, 15, 4);
      }
      if (jumped) p.jumpBufferTimer = 0; 
    }

    if (p.vel.y < 0 && !p.isJumpHeld) p.vel.y *= 0.6; 

    checkInteractive(p.pos.x, p.pos.y);

    if (p.pos.y > level.grid.length * TILE_SIZE + 100) {
        spawnParticles(p.pos.x, p.pos.y, COLORS.PARTICLE_DEATH, 50, 6);
        if (p.canInput) {
             playSfx('death');
        }
        onDeath();
    }

    // --- Cleanup & Trail Generation ---
    p.frameCount++;
    
    // Generate trail every few frames
    if (p.frameCount % 3 === 0) {
      let trailX = p.pos.x;
      let trailY = p.pos.y;
      
      // If moving slowly (idle), add jitter to create a glitchy standing aura
      if (Math.abs(p.vel.x) < 1 && Math.abs(p.vel.y) < 1) {
         trailX += (Math.random() - 0.5) * 6;
         trailY += (Math.random() - 0.5) * 6;
      }
      
      p.trail.push({ x: trailX, y: trailY });
      if (p.trail.length > 12) p.trail.shift();
    }

    for (let i = p.particles.length - 1; i >= 0; i--) {
      const part = p.particles[i];
      part.x += part.vx;
      part.y += part.vy;
      part.life -= 0.02;
      part.vy += 0.2; 
      if (part.life <= 0) p.particles.splice(i, 1);
    }
  };

  const render = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const p = physics.current;
    const width = canvas.width;
    const height = canvas.height;

    // Clear & Background
    ctx.fillStyle = COLORS.BACKGROUND;
    ctx.fillRect(0, 0, width, height);

    // Grid
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1;
    const gridSize = TILE_SIZE;
    ctx.beginPath();
    for(let x = 0; x < width; x+=gridSize) { ctx.moveTo(x, 0); ctx.lineTo(x, height); }
    for(let y = 0; y < height; y+=gridSize) { ctx.moveTo(0, y); ctx.lineTo(width, y); }
    ctx.stroke();

    // Camera
    ctx.save();
    let camX = p.pos.x - width / 2;
    let camY = p.pos.y - height / 2;
    const levelWidth = level.grid[0].length * TILE_SIZE;
    const levelHeight = level.grid.length * TILE_SIZE;
    camX = Math.max(0, Math.min(camX, levelWidth - width));
    camY = Math.max(0, Math.min(camY, levelHeight - height));
    if (levelWidth < width) camX = -(width - levelWidth) / 2;
    if (levelHeight < height) camY = -(height - levelHeight) / 2;
    ctx.translate(-camX, -camY);

    // Draw Static Level
    level.grid.forEach((row, rowIndex) => {
      for (let colIndex = 0; colIndex < row.length; colIndex++) {
        const char = row[colIndex];
        const x = colIndex * TILE_SIZE;
        const y = rowIndex * TILE_SIZE;

        if (char === '#') {
          ctx.shadowBlur = 10;
          ctx.shadowColor = COLORS.WALL_BORDER;
          ctx.fillStyle = COLORS.WALL;
          ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
          ctx.strokeStyle = COLORS.WALL_BORDER;
          ctx.lineWidth = 2;
          ctx.strokeRect(x, y, TILE_SIZE, TILE_SIZE);
          ctx.shadowBlur = 0;
        } else if (char === '!') {
          ctx.shadowBlur = 20;
          ctx.shadowColor = COLORS.GOAL;
          ctx.strokeStyle = COLORS.GOAL;
          ctx.lineWidth = 3;
          const time = Date.now() / 500;
          const cx = x + TILE_SIZE/2;
          const cy = y + TILE_SIZE/2;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(time);
          ctx.strokeRect(-10, -10, 20, 20);
          ctx.restore();
          ctx.shadowBlur = 0;
        } else if (char === '*') {
            const key = `${colIndex},${rowIndex}`;
            if (!p.collected.has(key)) {
                const cx = x + TILE_SIZE/2;
                const cy = y + TILE_SIZE/2 + Math.sin(Date.now()/200) * 3;
                
                ctx.shadowBlur = 15;
                ctx.shadowColor = COLORS.COLLECTIBLE;
                ctx.fillStyle = COLORS.COLLECTIBLE;
                
                ctx.save();
                ctx.translate(cx, cy);
                ctx.rotate(Date.now() / 300);
                ctx.beginPath();
                ctx.moveTo(0, -8);
                ctx.lineTo(8, 0);
                ctx.lineTo(0, 8);
                ctx.lineTo(-8, 0);
                ctx.fill();
                ctx.restore();
                ctx.shadowBlur = 0;
            }
        }
      }
    });

    // Draw Enemies (Moving Spikes/Drones)
    p.enemies.forEach(enemy => {
        if (enemy.dead) return;

        ctx.save();
        ctx.translate(enemy.x, enemy.y);
        ctx.rotate(enemy.rotation);
        
        // Glow
        ctx.shadowBlur = 15;
        ctx.shadowColor = COLORS.SPIKE;
        
        // Sawblade shape
        ctx.fillStyle = COLORS.SPIKE;
        ctx.beginPath();
        const numTeeth = 8;
        const outerRadius = enemy.width / 2;
        const innerRadius = enemy.width / 4;
        
        for(let i = 0; i < numTeeth * 2; i++) {
            const r = (i % 2 === 0) ? outerRadius : innerRadius;
            const a = (Math.PI * 2 * i) / (numTeeth * 2);
            ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();

        // Center hub
        ctx.fillStyle = '#7f1d1d'; // Dark red
        ctx.beginPath();
        ctx.arc(0, 0, innerRadius * 0.8, 0, Math.PI*2);
        ctx.fill();

        ctx.shadowBlur = 0;
        ctx.restore();
    });

    // Draw Player Trail (With glitch/idle effect)
    p.trail.forEach((pos, i) => {
      const alpha = i / p.trail.length;
      ctx.globalAlpha = alpha * 0.4;
      ctx.fillStyle = COLORS.PLAYER;
      
      // Scale effect for trail
      const size = TILE_SIZE * 0.6 * (0.4 + alpha * 0.6);
      ctx.fillRect(pos.x - size/2, pos.y - size/2, size, size);
    });
    ctx.globalAlpha = 1;

    // Draw Player
    const pSize = TILE_SIZE * 0.6;
    ctx.shadowBlur = 15;
    ctx.shadowColor = COLORS.PLAYER;
    ctx.fillStyle = COLORS.PLAYER;
    ctx.fillRect(p.pos.x - pSize/2, p.pos.y - pSize/2, pSize, pSize);
    ctx.shadowBlur = 0;

    // HUD (Jumps)
    const maxJumps = 2;
    const dotGap = 8;
    const dotsY = p.pos.y - pSize / 2 - 12;
    for (let i = 0; i < maxJumps; i++) {
      ctx.beginPath();
      ctx.arc((p.pos.x - ((maxJumps - 1) * dotGap) / 2) + i * dotGap, dotsY, 3, 0, Math.PI * 2);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1;
      ctx.stroke();
      if (i < p.jumpsRemaining) {
        ctx.fillStyle = (i === 0 && p.jumpsRemaining === 1) ? COLORS.PARTICLE_DOUBLE_JUMP : COLORS.PLAYER;
        ctx.fill();
      }
    }

    // Draw Particles
    p.particles.forEach(part => {
      ctx.globalAlpha = part.life;
      ctx.fillStyle = part.color;
      ctx.beginPath();
      ctx.arc(part.x, part.y, part.size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    ctx.restore();

    // HUD Text
    ctx.font = "700 20px Orbitron";
    ctx.textAlign = "right";
    const seconds = Math.floor(p.currentTime / 1000);
    const activeEnemies = p.enemies.filter(e => !e.dead).length;

    // HUD moved back up
    const hudX = width - 20;
    const hudStartY = 40; // Moved back up
    const hudGap = 30;

    ctx.fillStyle = "#fff";
    ctx.fillText(`TIME: ${seconds}`, hudX, hudStartY);
    
    ctx.fillStyle = COLORS.COLLECTIBLE;
    ctx.shadowColor = COLORS.COLLECTIBLE;
    ctx.shadowBlur = 10;
    ctx.fillText(`NEOS: ${p.score}`, hudX, hudStartY + hudGap);
    ctx.shadowBlur = 0;

    ctx.fillStyle = COLORS.SPIKE;
    ctx.shadowColor = COLORS.SPIKE;
    ctx.shadowBlur = 10;
    ctx.fillText(`HOSTILES: ${activeEnemies}/${p.initialEnemyCount}`, hudX, hudStartY + hudGap * 2);
    ctx.shadowBlur = 0;

    if (isPaused) {
      ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = "#fff";
      ctx.font = "700 40px Orbitron";
      ctx.textAlign = "center";
      ctx.fillText("PAUSED", width / 2, height / 2);
    }

    if (p.currentTime < 4000 && level.id === 'lvl_1' && !isPaused) {
        ctx.textAlign = "center";
        ctx.font = "600 16px Rajdhani";
        ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
        ctx.fillText("SALTA SOPRA I NEMICI ROSSI PER DISTRUGGERLI", width/2, height - 100);
    }
  };

  const loop = () => {
    update();
    render();
    requestRef.current = requestAnimationFrame(loop);
  };

  useEffect(() => {
    requestRef.current = requestAnimationFrame(loop);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [level, gameState, isPaused]);

  useEffect(() => {
    const handleResize = () => {
      if (canvasRef.current) {
        canvasRef.current.width = window.innerWidth;
        canvasRef.current.height = window.innerHeight;
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <canvas ref={canvasRef} className="block w-full h-full" />
  );
};