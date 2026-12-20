const Game = {
  score: 0,
  timeLeft: 30,
  level: "easy",
  isRunning: false,
  reactionTimes: [],
  timerInterval: null,
  spawnTimeouts: [],
  easterCounter: 0
};

const clickSound = new Howl({
  src: ["https://actions.google.com/sounds/v1/cartoon/pop.ogg"],
  volume: 0.4
});

const bonusSound = new Howl({
  src: ["https://actions.google.com/sounds/v1/cartoon/clang_and_wobble.ogg"],
  volume: 0.5
});

const endSound = new Howl({
  src: ["https://actions.google.com/sounds/v1/cartoon/tada.ogg"],
  volume: 0.5
});

const levels = {
  easy:   { spawnRate: 1200, time: 40, targets: 1 },
  medium: { spawnRate: 800,  time: 30, targets: 2 },
  hard:   { spawnRate: 500,  time: 20, targets: 3 }
};

const levelTutorials = {
  easy:   { title: "Легкий уровень",  text: "Объекты появляются медленно. Кликай по ним как можно быстрее!" },
  medium: { title: "Средний уровень", text: "Скорость появления объектов выше. Будь внимательнее!" },
  hard:   { title: "Сложный уровень", text: "Максимальная скорость и много целей. Удачи!" }
};



function saveGame() {
  localStorage.setItem("reactionGame", JSON.stringify({
    score: Game.score,
    timeLeft: Game.timeLeft,
    level: Game.level,
    reactionTimes: Game.reactionTimes
  }));
}

function loadGame() {
  const raw = localStorage.getItem("reactionGame");
  if (!raw) return;
  let data;
  try { data = JSON.parse(raw); } catch(e) { return; }
  Game.score         = data.score         || 0;
  Game.timeLeft      = data.timeLeft      || 0;
  Game.level         = data.level         || "easy";
  Game.reactionTimes = data.reactionTimes || [];
  const sel = document.getElementById("levelSelect");
  if (sel && levels[Game.level]) sel.value = Game.level;
}


function updateUI() {
  document.getElementById("score").textContent = Game.score;
  document.getElementById("time").textContent  = Game.timeLeft;
}


function validateName(name) {
  return typeof name === "string" &&
    name.trim().length >= 2 &&
    name.trim().length <= 15;
}


function showModal(id) {
  const el = document.getElementById(id);
  if (el) el.style.display = "flex";
}

function hideModal(id) {
  const el = document.getElementById(id);
  if (el) el.style.display = "none";
}

function isModalVisible(id) {
  const el = document.getElementById(id);
  return el && el.style.display !== "none";
}


function showLevelTutorial(level) {
  if (!levelTutorials[level]) return;
  const modal = document.getElementById("level-tutorial");
  if (!modal) return;
  document.getElementById("tutorial-title").textContent = levelTutorials[level].title;
  document.getElementById("tutorial-text").textContent  = levelTutorials[level].text;
  modal.classList.remove("hidden");
  modal.style.display = "flex";
}

function hideTutorial() {
  const modal = document.getElementById("level-tutorial");
  if (!modal) return;
  modal.classList.add("hidden");
  modal.style.display = "none";
}

function startGame() {

    clearAllTimers();

    document.querySelectorAll(".target").forEach(el => el.remove());

    Game.score = 0;
    Game.reactionTimes = [];

    Game.timeLeft = levels[Game.level].time;
    Game.isRunning = true;

    updateUI();

    Game.timerInterval = setInterval(() => {
        Game.timeLeft--;
        updateUI();

        if (Game.timeLeft <= 0) {
            endGame();
        }
    }, 1000);

    for (let i = 0; i < levels[Game.level].targets; i++) {
        spawnTarget();
    }

    saveGame();
}


function clearAllTimers() {
  clearInterval(Game.timerInterval);
  Game.spawnTimeouts.forEach(id => clearTimeout(id));
  Game.spawnTimeouts = [];
}


function spawnTarget() {
  if (!Game.isRunning) return;

  const area   = document.getElementById("game-area");
  const target = document.createElement("div");
  target.className = "target";

  const size = 60;
  const x    = Math.random() * (area.clientWidth  - size);
  const y    = Math.random() * (area.clientHeight - size);

  target.style.left = x + "px";
  target.style.top  = y + "px";

  const spawnTime = performance.now();

  const bonus = Math.random() < 0.1;
  if (bonus) {
    target.style.background = "gold";
    target.draggable        = true;
    target.dataset.bonus    = "true";
  }

target.addEventListener("click", function() {
    if (!Game.isRunning) return;

    const reaction = performance.now() - spawnTime;

    Game.reactionTimes.push(reaction);
    Game.score += Math.max(1, Math.round(1000 / reaction));

    updateUI();
    saveGame();

    clickSound.play();

    target.classList.add("die");

    setTimeout(function() {
        target.remove();
    }, 200);
});

  area.appendChild(target);

  const timeout = setTimeout(function() {
    if (target.parentNode) target.remove();
    spawnTarget();
  }, levels[Game.level].spawnRate);

  Game.spawnTimeouts.push(timeout);
}


let draggedTarget = null;

document.addEventListener("dragstart", function(e) {
    if (e.target.classList.contains("target") &&
        e.target.dataset.bonus === "true") {

        draggedTarget = e.target;

        e.dataTransfer.setData("text/plain", "bonus");
        e.dataTransfer.effectAllowed = "move";
    }
});

document.addEventListener("dragend", function(e) {
    if (e.target === draggedTarget) {
        draggedTarget = null;
    }
});


async function loadCatFact() {
  try {
    const response = await fetch("https://catfact.ninja/fact");
    const data     = await response.json();
    return data.fact;
  } catch(e) {
    return "Не удалось загрузить факт о котах.";
  }
}


async function endGame() {
  Game.isRunning = false;
  clearAllTimers();
  document.querySelectorAll(".target").forEach(function(t) { t.remove(); });
  saveGame();
  endSound.play();

  const avg = Game.reactionTimes.length
    ? Math.round(Game.reactionTimes.reduce(function(a,b){return a+b;},0) / Game.reactionTimes.length)
    : 0;

  const fact = await loadCatFact();

  alert("Игра окончена!\n\nОчки: " + Game.score + "\n\nСредняя реакция: " + avg + " ms\n\n Интересный факт:\n" + fact);
}


function setLevel(level) {
  if (!levels[level]) return;
  Game.level = level;
  saveGame();
}


document.addEventListener("keydown", function(e) {
  if (e.key === "Enter" && !Game.isRunning) {
    if (!isModalVisible("name-modal") && !isModalVisible("level-tutorial")) {
      showLevelTutorial(Game.level);
    }
  }

  if (e.key === "ArrowUp") {
    Game.easterCounter++;
    if (Game.easterCounter >= 3) {
      Game.score += 100;
      updateUI();
      alert("Пасхалка найдена! +100 очков");
      Game.easterCounter = 0;
    }
  } else {
    Game.easterCounter = 0;
  }
});


document.addEventListener("DOMContentLoaded", function() {

  loadGame();
  updateUI();

  showModal("name-modal");
  hideTutorial();

  document.getElementById("saveNameBtn").addEventListener("click", function() {
    const name = document.getElementById("playerName").value;
    if (!validateName(name)) {
      alert("Имя должно быть от 2 до 15 символов");
      return;
    }
    localStorage.setItem("playerName", name);
    hideModal("name-modal");
    // Показываем туториал
    showLevelTutorial(Game.level);
  });

  document.getElementById("tutorial-btn").addEventListener("click", function() {
    hideTutorial();
    localStorage.setItem("tutorialDone", "true");
    showDragStartScreen();
  });

  document.getElementById("startBtn").addEventListener("click", function() {
    startGame();
  });

  document.getElementById("levelSelect").addEventListener("change", function(e) {
    setLevel(e.target.value);
  });

  const bonusZone = document.createElement("div");
  bonusZone.id = "bonus-zone";
  Object.assign(bonusZone.style, {
    position: "fixed", right: "20px", bottom: "20px",
    width: "120px", height: "120px",
    border: "2px dashed gold", borderRadius: "10px",
    display: "flex", alignItems: "center", justifyContent: "center",
    color: "gold", zIndex: "999",
    fontSize: "14px", fontWeight: "bold"
  });
  bonusZone.textContent = "BONUS";
  document.body.appendChild(bonusZone);

bonusZone.addEventListener("dragover", function(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
});

bonusZone.addEventListener("drop", function(e) {
    e.preventDefault();

    if (draggedTarget &&
        draggedTarget.dataset.bonus === "true") {

        Game.score += 50;

        updateUI();
        saveGame();

        bonusSound.play();

        draggedTarget.remove();
        draggedTarget = null;
    }
});
});


function showDragStartScreen() {
  const screen = document.getElementById("dragstart-screen");
  if (!screen) return;
  screen.style.display = "flex";

  let draggedLevel = null;

  const cards = screen.querySelectorAll(".level-card");
  cards.forEach(function(card) {
    card.addEventListener("dragstart", function(e) {
      draggedLevel = card.dataset.level;
      card.classList.add("dragging");
      e.dataTransfer.effectAllowed = "move";
    });
    card.addEventListener("dragend", function() {
      card.classList.remove("dragging");
    });
  });

  const zone = document.getElementById("launch-zone");
  const zoneText = document.getElementById("launch-zone-text");

  zone.addEventListener("dragover", function(e) {
    e.preventDefault();
    zone.classList.add("dragover");
    zoneText.textContent = "Отпусти!";
  });

  zone.addEventListener("dragleave", function() {
    zone.classList.remove("dragover");
    zoneText.textContent = "⬇ Перетащи сюда ⬇";
  });

  zone.addEventListener("drop", function(e) {
    e.preventDefault();
    if (!draggedLevel) return;

    zone.classList.remove("dragover");
    zone.classList.add("success");
    zoneText.textContent = "Запускаем...";

    setLevel(draggedLevel);
    const sel = document.getElementById("levelSelect");
    if (sel) sel.value = draggedLevel;

    setTimeout(function() {
      screen.style.display = "none";
      zone.classList.remove("success");
      zoneText.textContent = "⬇ Перетащи сюда ⬇";
      startGame();
    }, 600);
  });
}


setInterval(function() {
  if (Game.isRunning) saveGame();
}, 2000);