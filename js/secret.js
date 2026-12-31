// ===== ЛОГИКА СЕКРЕТНЫХ ТОМОВ =====

const SecretSystem = {
  /**
   * Возвращает массив id секретных томов, выпавших на этом уровне.
   * Правила:
   * - На уровне может выпасть максимум 1 секретный том (шанс 1/5).
   * - Дубликаты уже найденных могут выпадать.
   * - 8-й том (Сошедшая) выпадает только если собраны все 7 грешных.
   * - 8-й том не считается «дубликатом» — его можно получить только один раз.
   */
  rollForRun(progress) {
    const found = progress.secretTomеs || [];
    const allSeven = SECRET_TOMES
      .filter(t => !t.special)
      .every(t => found.includes(t.id));

    const result = [];

    // Шанс 1/5 — выпадает один секретный том
    if (Math.random() >= SECRET_CHANCE) return result;

    // Пул доступных томов: 7 грешных всегда + Сошедшая если все 7 собраны
    const pool = SECRET_TOMES.filter(t => {
      if (t.special) {
        return allSeven && !found.includes('fallen');
      }
      return true; // грешные могут быть дубликатами
    });

    if (pool.length === 0) return result;

    const pick = pool[Math.floor(Math.random() * pool.length)];
    result.push(pick.id);

    return result;
  },

  /**
   * Применяет найденные тома к прогрессу.
   * Возвращает объект { added: [], duplicate: [] }
   */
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

  /**
   * Стоимость улучшения = число грешных томов (не считая Сошедшую)
   */
  getGreedCount(progress) {
    return progress.secretTomеs.filter(id =>
      id !== 'fallen'
    ).length;
  }
};