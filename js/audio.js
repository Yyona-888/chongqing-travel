/* ============================================================
   山城行旅 · 氛围音乐引擎 audio.js
   使用 Web Audio API 实时合成三种重庆声景，无需音频文件：
     night  山城夜曲：五声音阶旋律 + 江浪低鸣 + 空间回声
     river  两江潮声：起伏江浪 + 远处轮船汽笛
     hotpot 火锅市井：沸水咕嘟 + 轻快市井敲击
   对外暴露 window.CQAudio：play / pause / toggle / setScene / ding
   ============================================================ */
(function () {
  "use strict";

  var SCENES = {
    night: { name: "山城夜曲", sub: "五声音阶 · 江风夜浪", icon: "🏮" },
    river: { name: "两江潮声", sub: "长江嘉陵 · 汽笛远鸣", icon: "🌊" },
    hotpot: { name: "火锅市井", sub: "红油翻滚 · 市井节拍", icon: "🍲" }
  };

  var ctx = null, master = null, delaySend = null;
  var timers = [];
  var sources = [];
  var scene = "night";
  var playing = false;
  var volume = 0.55;

  /* ---------- 音频基础 ---------- */
  function ensureContext() {
    if (ctx) return;
    var AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();

    master = ctx.createGain();
    master.gain.value = volume;
    master.connect(ctx.destination);

    // 简易回声，营造山谷江面的空间感
    var delay = ctx.createDelay(1.0);
    delay.delayTime.value = 0.38;
    var feedback = ctx.createGain();
    feedback.gain.value = 0.30;
    var wet = ctx.createGain();
    wet.gain.value = 0.22;
    delay.connect(feedback);
    feedback.connect(delay);
    delay.connect(wet);
    wet.connect(master);
    delaySend = delay;
  }

  function trackSource(node, outputGain) {
    sources.push(node);
    if (outputGain) sources.push(outputGain);
    return node;
  }

  function makeNoiseBuffer(type) {
    var len = ctx.sampleRate * 2;
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buf.getChannelData(0);
    var last = 0;
    for (var i = 0; i < len; i++) {
      var white = Math.random() * 2 - 1;
      if (type === "brown") {
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 3.2;
      } else {
        data[i] = white;
      }
    }
    return buf;
  }

  // 循环噪声 + 滤波 + 音量 LFO，模拟浪 / 沸水
  function addNoise(options) {
    var src = ctx.createBufferSource();
    src.buffer = makeNoiseBuffer(options.brown ? "brown" : "white");
    src.loop = true;

    var filter = ctx.createBiquadFilter();
    filter.type = options.filterType || "lowpass";
    filter.frequency.value = options.freq || 500;
    filter.Q.value = options.q || 0.8;

    var gain = ctx.createGain();
    gain.gain.value = options.level || 0.05;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);

    if (options.lfoRate) {
      var lfo = ctx.createOscillator();
      lfo.frequency.value = options.lfoRate;
      var lfoGain = ctx.createGain();
      lfoGain.gain.value = options.lfoDepth || 0.025;
      lfo.connect(lfoGain);
      lfoGain.connect(gain.gain);
      lfo.start();
      trackSource(lfo);
    }
    if (options.filterLfoRate) {
      var fLfo = ctx.createOscillator();
      fLfo.frequency.value = options.filterLfoRate;
      var fGain = ctx.createGain();
      fGain.gain.value = options.filterLfoDepth || 300;
      fLfo.connect(fGain);
      fGain.connect(filter.frequency);
      fLfo.start();
      trackSource(fLfo);
    }

    src.start();
    trackSource(src, gain);
    return gain;
  }

  function addDrone(freq, level) {
    var o1 = ctx.createOscillator();
    o1.type = "sine";
    o1.frequency.value = freq;
    var o2 = ctx.createOscillator();
    o2.type = "sine";
    o2.frequency.value = freq * 1.5;
    var g = ctx.createGain();
    g.gain.value = level;
    o1.connect(g); o2.connect(g); g.connect(master);
    o1.start(); o2.start();
    trackSource(o1, g); trackSource(o2);
  }

  function later(fn, ms) {
    var id = setTimeout(function () {
      timers = timers.filter(function (t) { return t !== id; });
      fn();
    }, ms);
    timers.push(id);
    return id;
  }

  function interval(fn, ms) {
    var id = setInterval(fn, ms);
    timers.push(id);
    return id;
  }

  /* ---------- 场景一：山城夜曲（五声音阶） ---------- */
  // C 宫五声音阶：C D E G A
  var SCALE = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25];
  var MELODY = [
    4, 2, 0, 2, 4, 4, 5, 4,
    2, 2, 0, -1, 1, 2, 0, -1,
    4, 5, 7, 5, 4, 2, 0, -1,
    2, 4, 2, 1, 0, -1, -1, -1
  ];

  function playMelodyNote(index, time) {
    var idx = MELODY[index];
    if (idx < 0 || idx >= SCALE.length) return;
    var freq = SCALE[idx];

    var osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.value = freq;

    // 轻微揉弦，接近笛声
    var vib = ctx.createOscillator();
    vib.frequency.value = 5.0;
    var vibGain = ctx.createGain();
    vibGain.gain.value = 3.2;
    vib.connect(vibGain);
    vibGain.connect(osc.frequency);

    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.exponentialRampToValueAtTime(0.13, time + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 1.55);

    osc.connect(g);
    g.connect(master);
    g.connect(delaySend);

    osc.start(time);
    vib.start(time);
    osc.stop(time + 1.7);
    vib.stop(time + 1.7);
  }

  function startNight() {
    addNoise({ brown: true, freq: 460, level: 0.045, lfoRate: 0.07, lfoDepth: 0.022 });
    addDrone(130.81, 0.028);
    addDrone(196.00, 0.014);

    var step = 0;
    var nextTime = ctx.currentTime + 0.12;
    interval(function () {
      while (nextTime < ctx.currentTime + 0.18) {
        playMelodyNote(step, nextTime);
        nextTime += 0.46;
        step = (step + 1) % MELODY.length;
      }
    }, 42);
  }

  /* ---------- 场景二：两江潮声 + 汽笛 ---------- */
  function playHorn() {
    if (!playing || scene !== "river") return;
    var t = ctx.currentTime;
    [110, 164.8].forEach(function (f, i) {
      var o = ctx.createOscillator();
      o.type = "sine";
      o.frequency.setValueAtTime(f, t);
      o.frequency.linearRampToValueAtTime(f * 0.94, t + 1.5);
      var g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(i === 0 ? 0.055 : 0.03, t + 0.35);
      g.gain.setValueAtTime(i === 0 ? 0.055 : 0.03, t + 1.05);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.7);
      o.connect(g); g.connect(master);
      o.start(t); o.stop(t + 1.8);
    });
    later(playHorn, 9000 + Math.random() * 7000);
  }

  function startRiver() {
    addNoise({ brown: true, freq: 620, q: 0.6, level: 0.085, lfoRate: 0.11, lfoDepth: 0.04 });
    later(playHorn, 2500);
  }

  /* ---------- 场景三：火锅市井 ---------- */
  function startHotpot() {
    // 沸水翻滚
    addNoise({
      brown: true, filterType: "bandpass", freq: 720, q: 0.9,
      level: 0.05, filterLfoRate: 6.5, filterLfoDepth: 320
    });
    // 轻快的碗筷 / 木鱼节拍
    interval(function () {
      if (Math.random() > 0.55) return;
      var t = ctx.currentTime;
      var o = ctx.createOscillator();
      o.type = "sine";
      o.frequency.setValueAtTime(300 + Math.random() * 80, t);
      o.frequency.exponentialRampToValueAtTime(130, t + 0.12);
      var g = ctx.createGain();
      g.gain.setValueAtTime(0.05, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      o.connect(g); g.connect(master);
      o.start(t); o.stop(t + 0.2);
    }, 430);
  }

  function clearScene() {
    timers.forEach(function (id) { clearInterval(id); clearTimeout(id); });
    timers = [];
    var old = sources.slice();
    sources = [];
    old.forEach(function (node) {
      try {
        if (node.gain && node.gain.cancelScheduledValues) {
          var g = node.gain;
          g.cancelScheduledValues(ctx.currentTime);
          g.setValueAtTime(Math.max(g.value, 0.0001), ctx.currentTime);
          g.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.22);
        }
      } catch (e) {}
    });
    setTimeout(function () {
      old.forEach(function (node) { try { if (node.stop) node.stop(); } catch (e) {} });
    }, 300);
  }

  function startScene(name) {
    ensureContext();
    if (ctx.state === "suspended") ctx.resume();
    clearScene();
    if (name === "river") startRiver();
    else if (name === "hotpot") startHotpot();
    else startNight();
  }

  /* ---------- 对外 API ---------- */
  function emitChange() {
    document.dispatchEvent(new CustomEvent("cq-scene-change", { detail: { scene: scene, playing: playing } }));
  }

  var CQAudio = {
    play: function () {
      ensureContext();
      if (ctx.state === "suspended") ctx.resume();
      playing = true;
      startScene(scene);
      syncUI();
      emitChange();
    },
    pause: function () {
      playing = false;
      clearScene();
      if (ctx && ctx.state === "running") ctx.suspend();
      syncUI();
      emitChange();
    },
    toggle: function () { playing ? CQAudio.pause() : CQAudio.play(); },
    setScene: function (name) {
      if (!SCENES[name]) return;
      scene = name;
      if (playing) startScene(scene);
      syncUI();
      emitChange();
    },
    getScene: function () { return scene; },
    isPlaying: function () { return playing; },
    // 计时器完成提示音（独立短音，不依赖 BGM 是否播放）
    ding: function () {
      try {
        ensureContext();
        if (ctx.state === "suspended") ctx.resume();
        var t = ctx.currentTime;
        [880, 1318.5].forEach(function (f, i) {
          var o = ctx.createOscillator();
          o.type = "sine";
          o.frequency.value = f;
          var g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, t + i * 0.12);
          g.gain.exponentialRampToValueAtTime(0.16, t + i * 0.12 + 0.03);
          g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.12 + 0.6);
          o.connect(g); g.connect(master);
          o.start(t + i * 0.12); o.stop(t + i * 0.12 + 0.7);
        });
      } catch (e) {}
    }
  };
  window.CQAudio = CQAudio;

  /* ---------- 悬浮播放器 UI ---------- */
  function syncUI() {
    var player = document.getElementById("cqPlayer");
    if (!player) return;
    var meta = SCENES[scene];
    player.classList.toggle("playing", playing);
    var btn = player.querySelector(".cq-play");
    if (btn) btn.textContent = playing ? "⏸" : "▶";
    var title = player.querySelector(".cq-title");
    var sub = player.querySelector(".cq-sub");
    if (title) title.textContent = meta.name;
    if (sub) sub.textContent = playing ? meta.sub : "已暂停 · 点击播放";
    player.querySelectorAll(".cq-mode").forEach(function (b) {
      b.classList.toggle("active", b.getAttribute("data-cq-mode") === scene);
    });
  }

  function injectUI() {
    if (document.getElementById("cqPlayer")) return;
    var wrap = document.createElement("div");
    wrap.className = "cq-player";
    wrap.id = "cqPlayer";
    wrap.innerHTML =
      '<div class="cq-hint" id="cqHint">点我播放山城氛围音乐 🎵</div>' +
      '<div class="cq-panel">' +
        '<div class="cq-panel-title">山城声景台</div>' +
        '<button class="cq-mode" data-cq-mode="night">🏮 山城夜曲 · 五声音阶</button>' +
        '<button class="cq-mode" data-cq-mode="river">🌊 两江潮声 · 江浪汽笛</button>' +
        '<button class="cq-mode" data-cq-mode="hotpot">🍲 火锅市井 · 红油翻滚</button>' +
        '<label class="cq-vol">音量<input type="range" min="0" max="100" value="55" id="cqVol"></label>' +
      '</div>' +
      '<div class="cq-disc">🎶</div>' +
      '<div class="cq-meta"><div class="cq-title">山城夜曲</div><div class="cq-sub">点击播放氛围音乐</div></div>' +
      '<button class="cq-expand" id="cqExpand" aria-label="展开声景">♫</button>' +
      '<button class="cq-iconbtn cq-play" id="cqPlay" aria-label="播放或暂停">▶</button>';
    document.body.appendChild(wrap);

    var hint = wrap.querySelector("#cqHint");
    wrap.querySelector("#cqPlay").addEventListener("click", function () {
      CQAudio.toggle();
      if (hint) hint.remove();
    });
    wrap.querySelector("#cqExpand").addEventListener("click", function (e) {
      e.stopPropagation();
      wrap.classList.toggle("open");
    });
    wrap.querySelectorAll(".cq-mode").forEach(function (b) {
      b.addEventListener("click", function () {
        CQAudio.setScene(b.getAttribute("data-cq-mode"));
        if (!CQAudio.isPlaying()) CQAudio.play();
        if (hint) hint.remove();
      });
    });
    wrap.querySelector("#cqVol").addEventListener("input", function (e) {
      volume = e.target.value / 100;
      if (master) master.gain.setTargetAtTime(volume, ctx.currentTime, 0.05);
    });
    document.addEventListener("click", function (e) {
      if (!wrap.contains(e.target)) wrap.classList.remove("open");
    });
    syncUI();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", injectUI);
  } else {
    injectUI();
  }
})();
