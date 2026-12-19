// @ts-nocheck — lifted verbatim from ai_dj_pov_hardware_console.html (plain DOM + Web Audio).
// Changes vs. prototype: synth step-sequencer replaced by real AudioBuffer decks (section 4B),
// track pool fetched from /api/tracks, director paced by real track length.
import { analyzeFullBuffer } from 'realtime-bpm-analyzer';
import { getHarmonicScore, normalizeBpm, pickNext, tempoRate } from './mix';
import { GENRES as GENRE_LIBRARIES, GENRE_ORDER } from './genres';

const IDLE_TRACK = { id: 'idle', source: null, title: 'NO TRACK', artist: '', genre: '', artwork: null, durationSec: 0, bpm: 124, key: null, camelot: null, rootMidi: 60, colors: ['#38bdf8', '#a855f7', '#ec4899'] };
let TRACKS = [];

    // 2. BROADCAST & AGENT STATE
    const state = {
      started: false,
      muted: false,
      currentGenre: 'christmas',
      crossfader: 0, // 0 = Full Deck A, 100 = Full Deck B
      isTransitioning: false,
      scanningTrackId: null,
      played: [], // ids already aired this set
      crateMsg: '', // sticky crate error, shown when the set can't start
      kickEnergy: 0,
      beatPhase: 0,
      lastBeatTime: 0,
      fx: { flanger: false, echo: false, hpf: false },
      decks: {
        A: { track: IDLE_TRACK, isPlaying: false, bpm: 124, waveOffset: 0, eq: { low: 0, mid: 0, high: 0 }, filter: 0, buffer: null, src: null, startCtx: 0, startPos: 0, rate: 1, lastBeat: -1, playStartedAt: 0 },
        B: { track: IDLE_TRACK, isPlaying: false, bpm: 124, waveOffset: 0, eq: { low: 0, mid: 0, high: 0 }, filter: 0, buffer: null, src: null, startCtx: 0, startPos: 0, rate: 1, lastBeat: -1, playStartedAt: 0 },
      },
    };

    // 2B. STAGE LIGHTING, CO2 CRYO & CROWD VISUALS STATE
    const stageVisuals = {
      mode: 'CLUB GROOVE', // CLUB GROOVE | BUILD-UP STROBE | LASER DROP | FLANGER VORTEX | HARMONIC SWEEP
      hype: 78,
      targetHype: 78,
      strobeAlpha: 0,
      laserIntensity: 0.18,
      co2Particles: [],
      dustParticles: [],
      crowd: [],
      cameraFlashes: [],
    };

    // 3. FULL-STAGE 2-BONE IK ARM & EXPRESSIVE GESTURE STATE
    const ikState = {
      gesture: 'AIR_GROOVE',
      gestureLabel: 'AIR GROOVE BOUNCE',
      gestureSide: 'right',
      headTilt: 0,
      left: { x: 0, y: 0, targetX: 0, targetY: 0, pose: 'wave', hwOverride: false },
      right: { x: 0, y: 0, targetX: 0, targetY: 0, pose: 'wave', hwOverride: false },
    };

    function reachArmToHardware(side, elId, pose = 'pinch') {
      const pos = getStageCoords(elId);
      if (!pos) return;
      ikState[side].hwOverride = true;
      ikState[side].targetX = pos.x;
      ikState[side].targetY = pos.y;
      ikState[side].pose = pose;
      const el = document.getElementById(elId);
      if (el) el.classList.add('hw-active-focus');
    }

    function releaseArmFromHardware(side, elId) {
      ikState[side].hwOverride = false;
      const el = document.getElementById(elId);
      if (el) el.classList.remove('hw-active-focus');
    }

    function getStageCoords(elId) {
      const stage = document.getElementById('broadcastStage');
      const el = document.getElementById(elId);
      if (!stage || !el) return null;
      const sRect = stage.getBoundingClientRect();
      const eRect = el.getBoundingClientRect();
      return {
        x: eRect.left - sRect.left + eRect.width / 2,
        y: eRect.top - sRect.top + eRect.height / 2,
      };
    }

    // Analytic 2-Bone IK Solver (with safe reach clamping)
    function solveTwoBoneIK(sx, sy, tx, ty, L1, L2, bendDir) {
      const dx = tx - sx;
      const dy = ty - sy;
      const rawDist = Math.hypot(dx, dy);
      const maxReach = L1 + L2 - 2;
      const minReach = Math.abs(L1 - L2) + 4;
      const dist = Math.max(minReach, Math.min(maxReach, rawDist));

      const angleToTarget = Math.atan2(dy, dx);
      const cosAngle = Math.max(-1, Math.min(1, (L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist)));
      const elbowAngle = angleToTarget + bendDir * Math.acos(cosAngle);

      const ex = sx + Math.cos(elbowAngle) * L1;
      const ey = sy + Math.sin(elbowAngle) * L1;
      const hx = rawDist > maxReach ? sx + (dx / rawDist) * maxReach : tx;
      const hy = rawDist > maxReach ? sy + (dy / rawDist) * maxReach : ty;

      return { ex, ey, hx, hy };
    }

    // Dynamic SVG Hand Poses for Expressive DJ Choreography
    let lastHandPoseL = '';
    let lastHandPoseR = '';

    function getHandSvgMarkup(pose, side) {
      const accent = side === 'left' ? '#38bdf8' : '#ec4899';
      if (pose === 'point') {
        return `
          <circle cx="0" cy="2" r="10" fill="#181a26" stroke="${accent}" stroke-width="2" />
          <line x1="0" y1="-4" x2="0" y2="-22" stroke="#e4e4e7" stroke-width="5.5" stroke-linecap="round" />
          <circle cx="0" cy="-22" r="3" fill="${accent}" />
        `;
      }
      if (pose === 'fist') {
        return `
          <rect x="-11" y="-11" width="22" height="20" rx="7" fill="#181a26" stroke="${accent}" stroke-width="2.2" />
          <line x1="-6" y1="-4" x2="6" y2="-4" stroke="${accent}" stroke-width="2" opacity="0.7" />
        `;
      }
      if (pose === 'pinch') {
        return `
          <circle cx="0" cy="0" r="10" fill="#181a26" stroke="${accent}" stroke-width="2" />
          <circle cx="-4" cy="4" r="3.2" fill="#e4e4e7" />
          <circle cx="4" cy="4" r="3.2" fill="${accent}" />
        `;
      }
      if (pose === 'clap') {
        return `
          <ellipse cx="0" cy="0" rx="11" ry="13" fill="#181a26" stroke="${accent}" stroke-width="2.2" />
          <circle cx="0" cy="0" r="4" fill="#fde047" opacity="0.85" />
        `;
      }
      if (pose === 'earcup') {
        return `
          <rect x="-9" y="-12" width="18" height="24" rx="8" fill="#181a26" stroke="${accent}" stroke-width="2.2" />
        `;
      }
      // Default: Open expressive wave hand
      return `
        <circle cx="0" cy="3" r="10" fill="#181a26" stroke="${accent}" stroke-width="2" />
        <line x1="-7" y1="-2" x2="-11" y2="-15" stroke="#e4e4e7" stroke-width="3.5" stroke-linecap="round" />
        <line x1="-2" y1="-4" x2="-3" y2="-19" stroke="#e4e4e7" stroke-width="3.5" stroke-linecap="round" />
        <line x1="3" y1="-4" x2="4" y2="-19" stroke="#e4e4e7" stroke-width="3.5" stroke-linecap="round" />
        <line x1="8" y1="-1" x2="12" y2="-14" stroke="#e4e4e7" stroke-width="3.5" stroke-linecap="round" />
      `;
    }

    function setGesture(gestureId, label, side = 'right') {
      ikState.gesture = gestureId;
      ikState.gestureLabel = label;
      ikState.gestureSide = side;
      if (!state.isTransitioning) {
        const activeId = state.crossfader <= 50 ? 'A' : 'B';
        setOledTicker(`GESTURE: ${label} • DECK ${activeId} ON AIR`);
      }
    }

    function triggerHotKnobSpark(elId) {
      const pos = getStageCoords(elId);
      const spark = document.getElementById('sparkEffectGroup');
      if (!pos || !spark) return;
      spark.setAttribute('transform', `translate(${pos.x}, ${pos.y})`);
      spark.setAttribute('opacity', '1');
      setTimeout(() => spark.setAttribute('opacity', '0'), 280);
    }

    function updateIkArms(nowSec) {
      const sL = getStageCoords('shoulderLeftAnchor');
      const sR = getStageCoords('shoulderRightAnchor');
      const earL = getStageCoords('earcupLeftAnchor');
      const earR = getStageCoords('earcupRightAnchor');
      if (!sL || !sR) return;

      const activeDeck = state.crossfader <= 50 ? state.decks.A : state.decks.B;
      const beatFreq = (activeDeck.bpm / 60) * Math.PI * 2;
      const beatWave = Math.sin(nowSec * beatFreq);
      const halfBeatWave = Math.sin(nowSec * beatFreq * 0.5);
      const centerX = (sL.x + sR.x) / 2;
      const shoulderY = (sL.y + sR.y) / 2;

      let targetTilt = beatWave * 4.5;

      // Compute expressive gesture targets unless a hand is actively touching hardware
      if (!ikState.left.hwOverride || !ikState.right.hwOverride) {
        let lx = sL.x - 58;
        let ly = shoulderY - 35;
        let rx = sR.x + 58;
        let ry = shoulderY - 35;
        let lPose = 'wave';
        let rPose = 'wave';

        switch (ikState.gesture) {
          case 'CROWD_WAVE': {
            const sway = Math.sin(nowSec * beatFreq * 0.5) * 85;
            lx = sL.x - 45 + sway;
            ly = shoulderY - 145 - Math.cos(nowSec * beatFreq * 0.5) * 18;
            rx = sR.x + 45 + sway;
            ry = shoulderY - 145 + Math.cos(nowSec * beatFreq * 0.5) * 18;
            lPose = 'wave';
            rPose = 'wave';
            targetTilt = (sway / 85) * 10;
            break;
          }
          case 'ONE_HAND_HYPE': {
            const pump = Math.abs(beatWave) * 48;
            if (ikState.gestureSide === 'right') {
              lx = sL.x - 42;
              ly = shoulderY + 12 + beatWave * 10;
              rx = sR.x + 42 + Math.sin(nowSec * 2) * 10;
              ry = shoulderY - 125 - pump;
              lPose = 'fist';
              rPose = 'point';
              targetTilt = -7;
            } else {
              lx = sL.x - 42 + Math.sin(nowSec * 2) * 10;
              ly = shoulderY - 125 - pump;
              rx = sR.x + 42;
              ry = shoulderY + 12 + beatWave * 10;
              lPose = 'point';
              rPose = 'fist';
              targetTilt = 7;
            }
            break;
          }
          case 'HEADPHONE_CUE': {
            if (earL && ikState.gestureSide === 'left') {
              lx = earL.x - 6;
              ly = earL.y + 4;
              rx = sR.x + 55;
              ry = shoulderY + 18 + beatWave * 14;
              lPose = 'earcup';
              rPose = 'wave';
              targetTilt = -11;
            } else if (earR) {
              lx = sL.x - 55;
              ly = shoulderY + 18 + beatWave * 14;
              rx = earR.x + 6;
              ry = earR.y + 4;
              lPose = 'wave';
              rPose = 'earcup';
              targetTilt = 11;
            }
            break;
          }
          case 'T_STANCE': {
            const lift = Math.sin(nowSec * beatFreq) * 14;
            lx = sL.x - 148;
            ly = shoulderY - 46 + lift;
            rx = sR.x + 148;
            ry = shoulderY - 46 + lift;
            lPose = 'wave';
            rPose = 'wave';
            targetTilt = 0;
            break;
          }
          case 'LASSO_TWIRL': {
            const angle = nowSec * 10;
            lx = sL.x - 52;
            ly = shoulderY + 16 + beatWave * 12;
            rx = sR.x + 25 + Math.cos(angle) * 34;
            ry = shoulderY - 145 + Math.sin(angle) * 20;
            lPose = 'fist';
            rPose = 'point';
            targetTilt = -6;
            break;
          }
          case 'OVERHEAD_CLAP': {
            const spread = 8 + Math.abs(Math.sin(nowSec * beatFreq)) * 56;
            lx = centerX - spread;
            ly = shoulderY - 152;
            rx = centerX + spread;
            ry = shoulderY - 152;
            lPose = spread < 20 ? 'clap' : 'wave';
            rPose = spread < 20 ? 'clap' : 'wave';
            targetTilt = 0;
            break;
          }
          case 'AIR_GROOVE':
          default: {
            lx = sL.x - 62 + halfBeatWave * 16;
            ly = shoulderY - 22 + beatWave * 24;
            rx = sR.x + 62 - halfBeatWave * 16;
            ry = shoulderY - 22 - beatWave * 24;
            lPose = 'wave';
            rPose = 'wave';
            break;
          }
        }

        if (!ikState.left.hwOverride) {
          ikState.left.targetX = lx;
          ikState.left.targetY = ly;
          ikState.left.pose = lPose;
        }
        if (!ikState.right.hwOverride) {
          ikState.right.targetX = rx;
          ikState.right.targetY = ry;
          ikState.right.pose = rPose;
        }
      }

      // Initialize positions on first frame
      if (ikState.left.x === 0 && ikState.left.y === 0) {
        ikState.left.x = ikState.left.targetX;
        ikState.left.y = ikState.left.targetY;
        ikState.right.x = ikState.right.targetX;
        ikState.right.y = ikState.right.targetY;
      }

      // Smooth spring interpolation
      const lerp = 0.16;
      ikState.left.x += (ikState.left.targetX - ikState.left.x) * lerp;
      ikState.left.y += (ikState.left.targetY - ikState.left.y) * lerp;
      ikState.right.x += (ikState.right.targetX - ikState.right.x) * lerp;
      ikState.right.y += (ikState.right.targetY - ikState.right.y) * lerp;
      ikState.headTilt += (targetTilt - ikState.headTilt) * 0.12;

      // Solve 2-Bone IK for both arms
      const L1 = 108;
      const L2 = 112;
      const solL = solveTwoBoneIK(sL.x, sL.y, ikState.left.x, ikState.left.y, L1, L2, 1);
      const solR = solveTwoBoneIK(sR.x, sR.y, ikState.right.x, ikState.right.y, L1, L2, -1);

      // Update Left Arm SVG
      const leftUpPath = `M ${sL.x} ${sL.y} L ${solL.ex} ${solL.ey}`;
      const leftFoPath = `M ${solL.ex} ${solL.ey} L ${solL.hx} ${solL.hy}`;
      document.getElementById('leftUpperArm').setAttribute('d', leftUpPath);
      document.getElementById('leftUpperArmHighlight').setAttribute('d', leftUpPath);
      document.getElementById('leftElbowJoint').setAttribute('cx', solL.ex);
      document.getElementById('leftElbowJoint').setAttribute('cy', solL.ey);
      document.getElementById('leftForearm').setAttribute('d', leftFoPath);
      document.getElementById('leftForearmStripe').setAttribute('d', leftFoPath);

      const handL = document.getElementById('leftHandGroup');
      handL.setAttribute('transform', `translate(${solL.hx}, ${solL.hy})`);
      if (ikState.left.pose !== lastHandPoseL) {
        handL.innerHTML = getHandSvgMarkup(ikState.left.pose, 'left');
        lastHandPoseL = ikState.left.pose;
      }

      // Update Right Arm SVG
      const rightUpPath = `M ${sR.x} ${sR.y} L ${solR.ex} ${solR.ey}`;
      const rightFoPath = `M ${solR.ex} ${solR.ey} L ${solR.hx} ${solR.hy}`;
      document.getElementById('rightUpperArm').setAttribute('d', rightUpPath);
      document.getElementById('rightUpperArmHighlight').setAttribute('d', rightUpPath);
      document.getElementById('rightElbowJoint').setAttribute('cx', solR.ex);
      document.getElementById('rightElbowJoint').setAttribute('cy', solR.ey);
      document.getElementById('rightForearm').setAttribute('d', rightFoPath);
      document.getElementById('rightForearmStripe').setAttribute('d', rightFoPath);

      const handR = document.getElementById('rightHandGroup');
      handR.setAttribute('transform', `translate(${solR.hx}, ${solR.hy})`);
      if (ikState.right.pose !== lastHandPoseR) {
        handR.innerHTML = getHandSvgMarkup(ikState.right.pose, 'right');
        lastHandPoseR = ikState.right.pose;
      }

      // Animate Robot DJ Head Bob, Antenna Bounce & Mouth Pulse
      const headBob = Math.abs(beatWave) * -7 - state.kickEnergy * 6;
      const headEl = document.getElementById('djHeadGroup');
      if (headEl) {
        headEl.style.transform = `translateY(${headBob.toFixed(1)}px) rotate(${ikState.headTilt.toFixed(1)}deg)`;
      }
      const antL = document.getElementById('antennaLeft');
      const antR = document.getElementById('antennaRight');
      if (antL && antR) {
        const antBounce = Math.sin(nowSec * beatFreq * 1.0) * 7;
        antL.style.transform = `rotate(${(-antBounce).toFixed(1)}deg)`;
        antR.style.transform = `rotate(${antBounce.toFixed(1)}deg)`;
      }
      const mouthEl = document.getElementById('djMouthGroup');
      if (mouthEl) {
        const mouthScale = 1 + state.kickEnergy * 0.22;
        mouthEl.style.transform = `scaleY(${mouthScale.toFixed(2)})`;
      }
    }

    // 4. WEB AUDIO API DUAL-DECK SYNTHESIZER & LIVE BEAT FX ENGINE
    let audioCtx = null;
    let masterGain = null;
    let analyser = null;
    const deckNodes = { A: null, B: null };
    const fxNodes = {};

    function midiToFreq(m) {
      return 440 * Math.pow(2, (m - 69) / 12);
    }

    function createDeckAudioChain(deckId) {
      const gain = audioCtx.createGain();
      gain.gain.value = deckId === 'A' ? 1 : 0;

      const eqLow = audioCtx.createBiquadFilter();
      eqLow.type = 'lowshelf';
      eqLow.frequency.value = 220;

      const eqMid = audioCtx.createBiquadFilter();
      eqMid.type = 'peaking';
      eqMid.frequency.value = 1100;
      eqMid.Q.value = 1.0;

      const eqHigh = audioCtx.createBiquadFilter();
      eqHigh.type = 'highshelf';
      eqHigh.frequency.value = 4200;

      const filter = audioCtx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 20;

      eqLow.connect(eqMid);
      eqMid.connect(eqHigh);
      eqHigh.connect(filter);
      filter.connect(gain);

      return { input: eqLow, eqLow, eqMid, eqHigh, filter, gain };
    }

    // iOS: Web Audio obeys the ringer switch unless the session is 'playback' (Safari 16.4+),
    // and the context only unlocks if a sound starts inside the tap itself.
    function unlockAudio() {
      if (navigator.audioSession) navigator.audioSession.type = 'playback';
      if (audioCtx.state !== 'running') audioCtx.resume().catch(() => {});
      const blip = audioCtx.createBufferSource();
      blip.buffer = audioCtx.createBuffer(1, 1, audioCtx.sampleRate);
      blip.connect(audioCtx.destination);
      blip.start(0);
    }

    function initAudio() {
      if (audioCtx) return unlockAudio();
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AudioCtx();
      unlockAudio();
      // iOS 'interrupted' (call, Siri, app switch) or a suspended tab: resume on the next tap.
      const wake = () => { if (audioCtx.state !== 'running' && state.started) audioCtx.resume().catch(() => {}); };
      document.addEventListener('pointerdown', wake);
      document.addEventListener('visibilitychange', wake);

      masterGain = audioCtx.createGain();
      masterGain.gain.value = 0.85;

      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;

      // Master FX Bus: Dry + Flanger + Echo + Master HPF
      const fxBusIn = audioCtx.createGain();
      const masterHpf = audioCtx.createBiquadFilter();
      masterHpf.type = 'highpass';
      masterHpf.frequency.value = 20;

      // Flanger (LFO-modulated short delay)
      const flangerDelay = audioCtx.createDelay(0.05);
      flangerDelay.delayTime.value = 0.005;
      const flangerFeedback = audioCtx.createGain();
      flangerFeedback.gain.value = 0.65;
      const flangerWet = audioCtx.createGain();
      flangerWet.gain.value = 0;
      const flangerLfo = audioCtx.createOscillator();
      flangerLfo.frequency.value = 0.45;
      const flangerLfoGain = audioCtx.createGain();
      flangerLfoGain.gain.value = 0.0035;
      flangerLfo.connect(flangerLfoGain);
      flangerLfoGain.connect(flangerDelay.delayTime);
      flangerLfo.start();

      fxBusIn.connect(flangerDelay);
      flangerDelay.connect(flangerFeedback);
      flangerFeedback.connect(flangerDelay);
      flangerDelay.connect(flangerWet);
      flangerWet.connect(masterHpf);

      // Echo (Beat-synced delay)
      const echoDelay = audioCtx.createDelay(1.0);
      echoDelay.delayTime.value = 0.36;
      const echoFeedback = audioCtx.createGain();
      echoFeedback.gain.value = 0.45;
      const echoWet = audioCtx.createGain();
      echoWet.gain.value = 0;

      fxBusIn.connect(echoDelay);
      echoDelay.connect(echoFeedback);
      echoFeedback.connect(echoDelay);
      echoDelay.connect(echoWet);
      echoWet.connect(masterHpf);

      // Dry path
      fxBusIn.connect(masterHpf);
      masterHpf.connect(masterGain);
      masterGain.connect(analyser);
      analyser.connect(audioCtx.destination);

      fxNodes.flangerWet = flangerWet;
      fxNodes.echoWet = echoWet;
      fxNodes.masterHpf = masterHpf;

      // Create Deck A & Deck B Chains
      deckNodes.A = createDeckAudioChain('A');
      deckNodes.B = createDeckAudioChain('B');
      deckNodes.A.gain.connect(fxBusIn);
      deckNodes.B.gain.connect(fxBusIn);

      updateCrossfaderAudio();
    }

    function updateCrossfaderAudio() {
      if (!audioCtx || !deckNodes.A || !deckNodes.B) return;
      const x = state.crossfader / 100;
      const gainA = Math.cos(x * 0.5 * Math.PI);
      const gainB = Math.sin(x * 0.5 * Math.PI);
      deckNodes.A.gain.gain.setTargetAtTime(gainA, audioCtx.currentTime, 0.02);
      deckNodes.B.gain.gain.setTargetAtTime(gainB, audioCtx.currentTime, 0.02);
    }

    function setDeckEq(deckId, band, db) {
      state.decks[deckId].eq[band] = db;
      const indId = `indEq${deckId}${band.charAt(0).toUpperCase() + band.slice(1)}`;
      const ind = document.getElementById(indId);
      if (ind) {
        const deg = Math.max(-135, Math.min(135, db * 8));
        ind.style.transform = `rotate(${deg}deg)`;
      }
      if (audioCtx && deckNodes[deckId]) {
        const node = band === 'low' ? deckNodes[deckId].eqLow : band === 'mid' ? deckNodes[deckId].eqMid : deckNodes[deckId].eqHigh;
        node.gain.setTargetAtTime(db, audioCtx.currentTime, 0.03);
      }
    }

    function setDeckFilter(deckId, val) {
      state.decks[deckId].filter = val;
      const ind = document.getElementById(`indFilter${deckId}`);
      if (ind) {
        const deg = Math.max(-135, Math.min(135, (val / 100) * 135));
        ind.style.transform = `rotate(${deg}deg)`;
      }
      if (audioCtx && deckNodes[deckId]) {
        const freq = 20 + Math.pow(val / 100, 2) * 3200;
        deckNodes[deckId].filter.frequency.setTargetAtTime(freq, audioCtx.currentTime, 0.03);
      }
    }

    function setFxState(fxName, active) {
      state.fx[fxName] = active;
      const btnMap = { flanger: 'hwFxFlanger', echo: 'hwFxEcho', hpf: 'hwFxFilter' };
      const el = document.getElementById(btnMap[fxName]);
      if (el) {
        if (active) {
          el.className = 'py-1 rounded-lg text-center font-mono text-[9px] font-bold bg-purple-500/35 text-purple-200 border border-purple-400 shadow-[0_0_14px_rgba(168,85,247,0.55)] transition';
        } else {
          el.className = 'py-1 rounded-lg text-center font-mono text-[9px] font-bold bg-black/50 text-zinc-400 border border-white/10 transition';
        }
      }
      if (audioCtx) {
        const t = audioCtx.currentTime;
        if (fxName === 'flanger' && fxNodes.flangerWet) {
          fxNodes.flangerWet.gain.setTargetAtTime(active ? 0.65 : 0, t, 0.04);
        } else if (fxName === 'echo' && fxNodes.echoWet) {
          fxNodes.echoWet.gain.setTargetAtTime(active ? 0.48 : 0, t, 0.04);
        } else if (fxName === 'hpf' && fxNodes.masterHpf) {
          fxNodes.masterHpf.frequency.setTargetAtTime(active ? 1150 : 20, t, 0.06);
        }
      }
    }

    // 4B. REAL AUDIO DECKS — decoded AudioBuffers, beatmatched with playbackRate
    const PLAY_SECONDS = 150; // hand over after ~2.5 min on air…
    const MIX_LEAD_SECONDS = 30; // …or when this little of the track is left
    let sessionId = 0; // bumped on launch/stop so stale async work drops out

    const escapeHtml = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

    async function loadDeck(deckId, track) {
      const d = state.decks[deckId];
      const sid = sessionId;
      d.buffer = null;
      d.track = track;
      updateDeckVisuals(deckId);
      renderTrackCrate();
      const res = await fetch(`/api/stream?source=${track.source}&id=${track.id}`);
      if (!res.ok) throw new Error(`stream ${res.status}`);
      const buffer = await audioCtx.decodeAudioData(await res.arrayBuffer());
      if (!track.bpm) {
        // Jamendo has no tempo metadata: analyze once in the browser
        const reading = await analyzeFullBuffer(buffer, { tempoRange: { min: 70, max: 180 } }).catch(() => null);
        if (reading) track.bpm = normalizeBpm(reading.bpmExact, GENRE_LIBRARIES[state.currentGenre].bpmCenter);
      }
      if (sid !== sessionId || d.track !== track) return false;
      d.buffer = buffer;
      d.bpm = track.bpm ?? d.bpm;
      updateDeckVisuals(deckId);
      renderTrackCrate();
      return true;
    }

    // Track-time position, integrating a linear pitch ramp when one is running.
    function deckPosition(d) {
      if (!d.src || !audioCtx) return d.startPos;
      const dt = Math.max(0, audioCtx.currentTime - d.startCtx);
      const ramp = d.rampSec;
      if (!ramp) return d.startPos + dt * d.rate;
      if (dt >= ramp) return d.startPos + ((d.rate0 + d.rate) / 2) * ramp + (dt - ramp) * d.rate;
      const r = d.rate0 + ((d.rate - d.rate0) * dt) / ramp;
      return d.startPos + ((d.rate0 + r) / 2) * dt;
    }

    function stopDeck(deckId) {
      const d = state.decks[deckId];
      if (d.src) {
        d.src.onended = null;
        try { d.src.stop(); } catch {}
        d.src.disconnect();
        d.src = null;
      }
      d.isPlaying = false;
    }

    function playDeck(deckId, atTime, rate) {
      const d = state.decks[deckId];
      stopDeck(deckId);
      const src = audioCtx.createBufferSource();
      src.buffer = d.buffer;
      src.playbackRate.value = rate;
      src.connect(deckNodes[deckId].input);
      src.onended = () => {
        if (d.src !== src) return;
        d.src = null;
        d.isPlaying = false;
        updateDeckVisuals(deckId);
      };
      src.start(atTime, 0);
      Object.assign(d, { src, startCtx: atTime, startPos: 0, rate0: rate, rate, rampSec: 0, lastBeat: -1, playStartedAt: atTime, isPlaying: true });
      d.bpm = (d.track.bpm ?? d.bpm) * rate;
    }

    // After a mix, glide pitch back to 0% so tempo drift doesn't compound across the set.
    function releasePitch(deckId, seconds) {
      const d = state.decks[deckId];
      if (!d.src) return;
      const t = audioCtx.currentTime;
      Object.assign(d, { startPos: deckPosition(d), startCtx: t, rate0: d.rate, rate: 1, rampSec: seconds });
      d.src.playbackRate.setValueAtTime(d.rate0, t);
      d.src.playbackRate.linearRampToValueAtTime(1, t + seconds);
      d.bpm = d.track.bpm ?? d.bpm;
    }

    // ponytail: tempo-only bar alignment (assumes beat 1 at 0:00); phase-accurate needs beat tracking (essentia.js).
    function nextBarTime(deckId) {
      const d = state.decks[deckId];
      const now = audioCtx.currentTime;
      if (!d.isPlaying || !d.track.bpm) return now + 0.05;
      const bar = (4 * 60) / d.track.bpm;
      const pos = deckPosition(d);
      let wait = (Math.ceil(pos / bar) * bar - pos) / d.rate;
      if (wait < 0.1) wait += bar / d.rate;
      return now + wait;
    }

    function shouldMix() {
      const d = state.crossfader <= 50 ? state.decks.A : state.decks.B;
      if (!d.buffer || !audioCtx) return false;
      if (!d.isPlaying) return true; // track ran out
      const remaining = (d.buffer.duration - deckPosition(d)) / d.rate;
      return audioCtx.currentTime - d.playStartedAt > PLAY_SECONDS || remaining < MIX_LEAD_SECONDS;
    }

    // Cue the best harmonic match onto the idle deck, skipping tracks that fail to load.
    async function preloadStandby(deckId) {
      const other = state.decks[deckId === 'A' ? 'B' : 'A'];
      for (let tries = 0; tries < 4; tries++) {
        let next = pickNext(other.track, TRACKS, [other.track.id, ...state.played]);
        if (!next) {
          state.played = [other.track.id]; // whole crate played: start over
          next = pickNext(other.track, TRACKS, state.played);
        }
        if (!next) return false;
        try {
          return await loadDeck(deckId, next);
        } catch (e) {
          console.warn('[deck]', next.title, e);
          state.played.push(next.id);
        }
      }
      return false;
    }


    // Synthesized RGB Pad Stab
    function triggerPadStabAudio(deckId, padIdx) {
      if (!audioCtx || !masterGain || state.muted) return;
      const now = audioCtx.currentTime;
      const track = state.decks[deckId].track;
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = 'sawtooth';
      const semis = [0, 3, 7, 10, 12, 15, 19, 24][padIdx % 8];
      osc.frequency.setValueAtTime(midiToFreq(track.rootMidi + 12 + semis), now);
      osc.frequency.exponentialRampToValueAtTime(midiToFreq(track.rootMidi + semis), now + 0.22);
      g.gain.setValueAtTime(0.18, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
      osc.connect(g);
      g.connect(masterGain);
      osc.start(now);
      osc.stop(now + 0.24);
    }

    // Synthesized White-Noise CO2 Cryo Jet Hiss
    function playCo2HissAudio() {
      if (!audioCtx || !masterGain || state.muted) return;
      const duration = 1.6;
      const bufferSize = Math.floor(audioCtx.sampleRate * duration);
      const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const noise = audioCtx.createBufferSource();
      noise.buffer = buffer;

      const bandpass = audioCtx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.setValueAtTime(2400, audioCtx.currentTime);
      bandpass.frequency.exponentialRampToValueAtTime(900, audioCtx.currentTime + duration);
      bandpass.Q.value = 0.8;

      const gain = audioCtx.createGain();
      gain.gain.setValueAtTime(0.001, audioCtx.currentTime);
      gain.gain.linearRampToValueAtTime(0.24, audioCtx.currentTime + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);

      noise.connect(bandpass);
      bandpass.connect(gain);
      gain.connect(masterGain);
      noise.start();
    }

    function triggerCo2CryoJets() {
      playCo2HissAudio();
      stageVisuals.strobeAlpha = 0.55;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const emitters = [w * 0.16, w * 0.84];
      emitters.forEach((ex) => {
        for (let i = 0; i < 38; i++) {
          stageVisuals.co2Particles.push({
            x: ex + (Math.random() - 0.5) * 26,
            y: h * 0.68,
            vx: (Math.random() - 0.5) * 2.2,
            vy: -(7 + Math.random() * 9),
            radius: 14 + Math.random() * 26,
            alpha: 0.45 + Math.random() * 0.35,
            life: 1.0,
            decay: 0.012 + Math.random() * 0.014,
          });
        }
      });
    }

    // 5. STAGE HUD, COLORS, DECK VISUALS & READ-ONLY SETLIST
    function setStageLightingMode(mode, targetHype) {
      stageVisuals.mode = mode;
      if (typeof targetHype === 'number') stageVisuals.targetHype = targetHype;
      const modeEl = document.getElementById('stageHudMode');
      const dotEl = document.getElementById('stageHudDot');
      if (modeEl) modeEl.textContent = `STAGE: ${mode}`;
      if (dotEl) {
        const colorMap = {
          'CLUB GROOVE': '#38bdf8',
          'BUILD-UP STROBE': '#fbbf24',
          'LASER DROP': '#ec4899',
          'FLANGER VORTEX': '#a855f7',
          'HARMONIC SWEEP': '#34d399',
        };
        const c = colorMap[mode] || '#38bdf8';
        dotEl.style.backgroundColor = c;
        dotEl.style.boxShadow = `0 0 8px ${c}`;
      }
    }

    function updateStageColors(colors) {
      if (!colors || colors.length < 3) return;
      const root = document.documentElement;
      root.style.setProperty('--stage-c1', colors[0]);
      root.style.setProperty('--stage-c2', colors[1]);
      root.style.setProperty('--stage-c3', colors[2]);
    }

    function setOledTicker(text) {
      const el = document.getElementById('oledTicker');
      if (el) el.textContent = text;
    }

    function updateCrossfaderUI() {
      const thumb = document.getElementById('hwCrossfaderThumb');
      const label = document.getElementById('crossfaderLabel');
      const pct = Math.max(4, Math.min(96, state.crossfader));
      if (thumb) thumb.style.left = `${pct}%`;
      if (label) {
        if (state.crossfader <= 5) label.textContent = 'DECK A (100%)';
        else if (state.crossfader >= 95) label.textContent = 'DECK B (100%)';
        else label.textContent = `MIX A ${Math.round(100 - state.crossfader)}% / B ${Math.round(state.crossfader)}%`;
      }
    }

    function updateDeckVisuals(deckId) {
      const d = state.decks[deckId];
      const t = d.track;
      const keyEl = document.getElementById(`deck${deckId}KeyBadge`);
      const bpmEl = document.getElementById(`deck${deckId}BpmDisplay`);
      const platter = document.getElementById(`jogPlatter${deckId}`);
      const ring = document.getElementById(`jogRing${deckId}`);
      const art = document.getElementById(`jogArt${deckId}`);
      const playEl = document.getElementById(`hwPlay${deckId}`);

      if (keyEl) keyEl.textContent = t.key ?? '—';
      if (bpmEl) bpmEl.textContent = `${d.bpm.toFixed(1)} BPM`;
      if (art) art.style.background = t.artwork ? `center / cover no-repeat url(${JSON.stringify(t.artwork)})` : `linear-gradient(135deg, ${t.colors[0]}, ${t.colors[1]})`;

      if (platter) {
        if (d.isPlaying) platter.classList.add('spinning');
        else platter.classList.remove('spinning');
      }
      if (ring) ring.style.opacity = d.isPlaying ? '0.85' : '0.25';
      if (playEl) {
        if (d.isPlaying) {
          playEl.textContent = 'PLAY';
          playEl.className = 'py-1.5 rounded-lg text-center font-mono text-[10px] font-bold bg-emerald-500/25 text-emerald-300 border border-emerald-400/50 shadow-[0_0_12px_rgba(52,211,153,0.25)]';
        } else if (!d.buffer && t !== IDLE_TRACK) {
          playEl.textContent = 'LOADING';
          playEl.className = 'py-1.5 rounded-lg text-center font-mono text-[10px] font-bold bg-purple-500/15 text-purple-300 border border-purple-400/35 animate-pulse';
        } else {
          playEl.textContent = 'STANDBY';
          playEl.className = 'py-1.5 rounded-lg text-center font-mono text-[10px] font-bold bg-white/5 text-zinc-400 border border-white/10';
        }
      }
    }

    function renderTrackCrate() {
      const tbody = document.getElementById('trackCrateBody');
      if (!tbody) return;
      const activeDeckId = state.crossfader <= 50 ? 'A' : 'B';
      const activeTrack = state.decks[activeDeckId].track;

      if (!TRACKS.length) {
        tbody.innerHTML = `<tr><td colspan="6" class="py-4 text-center font-mono text-[11px] text-zinc-500">${state.crateMsg || (state.started ? 'AI AGENT SEARCHING THE CRATE…' : 'PICK A STATION TO LOAD THE CRATE')}</td></tr>`;
        return;
      }
      tbody.innerHTML = TRACKS.map((t) => {
        const isOnA = state.decks.A.track.id === t.id;
        const isOnB = state.decks.B.track.id === t.id;
        const isScanning = state.scanningTrackId === t.id;
        const score = t.id === activeTrack.id ? 100 : getHarmonicScore(activeTrack, t);

        let statusBadge = `<span class="px-2 py-0.5 rounded-full text-[10px] font-mono bg-white/5 text-zinc-400 border border-white/10">ANALYZED</span>`;
        if (isScanning) {
          statusBadge = `<span class="px-2 py-0.5 rounded-full text-[10px] font-mono bg-purple-500/25 text-purple-200 border border-purple-400/50 animate-pulse">SCANNING...</span>`;
        } else if (isOnA && state.decks.A.isPlaying) {
          statusBadge = `<span class="px-2 py-0.5 rounded-full text-[10px] font-mono bg-sky-500/25 text-sky-300 border border-sky-400/50">ON AIR • DECK A</span>`;
        } else if (isOnB && state.decks.B.isPlaying) {
          statusBadge = `<span class="px-2 py-0.5 rounded-full text-[10px] font-mono bg-pink-500/25 text-pink-300 border border-pink-400/50">ON AIR • DECK B</span>`;
        } else if ((isOnA || isOnB) && !state.decks[isOnA ? 'A' : 'B'].buffer) {
          statusBadge = `<span class="px-2 py-0.5 rounded-full text-[10px] font-mono bg-purple-500/25 text-purple-200 border border-purple-400/50 animate-pulse">LOADING DECK ${isOnA ? 'A' : 'B'}</span>`;
        } else if (isOnA) {
          statusBadge = `<span class="px-2 py-0.5 rounded-full text-[10px] font-mono bg-sky-500/10 text-sky-400/80 border border-sky-400/25">CUED DECK A</span>`;
        } else if (isOnB) {
          statusBadge = `<span class="px-2 py-0.5 rounded-full text-[10px] font-mono bg-pink-500/10 text-pink-400/80 border border-pink-400/25">CUED DECK B</span>`;
        }

        const scoreColor = score >= 92 ? 'text-emerald-300' : score >= 80 ? 'text-sky-300' : 'text-zinc-400';

        return `
          <tr class="${isScanning ? 'crate-scanning' : ''} transition-colors">
            <td class="py-2 pl-4">
              <div class="flex items-center gap-2.5">
                <div class="w-6 h-6 rounded-md flex-shrink-0 border border-white/15" style="background: linear-gradient(135deg, ${t.colors[0]}, ${t.colors[1]});"></div>
                <div class="min-w-0 max-w-[140px] sm:max-w-[320px] lg:max-w-none">
                  <div class="font-semibold text-zinc-100 truncate">${escapeHtml(t.title)}</div>
                  <div class="text-[10px] text-zinc-500 truncate">${escapeHtml(t.artist)}</div>
                </div>
              </div>
            </td>
            <td class="py-2 hidden sm:table-cell text-zinc-400 font-mono text-[11px]">${escapeHtml(t.genre)}</td>
            <td class="py-2 pr-3 font-mono text-zinc-200">${t.bpm ? Math.round(t.bpm) : '—'}</td>
            <td class="py-2 font-mono text-purple-300">${t.key ?? '—'}</td>
            <td class="py-2 hidden sm:table-cell font-mono font-bold ${scoreColor}">${score}%</td>
            <td class="py-2 text-right pr-4">${statusBadge}</td>
          </tr>
        `;
      }).join('');
    }

    function sleep(ms) {
      return new Promise((resolve) => setTimeout(resolve, ms));
    }

    // 6. AUTONOMOUS HARMONIC TRACK TRANSITION
    async function performAutonomousTransition() {
      if (state.isTransitioning || !state.started) return;
      state.isTransitioning = true;

      const activeId = state.crossfader <= 50 ? 'A' : 'B';
      const targetId = activeId === 'A' ? 'B' : 'A';
      const activeDeck = state.decks[activeId];
      const targetDeck = state.decks[targetId];

      // 1. Standby deck was preloaded with the best harmonic match (preloadStandby)
      if (!targetDeck.buffer) {
        state.isTransitioning = false;
        return;
      }
      const sid = sessionId;
      const chosen = targetDeck.track;
      const candidates = TRACKS.filter((t) => t.id !== activeDeck.track.id);
      candidates.sort((a, b) => getHarmonicScore(activeDeck.track, b) - getHarmonicScore(activeDeck.track, a));
      if (!candidates.length) candidates.push(chosen);

      setOledTicker(`AI SCANNING HARMONIC MATCH FOR "${activeDeck.track.title.toUpperCase()}"...`);
      for (let i = 0; i < 3; i++) {
        state.scanningTrackId = candidates[i % candidates.length].id;
        renderTrackCrate();
        await sleep(320);
      }
      state.scanningTrackId = chosen.id;
      renderTrackCrate();
      await sleep(380);
      state.scanningTrackId = null;

      // 2. Load onto target deck & cue with Headphone Earcup pose
      const rate = tempoRate(activeDeck.bpm, chosen.bpm); // beat-match via pitch fader
      targetDeck.bpm = (chosen.bpm ?? activeDeck.bpm) * rate;
      setDeckEq(targetId, 'low', -15);
      updateDeckVisuals(targetId);
      renderTrackCrate();

      const cueSide = targetId === 'B' ? 'right' : 'left';
      setGesture('HEADPHONE_CUE', `CUEING DECK ${targetId}`, cueSide);
      setOledTicker(`SYNCING DECK ${targetId}: "${chosen.title.toUpperCase()}" (${chosen.key})`);
      await sleep(950);

      // 3. Start target deck playback
      const playElId = `hwPlay${targetId}`;
      reachArmToHardware(cueSide, playElId, 'point');
      await sleep(380);
      if (sid !== sessionId) return;
      playDeck(targetId, nextBarTime(activeId), rate);
      state.played.push(chosen.id);
      updateDeckVisuals(targetId);
      renderTrackCrate();
      await sleep(350);
      releaseArmFromHardware(cueSide, playElId);

      // 4. Glide Crossfader + Bass Swap
      setOledTicker(`MIX: CROSSFADING TO DECK ${targetId} ("${chosen.title.toUpperCase()}")`);
      setStageLightingMode('HARMONIC SWEEP', 90);
      const crossArm = targetId === 'B' ? 'right' : 'left';
      reachArmToHardware(crossArm, 'hwCrossfaderWrap', 'pinch');

      const startVal = state.crossfader;
      const endVal = targetId === 'B' ? 100 : 0;
      const steps = 32;
      for (let i = 1; i <= steps; i++) {
        const progress = i / steps;
        state.crossfader = startVal + (endVal - startVal) * progress;
        updateCrossfaderUI();
        updateCrossfaderAudio();
        if (i === 16) {
          setDeckEq(activeId, 'low', -15);
          setDeckEq(targetId, 'low', 0);
        }
        await sleep(250);
      }
      if (sid !== sessionId) return;

      releaseArmFromHardware(crossArm, 'hwCrossfaderWrap');

      // 5. Finalize Transition & Celebrate with Crowd Wave + CO2 Drop Jets!
      stopDeck(activeId);
      setDeckEq(activeId, 'low', 0);
      releasePitch(targetId, 8);
      updateDeckVisuals(activeId);
      updateDeckVisuals(targetId);
      updateStageColors(chosen.colors);
      document.getElementById('oledMasterBpm').textContent = `${targetDeck.bpm.toFixed(1)} BPM`;

      state.isTransitioning = false;
      renderTrackCrate();
      preloadStandby(activeId);
      setStageLightingMode('LASER DROP', 98);
      triggerCo2CryoJets();
      setGesture('T_STANCE', 'DROP CELEBRATION (T-STANCE)');
      setTimeout(() => {
        if (!state.isTransitioning) {
          setStageLightingMode('CLUB GROOVE', 85);
          setGesture('CROWD_WAVE', 'CROWD WAVE (L↔R)');
        }
      }, 3600);
    }

    // 7. AUTONOMOUS PERFORMANCE & LIVE FX DIRECTOR
    let actionBusy = false;
    let actionCounter = 0;

    async function performAutonomousAction() {
      if (!state.started || state.isTransitioning || actionBusy) return;
      actionBusy = true;
      actionCounter++;

      // Hand over to the standby deck once the active track has run its course
      if (shouldMix()) {
        actionBusy = false;
        await performAutonomousTransition();
        return;
      }

      const activeId = state.crossfader <= 50 ? 'A' : 'B';
      const armSide = activeId === 'A' ? 'left' : 'right';
      const moves = [
        'CROWD_WAVE',
        'PAD_STAB',
        'FLANGER_LASSO',
        'BASS_CUT_DROP',
        'OVERHEAD_CLAP',
        'HOT_KNOB_FILTER',
        'ONE_HAND_HYPE',
        'JOG_NUDGE',
      ];
      const pick = moves[Math.floor(Math.random() * moves.length)];

      try {
        if (pick === 'CROWD_WAVE') {
          setStageLightingMode('CLUB GROOVE', 84);
          setGesture('CROWD_WAVE', 'CROWD WAVE (L↔R)');
          await sleep(3400);
        } else if (pick === 'ONE_HAND_HYPE') {
          setStageLightingMode('CLUB GROOVE', 88);
          setGesture('ONE_HAND_HYPE', 'ONE-HAND HYPE PUMP', Math.random() > 0.5 ? 'right' : 'left');
          await sleep(3000);
        } else if (pick === 'OVERHEAD_CLAP') {
          setStageLightingMode('BUILD-UP STROBE', 94);
          setGesture('OVERHEAD_CLAP', 'OVERHEAD BUILD-UP CLAP');
          await sleep(2800);
          setStageLightingMode('LASER DROP', 96);
          triggerCo2CryoJets();
          setGesture('T_STANCE', 'HANDS WIDE (T-STANCE)');
          await sleep(2200);
          setStageLightingMode('CLUB GROOVE', 82);
        } else if (pick === 'PAD_STAB') {
          setOledTicker(`LIVE FX: RGB PERFORMANCE PAD STABS (DECK ${activeId})`);
          for (let i = 0; i < 3; i++) {
            const padIdx = Math.floor(Math.random() * 8);
            const padId = `hwPad${activeId}${padIdx}`;
            reachArmToHardware(armSide, padId, 'point');
            await sleep(260);
            const padEl = document.getElementById(padId);
            if (padEl) padEl.classList.add('pad-hit');
            triggerPadStabAudio(activeId, padIdx);
            stageVisuals.strobeAlpha = 0.25;
            await sleep(220);
            if (padEl) padEl.classList.remove('pad-hit');
            releaseArmFromHardware(armSide, padId);
          }
          setGesture('AIR_GROOVE', 'AIR GROOVE BOUNCE');
        } else if (pick === 'FLANGER_LASSO') {
          setStageLightingMode('FLANGER VORTEX', 91);
          setOledTicker('LIVE FX: ENGAGING BEAT FLANGER + LASSO TWIRL');
          reachArmToHardware('right', 'hwFxFlanger', 'point');
          await sleep(350);
          setFxState('flanger', true);
          await sleep(250);
          releaseArmFromHardware('right', 'hwFxFlanger');
          setGesture('LASSO_TWIRL', 'THE LASSO TWIRL (FLANGER)');
          await sleep(3000);
          reachArmToHardware('right', 'hwFxFlanger', 'point');
          await sleep(320);
          setFxState('flanger', false);
          releaseArmFromHardware('right', 'hwFxFlanger');
          setStageLightingMode('CLUB GROOVE', 80);
          setGesture('AIR_GROOVE', 'AIR GROOVE BOUNCE');
        } else if (pick === 'BASS_CUT_DROP') {
          const knobId = `hwEq${activeId}Low`;
          setStageLightingMode('BUILD-UP STROBE', 92);
          setOledTicker(`LIVE EQ: CUTTING LOW BASS ON DECK ${activeId}`);
          reachArmToHardware(armSide, knobId, 'pinch');
          await sleep(350);
          setDeckEq(activeId, 'low', -16);
          await sleep(1600);
          setOledTicker(`LIVE EQ: BASS DROP ON DECK ${activeId}!`);
          setDeckEq(activeId, 'low', 0);
          triggerHotKnobSpark(knobId);
          releaseArmFromHardware(armSide, knobId);
          setStageLightingMode('LASER DROP', 97);
          triggerCo2CryoJets();
          setGesture('ONE_HAND_HYPE', 'BASS DROP HYPE', armSide === 'left' ? 'right' : 'left');
          await sleep(2400);
          setStageLightingMode('CLUB GROOVE', 82);
        } else if (pick === 'HOT_KNOB_FILTER') {
          const fltId = `hwFilter${activeId}`;
          setStageLightingMode('HARMONIC SWEEP', 89);
          setOledTicker(`LIVE FX: HIGH-PASS FILTER SWEEP (DECK ${activeId})`);
          reachArmToHardware(armSide, fltId, 'pinch');
          await sleep(300);
          for (let v = 10; v <= 85; v += 15) {
            setDeckFilter(activeId, v);
            await sleep(220);
          }
          setDeckFilter(activeId, 0);
          triggerHotKnobSpark(fltId);
          releaseArmFromHardware(armSide, fltId);
          setGesture('ONE_HAND_HYPE', 'HOT-KNOB FLICK!', armSide);
          await sleep(1800);
          setStageLightingMode('CLUB GROOVE', 80);
        } else if (pick === 'JOG_NUDGE') {
          const jogId = `hwJog${activeId}`;
          setOledTicker(`SYNC: PHASE-NUDGING JOG WHEEL ${activeId}`);
          reachArmToHardware(armSide, jogId, 'wave');
          await sleep(900);
          releaseArmFromHardware(armSide, jogId);
          setGesture('AIR_GROOVE', 'AIR GROOVE BOUNCE');
        }
      } finally {
        actionBusy = false;
      }
    }

    // 8. FULL-STAGE LIGHTING, BACKSTAGE LED WALL, CO2 & REACTIVE CROWD CANVASES
    function resizeCanvases() {
      const stageCanvas = document.getElementById('stageLightingCanvas');
      const crowdCanvas = document.getElementById('crowdCanvas');
      if (stageCanvas) {
        stageCanvas.width = window.innerWidth;
        stageCanvas.height = window.innerHeight;
      }
      if (crowdCanvas) {
        crowdCanvas.width = window.innerWidth;
        crowdCanvas.height = Math.min(280, Math.floor(window.innerHeight * 0.36));
      }
      // Shrink the fixed-width console to fit phones/tablets; zoom keeps getBoundingClientRect (arm IK targets) in sync
      const xdj = document.getElementById('xdjConsole');
      if (xdj?.parentElement?.clientWidth) xdj.style.zoom = String(Math.min(1, xdj.parentElement.clientWidth / 940));
      ['waveCanvasA', 'waveCanvasB'].forEach((id) => {
        const c = document.getElementById(id);
        if (c && c.parentElement) {
          c.width = Math.max(180, c.clientWidth);
          c.height = Math.max(24, c.clientHeight);
        }
      });
      initStageVisuals();
    }

    function initStageVisuals() {
      const w = window.innerWidth;
      const h = window.innerHeight;

      // Atmospheric floating dust motes
      stageVisuals.dustParticles = Array.from({ length: 45 }, () => ({
        x: Math.random() * w,
        y: Math.random() * h * 0.78,
        vx: (Math.random() - 0.5) * 0.35,
        vy: -0.15 - Math.random() * 0.3,
        r: 1 + Math.random() * 2,
        a: 0.15 + Math.random() * 0.35,
      }));

      // Foreground Crowd Silhouettes (Left & Right clusters leaving center console clear)
      const crowd = [];
      const crowdH = Math.min(280, Math.floor(h * 0.36));
      const addPerson = (xNorm, scale) => {
        crowd.push({
          x: xNorm * w,
          baseY: crowdH + 14,
          scale,
          phase: Math.random() * Math.PI * 2,
          hasGlowstick: Math.random() > 0.45,
          hasPhone: Math.random() > 0.72,
          stickColor: ['#38bdf8', '#ec4899', '#a855f7', '#34d399'][Math.floor(Math.random() * 4)],
        });
      };

      // Left crowd edge (0% to 22% width)
      for (let i = 0; i < 11; i++) {
        addPerson(0.01 + (i / 10) * 0.21, 0.72 + Math.random() * 0.45);
      }
      // Right crowd edge (78% to 99% width)
      for (let i = 0; i < 11; i++) {
        addPerson(0.78 + (i / 10) * 0.21, 0.72 + Math.random() * 0.45);
      }
      stageVisuals.crowd = crowd;
    }

    function drawWaveform(canvasId, deckId, color) {
      const canvas = document.getElementById(canvasId);
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const d = state.decks[deckId];
      if (d.isPlaying && state.started) {
        d.waveOffset += (d.bpm / 60) * 1.4;
      }

      const mid = h / 2;
      const bars = Math.floor(w / 4);
      ctx.fillStyle = color;

      for (let i = 0; i < bars; i++) {
        const idx = i + Math.floor(d.waveOffset);
        const env = 0.28 + 0.55 * Math.abs(Math.sin(idx * 0.22) * Math.cos(idx * 0.09));
        const kickBoost = idx % 8 === 0 ? 1.25 : 0.85;
        const barH = Math.min(h - 4, env * kickBoost * (h * 0.82));
        ctx.globalAlpha = d.isPlaying ? 0.85 : 0.28;
        ctx.fillRect(i * 4, mid - barH / 2, 2.5, barH);
      }

      // Playhead center line
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(w * 0.25, 0, 1.5, h);
    }

    function renderStageLighting(nowSec, freqData) {
      const canvas = document.getElementById('stageLightingCanvas');
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const style = getComputedStyle(document.documentElement);
      const c1 = style.getPropertyValue('--stage-c1').trim() || '#38bdf8';
      const c2 = style.getPropertyValue('--stage-c2').trim() || '#a855f7';
      const c3 = style.getPropertyValue('--stage-c3').trim() || '#ec4899';

      // 1. Backstage Club LED Visualizer Wall (behind DJ)
      const wallW = Math.min(w * 0.72, 920);
      const wallH = Math.min(h * 0.34, 260);
      const wallX = (w - wallW) / 2;
      const wallY = 38;

      ctx.save();
      const numBars = 36;
      const barW = wallW / numBars;
      for (let i = 0; i < numBars; i++) {
        const bin = freqData ? freqData[Math.floor((i / numBars) * 64)] / 255 : 0.25 + 0.2 * Math.sin(nowSec * 4 + i);
        const val = Math.max(0.08, bin * (0.75 + state.kickEnergy * 0.55));
        const bh = val * wallH;
        const grad = ctx.createLinearGradient(0, wallY + wallH - bh, 0, wallY + wallH);
        grad.addColorStop(0, i % 3 === 0 ? c1 : i % 3 === 1 ? c2 : c3);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.globalAlpha = 0.22 + val * 0.26;
        ctx.fillRect(wallX + i * barW + 2, wallY + wallH - bh, barW - 4, bh);
      }

      // Concentric Kick-Pulse Rings behind DJ
      const ringR = 55 + state.kickEnergy * 95;
      ctx.strokeStyle = c2;
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.14 + state.kickEnergy * 0.28;
      ctx.beginPath();
      ctx.arc(w / 2, wallY + wallH * 0.62, ringR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // 2. Overhead Metallic Truss & 8 Moving-Head Volumetric Beams
      ctx.save();
      ctx.fillStyle = 'rgba(18, 20, 28, 0.85)';
      ctx.fillRect(0, 0, w, 14);
      const numHeads = 8;
      for (let i = 0; i < numHeads; i++) {
        const hx = ((i + 0.5) / numHeads) * w;
        const sweep = Math.sin(nowSec * (1.2 + (i % 3) * 0.35) + i * 0.9) * 0.42;
        const beamLen = h * 0.85;
        const bx = hx + Math.sin(sweep) * beamLen;
        const by = Math.cos(sweep) * beamLen;

        const beamGrad = ctx.createLinearGradient(hx, 14, bx, by);
        const col = i % 3 === 0 ? c1 : i % 3 === 1 ? c2 : c3;
        beamGrad.addColorStop(0, col);
        beamGrad.addColorStop(1, 'rgba(0,0,0,0)');

        ctx.fillStyle = beamGrad;
        ctx.globalAlpha = 0.08 + state.kickEnergy * 0.08;
        ctx.beginPath();
        ctx.moveTo(hx - 6, 14);
        ctx.lineTo(hx + 6, 14);
        ctx.lineTo(bx + 75, by);
        ctx.lineTo(bx - 75, by);
        ctx.closePath();
        ctx.fill();

        // Fixture LED dot
        ctx.globalAlpha = 0.85;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(hx, 13, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 3. Geometric Laser Fans (Boosted during LASER DROP & FLANGER VORTEX)
      const laserBoost = stageVisuals.mode === 'LASER DROP' ? 0.65 : stageVisuals.mode === 'FLANGER VORTEX' ? 0.45 : 0.16;
      ctx.save();
      ctx.lineWidth = 1.4;
      const originX = w / 2;
      const originY = 18;
      for (let i = -4; i <= 4; i++) {
        const angle = (i * 0.17) + Math.sin(nowSec * 1.8 + i) * 0.12;
        ctx.strokeStyle = i % 2 === 0 ? c1 : c3;
        ctx.globalAlpha = laserBoost * (0.55 + state.kickEnergy * 0.45);
        ctx.beginPath();
        ctx.moveTo(originX, originY);
        ctx.lineTo(originX + Math.sin(angle) * w * 0.8, originY + Math.cos(angle) * h * 0.75);
        ctx.stroke();
      }
      ctx.restore();

      // 4. Floating Atmospheric Dust Motes
      ctx.save();
      stageVisuals.dustParticles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < 0) p.y = h * 0.78;
        if (p.x < 0) p.x = w;
        if (p.x > w) p.x = 0;
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = p.a;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();

      // 5. CO2 Cryo Smoke Plumes
      if (stageVisuals.co2Particles.length > 0) {
        ctx.save();
        for (let i = stageVisuals.co2Particles.length - 1; i >= 0; i--) {
          const p = stageVisuals.co2Particles[i];
          p.x += p.vx;
          p.y += p.vy;
          p.vy *= 0.965;
          p.radius += 1.4;
          p.life -= p.decay;
          if (p.life <= 0) {
            stageVisuals.co2Particles.splice(i, 1);
            continue;
          }
          const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.radius);
          g.addColorStop(0, `rgba(224, 242, 254, ${p.alpha * p.life})`);
          g.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 6. Tasteful Beat-Synced Strobe Flash
      if (stageVisuals.mode === 'BUILD-UP STROBE' && state.kickEnergy > 0.75) {
        stageVisuals.strobeAlpha = Math.max(stageVisuals.strobeAlpha, 0.22);
      }
      if (stageVisuals.strobeAlpha > 0.005) {
        ctx.fillStyle = `rgba(255, 255, 255, ${stageVisuals.strobeAlpha})`;
        ctx.fillRect(0, 0, w, h);
        stageVisuals.strobeAlpha *= 0.86;
      }
    }

    function renderCrowd(nowSec) {
      const canvas = document.getElementById('crowdCanvas');
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const activeDeck = state.crossfader <= 50 ? state.decks.A : state.decks.B;
      const beatFreq = (activeDeck.bpm / 60) * Math.PI * 2;
      const isWave = ikState.gesture === 'CROWD_WAVE';
      const isDrop = stageVisuals.mode === 'LASER DROP' || ikState.gesture === 'T_STANCE';

      const style = getComputedStyle(document.documentElement);
      const rimColor = style.getPropertyValue('--stage-c1').trim() || '#38bdf8';

      stageVisuals.crowd.forEach((p) => {
        const bounceAmp = isDrop ? 16 : 7;
        const bounce = Math.abs(Math.sin(nowSec * beatFreq * 0.5 + p.phase)) * bounceAmp + state.kickEnergy * 6;
        const swayX = isWave ? Math.sin(nowSec * beatFreq * 0.5) * 18 : Math.sin(nowSec * 2 + p.phase) * 3;
        const px = p.x + swayX;
        const py = p.baseY - bounce;
        const s = p.scale;

        ctx.save();
        ctx.translate(px, py);

        // Raised Arms
        ctx.strokeStyle = '#07080d';
        ctx.lineWidth = 10 * s;
        ctx.lineCap = 'round';
        const armWave = Math.sin(nowSec * beatFreq * 0.5 + p.phase) * 12;
        ctx.beginPath();
        ctx.moveTo(-16 * s, -48 * s);
        ctx.lineTo(-26 * s + armWave, -95 * s);
        ctx.moveTo(16 * s, -48 * s);
        ctx.lineTo(26 * s - armWave, -95 * s);
        ctx.stroke();

        // Glowstick or Phone Screen
        if (p.hasGlowstick) {
          ctx.strokeStyle = p.stickColor;
          ctx.lineWidth = 3.5 * s;
          ctx.shadowColor = p.stickColor;
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.moveTo(26 * s - armWave, -95 * s);
          ctx.lineTo(30 * s - armWave, -112 * s);
          ctx.stroke();
          ctx.shadowBlur = 0;
        } else if (p.hasPhone) {
          ctx.fillStyle = '#e0f2fe';
          ctx.fillRect(-31 * s + armWave, -108 * s, 9 * s, 13 * s);
        }

        // Shoulders & Torso Silhouette with Neon Rim Highlight
        ctx.fillStyle = '#06070b';
        ctx.strokeStyle = rimColor;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(0, -18 * s, 28 * s, 42 * s, 0, Math.PI, 0);
        ctx.lineTo(28 * s, 25);
        ctx.lineTo(-28 * s, 25);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 0.45 + state.kickEnergy * 0.35;
        ctx.stroke();

        // Head Silhouette
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(0, -68 * s, 17 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.55 + state.kickEnergy * 0.35;
        ctx.stroke();

        ctx.restore();
      });
    }

    // 9. MAIN ANIMATION LOOP
    let freqArray = null;

    function mainLoop(ts) {
      const nowSec = ts / 1000;

      // Decay kick pulse
      state.kickEnergy *= 0.88;
      const primary = state.crossfader <= 50 ? state.decks.A : state.decks.B;
      if (primary.isPlaying && primary.track.bpm) {
        const beat = Math.floor((deckPosition(primary) * primary.track.bpm) / 60);
        if (beat !== primary.lastBeat) {
          primary.lastBeat = beat;
          state.kickEnergy = 1;
        }
      }
      document.documentElement.style.setProperty('--kick-pulse', state.kickEnergy.toFixed(3));

      // Smoothly update Crowd Hype HUD
      stageVisuals.hype += (stageVisuals.targetHype - stageVisuals.hype) * 0.04;
      const hypeEl = document.getElementById('stageHudHype');
      if (hypeEl) hypeEl.textContent = `${Math.round(stageVisuals.hype + state.kickEnergy * 4)}%`;

      // Read Web Audio frequency spectrum & update Stereo LED VU meters
      if (analyser) {
        if (!freqArray) freqArray = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(freqArray);
        let sumL = 0;
        let sumR = 0;
        for (let i = 0; i < 24; i++) sumL += freqArray[i];
        for (let i = 12; i < 36; i++) sumR += freqArray[i];
        const vuL = Math.min(100, Math.max(12, (sumL / (24 * 255)) * 135));
        const vuR = Math.min(100, Math.max(12, (sumR / (24 * 255)) * 135));
        const vuElL = document.getElementById('vuMeterL');
        const vuElR = document.getElementById('vuMeterR');
        if (vuElL) vuElL.style.height = `${vuL}%`;
        if (vuElR) vuElR.style.height = `${vuR}%`;
      }

      // Render OLED waveforms, 2-bone IK arms, stage lights & reactive crowd
      drawWaveform('waveCanvasA', 'A', '#38bdf8');
      drawWaveform('waveCanvasB', 'B', '#f472b6');
      updateIkArms(nowSec);
      renderStageLighting(nowSec, freqArray);
      renderCrowd(nowSec);

      requestAnimationFrame(mainLoop);
    }
    // 10. YOUTUBE MUSIC LANDING PAGE & GENRE LAUNCHER
    let activeFilterPill = 'all';
    let autonomousIntervalId = null;

    function renderLandingCards() {
      const grid = document.getElementById('genreCardsGrid');
      const countLabel = document.getElementById('genreCountLabel');
      const searchEl = document.getElementById('genreSearchInput');
      if (!grid) return;

      const query = (searchEl ? searchEl.value : '').trim().toLowerCase();
      const visibleGenres = GENRE_ORDER.map((id) => GENRE_LIBRARIES[id]).filter((g) => {
        const matchesPill = activeFilterPill === 'all' || g.id === activeFilterPill;
        if (!matchesPill) return false;
        if (!query) return true;
        return (
          g.name.toLowerCase().includes(query) ||
          g.subtitle.toLowerCase().includes(query) ||
          g.tags.some((t) => t.includes(query))
        );
      });

      if (countLabel) {
        countLabel.textContent = `${visibleGenres.length} Station${visibleGenres.length === 1 ? '' : 's'} Ready`;
      }

      if (visibleGenres.length === 0) {
        grid.innerHTML = `
          <div class="col-span-full py-12 text-center rounded-2xl bg-white/[0.03] border border-white/10">
            <p class="text-sm font-semibold text-zinc-200">No genres matched "${query}"</p>
            <p class="text-xs text-zinc-500 mt-1">Try searching Christmas, Cumbias, Techno, Dance, Chill, or House.</p>
          </div>
        `;
        return;
      }

      grid.innerHTML = visibleGenres.map((g) => {
        const previewTracks = g.jamendo ? 'Audius + Jamendo live crate' : 'Audius live crate';
        return `
          <article data-genre-launch="${g.id}" class="ytm-card rounded-2xl p-4 flex flex-col gap-3.5 cursor-pointer group">
            <!-- Cover Art Tile -->
            <div class="relative h-40 rounded-xl bg-gradient-to-br ${g.gradient} p-4 flex flex-col justify-between overflow-hidden shadow-lg">
              <div class="flex items-center justify-between">
                <span class="px-2.5 py-0.5 rounded-full bg-black/45 backdrop-blur-md text-[10px] font-mono font-bold tracking-wider text-white border border-white/15">
                  ${g.badge}
                </span>
                <span class="text-[10px] font-mono font-bold text-white/90 bg-black/35 px-2 py-0.5 rounded-md">
                  ${g.bpmRange}
                </span>
              </div>
              <div class="text-5xl drop-shadow-[0_10px_20px_rgba(0,0,0,0.45)] group-hover:scale-110 transition-transform duration-300">
                ${g.emoji}
              </div>
              <div class="flex items-center justify-between">
                <span class="text-xs font-mono uppercase tracking-widest text-white/90 font-bold">
                  AI DJ LIVE MIX
                </span>
                <div class="ytm-play-fab w-11 h-11 rounded-full bg-white text-zinc-950 flex items-center justify-center shadow-[0_8px_24px_rgba(0,0,0,0.55)]">
                  <svg class="w-5 h-5 ml-0.5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
                </div>
              </div>
            </div>

            <!-- Metadata -->
            <div class="space-y-1">
              <div class="flex items-center justify-between gap-2">
                <h3 class="text-lg font-extrabold text-white tracking-tight">${g.name}</h3>
                <span class="text-[10px] font-mono text-zinc-400">LIVE SEARCH</span>
              </div>
              <p class="text-xs text-zinc-400 leading-relaxed line-clamp-2">${g.subtitle}</p>
              <p class="text-[11px] font-mono text-zinc-500 truncate pt-1">
                Source: ${previewTracks}
              </p>
            </div>
          </article>
        `;
      }).join('');

      grid.querySelectorAll('[data-genre-launch]').forEach((card) => {
        card.addEventListener('click', () => {
          launchGenreSet(card.getAttribute('data-genre-launch'));
        });
      });
    }

    function launchGenreSet(genreId) {
      const lib = GENRE_LIBRARIES[genreId] || GENRE_LIBRARIES.christmas;
      state.currentGenre = lib.id;
      TRACKS = [];
      state.played = [];
      state.crateMsg = '';
      const sid = ++sessionId;

      // Reset console: both decks empty until the agent's crate search returns
      state.isTransitioning = false;
      actionBusy = false;
      actionCounter = 0;
      state.crossfader = 0;
      initAudio(); // must run inside the click gesture (autoplay policy)
      ['A', 'B'].forEach((id) => {
        stopDeck(id);
        Object.assign(state.decks[id], { track: IDLE_TRACK, buffer: null, bpm: lib.bpmCenter });
      });
      if (masterGain && audioCtx) {
        state.muted = false;
        masterGain.gain.setTargetAtTime(0.85, audioCtx.currentTime, 0.05);
      }

      setFxState('flanger', false);
      setFxState('echo', false);
      setFxState('hpf', false);
      setDeckEq('A', 'low', 0);
      setDeckEq('B', 'low', 0);
      setDeckFilter('A', 0);
      setDeckFilter('B', 0);
      updateCrossfaderUI();
      updateCrossfaderAudio();
      updateDeckVisuals('A');
      updateDeckVisuals('B');
      updateStageColors([lib.accent, '#a855f7', '#38bdf8']);
      document.getElementById('oledMasterBpm').textContent = `${lib.bpmCenter.toFixed(1)} BPM`;

      // Update top-right pill & reveal Live Stage HUD
      const genrePill = document.getElementById('activeGenrePillText');
      if (genrePill) genrePill.textContent = `${lib.emoji} ${lib.name.toUpperCase()}`;
      document.getElementById('stageHudPill')?.classList.remove('hidden');
      document.getElementById('stageTopControls')?.classList.remove('hidden');

      // Reset audio toggle dot to active
      const dot = document.getElementById('audioToggleDot');
      const txt = document.getElementById('audioToggleText');
      if (dot && txt) {
        dot.className = 'w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]';
        txt.textContent = 'LIVE AUDIO';
      }

      // Smoothly hide YouTube Music landing page
      const landing = document.getElementById('ytmLanding');
      if (landing) {
        landing.style.opacity = '0';
        setTimeout(() => landing.classList.add('hidden'), 420);
      }

      state.started = true;
      renderTrackCrate();
      setOledTicker(`AI AGENT SEARCHING ${lib.name.toUpperCase()} CRATE…`);
      startSet(lib, sid);
      setStageLightingMode('CLUB GROOVE', 82);
      setGesture('CROWD_WAVE', 'CROWD WAVE (L↔R)');
      triggerCo2CryoJets();

      if (!autonomousIntervalId) {
        autonomousIntervalId = setInterval(performAutonomousAction, 4800);
      }
    }

    function crateFail(msg) {
      TRACKS = [];
      state.crateMsg = msg;
      setOledTicker(msg);
      renderTrackCrate();
    }

    async function startSet(lib, sid) {
      try {
        const res = await fetch(`/api/tracks?genre=${lib.id}`);
        if (sid !== sessionId) return;
        if (res.status === 503) return crateFail(`NO PLAYABLE ${lib.name.toUpperCase()} TRACKS RIGHT NOW — TRY AGAIN OR ANOTHER STATION`);
        if (!res.ok) throw new Error(`tracks ${res.status}`);
        const tracks = await res.json();
        if (sid !== sessionId) return;
        TRACKS = tracks;
        renderTrackCrate();
        if (!TRACKS.length) return crateFail(`NO PLAYABLE ${lib.name.toUpperCase()} TRACKS RIGHT NOW — TRY AGAIN OR ANOTHER STATION`);

        // Open with any of the first few results, skipping ones that fail to load
        const order = [...TRACKS].sort(() => Math.random() - 0.5);
        for (const first of order.slice(0, 4)) {
          setOledTicker(`LOADING DECK A: "${first.title.toUpperCase()}"`);
          try {
            if (!(await loadDeck('A', first))) return; // session changed mid-load
          } catch (e) {
            console.warn('[deck]', first.title, e);
            continue;
          }
          playDeck('A', audioCtx.currentTime + 0.05, 1);
          state.played = [first.id];
          updateDeckVisuals('A');
          updateStageColors(first.colors);
          document.getElementById('oledMasterBpm').textContent = `${state.decks.A.bpm.toFixed(1)} BPM`;
          setOledTicker(`LIVE SET: ${lib.name.toUpperCase()} • "${first.title.toUpperCase()}"`);
          renderTrackCrate();
          preloadStandby('B');
          return;
        }
        crateFail('STREAMS UNAVAILABLE — TRY ANOTHER STATION');
      } catch (e) {
        console.error('[set]', e);
        if (sid === sessionId) crateFail('CRATE SEARCH FAILED — CHECK CONNECTION');
      }
    }

    function returnToLanding() {
      state.started = false;
      if (masterGain && audioCtx) {
        masterGain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.08);
      }
      document.getElementById('stageHudPill')?.classList.add('hidden');
      document.getElementById('stageTopControls')?.classList.add('hidden');

      const landing = document.getElementById('ytmLanding');
      if (landing) {
        landing.classList.remove('hidden');
        requestAnimationFrame(() => {
          landing.style.opacity = '1';
        });
      }
    }

    function stopLiveSessionAndReturn() {
      // 1. Halt autonomous director loop and session state
      state.started = false;
      state.isTransitioning = false;
      actionBusy = false;
      if (autonomousIntervalId) {
        clearInterval(autonomousIntervalId);
        autonomousIntervalId = null;
      }

      // 2. Stop both decks, clear active FX & hardware focus halos
      sessionId++;
      stopDeck('A');
      stopDeck('B');
      setFxState('flanger', false);
      setFxState('echo', false);
      setFxState('hpf', false);
      ikState.left.hwOverride = false;
      ikState.right.hwOverride = false;
      document.querySelectorAll('.hw-active-focus').forEach((el) => el.classList.remove('hw-active-focus'));
      updateDeckVisuals('A');
      updateDeckVisuals('B');
      renderTrackCrate();

      // 3. Smoothly silence master audio
      if (masterGain && audioCtx) {
        masterGain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.06);
      }

      // 4. Hide live stage HUD/controls & return to the YouTube Music genre menu
      document.getElementById('stageHudPill')?.classList.add('hidden');
      document.getElementById('stageTopControls')?.classList.add('hidden');

      const landing = document.getElementById('ytmLanding');
      if (landing) {
        landing.classList.remove('hidden');
        requestAnimationFrame(() => {
          landing.style.opacity = '1';
        });
      }
    }

    let booted = false; // React StrictMode mounts twice in dev
    export function boot() {
    window.addEventListener('resize', resizeCanvases);

    const heroChristmasBtn = document.getElementById('heroChristmasBtn');
    if (heroChristmasBtn) {
      heroChristmasBtn.addEventListener('click', () => launchGenreSet('christmas'));
    }

    const stopSessionBtn = document.getElementById('stopSessionBtn');
    if (stopSessionBtn) {
      stopSessionBtn.addEventListener('click', stopLiveSessionAndReturn);
    }

    const genreSearchInput = document.getElementById('genreSearchInput');
    if (genreSearchInput) {
      genreSearchInput.addEventListener('input', renderLandingCards);
    }

    document.querySelectorAll('.ytm-filter-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        activeFilterPill = pill.getAttribute('data-filter') || 'all';
        document.querySelectorAll('.ytm-filter-pill').forEach((p) => p.classList.remove('ytm-pill-active'));
        pill.classList.add('ytm-pill-active');
        renderLandingCards();
      });
    });

    const audioToggleBtn = document.getElementById('audioToggleBtn');
    if (audioToggleBtn) {
      audioToggleBtn.addEventListener('click', () => {
        state.muted = !state.muted;
        if (masterGain && audioCtx) {
          masterGain.gain.setTargetAtTime(state.muted ? 0 : 0.85, audioCtx.currentTime, 0.04);
        }
        const dot = document.getElementById('audioToggleDot');
        const txt = document.getElementById('audioToggleText');
        if (dot && txt) {
          if (state.muted) {
            dot.className = 'w-2 h-2 rounded-full bg-zinc-500';
            txt.textContent = 'MUTED';
          } else {
            dot.className = 'w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]';
            txt.textContent = 'LIVE AUDIO';
          }
        }
      });
    }

    if (booted) return;
    booted = true;
    {
      resizeCanvases();
      renderLandingCards();
      updateCrossfaderUI();
      updateDeckVisuals('A');
      updateDeckVisuals('B');
      updateStageColors(IDLE_TRACK.colors);
      renderTrackCrate();
      requestAnimationFrame(mainLoop);
    }
    }
