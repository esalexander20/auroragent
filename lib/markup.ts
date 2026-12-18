// Static stage markup lifted from ai_dj_pov_hardware_console.html. Trusted, no user data;
// lib/engine.js drives it by element id.
export const MARKUP = `
  <!-- Dynamic Club Stage Background & Spotlights -->
  <div id="stageBg" class="stage-bg"></div>
  <div class="spotlight-beam beam-left"></div>
  <div class="spotlight-beam beam-center"></div>
  <div class="spotlight-beam beam-right"></div>

  <!-- Full-Stage Audio-Reactive Lighting, LED Visualizer Wall, Lasers & CO2 Jets -->
  <canvas id="stageLightingCanvas"></canvas>

  <!-- Reactive Foreground Crowd Silhouettes (Rim-Lit, Synced to DJ Choreography) -->
  <canvas id="crowdCanvas"></canvas>

  <!-- Top-Left Read-Only Stage Lighting & Crowd Hype HUD -->
  <div id="stageHudPill" class="hidden max-md:!hidden fixed top-3.5 left-4 z-40 pointer-events-none px-3.5 py-1.5 rounded-full bg-black/65 backdrop-blur-md border border-white/15 flex items-center gap-2.5 font-mono text-[10px] font-bold tracking-wider text-zinc-200 shadow-lg">
    <span id="stageHudDot" class="w-2 h-2 rounded-full bg-sky-400 shadow-[0_0_8px_#38bdf8] animate-pulse"></span>
    <span id="stageHudMode" class="text-sky-300">STAGE: CLUB GROOVE</span>
    <span class="text-zinc-600">//</span>
    <span class="text-zinc-400">CROWD HYPE: <span id="stageHudHype" class="text-pink-300">78%</span></span>
  </div>

  <!-- ======================================================================= -->
  <!-- TOP-RIGHT STAGE CONTROLS: GENRE BADGE + AUDIO TOGGLE + STOP LIVE        -->
  <!-- ======================================================================= -->
  <div id="stageTopControls" class="hidden fixed top-3.5 right-4 z-40 flex items-center gap-2">
    <div class="hidden sm:flex px-3 py-1.5 rounded-full bg-black/65 backdrop-blur-md border border-white/15 items-center gap-1.5 font-mono text-[10px] font-bold tracking-wider text-zinc-300 shadow-lg pointer-events-none">
      <span id="activeGenrePillText">LIVE SET</span>
    </div>
    <button id="audioToggleBtn" class="px-3 py-1.5 rounded-full bg-black/65 hover:bg-black/85 backdrop-blur-md border border-white/15 flex items-center gap-2 font-mono text-[10px] font-bold tracking-wider text-zinc-200 shadow-lg transition cursor-pointer">
      <span id="audioToggleDot" class="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]"></span>
      <span id="audioToggleText">LIVE AUDIO</span>
    </button>
    <button id="stopSessionBtn" class="px-3.5 py-1.5 rounded-full bg-rose-600/85 hover:bg-rose-500 backdrop-blur-md border border-rose-400/50 flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-wider text-white shadow-[0_0_16px_rgba(225,29,72,0.45)] transition active:scale-95 cursor-pointer">
      <span class="w-2 h-2 rounded-[2px] bg-white inline-block"></span>
      <span>STOP LIVE &amp; MENU</span>
    </button>
  </div>

  <!-- ======================================================================= -->
  <!-- YOUTUBE MUSIC-INSPIRED GENRE DISCOVERY LANDING PAGE                     -->
  <!-- ======================================================================= -->
  <div id="ytmLanding" class="fixed inset-0 z-50 overflow-y-auto transition-opacity duration-500">
    <div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-6">
      <!-- Top Bar: Brand + Live Search -->
      <header class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-full bg-gradient-to-br from-rose-500 via-purple-600 to-sky-500 flex items-center justify-center shadow-[0_0_24px_rgba(244,63,94,0.45)] border border-white/20">
            <svg class="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z" />
            </svg>
          </div>
          <div>
            <div class="flex items-center gap-2">
              <span class="text-lg font-extrabold tracking-tight text-white">AI DJ LIVE</span>
              <span class="px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-widest bg-rose-500/20 text-rose-300 border border-rose-400/35">
                AUTONOMOUS MIXER
              </span>
            </div>
            <p class="text-xs text-zinc-400">Pick a genre and watch the AI DJ mix live on stage</p>
          </div>
        </div>

        <!-- Search Bar -->
        <div class="relative w-full sm:w-80">
          <svg class="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" stroke-linecap="round" />
          </svg>
          <input
            id="genreSearchInput"
            type="text"
            placeholder="Search Christmas, Cumbias, Techno..."
            class="w-full pl-10 pr-4 py-2.5 rounded-full bg-white/[0.07] hover:bg-white/[0.1] focus:bg-white/[0.12] border border-white/15 focus:border-white/35 text-sm text-white placeholder-zinc-400 outline-none transition"
          />
        </div>
      </header>

      <!-- Filter Pills (YouTube Music Style) -->
      <div id="genreFilterPills" class="flex items-center gap-2 overflow-x-auto pb-1">
        <button data-filter="all" class="ytm-filter-pill ytm-pill-active px-4 py-1.5 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/15 text-zinc-200 border border-white/10 transition cursor-pointer whitespace-nowrap">
          All Stations
        </button>
        <button data-filter="christmas" class="ytm-filter-pill px-4 py-1.5 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/15 text-zinc-200 border border-white/10 transition cursor-pointer whitespace-nowrap">
          🎄 Christmas
        </button>
        <button data-filter="cumbias" class="ytm-filter-pill px-4 py-1.5 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/15 text-zinc-200 border border-white/10 transition cursor-pointer whitespace-nowrap">
          🎺 Cumbias
        </button>
        <button data-filter="techno" class="ytm-filter-pill px-4 py-1.5 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/15 text-zinc-200 border border-white/10 transition cursor-pointer whitespace-nowrap">
          ⚡ Techno
        </button>
        <button data-filter="dance" class="ytm-filter-pill px-4 py-1.5 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/15 text-zinc-200 border border-white/10 transition cursor-pointer whitespace-nowrap">
          🪩 Dance
        </button>
        <button data-filter="chill" class="ytm-filter-pill px-4 py-1.5 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/15 text-zinc-200 border border-white/10 transition cursor-pointer whitespace-nowrap">
          🌙 Chill
        </button>
        <button data-filter="house" class="ytm-filter-pill px-4 py-1.5 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/15 text-zinc-200 border border-white/10 transition cursor-pointer whitespace-nowrap">
          🎧 House
        </button>
      </div>

      <!-- Seasonal Hero Spotlight Banner (Christmas) -->
      <section class="relative rounded-3xl overflow-hidden border border-white/15 bg-gradient-to-r from-rose-600/35 via-red-700/30 to-emerald-600/35 p-5 sm:p-7 shadow-2xl">
        <div class="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div class="space-y-2 max-w-2xl">
            <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-black/45 border border-amber-300/35 text-[10px] font-mono font-bold tracking-widest text-amber-200 uppercase">
              <span>🎄</span>
              <span>SEASONAL FEATURED AI SET • DECEMBER 2026</span>
            </div>
            <h1 class="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Christmas &amp; Holiday Party AI Mix
            </h1>
            <p class="text-sm text-zinc-200/90 leading-relaxed">
              Festive house grooves, sparkling sleigh-bell percussion, and seamless harmonic transitions mixed live by our autonomous robot DJ.
            </p>
          </div>
          <button
            id="heroChristmasBtn"
            class="self-start md:self-center flex-shrink-0 px-6 py-3.5 rounded-full bg-white hover:bg-zinc-100 text-zinc-950 font-bold text-sm flex items-center gap-2.5 shadow-[0_12px_32px_rgba(0,0,0,0.55)] transition active:scale-95 cursor-pointer"
          >
            <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
            <span>Start Christmas Mix</span>
          </button>
        </div>
      </section>

      <!-- Genre Stations Grid -->
      <section class="space-y-4 pb-8">
        <div class="flex items-center justify-between">
          <div>
            <h2 class="text-xl font-extrabold text-white tracking-tight">Choose a Genre to Mix Live</h2>
            <p class="text-xs text-zinc-400">Tailored BPMs, harmonic Camelot keys &amp; live Web Audio rhythms</p>
          </div>
          <span id="genreCountLabel" class="text-xs font-mono text-zinc-400">6 Stations Ready</span>
        </div>

        <div id="genreCardsGrid" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <!-- Populated dynamically by renderLandingCards() -->
        </div>
      </section>
    </div>
  </div>

  <!-- ======================================================================= -->
  <!-- MAIN SPECTATOR BROADCAST STAGE (100% NON-INTERACTIVE)                   -->
  <!-- ======================================================================= -->
  <main id="broadcastStage" class="broadcast-stage flex-1 flex flex-col justify-between px-3 sm:px-5 pt-2 pb-[calc(min(36vh,280px)+1.5rem)] gap-3.5">

    <!-- FULL-STAGE SVG 2-BONE IK ARMS & EXPRESSIVE HANDS OVERLAY -->
    <svg id="armOverlaySvg" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="armGradL" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#1f212d" />
          <stop offset="100%" stop-color="#0e1017" />
        </linearGradient>
        <linearGradient id="armGradR" x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#1f212d" />
          <stop offset="100%" stop-color="#0e1017" />
        </linearGradient>
        <filter id="neonGlowCyan" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="3.5" result="blur" />
          <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <filter id="neonGlowPink" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="3.5" result="blur" />
          <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>

      <!-- Left Arm (Viewer's Left = Robot's Right) -->
      <g id="leftArmGroup">
        <path id="leftUpperArm" fill="none" stroke="#181a24" stroke-width="22" stroke-linecap="round" />
        <path id="leftUpperArmHighlight" fill="none" stroke="#38bdf8" stroke-width="2.5" stroke-linecap="round" opacity="0.55" />
        <circle id="leftElbowJoint" r="11" fill="#12141c" stroke="#38bdf8" stroke-width="2" />
        <path id="leftForearm" fill="none" stroke="#151722" stroke-width="19" stroke-linecap="round" />
        <path id="leftForearmStripe" fill="none" stroke="#a855f7" stroke-width="2.5" stroke-linecap="round" opacity="0.7" />
        <!-- Dynamic Left Hand Container -->
        <g id="leftHandGroup"></g>
      </g>

      <!-- Right Arm (Viewer's Right = Robot's Left) -->
      <g id="rightArmGroup">
        <path id="rightUpperArm" fill="none" stroke="#181a24" stroke-width="22" stroke-linecap="round" />
        <path id="rightUpperArmHighlight" fill="none" stroke="#ec4899" stroke-width="2.5" stroke-linecap="round" opacity="0.55" />
        <circle id="rightElbowJoint" r="11" fill="#12141c" stroke="#ec4899" stroke-width="2" />
        <path id="rightForearm" fill="none" stroke="#151722" stroke-width="19" stroke-linecap="round" />
        <path id="rightForearmStripe" fill="none" stroke="#38bdf8" stroke-width="2.5" stroke-linecap="round" opacity="0.7" />
        <!-- Dynamic Right Hand Container -->
        <g id="rightHandGroup"></g>
      </g>

      <!-- Hot-Knob Spark Effect Group -->
      <g id="sparkEffectGroup" opacity="0">
        <circle cx="0" cy="0" r="10" fill="none" stroke="#38bdf8" stroke-width="2.5" />
        <line x1="-14" y1="-14" x2="-6" y2="-6" stroke="#f472b6" stroke-width="2.5" stroke-linecap="round" />
        <line x1="14" y1="-14" x2="6" y2="-6" stroke="#38bdf8" stroke-width="2.5" stroke-linecap="round" />
        <line x1="0" y1="-18" x2="0" y2="-8" stroke="#fde047" stroke-width="2.5" stroke-linecap="round" />
      </g>
    </svg>

    <!-- ===================================================================== -->
    <!-- TOP SECTION: ANIMATED CARTOON-ROBOT DJ WITH AMPLE HEADROOM ABOVE      -->
    <!-- ===================================================================== -->
    <div id="djStageArea" class="relative w-full flex items-end justify-center pt-16 sm:pt-20 -mb-7 z-10">
      <!-- DJ Character SVG -->
      <svg id="djRobotSvg" viewBox="0 0 320 260" class="w-56 sm:w-64 md:w-72 h-auto overflow-visible drop-shadow-[0_18px_35px_rgba(0,0,0,0.85)]">
        <defs>
          <linearGradient id="headGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#272935" />
            <stop offset="55%" stop-color="#111218" />
            <stop offset="100%" stop-color="#07080c" />
          </linearGradient>
          <linearGradient id="glassesGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#a855f7" stop-opacity="0.72" />
            <stop offset="50%" stop-color="#7c3aed" stop-opacity="0.58" />
            <stop offset="100%" stop-color="#c084fc" stop-opacity="0.76" />
          </linearGradient>
          <linearGradient id="torsoGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#252734" />
            <stop offset="100%" stop-color="#0d0e14" />
          </linearGradient>
          <filter id="glowPink" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <filter id="glowCyan" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>

        <!-- TORSO & SHOULDERS (Anchor points for IK Arms) -->
        <g id="djBodyGroup">
          <!-- Torso Trapezoid -->
          <path d="M 118 190 L 202 190 L 218 265 L 102 265 Z" fill="url(#torsoGrad)" stroke="#050508" stroke-width="4" stroke-linejoin="round" />
          <!-- Center Chest Neon Accent -->
          <line x1="160" y1="205" x2="160" y2="258" stroke="#a855f7" stroke-width="3" opacity="0.5" />

          <!-- Invisible Shoulder Anchor Markers for JS getBoundingClientRect() -->
          <circle id="shoulderLeftAnchor" cx="114" cy="206" r="6" fill="transparent" />
          <circle id="shoulderRightAnchor" cx="206" cy="206" r="6" fill="transparent" />

          <!-- Spinning Vinyl Record Collar around Neck -->
          <g id="vinylCollarGroup" transform="translate(160, 186)">
            <ellipse cx="0" cy="0" rx="82" ry="15" fill="#090a0f" stroke="#272936" stroke-width="2.5" />
            <ellipse cx="0" cy="0" rx="64" ry="11" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="1" stroke-dasharray="18 8" class="vinyl-collar-grooves" />
            <ellipse cx="0" cy="0" rx="48" ry="8" fill="none" stroke="rgba(56,189,248,0.28)" stroke-width="1.2" stroke-dasharray="12 10" class="vinyl-collar-grooves" />
            <!-- Pink Vinyl Center Label -->
            <ellipse cx="0" cy="0" rx="28" ry="5.5" fill="#f472b6" opacity="0.9" />
          </g>

          <!-- Neck -->
          <path d="M 142 152 L 178 152 L 184 190 L 136 190 Z" fill="#181a24" stroke="#050508" stroke-width="3.5" />
        </g>

        <!-- HEAD GROUP (Bobs, Tilts, and Leans with BPM & Gestures) -->
        <g id="djHeadGroup" style="transform-origin: 160px 140px;">
          <!-- Left Antenna (Cyan Orb) -->
          <g id="antennaLeft" style="transform-origin: 112px 72px;">
            <line x1="112" y1="72" x2="80" y2="22" stroke="#11131c" stroke-width="8" stroke-linecap="round" />
            <circle cx="76" cy="18" r="19" fill="#38bdf8" stroke="#090a0f" stroke-width="3.5" filter="url(#glowCyan)" />
            <circle cx="70" cy="12" r="5" fill="#ffffff" opacity="0.65" />
          </g>

          <!-- Right Antenna (Pink Orb) -->
          <g id="antennaRight" style="transform-origin: 208px 72px;">
            <line x1="208" y1="72" x2="240" y2="22" stroke="#11131c" stroke-width="8" stroke-linecap="round" />
            <circle cx="244" cy="18" r="19" fill="#f472b6" stroke="#090a0f" stroke-width="3.5" filter="url(#glowPink)" />
            <circle cx="238" cy="12" r="5" fill="#ffffff" opacity="0.65" />
          </g>

          <!-- Headphone Band -->
          <path d="M 94 96 C 94 38, 226 38, 226 96" fill="none" stroke="#1b1d28" stroke-width="15" stroke-linecap="round" />
          <path d="M 98 92 C 98 46, 222 46, 222 92" fill="none" stroke="#313447" stroke-width="4" stroke-linecap="round" />

          <!-- Bulky Purple Headphones (Left & Right Earcups) -->
          <rect id="earcupLeftAnchor" x="72" y="84" width="26" height="54" rx="12" fill="#9333ea" stroke="#0a0b10" stroke-width="3.5" />
          <rect x="77" y="92" width="7" height="36" rx="3.5" fill="#c084fc" opacity="0.55" />

          <rect id="earcupRightAnchor" x="222" y="84" width="26" height="54" rx="12" fill="#9333ea" stroke="#0a0b10" stroke-width="3.5" />
          <rect x="236" y="92" width="7" height="36" rx="3.5" fill="#c084fc" opacity="0.55" />

          <!-- Spherical Matte-Black Robot Head -->
          <circle cx="160" cy="108" r="64" fill="url(#headGrad)" stroke="#050508" stroke-width="4" />

          <!-- Recessed Faceplate Screen -->
          <rect x="108" y="78" width="104" height="54" rx="14" fill="#05060a" stroke="#2c2f3f" stroke-width="3" />

          <!-- Glowing Neon Pink Left X Eye -->
          <g filter="url(#glowPink)" stroke="#fb7185" stroke-width="7.5" stroke-linecap="round">
            <line x1="123" y1="92" x2="147" y2="116" />
            <line x1="147" y1="92" x2="123" y2="116" />
          </g>

          <!-- Glowing Neon Cyan Right X Eye -->
          <g filter="url(#glowCyan)" stroke="#22d3ee" stroke-width="7.5" stroke-linecap="round">
            <line x1="173" y1="92" x2="197" y2="116" />
            <line x1="197" y1="92" x2="173" y2="116" />
          </g>

          <!-- Translucent Purple Sunglasses with Animated Glints -->
          <g>
            <!-- Left Lens -->
            <path d="M 103 68 L 154 68 L 150 96 C 147 104, 114 104, 108 94 Z" fill="url(#glassesGrad)" stroke="#c084fc" stroke-width="2.5" />
            <!-- Right Lens -->
            <path d="M 166 68 L 217 68 L 212 94 C 206 104, 173 104, 170 96 Z" fill="url(#glassesGrad)" stroke="#c084fc" stroke-width="2.5" />
            <!-- Bridge -->
            <path d="M 153 74 L 167 74" stroke="#c084fc" stroke-width="3.5" />
            <!-- Animated Glints -->
            <path class="glint-anim" d="M 114 73 L 124 73 L 116 92 L 109 92 Z" fill="#ffffff" opacity="0.4" />
            <path class="glint-anim" d="M 176 73 L 186 73 L 178 92 L 171 92 Z" fill="#ffffff" opacity="0.4" />
          </g>

          <!-- Reactive 3-Color Segmented Smiling Mouth (Purple / Pink / Cyan) -->
          <g id="djMouthGroup" style="transform-origin: 160px 146px;">
            <path d="M 136 142 Q 160 162 184 142 Z" fill="#05060a" stroke="#05060a" stroke-width="4" stroke-linejoin="round" />
            <!-- Purple Left Segment -->
            <path d="M 137 143 Q 145 153 152 155 L 151 143 Z" fill="#a855f7" />
            <!-- Pink Center Segment -->
            <path d="M 152 143 L 153 155 Q 160 157 167 155 L 168 143 Z" fill="#f472b6" />
            <!-- Cyan Right Segment -->
            <path d="M 169 143 L 168 155 Q 175 153 183 143 Z" fill="#22d3ee" />
          </g>
        </g>
      </svg>
    </div>

    <!-- ===================================================================== -->
    <!-- MIDDLE SECTION: STRICTLY HORIZONTAL SINGLE-ROW XDJ-AZ CONSOLE         -->
    <!-- ===================================================================== -->
    <div class="w-full pb-1">
      <div id="xdjConsole" class="xdj-chassis rounded-[22px] p-3 sm:p-4 min-w-[920px] grid grid-cols-[1fr_1.18fr_1fr] gap-3 items-stretch">

        <!-- ================================================================= -->
        <!-- DECK A (LEFT — ALWAYS ON SAME ROW)                                -->
        <!-- ================================================================= -->
        <section class="deck-bay rounded-2xl p-3 flex flex-col justify-between gap-2.5">
          <!-- Deck A Top Strip -->
          <div class="flex items-center justify-between text-[10px] font-mono">
            <div class="flex items-center gap-1.5">
              <span class="px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 font-bold border border-sky-400/35">DECK A</span>
              <span id="deckAKeyBadge" class="px-1.5 py-0.5 rounded bg-white/5 text-zinc-300 border border-white/10">8A</span>
            </div>
            <span id="deckABpmDisplay" class="text-sky-300 font-bold">124.0 BPM</span>
          </div>

          <!-- Jog Wheel A + Pitch Slider -->
          <div class="flex items-center justify-between gap-2.5 py-1">
            <!-- Vertical Pitch Fader A -->
            <div class="flex flex-col items-center gap-1 px-1.5 py-2 rounded-lg bg-black/45 border border-white/5">
              <span class="text-[8px] font-mono text-zinc-500">TEMPO</span>
              <div class="relative w-3.5 h-24 bg-[#07080c] rounded-full border border-white/10 flex justify-center">
                <div id="pitchThumbA" class="absolute w-5 h-3 rounded bg-gradient-to-b from-zinc-200 to-zinc-500 border border-black/80 shadow" style="top: 44%;"></div>
              </div>
              <span id="pitchValA" class="text-[8px] font-mono text-sky-300">0.0%</span>
            </div>

            <!-- Spinning Jog Wheel A -->
            <div class="flex-1 flex items-center justify-center">
              <div id="hwJogA" class="jog-outer relative w-36 h-36 rounded-full p-2 flex items-center justify-center border-2 border-sky-400/35 transition">
                <div id="jogRingA" class="absolute inset-0 rounded-full opacity-80 shadow-[inset_0_0_16px_rgba(56,189,248,0.85),0_0_20px_rgba(56,189,248,0.35)]"></div>
                <div id="jogPlatterA" class="jog-grooves spinning w-full h-full rounded-full flex items-center justify-center relative">
                  <div class="absolute top-1.5 left-1/2 -translate-x-1/2 w-1.5 h-2.5 rounded-full bg-sky-400 shadow-[0_0_8px_#38bdf8]"></div>
                  <div id="jogArtA" class="w-16 h-16 rounded-full border-2 border-black/90 flex flex-col items-center justify-center text-center shadow-inner" style="background: linear-gradient(135deg, #38bdf8, #4f46e5);">
                    <span class="text-[8px] font-mono font-bold text-white/95 drop-shadow">A</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- 8 RGB Performance Pads (2x4) — Deck A -->
          <div class="grid grid-cols-4 gap-1.5">
            <div id="hwPadA0" class="rgb-pad border-sky-400/50 bg-sky-500/20"></div>
            <div id="hwPadA1" class="rgb-pad border-purple-400/50 bg-purple-500/20"></div>
            <div id="hwPadA2" class="rgb-pad border-pink-400/50 bg-pink-500/20"></div>
            <div id="hwPadA3" class="rgb-pad border-emerald-400/50 bg-emerald-500/20"></div>
            <div id="hwPadA4" class="rgb-pad border-amber-400/50 bg-amber-500/20"></div>
            <div id="hwPadA5" class="rgb-pad border-cyan-400/50 bg-cyan-500/20"></div>
            <div id="hwPadA6" class="rgb-pad border-violet-400/50 bg-violet-500/20"></div>
            <div id="hwPadA7" class="rgb-pad border-rose-400/50 bg-rose-500/20"></div>
          </div>

          <!-- Transport LEDs A -->
          <div class="grid grid-cols-2 gap-2 pt-0.5">
            <div id="hwCueA" class="py-1.5 rounded-lg text-center font-mono text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-400/35">CUE</div>
            <div id="hwPlayA" class="py-1.5 rounded-lg text-center font-mono text-[10px] font-bold bg-emerald-500/25 text-emerald-300 border border-emerald-400/50 shadow-[0_0_12px_rgba(52,211,153,0.25)]">PLAY</div>
          </div>
        </section>

        <!-- ================================================================= -->
        <!-- CENTER: OLED SCREEN + 2-CHANNEL MIXER + BEAT FX                   -->
        <!-- ================================================================= -->
        <section class="deck-bay rounded-2xl p-3 flex flex-col justify-between gap-2.5">
          <!-- Recessed Center OLED Display (Dual Waveforms + Live Gesture/Mix Telemetry) -->
          <div class="oled-bezel rounded-xl p-2 space-y-1.5">
            <div class="flex items-center justify-between gap-2 text-[9px] font-mono">
              <div class="flex items-center gap-1.5 min-w-0">
                <span class="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse flex-shrink-0"></span>
                <span id="oledTicker" class="text-sky-200 font-semibold truncate uppercase tracking-wider">
                  GESTURE: AIR GROOVE • DECK A ON AIR
                </span>
              </div>
              <span id="oledMasterBpm" class="text-pink-300 font-bold flex-shrink-0">124.0 BPM</span>
            </div>

            <!-- Dual Scrolling Waveforms -->
            <div class="space-y-1">
              <div class="flex items-center gap-1.5">
                <span class="text-[8px] font-mono text-sky-400 font-bold w-3">A</span>
                <canvas id="waveCanvasA" class="flex-1 h-7 rounded bg-black/60 block"></canvas>
              </div>
              <div class="flex items-center gap-1.5">
                <span class="text-[8px] font-mono text-pink-400 font-bold w-3">B</span>
                <canvas id="waveCanvasB" class="flex-1 h-7 rounded bg-black/60 block"></canvas>
              </div>
            </div>
          </div>

          <!-- 2-Channel Mixer Strip: CH A Knobs | Stereo VU + Faders | CH B Knobs -->
          <div class="grid grid-cols-[1fr_0.95fr_1fr] gap-2 items-center">
            <!-- CH A Rotary EQ & Filter -->
            <div class="flex flex-col items-center gap-1.5 p-2 rounded-xl bg-black/40 border border-white/5">
              <span class="text-[8px] font-mono text-sky-300 font-bold tracking-widest">CH A EQ</span>
              <div class="grid grid-cols-2 gap-x-2.5 gap-y-1.5">
                <div class="flex flex-col items-center">
                  <div id="hwEqAHigh" class="rotary-knob"><div id="indEqAHigh" class="rotary-indicator"></div></div>
                  <span class="text-[7px] font-mono text-zinc-400 mt-0.5">HI</span>
                </div>
                <div class="flex flex-col items-center">
                  <div id="hwEqAMid" class="rotary-knob"><div id="indEqAMid" class="rotary-indicator"></div></div>
                  <span class="text-[7px] font-mono text-zinc-400 mt-0.5">MID</span>
                </div>
                <div class="flex flex-col items-center">
                  <div id="hwEqALow" class="rotary-knob"><div id="indEqALow" class="rotary-indicator"></div></div>
                  <span class="text-[7px] font-mono text-sky-300 mt-0.5">LOW</span>
                </div>
                <div class="flex flex-col items-center">
                  <div id="hwFilterA" class="rotary-knob border-sky-400/40"><div id="indFilterA" class="rotary-indicator bg-sky-300"></div></div>
                  <span class="text-[7px] font-mono text-sky-300 mt-0.5">FLT</span>
                </div>
              </div>
            </div>

            <!-- Center Stereo LED VU + Channel Faders -->
            <div class="flex flex-col items-center justify-between gap-2 h-full py-1">
              <!-- Live Stereo LED VU -->
              <div class="flex items-end gap-1.5 h-16 px-2.5 py-1.5 rounded-lg bg-black/65 border border-white/10">
                <div class="w-2.5 h-full bg-white/5 rounded-sm overflow-hidden flex flex-col justify-end">
                  <div id="vuMeterL" class="w-full bg-gradient-to-t from-emerald-400 via-amber-300 to-rose-500 transition-all duration-75" style="height: 15%;"></div>
                </div>
                <div class="w-2.5 h-full bg-white/5 rounded-sm overflow-hidden flex flex-col justify-end">
                  <div id="vuMeterR" class="w-full bg-gradient-to-t from-emerald-400 via-amber-300 to-rose-500 transition-all duration-75" style="height: 15%;"></div>
                </div>
              </div>

              <!-- Vertical Channel Volume Faders -->
              <div class="flex items-center gap-3">
                <div class="flex flex-col items-center gap-0.5">
                  <div class="relative w-3 h-14 bg-[#07080c] rounded-full border border-white/10 flex justify-center">
                    <div id="faderVolA" class="absolute w-5 h-3 rounded bg-gradient-to-b from-zinc-200 to-zinc-500 border border-black" style="top: 12%;"></div>
                  </div>
                  <span class="text-[7px] font-mono text-sky-300">A</span>
                </div>
                <div class="flex flex-col items-center gap-0.5">
                  <div class="relative w-3 h-14 bg-[#07080c] rounded-full border border-white/10 flex justify-center">
                    <div id="faderVolB" class="absolute w-5 h-3 rounded bg-gradient-to-b from-zinc-200 to-zinc-500 border border-black" style="top: 12%;"></div>
                  </div>
                  <span class="text-[7px] font-mono text-pink-300">B</span>
                </div>
              </div>
            </div>

            <!-- CH B Rotary EQ & Filter -->
            <div class="flex flex-col items-center gap-1.5 p-2 rounded-xl bg-black/40 border border-white/5">
              <span class="text-[8px] font-mono text-pink-300 font-bold tracking-widest">CH B EQ</span>
              <div class="grid grid-cols-2 gap-x-2.5 gap-y-1.5">
                <div class="flex flex-col items-center">
                  <div id="hwEqBHigh" class="rotary-knob"><div id="indEqBHigh" class="rotary-indicator"></div></div>
                  <span class="text-[7px] font-mono text-zinc-400 mt-0.5">HI</span>
                </div>
                <div class="flex flex-col items-center">
                  <div id="hwEqBMid" class="rotary-knob"><div id="indEqBMid" class="rotary-indicator"></div></div>
                  <span class="text-[7px] font-mono text-zinc-400 mt-0.5">MID</span>
                </div>
                <div class="flex flex-col items-center">
                  <div id="hwEqBLow" class="rotary-knob"><div id="indEqBLow" class="rotary-indicator"></div></div>
                  <span class="text-[7px] font-mono text-pink-300 mt-0.5">LOW</span>
                </div>
                <div class="flex flex-col items-center">
                  <div id="hwFilterB" class="rotary-knob border-pink-400/40"><div id="indFilterB" class="rotary-indicator bg-pink-300"></div></div>
                  <span class="text-[7px] font-mono text-pink-300 mt-0.5">FLT</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Beat FX Unit + Horizontal Crossfader -->
          <div class="space-y-2">
            <!-- Beat FX Strip -->
            <div class="grid grid-cols-3 gap-1.5">
              <div id="hwFxFlanger" class="py-1 rounded-lg text-center font-mono text-[9px] font-bold bg-black/50 text-zinc-400 border border-white/10 transition">FLANGER</div>
              <div id="hwFxEcho" class="py-1 rounded-lg text-center font-mono text-[9px] font-bold bg-black/50 text-zinc-400 border border-white/10 transition">ECHO</div>
              <div id="hwFxFilter" class="py-1 rounded-lg text-center font-mono text-[9px] font-bold bg-black/50 text-zinc-400 border border-white/10 transition">HPF SWEEP</div>
            </div>

            <!-- Crossfader Track -->
            <div id="hwCrossfaderWrap" class="px-3 py-2 rounded-xl bg-black/55 border border-white/10 transition">
              <div class="flex items-center justify-between text-[8px] font-mono font-bold mb-1.5">
                <span class="text-sky-300">A</span>
                <span id="crossfaderLabel" class="text-zinc-400">DECK A (100%)</span>
                <span class="text-pink-300">B</span>
              </div>
              <div class="relative w-full h-2.5 rounded-full bg-gradient-to-r from-sky-500/35 via-black to-pink-500/35 border border-white/10 flex items-center">
                <div id="hwCrossfaderThumb" class="absolute w-7 h-5 -ml-3.5 rounded bg-gradient-to-b from-zinc-200 via-zinc-500 to-zinc-800 border border-white/40 shadow-lg" style="left: 4%;"></div>
              </div>
            </div>
          </div>
        </section>

        <!-- ================================================================= -->
        <!-- DECK B (RIGHT — ALWAYS ON SAME ROW)                               -->
        <!-- ================================================================= -->
        <section class="deck-bay rounded-2xl p-3 flex flex-col justify-between gap-2.5">
          <!-- Deck B Top Strip -->
          <div class="flex items-center justify-between text-[10px] font-mono">
            <span id="deckBBpmDisplay" class="text-pink-300 font-bold">126.0 BPM</span>
            <div class="flex items-center gap-1.5">
              <span id="deckBKeyBadge" class="px-1.5 py-0.5 rounded bg-white/5 text-zinc-300 border border-white/10">9A</span>
              <span class="px-1.5 py-0.5 rounded bg-pink-500/20 text-pink-300 font-bold border border-pink-400/35">DECK B</span>
            </div>
          </div>

          <!-- Jog Wheel B + Pitch Slider -->
          <div class="flex items-center justify-between gap-2.5 py-1">
            <!-- Spinning Jog Wheel B -->
            <div class="flex-1 flex items-center justify-center">
              <div id="hwJogB" class="jog-outer relative w-36 h-36 rounded-full p-2 flex items-center justify-center border-2 border-pink-400/35 transition">
                <div id="jogRingB" class="absolute inset-0 rounded-full opacity-25 shadow-[inset_0_0_16px_rgba(244,114,182,0.85),0_0_20px_rgba(244,114,182,0.35)]"></div>
                <div id="jogPlatterB" class="jog-grooves w-full h-full rounded-full flex items-center justify-center relative">
                  <div class="absolute top-1.5 left-1/2 -translate-x-1/2 w-1.5 h-2.5 rounded-full bg-pink-400 shadow-[0_0_8px_#f472b6]"></div>
                  <div id="jogArtB" class="w-16 h-16 rounded-full border-2 border-black/90 flex flex-col items-center justify-center text-center shadow-inner" style="background: linear-gradient(135deg, #ec4899, #8b5cf6);">
                    <span class="text-[8px] font-mono font-bold text-white/95 drop-shadow">B</span>
                  </div>
                </div>
              </div>
            </div>

            <!-- Vertical Pitch Fader B -->
            <div class="flex flex-col items-center gap-1 px-1.5 py-2 rounded-lg bg-black/45 border border-white/5">
              <span class="text-[8px] font-mono text-zinc-500">TEMPO</span>
              <div class="relative w-3.5 h-24 bg-[#07080c] rounded-full border border-white/10 flex justify-center">
                <div id="pitchThumbB" class="absolute w-5 h-3 rounded bg-gradient-to-b from-zinc-200 to-zinc-500 border border-black/80 shadow" style="top: 44%;"></div>
              </div>
              <span id="pitchValB" class="text-[8px] font-mono text-pink-300">0.0%</span>
            </div>
          </div>

          <!-- 8 RGB Performance Pads (2x4) — Deck B -->
          <div class="grid grid-cols-4 gap-1.5">
            <div id="hwPadB0" class="rgb-pad border-pink-400/50 bg-pink-500/20"></div>
            <div id="hwPadB1" class="rgb-pad border-sky-400/50 bg-sky-500/20"></div>
            <div id="hwPadB2" class="rgb-pad border-violet-400/50 bg-violet-500/20"></div>
            <div id="hwPadB3" class="rgb-pad border-emerald-400/50 bg-emerald-500/20"></div>
            <div id="hwPadB4" class="rgb-pad border-amber-400/50 bg-amber-500/20"></div>
            <div id="hwPadB5" class="rgb-pad border-rose-400/50 bg-rose-500/20"></div>
            <div id="hwPadB6" class="rgb-pad border-cyan-400/50 bg-cyan-500/20"></div>
            <div id="hwPadB7" class="rgb-pad border-purple-400/50 bg-purple-500/20"></div>
          </div>

          <!-- Transport LEDs B -->
          <div class="grid grid-cols-2 gap-2 pt-0.5">
            <div id="hwCueB" class="py-1.5 rounded-lg text-center font-mono text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-400/35">CUE</div>
            <div id="hwPlayB" class="py-1.5 rounded-lg text-center font-mono text-[10px] font-bold bg-white/5 text-zinc-400 border border-white/10">STANDBY</div>
          </div>
        </section>
      </div>
    </div>

    <!-- ===================================================================== -->
    <!-- BOTTOM SECTION: READ-ONLY ANALYZED TRACK LIST                         -->
    <!-- ===================================================================== -->
    <section class="rounded-2xl bg-black/55 backdrop-blur-xl border border-white/10 overflow-hidden shadow-2xl">
      <div class="flex items-center justify-between px-4 py-2 border-b border-white/10 bg-white/[0.02]">
        <div class="flex items-center gap-2.5">
          <span class="w-2 h-2 rounded-full bg-purple-400 shadow-[0_0_8px_#a855f7]"></span>
          <span class="text-[11px] font-mono font-bold tracking-[0.18em] uppercase text-zinc-200">
            AI AGENT ANALYZED SETLIST
          </span>
        </div>
        <span class="hidden sm:inline text-[10px] font-mono text-zinc-500 uppercase tracking-wider">
          READ-ONLY • AUTONOMOUS HARMONIC SELECTION
        </span>
      </div>

      <div class="max-h-72 overflow-y-auto pointer-events-auto">
        <table class="w-full text-left border-collapse">
          <thead class="sticky top-0 bg-[#07080e]/95 text-[10px] font-mono uppercase tracking-wider text-zinc-500 border-b border-white/10">
            <tr>
              <th class="py-2 pl-4">Track</th>
              <th class="py-2 hidden sm:table-cell">Genre</th>
              <th class="py-2 pr-3">BPM</th>
              <th class="py-2">Key</th>
              <th class="py-2 hidden sm:table-cell">Harmonic Match</th>
              <th class="py-2 text-right pr-4">Agent Status</th>
            </tr>
          </thead>
          <tbody id="trackCrateBody" class="divide-y divide-white/5 text-xs">
            <!-- Populated dynamically -->
          </tbody>
        </table>
      </div>
    </section>
  </main>
`;
