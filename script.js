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
