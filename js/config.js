// ===== КОНФИГУРАЦИЯ ИГРЫ =====

const GENRES = [
  { id: 'religion',  name: 'Религия',        color: '#f5e663', emoji: '✝️' },
  { id: 'sport',     name: 'Спорт',          color: '#ff7b3c', emoji: '🏀' },
  { id: 'fiction',   name: 'Художественное', color: '#e74c3c', emoji: '📕' },
  { id: 'novel',     name: 'Роман',          color: '#ff5c9d', emoji: '💗' },
  { id: 'manga',     name: 'Манга',          color: '#9b59b6', emoji: '📗' },
  { id: 'science',   name: 'Наука',          color: '#3498db', emoji: '📘' },
  { id: 'philosophy',name: 'Философия',      color: '#2ecc71', emoji: '📗' },
  { id: 'textbook',  name: 'Учебное',        color: '#95a5a6', emoji: '📙' }
];

const DIFFICULTIES = [
  { id: 'easy',   name: 'Лёгкая',    books: 40,  unlock: null },
  { id: 'normal', name: 'Средняя',   books: 80,  unlock: 'easy' },
  { id: 'hard',   name: 'Сложная',   books: 160, unlock: 'normal' },
  { id: 'master', name: 'Мастерская',books: 320, unlock: 'hard' }
];

// 7 грешных томов + особый 8-й
const SECRET_TOMES = [
  { id: 'wrath',    name: 'Гнев',        icon: '🔥', number: 1, special: false },
  { id: 'pride',    name: 'Гордыня',     icon: '👑', number: 2, special: false },
  { id: 'greed',    name: 'Алчность',    icon: '💰', number: 3, special: false },
  { id: 'sloth',    name: 'Уныние',      icon: '💤', number: 4, special: false },
  { id: 'lust',     name: 'Похоть',      icon: '💋', number: 5, special: false },
  { id: 'envy',     name: 'Зависть',     icon: '🐍', number: 6, special: false },
  { id: 'gluttony', name: 'Чревоугодие', icon: '🍖', number: 7, special: false },
  { id: 'fallen',   name: 'Сошедшая',    icon: '🕯️', number: 8, special: true }
];

const SECRET_CHANCE = 1 / 5; // 20% шанс на секретный том

const UPGRADES = [
  {
    id: 'multi_2',
    name: 'Двойной захват',
    desc: 'Брать сразу 2 книги',
    cost: 3, // стоимость в грешных томах
    requires: 'fallen'
  },
  {
    id: 'multi_3',
    name: 'Тройной захват',
    desc: 'Брать сразу 3 книги',
    cost: 7,
    requires: 'multi_2'
  },
  {
    id: 'auto_hint',
    name: 'Чутьё Сошедшей',
    desc: 'Подсвечивает правильный шкаф',
    cost: 2,
    requires: 'fallen'
  },
  {
    id: 'slow_fall',
    name: 'Тишина',
    desc: 'Книги не дрожат при перетаскивании',
    cost: 2,
    requires: 'fallen'
  }
];