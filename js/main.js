// ===== ТОЧКА ВХОДА =====

const App = {
  progress: null,

  init() {
    this.progress = Storage.load();
    this.renderMenu();
    this.bindEvents();
  },

  renderMenu() {
    this.renderDifficulties();
    this.renderSecrets();
    this.renderUpgrades();
  },

  renderDifficulties() {
    const grid = document.getElementById('difficultyGrid');
    grid.innerHTML = '';
    const unlocked = this.progress.unlockedDifficulties;

    DIFFICULTIES.forEach(d => {
      const card = document.createElement('div');
      const isLocked = !unlocked.includes(d.id);
      card.className = 'diff-card' + (isLocked ? ' locked' : '');
      card.dataset.id = d.id;
      card.innerHTML = `
        <div class="diff-name">${d.name}</div>
        <div class="diff-books">${d.books} книг</div>
      `;

      if (!isLocked) {
        card.addEventListener('click', () => {
          document.querySelectorAll('.diff-card').forEach(c => c.classList.remove('selected'));
          card.classList.add('selected');
          this.selectedDifficulty = d.id;
        });
      }
      grid.appendChild(card);
    });

    // Выбираем первую доступную
    const firstUnlocked = DIFFICULTIES.find(d => unlocked.includes(d.id));
    if (firstUnlocked) {
      const el = grid.querySelector(`[data-id="${firstUnlocked.id}"]`);
      if (el) {
        el.classList.add('selected');
        this.selectedDifficulty = firstUnlocked.id;
      }
    }
  },

  renderSecrets() {
    const grid = document.getElementById('secretGrid');
    grid.innerHTML = '';
    const found = this.progress.secretTomеs;

    SECRET_TOMES.forEach(t => {
      const card = document.createElement('div');
      const isFound = found.includes(t.id);
      card.className = 'secret-card' +
        (isFound ? ' found' : '') +
        (t.special ? ' special' : '');
      card.innerHTML = `
        <span class="secret-icon">${isFound ? t.icon : '❓'}</span>
        <span class="secret-name">${isFound ? t.name : '???'}</span>
      `;
      grid.appendChild(card);
    });
  },

  renderUpgrades() {
    const list = document.getElementById('upgradesList');
    list.innerHTML = '';
    const owned = this.progress.upgrades || [];

    if (owned.length === 0) {
      list.innerHTML = '<span style="color:#666">Пока нет улучшений</span>';
      return;
    }

    owned.forEach(id => {
      const up = UPGRADES.find(u => u.id === id);
      if (!up) return;
      const pill = document.createElement('span');
      pill.className = 'upgrade-pill';
      pill.textContent = up.name;
      list.appendChild(pill);
    });
  },

  bindEvents() {
    document.getElementById('startBtn').addEventListener('click', () => {
      if (!this.selectedDifficulty) {
        this.toast('Выберите сложность');
        return;
      }
      this.startGame(this.selectedDifficulty);
    });

    document.getElementById('resetBtn').addEventListener('click', () => {
      if (confirm('Сбросить весь прогресс? Секретные тома и улучшения будут потеряны.')) {
        Storage.reset();
        this.progress = Storage.load();
        this.renderMenu();
        this.toast('Прогресс сброшен');
      }
    });

    document.getElementById('backBtn').addEventListener('click', () => {
      this.showScreen('menu');
      this.renderMenu();
    });

    document.getElementById('nextBtn').addEventListener('click', () => {
      document.getElementById('winScreen').classList.remove('show');
      this.showScreen('menu');
      this.renderMenu();
    });

    document.getElementById('closeCandleBtn').addEventListener('click', () => {
      document.getElementById('candleRoom').classList.remove('show');
    });
  },

  startGame(difficultyId) {
    const diff = DIFFICULTIES.find(d => d.id === difficultyId);
    document.getElementById('difficultyBadge').textContent = diff.name;

    this.showScreen('game');

    // Ждём, пока экран отрисуется
    setTimeout(() => {
      Game.init(this.progress, difficultyId);
    }, 50);
  },

  showScreen(name) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    if (name === 'menu') {
      document.getElementById('menuScreen').classList.add('active');
    } else {
      document.getElementById('gameScreen').classList.add('active');
    }
  },

  // Открытие комнаты Сошедшей (вызывается при клике на найденный том 8)
  openCandleRoom() {
    const shop = document.getElementById('upgradesShop');
    shop.innerHTML = '';

    const greedCount = SecretSystem.getGreedCount(this.progress);
    const owned = this.progress.upgrades || [];

    shop.innerHTML = `<p style="text-align:center;color:#b8a8d8;font-size:0.85rem;margin-bottom:6px;">
      Грешных томов в наличии: <b style="color:#ffd369">${greedCount}</b>
    </p>`;

    UPGRADES.forEach(up => {
      const isOwned = owned.includes(up.id);
      const requirementMet = !up.requires || owned.includes(up.requires) ||
        (up.requires === 'fallen' && SecretSystem.hasFallen(this.progress));
      const canAfford = greedCount >= up.cost;

      const item = document.createElement('div');
      item.className = 'shop-item' + (isOwned ? ' owned' : '');
      item.innerHTML = `
        <div>
          <b>${up.name}</b><br>
          <small style="color:#aaa">${up.desc}</small>
        </div>
        <button ${isOwned || !requirementMet || !canAfford ? 'disabled' : ''}>
          ${isOwned ? 'Куплено' : `${up.cost} 🔥`}
        </button>
      `;

      if (!isOwned && requirementMet && canAfford) {
        item.querySelector('button').addEventListener('click', () => {
          this.buyUpgrade(up);
        });
      }
      shop.appendChild(item);
    });

    document.getElementById('candleRoom').classList.add('show');
  },

  buyUpgrade(up) {
    // Списываем грешные тома (не Сошедшую)
    const progress = this.progress;
    const greedIds = progress.secretTomеs.filter(id => id !== 'fallen');
    if (greedIds.length < up.cost) return;

    // Удаляем нужное количество
    for (let i = 0; i < up.cost; i++) {
      const id = greedIds[i];
      const idx = progress.secretTomеs.indexOf(id);
      if (idx >= 0) progress.secretTomеs.splice(idx, 1);
    }

    progress.upgrades = progress.upgrades || [];
    progress.upgrades.push(up.id);
    Storage.save(progress);

    this.toast(`Куплено: ${up.name}`);
    this.openCandleRoom(); // перерисовать
  },

  toast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
  }
};

// Запуск
window.addEventListener('load', () => {
  App.init();
  // Открытие комнаты Сошедшей — по двойному клику на иконку 8-го тома в меню
  document.getElementById('secretGrid').addEventListener('dblclick', (e) => {
    const card = e.target.closest('.secret-card');
    if (card && card.classList.contains('special') && card.classList.contains('found')) {
      App.openCandleRoom();
    }
  });
  // И по одиночному клику на найденный 8-й том — для удобства
  document.getElementById('secretGrid').addEventListener('click', (e) => {
    const card = e.target.closest('.secret-card');
    if (card && card.classList.contains('special') && card.classList.contains('found')) {
      App.openCandleRoom();
    }
  });
});