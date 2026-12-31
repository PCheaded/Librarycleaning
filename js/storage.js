// ===== СОХРАНЕНИЕ ПРОГРЕССА =====

const Storage = {
  KEY: 'library_cleanup_save_v1',

  defaultState() {
    return {
      unlockedDifficulties: ['easy'],
      secretTomеs: [],          // найденные id
      upgrades: [],             // купленные id
      totalGames: 0,
      totalBooksPlaced: 0
    };
  },

  load() {
    try {
      const raw = localStorage.getItem(this.KEY);
      if (!raw) return this.defaultState();
      const parsed = JSON.parse(raw);
      return { ...this.defaultState(), ...parsed };
    } catch (e) {
      console.warn('Не удалось загрузить сохранение:', e);
      return this.defaultState();
    }
  },

  save(state) {
    try {
      localStorage.setItem(this.KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('Не удалось сохранить:', e);
    }
  },

  reset() {
    localStorage.removeItem(this.KEY);
  }
};