/* =========================================================
   王婧的专属圣诞奇遇 — interactions, snow, confetti, audio
   ========================================================= */
(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isSmallScreen = window.matchMedia("(max-width: 699px)").matches;
  const rand = (min, max) => Math.random() * (max - min) + min;

  /* ---------- Toast ---------- */
  let toastTimer = 0;
  const globalToast = $("#globalToast");
  function toast(message, duration = 2200) {
    if (!globalToast) return;
    globalToast.textContent = message;
    globalToast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => globalToast.classList.remove("is-visible"), duration);
  }

  /* ---------- Snowfall on the background canvas ---------- */
  class Snowfall {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.flakes = [];
      this.gusts = [];
      this.baseWind = isSmallScreen ? 0.22 : 0.32;
      this.wind = this.baseWind;
      this.last = performance.now();
      this.resize = this.resize.bind(this);
      this.tick = this.tick.bind(this);
      window.addEventListener("resize", this.resize, { passive: true });
      window.addEventListener("orientationchange", () => window.setTimeout(this.resize, 120), { passive: true });
      this.resize();
      requestAnimationFrame(this.tick);
    }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.w = window.innerWidth;
      this.h = window.innerHeight;
      this.dpr = dpr;
      this.canvas.width = Math.round(this.w * dpr);
      this.canvas.height = Math.round(this.h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = reducedMotion ? 16 : Math.round(Math.min(118, Math.max(48, this.w / 10 + this.h / 18)));
      this.flakes = Array.from({ length: count }, () => this.makeFlake(true));
    }

    makeFlake(randomY = false) {
      const depth = Math.random();
      return {
        x: rand(-20, this.w + 20),
        y: randomY ? rand(-20, this.h) : rand(-30, -5),
        r: rand(0.7, 1.5) + depth * 2.1,
        speed: rand(0.28, 0.72) + depth * 0.72,
        drift: rand(-0.22, 0.28),
        sway: rand(8, 24),
        phase: rand(0, Math.PI * 2),
        alpha: rand(0.28, 0.8) * (0.72 + depth * 0.28),
        depth,
        star: depth > 0.82 && Math.random() > 0.45
      };
    }

    gust(count = 52) {
      if (reducedMotion) return;
      for (let i = 0; i < count; i += 1) {
        this.gusts.push({
          x: rand(-40, this.w + 20),
          y: rand(-this.h * 0.25, -10),
          r: rand(1.2, 3.6),
          vx: rand(0.5, 2.6),
          vy: rand(2.1, 4.8),
          alpha: rand(0.48, 0.94),
          spin: rand(0, Math.PI * 2),
          star: Math.random() > 0.7
        });
      }
      this.wind = 1.35;
      window.setTimeout(() => { this.wind = this.baseWind; }, 1500);
    }

    drawFlake(f, time) {
      const ctx = this.ctx;
      ctx.save();
      ctx.globalAlpha = f.alpha;
      ctx.fillStyle = f.depth > 0.72 ? "#fffdf4" : "#ecfbf6";
      ctx.translate(f.x, f.y);
      if (f.star) {
        ctx.rotate(time * 0.00035 + f.phase);
        ctx.strokeStyle = "rgba(255,255,255,.78)";
        ctx.lineWidth = Math.max(0.7, f.r * 0.34);
        ctx.beginPath();
        for (let i = 0; i < 3; i += 1) {
          const a = i * Math.PI / 3;
          ctx.moveTo(Math.cos(a) * f.r * 1.7, Math.sin(a) * f.r * 1.7);
          ctx.lineTo(-Math.cos(a) * f.r * 1.7, -Math.sin(a) * f.r * 1.7);
        }
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    tick(now) {
      const dt = Math.min(2.2, Math.max(0.2, (now - this.last) / 16.667));
      this.last = now;
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.w, this.h);
      const t = reducedMotion ? 0 : now;

      for (const f of this.flakes) {
        if (!reducedMotion) {
          f.y += f.speed * dt;
          f.x += (f.drift + Math.sin(t * 0.00055 + f.phase) * 0.26 + this.wind * (0.28 + f.depth * 0.72)) * dt;
          if (f.y > this.h + 16) { f.y = rand(-28, -8); f.x = rand(-20, this.w + 20); }
          if (f.x > this.w + 24) f.x = -24;
          if (f.x < -24) f.x = this.w + 24;
        }
        this.drawFlake(f, t);
      }

      if (this.gusts.length) {
        for (let i = this.gusts.length - 1; i >= 0; i -= 1) {
          const g = this.gusts[i];
          g.x += (g.vx + this.wind * 0.8 + Math.sin(g.spin) * 0.45) * dt;
          g.y += g.vy * dt;
          g.spin += 0.025 * dt;
          this.drawFlake({ ...g, phase: g.spin, depth: 0.86, speed: g.vy }, t);
          if (g.y > this.h + 20) this.gusts.splice(i, 1);
        }
      }
      requestAnimationFrame(this.tick);
    }
  }

  /* ---------- Foreground confetti canvas ---------- */
  class Confetti {
    constructor() {
      this.canvas = document.createElement("canvas");
      this.canvas.className = "fx-canvas";
      this.canvas.setAttribute("aria-hidden", "true");
      document.body.appendChild(this.canvas);
      this.ctx = this.canvas.getContext("2d");
      this.particles = [];
      this.running = false;
      this.resize = this.resize.bind(this);
      this.tick = this.tick.bind(this);
      window.addEventListener("resize", this.resize, { passive: true });
      this.resize();
    }
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.w = window.innerWidth;
      this.h = window.innerHeight;
      this.dpr = dpr;
      this.canvas.width = Math.round(this.w * dpr);
      this.canvas.height = Math.round(this.h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    burst(x, y, options = {}) {
      const factor = reducedMotion ? 0.3 : 1;
      const count = Math.max(2, Math.round((options.count || 28) * factor));
      const colors = options.colors || ["#f8dc99", "#fff6d7", "#e44a5e", "#efc56e", "#8ee0c0"];
      const power = options.power || 8;
      for (let i = 0; i < count; i += 1) {
        const angle = options.direction === "up" ? rand(-Math.PI * 0.88, -Math.PI * 0.12) : rand(0, Math.PI * 2);
        const velocity = rand(power * 0.35, power);
        const shapePool = options.shapes || ["rect", "rect", "circle", "star"];
        this.particles.push({
          x, y,
          vx: Math.cos(angle) * velocity + (options.biasX || 0),
          vy: Math.sin(angle) * velocity + (options.biasY || 0),
          g: options.gravity == null ? 0.17 : options.gravity,
          drag: options.drag == null ? 0.986 : options.drag,
          size: rand(3.2, 7.5),
          color: colors[Math.floor(Math.random() * colors.length)],
          rot: rand(0, Math.PI * 2),
          vr: rand(-0.22, 0.22),
          alpha: 1,
          decay: rand(0.008, 0.014),
          shape: shapePool[Math.floor(Math.random() * shapePool.length)]
        });
      }
      if (!this.running) {
        this.running = true;
        requestAnimationFrame(this.tick);
      }
    }
    drawStar(size) {
      const ctx = this.ctx;
      ctx.beginPath();
      for (let i = 0; i < 10; i += 1) {
        const r = i % 2 === 0 ? size : size * 0.46;
        const a = -Math.PI / 2 + i * Math.PI / 5;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
    }
    tick() {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.w, this.h);
      for (let i = this.particles.length - 1; i >= 0; i -= 1) {
        const p = this.particles[i];
        p.vx *= p.drag;
        p.vy = p.vy * p.drag + p.g;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;
        p.alpha = Math.max(0, p.alpha - p.decay);
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        if (p.shape === "circle") {
          ctx.beginPath(); ctx.arc(0, 0, p.size * 0.48, 0, Math.PI * 2); ctx.fill();
        } else if (p.shape === "star") {
          this.drawStar(p.size * 0.85);
        } else {
          ctx.fillRect(-p.size * 0.65, -p.size * 0.32, p.size * 1.3, p.size * 0.64);
        }
        ctx.restore();
        if (p.alpha <= 0 || p.y > this.h + 30) this.particles.splice(i, 1);
      }
      if (this.particles.length) {
        requestAnimationFrame(this.tick);
      } else {
        this.running = false;
        ctx.clearRect(0, 0, this.w, this.h);
      }
    }
  }

  /* ---------- Tiny synthesized music box (Web Audio, no external files) ---------- */
  class SoundEngine {
    constructor() {
      this.enabled = false;
      this.ctx = null;
      this.master = null;
      this.loopTimer = 0;
      this.loopToken = 0;
    }
    async ensure() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return false;
        this.ctx = new AudioCtx();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.72;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx.state === "suspended") {
        try { await this.ctx.resume(); } catch (_) { return false; }
      }
      return true;
    }
    tone(freq, when, duration, volume = 0.035, type = "sine") {
      if (!this.ctx || !this.master) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, when);
      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.exponentialRampToValueAtTime(volume, when + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + Math.max(0.12, duration));
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(when);
      osc.stop(when + duration + 0.05);
    }
    musicNote(freq, when, duration) {
      this.tone(freq, when, duration, 0.03, "sine");
      this.tone(freq * 2, when, duration * 0.55, 0.008, "triangle");
    }
    async chime() {
      if (!this.enabled) return;
      if (!(await this.ensure())) return;
      const t = this.ctx.currentTime + 0.02;
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, t + i * 0.075, 0.55, 0.05, "sine"));
    }
    async pop() {
      if (!this.enabled) return;
      if (!(await this.ensure())) return;
      const t = this.ctx.currentTime + 0.01;
      this.tone(880, t, 0.18, 0.04, "triangle");
      this.tone(1174.66, t + 0.055, 0.24, 0.032, "sine");
    }
    async setEnabled(on) {
      if (!on) {
        this.enabled = false;
        this.loopToken += 1;
        window.clearTimeout(this.loopTimer);
        if (this.master && this.ctx) {
          this.master.gain.cancelScheduledValues(this.ctx.currentTime);
          this.master.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.04);
        }
        return false;
      }
      this.enabled = true;
      if (!(await this.ensure())) {
        this.enabled = false;
        return false;
      }
      this.master.gain.cancelScheduledValues(this.ctx.currentTime);
      this.master.gain.setValueAtTime(0.72, this.ctx.currentTime);
      this.loopToken += 1;
      this.scheduleLoop(this.loopToken);
      return true;
    }
    scheduleLoop(token) {
      if (!this.enabled || token !== this.loopToken || !this.ctx) return;
      const E = 329.63, F = 349.23, G = 392.0, C = 261.63, D = 293.66;
      const melody = [
        [E,.28],[E,.28],[E,.52],[E,.28],[E,.28],[E,.52],[E,.28],[G,.28],[C,.38],[D,.28],[E,.78],
        [F,.28],[F,.28],[F,.36],[F,.28],[F,.28],[E,.28],[E,.28],[E,.24],[E,.24],[D,.28],[D,.28],[E,.28],[D,.44],[G,.66],
        [E,.28],[E,.28],[E,.52],[E,.28],[E,.28],[E,.52],[E,.28],[G,.28],[C,.38],[D,.28],[E,.78],
        [F,.28],[F,.28],[F,.36],[F,.28],[F,.28],[E,.28],[E,.28],[E,.24],[E,.24],[G,.28],[G,.28],[F,.28],[D,.38],[C,.78]
      ];
      let cursor = this.ctx.currentTime + 0.12;
      const start = cursor;
      melody.forEach(([note, dur]) => {
        this.musicNote(note, cursor, dur * 0.9);
        cursor += dur;
      });
      const totalMs = Math.max(1000, (cursor - start - 0.15) * 1000);
      this.loopTimer = window.setTimeout(() => this.scheduleLoop(token), totalMs);
    }
    suspend() {
      if (this.enabled && this.ctx && this.ctx.state === "running") this.ctx.suspend();
    }
    resume() {
      if (this.enabled && this.ctx && this.ctx.state === "suspended") this.ctx.resume();
    }
  }

  /* ---------- Boot ---------- */
  const snow = new Snowfall($("#snowCanvas"));
  const fx = new Confetti();
  const sound = new SoundEngine();

  const scenes = $$(".scene");
  const sceneMap = new Map(scenes.map((scene) => [scene.dataset.scene, scene]));
  const sceneNames = ["cover", "globe", "letter", "tree"];
  const routeDots = $$(".route-dot");
  let currentScene = "cover";
  let letterOpen = false;
  let treeLit = false;
  let treeLighting = false;

  function goToScene(name, options = {}) {
    if (!sceneMap.has(name)) name = "cover";
    const changed = name !== currentScene || options.force;
    scenes.forEach((scene) => {
      const active = scene === sceneMap.get(name);
      scene.classList.toggle("is-active", active);
      scene.setAttribute("aria-hidden", String(!active));
      if (active) scene.scrollTop = 0;
    });
    routeDots.forEach((dot) => {
      const active = dot.dataset.go === name;
      dot.classList.toggle("is-active", active);
      if (active) dot.setAttribute("aria-current", "step");
      else dot.removeAttribute("aria-current");
    });
    document.body.dataset.scene = name;
    currentScene = name;
    if (options.history !== false) {
      try { history.replaceState(null, "", `#${name}`); } catch (_) { /* file:// in some browsers */ }
    }
    if (options.sound !== false && changed) sound.chime();
    if (options.focus !== false) {
      const activeScene = sceneMap.get(name);
      activeScene.setAttribute("tabindex", "-1");
      window.setTimeout(() => activeScene.focus({ preventScroll: true }), 80);
    }
  }

  $$("[data-go]").forEach((button) => {
    button.addEventListener("click", () => goToScene(button.dataset.go));
  });
  $$("[data-next]").forEach((button) => {
    button.addEventListener("click", () => goToScene(button.dataset.next));
  });

  /* ---------- Sound toggle ---------- */
  const soundToggle = $("#soundToggle");
  soundToggle.addEventListener("click", async () => {
    const turnOn = soundToggle.getAttribute("aria-pressed") !== "true";
    if (turnOn) {
      const ok = await sound.setEnabled(true);
      if (!ok) { toast("当前浏览器暂时无法播放声音"); return; }
      soundToggle.setAttribute("aria-pressed", "true");
      soundToggle.setAttribute("aria-label", "关闭背景音乐");
      sound.chime();
      toast("音乐盒已开启，圣诞氛围 +1 ✦");
    } else {
      await sound.setEnabled(false);
      soundToggle.setAttribute("aria-pressed", "false");
      soundToggle.setAttribute("aria-label", "开启背景音乐");
      toast("音乐盒已暂停");
    }
  });

  /* ---------- Scene 2 · Snow globe wishes ---------- */
  const fortunes = [
    { label: "圣诞魔法说 · 01", text: "愿王婧的每一次期待，最后都有温柔的回响。" },
    { label: "圣诞魔法说 · 02", text: "愿你新的一岁，眼里有星光，心里有热爱，身边有懂你的人。" },
    { label: "圣诞魔法说 · 03", text: "愿所有小烦恼，都像雪花一样，落在掌心就悄悄融化。" },
    { label: "圣诞魔法说 · 04", text: "愿你不赶路的时候，刚好有风景；想念的时候，刚好有人回应。" },
    { label: "圣诞魔法说 · 05", text: "愿好运像今晚的雪，一片一片，落在王婧的肩上。" },
    { label: "圣诞魔法说 · 06", text: "愿你不用时刻闪闪发光，也能被稳稳地偏爱和珍惜。" },
    { label: "圣诞魔法说 · 07", text: "愿这个冬天不太冷，想吃的甜品不长胖，想见的人刚好也想见你。" },
    { label: "圣诞魔法说 · 08", text: "愿王婧往后的每一天，都有藏在日常里的小开心。" }
  ];
  const globeButton = $("#globeButton");
  const shakeButton = $("#shakeButton");
  const fortuneCard = $("#fortuneCard");
  const fortuneLabel = $("#fortuneLabel");
  const fortuneText = $("#fortuneText");
  let order = [];
  let lastFortune = -1;
  let globeBusy = false;

  function shuffleOrder() {
    order = fortunes.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    if (order[0] === lastFortune && order.length > 1) [order[0], order[1]] = [order[1], order[0]];
  }

  function nextFortune() {
    if (!order.length) shuffleOrder();
    const index = order.shift();
    lastFortune = index;
    return fortunes[index];
  }

  function shakeGlobe() {
    if (globeBusy) return;
    globeBusy = true;
    globeButton.classList.remove("is-shaking");
    fortuneCard.classList.remove("is-revealed");
    void globeButton.offsetWidth;
    globeButton.classList.add("is-shaking");
    sound.pop();
    const rect = globeButton.getBoundingClientRect();
    fx.burst(rect.left + rect.width * 0.5, rect.top + rect.height * 0.34, {
      count: 22,
      power: 6.2,
      gravity: 0.12,
      colors: ["#fff7dc", "#f8dc99", "#8ee0c0", "#ffffff"]
    });
    window.setTimeout(() => {
      const pick = nextFortune();
      fortuneLabel.textContent = pick.label;
      fortuneText.textContent = pick.text;
      fortuneCard.classList.add("is-revealed");
      sound.chime();
      globeBusy = false;
    }, 340);
    window.setTimeout(() => globeButton.classList.remove("is-shaking"), 920);
  }
  globeButton.addEventListener("click", shakeGlobe);
  shakeButton.addEventListener("click", shakeGlobe);

  /* ---------- Scene 3 · Letter ---------- */
  const letterButton = $("#letterButton");
  const letterTip = $("#letterTip");
  const toTreeButton = $("#toTreeButton");
  const replayLetterButton = $("#replayLetterButton");

  function openLetter() {
    if (letterOpen) {
      toast("这封圣诞卡已经拆开啦，往下走吧 ✉");
      return;
    }
    letterOpen = true;
    letterButton.classList.add("is-open");
    letterButton.setAttribute("aria-expanded", "true");
    letterButton.setAttribute("aria-label", "写给王婧的圣诞卡已经打开");
    letterTip.classList.add("is-hidden");
    toTreeButton.disabled = false;
    toTreeButton.classList.remove("is-waiting");
    replayLetterButton.hidden = false;
    sound.chime();
    const rect = letterButton.getBoundingClientRect();
    window.setTimeout(() => {
      fx.burst(rect.left + rect.width * 0.5, rect.top + rect.height * 0.27, {
        count: 34,
        power: 7.8,
        gravity: 0.14,
        colors: ["#fff7dc", "#f8dc99", "#d94b5b", "#c22a40", "#ffffff"]
      });
    }, 300);
  }

  function closeLetter() {
    letterOpen = false;
    letterButton.classList.remove("is-open");
    letterButton.setAttribute("aria-expanded", "false");
    letterButton.setAttribute("aria-label", "打开写给王婧的圣诞卡");
    letterTip.classList.remove("is-hidden");
    toTreeButton.disabled = true;
    toTreeButton.classList.add("is-waiting");
    replayLetterButton.hidden = true;
    letterButton.focus({ preventScroll: true });
  }
  letterButton.addEventListener("click", openLetter);
  replayLetterButton.addEventListener("click", closeLetter);

  /* ---------- Scene 4 · Tree ---------- */
  const treeStage = $("#treeStage");
  const treeStar = $("#treeStar");
  const lightTreeButton = $("#lightTreeButton");
  const lightButtonText = $("#lightButtonText");
  const wishButton = $("#wishButton");
  const snowButton = $("#snowButton");
  const treeSubtitle = $("#treeSubtitle");
  const treeHint = $("#treeHint");
  const naiwaToast = $("#naiwaToast");
  let naiwaToastTimer = 0;

  function showNaiwaToast(message) {
    naiwaToast.textContent = message;
    naiwaToast.classList.add("is-visible");
    window.clearTimeout(naiwaToastTimer);
    naiwaToastTimer = window.setTimeout(() => naiwaToast.classList.remove("is-visible"), 3000);
  }

  function lightTree() {
    if (treeLit) {
      toast("圣诞树已经亮晶晶啦，再点点树上的奶娃吧 ✦");
      return;
    }
    if (treeLighting) return;
    treeLighting = true;
    treeStage.classList.add("is-lighting");
    lightTreeButton.setAttribute("aria-busy", "true");
    lightButtonText.textContent = "正在点亮每一盏灯…";
    const rect = treeStage.getBoundingClientRect();
    fx.burst(rect.left + rect.width * 0.5, rect.top + rect.height * 0.42, {
      count: 30,
      power: 8,
      gravity: 0.14,
      colors: ["#fff7dc", "#f8dc99", "#ff6672", "#8ee0c0"]
    });
    sound.chime();
    window.setTimeout(() => sound.pop(), 780);
    window.setTimeout(() => {
      treeLighting = false;
      treeLit = true;
      treeStage.classList.add("is-lit");
      lightTreeButton.classList.remove("is-waiting");
      lightTreeButton.classList.add("is-done");
      lightTreeButton.removeAttribute("aria-busy");
      lightButtonText.textContent = "圣诞树已点亮 ✓";
      wishButton.disabled = false;
      treeSubtitle.textContent = "奶娃挂饰已经就位，这棵树只为王婧亮起来";
      treeHint.textContent = "小提示：5 排 15 只奶娃都可以点，每只都藏着一句祝福";
      fx.burst(rect.left + rect.width * 0.5, rect.top + rect.height * 0.16, {
        count: 42,
        power: 10,
        gravity: 0.16,
        colors: ["#fff7dc", "#f8dc99", "#ff6672", "#ffffff", "#8ee0c0"]
      });
      sound.chime();
    }, 2480);
  }

  lightTreeButton.addEventListener("click", lightTree);

  treeStar.addEventListener("click", () => {
    if (!treeLit) {
      toast("先点亮整棵圣诞树，星星就会更亮哦 ✦");
      return;
    }
    treeStage.classList.remove("star-boost");
    void treeStage.offsetWidth;
    treeStage.classList.add("star-boost");
    const rect = treeStar.getBoundingClientRect();
    fx.burst(rect.left + rect.width * 0.5, rect.top + rect.height * 0.48, {
      count: 26,
      power: 7,
      gravity: 0.12,
      colors: ["#fff7dc", "#f8dc99", "#ffd36c", "#ffffff"]
    });
    sound.chime();
    showNaiwaToast("树顶星星说：愿王婧永远是自己的小太阳 ✦");
    window.setTimeout(() => treeStage.classList.remove("star-boost"), 820);
  });

  $$(".naiwa-ornament").forEach((ornament) => {
    ornament.addEventListener("click", () => {
      ornament.classList.remove("is-bouncing");
      void ornament.offsetWidth;
      ornament.classList.add("is-bouncing");
      const rect = ornament.getBoundingClientRect();
      fx.burst(rect.left + rect.width * 0.5, rect.top + rect.height * 0.28, {
        count: 15,
        power: 5.3,
        gravity: 0.13,
        colors: ["#f8dc99", "#fff7dc", "#e44a5e", "#ffffff"]
      });
      sound.pop();
      showNaiwaToast(ornament.dataset.msg || "奶娃祝你圣诞快乐！");
      window.setTimeout(() => ornament.classList.remove("is-bouncing"), 860);
    });
  });

  snowButton.addEventListener("click", () => {
    snow.gust(58);
    const w = window.innerWidth;
    fx.burst(w * 0.5, Math.min(120, window.innerHeight * 0.12), {
      count: 34,
      power: 8,
      gravity: 0.11,
      biasX: 0.7,
      colors: ["#ffffff", "#e9fff8", "#f8dc99", "#cef5e8"]
    });
    sound.chime();
    toast("又下起了一场只属于王婧的雪 ❄");
  });

  /* ---------- Final wish modal ---------- */
  const wishModal = $("#wishModal");
  const shareButton = $("#shareButton");
  const shareFeedback = $("#shareFeedback");
  let lastFocusedBeforeModal = null;

  function openWishModal() {
    lastFocusedBeforeModal = document.activeElement;
    wishModal.classList.add("is-open");
    wishModal.setAttribute("aria-hidden", "false");
    shareFeedback.textContent = "";
    const w = window.innerWidth;
    const h = window.innerHeight;
    fx.burst(w * 0.5, h * 0.16, {
      count: 58,
      power: 11,
      gravity: 0.17,
      colors: ["#f8dc99", "#fff7dc", "#e44a5e", "#efc56e", "#ffffff"]
    });
    sound.chime();
    snow.gust(44);
    window.setTimeout(() => {
      const closeBtn = $(".modal-close", wishModal);
      if (closeBtn) closeBtn.focus();
    }, 70);
  }

  function closeWishModal() {
    wishModal.classList.remove("is-open");
    wishModal.setAttribute("aria-hidden", "true");
    if (lastFocusedBeforeModal && typeof lastFocusedBeforeModal.focus === "function") {
      lastFocusedBeforeModal.focus({ preventScroll: true });
    }
  }

  wishButton.addEventListener("click", openWishModal);
  $$("[data-close-modal]", wishModal).forEach((button) => button.addEventListener("click", closeWishModal));

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && wishModal.classList.contains("is-open")) {
      closeWishModal();
      return;
    }
    if (event.key === "Tab" && wishModal.classList.contains("is-open")) {
      const focusable = $$("button:not([disabled]), a[href]", wishModal).filter((el) => el.offsetParent !== null);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });

  shareButton.addEventListener("click", async () => {
    const shareData = {
      title: "王婧的专属圣诞奇遇",
      text: "叮咚！这里有一份只属于王婧的圣诞礼物，请查收。",
      url: location.href
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
        shareFeedback.textContent = "已打开分享面板 ✦";
        return;
      }
      if (location.protocol === "file:") {
        shareFeedback.textContent = "当前是本地预览；发布到网上后，就能直接分享链接啦。";
        return;
      }
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(location.href);
        shareFeedback.textContent = "链接已复制，去分享给朋友吧 ✦";
      } else {
        shareFeedback.textContent = "请复制浏览器地址栏里的网址分享给朋友。";
      }
    } catch (error) {
      if (error && error.name === "AbortError") return;
      shareFeedback.textContent = "分享面板暂时没有打开，可以直接复制地址栏网址。";
    }
  });

  /* ---------- Global lifecycle ---------- */
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) sound.suspend(); else sound.resume();
  });

  window.addEventListener("hashchange", () => {
    const name = location.hash.replace(/^#/, "").replace(/^scene-/, "");
    if (sceneNames.includes(name) && name !== currentScene) goToScene(name, { history: false });
  });

  window.addEventListener("load", () => {
    if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }
  });

  // Support plain section hashes such as index.html#scene-tree.
  const initial = location.hash.replace(/^#/, "").replace(/^scene-/, "");
  goToScene(sceneNames.includes(initial) ? initial : "cover", { history: false, focus: false, sound: false });
})();
