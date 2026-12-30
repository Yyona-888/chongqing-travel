/* ============================================================
   山城互动乐园 fun.js
   模块：1.火锅涮烫计时器 2.重庆言子翻牌
        3.两江交汇 Canvas 模拟 4.旅行预算计算器 5.声景台联动
   ============================================================ */
(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", function () {
    initHotpotTimer();
    initDialectCards();
    initRiverCanvas();
    initBudget();
    initSoundLab();
  });

  function $(s, c) { return (c || document).querySelector(s); }
  function $all(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }

  /* ---------- 1. 火锅涮烫计时器 ---------- */
  function initHotpotTimer() {
    var box = $("#hotpotLab");
    if (!box) return;

    var FOODS = [
      { id: "maodu", name: "毛肚", emoji: "🥩", sec: 15, tip: "七上八下约 15 秒，边缘微卷、脆嫩最佳。" },
      { id: "yachang", name: "鸭肠", emoji: "🍜", sec: 10, tip: "烫到自然卷曲打卷即可，约 8—10 秒。" },
      { id: "huanghou", name: "黄喉", emoji: "🥢", sec: 20, tip: "约 15—20 秒，口感脆弹，不宜久煮。" },
      { id: "niurou", name: "嫩牛肉", emoji: "🥓", sec: 50, tip: "煮至完全变色、无红心，约 40—60 秒。" },
      { id: "xiaHua", name: "虾滑", emoji: "🦐", sec: 150, tip: "浮起后再煮约 1 分钟，熟透更安全。" },
      { id: "ouPian", name: "藕片", emoji: "🍥", sec: 120, tip: "喜欢脆口约 2 分钟，粉糯可再煮一会儿。" }
    ];

    var selected = FOODS[0];
    var total = selected.sec;
    var remaining = total;
    var timer = null;
    var running = false;

    var emojiEl = $("#potFood", box);
    var nameEl = $("#timerFoodName", box);
    var numEl = $("#timerNum", box);
    var barEl = $("#timerBar", box);
    var tipEl = $("#potHint", box);
    var startBtn = $("#potStart", box);
    var resetBtn = $("#potReset", box);
    var chipsEl = $("#ingredientChips", box);
    var recordEl = $("#recordTags", box);

    var RECORD_KEY = "cq_hotpot_records";
    var records = [];
    try { records = JSON.parse(localStorage.getItem(RECORD_KEY)) || []; } catch (e) { records = []; }

    function fmt(s) {
      var m = Math.floor(s / 60);
      var ss = s % 60;
      return (m > 0 ? m + ":" : "") + (ss < 10 && m > 0 ? "0" : "") + ss;
    }

    function render() {
      emojiEl.textContent = selected.emoji;
      nameEl.textContent = selected.name + " · 建议 " + selected.sec + " 秒";
      numEl.innerHTML = fmt(remaining) + '<small> / ' + fmt(total) + "</small>";
      var pct = total > 0 ? ((total - remaining) / total * 100) : 0;
      barEl.style.width = pct + "%";
      tipEl.textContent = running ? "七上八下，注意火候…" : selected.tip;
      emojiEl.classList.toggle("cooking", running);
      startBtn.textContent = running ? "暂停" : (remaining < total ? "继续" : "下锅开涮");
    }

    function renderRecords() {
      if (!records.length) {
        recordEl.innerHTML = '<span class="record-empty">还没有涮烫记录，选一样食材开始吧～</span>';
        return;
      }
      recordEl.innerHTML = "";
      records.slice(-12).reverse().forEach(function (r) {
        var s = document.createElement("span");
        s.textContent = r;
        recordEl.appendChild(s);
      });
    }

    function addRecord() {
      var text = selected.name + " " + selected.sec + "s ✓";
      records.push(text);
      if (records.length > 30) records = records.slice(-30);
      try { localStorage.setItem(RECORD_KEY, JSON.stringify(records)); } catch (e) {}
      renderRecords();
    }

    function stopTimer() {
      running = false;
      clearInterval(timer);
      timer = null;
    }

    function tick() {
      remaining--;
      if (remaining <= 0) {
        remaining = 0;
        stopTimer();
        render();
        emojiEl.textContent = "✅";
        tipEl.textContent = "火候正好，快捞起来蘸香油蒜泥！";
        if (window.CQAudio && CQAudio.ding) CQAudio.ding();
        addRecord();
        return;
      }
      render();
    }

    FOODS.forEach(function (f, i) {
      var b = document.createElement("button");
      b.className = "chip" + (i === 0 ? " active" : "");
      b.innerHTML = f.emoji + " " + f.name + "<small>" + f.sec + "s</small>";
      b.addEventListener("click", function () {
        stopTimer();
        selected = f;
        total = f.sec;
        remaining = total;
        $all(".chip", chipsEl).forEach(function (c) { c.classList.remove("active"); });
        b.classList.add("active");
        render();
      });
      chipsEl.appendChild(b);
    });

    startBtn.addEventListener("click", function () {
      if (running) {
        stopTimer();
        render();
      } else {
        if (remaining <= 0) { remaining = total; }
        running = true;
        render();
        timer = setInterval(tick, 1000);
      }
    });

    resetBtn.addEventListener("click", function () {
      stopTimer();
      total = selected.sec;
      remaining = total;
      render();
    });

    render();
    renderRecords();
  }

  /* ---------- 2. 重庆言子翻牌 ---------- */
  function initDialectCards() {
    var grid = $("#dialectGrid");
    if (!grid) return;

    var WORDS = [
      { w: "要得", py: "yào dé", mean: "好、行、可以", ex: "“晚上吃火锅？”“要得！”" },
      { w: "巴适", py: "bā shì", mean: "舒服、地道、很好", ex: "这顿火锅吃得太巴适了。" },
      { w: "雄起", py: "xióng qǐ", mean: "加油、挺起精神", ex: "看球时全场都在喊“雄起”！" },
      { w: "摆龙门阵", py: "bǎi lóng mén zhèn", mean: "聊天、讲故事、唠嗑", ex: "茶馆里一坐，龙门阵摆一下午。" },
      { w: "安逸", py: "ān yì", mean: "舒服、惬意、令人满意", ex: "边看夜景边吃小面，安逸得很。" },
      { w: "丁丁猫", py: "dīn dīn māo", mean: "蜻蜓（重庆方言叫法）", ex: "小时候在江边追丁丁猫。" },
      { w: "撑花", py: "chēng huā", mean: "雨伞", ex: "山城多雨，出门记得带把撑花。" },
      { w: "豁飘", py: "huō piāo", mean: "形容人清瘦、动作轻快（口语）", ex: "他长得豁飘，走路却飞快。" }
    ];

    WORDS.forEach(function (item) {
      var card = document.createElement("div");
      card.className = "flip";
      card.innerHTML =
        '<div class="flip-inner">' +
          '<div class="flip-face flip-front">' +
            '<div class="word">' + item.w + '</div>' +
            '<div class="py">' + item.py + '</div>' +
            '<div class="tap">点击看意思</div>' +
          '</div>' +
          '<div class="flip-face flip-back">' +
            '<b>' + item.mean + '</b>' +
            '<p>' + item.ex + '</p>' +
          '</div>' +
        '</div>';
      card.addEventListener("click", function () { card.classList.toggle("flipped"); });
      grid.appendChild(card);
    });
  }

  /* ---------- 3. 两江交汇 Canvas 模拟 ---------- */
  function initRiverCanvas() {
    var canvas = $("#riverCanvas");
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    var slider = $("#sedimentRange");
    var output = $("#sedimentVal");
    var note = $("#riverNote");
    var presetBtns = $all(".river-presets .chip");

    var sediment = parseInt(slider ? slider.value : 70, 10);
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = 0, H = 0;
    var particles = [];

    function resize() {
      var rect = canvas.getBoundingClientRect();
      W = rect.width; H = rect.height;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize);

    function lerp(a, b, t) { return a + (b - a) * t; }
    function mix(c1, c2, t) {
      return "rgb(" + Math.round(lerp(c1[0], c2[0], t)) + "," +
        Math.round(lerp(c1[1], c2[1], t)) + "," +
        Math.round(lerp(c1[2], c2[2], t)) + ")";
    }

    // 长江中线（从左上蜿蜒到右下）
    function yangtzeY(x, time) {
      var p = x / W;
      return H * (0.24 + 0.42 * p) +
        Math.sin(p * 5.2 + time * 0.5) * H * 0.035 +
        Math.sin(p * 11 + time * 0.9) * H * 0.014;
    }
    function bandHalf(x) {
      var p = x / W;
      return H * (0.16 + 0.10 * p);
    }

    function ensureParticles() {
      if (particles.length) return;
      for (var i = 0; i < 70; i++) {
        particles.push({
          x: Math.random() * W,
          y: Math.random() * H,
          r: 1.2 + Math.random() * 2.4,
          speed: 14 + Math.random() * 26,
          type: Math.random() > 0.5 ? 1 : 0
        });
      }
    }

    var start = performance.now();
    function frame(now) {
      var time = (now - start) / 1000;
      ensureParticles();

      // 嘉陵江底色（青绿）
      var jialing = mix([74, 158, 150], [46, 128, 132], 0.35 + 0.1 * Math.sin(time * 0.4));
      ctx.fillStyle = jialing;
      ctx.fillRect(0, 0, W, H);

      // 长江含沙量颜色：清绿 -> 金黄 -> 黄褐
      var t = sediment / 100;
      var yangtze = t < 0.5
        ? mix([126, 184, 170], [214, 178, 96], t * 2)
        : mix([214, 178, 96], [178, 112, 42], (t - 0.5) * 2);

      // 绘制弯曲长江带
      ctx.beginPath();
      for (var x = 0; x <= W; x += 8) {
        var y = yangtzeY(x, time) - bandHalf(x);
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      for (var x2 = W; x2 >= 0; x2 -= 8) {
        ctx.lineTo(x2, yangtzeY(x2, time) + bandHalf(x2));
      }
      ctx.closePath();
      ctx.fillStyle = yangtze;
      ctx.fill();

      // 分界线波纹
      ctx.beginPath();
      for (var xx = 0; xx <= W; xx += 6) {
        var yy = yangtzeY(xx, time) - bandHalf(xx);
        if (xx === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
      }
      ctx.strokeStyle = "rgba(255,255,255,.45)";
      ctx.lineWidth = 2;
      ctx.stroke();

      // 流动粒子
      particles.forEach(function (p) {
        p.x += p.speed * 0.016;
        if (p.x > W + 6) { p.x = -6; p.y = Math.random() * H; }
        var inYangtze = Math.abs(p.y - yangtzeY(p.x, time)) < bandHalf(p.x);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = inYangtze ? "rgba(255,240,200,.5)" : "rgba(220,255,250,.4)";
        ctx.fill();
      });

      // 地名标注
      ctx.font = "700 15px 'Noto Sans SC', sans-serif";
      ctx.fillStyle = "rgba(255,255,255,.92)";
      ctx.shadowColor = "rgba(0,0,0,.4)";
      ctx.shadowBlur = 6;
      ctx.fillText("嘉陵江（青绿）", 22, H - 26);
      ctx.fillText("长江（含沙量 " + sediment + "%）", 22, 30);
      ctx.shadowBlur = 0;

      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);

    function updateNote() {
      if (!note) return;
      if (sediment >= 70) {
        note.textContent = "上游降雨后长江含沙量升高，呈黄褐色；嘉陵江相对清澈，两江在朝天门泾渭分明，像一锅巨大的“鸳鸯锅”。";
      } else if (sediment >= 40) {
        note.textContent = "含沙量中等时，两江颜色过渡柔和，分界线仍可辨认，是朝天门常见的交汇状态。";
      } else {
        note.textContent = "枯水或晴好时长江较清，与嘉陵江同为青绿色，“鸳鸯锅”分界线会减弱，想看分明景观建议关注雨后水量。";
      }
      if (output) output.textContent = sediment + "%";
    }

    if (slider) {
      slider.addEventListener("input", function () {
        sediment = parseInt(slider.value, 10);
        updateNote();
      });
    }
    presetBtns.forEach(function (b) {
      b.addEventListener("click", function () {
        presetBtns.forEach(function (x) { x.classList.remove("active"); });
        b.classList.add("active");
        sediment = parseInt(b.getAttribute("data-sediment"), 10);
        if (slider) slider.value = sediment;
        updateNote();
      });
    });
    updateNote();
  }

  /* ---------- 4. 旅行预算计算器 ---------- */
  function initBudget() {
    var box = $("#budgetLab");
    if (!box) return;

    var LEVELS = {
      budget:  { name: "穷游", stay: 120, food: 80,  traffic: 30, ticket: 40 },
      comfort: { name: "舒适", stay: 300, food: 150, traffic: 60, ticket: 100 },
      luxury:  { name: "轻奢", stay: 650, food: 300, traffic: 120, ticket: 200 }
    };
    var state = { days: 3, people: 2, level: "comfort" };

    var daysVal = $("#daysVal", box);
    var peopleVal = $("#peopleVal", box);
    var totalEl = $("#budgetTotal", box);
    var perEl = $("#budgetPer", box);
    var linesEl = $("#budgetLines", box);

    function money(n) { return "¥" + Math.round(n).toLocaleString("zh-CN"); }

    function render() {
      daysVal.textContent = state.days + " 天";
      peopleVal.textContent = state.people + " 人";
      var p = LEVELS[state.level];
      var rooms = Math.ceil(state.people / 2);

      var stay = p.stay * state.days * rooms;
      var food = p.food * state.days * state.people;
      var traffic = p.traffic * state.days * state.people;
      var ticket = p.ticket * state.days * state.people;
      var total = stay + food + traffic + ticket;

      totalEl.innerHTML = money(total) + ' <small>总计</small>';
      perEl.textContent = "人均约 " + money(total / state.people) + "（按 " + rooms + " 间房估算）";

      var rows = [
        ["住宿（" + rooms + " 间 × " + state.days + " 晚）", stay],
        ["餐饮（火锅小面江湖菜）", food],
        ["市内交通（轨道/索道/打车）", traffic],
        ["景点门票与体验", ticket]
      ];
      linesEl.innerHTML = rows.map(function (r) {
        return '<div class="budget-line"><span>' + r[0] + '</span><span>' + money(r[1]) + "</span></div>";
      }).join("");
    }

    $all(".stepper button", box).forEach(function (btn) {
      btn.addEventListener("click", function () {
        var target = btn.getAttribute("data-target");
        var delta = parseInt(btn.getAttribute("data-delta"), 10);
        state[target] = Math.max(target === "days" ? 1 : 1,
          Math.min(target === "days" ? 7 : 8, state[target] + delta));
        render();
      });
    });

    $all(".seg button[data-level]", box).forEach(function (btn) {
      btn.addEventListener("click", function () {
        $all(".seg button[data-level]", box).forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        state.level = btn.getAttribute("data-level");
        render();
      });
    });

    render();
  }

  /* ---------- 5. 声景台联动 ---------- */
  function initSoundLab() {
    var modes = $all(".sound-mode[data-sound]");
    if (!modes.length || !window.CQAudio) return;

    function sync(scene) {
      modes.forEach(function (b) {
        b.classList.toggle("active", b.getAttribute("data-sound") === scene);
      });
    }
    modes.forEach(function (b) {
      b.addEventListener("click", function () {
        var s = b.getAttribute("data-sound");
        CQAudio.setScene(s);
        CQAudio.play();
        sync(s);
      });
    });
    document.addEventListener("cq-scene-change", function (e) {
      if (e.detail && e.detail.scene) sync(e.detail.scene);
    });
    sync(CQAudio.getScene());

    var playBtn = $("#soundToggle");
    if (playBtn) {
      playBtn.addEventListener("click", function () { CQAudio.toggle(); });
      document.addEventListener("cq-scene-change", function (e) {
        playBtn.textContent = e.detail.playing ? "⏸ 暂停音乐" : "▶ 播放氛围音乐";
      });
    }
  }
})();
