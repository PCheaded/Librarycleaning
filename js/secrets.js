// ===== ЛОГИКА СЕКРЕТНЫХ ТОМОВ =====

const SecretSystem = {
  rollForRun(progress) {
    const found = progress.secretTomеs || [];
    const allSeven = SECRET_TOMES
      .filter(t => !t.special)
      .every(t => found.includes(t.id));

    const result = [];

    if (Math.random() >= SECRET_CHANCE) return result;

    const pool = SECRET_TOMES.filter(t => {
      if (t.special) {
        return allSeven && !found.includes('fallen');
      }
      return true;
    });

    if (pool.length === 0) return result;

    const pick = pool[Math.floor(Math.random() * pool.length)];
    result.push(pick.id);

    return result;
  },

  applyFound(progress, foundIds) {
    const added = [];
    const duplicate = [];

    foundIds.forEach(id => {
      if (progress.secretTomеs.includes(id)) {
        duplicate.push(id);
      } else {
        progress.secretTomеs.push(id);
        added.push(id);
      }
    });

    return { added, duplicate };
  },

  hasAllSeven(progress) {
    return SECRET_TOMES
      .filter(t => !t.special)
      .every(t => progress.secretTomеs.includes(t.id));
  },

  hasFallen(progress) {
    return progress.secretTomеs.includes('fallen');
  },

  getGreedCount(progress) {
    return progress.secretTomеs.filter(id => id !== 'fallen').length;
  }
};