/* ============================================================
   重庆城市文旅网站 · 全局交互脚本 main.js
   原生 JavaScript，无任何框架依赖
   模块：导航 / 回到顶部 / 滚动动画 / 首页轮播 / 数字计数
        筛选与收藏 / 景点详情弹窗 / 图库灯箱 / 标签页
        手风琴 / 美食随机推荐 / 知识测验 / 留言板
   ============================================================ */
(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", function () {
    initNavbar();
    initBackTop();
    initReveal();
    initCounters();
    initHeroSlider();
    initFilters();
    initFavorites();
    initSpotModal();
    initLightbox();
    initTabs();
    initAccordion();
    initFoodPicker();
    initQuiz();
    initMessageBoard();
    initLizibaTrain();
    setYear();
  });

  /* ---------- 工具函数 ---------- */
  function $(selector, ctx) { return (ctx || document).querySelector(selector); }
  function $all(selector, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(selector)); }

  function toast(msg) {
    var el = $("#toast");
    if (!el) return;
    el.innerHTML = "<span>✅</span><span>" + msg + "</span>";
    el.classList.add("show");
    clearTimeout(el._timer);
    el._timer = setTimeout(function () { el.classList.remove("show"); }, 2400);
  }

  function setYear() {
    $all(".js-year").forEach(function (n) { n.textContent = new Date().getFullYear(); });
  }

  /* ---------- 1. 导航栏：滚动变色 + 移动端菜单 ---------- */
  function initNavbar() {
    var nav = $(".navbar");
    var toggle = $(".nav-toggle");
    var links = $(".nav-links");

    function onScroll() {
      if (!nav) return;
      if (window.scrollY > 40) nav.classList.add("scrolled");
      else nav.classList.remove("scrolled");
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    if (toggle && links) {
      toggle.addEventListener("click", function () {
        toggle.classList.toggle("open");
        links.classList.toggle("open");
        document.body.style.overflow = links.classList.contains("open") ? "hidden" : "";
      });
      $all("a", links).forEach(function (a) {
        a.addEventListener("click", function () {
          toggle.classList.remove("open");
          links.classList.remove("open");
          document.body.style.overflow = "";
        });
      });
    }
  }

  /* ---------- 2. 回到顶部 ---------- */
  function initBackTop() {
    var btn = $(".to-top");
    if (!btn) return;
    window.addEventListener("scroll", function () {
      btn.classList.toggle("show", window.scrollY > 500);
    }, { passive: true });
    btn.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  /* ---------- 3. 滚动进入动画 ---------- */
  function initReveal() {
    var items = $all(".reveal");
    if (!items.length || !("IntersectionObserver" in window)) {
      items.forEach(function (el) { el.classList.add("in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    items.forEach(function (el) { io.observe(el); });
  }

  /* ---------- 4. 数字滚动计数 ---------- */
  function initCounters() {
    var nums = $all(".stat-num[data-count]");
    if (!nums.length) return;

    function run(el) {
      var target = parseFloat(el.getAttribute("data-count"));
      var decimals = (el.getAttribute("data-decimals") | 0);
      var suffix = el.getAttribute("data-suffix") || "";
      var duration = 1800;
      var start = null;
      function frame(ts) {
        if (!start) start = ts;
        var p = Math.min((ts - start) / duration, 1);
        var eased = 1 - Math.pow(1 - p, 3);
        var val = target * eased;
        el.innerHTML = val.toFixed(decimals) + (suffix ? "<small>" + suffix + "</small>" : "");
        if (p < 1) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    }

    if (!("IntersectionObserver" in window)) { nums.forEach(run); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { run(e.target); io.unobserve(e.target); }
      });
    }, { threshold: 0.5 });
    nums.forEach(function (n) { io.observe(n); });
  }

  /* ---------- 5. 首页 Hero 轮播 ---------- */
  function initHeroSlider() {
    var hero = $(".hero");
    if (!hero) return;
    var slides = $all(".hero-slide", hero);
    var dotsWrap = $(".hero-dots", hero);
    var prev = $(".hero-arrow--prev", hero);
    var next = $(".hero-arrow--next", hero);
    if (slides.length <= 1) return;

    var idx = 0, timer = null;
    var dots = [];

    slides.forEach(function (_, i) {
      var b = document.createElement("button");
      b.setAttribute("aria-label", "切换到第 " + (i + 1) + " 张");
      b.addEventListener("click", function () { go(i); restart(); });
      dotsWrap.appendChild(b);
      dots.push(b);
    });

    function go(n) {
      idx = (n + slides.length) % slides.length;
      slides.forEach(function (s, i) { s.classList.toggle("active", i === idx); });
      dots.forEach(function (d, i) { d.classList.toggle("active", i === idx); });
    }
    function start() { timer = setInterval(function () { go(idx + 1); }, 5200); }
    function stop() { clearInterval(timer); }
    function restart() { stop(); start(); }

    if (prev) prev.addEventListener("click", function () { go(idx - 1); restart(); });
    if (next) next.addEventListener("click", function () { go(idx + 1); restart(); });
    hero.addEventListener("mouseenter", stop);
    hero.addEventListener("mouseleave", start);

    // 触摸滑动
    var startX = 0;
    hero.addEventListener("touchstart", function (e) { startX = e.touches[0].clientX; stop(); }, { passive: true });
    hero.addEventListener("touchend", function (e) {
      var dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 50) go(idx + (dx < 0 ? 1 : -1));
      start();
    }, { passive: true });

    go(0);
    start();
  }

  /* ---------- 6. 分类筛选（景点 / 美食 / 图库通用） ---------- */
  function initFilters() {
    $all("[data-filter-group]").forEach(function (group) {
      var btns = $all(".filter-btn", group);
      var targetSel = group.getAttribute("data-target");
      var items = $all(targetSel);
      if (!btns.length || !items.length) return;

      btns.forEach(function (btn) {
        btn.addEventListener("click", function () {
          var cat = btn.getAttribute("data-filter");
          btns.forEach(function (b) { b.classList.remove("active"); });
          btn.classList.add("active");

          items.forEach(function (item) {
            var cats = (item.getAttribute("data-cat") || "").split(/\s+/);
            var show = cat === "all" || cats.indexOf(cat) !== -1;
            if (show) {
              item.classList.remove("hide");
              item.style.display = "";
              item.style.animation = "none";
              // 触发重排后重新播放进入动画
              void item.offsetWidth;
              item.style.animation = "fadeUp .45s ease both";
            } else {
              item.classList.add("hide");
              item.style.display = "none";
            }
          });
        });
      });
    });
  }

  /* ---------- 7. 景点收藏（localStorage） ---------- */
  function initFavorites() {
    var KEY = "cq_favorites";
    var favs = [];
    try { favs = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { favs = []; }

    function save() {
      try { localStorage.setItem(KEY, JSON.stringify(favs)); } catch (e) {}
    }

    $all(".fav-btn").forEach(function (btn) {
      var id = btn.getAttribute("data-id");
      if (favs.indexOf(id) !== -1) { btn.classList.add("active"); btn.textContent = "♥"; }

      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        var pos = favs.indexOf(id);
        if (pos === -1) {
          favs.push(id);
          btn.classList.add("active");
          btn.textContent = "♥";
          toast("已加入我的收藏 ❤");
        } else {
          favs.splice(pos, 1);
          btn.classList.remove("active");
          btn.textContent = "♡";
          toast("已取消收藏");
        }
        save();
      });
    });
  }

  /* ---------- 8. 景点 / 美食详情弹窗 ---------- */
  var DETAILS = {
    hongyadong: {
      title: "洪崖洞民俗风貌区", en: "Hongya Cave · 吊脚楼群",
      tags: ["免费开放", "夜景地标", "拍照出片", "建议游玩 2 小时"],
      long: "洪崖洞依山就势、沿江而建，是复原的巴渝传统吊脚楼建筑群，共 11 层，从顶层沧白路和底层滨江路都能进入，是重庆“8D 魔幻地形”的经典注脚。入夜后暖黄色灯光层层亮起，与千厮门嘉陵江大桥交相辉映，宛如《千与千寻》中的汤屋。",
      ticket: "免费（部分楼层商业消费自理）",
      time: "全天开放，亮灯约 18:30—23:00（随季节调整）",
      traffic: "轨道交通 1/6 号线小什字站步行约 8 分钟",
      tips: "最佳机位在千厮门大桥人行道或江北大剧院江边；节假日人流极大，建议错峰、慢行，听从限流引导。"
    },
    jiefangbei: {
      title: "解放碑步行街", en: "Jiefangbei · 城市心脏",
      tags: ["免费开放", "商业中心", "历史地标", "建议游玩 1.5 小时"],
      long: "解放碑是全国唯一一座纪念中华民族抗日战争胜利的纪念碑，前身是“抗战胜利纪功碑”。如今以碑为中心形成重庆最繁华的商圈，高楼林立、霓虹璀璨，是感受山城都市脉搏与跨年倒计时的核心地点。",
      ticket: "免费",
      time: "街区全天开放，商铺一般 10:00—22:00",
      traffic: "轨道交通 1/2 号线较场口站，或 2 号线临江门站",
      tips: "可与八一路好吃街连在一起逛，晚餐后步行至洪崖洞约 10 分钟，顺路看夜景。"
    },
    cableway: {
      title: "长江索道", en: "Yangtze River Cableway · 过江空中走廊",
      tags: ["交通体验", "日落夜景", "建议预留 1 小时"],
      long: "长江索道连接渝中区新华路与南岸区上新街，是仍在运行的跨江客运索道，被誉为“万里长江第一条空中走廊”。轿厢横跨长江，可俯瞰两江汇流、两岸摩天楼与往来船只，是重庆最具代表性的立体交通体验之一。",
      ticket: "参考单程 30 元、往返 50 元（以官方售票为准）",
      time: "一般 8:00—22:00（季节可能调整）",
      traffic: "新华路索道站近小什字站；上新街站近轨道交通上新街站",
      tips: "工作日上午或傍晚蓝调时段排队较短；想拍轿厢与城市同框，可让同行者在站台外拍摄。"
    },
    liziba: {
      title: "李子坝轻轨穿楼", en: "Liziba Station · 列车穿楼奇观",
      tags: ["免费观景", "网红打卡", "轨道交通 2 号线", "建议游玩 40 分钟"],
      long: "轨道交通 2 号线列车从 19 层居民楼的 6—8 层穿楼而过，车站与住宅楼一体化设计，是重庆“立体交通”与山地城市空间利用的标志性景观。楼下专门修建了观景平台，可完整拍摄列车进站、穿楼的瞬间。",
      ticket: "观景平台免费；乘车按轨道交通里程计费",
      time: "观景平台全天开放，列车运营约 6:30—23:00",
      traffic: "轨道交通 2 号线李子坝站，出站按指引至李子坝观景平台",
      tips: "列车几分钟一班，可提前举好手机录像；观景平台有摄影师提供付费拍照，按需选择。"
    },
    ciqikou: {
      title: "磁器口古镇", en: "Ciqikou Ancient Town · 千年水陆码头",
      tags: ["免费开放", "古镇老街", "小吃集中", "建议游玩 2—3 小时"],
      long: "磁器口始建于宋代，明清时因瓷器转运而兴盛，是嘉陵江边重要的水陆码头。青石板路两旁是明清风格的吊脚楼与商铺，陈麻花、毛血旺、酸辣粉、糍粑等小吃云集，巷弄深处还保留着老重庆的茶馆与烟火气。",
      ticket: "免费（部分小景点收费）",
      time: "街区全天开放，商铺约 9:00—22:00",
      traffic: "轨道交通 1 号线磁器口站步行可达",
      tips: "主街较拥挤，可拐入侧巷和后街感受安静的老巷；毛血旺发源于此，值得安排一餐。"
    },
    nanshan: {
      title: "南山一棵树观景台", en: "Nanshan Tree Viewing Platform · 夜景制高点",
      tags: ["夜景全景", "摄影胜地", "建议傍晚前往"],
      long: "南山一棵树位于南岸区南山半山腰，因保留一棵大黄葛树而得名，是俯瞰渝中半岛全景的经典制高点。夜幕降临，两江环抱的半岛灯火层层铺展，桥梁与游船流光溢彩，重庆“小香港”般的夜景尽收眼底。",
      ticket: "参考门票约 30 元（以景区官方公示为准）",
      time: "一般 9:00—22:30（季节调整，建议日落前到达）",
      traffic: "建议打车或乘公交至南山一棵树观景台；下山高峰排队较长",
      tips: "晴天通透度高，雨雾天能见度下降；可与南山黄桷垭老街、南山火锅一条街串联安排。"
    },
    hotpot: {
      title: "重庆九宫格火锅", en: "Chongqing Hot Pot",
      tags: ["麻辣鲜香", "市级非遗", "辣度 ★★★★★"],
      long: "重庆火锅源于码头船工的“水八块”吃法，以牛油、郫县豆瓣、花椒、辣椒熬制厚重红汤。九宫格并非九种汤底，而是用木格分区，便于区分食材与涮煮火候。毛肚“七上八下”、鸭肠打卷即食，蘸料以蒜泥香油碟为正宗。",
      ticket: "人均参考 80—150 元",
      time: "晚餐与夜宵时段最热闹",
      traffic: "渝中、观音桥、南山火锅一条街均有大量门店",
      tips: "怕辣可选鸳鸯锅，但老饕更推荐全红锅；配冰粉、酸梅汤或唯怡豆奶解辣。"
    },
    xiaomian: {
      title: "重庆小面 / 豌杂面", en: "Chongqing Xiaomian",
      tags: ["早餐之魂", "麻辣鲜香", "辣度 ★★★★"],
      long: "重庆小面是重庆人的早餐信仰，以碱水细面搭配红油、花椒面、芽菜、榨菜、花生碎与姜水，调料多达十几种。豌杂面则在小面基础上加入耙豌豆与杂酱，干溜拌匀后酱香浓郁、口感绵密。",
      ticket: "人均参考 10—20 元",
      time: "多为早餐至午餐，部分面馆全天营业",
      traffic: "街边老店往往藏在社区巷口，看本地人排队即可",
      tips: "点单暗号：“干溜”少汤、“提黄”面硬、“多菜”加青菜；不能吃辣可要求“微辣或清汤”。"
    },
    suanlafen: {
      title: "重庆酸辣粉", en: "Hot and Sour Rice Noodles",
      tags: ["街头小吃", "酸辣开胃", "辣度 ★★★"],
      long: "酸辣粉以红薯粉为主料，粉条 Q 弹滑溜，汤底以醋、红油、花椒和榨菜、黄豆、香菜调成，酸、辣、鲜、香、脆层次分明。磁器口古镇的酸辣粉尤为出名，常能看到食客端着纸碗站在街边呼哧呼哧地吃。",
      ticket: "人均参考 10—18 元",
      time: "小吃店与古镇摊位全天供应",
      traffic: "解放碑好吃街、磁器口古镇、各大商圈均有",
      tips: "红薯粉易坨，建议现做现吃；加一份杂酱或肥肠更满足。"
    },
    maoxuewang: {
      title: "磁器口毛血旺", en: "Mao Xue Wang · 江湖菜代表",
      tags: ["江湖菜鼻祖", "磁器口发源", "辣度 ★★★★"],
      long: "毛血旺发源于重庆磁器口，是重庆江湖菜的代表之一。以鸭血为主料，搭配毛肚、黄喉、午餐肉、黄豆芽等，在红油麻辣汤汁中煮透，最后淋上滚烫的干辣椒花椒油，滋啦作响、麻辣浓香，下饭极佳。",
      ticket: "人均参考 50—90 元",
      time: "午晚餐时段",
      traffic: "磁器口古镇及主城各大江湖菜馆",
      tips: "分量通常较大，建议多人分食；搭配米饭和清淡蔬菜平衡辣度。"
    }
  };

  function initSpotModal() {
    var modal = $("#detailModal");
    if (!modal) return;
    var img = $(".modal__hero img", modal);
    var title = $(".modal__hero h3", modal);
    var tags = $(".modal__tags", modal);
    var longP = $(".modal__long", modal);
    var ticket = $(".modal__ticket", modal);
    var time = $(".modal__time", modal);
    var traffic = $(".modal__traffic", modal);
    var tips = $(".modal__tips", modal);

    function open(id, fallback) {
      var d = DETAILS[id];
      if (!d && fallback) d = fallback;
      if (!d) return;
      title.textContent = d.title;
      img.src = fallback && fallback.img ? fallback.img : (d.img || "");
      img.alt = d.title;
      longP.textContent = d.long;
      ticket.textContent = d.ticket || "详见店内/景区公示";
      time.textContent = d.time || "以实际开放时间为准";
      traffic.textContent = d.traffic || "建议使用地图导航";
      tips.textContent = d.tips || "";
      tags.innerHTML = "";
      (d.tags || []).forEach(function (t) {
        var s = document.createElement("span");
        s.className = "tag tag--gold";
        s.textContent = t;
        tags.appendChild(s);
      });
      modal.classList.add("open");
      document.body.style.overflow = "hidden";
    }
    function close() {
      modal.classList.remove("open");
      document.body.style.overflow = "";
    }

    $all("[data-detail]").forEach(function (card) {
      card.addEventListener("click", function (e) {
        if (e.target.closest(".fav-btn")) return;
        var id = card.getAttribute("data-detail");
        var cardImg = $("img", card);
        open(id, { img: cardImg ? cardImg.src : "" });
      });
    });

    $all("[data-modal-close]").forEach(function (b) { b.addEventListener("click", close); });
    modal.addEventListener("click", function (e) { if (e.target === modal) close(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
  }

  /* ---------- 9. 图库灯箱 ---------- */
  function initLightbox() {
    var items = $all(".gallery-item");
    var box = $("#lightbox");
    if (!items.length || !box) return;

    var lbImg = $(".lightbox img", box);
    var lbCap = $(".lightbox__cap", box);
    var current = 0;
    var visible = [];

    function collect() {
      visible = items.filter(function (it) { return it.style.display !== "none" && !it.classList.contains("hide"); });
    }
    function render(i) {
      current = (i + visible.length) % visible.length;
      var item = visible[current];
      var img = $("img", item);
      var cap = $("b", item);
      var sub = $("span", item);
      lbImg.src = img.src;
      lbImg.alt = img.alt;
      lbCap.innerHTML = (cap ? cap.textContent : "") + (sub ? " · " + sub.textContent : "");
    }
    function open(i) {
      collect();
      if (!visible.length) return;
      render(i);
      box.classList.add("open");
      document.body.style.overflow = "hidden";
    }
    function close() { box.classList.remove("open"); document.body.style.overflow = ""; }

    items.forEach(function (item) {
      item.addEventListener("click", function () {
        collect();
        open(visible.indexOf(item));
      });
    });
    $(".lightbox__close", box).addEventListener("click", close);
    $(".lightbox__prev", box).addEventListener("click", function (e) { e.stopPropagation(); render(current - 1); });
    $(".lightbox__next", box).addEventListener("click", function (e) { e.stopPropagation(); render(current + 1); });
    box.addEventListener("click", function (e) { if (e.target === box) close(); });
    document.addEventListener("keydown", function (e) {
      if (!box.classList.contains("open")) return;
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") render(current - 1);
      if (e.key === "ArrowRight") render(current + 1);
    });
  }

  /* ---------- 10. 行程标签页 ---------- */
  function initTabs() {
    $all(".tabs").forEach(function (tabBar) {
      var btns = $all(".tab-btn", tabBar);
      var group = tabBar.getAttribute("data-tab-group");
      var panels = $all('.tab-panel[data-panel-group="' + group + '"]');
      btns.forEach(function (btn) {
        btn.addEventListener("click", function () {
          var target = btn.getAttribute("data-tab");
          btns.forEach(function (b) { b.classList.remove("active"); });
          btn.classList.add("active");
          panels.forEach(function (p) {
            p.classList.toggle("active", p.getAttribute("data-panel") === target);
          });
        });
      });
    });
  }

  /* ---------- 11. FAQ 手风琴 ---------- */
  function initAccordion() {
    $all(".acc-item").forEach(function (item) {
      var head = $(".acc-head", item);
      var body = $(".acc-body", item);
      head.addEventListener("click", function () {
        var isOpen = item.classList.contains("open");
        $all(".acc-item").forEach(function (other) {
          other.classList.remove("open");
          $(".acc-body", other).style.maxHeight = null;
        });
        if (!isOpen) {
          item.classList.add("open");
          body.style.maxHeight = body.scrollHeight + "px";
        }
      });
    });
  }

  /* ---------- 12. 美食随机推荐 ---------- */
  function initFoodPicker() {
    var btn = $("#pickFood");
    if (!btn) return;
    var foods = [
      { emoji: "🍲", name: "九宫格火锅", tip: "毛肚七上八下约 15 秒，蘸香油蒜泥碟，配冰粉解辣。" },
      { emoji: "🍜", name: "豌杂面（干溜）", tip: "耙豌豆裹满杂酱，拌匀后每一根面都入味，记得加青菜。" },
      { emoji: "🌶️", name: "重庆酸辣粉", tip: "红薯粉 Q 弹滑溜，酸辣开胃，现做现吃口感最佳。" },
      { emoji: "🥘", name: "磁器口毛血旺", tip: "鸭血嫩滑、毛肚脆爽，淋上热油辣子，米饭准备好。" },
      { emoji: "🥟", name: "山城小汤圆", tip: "软糯香甜，吃完麻辣后来一碗，温柔解辣。" },
      { emoji: "🍢", name: "烤脑花 & 烧烤", tip: "夜宵档的灵魂，配一瓶冰啤酒，感受山城夜生活。" }
    ];
    var emojiEl = $(".picker-emoji");
    var nameEl = $(".picker-name");
    var tipEl = $(".picker-tip");
    var rolling = false;

    btn.addEventListener("click", function () {
      if (rolling) return;
      rolling = true;
      btn.disabled = true;
      btn.textContent = "抽取中…";
      nameEl.classList.add("rolling");
      var count = 0;
      var timer = setInterval(function () {
        var f = foods[Math.floor(Math.random() * foods.length)];
        emojiEl.textContent = f.emoji;
        nameEl.textContent = f.name;
        count++;
        if (count > 12) {
          clearInterval(timer);
          var picked = foods[Math.floor(Math.random() * foods.length)];
          emojiEl.textContent = picked.emoji;
          nameEl.textContent = picked.name;
          tipEl.textContent = picked.tip;
          nameEl.classList.remove("rolling");
          btn.disabled = false;
          btn.textContent = "再抽一次";
          rolling = false;
        }
      }, 90);
    });
  }

  /* ---------- 13. 重庆知识小测验 ---------- */
  function initQuiz() {
    var box = $("#quiz");
    if (!box) return;

    var QUESTIONS = [
      {
        q: "重庆的简称是？",
        options: ["渝", "蓉", "黔", "滇"],
        answer: 0,
        explain: "重庆简称“渝”，因嘉陵江古称“渝水”，隋代曾置渝州。"
      },
      {
        q: "长江与嘉陵江在重庆的哪个地方交汇？",
        options: ["朝天门", "磁器口", "李子坝", "解放碑"],
        answer: 0,
        explain: "朝天门位于渝中半岛尖端，是长江与嘉陵江交汇之处，也是重庆古城门之一。"
      },
      {
        q: "洪崖洞最具代表性的传统建筑形式是？",
        options: ["四合院", "吊脚楼", "土楼", "窑洞"],
        answer: 1,
        explain: "洪崖洞复原了巴渝山地吊脚楼建筑群，依山就势、层层叠叠，共 11 层。"
      },
      {
        q: "李子坝地铁站因什么景观而走红？",
        options: ["列车从居民楼中穿过", "过江索道", "地下瀑布", "楼顶滑雪场"],
        answer: 0,
        explain: "轨道交通 2 号线列车从李子坝站所在居民楼的 6—8 层穿楼而过，是立体交通的奇观。"
      },
      {
        q: "毛血旺这道江湖菜发源于重庆哪个古镇？",
        options: ["磁器口", "龚滩古镇", "安居古城", "西沱古镇"],
        answer: 0,
        explain: "毛血旺发源于沙坪坝磁器口古镇，是重庆江湖菜的代表之一。"
      }
    ];

    var idx = 0, score = 0, answered = false;
    var qEl = $(".quiz-question", box);
    var optsEl = $(".quiz-options", box);
    var fbEl = $(".quiz-feedback", box);
    var progEl = $(".quiz-progress i", box);
    var metaEl = $(".quiz-meta", box);
    var bodyEl = $(".quiz-body", box);
    var resultEl = $(".quiz-result", box);

    function renderQuestion() {
      answered = false;
      var data = QUESTIONS[idx];
      progEl.style.width = (idx / QUESTIONS.length * 100) + "%";
      metaEl.innerHTML = "第 <b>" + (idx + 1) + "</b> / " + QUESTIONS.length + " 题 · 当前得分 <b>" + score + "</b>";
      qEl.textContent = data.q;
      optsEl.innerHTML = "";
      fbEl.className = "quiz-feedback";
      fbEl.textContent = "";

      data.options.forEach(function (text, i) {
        var b = document.createElement("button");
        b.className = "quiz-opt";
        b.innerHTML = '<span class="key">' + "ABCD"[i] + "</span><span>" + text + "</span>";
        b.addEventListener("click", function () { choose(i, b); });
        optsEl.appendChild(b);
      });
    }

    function choose(i, btn) {
      if (answered) return;
      answered = true;
      var data = QUESTIONS[idx];
      var btns = $all(".quiz-opt", optsEl);
      btns.forEach(function (b) { b.disabled = true; });

      if (i === data.answer) {
        score++;
        btn.classList.add("correct");
        fbEl.className = "quiz-feedback show ok";
        fbEl.innerHTML = "✅ 回答正确！" + data.explain;
      } else {
        btn.classList.add("wrong");
        btns[data.answer].classList.add("correct");
        fbEl.className = "quiz-feedback show no";
        fbEl.innerHTML = "❌ 回答错误。正确答案是「" + data.options[data.answer] + "」。" + data.explain;
      }

      var next = document.createElement("button");
      next.className = "btn btn-primary btn-sm";
      next.style.marginTop = "16px";
      next.textContent = idx === QUESTIONS.length - 1 ? "查看成绩" : "下一题 →";
      next.addEventListener("click", function () {
        idx++;
        if (idx < QUESTIONS.length) renderQuestion();
        else showResult();
      });
      fbEl.appendChild(document.createElement("br"));
      fbEl.appendChild(next);
      metaEl.innerHTML = "第 <b>" + (idx + 1) + "</b> / " + QUESTIONS.length + " 题 · 当前得分 <b>" + score + "</b>";
    }

    function showResult() {
      bodyEl.style.display = "none";
      resultEl.classList.add("show");
      progEl.style.width = "100%";
      var pct = Math.round(score / QUESTIONS.length * 100);
      $(".quiz-score-ring", resultEl).style.setProperty("--p", pct + "%");
      $(".quiz-score-ring b", resultEl).textContent = score + "/" + QUESTIONS.length;
      var title = $(".quiz-result h3", resultEl);
      var msg = $(".quiz-result p", resultEl);
      if (pct === 100) { title.textContent = "山城通！你就是重庆代言人 🎉"; msg.textContent = "满分！洪崖洞的灯为你而亮，火锅已经安排上了。"; }
      else if (pct >= 60) { title.textContent = "相当了解重庆！"; msg.textContent = "再逛一圈景点、吃一顿火锅，就能解锁全部山城冷知识。"; }
      else { title.textContent = "未来的重庆旅行家"; msg.textContent = "别灰心，浏览本站的景点与美食攻略后再来挑战吧！"; }

      $("#quizRestart", resultEl).addEventListener("click", function () {
        idx = 0; score = 0;
        resultEl.classList.remove("show");
        bodyEl.style.display = "";
        renderQuestion();
      });
    }

    renderQuestion();
  }

  /* ---------- 14. 留言板（本地存储） ---------- */
  function initMessageBoard() {
    var form = $("#messageForm");
    var list = $("#messageList");
    if (!form || !list) return;

    var KEY = "cq_messages";
    var messages = [];
    try { messages = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { messages = []; }

    function save() {
      try { localStorage.setItem(KEY, JSON.stringify(messages)); } catch (e) {}
    }
    function render() {
      if (!messages.length) {
        list.innerHTML = '<div class="empty-tip">还没有留言，快来写下你与重庆的故事或旅行计划吧～</div>';
        return;
      }
      list.innerHTML = "";
      messages.slice().reverse().forEach(function (m) {
        var item = document.createElement("div");
        item.className = "message-item";
        var head = document.createElement("div");
        head.className = "message-item__head";
        var b = document.createElement("b");
        b.textContent = "🧑 " + m.name;
        var time = document.createElement("time");
        time.textContent = m.time;
        head.appendChild(b); head.appendChild(time);
        var p = document.createElement("p");
        p.textContent = m.content;
        item.appendChild(head); item.appendChild(p);
        list.appendChild(item);
      });
    }

    function setError(field, hasError) {
      var group = form.querySelector('[data-field="' + field + '"]');
      if (group) group.classList.toggle("invalid", hasError);
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = $("#msgName").value.trim();
      var content = $("#msgContent").value.trim();
      var ok = true;

      setError("name", name.length < 2);
      setError("content", content.length < 5);
      if (name.length < 2 || content.length < 5) {
        toast("请检查填写内容");
        return;
      }

      var now = new Date();
      var pad = function (n) { return n < 10 ? "0" + n : n; };
      messages.push({
        name: name,
        content: content,
        time: now.getFullYear() + "-" + pad(now.getMonth() + 1) + "-" + pad(now.getDate()) +
              " " + pad(now.getHours()) + ":" + pad(now.getMinutes())
      });
      save();
      render();
      form.reset();
      toast("留言成功，已保存到本地！");
    });

    ["msgName", "msgContent"].forEach(function (id) {
      var input = document.getElementById(id);
      if (input) input.addEventListener("input", function () {
        setError(id === "msgName" ? "name" : "content", false);
      });
    });

    render();
  }

  /* ---------- 李子坝轻轨穿楼动画板块 ---------- */
  function initLizibaTrain() {
    var scene = document.getElementById("lzScene");
    if (!scene) return;

    // 生成楼体窗户（固定规则点亮部分窗户，避免每次渲染闪烁变化）
    $all(".lz-windows", scene).forEach(function (box) {
      var rows = parseInt(box.getAttribute("data-rows"), 10) || 4;
      var cols = parseInt(box.getAttribute("data-cols"), 10) || 7;
      var html = "";
      for (var r = 0; r < rows; r++) {
        for (var c = 0; c < cols; c++) {
          var lit = ((r * 7 + c * 3) % 6 === 0) ? ' class="is-lit"' : "";
          html += "<i" + lit + "></i>";
        }
      }
      box.innerHTML = html;
    });

    // 生成观景平台人群剪影
    var crowd = document.getElementById("lzCrowd");
    if (crowd) {
      var colors = ["#2f6fed", "#e0556b", "#1f9d63", "#f0a330", "#7a5af0",
                    "#2bb3c0", "#e07b39", "#4b5563", "#d946ef", "#0ea5e9", "#ef4444"];
      var people = "";
      for (var i = 0; i < 11; i++) {
        var phone = (i % 3 === 1) ? " is-phone" : "";
        people += '<i class="lz-person' + phone + '" style="--c:' +
                  colors[i % colors.length] + '"><b></b></i>';
      }
      crowd.innerHTML = people;
    }

    // 播放 / 暂停
    var playBtn = document.getElementById("lzPlay");
    if (playBtn) {
      playBtn.addEventListener("click", function () {
        var paused = scene.classList.toggle("is-paused");
        playBtn.textContent = paused ? "▶ 播放动画" : "⏸ 暂停动画";
      });
    }

    // 拍照打卡：闪光 + 本地计数
    var photoBtn = document.getElementById("lzPhoto");
    var flash = document.getElementById("lzFlash");
    var countEl = document.getElementById("lzCount");
    var STORE_KEY = "cq_liziba_photos";
    var count = 0;
    try { count = parseInt(localStorage.getItem(STORE_KEY), 10) || 0; } catch (e) {}

    function renderCount() {
      if (countEl) countEl.textContent = "我的打卡：" + count + " 次";
    }
    renderCount();

    if (photoBtn) {
      photoBtn.addEventListener("click", function () {
        count += 1;
        try { localStorage.setItem(STORE_KEY, String(count)); } catch (e) {}
        renderCount();
        if (flash) {
          flash.classList.remove("fire");
          void flash.offsetWidth; // 重置闪光动画
          flash.classList.add("fire");
        }
        toast("咔嚓！已记录第 " + count + " 次李子坝打卡 📸");
      });
    }
  }
})();
