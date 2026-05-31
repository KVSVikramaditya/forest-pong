/**
 * FOREST PONG // Organic 2-Player Duel
 * Code Architecture: Vanilla Web APIs (Canvas 2D + Web Audio API)
 * High-fidelity nature re-theme featuring physical wood acoustics and firefly particle dynamics.
 */

// -----------------------------------------------------------------------------
// 1. ORGANIC ACOUSTIC SYNTHESIZER (Wood & Wind Chime Physics)
// -----------------------------------------------------------------------------
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  // Audio Context is initialized lazily on first interaction
  init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  playTone(freqStart, freqEnd, type, duration, volumeStart = 0.1, volumeEnd = 0.0001, decayType = 'exponential') {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now);
      if (freqEnd !== freqStart) {
        if (decayType === 'linear') {
          osc.frequency.linearRampToValueAtTime(freqEnd, now + duration);
        } else {
          osc.frequency.exponentialRampToValueAtTime(freqEnd, now + duration);
        }
      }

      gain.gain.setValueAtTime(volumeStart, now);
      if (decayType === 'linear') {
        gain.gain.linearRampToValueAtTime(volumeEnd, now + duration);
      } else {
        gain.gain.exponentialRampToValueAtTime(volumeEnd, now + duration);
      }

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + duration);
    } catch (e) {
      console.warn("Audio playback issue:", e);
    }
  }

  playPaddleHit(isP1) {
    // Synthesizing organic wood block / hollow bamboo clacks!
    // Pure sine wave with high start frequency decaying very rapidly (60ms) to low pitch.
    if (isP1) {
      this.playTone(950, 180, 'sine', 0.07, 0.25, 0.0001, 'exponential');
    } else {
      this.playTone(850, 150, 'sine', 0.07, 0.25, 0.0001, 'exponential');
    }
  }

  playWallBounce() {
    // Low-frequency dampened thud (tree branch impact)
    this.playTone(130, 45, 'sine', 0.12, 0.3, 0.0001, 'linear');
  }

  playScore(isP1) {
    // Scores trigger soft cascading metal wind chimes (Major Arpeggio sweeps)
    const baseFreq = isP1 ? 659.25 : 587.33; // E5 vs D5
    const multi = [1, 1.25, 1.5, 2]; // Roots, 3rd, 5th, Octave
    
    multi.forEach((factor, idx) => {
      setTimeout(() => {
        // High frequency soft sine waves for crystal wind chime sounds
        this.playTone(baseFreq * factor, baseFreq * factor * 0.98, 'sine', 0.35, 0.06, 0.0001);
      }, idx * 60);
    });
  }

  playLevelUp() {
    // Soft pan flute sweep rising upward gracefully
    this.playTone(350, 1050, 'sine', 0.45, 0.12, 0.0001, 'linear');
    setTimeout(() => {
      this.playTone(700, 1400, 'sine', 0.35, 0.06, 0.0001, 'linear');
    }, 100);
  }

  playVictory(isP1) {
    // Organic acoustic forest melody
    const notes = isP1 
      ? [523.25, 659.25, 783.99, 1046.5] // C Major arpeggio
      : [587.33, 739.99, 880.00, 1174.66]; // D Major arpeggio
      
    notes.forEach((freq, idx) => {
      setTimeout(() => {
        this.playTone(freq, freq, 'sine', 0.4, 0.15, 0.0001);
      }, idx * 120);
    });
  }

  playBalloonPop() {
    // Balloon pop sound: rapid frequency drop with a noise-like decay, very satisfying
    // 1. Deep round air release thud
    this.playTone(280, 50, 'triangle', 0.18, 0.4, 0.0001, 'exponential');
    
    // 2. High-pitch friction snap of the latex tearing
    setTimeout(() => {
      this.playTone(1100, 150, 'sine', 0.08, 0.22, 0.0001, 'exponential');
    }, 10);
  }
}

const sounds = new SoundEngine();

// -----------------------------------------------------------------------------
// 2. CONFIGURATION & CONSTANTS
// -----------------------------------------------------------------------------
const CANVAS_WIDTH = 960;
const CANVAS_HEIGHT = 540;
const BASE_PADDLE_SPEED = 500;

// Speed & Dimension configurations tied to Growth Stage
const LEVEL_SPEEDS = {
  1: { baseBallSpeed: 380, maxBallSpeed: 650, p1Height: 110, p2Height: 110 },  // Seedling
  2: { baseBallSpeed: 460, maxBallSpeed: 780, p1Height: 100, p2Height: 100 },  // Sapling
  3: { baseBallSpeed: 550, maxBallSpeed: 920, p1Height: 90, p2Height: 90 },    // Timber
  4: { baseBallSpeed: 640, maxBallSpeed: 1050, p1Height: 80, p2Height: 80 },   // Redwood
  5: { baseBallSpeed: 750, maxBallSpeed: 1250, p1Height: 70, p2Height: 70 }    // Overgrowth
};

// Colors matching nature styles
const COLOR_MOSS = '#2ecc71';    // Moss Green (P1)
const COLOR_MAPLE = '#e67e22';   // Maple Orange (P2)
const COLOR_GOLD = '#f1c40f';    // Amber Sun Gold
const COLOR_WHITE = '#ffffff';

// -----------------------------------------------------------------------------
// 3. CORE GAME STATE
// -----------------------------------------------------------------------------
const state = {
  mode: 'MENU', // 'MENU', 'PLAYING', 'PAUSED', 'GAMEOVER'
  startLevel: 1,
  currentLevel: 1,
  currentSpeedVal: 1.0,
  
  // Game scores
  p1Score: 0,
  p2Score: 0,
  winScore: 10,
  
  // Rallies
  rallyCount: 0,
  maxRally: 0,
  maxSpeedReached: 1.0,
  
  // Visual effects state
  shakeTimer: 0,
  shakeDuration: 0,
  shakeIntensity: 0,

  reset() {
    this.p1Score = 0;
    this.p2Score = 0;
    this.rallyCount = 0;
    this.maxRally = 0;
    this.currentLevel = this.startLevel;
    this.maxSpeedReached = 1.0;
  }
};

// -----------------------------------------------------------------------------
// 4. ENTITIES: PADDLES, BALL, PARTICLES (FIREFLIES)
// -----------------------------------------------------------------------------

class Paddle {
  constructor(x, side) {
    this.side = side; // 'left' or 'right'
    this.x = x;
    this.width = 14;
    this.height = 90;
    this.y = CANVAS_HEIGHT / 2 - this.height / 2;
    this.vy = 0;
    this.acceleration = 3500;
    this.friction = 0.85;
    this.color = side === 'left' ? COLOR_MOSS : COLOR_MAPLE;
  }

  setSize(height) {
    this.height = height;
    if (this.y + this.height > CANVAS_HEIGHT - 15) {
      this.y = CANVAS_HEIGHT - 15 - this.height;
    }
  }

  update(dt, upPressed, downPressed) {
    if (upPressed) {
      this.vy -= this.acceleration * dt;
    } else if (downPressed) {
      this.vy += this.acceleration * dt;
    } else {
      this.vy *= this.friction;
    }

    const maxVy = BASE_PADDLE_SPEED;
    if (Math.abs(this.vy) > maxVy) {
      this.vy = Math.sign(this.vy) * maxVy;
    }

    this.y += this.vy * dt;

    const minY = 15;
    const maxY = CANVAS_HEIGHT - 15 - this.height;

    if (this.y < minY) {
      this.y = minY;
      this.vy = 0;
    } else if (this.y > maxY) {
      this.y = maxY;
      this.vy = 0;
    }
  }

  draw(ctx) {
    ctx.save();
    
    // Draw rustic wood log / bark textures
    ctx.shadowBlur = 6;
    if (this.side === 'left') {
      ctx.shadowColor = 'rgba(46, 204, 113, 0.4)'; // Mossy green aura
      
      // Draw Tree Bark outer block (dark cedar bark)
      ctx.fillStyle = '#4a2e18'; 
      ctx.beginPath();
      if (ctx.roundRect) {
        ctx.roundRect(this.x, this.y, this.width, this.height, 4);
      } else {
        ctx.rect(this.x, this.y, this.width, this.height);
      }
      ctx.fill();
      
      // Draw Inner Mossy log heartwood (greenish-brown timber gradient)
      const grad = ctx.createLinearGradient(this.x + 2, this.y, this.x + this.width - 2, this.y);
      grad.addColorStop(0, '#5c3d24');
      grad.addColorStop(0.5, '#785030');
      grad.addColorStop(1, '#5c3d24');
      ctx.fillStyle = grad;
      ctx.beginPath();
      if (ctx.roundRect) {
        ctx.roundRect(this.x + 2, this.y + 4, this.width - 4, this.height - 8, 2);
      } else {
        ctx.rect(this.x + 2, this.y + 4, this.width - 4, this.height - 8);
      }
      ctx.fill();

      // Draw Tree Growth Rings (concentric wood rings) inside the log
      ctx.strokeStyle = 'rgba(74, 46, 24, 0.3)';
      ctx.lineWidth = 1;
      for (let offset = 8; offset < this.height - 8; offset += 16) {
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(this.x + this.width / 2, this.y + offset, this.width * 0.4, 4, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Draw beautiful green moss covering P1's tree log
      ctx.shadowBlur = 0;
      ctx.fillStyle = COLOR_MOSS;
      // Top moss cluster
      ctx.beginPath();
      ctx.arc(this.x + 4, this.y + 8, 4, 0, Math.PI * 2);
      ctx.arc(this.x + this.width - 4, this.y + 11, 3, 0, Math.PI * 2);
      ctx.fill();
      // Bottom moss cluster
      ctx.beginPath();
      ctx.arc(this.x + 3, this.y + this.height - 10, 3.5, 0, Math.PI * 2);
      ctx.arc(this.x + this.width - 3, this.y + this.height - 13, 3.5, 0, Math.PI * 2);
      ctx.fill();
      // Mid moss cluster
      ctx.beginPath();
      ctx.arc(this.x + 2, this.y + this.height / 2, 4, 0, Math.PI * 2);
      ctx.fill();
      
    } else {
      ctx.shadowColor = 'rgba(230, 126, 34, 0.3)'; // Maple orange aura
      
      // Draw Maple tree trunk outer block (dark cedar bark)
      ctx.fillStyle = '#3a1f04'; 
      ctx.beginPath();
      if (ctx.roundRect) {
        ctx.roundRect(this.x, this.y, this.width, this.height, 4);
      } else {
        ctx.rect(this.x, this.y, this.width, this.height);
      }
      ctx.fill();
      
      // Draw Cedar/Maple heartwood (warm reddish amber gradient)
      const grad = ctx.createLinearGradient(this.x + 2, this.y, this.x + this.width - 2, this.y);
      grad.addColorStop(0, '#8a4f22');
      grad.addColorStop(0.5, '#ad622a');
      grad.addColorStop(1, '#8a4f22');
      ctx.fillStyle = grad;
      ctx.beginPath();
      if (ctx.roundRect) {
        ctx.roundRect(this.x + 2, this.y + 4, this.width - 4, this.height - 8, 2);
      } else {
        ctx.rect(this.x + 2, this.y + 4, this.width - 4, this.height - 8);
      }
      ctx.fill();

      // Draw vertical cedar wood grain waves
      ctx.strokeStyle = 'rgba(58, 31, 4, 0.35)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      // Left vertical wave
      ctx.moveTo(this.x + 4, this.y + 6);
      ctx.quadraticCurveTo(this.x + 2, this.y + this.height / 2, this.x + 4, this.y + this.height - 6);
      // Right vertical wave
      ctx.moveTo(this.x + this.width - 4, this.y + 8);
      ctx.quadraticCurveTo(this.x + this.width - 2, this.y + this.height / 2, this.x + this.width - 4, this.y + this.height - 8);
      ctx.stroke();

      // Draw wood "knot" detail inside Player 2's tree log
      ctx.fillStyle = '#3a1f04';
      ctx.beginPath();
      ctx.ellipse(this.x + this.width / 2, this.y + this.height / 3, 3, 5, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(58, 31, 4, 0.7)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(this.x + this.width / 2, this.y + this.height / 3, 5, 8, 0.2, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }
}

class Ball {
  constructor() {
    this.radius = 8;
    this.x = CANVAS_WIDTH / 2;
    this.y = CANVAS_HEIGHT / 2;
    this.vx = 0;
    this.vy = 0;
    this.baseSpeed = 400;
    this.currentSpeed = 400;
    this.maxSpeedPreset = 800;
    
    // Trail history (last 12 coordinates)
    this.history = [];
    this.maxHistory = 12;
  }

  reset(servingToPlayer1 = true) {
    this.x = CANVAS_WIDTH / 2;
    this.y = CANVAS_HEIGHT / 2;
    
    const presets = LEVEL_SPEEDS[state.currentLevel];
    this.baseSpeed = presets.baseBallSpeed;
    this.currentSpeed = this.baseSpeed + (state.p1Score + state.p2Score) * 12;
    this.maxSpeedPreset = presets.maxBallSpeed;
    this.history = [];

    const angleRange = Math.PI / 6; 
    const angle = (Math.random() - 0.5) * angleRange;
    const direction = servingToPlayer1 ? -1 : 1;

    this.vx = direction * this.currentSpeed * Math.cos(angle);
    this.vy = this.currentSpeed * Math.sin(angle);
    
    updateSpeedHUD();
  }

  increaseSpeed(factor) {
    this.currentSpeed = Math.min(this.currentSpeed * factor, this.maxSpeedPreset);
    
    const currentSpeedMagnitude = Math.hypot(this.vx, this.vy);
    if (currentSpeedMagnitude > 0) {
      this.vx = (this.vx / currentSpeedMagnitude) * this.currentSpeed;
      this.vy = (this.vy / currentSpeedMagnitude) * this.currentSpeed;
    }
    
    const relativeMult = this.currentSpeed / LEVEL_SPEEDS[state.startLevel].baseBallSpeed;
    if (relativeMult > state.maxSpeedReached) {
      state.maxSpeedReached = relativeMult;
    }

    updateSpeedHUD();
  }

  update(dt) {
    this.history.push({ x: this.x, y: this.y });
    if (this.history.length > this.maxHistory) {
      this.history.shift();
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;
  }

  draw(ctx) {
    ctx.save();

    // 1. Draw organic foliage leaf trails behind traveling apple
    for (let i = 0; i < this.history.length; i++) {
      const pos = this.history[i];
      const opacity = (i + 1) / this.history.length * 0.25;
      const sizeScale = (i + 1) / this.history.length;
      
      // Beautiful little leaf silhouettes that rotate dynamically
      ctx.fillStyle = `rgba(39, 174, 96, ${opacity})`; 
      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.rotate((i * 15) * Math.PI / 180); // Alternate spin
      ctx.beginPath();
      ctx.ellipse(0, 0, this.radius * 0.65 * sizeScale, this.radius * 0.35 * sizeScale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 2. Draw Realistic Red Apple Vector (with stem, leaf, lobes, and shiny highlight)
    const x = this.x;
    const y = this.y;
    const r = this.radius + 1.5; // Scale slightly larger so the visual leaf details pop!

    ctx.shadowColor = 'rgba(210, 35, 35, 0.3)';
    ctx.shadowBlur = 8;
    
    // Apple lobes (left and right overlapping circles for indentation)
    ctx.fillStyle = '#d22323'; // Rich Apple Red
    
    ctx.beginPath();
    ctx.arc(x - r * 0.22, y, r * 0.82, 0, Math.PI * 2); // Left lobe
    ctx.fill();
    
    ctx.beginPath();
    ctx.arc(x + r * 0.22, y, r * 0.82, 0, Math.PI * 2); // Right lobe
    ctx.fill();
    
    // Bottom indentation blending circle
    ctx.beginPath();
    ctx.arc(x, y + r * 0.15, r * 0.72, 0, Math.PI * 2);
    ctx.fill();

    // Draw Stem (Dark Wood Brown)
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#543013'; 
    ctx.lineWidth = 2.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y - r * 0.55);
    ctx.quadraticCurveTo(x + r * 0.25, y - r * 1.0, x + r * 0.4, y - r * 1.05);
    ctx.stroke();

    // Draw Green Apple Leaf
    ctx.fillStyle = '#27ae60'; 
    ctx.beginPath();
    ctx.moveTo(x + r * 0.2, y - r * 0.85);
    ctx.quadraticCurveTo(x + r * 0.5, y - r * 1.2, x + r * 0.75, y - r * 0.9);
    ctx.quadraticCurveTo(x + r * 0.45, y - r * 0.65, x + r * 0.2, y - r * 0.85);
    ctx.fill();

    // Draw Sunlight Glossy Glint
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.beginPath();
    ctx.arc(x - r * 0.3, y - r * 0.28, r * 0.24, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

// -----------------------------------------------------------------------------
// FIREFLY PARTICLES (Drifts gracefully upwards with environmental drag)
// -----------------------------------------------------------------------------
class Firefly {
  constructor(x, y, color) {
    this.x = x;
    this.y = y;
    this.size = Math.random() * 4 + 2.5;
    this.color = color;
    
    // Gentle launch vectors
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 80 + 30;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed - 20; // Bias upwards
    
    this.life = 1.0;
    this.decay = Math.random() * 0.8 + 0.5; // Fireflies burn longer and softer
    this.seed = Math.random() * 100; // Floating wave seed
  }

  update(dt) {
    // 1. Apply upward draft drift (natural thermal convection in a forest canopy)
    this.vy -= 45 * dt;
    
    // 2. Horizontal gentle wind sway (sine wave)
    this.vx += Math.sin(this.seed + this.life * 6) * 15 * dt;

    // Apply motion
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    
    // Friction
    this.vx *= 0.94;
    this.vy *= 0.94;

    this.life -= dt * this.decay;
  }

  draw(ctx) {
    if (this.life <= 0) return;
    ctx.save();
    
    // Golden amber soft firefly glow
    ctx.globalAlpha = this.life;
    ctx.shadowColor = this.color;
    ctx.shadowBlur = 8;
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.restore();
  }
}

let particles = [];

function spawnFireflyParticles(x, y, color, count = 10) {
  for (let i = 0; i < count; i++) {
    particles.push(new Firefly(x, y, color));
  }
}

// -----------------------------------------------------------------------------
// 5. INPUT REGISTRATION
// -----------------------------------------------------------------------------
const keysPressed = {};

window.addEventListener('keydown', (e) => {
  keysPressed[e.key] = true;
  
  if (state.mode === 'PLAYING' && ['ArrowUp', 'ArrowDown', ' '].includes(e.key)) {
    e.preventDefault();
  }

  if (e.key.toLowerCase() === 'p' || e.key === 'Escape') {
    if (state.mode === 'PLAYING') {
      pauseMatch();
    } else if (state.mode === 'PAUSED') {
      resumeMatch();
    }
  }
});

window.addEventListener('keyup', (e) => {
  keysPressed[e.key] = false;
});

// -----------------------------------------------------------------------------
// 6. SCREEN SHAKE MANAGER
// -----------------------------------------------------------------------------
function triggerScreenShake(intensity, durationFrames) {
  state.shakeIntensity = intensity;
  state.shakeDuration = durationFrames;
  state.shakeTimer = durationFrames;
}

function applyScreenShakeEffect() {
  const container = document.getElementById('canvas-shake-wrapper');
  if (!container) return;

  if (state.shakeTimer > 0) {
    const dx = (Math.random() - 0.5) * state.shakeIntensity;
    const dy = (Math.random() - 0.5) * state.shakeIntensity;
    container.style.transform = `translate(${dx}px, ${dy}px)`;
    state.shakeTimer--;
  } else {
    container.style.transform = 'translate(0px, 0px)';
  }
}

// -----------------------------------------------------------------------------
// 7. LEVEL UP & SPEED SCALING LOGIC
// -----------------------------------------------------------------------------
function checkRallyProgress() {
  state.rallyCount++;
  document.getElementById('rally-count').innerText = state.rallyCount;

  if (state.rallyCount > state.maxRally) {
    state.maxRally = state.rallyCount;
  }

  // Growth Advancement: Every 3 paddle returns, growth stages step up
  if (state.rallyCount > 0 && state.rallyCount % 3 === 0) {
    if (state.currentLevel < 5) {
      state.currentLevel++;
      sounds.playLevelUp();
      
      document.getElementById('hud-level-val').innerText = state.currentLevel;
      
      const levelPresets = LEVEL_SPEEDS[state.currentLevel];
      p1.setSize(levelPresets.p1Height);
      p2.setSize(levelPresets.p2Height);

      flashGrowthBanner();
    }
    
    // Scale ball speed by 10%
    ball.increaseSpeed(1.10);
  } else {
    // Normal return scaling: increases speed by 4% per bounce
    ball.increaseSpeed(1.04);
  }
}

function flashGrowthBanner() {
  const banner = document.getElementById('speed-up-banner');
  banner.classList.remove('hidden');
  banner.classList.add('flash-animate');

  setTimeout(() => {
    banner.classList.remove('flash-animate');
    banner.classList.add('hidden');
  }, 1000);
}

function updateSpeedHUD() {
  const basePreset = LEVEL_SPEEDS[state.startLevel].baseBallSpeed;
  const currentRatio = ball.currentSpeed / basePreset;
  state.currentSpeedVal = currentRatio;
  document.getElementById('hud-speed-val').innerText = `${currentRatio.toFixed(1)}x`;
}

// -----------------------------------------------------------------------------
// 8. GAME LOOP & PHYSICS PROCESSOR
// -----------------------------------------------------------------------------
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

const p1 = new Paddle(20, 'left');
const p2 = new Paddle(CANVAS_WIDTH - 34, 'right');
const ball = new Ball();

let lastTime = 0;

function gameLoop(time) {
  if (lastTime === 0) lastTime = time;
  const dt = Math.min((time - lastTime) / 1000, 0.1); 
  lastTime = time;

  if (state.mode === 'PLAYING') {
    update(dt);
  }

  render();
  applyScreenShakeEffect();

  requestAnimationFrame(gameLoop);
}

function update(dt) {
  const p1Up = keysPressed['w'] || keysPressed['W'];
  const p1Down = keysPressed['s'] || keysPressed['S'];
  const p2Up = keysPressed['ArrowUp'];
  const p2Down = keysPressed['ArrowDown'];

  p1.update(dt, p1Up, p1Down);
  p2.update(dt, p2Up, p2Down);

  ball.update(dt);

  // Update Firefly particles list
  for (let i = particles.length - 1; i >= 0; i--) {
    particles[i].update(dt);
    if (particles[i].life <= 0) {
      particles.splice(i, 1);
    }
  }

  // Wall boundaries collisions (misty bounds margins at 15px)
  const topWall = 15;
  const bottomWall = CANVAS_HEIGHT - 15;

  if (ball.y - ball.radius < topWall) {
    ball.y = topWall + ball.radius;
    ball.vy *= -1;
    sounds.playWallBounce();
    spawnFireflyParticles(ball.x, topWall, COLOR_GOLD, 5);
    triggerScreenShake(2, 6);
  } else if (ball.y + ball.radius > bottomWall) {
    ball.y = bottomWall - ball.radius;
    ball.vy *= -1;
    sounds.playWallBounce();
    spawnFireflyParticles(ball.x, bottomWall, COLOR_GOLD, 5);
    triggerScreenShake(2, 6);
  }

  // Paddle Collisions
  
  // Player 1 (Moss) Collision Check
  if (ball.vx < 0) {
    if (
      ball.x - ball.radius <= p1.x + p1.width &&
      ball.x + ball.radius >= p1.x &&
      ball.y + ball.radius >= p1.y &&
      ball.y - ball.radius <= p1.y + p1.height
    ) {
      ball.x = p1.x + p1.width + ball.radius;

      const relativeIntersectY = (p1.y + p1.height / 2) - ball.y;
      const normalizedIntersectY = relativeIntersectY / (p1.height / 2);
      const bounceAngle = normalizedIntersectY * (Math.PI * 55 / 180);

      ball.vx = ball.currentSpeed * Math.cos(bounceAngle);
      ball.vy = -ball.currentSpeed * Math.sin(bounceAngle) + (p1.vy * 0.15);

      sounds.playPaddleHit(true);
      // Spawn golden fireflies upon moss wood hit
      spawnFireflyParticles(ball.x - ball.radius, ball.y, COLOR_GOLD, 12);
      triggerScreenShake(3, 8);
      checkRallyProgress();
    }
  } 
  
  // Player 2 (Maple) Collision Check
  else if (ball.vx > 0) {
    if (
      ball.x + ball.radius >= p2.x &&
      ball.x - ball.radius <= p2.x + p2.width &&
      ball.y + ball.radius >= p2.y &&
      ball.y - ball.radius <= p2.y + p2.height
    ) {
      ball.x = p2.x - ball.radius;

      const relativeIntersectY = (p2.y + p2.height / 2) - ball.y;
      const normalizedIntersectY = relativeIntersectY / (p2.height / 2);
      const bounceAngle = normalizedIntersectY * (Math.PI * 55 / 180);

      ball.vx = -ball.currentSpeed * Math.cos(bounceAngle);
      ball.vy = -ball.currentSpeed * Math.sin(bounceAngle) + (p2.vy * 0.15);

      sounds.playPaddleHit(false);
      // Spawn golden fireflies upon maple redwood hit
      spawnFireflyParticles(ball.x + ball.radius, ball.y, COLOR_GOLD, 12);
      triggerScreenShake(3, 8);
      checkRallyProgress();
    }
  }

  // Scores
  if (ball.x - ball.radius < 0) {
    // Player 2 Scores!
    state.p2Score++;
    sounds.playScore(false);
    triggerScreenShake(10, 18);
    // Heavy blast of fireflies upon goal
    spawnFireflyParticles(30, ball.y, COLOR_MAPLE, 22);
    document.getElementById('p2-score').innerText = state.p2Score;
    
    if (state.p2Score >= state.winScore) {
      endMatch(false);
    } else {
      handlePostScore(false);
    }
  } else if (ball.x + ball.radius > CANVAS_WIDTH) {
    // Player 1 Scores!
    state.p1Score++;
    sounds.playScore(true);
    triggerScreenShake(10, 18);
    spawnFireflyParticles(CANVAS_WIDTH - 30, ball.y, COLOR_MOSS, 22);
    document.getElementById('p1-score').innerText = state.p1Score;

    if (state.p1Score >= state.winScore) {
      endMatch(true);
    } else {
      handlePostScore(true);
    }
  }
}

function handlePostScore(p1Scored) {
  state.rallyCount = 0;
  document.getElementById('rally-count').innerText = 0;
  state.currentLevel = state.startLevel;
  document.getElementById('hud-level-val').innerText = state.currentLevel;
  p1.setSize(LEVEL_SPEEDS[state.currentLevel].p1Height);
  p2.setSize(LEVEL_SPEEDS[state.currentLevel].p2Height);

  // Check if either player reached exactly score 5
  const isScoreFive = (p1Scored && state.p1Score === 5) || (!p1Scored && state.p2Score === 5);

  if (isScoreFive) {
    triggerBalloonCelebration(p1Scored);
  } else {
    ball.reset(!p1Scored); // normal serve to opposing player
  }
}

function triggerBalloonCelebration(p1Scored) {
  // 1. Freeze the ball in the center to focus attention on the balloon pop
  ball.x = CANVAS_WIDTH / 2;
  ball.y = CANVAS_HEIGHT / 2;
  ball.vx = 0;
  ball.vy = 0;
  ball.history = [];

  // 2. Spawn the balloon HTML structure inside #balloon-layer
  const layer = document.getElementById('balloon-layer');
  if (!layer) return;

  const container = document.createElement('div');
  container.className = `balloon-container ${p1Scored ? 'p1-balloon' : 'p2-balloon'}`;
  
  // Custom positioning: spawn it on the side of the scoring player
  container.style.left = p1Scored ? '30%' : '70%';

  container.innerHTML = `
    <div class="balloon">
      <span class="balloon-number">5</span>
      <div class="balloon-knot"></div>
    </div>
    <div class="balloon-string"></div>
  `;

  layer.appendChild(container);

  // 3. POP EVENT: timed to trigger exactly when the CSS swell keyframe completes (1.4s)
  setTimeout(() => {
    // Play satisfying synthetic audio pop
    sounds.playBalloonPop();

    // Spawn organic visual effects: Y is aligned to center of balloon hover (approx 165px from top)
    const popX = p1Scored ? CANVAS_WIDTH * 0.3 : CANVAS_WIDTH * 0.7;
    const popY = 165;

    // Shower the canvas with a huge blast of slow-drifting fireflies
    spawnFireflyParticles(popX, popY, p1Scored ? COLOR_MOSS : COLOR_MAPLE, 45);

    // Create and append pop ring element to trigger the CSS expanding ring animation
    const ring = document.createElement('div');
    ring.className = 'pop-ring';
    container.appendChild(ring);

    // High intensity screen shake to emphasize physical pop impact
    triggerScreenShake(12, 22);
  }, 1400);

  // 4. RESUMPTION EVENT: timed to cleanly clear elements and resume play (1.8s)
  setTimeout(() => {
    // Remove balloon overlays from the DOM
    container.remove();

    // Resume the game, serving the ball to the opponent
    ball.reset(!p1Scored);
  }, 1800);
}

function render() {
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // 1. Draw Earthy Glade Borders
  ctx.strokeStyle = 'rgba(46, 204, 113, 0.08)';
  ctx.lineWidth = 1;

  // Bounding boundaries filling
  ctx.fillStyle = 'rgba(46, 204, 113, 0.015)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, 15);
  ctx.fillRect(0, CANVAS_HEIGHT - 15, CANVAS_WIDTH, 15);
  
  ctx.fillStyle = 'rgba(46, 204, 113, 0.08)';
  ctx.fillRect(0, 14, CANVAS_WIDTH, 1);
  ctx.fillRect(0, CANVAS_HEIGHT - 15, CANVAS_WIDTH, 1);

  // 2. Dash Creeping Vine Centerline (Highly artistic leafy branch mesh)
  ctx.save();
  ctx.strokeStyle = 'rgba(46, 204, 113, 0.06)';
  ctx.lineWidth = 2;
  ctx.setLineDash([15, 15]);
  ctx.beginPath();
  ctx.moveTo(CANVAS_WIDTH / 2, 15);
  ctx.lineTo(CANVAS_WIDTH / 2, CANVAS_HEIGHT - 15);
  ctx.stroke();
  
  // Draw tiny decorative leaf buds branching along the center lane
  ctx.restore();
  ctx.save();
  ctx.fillStyle = 'rgba(46, 204, 113, 0.08)';
  for (let y = 30; y < CANVAS_HEIGHT - 30; y += 30) {
    ctx.beginPath();
    ctx.arc(CANVAS_WIDTH / 2 - 5, y, 3, 0, Math.PI * 2); // Left bud
    ctx.arc(CANVAS_WIDTH / 2 + 5, y + 5, 3, 0, Math.PI * 2); // Right bud
    ctx.fill();
  }
  ctx.restore();

  // 3. Draw Entities
  p1.draw(ctx);
  p2.draw(ctx);
  
  if (state.mode === 'PLAYING' || state.mode === 'PAUSED') {
    ball.draw(ctx);
  }

  // 4. Draw floating fireflies
  for (let i = 0; i < particles.length; i++) {
    particles[i].draw(ctx);
  }
}

// -----------------------------------------------------------------------------
// 9. OVERLAY SCREENS & SYSTEM TRANSITIONS
// -----------------------------------------------------------------------------

const levelBtns = document.querySelectorAll('.level-btn');
levelBtns.forEach(btn => {
  btn.addEventListener('click', (e) => {
    sounds.init();

    levelBtns.forEach(b => b.classList.remove('active'));
    
    const target = e.currentTarget;
    target.classList.add('active');
    
    state.startLevel = parseInt(target.getAttribute('data-level'), 10);
  });
});

// START MATCH
document.getElementById('start-match-btn').addEventListener('click', () => {
  sounds.init();
  startNewMatch();
});

// PAUSE GAMEPLAY
document.getElementById('pause-btn').addEventListener('click', () => {
  if (state.mode === 'PLAYING') {
    pauseMatch();
  }
});

// RESUME ACTIONS
document.getElementById('resume-btn').addEventListener('click', resumeMatch);
document.getElementById('restart-btn').addEventListener('click', restartMatch);
document.getElementById('quit-btn').addEventListener('click', quitToMenu);

// REMATCH ACTIONS
document.getElementById('rematch-btn').addEventListener('click', startNewMatch);

// MUTE SWITCH
const muteBtn = document.getElementById('mute-btn');
muteBtn.addEventListener('click', () => {
  const isMuted = sounds.toggleMute();
  if (isMuted) {
    muteBtn.classList.add('sound-muted');
  } else {
    muteBtn.classList.remove('sound-muted');
  }
});

function startNewMatch() {
  state.reset();
  
  const levelPresets = LEVEL_SPEEDS[state.currentLevel];
  p1.setSize(levelPresets.p1Height);
  p2.setSize(levelPresets.p2Height);

  document.getElementById('p1-score').innerText = 0;
  document.getElementById('p2-score').innerText = 0;
  document.getElementById('rally-count').innerText = 0;
  document.getElementById('hud-level-val').innerText = state.currentLevel;

  document.getElementById('start-menu').classList.remove('active');
  document.getElementById('start-menu').classList.add('hidden');
  document.getElementById('game-over-menu').classList.add('hidden');
  document.getElementById('pause-menu').classList.add('hidden');
  
  ball.reset(Math.random() < 0.5);

  state.mode = 'PLAYING';
  lastTime = 0;
}

function pauseMatch() {
  if (state.mode !== 'PLAYING') return;
  state.mode = 'PAUSED';
  document.getElementById('pause-menu').classList.remove('hidden');
}

function resumeMatch() {
  if (state.mode !== 'PAUSED') return;
  state.mode = 'PLAYING';
  document.getElementById('pause-menu').classList.add('hidden');
  lastTime = 0;
}

function restartMatch() {
  document.getElementById('pause-menu').classList.add('hidden');
  startNewMatch();
}

function quitToMenu() {
  state.mode = 'MENU';
  document.getElementById('pause-menu').classList.add('hidden');
  document.getElementById('start-menu').classList.remove('hidden');
  document.getElementById('start-menu').classList.add('active');
  particles = [];
}

function endMatch(player1Won) {
  state.mode = 'GAMEOVER';
  sounds.playVictory(player1Won);

  const gameOverMenu = document.getElementById('game-over-menu');
  gameOverMenu.classList.remove('hidden');

  const declNode = document.getElementById('winner-declaration');
  if (player1Won) {
    declNode.innerText = "FOREST MOSS WINS";
    gameOverMenu.classList.remove('p2-won');
    gameOverMenu.classList.add('p1-won');
  } else {
    declNode.innerText = "AUTUMN MAPLE WINS";
    gameOverMenu.classList.remove('p1-won');
    gameOverMenu.classList.add('p2-won');
  }

  document.getElementById('stat-score').innerText = `${state.p1Score} - ${state.p2Score}`;
  document.getElementById('stat-max-rally').innerText = `${state.maxRally} HITS`;
  document.getElementById('stat-max-speed').innerText = `${state.maxSpeedReached.toFixed(1)}x`;

  particles = [];
}

// -----------------------------------------------------------------------------
// 10. SYSTEM INITIALIZATION
// -----------------------------------------------------------------------------
requestAnimationFrame(gameLoop);
console.log("FOREST PONG: Glade Engine online.");
