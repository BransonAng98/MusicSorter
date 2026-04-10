// ============================================
// SHAPE PLAYGROUND - Extracted from MiniHelper
// Self-contained scene with walking, interactive shapes
// ============================================

window.Game = {};

// ============================================
// SECTION 1: CONFIG & DATA
// ============================================

(function() {
    var ShapeState = {
        SPAWNING: 'spawning',
        HOPPING: 'hopping',
        DANCING: 'dancing',
        WALKING: 'walking',
        IDLE: 'idle',
        DROWSY: 'drowsy',
        SLEEPING: 'sleeping',
        STRETCHING: 'stretching',
        PUSHED: 'pushed',
        DRAGGING: 'dragging',
        INTERACTING: 'interacting'
    };

    var MAX_SHAPES = 20;
    var VFX_ENABLED = true;
    var VFX_COOLDOWN = 150;
    var TRAIL_SPAWN_INTERVAL = 60;
    var BOUNDARY_PADDING = 25;

    Game.Config = {
        get ShapeState() { return ShapeState; },
        get MAX_SHAPES() { return MAX_SHAPES; },
        get VFX_ENABLED() { return VFX_ENABLED; },
        get VFX_COOLDOWN() { return VFX_COOLDOWN; },
        get TRAIL_SPAWN_INTERVAL() { return TRAIL_SPAWN_INTERVAL; },
        get BOUNDARY_PADDING() { return BOUNDARY_PADDING; }
    };
})();

// Settings
(function() {
    Game.Settings = {
        shapes: {
            size: 25,
            minSpeed: 0.08,
            maxSpeedBonus: 0.12,
            collisionDistance: 20,
            pushDistance: 80,
            pushDuration: 1.2,
            hopDuration: 400,
            hopHeight: 12,
            hopTilt: 10,
            idleMinDuration: 1,
            idleMaxDuration: 2,
            idleTiltAmount: 8,
            idleTiltSpeed: 2,
            squishAmount: 0.15,
            squishSpeed: 8,
            drowsyDelay: 18,
            sleepDelay: 28,
            sleepChance: 0.18,
            sleepWakeMin: 4,
            sleepWakeMax: 7,
            danceChance: 0.72,
            danceDuration: 1400,
            danceCooldownMin: 2.5,
            danceCooldownMax: 5,
            stretchDuration: 650,
            wakeRadius: 140
        },
        vfx: {
            particleCount: 8,
            sparkleCount: 5,
            collisionLines: 6,
            ringDuration: 600,
            particleDuration: 400,
            sparkleDuration: 800
        },
        drag: {
            scaleOnDrag: 1.8,
            pushOnDropDistance: 60,
            squishMaxAmount: 0.25,
            squishSmoothing: 0.15,
            velocityScale: 0.02
        },
        interaction: {
            detectionDistance: 100,
            interactionChance: 0.02,
            checkInterval: 250,
            approachDistance: 15,
            walkSpeed: 1.5,
            talkDuration: 3000
        }
    };
})();

// Shape types data
(function() {
    Game.ShapeTypes = [
        { name: 'circle',   color: '#e05a4d' },
        { name: 'triangle', color: '#e8a830' },
        { name: 'square',   color: '#2eb8a6' },
        { name: 'flower',   color: '#4a90d8' },
        { name: 'star',     color: '#FF69B4' }
    ];
})();

// ============================================
// SECTION 2: AUDIO
// ============================================

function _vary(freq, amount) {
    if (amount === undefined) amount = 0.2;
    return freq * (1 + (Math.random() - 0.5) * amount);
}

function _createOsc(ctx, destination, type, freq, startTime, duration, volume) {
    if (volume === undefined) volume = 0.3;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    osc.connect(gain);
    gain.connect(destination);
    gain.gain.setValueAtTime(0, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
    osc.start(startTime);
    osc.stop(startTime + duration);
    return { osc: osc, gain: gain };
}

window.SoundGenerator = {
    creatureSpawn: function(ctx, destination, options) {
        options = options || {};
        var now = ctx.currentTime;
        var volume = options.volume != null ? options.volume : 0.22;
        var pitch = options.pitch != null ? options.pitch : 1.0;
        var baseFreq = 380 * pitch;
        var osc1 = ctx.createOscillator();
        var gain1 = ctx.createGain();
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(_vary(baseFreq * 1.4, 0.15), now);
        osc1.frequency.linearRampToValueAtTime(_vary(baseFreq * 0.85, 0.1), now + 0.04);
        osc1.frequency.linearRampToValueAtTime(_vary(baseFreq * 1.1, 0.1), now + 0.1);
        osc1.connect(gain1); gain1.connect(destination);
        gain1.gain.setValueAtTime(0, now);
        gain1.gain.linearRampToValueAtTime(volume, now + 0.015);
        gain1.gain.linearRampToValueAtTime(volume * 0.7, now + 0.05);
        gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        osc1.start(now); osc1.stop(now + 0.16);
        var osc2 = ctx.createOscillator();
        var gain2 = ctx.createGain();
        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(_vary(baseFreq * 2.2, 0.2), now);
        osc2.frequency.linearRampToValueAtTime(_vary(baseFreq * 1.8, 0.15), now + 0.05);
        osc2.connect(gain2); gain2.connect(destination);
        gain2.gain.setValueAtTime(0, now);
        gain2.gain.linearRampToValueAtTime(volume * 0.25, now + 0.01);
        gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc2.start(now); osc2.stop(now + 0.1);
    },
    creaturePickup: function(ctx, destination, options) {
        options = options || {};
        var now = ctx.currentTime;
        var volume = options.volume != null ? options.volume : 0.25;
        var pitch = options.pitch != null ? options.pitch : 1.0;
        var baseFreq = 400 * pitch;
        var osc1 = ctx.createOscillator();
        var gain1 = ctx.createGain();
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(_vary(baseFreq, 0.15), now);
        osc1.frequency.linearRampToValueAtTime(_vary(baseFreq * 1.8, 0.1), now + 0.08);
        osc1.frequency.linearRampToValueAtTime(_vary(baseFreq * 1.5, 0.1), now + 0.15);
        osc1.connect(gain1); gain1.connect(destination);
        gain1.gain.setValueAtTime(0, now);
        gain1.gain.linearRampToValueAtTime(volume, now + 0.02);
        gain1.gain.linearRampToValueAtTime(volume * 0.7, now + 0.08);
        gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc1.start(now); osc1.stop(now + 0.2);
        var osc2 = ctx.createOscillator();
        var gain2 = ctx.createGain();
        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(_vary(baseFreq * 2, 0.2), now);
        osc2.frequency.linearRampToValueAtTime(_vary(baseFreq * 3.2, 0.15), now + 0.06);
        osc2.connect(gain2); gain2.connect(destination);
        gain2.gain.setValueAtTime(0, now);
        gain2.gain.linearRampToValueAtTime(volume * 0.3, now + 0.02);
        gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        osc2.start(now); osc2.stop(now + 0.12);
    },
    shapeDrop: function(ctx, destination, options) {
        options = options || {};
        var now = ctx.currentTime;
        var duration = 0.15;
        var volume = options.volume != null ? options.volume : 0.3;
        var freq = _vary(150, 0.2);
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.3, now + duration);
        osc.connect(gain); gain.connect(destination);
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(volume, now + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
        osc.start(now); osc.stop(now + duration);
    },
    shapeCollision: function(ctx, destination, options) {
        options = options || {};
        var now = ctx.currentTime;
        var duration = 0.08;
        var volume = options.volume != null ? options.volume : 0.15;
        var freq = _vary(300, 0.3);
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.6, now + duration);
        osc.connect(gain); gain.connect(destination);
        gain.gain.setValueAtTime(volume, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
        osc.start(now); osc.stop(now + duration);
    },
    shapePushed: function(ctx, destination, options) {
        options = options || {};
        var now = ctx.currentTime;
        var duration = 0.12;
        var volume = options.volume != null ? options.volume : 0.18;
        var startFreq = _vary(280, 0.2);
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(startFreq, now);
        osc.frequency.exponentialRampToValueAtTime(startFreq * 0.3, now + duration);
        osc.connect(gain); gain.connect(destination);
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(volume, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
        osc.start(now); osc.stop(now + duration);
    },
    shapeHappy: function(ctx, destination, options) {
        options = options || {};
        var now = ctx.currentTime;
        var volume = options.volume != null ? options.volume : 0.15;
        var notes = [523, 659, 784];
        for (var i = 0; i < notes.length; i++) {
            _createOsc(ctx, destination, 'sine', _vary(notes[i], 0.05), now + i * 0.05, 0.1, volume);
        }
    },
    tileNote: function(ctx, destination, options) {
        options = options || {};
        var now = ctx.currentTime;
        var freq = options.freq || 440;
        var volume = options.volume != null ? options.volume : 0.22;
        _createOsc(ctx, destination, 'triangle', _vary(freq, 0.01), now, 0.16, volume);
        _createOsc(ctx, destination, 'sine', _vary(freq * 2, 0.02), now, 0.1, volume * 0.5);
        _createOsc(ctx, destination, 'square', _vary(freq * 0.5, 0.015), now, 0.12, volume * 0.12);
    },
    clearAll: function(ctx, destination, options) {
        options = options || {};
        var now = ctx.currentTime;
        var duration = 0.35;
        var volume = options.volume != null ? options.volume : 0.25;
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(600, now);
        osc.frequency.exponentialRampToValueAtTime(80, now + duration);
        var filter = ctx.createBiquadFilter();
        filter.type = 'lowpass'; filter.frequency.value = 2000;
        osc.connect(filter); filter.connect(gain); gain.connect(destination);
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(volume, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
        osc.start(now); osc.stop(now + duration);
    },
    buttonClick: function(ctx, destination, options) {
        options = options || {};
        var now = ctx.currentTime;
        var volume = options.volume != null ? options.volume : 0.2;
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        osc.type = 'square'; osc.frequency.value = _vary(1000, 0.1);
        osc.connect(gain); gain.connect(destination);
        gain.gain.setValueAtTime(volume, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
        osc.start(now); osc.stop(now + 0.03);
    }
};

// AudioManager
(function() {
    function AudioManager() {
        this.audioContext = null;
        this.masterGain = null;
        this.muted = false;
        this.volume = 0.5;
        this.initialized = false;
        this.lastPlayTime = new Map();
        this.throttleMs = 50;
        this.loadSettings();
    }
    AudioManager.prototype.init = function() {
        if (this.initialized) return;
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            this.masterGain = this.audioContext.createGain();
            this.masterGain.connect(this.audioContext.destination);
            this.masterGain.gain.value = this.muted ? 0 : this.volume;
            this.initialized = true;
        } catch (e) { console.warn('Web Audio API not supported:', e); }
    };
    AudioManager.prototype.resume = function() {
        if (this.audioContext && this.audioContext.state === 'suspended') this.audioContext.resume();
    };
    AudioManager.prototype.play = function(soundName, options) {
        options = options || {};
        if (!this.initialized || this.muted) return;
        this.resume();
        var now = performance.now();
        var lastTime = this.lastPlayTime.get(soundName) || 0;
        var throttle = options.throttle !== undefined ? options.throttle : this.throttleMs;
        if (now - lastTime < throttle) return;
        this.lastPlayTime.set(soundName, now);
        var generator = window.SoundGenerator && window.SoundGenerator[soundName];
        if (!generator) return;
        generator(this.audioContext, this.masterGain, options);
    };
    AudioManager.prototype.setVolume = function(value) {
        this.volume = Math.max(0, Math.min(1, value));
        if (this.masterGain) this.masterGain.gain.setValueAtTime(this.muted ? 0 : this.volume, this.audioContext.currentTime);
        this.saveSettings();
    };
    AudioManager.prototype.toggleMute = function() {
        this.muted = !this.muted;
        if (this.masterGain) this.masterGain.gain.setValueAtTime(this.muted ? 0 : this.volume, this.audioContext.currentTime);
        this.saveSettings();
        return this.muted;
    };
    AudioManager.prototype.saveSettings = function() {
        try { localStorage.setItem('playgroundAudioSettings', JSON.stringify({ muted: this.muted, volume: this.volume })); } catch (e) {}
    };
    AudioManager.prototype.loadSettings = function() {
        try {
            var saved = localStorage.getItem('playgroundAudioSettings');
            if (saved) { var s = JSON.parse(saved); if (s.muted !== undefined) this.muted = s.muted; if (s.volume !== undefined) this.volume = s.volume; }
        } catch (e) {}
    };
    window.audioManager = new AudioManager();
})();

// ============================================
// SECTION 3: STATE
// ============================================

(function() {
    var spawnedShapes = [];
    var shapeIdCounter = 0;
    var draggedShape = null;
    var draggedShadow = null;
    var dragOffsetX = 0;
    var dragOffsetY = 0;
    var lastCollisionVFX = new Map();
    var lastInteractionCheck = 0;
    var lastTrailSpawn = new Map();

    Game.State = {
        get spawnedShapes() { return spawnedShapes; },
        get shapeIdCounter() { return shapeIdCounter; },
        get draggedShape() { return draggedShape; },
        get draggedShadow() { return draggedShadow; },
        get dragOffsetX() { return dragOffsetX; },
        get dragOffsetY() { return dragOffsetY; },
        get lastCollisionVFX() { return lastCollisionVFX; },
        get lastInteractionCheck() { return lastInteractionCheck; },
        get lastTrailSpawn() { return lastTrailSpawn; },
        spawnArea: null,
        settings: Game.Settings,
        incrementShapeIdCounter: function() { return shapeIdCounter++; },
        setDraggedShape: function(value) { draggedShape = value; },
        setDraggedShadow: function(value) { draggedShadow = value; },
        setDragOffsetX: function(value) { dragOffsetX = value; },
        setDragOffsetY: function(value) { dragOffsetY = value; },
        setLastInteractionCheck: function(value) { lastInteractionCheck = value; },
        reset: function() {
            for (var i = 0; i < spawnedShapes.length; i++) spawnedShapes[i].element.remove();
            spawnedShapes.length = 0;
            draggedShape = null;
            draggedShadow = null;
            lastCollisionVFX.clear();
            lastTrailSpawn.clear();
        }
    };
})();

// ============================================
// SECTION 4: VFX
// ============================================

(function() {
    var shockwavePool = [], POOL_SHOCKWAVES = 5;
    var spawnParticlePool = [], spawnSparklePool = [], POOL_SPAWN_PARTICLES = 20, POOL_SPAWN_SPARKLES = 10;
    var collisionLinePool = [], POOL_COLLISION_LINES = 18;
    var trailParticlePool = [], POOL_TRAIL_PARTICLES = 15;

    function getFromPool(pool, maxSize, className, container) {
        for (var i = 0; i < pool.length; i++) { if (!pool[i]._inUse) { pool[i]._inUse = true; return pool[i]; } }
        if (pool.length < maxSize) { var el = document.createElement('div'); el.className = className; el._inUse = true; container.appendChild(el); pool.push(el); return el; }
        return null;
    }
    function releasePooled(el) {
        el._inUse = false;
        el.style.cssText = 'opacity:0;position:absolute;pointer-events:none;left:-9999px;top:-9999px;';
        if (el._animation) { el._animation.cancel(); el._animation = null; }
    }
    var _userHasInteracted = false;
    function setUserInteracted() { _userHasInteracted = true; }
    function haptic(pattern) { if (_userHasInteracted && navigator.vibrate) navigator.vibrate(pattern); }

    function createDropShockwaveVFX(x, y, color) {
        if (!Game.Config.VFX_ENABLED) return;
        var State = Game.State;
        var pushDistance = State.settings.drag.pushOnDropDistance;
        var ring = getFromPool(shockwavePool, POOL_SHOCKWAVES, 'drop-shockwave', State.spawnArea);
        if (!ring) return;
        var endSize = pushDistance * 2;
        ring.style.cssText = 'position:absolute;pointer-events:none;border-radius:50%;border:3px solid ' + color + ';left:' + x + 'px;top:' + y + 'px;opacity:0;animation:none;';
        ring._animation = ring.animate([
            { width: '10px', height: '10px', opacity: 0.8, transform: 'translate(-50%, -50%)' },
            { width: endSize + 'px', height: endSize + 'px', opacity: 0, transform: 'translate(-50%, -50%)' }
        ], { duration: 400, easing: 'ease-out', fill: 'forwards' });
        ring._animation.onfinish = function() { releasePooled(ring); };
    }

    function showExclamation(patrolData) {
        var existing = patrolData.element.querySelector('.push-exclamation');
        if (existing) existing.remove();
        if (window.audioManager) window.audioManager.play('shapePushed', { throttle: 80 });
        var exclamation = document.createElement('div');
        exclamation.className = 'push-exclamation'; exclamation.textContent = '!';
        patrolData.element.appendChild(exclamation);
        setTimeout(function() { exclamation.remove(); }, 1000);
    }

    function showHappy(patrolData) {
        var existing = patrolData.wrapper.querySelector('.hop-happy');
        if (existing) existing.remove();
        if (window.audioManager) window.audioManager.play('shapeHappy', { throttle: 150 });
        var happy = document.createElement('div');
        happy.className = 'hop-happy'; happy.textContent = '\u266a';
        patrolData.wrapper.appendChild(happy);
        setTimeout(function() { happy.remove(); }, 800);
    }

    function showSpeechBubble(shape1, shape2) {
        var bubbleTexts = ['...', '!', '?', '~'];
        var existing1 = shape1.wrapper.querySelector('.interaction-speech-bubble');
        if (existing1) existing1.remove();
        var bubble1 = document.createElement('div');
        bubble1.className = 'interaction-speech-bubble';
        bubble1.textContent = bubbleTexts[Math.floor(Math.random() * bubbleTexts.length)];
        shape1.wrapper.appendChild(bubble1);
        var existing2 = shape2.wrapper.querySelector('.interaction-speech-bubble');
        if (existing2) existing2.remove();
        var bubble2 = document.createElement('div');
        bubble2.className = 'interaction-speech-bubble';
        bubble2.textContent = bubbleTexts[Math.floor(Math.random() * bubbleTexts.length)];
        shape2.wrapper.appendChild(bubble2);
    }

    function showSinging(shape) {
        var notes = ['♪', '♫', '♬'];
        var existing = shape.wrapper.querySelector('.singing-bubble');
        if (existing) existing.remove();
        var bubble = document.createElement('div');
        bubble.className = 'singing-bubble';
        bubble.textContent = notes[Math.floor(Math.random() * notes.length)];
        shape.wrapper.appendChild(bubble);
        setTimeout(function() {
            if (bubble.parentNode) bubble.remove();
        }, 720);
    }


    function createSpawnVFX(x, y, color) {
        if (!Game.Config.VFX_ENABLED) return;
        var State = Game.State;
        var centerX = x + 12, centerY = y + 12;
        var particleCount = State.settings.vfx.particleCount;
        for (var i = 0; i < particleCount; i++) {
            (function(idx) {
                var particle = getFromPool(spawnParticlePool, POOL_SPAWN_PARTICLES, 'spawn-particle', State.spawnArea);
                if (!particle) return;
                var angle = (idx / particleCount) * Math.PI * 2;
                var distance = 30 + Math.random() * 20;
                var endX = Math.cos(angle) * distance, endY = Math.sin(angle) * distance;
                var dur = State.settings.vfx.particleDuration + Math.random() * 200;
                particle.style.cssText = 'position:absolute;pointer-events:none;background:' + color + ';left:' + centerX + 'px;top:' + centerY + 'px;opacity:0;animation:none;';
                particle._animation = particle.animate([
                    { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
                    { transform: 'translate(calc(-50% + ' + endX + 'px), calc(-50% + ' + endY + 'px)) scale(0)', opacity: 0 }
                ], { duration: dur, easing: 'cubic-bezier(0, 0.5, 0.5, 1)', fill: 'forwards' });
                particle._animation.onfinish = function() { releasePooled(particle); };
            })(i);
        }
        var sparkleCount = State.settings.vfx.sparkleCount;
        for (var j = 0; j < sparkleCount; j++) {
            (function(idx) {
                var sparkle = getFromPool(spawnSparklePool, POOL_SPAWN_SPARKLES, 'spawn-sparkle', State.spawnArea);
                if (!sparkle) return;
                var offsetX = (Math.random() - 0.5) * 40, offsetY = (Math.random() - 0.5) * 40;
                var delay = Math.random() * 200;
                sparkle.style.cssText = 'position:absolute;pointer-events:none;width:3px;height:3px;background:#ffffff;border-radius:50%;left:' + (centerX + offsetX) + 'px;top:' + (centerY + offsetY) + 'px;opacity:0;animation:none;';
                sparkle._animation = sparkle.animate([
                    { transform: 'translate(-50%, -50%) scale(0)', opacity: 1 },
                    { transform: 'translate(-50%, -50%) scale(1)', opacity: 1, offset: 0.5 },
                    { transform: 'translate(-50%, -50%) scale(1.5)', opacity: 0 }
                ], { duration: 600, delay: delay, easing: 'ease-out', fill: 'forwards' });
                sparkle._animation.onfinish = function() { releasePooled(sparkle); };
            })(j);
        }
    }

    function createCollisionVFX(x1, y1, x2, y2, shape1Id, shape2Id) {
        if (!Game.Config.VFX_ENABLED) return;
        var State = Game.State;
        if (shape1Id !== undefined && shape2Id !== undefined) {
            var pairKey = shape1Id < shape2Id ? (shape1Id + '-' + shape2Id) : (shape2Id + '-' + shape1Id);
            var now = performance.now();
            if (State.lastCollisionVFX.get(pairKey) > now - Game.Config.VFX_COOLDOWN) return;
            State.lastCollisionVFX.set(pairKey, now);
        }
        if (window.audioManager) window.audioManager.play('shapeCollision', { throttle: 100 });
        var midX = (x1 + x2) / 2 + 12, midY = (y1 + y2) / 2 + 12;
        var rotations = [0, 60, 120, 180, 240, 300];
        for (var i = 0; i < rotations.length; i++) {
            (function(rotation) {
                var line = getFromPool(collisionLinePool, POOL_COLLISION_LINES, 'collision-line', State.spawnArea);
                if (!line) return;
                line.style.cssText = 'position:absolute;pointer-events:none;width:2px;height:8px;background:#ffffff;border-radius:1px;transform-origin:center center;z-index:1000;left:' + midX + 'px;top:' + midY + 'px;opacity:0;animation:none;';
                line._animation = line.animate([
                    { opacity: 1, transform: 'translate(-50%, -50%) rotate(' + rotation + 'deg) translateY(0)' },
                    { opacity: 0, transform: 'translate(-50%, -50%) rotate(' + rotation + 'deg) translateY(-11px)' }
                ], { duration: 300, easing: 'ease-out', fill: 'forwards' });
                line._animation.onfinish = function() { releasePooled(line); };
            })(rotations[i]);
        }
    }

    function createTrailParticle(patrolData) {
        if (!Game.Config.VFX_ENABLED) return;
        var State = Game.State;
        var now = performance.now();
        var lastSpawn = State.lastTrailSpawn.get(patrolData.id) || 0;
        if (now - lastSpawn < Game.Config.TRAIL_SPAWN_INTERVAL) return;
        State.lastTrailSpawn.set(patrolData.id, now);
        var centerX = patrolData.x + 12, centerY = patrolData.y + 20;
        var particle = getFromPool(trailParticlePool, POOL_TRAIL_PARTICLES, 'trail-particle', State.spawnArea);
        if (!particle) return;
        var size = 7 + Math.random() * 7;
        var offsetX = (Math.random() - 0.5) * 12, offsetY = Math.random() * 4;
        particle.style.cssText = 'position:absolute;pointer-events:none;border-radius:50%;z-index:-1;left:' + (centerX + offsetX) + 'px;top:' + (centerY + offsetY) + 'px;width:' + size + 'px;height:' + size + 'px;background:white;opacity:0;animation:none;';
        particle._animation = particle.animate([
            { transform: 'translate(-50%, -50%) scale(1)', opacity: 0.6 },
            { transform: 'translate(-50%, calc(-50% - 4px)) scale(0.75)', opacity: 0.5, offset: 0.4 },
            { transform: 'translate(-50%, calc(-50% - 8px)) scale(0.3)', opacity: 0 }
        ], { duration: 280, easing: 'ease-out', fill: 'forwards' });
        particle._animation.onfinish = function() { releasePooled(particle); };
    }

    Game.VFX = {
        haptic: haptic,
        setUserInteracted: setUserInteracted,
        createDropShockwaveVFX: createDropShockwaveVFX,
        showExclamation: showExclamation,
        showHappy: showHappy,
        showSpeechBubble: showSpeechBubble,
        showSinging: showSinging,
        createSpawnVFX: createSpawnVFX,
        createCollisionVFX: createCollisionVFX,
        createTrailParticle: createTrailParticle
    };
})();

// ============================================
// SECTION 5: COLLISION & BOUNDARY
// ============================================

(function() {
    var _cachedBoundaryLimits = null;
    var _frameCounter = 0;
    var _boundaryFrameId = -1;

    function invalidateFrameCache() { _frameCounter++; }
    function invalidateLayoutCache() { _cachedBoundaryLimits = null; _boundaryFrameId = -1; }

    function getBoundaryLimits() {
        if (_boundaryFrameId === _frameCounter) return _cachedBoundaryLimits;
        _boundaryFrameId = _frameCounter;
        var padding = Game.Config.BOUNDARY_PADDING;
        var shapeSize = Game.State.settings.shapes.size;
        var spawnArea = Game.State.spawnArea;
        var w = spawnArea ? spawnArea.offsetWidth : window.innerWidth;
        var h = spawnArea ? spawnArea.offsetHeight : window.innerHeight;
        _cachedBoundaryLimits = { minX: padding, minY: padding, maxX: w - padding - shapeSize, maxY: h - padding - shapeSize };
        return _cachedBoundaryLimits;
    }

    function setNewTarget(patrolData) {
        var limits = getBoundaryLimits();
        patrolData.targetX = limits.minX + Math.random() * (limits.maxX - limits.minX);
        patrolData.targetY = limits.minY + Math.random() * (limits.maxY - limits.minY);
    }

    function clampToBoundary(patrolData) {
        var limits = getBoundaryLimits();
        patrolData.x = Math.max(limits.minX, Math.min(limits.maxX, patrolData.x));
        patrolData.y = Math.max(limits.minY, Math.min(limits.maxY, patrolData.y));
    }

    function checkCollision(shape1, shape2, minDistance) {
        minDistance = minDistance || Game.State.settings.shapes.collisionDistance;
        var dx = shape1.x - shape2.x, dy = shape1.y - shape2.y;
        return (dx * dx + dy * dy) < (minDistance * minDistance);
    }

    function setTargetAwayFrom(patrolData, avoidX, avoidY) {
        var limits = getBoundaryLimits();
        var dx = patrolData.x - avoidX, dy = patrolData.y - avoidY;
        var dist = Math.sqrt(dx * dx + dy * dy) || 1;
        patrolData.pushAngle = Math.atan2(dy, dx);
        var awayDist = 80 + Math.random() * 60;
        var targetX = patrolData.x + (dx / dist) * awayDist + (Math.random() - 0.5) * 40;
        var targetY = patrolData.y + (dy / dist) * awayDist + (Math.random() - 0.5) * 40;
        patrolData.targetX = Math.max(limits.minX, Math.min(limits.maxX, targetX));
        patrolData.targetY = Math.max(limits.minY, Math.min(limits.maxY, targetY));
    }

    function pushNearbyShapesFromPoint(x, y, excludeShape) {
        var State = Game.State;
        var VFX = Game.VFX;
        var ShapeState = Game.Config.ShapeState;
        var pushDistance = State.settings.drag.pushOnDropDistance;
        var pushDistanceSquared = pushDistance * pushDistance;
        for (var i = 0; i < State.spawnedShapes.length; i++) {
            var otherShape = State.spawnedShapes[i];
            if (otherShape === excludeShape) continue;
            var dx = otherShape.x - x, dy = otherShape.y - y;
            var distSquared = dx * dx + dy * dy;
            if (distSquared < pushDistanceSquared) {
                var dist = Math.sqrt(distSquared);
                otherShape.pushIntensity = 0.5 + 0.5 * (1 - dist / pushDistance);
                if (otherShape.state === ShapeState.INTERACTING) {
                    Game.Interactions.breakInteraction(otherShape, setNewTarget);
                }
                otherShape.squishLerpInFromX = 1; otherShape.squishLerpInFromY = 1;
                otherShape.squishLerpInStartTime = performance.now() / 1000; otherShape.squishLerpInDuration = 0.15;
                otherShape.state = ShapeState.PUSHED;
                otherShape.stateEndTime = performance.now() / 1000 + State.settings.shapes.pushDuration;
                setTargetAwayFrom(otherShape, x, y);
                VFX.showExclamation(otherShape);
            }
        }
    }

    function pushShapesIntoBoundary() {
        var State = Game.State;
        var ShapeState = Game.Config.ShapeState;
        var limits = getBoundaryLimits();
        for (var i = 0; i < State.spawnedShapes.length; i++) {
            var shape = State.spawnedShapes[i];
            if (shape.state === ShapeState.DRAGGING) continue;
            var needsUpdate = false;
            if (shape.x < limits.minX) { shape.x = limits.minX; needsUpdate = true; }
            else if (shape.x > limits.maxX) { shape.x = limits.maxX; needsUpdate = true; }
            if (shape.y < limits.minY) { shape.y = limits.minY; needsUpdate = true; }
            else if (shape.y > limits.maxY) { shape.y = limits.maxY; needsUpdate = true; }
            if (needsUpdate) {
                shape.element.style.left = Game.Lines.projectX(shape.x) + 'px'; shape.element.style.top = shape.y + 'px';
                shape.targetX = Math.max(limits.minX, Math.min(limits.maxX, shape.targetX));
                shape.targetY = Math.max(limits.minY, Math.min(limits.maxY, shape.targetY));
            }
        }
    }

    Game.Collision = {
        getBoundaryLimits: getBoundaryLimits, setNewTarget: setNewTarget, clampToBoundary: clampToBoundary,
        checkCollision: checkCollision, setTargetAwayFrom: setTargetAwayFrom,
        pushNearbyShapesFromPoint: pushNearbyShapesFromPoint, pushShapesIntoBoundary: pushShapesIntoBoundary,
        invalidateFrameCache: invalidateFrameCache, invalidateLayoutCache: invalidateLayoutCache
    };
})();

// ============================================
// SECTION 6: LEGS
// ============================================

(function() {
    function animateLegs(patrolData, currentTime, shapeState) {
        var ShapeState = Game.Config.ShapeState;
        if (!patrolData.leftLeg || !patrolData.rightLeg) return;
        if (shapeState === ShapeState.DRAGGING) {
            var wiggleSpeed = 25, wiggleAmount = 30;
            var phase = currentTime * wiggleSpeed;
            patrolData.leftLeg.style.transform = 'rotate(' + (Math.sin(phase) * wiggleAmount + Math.sin(phase * 1.7) * 10) + 'deg)';
            patrolData.rightLeg.style.transform = 'rotate(' + (Math.sin(phase + 0.5) * wiggleAmount + Math.cos(phase * 1.3) * 10) + 'deg)';
        } else if (shapeState === ShapeState.PUSHED && patrolData.pushAngle !== undefined) {
            var tiltDir = Math.cos(patrolData.pushAngle), baseTilt = tiltDir * 35;
            var wobble = Math.sin(currentTime * 15) * 5;
            patrolData.leftLeg.style.transform = 'rotate(' + (baseTilt + wobble) + 'deg)';
            patrolData.rightLeg.style.transform = 'rotate(' + (baseTilt - wobble) + 'deg)';
        } else if (shapeState === ShapeState.WALKING) {
            var walkPhase = currentTime * 12 + patrolData.squishPhase;
            patrolData.leftLeg.style.transform = 'translateY(' + (Math.max(0, Math.sin(walkPhase)) * -4) + 'px)';
            patrolData.rightLeg.style.transform = 'translateY(' + (Math.max(0, Math.sin(walkPhase + Math.PI)) * -4) + 'px)';
        } else if (shapeState === ShapeState.HOPPING) {
            var hopPhase = currentTime * 12 + patrolData.squishPhase;
            patrolData.leftLeg.style.transform = 'rotate(' + (Math.sin(hopPhase) * 25) + 'deg)';
            patrolData.rightLeg.style.transform = 'rotate(' + (Math.sin(hopPhase + Math.PI) * 25) + 'deg)';
        } else {
            patrolData.leftLeg.style.transform = 'rotate(0deg)';
            patrolData.rightLeg.style.transform = 'rotate(0deg)';
        }
    }
    Game.Legs = { animateLegs: animateLegs };
})();

// ============================================
// SECTION 7: INTERACTIONS
// ============================================

(function() {
    function canStartInteraction(shape) {
        var ShapeState = Game.Config.ShapeState;
        return shape.state !== ShapeState.SPAWNING &&
               shape.state !== ShapeState.DRAGGING &&
               shape.state !== ShapeState.PUSHED &&
               shape.state !== ShapeState.DANCING &&
               shape.state !== ShapeState.DROWSY &&
               shape.state !== ShapeState.SLEEPING &&
               shape.state !== ShapeState.STRETCHING &&
               shape.state !== ShapeState.INTERACTING;
    }

    function checkForInteractions() {
        var State = Game.State;
        var now = performance.now();
        var interactionSettings = State.settings.interaction;
        if (now - State.lastInteractionCheck < interactionSettings.checkInterval) return;
        State.setLastInteractionCheck(now);
        var detDist = interactionSettings.detectionDistance;
        var detDistSq = detDist * detDist;
        for (var i = 0; i < State.spawnedShapes.length; i++) {
            var shape1 = State.spawnedShapes[i];
            if (!canStartInteraction(shape1)) continue;
            for (var j = i + 1; j < State.spawnedShapes.length; j++) {
                var shape2 = State.spawnedShapes[j];
                if (!canStartInteraction(shape2)) continue;
                var dx = shape1.x - shape2.x, dy = shape1.y - shape2.y;
                if (dx * dx + dy * dy < detDistSq && Math.random() < interactionSettings.interactionChance) {
                    startInteraction(shape1, shape2); return;
                }
            }
        }
    }

    function startInteraction(shape1, shape2) {
        var State = Game.State; var ShapeState = Game.Config.ShapeState;
        shape1.interactionPartner = shape2; shape2.interactionPartner = shape1;
        shape1.state = ShapeState.INTERACTING; shape2.state = ShapeState.INTERACTING;
        shape1.interactionPhase = 'talking'; shape2.interactionPhase = 'talking';
        shape1.talkStartTime = performance.now() / 1000;
        shape2.talkStartTime = performance.now() / 1000;
        if (Game.VFX && Game.VFX.showSpeechBubble) { Game.VFX.showSpeechBubble(shape1, shape2); }
    }

    function breakInteraction(patrolData, setNewTargetFn) {
        var ShapeState = Game.Config.ShapeState;
        var bubble = patrolData.wrapper.querySelector('.interaction-speech-bubble');
        if (bubble) bubble.remove();
        var partner = patrolData.interactionPartner;
        if (partner && partner.interactionPartner === patrolData) {
            var partnerBubble = partner.wrapper.querySelector('.interaction-speech-bubble');
            if (partnerBubble) partnerBubble.remove();
            partner.interactionPartner = null; partner.interactionPhase = null; partner.talkStartTime = 0;
            if (partner.state === ShapeState.INTERACTING) { partner.state = ShapeState.WALKING; if (setNewTargetFn) setNewTargetFn(partner); }
        }
        patrolData.interactionPartner = null; patrolData.interactionPhase = null; patrolData.talkStartTime = 0;
        if (patrolData.state === ShapeState.INTERACTING) { patrolData.state = ShapeState.WALKING; if (setNewTargetFn) setNewTargetFn(patrolData); }
    }

    Game.Interactions = { canStartInteraction: canStartInteraction, checkForInteractions: checkForInteractions, startInteraction: startInteraction, breakInteraction: breakInteraction };
})();

// ============================================
// SECTION 8: SPAWNER
// ============================================

(function() {
    var Collision = Game.Collision;

    function makeMatchingShapesHop(shapeName) {
        var State = Game.State; var VFX = Game.VFX; var ShapeState = Game.Config.ShapeState;
        for (var i = 0; i < State.spawnedShapes.length; i++) {
            var shape = State.spawnedShapes[i];
            if (shape.shapeName === shapeName && shape.state !== ShapeState.SPAWNING && shape.state !== ShapeState.PUSHED) {
                shape.state = ShapeState.HOPPING; shape.stateEndTime = performance.now() / 1000 + 0.8; shape.hopPhase = 0;
                VFX.showHappy(shape);
            }
        }
    }

    function spawnShape(shape, _unused, atX, atY) {
        var State = Game.State; var VFX = Game.VFX; var ShapeState = Game.Config.ShapeState;
        var shapeSize = State.settings.shapes.size;
        var limits = Collision.getBoundaryLimits();
        var startX, startY;
        if (atX !== undefined && atY !== undefined) {
            startX = Math.max(limits.minX, Math.min(limits.maxX, atX - shapeSize / 2));
            startY = Math.max(limits.minY, Math.min(limits.maxY, atY - shapeSize / 2));
        } else {
            // Spawn into the queue line
            if (Game.Lines) {
                var qPos = Game.Lines.getSpawnPosition();
                startX = qPos.x;
                startY = qPos.y;
            } else {
                startX = limits.minX + Math.random() * (limits.maxX - limits.minX);
                startY = limits.minY + Math.random() * (limits.maxY - limits.minY);
            }
        }
        VFX.createSpawnVFX(Game.Lines.projectX(startX), startY, shape.color);
        if (window.audioManager) window.audioManager.play('creatureSpawn', { pitch: 0.9 + Math.random() * 0.25, throttle: 60 });
        VFX.haptic(15);

        var spawnEl = document.createElement('div');
        spawnEl.className = 'spawned-shape spawn-animation';
        spawnEl.style.left = Game.Lines.projectX(startX) + 'px'; spawnEl.style.top = startY + 'px';
        spawnEl.style.color = shape.color; spawnEl.style.opacity = '0'; spawnEl.style.zIndex = Math.floor(startY);

        var wrapper = document.createElement('div'); wrapper.className = 'shape-wrapper';

        // 3D edge element - darker duplicate behind the shape
        var edgeContainer = document.createElement('div'); edgeContainer.className = 'shape-edge';
        edgeContainer.style.color = shape.color;
        var edgeDiv = document.createElement('div'); edgeDiv.className = 'edge-' + shape.name;
        edgeContainer.appendChild(edgeDiv);
        wrapper.appendChild(edgeContainer);

        var shapeDiv = document.createElement('div'); shapeDiv.className = 'shape-' + shape.name; shapeDiv.style.color = shape.color;

        // Eyes - placed inside the shape div so they position relative to the shape
        var eyesContainer = document.createElement('div'); eyesContainer.className = 'shape-eyes';
        var leftEye = document.createElement('div'); leftEye.className = 'shape-eye';
        var rightEye = document.createElement('div'); rightEye.className = 'shape-eye';
        eyesContainer.appendChild(leftEye);
        eyesContainer.appendChild(rightEye);
        shapeDiv.style.position = 'relative';
        shapeDiv.appendChild(eyesContainer);

        var legsContainer = document.createElement('div'); legsContainer.className = 'shape-legs';
        var leftLeg = document.createElement('div'); leftLeg.className = 'shape-leg left-leg';
        var rightLeg = document.createElement('div'); rightLeg.className = 'shape-leg right-leg';
        legsContainer.appendChild(leftLeg); legsContainer.appendChild(rightLeg);
        wrapper.appendChild(shapeDiv); wrapper.appendChild(legsContainer);
        var shadow = document.createElement('div'); shadow.className = 'shape-shadow'; wrapper.appendChild(shadow);
        spawnEl.appendChild(wrapper);
        State.spawnArea.appendChild(spawnEl);

        var patrolData = {
            id: State.incrementShapeIdCounter(), element: spawnEl, wrapper: wrapper,
            edgeContainer: edgeContainer,
            shapeDiv: shapeDiv,
            leftLeg: leftLeg, rightLeg: rightLeg, shapeName: shape.name,
            x: startX, y: startY, targetX: startX, targetY: startY,
            speed: State.settings.shapes.minSpeed + Math.random() * State.settings.shapes.maxSpeedBonus,
            squishPhase: Math.random() * Math.PI * 2,
            state: ShapeState.SPAWNING, stateEndTime: 0, hopPhase: 0,
            interactionPartner: null, interactionPhase: null, talkStartTime: 0,
            // Eyes
            leftEye: leftEye, rightEye: rightEye,
            eyesContainer: eyesContainer,
            nextBlinkTime: performance.now() / 1000 + 2 + Math.random() * 4,
            lastStimulusTime: performance.now() / 1000,
            drowsyStartTime: 0,
            willSleep: false,
            sleepWakeTime: 0,
            nextDanceTime: performance.now() / 1000 + 5 + Math.random() * 5,
            idleBounceScale: 0.8 + Math.random() * 0.5,
            idleTiltScale: 0.5 + Math.random() * 0.7,
            idleTempo: 0.85 + Math.random() * 0.35,
            sleepPose: (Math.random() - 0.5) * 8
        };

        // Shapes are picked up via the scrubber, no direct tap interaction
        spawnEl.addEventListener('contextmenu', function(e) { e.preventDefault(); e.stopPropagation(); despawnShape(patrolData); });

        State.spawnedShapes.push(patrolData);
        makeMatchingShapesHop(shape.name);

        setTimeout(function() {
            wrapper.classList.add('spawn-wiggle');
            setTimeout(function() {
                wrapper.classList.remove('spawn-wiggle');
                setTimeout(function() {
                    if (patrolData.state === ShapeState.SPAWNING) {
                        // All shapes start idle in the queue
                        patrolData.state = ShapeState.IDLE;
                        patrolData.stateEndTime = performance.now() / 1000 + 999;
                    }
                }, 50);
            }, 600);
        }, 300);
        return true;
    }

    function clearAllShapes() {
        var State = Game.State;
        if (State.spawnedShapes.length > 0 && window.audioManager) window.audioManager.play('clearAll');
        for (var i = 0; i < State.spawnedShapes.length; i++) State.spawnedShapes[i].element.remove();
        State.spawnedShapes.length = 0; State.setDraggedShape(null); State.lastCollisionVFX.clear(); State.lastTrailSpawn.clear();
    }

    function refreshProjectedShapes() {
        var State = Game.State;
        for (var i = 0; i < State.spawnedShapes.length; i++) {
            var shape = State.spawnedShapes[i];
            if (shape._inScrubber || shape._enteringScrubber) continue;
            shape.element.style.left = Game.Lines.projectX(shape.x) + 'px';
            shape.element.style.top = shape.y + 'px';
        }
    }

    function addRandomShapes(count) {
        count = count || 16;
        // Use shuffled target pattern if available, otherwise random
        var shapes;
        if (Game.Target && Game.Target.getShuffledPattern) {
            shapes = Game.Target.getShuffledPattern();
        } else {
            shapes = [];
            var shapeTypes = Game.ShapeTypes;
            for (var i = 0; i < count; i++) {
                shapes.push(shapeTypes[Math.floor(Math.random() * shapeTypes.length)]);
            }
        }
        for (var i = 0; i < shapes.length; i++) {
            (function(idx, shape) {
                setTimeout(function() { spawnShape(shape); }, idx * 100);
            })(i, shapes[i]);
        }

        // Initial matches should light up once the staggered spawn finishes.
        setTimeout(function() {
            if (Game.Target && Game.Target.checkMatches) {
                Game.Target.checkMatches();
            }
            if (Game.Scrubber && Game.Scrubber.unlock) {
                Game.Scrubber.unlock();
            }
        }, shapes.length * 100 + 1000);
    }

    function despawnShape(patrolData) {
        var State = Game.State; var VFX = Game.VFX; var Interactions = Game.Interactions; var ShapeState = Game.Config.ShapeState;
        if (patrolData.state === ShapeState.INTERACTING) Interactions.breakInteraction(patrolData, Collision.setNewTarget);
        if (State.draggedShape === patrolData) {
            if (State.draggedShadow) { State.draggedShadow.remove(); State.setDraggedShadow(null); }
            State.setDraggedShape(null);
        }
        if (window.audioManager) window.audioManager.play('shapeDrop', { volume: 0.15 });
        VFX.createSpawnVFX(parseFloat(patrolData.element.style.left) || Game.Lines.projectX(patrolData.x), parseFloat(patrolData.element.style.top) || patrolData.y, patrolData.element.style.color);
        patrolData.element.classList.add('death-animation');
        var idx = State.spawnedShapes.indexOf(patrolData);
        if (idx !== -1) State.spawnedShapes.splice(idx, 1);
        setTimeout(function() { patrolData.element.remove(); }, 500);
    }

    Game.Spawner = {
        spawnShape: spawnShape, despawnShape: despawnShape, makeMatchingShapesHop: makeMatchingShapesHop,
        clearAllShapes: clearAllShapes, addRandomShapes: addRandomShapes,
        refreshProjectedShapes: refreshProjectedShapes
    };
})();

// ============================================
// SECTION 9: MOVEMENT
// ============================================

(function() {
    var Collision = Game.Collision;
    var Legs = Game.Legs;
    var _zIndexThrottle = 0;
    var Z_INDEX_EVERY_N_FRAMES = 4;

    function updateShapes() {
        var State = Game.State; var Interactions = Game.Interactions; var ShapeState = Game.Config.ShapeState;
        var currentTime = performance.now() / 1000;
        Collision.invalidateFrameCache();
        Interactions.checkForInteractions();
        var updateZIndex = (++_zIndexThrottle % Z_INDEX_EVERY_N_FRAMES === 0);
        var shapes = State.spawnedShapes;
        for (var i = 0, len = shapes.length; i < len; i++) {
            var patrolData = shapes[i];
            if (updateZIndex && patrolData.state !== ShapeState.SPAWNING && patrolData.state !== ShapeState.DRAGGING) {
                patrolData.element.style.zIndex = Math.floor(patrolData.y);
            }
            // Update eyes for all shapes (tracking + blinking)
            if (patrolData.state !== ShapeState.SPAWNING) {
                Game.Eyes.updateEyes(patrolData, currentTime);
            }

            if (patrolData._enteringScrubber) {
                continue;
            }

            if (patrolData._inScrubber) {
                updateScrubberHeldState(patrolData, currentTime);
                continue;
            }

            switch (patrolData.state) {
                case ShapeState.DRAGGING: continue;
                case ShapeState.SPAWNING: continue;
                case ShapeState.HOPPING: updateHoppingState(patrolData, currentTime); continue;
                case ShapeState.DANCING: updateDancingState(patrolData, currentTime); continue;
                case ShapeState.IDLE: updateIdleState(patrolData, currentTime); continue;
                case ShapeState.DROWSY: updateDrowsyState(patrolData, currentTime); continue;
                case ShapeState.SLEEPING: updateSleepingState(patrolData, currentTime); continue;
                case ShapeState.STRETCHING: updateStretchingState(patrolData, currentTime); continue;
                case ShapeState.INTERACTING: updateInteractingState(patrolData, currentTime); continue;
                case ShapeState.PUSHED:
                case ShapeState.WALKING: updateWalkingPushedState(patrolData, currentTime); continue;
            }
        }
        requestAnimationFrame(updateShapes);
    }

    function updateHoppingState(patrolData, currentTime) {
        var State = Game.State; var ShapeState = Game.Config.ShapeState;
        var hopDuration = State.settings.shapes.hopDuration;
        var hopProgress = (currentTime * 1000) % hopDuration / hopDuration;
        var hopHeight = patrolData.playbackHopHeight || State.settings.shapes.hopHeight;
        var hopY = Math.sin(hopProgress * Math.PI) * -hopHeight;
        var hopTilt = Math.sin(hopProgress * Math.PI * 2) * State.settings.shapes.hopTilt;
        patrolData.wrapper.style.transform = 'translateY(' + hopY + 'px) rotate(' + hopTilt + 'deg)';
        Legs.animateLegs(patrolData, currentTime, ShapeState.HOPPING);
        if (currentTime >= patrolData.stateEndTime) {
            patrolData.wrapper.style.transform = 'translateY(0) rotate(0deg)';
            patrolData.playbackHopHeight = null;
            patrolData.state = ShapeState.IDLE;
            patrolData.stateEndTime = performance.now() / 1000 + 999;
        }
    }

    function scheduleNextDance(patrolData, currentTime) {
        var s = Game.State.settings.shapes;
        patrolData.nextDanceTime = currentTime + s.danceCooldownMin + Math.random() * (s.danceCooldownMax - s.danceCooldownMin);
    }

    function updateDancingState(patrolData, currentTime) {
        var ShapeState = Game.Config.ShapeState;
        var danceDuration = Game.State.settings.shapes.danceDuration / 1000;
        var progress = 1 - Math.max(0, patrolData.stateEndTime - currentTime) / danceDuration;
        var cycle = progress * Math.PI * 4;
        var rotate = Math.sin(cycle) * 10 + Math.sin(cycle * 0.5) * 3;
        var scale = 1 + Math.sin(cycle + Math.PI / 4) * 0.06;
        var bounce = Math.max(0, Math.sin(cycle * 0.5)) * -4;
        patrolData.wrapper.style.transform = 'translateY(' + bounce.toFixed(1) + 'px) rotate(' + rotate.toFixed(2) + 'deg) scale(' + scale.toFixed(3) + ')';
        Legs.animateLegs(patrolData, currentTime, ShapeState.HOPPING);
        if (currentTime >= patrolData.stateEndTime) {
            patrolData.state = ShapeState.IDLE;
            patrolData.stateEndTime = performance.now() / 1000 + 999;
            scheduleNextDance(patrolData, currentTime);
        }
    }

    function ensureSleepBubbles(patrolData) {
        if (patrolData.sleepBubbleEl) return;
        var wrap = document.createElement('div');
        wrap.className = 'sleep-bubbles';
        for (var i = 0; i < 3; i++) {
            var z = document.createElement('span');
            z.textContent = 'z';
            wrap.appendChild(z);
        }
        patrolData.wrapper.appendChild(wrap);
        patrolData.sleepBubbleEl = wrap;
    }

    function removeSleepBubbles(patrolData) {
        if (!patrolData.sleepBubbleEl) return;
        patrolData.sleepBubbleEl.remove();
        patrolData.sleepBubbleEl = null;
    }

    function updateIdleState(patrolData, currentTime) {
        var State = Game.State; var ShapeState = Game.Config.ShapeState;
        Legs.animateLegs(patrolData, currentTime, ShapeState.IDLE);
        removeSleepBubbles(patrolData);

        // Richer idle: bounce, breath, and a tiny desynced tilt.
        var tempo = patrolData.idleTempo;
        var bounceY = Math.sin(currentTime * (2.5 * tempo) + patrolData.squishPhase) * (2.2 * patrolData.idleBounceScale) +
            Math.sin(currentTime * (0.9 * tempo) + patrolData.squishPhase * 1.7) * 0.7;
        var sq = State.settings.shapes.squishAmount * 0.6;
        var ss = State.settings.shapes.squishSpeed * 0.5;
        var scaleX = 1 + Math.sin(currentTime * ss + patrolData.squishPhase) * sq;
        var scaleY = 1 - Math.sin(currentTime * ss + patrolData.squishPhase) * sq;
        var tilt = Math.sin(currentTime * (1.4 * tempo) + patrolData.squishPhase * 0.6) * (State.settings.shapes.idleTiltAmount * 0.12 * patrolData.idleTiltScale);
        patrolData.wrapper.style.transform = 'translateY(' + bounceY.toFixed(1) + 'px) rotate(' + tilt.toFixed(2) + 'deg) scaleX(' + scaleX.toFixed(3) + ') scaleY(' + scaleY.toFixed(3) + ')';

        if (currentTime >= patrolData.nextDanceTime) {
            scheduleNextDance(patrolData, currentTime);
            if (Math.random() < State.settings.shapes.danceChance) {
                patrolData.state = ShapeState.DANCING;
                patrolData.stateEndTime = currentTime + State.settings.shapes.danceDuration / 1000;
                return;
            }
        }

        if (!(Game.Completion && Game.Completion.isComplete && Game.Completion.isComplete()) && currentTime - patrolData.lastStimulusTime >= State.settings.shapes.drowsyDelay) {
            patrolData.state = ShapeState.DROWSY;
            patrolData.drowsyStartTime = currentTime;
            patrolData.willSleep = Math.random() < State.settings.shapes.sleepChance;
        }
    }

    function updateDrowsyState(patrolData, currentTime) {
        var State = Game.State; var ShapeState = Game.Config.ShapeState;
        Legs.animateLegs(patrolData, currentTime, ShapeState.IDLE);
        removeSleepBubbles(patrolData);
        var droop = Math.sin(currentTime * 1.5 + patrolData.squishPhase) * 0.8 + 1.5;
        var tilt = patrolData.sleepPose * 0.35;
        patrolData.wrapper.style.transform = 'translateY(' + droop.toFixed(1) + 'px) rotate(' + tilt.toFixed(2) + 'deg) scaleX(1.01) scaleY(0.98)';
        if (currentTime - patrolData.drowsyStartTime >= (State.settings.shapes.sleepDelay - State.settings.shapes.drowsyDelay)) {
            if (patrolData.willSleep) {
                patrolData.state = ShapeState.SLEEPING;
                patrolData.sleepWakeTime = currentTime + State.settings.shapes.sleepWakeMin + Math.random() * (State.settings.shapes.sleepWakeMax - State.settings.shapes.sleepWakeMin);
            } else {
                patrolData.state = ShapeState.STRETCHING;
                patrolData.stateEndTime = currentTime + State.settings.shapes.stretchDuration / 1000;
                patrolData.lastStimulusTime = currentTime;
            }
        }
    }

    function updateSleepingState(patrolData, currentTime) {
        var ShapeState = Game.Config.ShapeState;
        ensureSleepBubbles(patrolData);
        var sway = Math.sin(currentTime * 0.9 + patrolData.squishPhase) * 0.6;
        var tilt = patrolData.sleepPose;
        patrolData.wrapper.style.transform = 'translateY(' + (2 + sway).toFixed(1) + 'px) rotate(' + tilt.toFixed(2) + 'deg) scaleX(1.02) scaleY(0.96)';
        patrolData.leftLeg.style.transform = 'rotate(0deg)';
        patrolData.rightLeg.style.transform = 'rotate(0deg)';
        if (currentTime >= patrolData.sleepWakeTime) {
            patrolData.state = ShapeState.STRETCHING;
            patrolData.stateEndTime = currentTime + Game.State.settings.shapes.stretchDuration / 1000;
            patrolData.lastStimulusTime = currentTime;
            removeSleepBubbles(patrolData);
        }
    }

    function updateStretchingState(patrolData, currentTime) {
        var ShapeState = Game.Config.ShapeState;
        var stretchMs = Game.State.settings.shapes.stretchDuration;
        removeSleepBubbles(patrolData);
        var progress = 1 - Math.max(0, patrolData.stateEndTime - currentTime) / (stretchMs / 1000);
        var stretch = Math.sin(progress * Math.PI);
        patrolData.wrapper.style.transform = 'translateY(' + (-stretch * 4).toFixed(1) + 'px) rotate(' + (stretch * patrolData.sleepPose * 0.25).toFixed(2) + 'deg) scaleX(' + (1 - stretch * 0.08).toFixed(3) + ') scaleY(' + (1 + stretch * 0.12).toFixed(3) + ')';
        patrolData.leftLeg.style.transform = 'rotate(' + (-20 * stretch).toFixed(1) + 'deg)';
        patrolData.rightLeg.style.transform = 'rotate(' + (20 * stretch).toFixed(1) + 'deg)';
        if (currentTime >= patrolData.stateEndTime) {
            patrolData.state = ShapeState.IDLE;
            patrolData.stateEndTime = performance.now() / 1000 + 999;
        }
    }

    function updateScrubberHeldState(patrolData, currentTime) {
        var bobY = Math.sin(currentTime * 4 + patrolData.squishPhase) * 1.2;
        var scale = 1 + Math.sin(currentTime * 5 + patrolData.squishPhase) * 0.035;
        patrolData.wrapper.style.transform = 'translateY(' + bobY.toFixed(1) + 'px) scale(' + scale.toFixed(3) + ')';
        patrolData.element.style.left = patrolData.x + 'px';
        patrolData.element.style.top = patrolData.y + 'px';
    }

    function updateInteractingState(patrolData, currentTime) {
        var State = Game.State; var VFX = Game.VFX; var Interactions = Game.Interactions; var ShapeState = Game.Config.ShapeState;
        var partner = patrolData.interactionPartner;
        if (!partner || partner.state !== ShapeState.INTERACTING || partner.interactionPartner !== patrolData) {
            Interactions.breakInteraction(patrolData, Collision.setNewTarget); return;
        }
        if (patrolData.interactionPhase === 'walking') {
            var intDx = patrolData.targetX - patrolData.x, intDy = patrolData.targetY - patrolData.y;
            var intDistance = Math.sqrt(intDx * intDx + intDy * intDy);
            if (intDistance > 3) {
                var walkSpeed = patrolData.speed * State.settings.interaction.walkSpeed;
                patrolData.x += (intDx / intDistance) * walkSpeed;
                patrolData.y += (intDy / intDistance) * walkSpeed;
                Collision.clampToBoundary(patrolData);
                var sq = State.settings.shapes.squishAmount, ss = State.settings.shapes.squishSpeed;
                var scaleX = 1 + Math.sin(currentTime * ss + patrolData.squishPhase) * sq;
                var scaleY = 1 - Math.sin(currentTime * ss + patrolData.squishPhase) * sq;
                patrolData.wrapper.style.transform = 'scaleX(' + scaleX + ') scaleY(' + scaleY + ')';
                Legs.animateLegs(patrolData, currentTime, ShapeState.WALKING);
            } else {
                patrolData.interactionPhase = 'talking'; patrolData.talkStartTime = currentTime;
                if (partner.interactionPhase === 'talking') VFX.showSpeechBubble(patrolData, partner);
            }
        } else if (patrolData.interactionPhase === 'talking') {
            var talkTilt = Math.sin(currentTime * State.settings.shapes.idleTiltSpeed * 0.7 * Math.PI + patrolData.squishPhase) * State.settings.shapes.idleTiltAmount * 0.5;
            patrolData.wrapper.style.transform = 'rotate(' + talkTilt + 'deg)';
            Legs.animateLegs(patrolData, currentTime, ShapeState.IDLE);
            if (currentTime - patrolData.talkStartTime >= State.settings.interaction.talkDuration / 1000) {
                Interactions.breakInteraction(patrolData, Collision.setNewTarget); return;
            }
        }
        patrolData.element.style.left = Game.Lines.projectX(patrolData.x) + 'px'; patrolData.element.style.top = patrolData.y + 'px';
    }

    function updateWalkingPushedState(patrolData, currentTime) {
        var State = Game.State; var ShapeState = Game.Config.ShapeState;
        // Shapes shouldn't be walking -- go to idle immediately
        patrolData.state = ShapeState.IDLE;
        patrolData.lastStimulusTime = currentTime;
        patrolData.stateEndTime = performance.now() / 1000 + 999;
    }

    function stimulateShape(patrolData, currentTime, reaction) {
        if (!patrolData || patrolData._inScrubber || patrolData._enteringScrubber) return;
        var ShapeState = Game.Config.ShapeState;
        currentTime = currentTime || performance.now() / 1000;
        patrolData.lastStimulusTime = currentTime;
        patrolData.drowsyStartTime = 0;
        patrolData.willSleep = false;
        patrolData.sleepWakeTime = 0;
        scheduleNextDance(patrolData, currentTime);
        removeSleepBubbles(patrolData);

        if (patrolData.state === ShapeState.SLEEPING || patrolData.state === ShapeState.DROWSY) {
            patrolData.state = ShapeState.STRETCHING;
            patrolData.stateEndTime = currentTime + Game.State.settings.shapes.stretchDuration / 1000;
            return;
        }

        if (patrolData.state !== ShapeState.IDLE) return;

        if ((reaction === 'grab' || reaction === 'release') && Math.random() < 0.5) {
            patrolData.state = ShapeState.HOPPING;
            patrolData.stateEndTime = currentTime + 0.42;
            Game.VFX.showHappy(patrolData);
            return;
        }

        if (reaction === 'move' && Math.random() < 0.22) {
            patrolData.state = ShapeState.DANCING;
            patrolData.stateEndTime = currentTime + Game.State.settings.shapes.danceDuration / 1000;
            return;
        }
    }

    function stimulateNearby(centerX, radius, reaction) {
        var shapes = Game.State.spawnedShapes;
        var ShapeState = Game.Config.ShapeState;
        var currentTime = performance.now() / 1000;
        for (var i = 0; i < shapes.length; i++) {
            var s = shapes[i];
            if (s.state === ShapeState.SLEEPING || s.state === ShapeState.DROWSY) continue;
            if (Math.abs(s.x - centerX) <= radius) {
                stimulateShape(s, currentTime, reaction);
            }
        }
    }

    function abruptWakeNearby(centerX, radius) {
        var shapes = Game.State.spawnedShapes;
        var ShapeState = Game.Config.ShapeState;
        var currentTime = performance.now() / 1000;
        for (var i = 0; i < shapes.length; i++) {
            var s = shapes[i];
            if (Math.abs(s.x - centerX) > radius || s._inScrubber || s._enteringScrubber) continue;
            if (s.state === ShapeState.SLEEPING || s.state === ShapeState.DROWSY) {
                s.lastStimulusTime = currentTime;
                s.drowsyStartTime = 0;
                s.willSleep = false;
                s.sleepWakeTime = 0;
                removeSleepBubbles(s);
                s.state = ShapeState.HOPPING;
                s.stateEndTime = currentTime + 0.5;
                Game.VFX.showExclamation(s);
            }
        }
    }

    Game.Movement = {
        updateShapes: updateShapes,
        stimulateShape: stimulateShape,
        stimulateNearby: stimulateNearby,
        abruptWakeNearby: abruptWakeNearby
    };
})();

// ============================================
// SECTION 10: EYES
// ============================================

(function() {
    // Global cursor position (spawn-area relative)
    var cursorX = -9999;
    var cursorY = -9999;
    var EYE_TRACK_RADIUS = 120; // px - how close cursor must be for eyes to track
    var PUPIL_MAX_OFFSET = 1.5; // px - max pupil displacement from center

    function trackCursor(e) {
        var spawnArea = Game.State.spawnArea;
        if (!spawnArea) return;
        var rect = spawnArea.getBoundingClientRect();
        var clientX = e.touches ? e.touches[0].clientX : e.clientX;
        var clientY = e.touches ? e.touches[0].clientY : e.clientY;
        cursorX = clientX - rect.left;
        cursorY = clientY - rect.top;
    }

    function updateEyes(patrolData, currentTime) {
        if (!patrolData.eyesContainer) return;
        var ShapeState = Game.Config.ShapeState;

        patrolData.leftEye.classList.remove('sleeping', 'drowsy');
        patrolData.rightEye.classList.remove('sleeping', 'drowsy');
        if (patrolData.state === ShapeState.SLEEPING) {
            patrolData.leftEye.classList.add('sleeping');
            patrolData.rightEye.classList.add('sleeping');
        } else if (patrolData.state === ShapeState.DROWSY) {
            patrolData.leftEye.classList.add('drowsy');
            patrolData.rightEye.classList.add('drowsy');
        }

        // --- Blinking ---
        if (patrolData.state !== ShapeState.SLEEPING && currentTime >= patrolData.nextBlinkTime) {
            patrolData.leftEye.classList.add('blink');
            patrolData.rightEye.classList.add('blink');
            setTimeout(function() {
                patrolData.leftEye.classList.remove('blink');
                patrolData.rightEye.classList.remove('blink');
            }, 150);
            // Next blink: 2-6 seconds, occasionally a quick double-blink
            if (Math.random() < 0.25) {
                patrolData.nextBlinkTime = currentTime + 0.3;
            } else {
                patrolData.nextBlinkTime = currentTime + 2 + Math.random() * 4;
            }
        }

        // --- Eye tracking toward cursor ---
        var shapeCenterX = patrolData._inScrubber ? patrolData.x : Game.Lines.projectX(patrolData.x) + 12;
        var shapeCenterY = patrolData._inScrubber ? patrolData.y : patrolData.y + 10;

        var dx = cursorX - shapeCenterX;
        var dy = cursorY - shapeCenterY;
        var dist = Math.sqrt(dx * dx + dy * dy);

        var eyeOffsetX = 0;
        var eyeOffsetY = 0;

        if (patrolData.state !== ShapeState.SLEEPING && dist < EYE_TRACK_RADIUS && dist > 1) {
            var strength = 1 - (dist / EYE_TRACK_RADIUS);
            strength = strength * strength;
            eyeOffsetX = (dx / dist) * PUPIL_MAX_OFFSET * strength;
            eyeOffsetY = (dy / dist) * PUPIL_MAX_OFFSET * strength;
        }

        if (patrolData._inScrubber) {
            patrolData.eyesContainer.style.transform = 'translate(calc(-50% + ' + eyeOffsetX.toFixed(2) + 'px), calc(-50% + ' + eyeOffsetY.toFixed(2) + 'px))';
        } else {
            patrolData.eyesContainer.style.transform = 'translateX(calc(-50% + ' + eyeOffsetX.toFixed(2) + 'px)) translateY(' + eyeOffsetY.toFixed(2) + 'px)';
        }
    }

    Game.Eyes = {
        trackCursor: trackCursor,
        updateEyes: updateEyes
    };
})();

// ============================================
// SECTION 11: LINES
// ============================================

(function() {
    var lineElements = [];
    var TOTAL_SHAPES = 16;
    var SHAPE_GAP = 60; // legacy export only; slot layout is section-aware
    var SECTION_SIZE = 4;
    var SECTION_COUNT = TOTAL_SHAPES / SECTION_SIZE;
    var LINE_INSET = 10;
    var SECTION_FILL = 0.8;
    var SEGMENT_AREA_FILL = 0.62;
    var MIN_TIMELINE_WIDTH = 1100;
    var SEPARATOR_INSET = 0;
    var cameraOffsetX = 0;

    function getSectionMetrics(spawnArea) {
        var vw = spawnArea ? spawnArea.offsetWidth : window.innerWidth;
        var maxUsableWidth = vw - LINE_INSET * 2;
        var logicalWidth = Math.max(maxUsableWidth * SEGMENT_AREA_FILL, MIN_TIMELINE_WIDTH);
        var screenWidth = Math.min(logicalWidth, maxUsableWidth);
        var screenLeft = LINE_INSET + Math.max(0, (maxUsableWidth - logicalWidth) / 2);
        var sectionWidth = logicalWidth / SECTION_COUNT;
        return {
            vw: vw,
            maxUsableWidth: maxUsableWidth,
            logicalWidth: logicalWidth,
            screenWidth: screenWidth,
            screenLeft: screenLeft,
            sectionWidth: sectionWidth,
            cameraOffsetX: cameraOffsetX
        };
    }

    function clampCameraOffset(rawOffset, metrics) {
        metrics = metrics || getSectionMetrics(Game.State.spawnArea);
        var maxOffset = Math.max(0, metrics.logicalWidth - metrics.maxUsableWidth);
        return Math.max(0, Math.min(maxOffset, rawOffset));
    }

    function projectX(worldX) {
        var metrics = getSectionMetrics(Game.State.spawnArea);
        return metrics.screenLeft + worldX - clampCameraOffset(cameraOffsetX, metrics);
    }

    function getSlotX(index) {
        var spawnArea = Game.State.spawnArea;
        var metrics = getSectionMetrics(spawnArea);
        var sectionIndex = Math.floor(index / SECTION_SIZE);
        var indexInSection = index % SECTION_SIZE;
        var sectionLeft = sectionIndex * metrics.sectionWidth;
        var sectionContentWidth = metrics.sectionWidth * SECTION_FILL;
        var slotSpacing = sectionContentWidth / SECTION_SIZE;
        var sectionContentLeft = sectionLeft + (metrics.sectionWidth - sectionContentWidth) / 2;
        return sectionContentLeft + slotSpacing * (indexInSection + 0.5);
    }

    function getSeparatorX(section) {
        var spawnArea = Game.State.spawnArea;
        var metrics = getSectionMetrics(spawnArea);
        var baseX = section * metrics.sectionWidth;
        if (section < SECTION_COUNT / 2) return baseX + SEPARATOR_INSET;
        if (section > SECTION_COUNT / 2) return baseX - SEPARATOR_INSET;
        return baseX;
    }

    function focusOnPairIndex(index) {
        var metrics = getSectionMetrics(Game.State.spawnArea);
        if (metrics.logicalWidth <= metrics.maxUsableWidth) {
            cameraOffsetX = 0;
            return false;
        }
        var pairCenter = (getSlotX(index) + getSlotX(index + 1)) / 2;
        var newOffset = clampCameraOffset(pairCenter - metrics.maxUsableWidth / 2, metrics);
        if (Math.abs(newOffset - cameraOffsetX) < 0.5) return false;
        cameraOffsetX = newOffset;
        return true;
    }

    function focusOnWorldX(worldX) {
        var metrics = getSectionMetrics(Game.State.spawnArea);
        if (metrics.logicalWidth <= metrics.maxUsableWidth) {
            cameraOffsetX = 0;
            return false;
        }
        var newOffset = clampCameraOffset(worldX - metrics.maxUsableWidth / 2, metrics);
        if (Math.abs(newOffset - cameraOffsetX) < 0.5) return false;
        cameraOffsetX = newOffset;
        return true;
    }

    function getSpawnPositionForIndex(index) {
        var spawnArea = Game.State.spawnArea;
        var vh = spawnArea ? spawnArea.offsetHeight : window.innerHeight;
        var x = getSlotX(index);
        var y = vh / 2;
        return { x: x, y: y };
    }

    // Track spawn index
    var spawnIndex = 0;

    function getSpawnPosition() {
        var pos = getSpawnPositionForIndex(spawnIndex);
        spawnIndex++;
        return pos;
    }

    function resetSpawnIndex() {
        spawnIndex = 0;
    }

    function buildLinesDOM(spawnArea) {
        for (var i = 0; i < lineElements.length; i++) lineElements[i].remove();
        lineElements = [];

        var vw = spawnArea.offsetWidth;
        var vh = spawnArea.offsetHeight;
        var midY = vh / 2;
        var metrics = getSectionMetrics(spawnArea);

        // Bar line (where shapes sit) -- just below their feet
        var barLine = document.createElement('div');
        barLine.className = 'queue-lane';
        barLine.style.left = metrics.screenLeft + 'px';
        barLine.style.top = (midY + 22) + 'px';
        barLine.style.width = metrics.screenWidth + 'px';
        barLine.style.height = '2px';
        spawnArea.appendChild(barLine);
        lineElements.push(barLine);

        // Empty line above (for sorting target)
        var topLine = document.createElement('div');
        topLine.className = 'queue-lane';
        topLine.style.left = metrics.screenLeft + 'px';
        topLine.style.top = (midY - 60) + 'px';
        topLine.style.width = metrics.screenWidth + 'px';
        topLine.style.height = '2px';
        spawnArea.appendChild(topLine);
        lineElements.push(topLine);

        // Section dividers: 4 groups of 4 shapes
        for (var section = 1; section < 4; section++) {
            var separator = document.createElement('div');
            separator.className = 'queue-separator';
            separator.style.left = projectX(getSeparatorX(section)) + 'px';
            separator.style.top = (midY - 90) + 'px';
            separator.style.height = '138px';
            spawnArea.appendChild(separator);
            lineElements.push(separator);
        }
    }

    function init() {
        buildLinesDOM(Game.State.spawnArea);
    }

    function onResize() {
        buildLinesDOM(Game.State.spawnArea);
    }

    Game.Lines = {
        init: init,
        onResize: onResize,
        getSpawnPosition: getSpawnPosition,
        resetSpawnIndex: resetSpawnIndex,
        getSpawnPositionForIndex: getSpawnPositionForIndex,
        getSlotX: getSlotX,
        projectX: projectX,
        focusOnPairIndex: focusOnPairIndex,
        focusOnWorldX: focusOnWorldX,
        TOTAL_SHAPES: TOTAL_SHAPES,
        SHAPE_GAP: SHAPE_GAP
    };
})();

// ============================================
// SECTION 12: TARGET PATTERN
// ============================================

(function() {
    var targetPattern = [];   // array of shape type objects in target order
    var targetElements = [];  // DOM elements on the top line
    var sectionComplete = [false, false, false, false];
    var playbackActive = false;

    // Fisher-Yates shuffle
    function shuffle(arr) {
        for (var i = arr.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1));
            var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
        }
        return arr;
    }

    // Generate a random pattern of `count` shapes using all shape types
    function generatePattern(count) {
        var shapeTypes = Game.ShapeTypes;
        var pattern = [];
        for (var i = 0; i < count; i++) {
            pattern.push(shapeTypes[Math.floor(Math.random() * shapeTypes.length)]);
        }
        return pattern;
    }

    // Get X position for a target shape at index
    function getTargetX(index, count) {
        return Game.Lines.getSlotX(index);
    }

    // Get Y position for the top line
    function getTargetY() {
        var spawnArea = Game.State.spawnArea;
        var vh = spawnArea ? spawnArea.offsetHeight : window.innerHeight;
        return vh / 2 - 82; // keep target shapes resting above the top line like the bottom row
    }

    function updatePositions() {
        var y = getTargetY();
        for (var i = 0; i < targetPattern.length; i++) {
            var x = getTargetX(i, targetPattern.length);
            if (!targetElements[i]) continue;
            targetElements[i].style.left = Game.Lines.projectX(x) + 'px';
            targetElements[i].style.top = y + 'px';
        }
    }

    // Render target shapes on the top line
    function render() {
        var spawnArea = Game.State.spawnArea;
        // Clear old elements
        for (var i = 0; i < targetElements.length; i++) targetElements[i].remove();
        targetElements = [];

        var y = getTargetY();
        for (var i = 0; i < targetPattern.length; i++) {
            var shape = targetPattern[i];
            var x = getTargetX(i, targetPattern.length);

            var el = document.createElement('div');
            el.className = 'target-shape';
            el.style.left = Game.Lines.projectX(x) + 'px';
            el.style.top = y + 'px';
            el.style.color = shape.color;

            var shapeDiv = document.createElement('div');
            shapeDiv.className = 'shape-' + shape.name;
            shapeDiv.style.color = shape.color;
            el.appendChild(shapeDiv);

            spawnArea.appendChild(el);
            targetElements.push(el);
        }
    }

    // Initialize: generate pattern and render
    function init(count) {
        count = count || 16;
        sectionComplete = [false, false, false, false];
        targetPattern = generatePattern(count);
        render();
    }

    // Re-render on resize
    function onResize() {
        if (!targetElements.length) render();
        else updatePositions();
    }

    // Get a shuffled copy of the target pattern (for spawning on the bottom line)
    function getShuffledPattern() {
        return shuffle(targetPattern.slice());
    }

    function celebrateSection(sorted, sectionIndex) {
        var sectionStart = sectionIndex * 4;
        var currentTime = performance.now() / 1000;
        for (var i = sectionStart; i < sectionStart + 4; i++) {
            var shape = sorted[i];
            var targetEl = targetElements[i];
            if (targetEl) targetEl.classList.add('section-complete');
            if (!shape || shape._inScrubber || shape._enteringScrubber) continue;
            shape.lastStimulusTime = currentTime;
            shape.state = Game.Config.ShapeState.HOPPING;
            shape.stateEndTime = currentTime + 0.85;
            Game.VFX.showHappy(shape);
        }
    }

    function setPlaybackActive(active) {
        playbackActive = !!active;
        for (var i = 0; i < targetElements.length; i++) {
            if (!targetElements[i]) continue;
            targetElements[i].classList.toggle('playback-dim', playbackActive);
            if (!playbackActive) targetElements[i].classList.remove('playback-lit');
        }
    }

    function lightPlaybackIndex(index) {
        if (targetElements[index]) {
            targetElements[index].classList.add('playback-lit');
        }
    }

    function resetPlaybackLights() {
        for (var i = 0; i < targetElements.length; i++) {
            if (targetElements[i]) targetElements[i].classList.remove('playback-lit');
        }
    }

    // Check which shapes are in the correct slot and give feedback
    function checkMatches() {
        var State = Game.State;
        var VFX = Game.VFX;
        var ShapeState = Game.Config.ShapeState;

        // Get bottom-line shapes sorted by X position (left to right)
        var sorted = [];
        for (var i = 0; i < State.spawnedShapes.length; i++) {
            var s = State.spawnedShapes[i];
            if (s.state !== ShapeState.DRAGGING) sorted.push(s);
        }
        sorted.sort(function(a, b) { return a.x - b.x; });

        var allCorrect = true;
        for (var i = 0; i < targetPattern.length; i++) {
            var target = targetPattern[i];
            var current = sorted[i];
            var targetEl = targetElements[i];

            if (current && current.shapeName === target.name) {
                // Correct position — highlight target shape
                if (targetEl && !targetEl.classList.contains('matched')) {
                    targetEl.classList.add('matched');
                    // Show happy on the bottom shape
                    VFX.showHappy(current);
                }
            } else {
                allCorrect = false;
                // Remove matched state if shape moved away
                if (targetEl) targetEl.classList.remove('matched');
            }
        }

        for (var section = 0; section < 4; section++) {
            var sectionStart = section * 4;
            var isComplete = true;
            for (var j = sectionStart; j < sectionStart + 4; j++) {
                if (!sorted[j] || sorted[j].shapeName !== targetPattern[j].name) {
                    isComplete = false;
                    break;
                }
            }

            for (var k = sectionStart; k < sectionStart + 4; k++) {
                if (targetElements[k]) {
                    if (isComplete) targetElements[k].classList.add('section-complete');
                    else targetElements[k].classList.remove('section-complete');
                }
            }

            if (isComplete && !sectionComplete[section]) {
                celebrateSection(sorted, section);
            }
            sectionComplete[section] = isComplete;
        }

        if (allCorrect && Game.Completion && Game.Completion.complete) {
            Game.Completion.complete();
        }

        return allCorrect;
    }

    Game.Target = {
        init: init,
        onResize: onResize,
        getShuffledPattern: getShuffledPattern,
        checkMatches: checkMatches,
        setPlaybackActive: setPlaybackActive,
        lightPlaybackIndex: lightPlaybackIndex,
        resetPlaybackLights: resetPlaybackLights,
        get pattern() { return targetPattern; }
    };
})();

// ============================================
// SECTION 14: SCRUBBER
// ============================================

(function() {
    var VFX = Game.VFX;

    // Scrubber state
    var scrubberEl = null;
    var heldShapes = [null, null]; // [left slot, right slot]
    var phantomEls = [null, null]; // ghost elements on timeline showing drop preview
    var scrubberSlotIndex = 0;     // left slot index the scrubber is snapped to
    var isDragging = false;
    var _tapMoved = false;
    var isHolding = false;         // true when scrubber has grabbed shapes
    var pointerStartX = 0;
    var pointerStartY = 0;
    var DRAG_THRESHOLD = 6;
    var isReady = false;
    var scrubberBusy = false;
    var SCRUBBER_ENTRY_DURATION = 160;
    var SCRUBBER_RELEASE_DURATION = 350;
    var hoveredShapes = [];

    function initAudio() {
        if (window.audioManager && !window.audioManager.initialized) window.audioManager.init();
    }

    function getTimelineY() {
        var spawnArea = Game.State.spawnArea;
        var vh = spawnArea ? spawnArea.offsetHeight : window.innerHeight;
        return vh / 2;
    }

    function getScrubberY() {
        return getTimelineY() + 70;
    }

    function getCount() { return Game.State.spawnedShapes.length; }

    function getLayoutCount() {
        return Math.max(getCount(), Game.Lines.TOTAL_SHAPES || 16);
    }

    function getSlotX(index) {
        return Game.Lines.getSlotX(index);
    }

    function snapToNearest(rawX) {
        var count = getLayoutCount();
        var bestIdx = 0;
        var bestDist = Infinity;
        for (var i = 0; i < count - 1; i++) {
            var pairCenter = Game.Lines.projectX((getSlotX(i) + getSlotX(i + 1)) / 2);
            var dist = Math.abs(rawX - pairCenter);
            if (dist < bestDist) {
                bestDist = dist;
                bestIdx = i;
            }
        }
        return bestIdx;
    }

    function getScrubberCenterX() {
        return (getSlotX(scrubberSlotIndex) + getSlotX(scrubberSlotIndex + 1)) / 2;
    }

    // Get timeline shapes sorted by X (excluding shapes in scrubber)
    function getTimelineShapes() {
        var shapes = [];
        for (var i = 0; i < Game.State.spawnedShapes.length; i++) {
            var s = Game.State.spawnedShapes[i];
            if (!s._inScrubber) shapes.push(s);
        }
        shapes.sort(function(a, b) { return a.x - b.x; });
        return shapes;
    }

    // Find the 2 shapes currently sitting at scrubberSlotIndex and scrubberSlotIndex+1
    function getShapesUnderScrubber() {
        var timelineShapes = getTimelineShapes();
        var leftX = getSlotX(scrubberSlotIndex);
        var rightX = getSlotX(scrubberSlotIndex + 1);
        var left = null, right = null;
        for (var i = 0; i < timelineShapes.length; i++) {
            var s = timelineShapes[i];
            if (Math.abs(s.x - leftX) < 5) left = s;
            if (Math.abs(s.x - rightX) < 5) right = s;
        }
        return [left, right];
    }

    function clearHoveredSelection() {
        for (var i = 0; i < hoveredShapes.length; i++) {
            if (hoveredShapes[i] && hoveredShapes[i].element) {
                hoveredShapes[i].element.classList.remove('under-scrubber');
            }
        }
        hoveredShapes = [];
    }

    function updateHoveredSelection() {
        clearHoveredSelection();
        if (!isReady || isHolding || scrubberBusy) return;
        var pair = getShapesUnderScrubber();
        for (var i = 0; i < pair.length; i++) {
            if (!pair[i] || pair[i]._inScrubber || pair[i]._enteringScrubber) continue;
            pair[i].element.classList.add('under-scrubber');
            hoveredShapes.push(pair[i]);
        }
    }

    // Get the center of a scrubber slot in spawn area coordinates
    function getSlotCenter(slotIndex) {
        var slots = scrubberEl.querySelectorAll('.scrubber-slot');
        var slot = slots[slotIndex];
        if (!slot) return { x: 0, y: 0 };
        var slotRect = slot.getBoundingClientRect();
        var areaRect = Game.State.spawnArea.getBoundingClientRect();
        return {
            x: slotRect.left + slotRect.width / 2 - areaRect.left,
            y: slotRect.top + slotRect.height / 2 - areaRect.top
        };
    }

    function refreshProjectedPositions() {
        if (!Game.State.spawnArea) return;
        Game.Lines.onResize();
        Game.Target.onResize();

        for (var i = 0; i < Game.State.spawnedShapes.length; i++) {
            var s = Game.State.spawnedShapes[i];
            if (s._inScrubber) continue;
            s.element.style.left = Game.Lines.projectX(s.x) + 'px';
            s.element.style.top = s.y + 'px';
        }

        updateScrubberPosition();
        updateHoveredSelection();
    }

    // Update scrubber + held shapes + phantoms positions
    function updateScrubberPosition() {
        if (!hitAreaEl) return;
        var centerX = getScrubberCenterX();
        hitAreaEl.style.left = Game.Lines.projectX(centerX) + 'px';
        hitAreaEl.style.top = getScrubberY() + 'px';

        // Update held shapes to follow scrubber slot centers
        for (var i = 0; i < 2; i++) {
            if (heldShapes[i]) {
                var sc = getSlotCenter(i);
                var sx = sc.x;
                var sy = sc.y;
                heldShapes[i].element.style.left = sx + 'px';
                heldShapes[i].element.style.top = sy + 'px';
                heldShapes[i].x = sx;
                heldShapes[i].y = sy;
            }
        }

        // Move phantoms to the scrubber's current slot positions on the timeline
        for (var i = 0; i < 2; i++) {
            if (phantomEls[i]) {
                var slotX = getSlotX(scrubberSlotIndex + i);
                phantomEls[i].style.transition = 'left 0.15s ease-out';
                phantomEls[i].style.left = Game.Lines.projectX(slotX) + 'px';
                phantomEls[i].style.top = getTimelineY() + 'px';
            }
        }
    }

    // Create a phantom ghost for a shape
    function createPhantom(patrolData) {
        var el = document.createElement('div');
        el.className = 'spawned-shape phantom-shape';
        el.style.left = Game.Lines.projectX(patrolData.x) + 'px';
        el.style.top = getTimelineY() + 'px';
        el.style.color = patrolData.element.style.color;
        el.style.pointerEvents = 'none';
        el.style.zIndex = '0';
        var wrapperClone = patrolData.wrapper.cloneNode(true);
        wrapperClone.style.transform = '';
        wrapperClone.style.transition = 'none';
        el.appendChild(wrapperClone);
        Game.State.spawnArea.appendChild(el);
        return el;
    }

    function clearShapeScrubberTimers(shape) {
        if (shape._scrubberEnterTimer) {
            clearTimeout(shape._scrubberEnterTimer);
            shape._scrubberEnterTimer = null;
        }
        if (shape._slotCatchTimer) {
            clearTimeout(shape._slotCatchTimer);
            shape._slotCatchTimer = null;
        }
    }

    function removePhantom(idx) {
        if (phantomEls[idx]) { phantomEls[idx].remove(); phantomEls[idx] = null; }
    }

    // Reposition timeline shapes, leaving gaps for held shapes at scrubber position
    function repositionTimeline() {
        var timelineY = getTimelineY();
        var shapes = getTimelineShapes();
        var count = getCount();

        var reserved = {};
        if (isHolding) {
            if (heldShapes[0]) reserved[scrubberSlotIndex] = true;
            if (heldShapes[1]) reserved[scrubberSlotIndex + 1] = true;
        }

        var slot = 0;
        for (var i = 0; i < shapes.length; i++) {
            while (reserved[slot]) slot++;
            var targetX = getSlotX(slot);
            var s = shapes[i];
            s.element.style.transition = 'left 0.2s ease-out, top 0.2s ease-out';
            s.element.style.left = Game.Lines.projectX(targetX) + 'px';
            s.element.style.top = timelineY + 'px';
            s.x = targetX;
            s.y = timelineY;
            slot++;
        }
        setTimeout(function() {
            for (var i = 0; i < shapes.length; i++) {
                shapes[i].element.style.transition = '';
            }
        }, 250);
    }

    var hitAreaEl = null;

    // Create scrubber DOM
    function createScrubber() {
        // Expanded invisible hit area for easier tapping/dragging
        hitAreaEl = document.createElement('div');
        hitAreaEl.className = 'scrubber-hitarea';

        scrubberEl = document.createElement('div');
        scrubberEl.className = 'scrubber';
        var slot1 = document.createElement('div');
        slot1.className = 'scrubber-slot';
        var slot2 = document.createElement('div');
        slot2.className = 'scrubber-slot';
        scrubberEl.appendChild(slot1);
        scrubberEl.appendChild(slot2);
        hitAreaEl.appendChild(scrubberEl);

        scrubberSlotIndex = Math.floor((getLayoutCount() - 2) / 2);
        Game.Lines.focusOnPairIndex(scrubberSlotIndex);
        Game.Lines.onResize();
        Game.Target.onResize();

        Game.State.spawnArea.appendChild(hitAreaEl);
        updateScrubberPosition();
        hitAreaEl.classList.add('scrubber-hidden');
        clearHoveredSelection();
    }

    function onScrubberDown(e) {
        if (!isReady || scrubberBusy) return;
        if (e.type === 'mousedown' && e.button !== 0) return;
        e.preventDefault();
        initAudio();
        _tapMoved = false;

        var clientX = e.touches ? e.touches[0].clientX : e.clientX;
        var clientY = e.touches ? e.touches[0].clientY : e.clientY;
        pointerStartX = clientX;
        pointerStartY = clientY;
        isDragging = true;

        document.addEventListener('mousemove', onScrubberMove);
        document.addEventListener('mouseup', onScrubberUp);
        document.addEventListener('touchmove', onScrubberMove, { passive: false });
        document.addEventListener('touchend', onScrubberUp);
    }

    function onScrubberMove(e) {
        if (!isDragging) return;
        e.preventDefault();

        var clientX = e.touches ? e.touches[0].clientX : e.clientX;
        var clientY = e.touches ? e.touches[0].clientY : e.clientY;
        var rect = Game.State.spawnArea.getBoundingClientRect();
        if (!_tapMoved) {
            var dx = clientX - pointerStartX;
            var dy = clientY - pointerStartY;
            if (Math.sqrt(dx * dx + dy * dy) < DRAG_THRESHOLD) return;
            _tapMoved = true;
        }

        // Drag anywhere moves the scrubber directly under the pointer
        var rawX = clientX - rect.left;

        var newIdx = snapToNearest(rawX);
        if (newIdx !== scrubberSlotIndex) {
            scrubberSlotIndex = newIdx;
            Game.Lines.focusOnPairIndex(scrubberSlotIndex);
            refreshProjectedPositions();
            Game.Movement.stimulateNearby(getScrubberCenterX(), Game.State.settings.shapes.wakeRadius, 'move');
            if (isHolding) {
                repositionTimeline();
            } else {
                updateSlotPreviews();
            }
        }
    }

    function onScrubberUp(e) {
        if (!isDragging) return;
        isDragging = false;
        document.removeEventListener('mousemove', onScrubberMove);
        document.removeEventListener('mouseup', onScrubberUp);
        document.removeEventListener('touchmove', onScrubberMove);
        document.removeEventListener('touchend', onScrubberUp);

        if (!_tapMoved) {
            if (isHolding) {
                releaseShapes();
            } else {
                grabShapes();
            }
        }
    }

    // Grab the 2 shapes under the scrubber
    function grabShapes() {
        var ShapeState = Game.Config.ShapeState;
        var pair = getShapesUnderScrubber();
        var slots = scrubberEl.querySelectorAll('.scrubber-slot');

        if (scrubberBusy || (!pair[0] && !pair[1])) return;

        if (window.audioManager) {
            window.audioManager.play('creaturePickup', { pitch: 1.1 + Math.random() * 0.2 });
        }

        isHolding = true;
        scrubberBusy = true;
        clearHoveredSelection();
        Game.Movement.stimulateNearby(getScrubberCenterX(), Game.State.settings.shapes.wakeRadius, 'grab');

        for (var i = 0; i < 2; i++) {
            var s = pair[i];
            if (!s) continue;

            Game.Movement.stimulateShape(s, performance.now() / 1000, 'grab');

            if (s.state === ShapeState.INTERACTING) {
                Game.Interactions.breakInteraction(s, Game.Collision.setNewTarget);
            }

            // Create phantom at the shape's current position on the timeline
            phantomEls[i] = createPhantom(s);

            clearShapeScrubberTimers(s);
            s._enteringScrubber = true;
            s._inScrubber = true;
            heldShapes[i] = s;

            // Position shape at the scrubber slot center
            var sc = getSlotCenter(i);
            var targetX = sc.x;
            var targetY = sc.y;

            s.element.classList.add('shape-entering-scrubber');
            s.element.style.transition = 'left 0.14s linear, top 0.14s linear';
            s.element.style.left = targetX + 'px';
            s.element.style.top = targetY + 'px';
            s.element.style.zIndex = 500;
            s.x = targetX;
            s.y = targetY;

            (function(shape, slotEl) {
                shape._scrubberEnterTimer = setTimeout(function() {
                    shape._scrubberEnterTimer = null;
                    if (!shape._inScrubber) return;
                    shape._enteringScrubber = false;
                    shape.element.classList.remove('shape-entering-scrubber');
                    shape.element.classList.add('shape-in-scrubber');
                    if (shape.eyesContainer && slotEl) {
                        slotEl.appendChild(shape.eyesContainer);
                        slotEl.classList.remove('slot-catch');
                        void slotEl.offsetWidth;
                        slotEl.classList.add('slot-catch');
                        shape._slotCatchTimer = setTimeout(function() {
                            slotEl.classList.remove('slot-catch');
                            shape._slotCatchTimer = null;
                        }, 260);
                    }
                    shape.element.style.transition = '';
                }, SCRUBBER_ENTRY_DURATION);
            })(s, slots[i]);
        }

        repositionTimeline();
        updateScrubberVisual();
        setTimeout(function() {
            scrubberBusy = false;
            updateHoveredSelection();
        }, SCRUBBER_ENTRY_DURATION + 20);
    }

    // Release shapes from scrubber back into the timeline
    function releaseShapes() {
        if (scrubberBusy || (!heldShapes[0] && !heldShapes[1])) return;

        var ShapeState = Game.Config.ShapeState;
        var timelineY = getTimelineY();
        var releasedXs = [];
        scrubberBusy = true;
        Game.Movement.stimulateNearby(getScrubberCenterX(), Game.State.settings.shapes.wakeRadius, 'release');
        Game.Movement.abruptWakeNearby(getScrubberCenterX(), Game.State.settings.shapes.wakeRadius);

        if (window.audioManager) window.audioManager.play('shapeDrop');
        VFX.haptic(20);

        for (var i = 0; i < 2; i++) {
            var s = heldShapes[i];
            if (!s) continue;

            var targetX = getSlotX(scrubberSlotIndex + i);
            releasedXs.push(targetX);
            clearShapeScrubberTimers(s);
            s._inScrubber = false;
            s._enteringScrubber = false;
            s.element.classList.remove('shape-entering-scrubber', 'shape-in-scrubber');
            s.element.style.transition = 'left 0.3s cubic-bezier(0.34, 1.56, 0.64, 1), top 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)';
            s.element.style.left = Game.Lines.projectX(targetX) + 'px';
            s.element.style.top = timelineY + 'px';
            s.element.style.zIndex = Math.floor(timelineY);
            s.x = targetX;
            s.y = timelineY;
            s.state = ShapeState.IDLE;
            s.stateEndTime = performance.now() / 1000 + 999;

            if (s.eyesContainer && s.shapeDiv) {
                s.shapeDiv.appendChild(s.eyesContainer);
            }

            var visualLeft = parseFloat(s.element.style.left) || Game.Lines.projectX(targetX);
            var visualTop = parseFloat(s.element.style.top) || timelineY;
            VFX.createDropShockwaveVFX(visualLeft + 12, visualTop + 25, s.element.style.color);

            (function(shape) {
                setTimeout(function() { shape.element.style.transition = ''; }, 350);
            })(s);

            removePhantom(i);
        }

        heldShapes = [null, null];
        isHolding = false;
        updateScrubberVisual();

        setTimeout(function() {
            repositionTimeline();
            for (var i = 0; i < releasedXs.length; i++) {
                Game.Movement.abruptWakeNearby(releasedXs[i], Game.State.settings.shapes.wakeRadius);
            }
            if (Game.Target && Game.Target.checkMatches) {
                Game.Target.checkMatches();
            }
            // Refresh slot previews now that shapes are in final positions
            setTimeout(updateSlotPreviews, 300);
            scrubberBusy = false;
            updateHoveredSelection();
        }, SCRUBBER_RELEASE_DURATION);
    }

    // Show ghost previews of the shapes under the scrubber in its slots
    function updateSlotPreviews() {
        if (!scrubberEl) return;
        var slots = scrubberEl.querySelectorAll('.scrubber-slot');
        var pair = getShapesUnderScrubber();

        for (var i = 0; i < 2; i++) {
            // Clear existing preview
            var existing = slots[i].querySelector('.slot-preview');
            if (existing) existing.remove();

            if (!isHolding && pair[i]) {
                // Show a faded mini clone of the shape
                var preview = document.createElement('div');
                preview.className = 'slot-preview';
                var shapeClass = 'shape-' + pair[i].shapeName;
                var shapeClone = document.createElement('div');
                shapeClone.className = shapeClass;
                shapeClone.style.color = pair[i].element.style.color;
                preview.appendChild(shapeClone);
                slots[i].appendChild(preview);
                slots[i].style.borderColor = pair[i].element.style.color;
            } else if (!isHolding) {
                slots[i].style.borderColor = '';
            }
        }
    }

    function updateScrubberVisual() {
        if (!scrubberEl) return;
        var slots = scrubberEl.querySelectorAll('.scrubber-slot');
        for (var i = 0; i < 2; i++) {
            if (heldShapes[i]) {
                slots[i].style.borderColor = heldShapes[i].element.style.color;
                slots[i].style.backgroundColor = heldShapes[i].element.style.color;
                slots[i].classList.add('filled');
                // Remove preview when holding
                var existing = slots[i].querySelector('.slot-preview');
                if (existing) existing.remove();
            } else {
                slots[i].style.backgroundColor = '';
                slots[i].classList.remove('filled');
            }
        }
        if (isHolding) {
            scrubberEl.classList.add('active');
        } else {
            scrubberEl.classList.remove('active');
            updateSlotPreviews();
            updateHoveredSelection();
        }
    }

    function getAnchorPosition() {
        if (!hitAreaEl) return { x: 0, y: 0 };
        return {
            x: parseFloat(hitAreaEl.style.left) || Game.Lines.projectX(getScrubberCenterX()),
            y: parseFloat(hitAreaEl.style.top) || getScrubberY()
        };
    }

    function hideForCompletion() {
        if (!hitAreaEl) return getAnchorPosition();
        isReady = false;
        scrubberBusy = true;
        clearHoveredSelection();
        hitAreaEl.style.display = '';
        hitAreaEl.classList.remove('scrubber-hidden', 'scrubber-ready');
        void hitAreaEl.offsetWidth;
        hitAreaEl.classList.add('scrubber-exit');
        var anchor = getAnchorPosition();
        setTimeout(function() {
            if (hitAreaEl) {
                hitAreaEl.classList.remove('scrubber-exit');
                hitAreaEl.classList.add('scrubber-hidden');
                hitAreaEl.style.display = 'none';
            }
        }, 260);
        return anchor;
    }

    function resetForNextLevel() {
        if (!hitAreaEl) return;
        isHolding = false;
        scrubberBusy = false;
        isReady = false;
        clearHoveredSelection();
        scrubberSlotIndex = Math.floor((getLayoutCount() - 2) / 2);
        hitAreaEl.classList.remove('scrubber-exit', 'scrubber-ready');
        hitAreaEl.classList.add('scrubber-hidden');
        hitAreaEl.style.display = 'none';
        if (scrubberEl) scrubberEl.classList.remove('active');
    }

    function prepareForAutoSolve() {
        if (!hitAreaEl) return;
        for (var i = 0; i < 2; i++) {
            var s = heldShapes[i];
            if (!s) continue;
            clearShapeScrubberTimers(s);
            s._inScrubber = false;
            s._enteringScrubber = false;
            s.element.classList.remove('shape-entering-scrubber', 'shape-in-scrubber');
            if (s.eyesContainer && s.shapeDiv) {
                s.shapeDiv.appendChild(s.eyesContainer);
            }
            removePhantom(i);
        }
        heldShapes = [null, null];
        isHolding = false;
        scrubberBusy = false;
        updateScrubberVisual();
        clearHoveredSelection();
    }

    function init() {
        createScrubber();
        // Update previews after shapes finish spawning
        setTimeout(updateSlotPreviews, 2000);
    }

    function unlock() {
        if (isReady) return;
        isReady = true;
        scrubberSlotIndex = Math.floor((getLayoutCount() - 2) / 2);
        Game.Lines.focusOnPairIndex(scrubberSlotIndex);
        refreshProjectedPositions();
        hitAreaEl.style.display = '';
        hitAreaEl.classList.remove('scrubber-hidden');
        hitAreaEl.classList.remove('scrubber-ready');
        void hitAreaEl.offsetWidth;
        hitAreaEl.classList.add('scrubber-ready');
        updateSlotPreviews();
        updateHoveredSelection();
    }

    function onResize() {
        Game.Lines.focusOnPairIndex(scrubberSlotIndex);
        refreshProjectedPositions();
        if (!isHolding) updateSlotPreviews();
        updateHoveredSelection();
    }

    Game.Scrubber = {
        init: init,
        initAudio: initAudio,
        handlePointerStart: onScrubberDown,
        unlock: unlock,
        hideForCompletion: hideForCompletion,
        prepareForAutoSolve: prepareForAutoSolve,
        resetForNextLevel: resetForNextLevel,
        getAnchorPosition: getAnchorPosition,
        onResize: onResize
    };
})();

// ============================================
// SECTION 15: COMPLETION
// ============================================

(function() {
    var completed = false;
    var readyForNextLevel = false;
    var promptEl = null;
    var playheadEl = null;
    var playbackFrame = 0;
    var playbackStart = 0;
    var triggeredIndices = [];
    var anchor = { x: 0, y: 0 };
    var PLAYBACK_DURATION = 3600;

    function isComplete() {
        return completed;
    }

    function canAdvance() {
        return completed && readyForNextLevel;
    }

    function noteForShape(shapeName) {
        if (shapeName === 'circle') return 261.63;
        if (shapeName === 'triangle') return 329.63;
        if (shapeName === 'square') return 392.00;
        if (shapeName === 'flower') return 523.25;
        return 659.25;
    }

    function isCorrectShapeAtIndex(shape, index) {
        var pattern = Game.Target.pattern;
        return !!shape && !!pattern[index] && shape.shapeName === pattern[index].name;
    }

    function clearPrompt() {
        if (promptEl) {
            promptEl.remove();
            promptEl = null;
        }
    }

    function clearPlayhead() {
        if (playbackFrame) {
            cancelAnimationFrame(playbackFrame);
            playbackFrame = 0;
        }
        if (playheadEl) {
            playheadEl.remove();
            playheadEl = null;
        }
        if (!completed) {
            Game.Target.setPlaybackActive(false);
            Game.Target.resetPlaybackLights();
        }
    }

    function stopPlayback() {
        clearPlayhead();
    }

    function awakenSolvedShapes() {
        var shapes = Game.State.spawnedShapes;
        var now = performance.now() / 1000;
        var ShapeState = Game.Config.ShapeState;
        for (var i = 0; i < shapes.length; i++) {
            var s = shapes[i];
            s.lastStimulusTime = now;
            s.drowsyStartTime = 0;
            s.willSleep = false;
            s.sleepWakeTime = 0;
            if (s.sleepBubbleEl) {
                s.sleepBubbleEl.remove();
                s.sleepBubbleEl = null;
            }
            if (s.state === ShapeState.SLEEPING || s.state === ShapeState.DROWSY || s.state === ShapeState.STRETCHING) {
                s.state = ShapeState.IDLE;
                s.stateEndTime = now + 999;
            }
        }
    }

    function triggerTile(shape) {
        if (!shape) return;
        var now = performance.now() / 1000;
        shape.lastStimulusTime = now;
        if (Math.random() < 0.3) {
            shape.state = Game.Config.ShapeState.DANCING;
            shape.stateEndTime = now + 0.6;
        } else {
            shape.playbackHopHeight = Game.State.settings.shapes.hopHeight * 1.45;
            shape.state = Game.Config.ShapeState.HOPPING;
            shape.stateEndTime = now + 0.35;
        }

        Game.VFX.showSinging(shape);
        if (window.audioManager) {
            window.audioManager.play('tileNote', { freq: noteForShape(shape.shapeName), volume: 0.1, throttle: 0 });
        }
    }

    var playbackLoop = false;
    var playbackOnlyCorrect = false;

    function animatePlayback() {
        if (!playheadEl) return;
        var nowMs = performance.now();
        var progress = ((nowMs - playbackStart) % PLAYBACK_DURATION) / PLAYBACK_DURATION;
        if (completed && !readyForNextLevel && nowMs - playbackStart >= PLAYBACK_DURATION) {
            readyForNextLevel = true;
            showPrompt();
        }
        if (!playbackLoop && nowMs - playbackStart >= PLAYBACK_DURATION) {
            clearPlayhead();
            return;
        }
        var total = Game.Lines.TOTAL_SHAPES;
        var startX = Game.Lines.getSlotX(0) - 26;
        var endX = Game.Lines.getSlotX(total - 1) + 26;
        var worldX = startX + (endX - startX) * progress;

        Game.Lines.focusOnWorldX(worldX);
        Game.Lines.onResize();
        Game.Target.onResize();
        Game.Spawner.refreshProjectedShapes();
        if (promptEl) {
            promptEl.style.left = '50%';
            promptEl.style.top = (anchor.y + 34) + 'px';
        }

        playheadEl.style.left = Game.Lines.projectX(worldX) + 'px';

        var shapes = Game.State.spawnedShapes.slice().sort(function(a, b) { return a.x - b.x; });
        if (progress < 0.02) {
            triggeredIndices = [];
            Game.Target.resetPlaybackLights();
        }
        for (var i = 0; i < shapes.length; i++) {
            if (triggeredIndices[i]) continue;
            if (worldX >= shapes[i].x) {
                triggeredIndices[i] = true;
                if (!playbackOnlyCorrect || isCorrectShapeAtIndex(shapes[i], i)) {
                    triggerTile(shapes[i]);
                    Game.Target.lightPlaybackIndex(i);
                }
            }
        }

        playbackFrame = requestAnimationFrame(animatePlayback);
    }

    function showPrompt() {
        clearPrompt();
        promptEl = document.createElement('div');
        promptEl.className = 'track-fixed-prompt';
        promptEl.textContent = 'Track fixed, tap to go to next level.';
        promptEl.style.left = '50%';
        promptEl.style.top = (anchor.y + 34) + 'px';
        Game.State.spawnArea.appendChild(promptEl);
    }

    function showPlayhead(loop, onlyCorrect) {
        clearPlayhead();
        playbackLoop = !!loop;
        playbackOnlyCorrect = !!onlyCorrect;
        Game.Target.setPlaybackActive(true);
        if (window.audioManager && !window.audioManager.initialized) window.audioManager.init();
        if (window.audioManager) window.audioManager.resume();
        if (window.audioManager) {
            window.audioManager.play('shapeHappy', { volume: 0.22, throttle: 0 });
        }
        playheadEl = document.createElement('div');
        playheadEl.className = 'timeline-playhead';
        playheadEl.style.top = (Game.State.spawnArea.offsetHeight / 2 - 90) + 'px';
        playheadEl.style.height = '140px';
        Game.State.spawnArea.appendChild(playheadEl);
        triggeredIndices = [];
        playbackStart = performance.now();
        animatePlayback();
    }

    function complete() {
        if (completed) return;
        completed = true;
        readyForNextLevel = false;
        awakenSolvedShapes();
        anchor = Game.Scrubber.hideForCompletion();
        Game.Target.setPlaybackActive(true);
        showPlayhead(true, false);
    }

    function playCurrentTrack() {
        if (completed) {
            showPlayhead(true, false);
        } else {
            playbackLoop = false;
            playbackOnlyCorrect = true;
            showPlayhead(false, true);
        }
    }

    function nextLevel() {
        completed = false;
        readyForNextLevel = false;
        clearPrompt();
        clearPlayhead();
        Game.Target.setPlaybackActive(false);
        Game.Spawner.clearAllShapes();
        Game.Lines.resetSpawnIndex();
        Game.Target.init(16);
        Game.Target.onResize();
        Game.Scrubber.resetForNextLevel();
        Game.Spawner.addRandomShapes(16);
    }

    function onResize() {
        if (!completed) return;
        Game.Target.onResize();
        Game.Spawner.refreshProjectedShapes();
        if (playheadEl) {
            playheadEl.style.top = (Game.State.spawnArea.offsetHeight / 2 - 90) + 'px';
            playheadEl.style.height = '140px';
        }
        if (promptEl) {
            promptEl.style.left = '50%';
            promptEl.style.top = (anchor.y + 34) + 'px';
        }
    }

    Game.Completion = {
        isComplete: isComplete,
        canAdvance: canAdvance,
        complete: complete,
        playCurrentTrack: playCurrentTrack,
        stopPlayback: stopPlayback,
        nextLevel: nextLevel,
        onResize: onResize
    };
})();

// ============================================
// SECTION 16: INIT
// ============================================

(function() {
    var hintHidden = false;
    var controlsEl = null;

    function buildControls() {
        controlsEl = document.createElement('div');
        controlsEl.className = 'play-controls';

        var autoSolveBtn = document.createElement('button');
        autoSolveBtn.className = 'play-control-btn';
        autoSolveBtn.textContent = 'Auto Solve';
        autoSolveBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            Game.Scrubber.initAudio();
            Game.VFX.setUserInteracted();
            if (Game.Completion.isComplete()) return;
            autoSolve();
        });

        var playBtn = document.createElement('button');
        playBtn.className = 'play-control-btn';
        playBtn.textContent = 'Play';
        playBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            Game.Scrubber.initAudio();
            Game.VFX.setUserInteracted();
            Game.Completion.playCurrentTrack();
        });

        controlsEl.appendChild(autoSolveBtn);
        controlsEl.appendChild(playBtn);
        document.body.appendChild(controlsEl);
    }

    function autoSolve() {
        var State = Game.State;
        var shapes = State.spawnedShapes.slice();
        var target = Game.Target.pattern;
        var used = {};
        var now = performance.now() / 1000;
        var timelineY = State.spawnArea.offsetHeight / 2;

        Game.Completion.stopPlayback();
        Game.Scrubber.prepareForAutoSolve();

        for (var i = 0; i < target.length; i++) {
            for (var j = 0; j < shapes.length; j++) {
                if (used[j]) continue;
                if (shapes[j].shapeName !== target[i].name) continue;
                used[j] = true;

                var shape = shapes[j];
                shape.lastStimulusTime = now;
                shape.drowsyStartTime = 0;
                shape.willSleep = false;
                shape.sleepWakeTime = 0;
                if (shape.sleepBubbleEl) {
                    shape.sleepBubbleEl.remove();
                    shape.sleepBubbleEl = null;
                }
                shape.state = Game.Config.ShapeState.IDLE;
                shape.stateEndTime = now + 999;
                shape.element.style.transition = 'left 0.28s ease-out, top 0.28s ease-out';
                shape.x = Game.Lines.getSlotX(i);
                shape.y = timelineY;
                shape.element.style.left = Game.Lines.projectX(shape.x) + 'px';
                shape.element.style.top = shape.y + 'px';
                shape.element.style.zIndex = Math.floor(timelineY);

                (function(s) {
                    setTimeout(function() { s.element.style.transition = ''; }, 320);
                })(shape);
                break;
            }
        }

        setTimeout(function() {
            Game.Target.checkMatches();
        }, 340);
    }

    function hideHint() {
        if (hintHidden) return; hintHidden = true;
        var hint = document.getElementById('hint');
        if (hint) hint.classList.add('hidden');
    }

    window.addEventListener('DOMContentLoaded', function() {
        var spawnArea = document.getElementById('spawn-area');
        Game.State.spawnArea = spawnArea;

        // Init lines
        Game.Lines.init();

        buildControls();

        // Generate target pattern on the top line
        Game.Target.init(16);

        // Eye tracking on mouse/touch move
        document.addEventListener('mousemove', function(e) { Game.Eyes.trackCursor(e); });
        document.addEventListener('touchmove', function(e) { Game.Eyes.trackCursor(e); }, { passive: true });

        // Init audio on first interaction and route global scrubber controls
        spawnArea.addEventListener('mousedown', function(e) {
            if (Game.Completion.isComplete()) {
                if (Game.Completion.canAdvance()) Game.Completion.nextLevel();
                return;
            }
            Game.Scrubber.initAudio();
            Game.VFX.setUserInteracted();
            hideHint();
            Game.Scrubber.handlePointerStart(e);
        });
        spawnArea.addEventListener('touchstart', function(e) {
            if (Game.Completion.isComplete()) {
                e.preventDefault();
                if (Game.Completion.canAdvance()) Game.Completion.nextLevel();
                return;
            }
            Game.Scrubber.initAudio();
            Game.VFX.setUserInteracted();
            hideHint();
            Game.Scrubber.handlePointerStart(e);
        }, { passive: false });

        // Init scrubber
        Game.Scrubber.init();

        // Context menu suppression
        spawnArea.addEventListener('contextmenu', function(e) { e.preventDefault(); });

        // Resize handler
        window.addEventListener('resize', function() {
            Game.Collision.invalidateLayoutCache();
            Game.Lines.onResize();
            Game.Target.onResize();
            Game.Scrubber.onResize();
            Game.Completion.onResize();
        });

        // Spawn shuffled copy of target pattern on the bottom line
        Game.Spawner.addRandomShapes(16);

        // Start animation loop
        requestAnimationFrame(Game.Movement.updateShapes);
    });
})();
