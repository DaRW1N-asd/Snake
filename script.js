'use strict';

const app = document.querySelector('#app');
const gamesKey = 'time-manager.games';

app.innerHTML = `
  <section aria-labelledby="games-title">
    <h2 id="games-title">Мои игры</h2>
    <form id="game-form">
      <label>Название <input id="game-title" required maxlength="80"></label>
      <label>Цвет <input id="game-color" type="color" value="#81d3ef"></label>
      <button>Добавить игру</button>
    </form>
    <p id="game-error" role="status" hidden></p>
    <p id="no-games">Здесь появятся добавленные игры.</p>
    <ul id="games"></ul>
  </section>
`;

const games = JSON.parse(localStorage.getItem(gamesKey) ?? '[]');
const gameForm = document.querySelector('#game-form');
const gameTitle = document.querySelector('#game-title');
const gameColor = document.querySelector('#game-color');
const gameError = document.querySelector('#game-error');
const gameList = document.querySelector('#games');

function renderGames() {
  document.querySelector('#no-games').hidden = games.length > 0;
  gameList.replaceChildren();
  for (const game of games) {
    const item = document.createElement('li');
    item.className = 'game';
    item.style.borderColor = game.color;
    item.textContent = `${game.title} · ${Math.floor(game.totalSeconds / 60)} мин`;
    gameList.append(item);
  }
  app.dispatchEvent(new Event('games-updated'));
}

gameForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const title = gameTitle.value.trim();
  const duplicate = games.some((game) => game.title.toLocaleLowerCase('ru') === title.toLocaleLowerCase('ru'));
  gameError.textContent = title ? 'Игра с таким названием уже есть.' : 'Введите название игры.';
  gameError.hidden = Boolean(title) && !duplicate;
  if (!gameError.hidden) return;
  games.push({ title, color: gameColor.value, totalSeconds: 0 });
  localStorage.setItem(gamesKey, JSON.stringify(games));
  renderGames();
  gameTitle.value = '';
  gameTitle.focus();
});

gameTitle.addEventListener('input', () => { gameError.hidden = true; });
renderGames();

app.insertAdjacentHTML('beforeend', `
  <section aria-labelledby="timer-title">
    <h2 id="timer-title">Игровая сессия</h2>
    <form id="limit-form">
      <label>Лимит на следующую сессию
        <select id="limit-mode">
          <option value="5">5 минут</option>
          <option value="15">15 минут</option>
          <option value="30">30 минут</option>
          <option value="60">60 минут</option>
          <option value="custom">Свой лимит</option>
        </select>
      </label>
      <label id="custom-label" hidden>Минуты
        <input id="custom-limit" type="number" min="1" max="240" step="1" disabled>
      </label>
      <button>Сохранить лимит</button>
    </form>
    <p id="limit-error" role="status" hidden>Введите целое число от 1 до 240.</p>
    <p id="next-limit" role="status"></p>
    <div id="timer-controls"></div>
  </section>
`);

const limitKey = 'time-manager.limit';
const limitMode = document.querySelector('#limit-mode');
const customLabel = document.querySelector('#custom-label');
const customLimit = document.querySelector('#custom-limit');
const limitError = document.querySelector('#limit-error');
const nextLimit = document.querySelector('#next-limit');
let limit = JSON.parse(localStorage.getItem(limitKey) ?? '{"mode":"15","minutes":15}');

function showLimitMode() {
  const custom = limitMode.value === 'custom';
  customLabel.hidden = !custom;
  customLimit.disabled = !custom;
  limitError.hidden = true;
}

function renderNextLimit() {
  nextLimit.textContent = `Следующая сессия · ${limit.minutes} мин`;
}

limitMode.value = limit.mode;
if (limit.mode === 'custom') customLimit.value = limit.minutes;
showLimitMode();
renderNextLimit();

limitMode.addEventListener('change', showLimitMode);
document.querySelector('#limit-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const minutes = Number(limitMode.value === 'custom' ? customLimit.value : limitMode.value);
  limitError.hidden = Number.isInteger(minutes) && minutes >= 1 && minutes <= 240;
  if (!limitError.hidden) return;
  limit = { mode: limitMode.value, minutes };
  localStorage.setItem(limitKey, JSON.stringify(limit));
  renderNextLimit();
  app.dispatchEvent(new Event('limit-updated'));
});

document.querySelector('#timer-controls').innerHTML = `
  <form id="session-form">
    <label>Игра <select id="session-game" required></select></label>
    <button id="start-session">Начать сессию</button>
  </form>
  <output id="clock" aria-label="Оставшееся время"></output>
  <div class="controls">
    <button id="pause-session" disabled>Пауза</button>
    <button id="end-session" disabled>Завершить</button>
  </div>
  <p id="timer-status" role="status" hidden></p>
`;
app.insertAdjacentHTML('beforeend', `
  <section aria-labelledby="history-title">
    <h2 id="history-title">История сессий</h2>
    <p id="no-history">Завершённых сессий пока нет.</p>
    <ul id="history"></ul>
  </section>
`);

const historyKey = 'time-manager.history';
const sessions = JSON.parse(localStorage.getItem(historyKey) ?? '[]');
const gameSelect = document.querySelector('#session-game');
const startButton = document.querySelector('#start-session');
const pauseButton = document.querySelector('#pause-session');
const endButton = document.querySelector('#end-session');
const clock = document.querySelector('#clock');
const timerStatus = document.querySelector('#timer-status');
let activeSession = null;

function formatTime(seconds) {
  return [Math.floor(seconds / 60), seconds % 60].map((part) => String(part).padStart(2, '0')).join(':');
}

function renderGameChoices() {
  const selected = gameSelect.value;
  gameSelect.replaceChildren(new Option('Выберите игру', ''));
  for (const game of games) gameSelect.add(new Option(game.title, game.title));
  if (games.some((game) => game.title === selected)) gameSelect.value = selected;
  startButton.disabled = Boolean(activeSession) || !gameSelect.value;
}

function renderHistory() {
  const historyList = document.querySelector('#history');
  document.querySelector('#no-history').hidden = sessions.length > 0;
  historyList.replaceChildren();
  for (const entry of sessions) {
    const item = document.createElement('li');
    const date = new Date(entry.endedAt).toLocaleString('ru-RU');
    item.textContent = `${entry.title} · ${formatTime(entry.seconds)} · ${date}`;
    historyList.append(item);
  }
}

function remainingTime() {
  return activeSession.deadline === null
    ? activeSession.remaining
    : Math.max(0, activeSession.deadline - Date.now());
}

function renderTimer() {
  const seconds = activeSession ? Math.ceil(remainingTime() / 1000) : limit.minutes * 60;
  clock.textContent = formatTime(seconds);
  gameSelect.disabled = Boolean(activeSession);
  startButton.disabled = Boolean(activeSession) || !gameSelect.value;
  pauseButton.disabled = !activeSession;
  pauseButton.textContent = activeSession?.deadline === null ? 'Продолжить' : 'Пауза';
  endButton.disabled = !activeSession;
}

function finishSession(message) {
  if (!activeSession) return;
  const seconds = Math.floor((activeSession.duration - remainingTime()) / 1000);
  const game = activeSession.game;
  activeSession = null;
  game.totalSeconds += seconds;
  sessions.unshift({ title: game.title, seconds, endedAt: Date.now() });
  localStorage.setItem(gamesKey, JSON.stringify(games));
  localStorage.setItem(historyKey, JSON.stringify(sessions));
  timerStatus.textContent = message;
  timerStatus.hidden = false;
  renderGames();
  renderHistory();
  renderTimer();
}

function updateTimer() {
  if (activeSession && remainingTime() === 0) {
    finishSession('Лимит исчерпан. Сессия сохранена.');
    return;
  }
  renderTimer();
}

document.querySelector('#session-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const game = games.find((item) => item.title === gameSelect.value);
  if (!game || activeSession) return;
  const duration = limit.minutes * 60 * 1000;
  activeSession = { game, duration, remaining: duration, deadline: Date.now() + duration };
  timerStatus.hidden = true;
  renderTimer();
});

pauseButton.addEventListener('click', () => {
  if (!activeSession) return;
  if (activeSession.deadline === null) {
    activeSession.deadline = Date.now() + activeSession.remaining;
  } else {
    activeSession.remaining = remainingTime();
    activeSession.deadline = null;
  }
  updateTimer();
});

endButton.addEventListener('click', () => finishSession('Сессия сохранена.'));
gameSelect.addEventListener('change', renderTimer);
app.addEventListener('games-updated', renderGameChoices);
app.addEventListener('limit-updated', renderTimer);
document.addEventListener('visibilitychange', updateTimer);
setInterval(() => { if (activeSession) updateTimer(); }, 1000);
renderGameChoices();
renderHistory();
renderTimer();
