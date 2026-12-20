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
  if (!Game.isRunning) return;

  Game.isRunning = false;
  clearAllTimers();

  document.querySelectorAll(".target").forEach(function(t) {
    t.remove();
  });

  saveGame();
  endSound.play();

  const avg = Game.reactionTimes.length
    ? Math.round(Game.reactionTimes.reduce(function(a, b) {
        return a + b;
      }, 0) / Game.reactionTimes.length)
    : 0;

  const gameData = {
    game_state: {
      score: Game.score,
      timeLeft: Game.timeLeft,
      level: Game.level,
      reactionTimes: [...Game.reactionTimes]
    },
    score: Game.score,
    level: Game.level,
    time_played: levels[Game.level].time,
    is_completed: true
  };

  let saveMessage;
  let achievementMessage = "";
  let oldAchievementIds = null;

  try {
    const data = await getMyAchievements();

    const achievements = Array.isArray(data)
      ? data : data.results;

    oldAchievementIds = new Set(
      achievements.map(item => item.achievement.id)
    );

  } catch (error) {
    console.error("Ошибка получения достижений:", error);
  }

  try {
    const session = await saveGameSession(gameData);
    await updatePointsBalance();

    console.log("Игровая сессия сохранена:", session);

    saveMessage = "Результат сохранён на сервере!";

  } catch (error) {
    console.error("Ошибка сохранения игры:", error);

    saveMessage = "Не удалось сохранить результат на сервере.";
  }

  if (
    oldAchievementIds !== null &&
    saveMessage === "Результат сохранён на сервере!"
  ) {
    try {
      const data = await getMyAchievements();

      const achievements = Array.isArray(data)
        ? data : data.results;

      const newAchievements = achievements.filter(
        item => !oldAchievementIds.has(item.achievement.id)
      );

      if (newAchievements.length > 0) {
        achievementMessage =
          "\n\n🏆 Новые достижения!\n\n" +
          newAchievements.map(item =>
            item.achievement.title + "\n" +
            item.achievement.description
          ).join("\n\n");
      }

    } catch (error) {
      console.error("Ошибка проверки новых достижений:", error);
    }
  }

  const fact = await loadCatFact();

  alert(
    "Игра окончена!\n\n" +
    "Очки: " + gameData.score + "\n\n" +
    "Средняя реакция: " + avg + " ms\n\n" +
    saveMessage +
    achievementMessage + "\n\n" +
    "Интересный факт:\n" + fact
  );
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
  hideTutorial();

  let registrationMode = false;

  const authForm = document.getElementById("auth-form");
  const authTitle = document.getElementById("auth-title");
  const authEmail = document.getElementById("auth-email");
  const authPassword = document.getElementById("auth-password");
  const authSubmit = document.getElementById("auth-submit");
  const authSwitch = document.getElementById("auth-switch");
  const authError = document.getElementById("auth-error");

  document.getElementById("startBtn").disabled = true;

  function enterGame(profile) {
    updatePointsBalance();
    localStorage.setItem("playerName", profile.username);

    document.getElementById("current-username").textContent =
      profile.username;

    document.getElementById("user-panel").style.display = "flex";
    document.getElementById("startBtn").disabled = false;

hideModal("name-modal");

if (!localStorage.getItem("tutorialDone_" + profile.username)) {
    showLevelTutorial("easy");

    document.getElementById("tutorial-title").textContent =
        "Как играть?";

    document.getElementById("tutorial-text").textContent =
        "Нажимай на появляющиеся цели как можно быстрее. " +
        "Чем быстрее реакция, тем больше очков! " +
        "Золотые цели перетаскивай в зону BONUS, " +
        "чтобы получить дополнительные очки.";
} else {
    showDragStartScreen();
}
}

authSwitch.addEventListener("click", function() {
    registrationMode = !registrationMode;

    authTitle.textContent = registrationMode
      ? "Регистрация"
      : "Вход в аккаунт";

    authEmail.style.display = registrationMode
      ? "block"
      : "none";

    authEmail.required = registrationMode;

    authPassword.autocomplete = registrationMode
      ? "new-password"
      : "current-password";

    authSubmit.textContent = registrationMode
      ? "Зарегистрироваться"
      : "Войти";

    authSwitch.textContent = registrationMode
      ? "Уже есть аккаунт? Войти"
      : "Нет аккаунта? Зарегистрироваться";

    authError.textContent = "";
  });

  authForm.addEventListener("submit", async function(e) {
    e.preventDefault();

    const username = document.getElementById("auth-username").value.trim();
    const email = authEmail.value.trim();
    const password = authPassword.value;

    authError.textContent = "";
    authSubmit.disabled = true;

    try {
      if (registrationMode) {
        await registerUser(username, email, password);
      }

      await loginUser(username, password);

      const profile = await getUserProfile();

      authPassword.value = "";

      enterGame(profile);

    } catch (error) {
      authError.textContent =
        error.detail ||
        Object.values(error).flat().join(" ") ||
        "Ошибка авторизации.";

    } finally {
      authSubmit.disabled = false;
    }
  });

  document.getElementById("logoutBtn").addEventListener("click", function() {
    logoutUser();
    localStorage.removeItem("playerName");
    localStorage.removeItem("reactionGame");
    location.reload();
  });

  showModal("name-modal");

  if (isAuthenticated()) {
    getUserProfile()
      .then(profile => enterGame(profile))
      .catch(() => {
        logoutUser();
        showModal("name-modal");
      });
  }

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

// Достяжки
async function showAchievements() {
    const modal = document.getElementById("achievements-modal");
    const list = document.getElementById("achievements-list");
    const summary = document.getElementById("achievements-summary");

    modal.style.display = "flex";
    list.replaceChildren();
    summary.textContent = "Загрузка достижений...";

    try {
        const [allData, myData] = await Promise.all([
            getAchievements(),
            getMyAchievements()
        ]);

        const all = Array.isArray(allData)
            ? allData : allData.results;

        const mine = Array.isArray(myData)
            ? myData : myData.results;

        const unlockedIds = new Set(
            mine.map(item => item.achievement.id)
        );

        summary.textContent =
            `Получено ${mine.length} из ${all.length} достижений`;

        all.forEach(achievement => {
            const unlocked = unlockedIds.has(achievement.id);

            const card = document.createElement("div");
            card.className = "achievement-card " +
                (unlocked ? "unlocked" : "locked");

            const icon = document.createElement("div");
            icon.className = "achievement-icon";
            icon.textContent = unlocked ? "🏆" : "🔒";

            const info = document.createElement("div");
            info.className = "achievement-info";

            const title = document.createElement("h3");
            title.textContent = achievement.title;

            const description = document.createElement("p");
            description.textContent = achievement.description;

            const points = document.createElement("p");
            points.textContent =
                `Необходимо очков: ${achievement.points_required}`;

            const status = document.createElement("div");
            status.className = "achievement-status";
            status.textContent = unlocked
                ? "✓ Получено"
                : "Ещё не получено";

            if (!unlocked) {
                status.style.color = "#aaaaaa";
            }

            info.append(title, description, points, status);
            card.append(icon, info);
            list.appendChild(card);
        });

    } catch (error) {
        console.error("Ошибка загрузки достижений:", error);
        summary.textContent = "Не удалось загрузить достижения.";
    }
}

document.addEventListener("DOMContentLoaded", function() {

    document.getElementById("achievementsBtn")
        .addEventListener("click", function() {

            if (Game.isRunning) {
                alert("Сначала завершите игру!");
                return;
            }

            showAchievements();
        });

    document.getElementById("closeAchievementsBtn")
        .addEventListener("click", function() {
            document.getElementById("achievements-modal")
                .style.display = "none";
        });

});

async function loadLeaderboard() {
    const level = document.getElementById(
        "leaderboard-level"
    ).value;

    const list = document.getElementById(
        "leaderboard-list"
    );

    list.textContent = "Загрузка...";

    try {
        const data = await getLeaderboard(level);

        // Не отображаем устаревший ответ
        if (level !== document.getElementById(
            "leaderboard-level"
        ).value) return;

        list.innerHTML = "";

        if (!data.length) {
            list.innerHTML = `
                <div class="leaderboard-empty">
                    На этом уровне пока нет результатов.
                </div>
            `;
            return;
        }

        data.forEach(player => {
            const row = document.createElement("div");
            row.className = "leaderboard-row";

            if (player.rank === 1) {
                row.classList.add("first-place");
            }

            const medals = {
                1: "🥇",
                2: "🥈",
                3: "🥉"
            };

            const rank = document.createElement("span");
            rank.textContent =
                medals[player.rank] || player.rank;

            const username = document.createElement("button");

              username.type = "button";
              username.className = "leaderboard-username";
              username.textContent = player.username;

              username.addEventListener("click", function() {
                  openPublicProfile(player.username);
              });

            const score = document.createElement("strong");
            score.textContent = player.score;

            row.append(rank, username, score);
            list.appendChild(row);
        });

    } catch (error) {
        console.error("Ошибка загрузки рейтинга:", error);
        list.textContent = "Не удалось загрузить рейтинг.";
    }
}

document.addEventListener("DOMContentLoaded", function() {
    const modal = document.getElementById("leaderboard-modal");

    document.getElementById("leaderboardBtn")
        .addEventListener("click", function() {
            if (Game.isRunning) return;
            modal.showModal();
            loadLeaderboard();
        });

    document.getElementById("closeLeaderboardBtn")
        .addEventListener("click", function() {
            modal.close();
        });

    document.getElementById("leaderboard-level")
        .addEventListener("change", loadLeaderboard);
});

async function updatePointsBalance() {
    try {
        const profile = await getUserProfile();

        document.getElementById("points-balance")
            .textContent = "🪙 " + profile.points_balance;

        document.getElementById("daily-balance-value")
            .textContent = profile.points_balance;

    } catch (error) {
        console.error("Ошибка загрузки баланса:", error);
    }
}


async function loadDailyTasks() {
    const list = document.getElementById("daily-tasks-list");

    list.textContent = "Загрузка...";

    try {
        const tasks = await getMyDailyTasks();

        list.innerHTML = "";

        if (!tasks.length) {
            list.textContent = "На сегодня заданий нет.";
            return;
        }

        tasks.forEach(item => {
            const task = item.task;

            const percent = task.target_value > 0
                ? Math.max(0, Math.min(
                    100,
                    item.progress / task.target_value * 100
                ))
                : 100;

            const card = document.createElement("div");
            card.className = "daily-task-card";

            if (item.is_completed) {
                card.classList.add("completed");
            }

            const title = document.createElement("h3");
            title.textContent = task.title;

            const description = document.createElement("p");
            description.textContent = task.description;

            const track = document.createElement("div");
            track.className = "task-progress-track";

            const fill = document.createElement("div");
            fill.className = "task-progress-fill";
            fill.style.width = percent + "%";

            track.appendChild(fill);

            const status = document.createElement("div");
            status.className = "task-status";

            status.textContent =
                item.progress + " / " + task.target_value +
                (item.is_completed
                    ? " — ✓ Выполнено"
                    : " — В процессе");

            const reward = document.createElement("div");
            reward.className = "task-reward";

            reward.textContent = item.is_completed
                ? "🪙 Получено: " + task.reward_points
                : "🪙 Награда: " + task.reward_points;

            card.append(
                title,
                description,
                track,
                status,
                reward
            );

            list.appendChild(card);
        });

    } catch (error) {
        console.error("Ошибка загрузки заданий:", error);
        list.textContent = "Не удалось загрузить задания.";
    }
}


document.addEventListener("DOMContentLoaded", function() {
    const modal = document.getElementById("daily-tasks-modal");

    document.getElementById("dailyTasksBtn")
        .addEventListener("click", function() {
            if (Game.isRunning) return;

            modal.showModal();
            modal.scrollTop = 0;

            loadDailyTasks();
            updatePointsBalance();
        });

    document.getElementById("closeDailyTasksBtn")
        .addEventListener("click", function() {
            modal.close();
        });
});

async function openPublicProfile(username) {
    const modal = document.getElementById(
        "public-profile-modal"
    );

    const content = document.getElementById(
        "public-profile-content"
    );

    content.textContent = "Загрузка...";
    modal.showModal();

    try {
        const profile = await getPublicProfile(username);

        content.innerHTML = "";

        let avatar;

        if (profile.avatar) {
            avatar = document.createElement("img");
            avatar.src = profile.avatar;
            avatar.alt = "Аватар игрока";
        } else {
            avatar = document.createElement("div");
            avatar.textContent = "👤";
        }

        avatar.className = "public-avatar";

        const name = document.createElement("h3");
        name.textContent = profile.username;

        const bio = document.createElement("p");
        bio.className = "public-profile-bio";
        bio.textContent =
            profile.bio || "Игрок пока ничего не рассказал о себе.";

        content.append(avatar, name, bio);

    } catch (error) {
        console.error("Ошибка загрузки профиля:", error);
        content.textContent = "Не удалось загрузить профиль.";
    }
}

document.addEventListener("DOMContentLoaded", function() {
    document.getElementById("closePublicProfileBtn")
        .addEventListener("click", function() {
            document.getElementById(
                "public-profile-modal"
            ).close();
        });
});