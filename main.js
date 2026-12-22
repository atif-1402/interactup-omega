/* InteractUp - hero router and 30-second booth.
   Vanilla JS, no dependencies. Everything degrades to readable HTML. */

(function () {
  "use strict";

  /* ------------------------------------------------------------------
     Who are you? router
     ------------------------------------------------------------------ */
  var castingCards = Array.prototype.slice.call(document.querySelectorAll(".choice"));
  var routerPanels = Array.prototype.slice.call(document.querySelectorAll(".scene-panel"));

  function chooseAudience(audience) {
    castingCards.forEach(function (card) {
      card.setAttribute("aria-pressed", String(card.getAttribute("data-audience") === audience));
    });
    routerPanels.forEach(function (panel) {
      panel.hidden = panel.getAttribute("data-panel") !== audience;
    });
  }

  castingCards.forEach(function (card) {
    card.addEventListener("click", function () {
      chooseAudience(card.getAttribute("data-audience"));
    });
  });

  /* ------------------------------------------------------------------
     30-second booth
     ------------------------------------------------------------------ */
  var topics = [
    "Convince the room to delete one app from their phone forever.",
    "Pitch a tiny habit that would change a student's week.",
    "You have one minute of the principal's attention. What do you change?",
    "Defend the most overrated skill you have.",
    "Tell us about a time you changed your mind.",
    "Sell us a ten-minute version of your morning commute.",
    "Argue that being bored is good for you.",
    "Introduce yourself as if you were a movie trailer.",
    "What should every first-year know that no orientation covers?",
    "Take a stand: group projects or solo work?",
    "Explain your favourite subject to a very impatient 8-year-old.",
    "Give a toast at your friend's very ordinary Tuesday.",
    "What is one rule you would rewrite at your college or workplace?",
    "Pitch a festival where screens are not allowed.",
    "Describe your city using only food.",
    "Make the case for asking more questions."
  ];

  var curveballs = [
    "Now say it as a news anchor.",
    "Argue the opposite side.",
    "Add a personal story.",
    "End with a question for the audience.",
    "You are addressing a room of 500. Project.",
    "Slow down to half your speed.",
    "Turn the whole thing into a five-second slogan."
  ];

  var DURATION = 30;
  var CURVEBALL_AT = 15;

  var consoleEl = document.querySelector(".booth-console");
  var clockEl = document.getElementById("booth-clock");
  var statusEl = document.getElementById("booth-status");
  var topicEl = document.getElementById("topic-text");
  var curveEl = document.getElementById("curveball");
  var curveTextEl = document.getElementById("curveball-text");
  var progressEl = document.getElementById("booth-progress");
  var fillEl = document.getElementById("booth-fill");
  var startBtn = document.getElementById("booth-start");
  var newBtn = document.getElementById("booth-new");

  if (!consoleEl || !clockEl || !startBtn) {
    return;
  }

  var remaining = DURATION;
  var endAt = 0;
  var timer = null;
  var running = false;
  var topic = "";
  var curveball = "";

  function pick(list, avoid) {
    var choice = list[Math.floor(Math.random() * list.length)];
    if (list.length > 1 && choice === avoid) {
      choice = list[(list.indexOf(choice) + 1) % list.length];
    }
    return choice;
  }

  function formatTime(seconds) {
    return "0:" + String(seconds).padStart(2, "0");
  }

  function paint() {
    clockEl.textContent = formatTime(remaining);
    fillEl.style.transform = "scaleX(" + (remaining / DURATION) + ")";
    progressEl.setAttribute("aria-valuenow", String(remaining));
  }

  function drawTopic() {
    topic = pick(topics, topic);
    curveball = pick(curveballs, curveball);
    topicEl.textContent = topic;
    curveTextEl.textContent = curveball;
  }

  function stopTimer() {
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
    running = false;
  }

  function tick() {
    var next = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));

    if (next !== remaining) {
      remaining = next;
      paint();
    }

    if (remaining <= CURVEBALL_AT && curveEl.hidden) {
      curveEl.hidden = false;
      consoleEl.classList.add("has-curveball");
      statusEl.textContent = "Curveball";
    }

    if (remaining <= 0) {
      finish();
    }
  }

  function start() {
    if (running) {
      return;
    }
    if (remaining <= 0) {
      remaining = DURATION;
      drawTopic();
    } else if (!topic) {
      drawTopic();
    }

    running = true;
    curveEl.hidden = true;
    consoleEl.classList.remove("has-curveball");
    consoleEl.classList.add("is-live");
    statusEl.textContent = "Speak";
    startBtn.textContent = "Speaking...";
    startBtn.disabled = true;
    newBtn.hidden = false;

    endAt = Date.now() + remaining * 1000;
    timer = setInterval(tick, 250);
  }

  function finish() {
    stopTimer();
    remaining = 0;
    paint();
    consoleEl.classList.remove("is-live");
    statusEl.textContent = "Time's up";
    startBtn.disabled = false;
    startBtn.textContent = "Go again";
  }

  function resetWithNewTopic() {
    stopTimer();
    remaining = DURATION;
    drawTopic();
    curveEl.hidden = true;
    consoleEl.classList.remove("is-live");
    consoleEl.classList.remove("has-curveball");
    statusEl.textContent = "New topic";
    startBtn.disabled = false;
    startBtn.textContent = "Start 30 seconds";
    newBtn.hidden = false;
    paint();
  }

  startBtn.addEventListener("click", function () {
    if (running) { return; }
    startBtn.disabled = true;
    (window.boothMic ? window.boothMic.prepare() : Promise.resolve()).then(start);
  });
  newBtn.addEventListener("click", resetWithNewTopic);

  /* ------------------------------------------------------------------
     Theme: follows the system unless the visitor picks one
     ------------------------------------------------------------------ */
  var themeToggle = document.getElementById("theme-toggle");
  var themeMeta = document.getElementById("theme-color-meta");
  var root = document.documentElement;

  function currentTheme() {
    return root.getAttribute("data-theme") === "dark" ? "dark" : "light";
  }

  function syncThemeToggle() {
    if (!themeToggle) {
      return;
    }
    var isDark = currentTheme() === "dark";
    var label = isDark ? "Switch to light" : "Switch to dark";
    themeToggle.setAttribute("aria-pressed", String(isDark));
    themeToggle.setAttribute("aria-label", label);
    themeToggle.setAttribute("title", label);
    if (themeMeta) {
      themeMeta.setAttribute("content", isDark ? "#0F0E13" : "#F6F5FA");
    }
  }

  function setTheme(theme) {
    root.setAttribute("data-theme", theme);
    try {
      localStorage.setItem("iu-theme", theme);
    } catch (e) {}
    syncThemeToggle();
  }

  var systemTheme = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  function followsSystem() {
    try {
      var stored = localStorage.getItem("iu-theme");
      return stored !== "light" && stored !== "dark";
    } catch (e) {
      return true;
    }
  }

  if (themeToggle) {
    syncThemeToggle();
    themeToggle.addEventListener("click", function () {
      setTheme(currentTheme() === "dark" ? "light" : "dark");
    });
  }

  if (systemTheme) {
    var onSystemChange = function (e) {
      if (!followsSystem()) {
        return;
      }
      root.setAttribute("data-theme", e.matches ? "dark" : "light");
      syncThemeToggle();
    };
    if (systemTheme.addEventListener) {
      systemTheme.addEventListener("change", onSystemChange);
    } else if (systemTheme.addListener) {
      systemTheme.addListener(onSystemChange);
    }
  }
})();
