// ===== ИГРОВАЯ ЛОГИКА =====

const Game = {
  state: {
    difficulty: null,
    books: [],
    placed: 0,
    total: 0,
    foundSecret: [],       // id томов, выпавших на этом уровне (ещё не применены)
    secretApplied: false,
    dragging: null,
    ghostEl: null,
    floorEl: null,
    shelvesEl: null,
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
    this.state.secretApplied = false;

    // Улучшения
    const owned = progress.upgrades || [];
    this.state.upgrades = {
      multi2: owned.includes('multi_2'),
      multi3: owned.includes('multi_3'),
      hint: owned.includes('auto_hint'),
      slow: owned.includes('slow_fall')
    };

    // Ролл секретного тома
    this.state.foundSecret = SecretSystem.rollForRun(progress);

    this.state.floorEl = document.getElementById('floorArea');
    this.state.shelvesEl = document.getElementById('shelves');
    this.state.ghostEl = document.getElementById('ghost');

    this.renderShelves();
    this.spawnBooks();

    // Обновляем счётчик секретных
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

  spawnBooks() {
    const floor = this.state.floorEl;
    floor.innerHTML = '';
    const w = floor.clientWidth || 800;
    const h = floor.clientHeight || 400;

    const total = this.state.total;
    const secretBookCount = this.state.foundSecret.length;

    // Распределяем жанры поровну
    const genrePool = [];
    for (let i = 0; i < total; i++) {
      genrePool.push(GENRES[i % GENRES.length]);
    }

    // Перемешиваем
    for (let i = genrePool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [genrePool[i], genrePool[j]] = [genrePool[j], genrePool[i]];
    }

    // Создаём книги
    for (let i = 0; i < total; i++) {
      const genre = genrePool[i];
      const book = this.createBook(genre, w, h, false);
      floor.appendChild(book);
      this.state.books.push(book);
    }

    // Секретные книги — заменяем некоторые обычные (они «маскируются» под жанр)
    // На самом деле секретный том — это отдельная книга со своим цветом.
    // Размещаем их поверх, чтобы их было видно.
    for (let i = 0; i < secretBookCount; i++) {
      const secretId = this.state.foundSecret[i];
      const secretGenre = GENRES[Math.floor(Math.random() * GENRES.length)];
      const book = this.createSecretBook(secretId, secretGenre, w, h);
      floor.appendChild(book);
      this.state.books.push(book);
    }
  },

  createBook(genre, w, h, isSecret) {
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

  createSecretBook(secretId, genre, w, h) {
    const secret = SECRET_TOMES.find(t => t.id === secretId);
    const book = document.createElement('div');
    book.className = 'floor-book secret';
    book.dataset.genre = genre.id;      // маскируется под жанр
    book.dataset.secret = secretId;
    book.style.background = secret.special
      ? 'linear-gradient(135deg, #ff5c7c, #7b5cff)'
      : '#7b5cff';
    book.textContent = secret.icon;
    book.title = `Секретный том: ${secret.name}`;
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
    ghost.style.display = 'block';
    ghost.style.background = book.style.background;
    ghost.textContent = book.textContent;
    ghost.style.display = 'flex';
    ghost.style.alignItems = 'center';
    ghost.style.justifyContent = 'center';
    ghost.style.color = 'rgba(0,0,0,0.5)';
    ghost.style.fontWeight = '700';
    ghost.style.fontSize = '0.55rem';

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

    const el = document.elementFromPoint(x, y);
    if (!el) return;
    const shelf = el.closest('.shelf');
    if (!shelf || !this.state.dragging) return;

    const bookGenre = this.state.dragging.dataset.genre;
    const shelfGenre = shelf.dataset.genre;

    if (bookGenre === shelfGenre) {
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

    const el = document.elementFromPoint(e.clientX, e.clientY);
    const shelf = el ? el.closest('.shelf') : null;

    if (shelf && shelf.dataset.genre === book.dataset.genre) {
      this.placeBook(book, shelf);
    }

    this.state.dragging = null;
  },

  placeBook(book, shelf) {
    book.remove();
    this.state.books = this.state.books.filter(b => b !== book);

    const container = shelf.querySelector('.shelf-books');
    const mini = document.createElement('div');
    mini.className = 'book';
    const isSecret = book.dataset.secret !== 'false';

    if (isSecret) {
      mini.classList.add('secret');
      mini.style.background = book.style.background;
    } else {
      mini.style.background = book.style.background;
    }

    container.appendChild(mini);

    const countEl = shelf.querySelector('.shelf-count');
    countEl.textContent = container.children.length;

    this.state.placed++;
    this.updateStats();

    if (this.state.placed >= this.state.total + this.state.foundSecret.length) {
      this.onWin();
    }
  },

  updateStats() {
    document.getElementById('floorCount').textContent =
      this.state.books.length;
    document.getElementById('shelfCount').textContent = this.state.placed;

    const totalAll = this.state.total + this.state.foundSecret.length;
    const pct = totalAll > 0 ? (this.state.placed / totalAll * 100) : 0;
    document.getElementById('progressFill').style.width = pct + '%';
  },

  onWin() {
    // Применяем секретные тома
    const progress = this.state.progress;
    const { added, duplicate } = SecretSystem.applyFound(
      progress, this.state.foundSecret
    );

    progress.totalGames++;
    Storage.save(progress);

    // Разблокируем следующую сложность
    const idx = DIFFICULTIES.findIndex(d => d.id === this.state.difficulty.id);
    if (idx >= 0 && idx + 1 < DIFFICULTIES.length) {
      const next = DIFFICULTIES[idx + 1];
      if (!progress.unlockedDifficulties.includes(next.id)) {
        progress.unlockedDifficulties.push(next.id);
        Storage.save(progress);
      }
    }

    // Открываем доступ к Сошедшей, если собраны все 7
    const allSeven = SecretSystem.hasAllSeven(progress);
    let message = `Книг на полках: ${this.state.placed}`;

    const winSecretEl = document.getElementById('winSecret');
    winSecretEl.innerHTML = '';

    if (added.length > 0) {
      added.forEach(id => {
        const t = SECRET_TOMES.find(x => x.id === id);
        winSecretEl.innerHTML += `🔮 Найден секретный том: <b>${t.icon} ${t.name}</b><br>`;
      });
    } else if (duplicate.length > 0) {
      duplicate.forEach(id => {
        const t = SECRET_TOMES.find(x => x.id === id);
        winSecretEl.innerHTML += `🔮 Дубликат: <b>${t.icon} ${t.name}</b> (уже есть)<br>`;
      });
    } else {
      winSecretEl.innerHTML = `<span style="color:#666">Секретный том не выпал...</span>`;
    }

    if (allSeven && !SecretSystem.hasFallen(progress) && added.includes('fallen')) {
      winSecretEl.innerHTML += `<br>🕯️ <b>Сошедшая открыла дверь в свою комнату!</b>`;
    }

    document.getElementById('winStats').textContent = message;
    document.getElementById('winScreen').classList.add('show');
  }
};