// ===== ИГРОВАЯ ЛОГИКА =====

const Game = {
  state: {
    difficulty: null,
    books: [],
    placed: 0,
    total: 0,
    foundSecret: [],
    dragging: null,
    ghostEl: null,
    floorEl: null,
    shelvesEl: null,
    specialShelfEl: null,
    specialShelfInner: null,
    progress: null,
    upgrades: {}
  },

  init(progress, difficultyId) {
    this.state.progress = progress;
    this.state.difficulty = DIFFICULTIES.find(d => d.id === difficultyId);
    this.state.total = this.state.difficulty.books;
    this.state.placed = 0;
    this.state.books = [];
    this.state.dragging = null;

    const owned = progress.upgrades || [];
    this.state.upgrades = {
      multi2: owned.includes('multi_2'),
      multi3: owned.includes('multi_3'),
      hint: owned.includes('auto_hint'),
      slow: owned.includes('slow_fall')
    };

    this.state.foundSecret = SecretSystem.rollForRun(progress);

    this.state.floorEl = document.getElementById('floorArea');
    this.state.shelvesEl = document.getElementById('shelves');
    this.state.specialShelfEl = document.getElementById('specialShelf');
    this.state.specialShelfInner = document.getElementById('specialShelfInner');
    this.state.ghostEl = document.getElementById('ghost');

    this.renderShelves();
    this.renderSpecialShelf();
    this.spawnBooks();

    document.getElementById('secretCount').textContent =
      progress.secretTomеs.length + '/8';

    this.updateStats();
  },

  renderShelves() {
    this.state.shelvesEl.innerHTML = '';
    GENRES.forEach(genre => {
      const shelf = document.createElement('div');
      shelf.className = 'shelf';
      shelf.dataset.genre = genre.id;
      shelf.innerHTML = `
        <div class="shelf-title">${genre.emoji} ${genre.name}</div>
        <div class="shelf-books"></div>
        <div class="shelf-count">0</div>
      `;
      this.state.shelvesEl.appendChild(shelf);
    });
  },

  renderSpecialShelf() {
    this.state.specialShelfInner.innerHTML = '';
    this.state.specialShelfEl.classList.remove('drag-over', 'drag-wrong');
  },

  spawnBooks() {
    const floor = this.state.floorEl;
    // Очищаем только книги, оставляя фон
    floor.querySelectorAll('.floor-book').forEach(b => b.remove());

    const w = floor.clientWidth || 800;
    const h = floor.clientHeight || 400;

    const total = this.state.total;
    const secretBookCount = this.state.foundSecret.length;

    const genrePool = [];
    for (let i = 0; i < total; i++) {
      genrePool.push(GENRES[i % GENRES.length]);
    }

    for (let i = genrePool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [genrePool[i], genrePool[j]] = [genrePool[j], genrePool[i]];
    }

    for (let i = 0; i < total; i++) {
      const genre = genrePool[i];
      const book = this.createBook(genre, w, h);
      floor.appendChild(book);
      this.state.books.push(book);
    }

    for (let i = 0; i < secretBookCount; i++) {
      const secretId = this.state.foundSecret[i];
      const book = this.createSecretBook(secretId, w, h);
      floor.appendChild(book);
      this.state.books.push(book);
    }
  },

  createBook(genre, w, h) {
    const book = document.createElement('div');
    book.className = 'floor-book';
    book.dataset.genre = genre.id;
    book.dataset.secret = 'false';
    book.style.background = genre.color;
    book.textContent = genre.name[0];
    this.positionBook(book, w, h);
    this.attachDrag(book);
    return book;
  },

  createSecretBook(secretId, w, h) {
    const secret = SECRET_TOMES.find(t => t.id === secretId);
    const book = document.createElement('div');
    book.className = 'floor-book secret' + (secret.special ? ' special' : '');
    book.dataset.genre = 'secret';   // отдельная «полка» — грешная
    book.dataset.secret = secretId;
    book.style.background = secret.special
      ? 'linear-gradient(135deg, #ff5c7c, #7b5cff)'
      : 'linear-gradient(135deg, #7b5cff, #b388ff)';
    book.textContent = secret.icon;
    book.title = `Грешный том: ${secret.name}`;
    this.positionBook(book, w, h);
    this.attachDrag(book);
    return book;
  },

  positionBook(book, w, h) {
    const x = Math.random() * Math.max(40, w - 40);
    const y = Math.random() * Math.max(50, h - 50);
    book.style.left = x + 'px';
    book.style.top = y + 'px';
    book.style.transform = `rotate(${(Math.random() * 40 - 20)}deg)`;
  },

  attachDrag(book) {
    book.addEventListener('pointerdown', (e) => this.onPointerDown(e, book));
  },

  onPointerDown(e, book) {
    if (this.state.dragging) return;
    e.preventDefault();

    this.state.dragging = book;
    book.classList.add('dragging');
    book.setPointerCapture(e.pointerId);

    const ghost = this.state.ghostEl;
    ghost.style.display = 'flex';
    ghost.style.background = book.style.background;
    ghost.textContent = book.textContent;

    this.moveGhost(e.clientX, e.clientY);

    const moveHandler = (ev) => this.onPointerMove(ev);
    const upHandler = (ev) => this.onPointerUp(ev);

    book._moveHandler = moveHandler;
    book._upHandler = upHandler;

    book.addEventListener('pointermove', moveHandler);
    book.addEventListener('pointerup', upHandler);
    book.addEventListener('pointercancel', upHandler);
  },

  onPointerMove(e) {
    if (!this.state.dragging) return;
    this.moveGhost(e.clientX, e.clientY);
    this.updateShelfHighlight(e.clientX, e.clientY);
  },

  moveGhost(x, y) {
    const ghost = this.state.ghostEl;
    ghost.style.left = x + 'px';
    ghost.style.top = y + 'px';
  },

  updateShelfHighlight(x, y) {
    document.querySelectorAll('.shelf').forEach(s => {
      s.classList.remove('drag-over', 'drag-wrong');
    });
    this.state.specialShelfEl.classList.remove('drag-over', 'drag-wrong');

    const el = document.elementFromPoint(x, y);
    if (!el || !this.state.dragging) return;

    const bookGenre = this.state.dragging.dataset.genre;
    const isSecret = bookGenre === 'secret';

    // Проверяем специальную полку
    const specialShelf = el.closest('.special-shelf');
    if (specialShelf) {
      if (isSecret) {
        this.state.specialShelfEl.classList.add('drag-over');
      } else {
        this.state.specialShelfEl.classList.add('drag-wrong');
      }
      return;
    }

    const shelf = el.closest('.shelf');
    if (!shelf) return;

    if (isSecret) {
      // Секретный том нельзя положить в обычный шкаф
      shelf.classList.add('drag-wrong');
    } else if (shelf.dataset.genre === bookGenre) {
      shelf.classList.add('drag-over');
    } else {
      shelf.classList.add('drag-wrong');
    }
  },

  onPointerUp(e) {
    if (!this.state.dragging) return;
    const book = this.state.dragging;

    book.classList.remove('dragging');
    book.removeEventListener('pointermove', book._moveHandler);
    book.removeEventListener('pointerup', book._upHandler);
    book.removeEventListener('pointercancel', book._upHandler);

    this.state.ghostEl.style.display = 'none';
    document.querySelectorAll('.shelf').forEach(s => {
      s.classList.remove('drag-over', 'drag-wrong');
    });
    this.state.specialShelfEl.classList.remove('drag-over', 'drag-wrong');

    const el = document.elementFromPoint(e.clientX, e.clientY);
    const isSecret = book.dataset.genre === 'secret';

    if (isSecret) {
      const specialShelf = el ? el.closest('.special-shelf') : null;
      if (specialShelf) {
        this.placeSecretBook(book);
      }
    } else {
      const shelf = el ? el.closest('.shelf') : null;
      if (shelf && shelf.dataset.genre === book.dataset.genre) {
        this.placeBook(book, shelf);
      }
    }

    this.state.dragging = null;
  },

  placeBook(book, shelf) {
    book.remove();
    this.state.books = this.state.books.filter(b => b !== book);

    const container = shelf.querySelector('.shelf-books');
    const mini = document.createElement('div');
    mini.className = 'book';
    mini.style.background = book.style.background;
    container.appendChild(mini);

    const countEl = shelf.querySelector('.shelf-count');
    countEl.textContent = container.children.length;

    this.state.placed++;
    this.updateStats();

    this.checkWin();
  },

  placeSecretBook(book) {
    const secretId = book.dataset.secret;
    const secret = SECRET_TOMES.find(t => t.id === secretId);

    book.remove();
    this.state.books = this.state.books.filter(b => b !== book);

    const mini = document.createElement('div');
    mini.className = 'book';
    mini.style.background = book.style.background;
    mini.textContent = secret.icon;
    mini.style.display = 'flex';
    mini.style.alignItems = 'center';
    mini.style.justifyContent = 'center';
    mini.style.fontSize = '0.5rem';
    this.state.specialShelfInner.appendChild(mini);

    this.state.placed++;
    this.updateStats();

    // Тост о найденном томе
    if (window.App) {
      App.toast(`🕯️ Грешный том на полке: ${secret.icon} ${secret.name}`);
    }

    this.checkWin();
  },

  checkWin() {
    const totalAll = this.state.total + this.state.foundSecret.length;
    if (this.state.placed >= totalAll) {
      this.onWin();
    }
  },

  updateStats() {
    document.getElementById('floorCount').textContent = this.state.books.length;
    document.getElementById('shelfCount').textContent = this.state.placed;

    const totalAll = this.state.total + this.state.foundSecret.length;
    const pct = totalAll > 0 ? (this.state.placed / totalAll * 100) : 0;
    document.getElementById('progressFill').style.width = pct + '%';
  },

  onWin() {
    const progress = this.state.progress;
    const { added, duplicate } = SecretSystem.applyFound(
      progress, this.state.foundSecret
    );

    progress.totalGames++;
    Storage.save(progress);

    const idx = DIFFICULTIES.findIndex(d => d.id === this.state.difficulty.id);
    if (idx >= 0 && idx + 1 < DIFFICULTIES.length) {
      const next = DIFFICULTIES[idx + 1];
      if (!progress.unlockedDifficulties.includes(next.id)) {
        progress.unlockedDifficulties.push(next.id);
        Storage.save(progress);
      }
    }

    const winSecretEl = document.getElementById('winSecret');
    winSecretEl.innerHTML = '';

    if (added.length > 0) {
      added.forEach(id => {
        const t = SECRET_TOMES.find(x => x.id === id);
        winSecretEl.innerHTML += `🔮 Найден грешный том: <b>${t.icon} ${t.name}</b><br>`;
      });
    } else if (duplicate.length > 0) {
      duplicate.forEach(id => {
        const t = SECRET_TOMES.find(x => x.id === id);
        winSecretEl.innerHTML += `🔮 Дубликат: <b>${t.icon} ${t.name}</b> (уже есть)<br>`;
      });
    } else {
      winSecretEl.innerHTML = `<span style="color:#666">Грешный том не выпал...</span>`;
    }

    if (added.includes('fallen')) {
      winSecretEl.innerHTML += `<br>🕯️ <b>Сошедшая открыла дверь в свою комнату!</b>`;
    }

    document.getElementById('winStats').textContent =
      `Книг на полках: ${this.state.placed}`;
    document.getElementById('winScreen').classList.add('show');
  }
};