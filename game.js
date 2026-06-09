/* ================================
   GWINT – GAME.JS
   Pełna logika gry karcianej
================================ */

'use strict';

// ============================================================
// DANE: TALIA KART
// ============================================================

const CARD_TEMPLATES = [
  // --- PIECHOTA (melee) ---
  { id: 1,  name: 'Geralt',       type: 'melee',  power: 15, effect: null,       art: '⚔️' },
  { id: 2,  name: 'Wiedźmin',     type: 'melee',  power: 10, effect: null,       art: '🗡️' },
  { id: 3,  name: 'Rycerz',       type: 'melee',  power: 7,  effect: null,       art: '🛡️' },
  { id: 4,  name: 'Żołnierz',     type: 'melee',  power: 5,  effect: null,       art: '⚔️' },
  { id: 5,  name: 'Strażnik',     type: 'melee',  power: 4,  effect: null,       art: '🪖' },
  { id: 6,  name: 'Ciężkozbroj.', type: 'melee',  power: 6,  effect: null,       art: '🛡️' },
  { id: 7,  name: 'Szpieg',       type: 'melee',  power: 0,  effect: 'spy',      art: '🕵️' },
  { id: 8,  name: 'Lecznik',      type: 'melee',  power: 5,  effect: 'medic',    art: '❤️' },
  { id: 9,  name: 'Dowódca',      type: 'melee',  power: 6,  effect: 'commander',art: '⭐' },
  { id: 10, name: 'Berserker',    type: 'melee',  power: 8,  effect: null,       art: '🪓' },

  // --- ŁUCZNICY (ranged) ---
  { id: 11, name: 'Ciri',         type: 'ranged', power: 12, effect: null,       art: '🏹' },
  { id: 12, name: 'Łucznik',      type: 'ranged', power: 6,  effect: null,       art: '🏹' },
  { id: 13, name: 'Kusznik',      type: 'ranged', power: 5,  effect: null,       art: '🎯' },
  { id: 14, name: 'Strzelec',     type: 'ranged', power: 7,  effect: null,       art: '🎯' },
  { id: 15, name: 'Snajper',      type: 'ranged', power: 9,  effect: null,       art: '🏹' },
  { id: 16, name: 'Szpieg',       type: 'ranged', power: 0,  effect: 'spy',      art: '🕵️' },
  { id: 17, name: 'Lecznik',      type: 'ranged', power: 4,  effect: 'medic',    art: '❤️' },
  { id: 18, name: 'Dowódca',      type: 'ranged', power: 5,  effect: 'commander',art: '⭐' },
  { id: 19, name: 'Łowca',        type: 'ranged', power: 8,  effect: null,       art: '🦅' },
  { id: 20, name: 'Zwiadowca',    type: 'ranged', power: 4,  effect: null,       art: '👁️' },

  // --- OBLĘŻENIE (siege) ---
  { id: 21, name: 'Trebusz',      type: 'siege',  power: 6,  effect: null,       art: '💣' },
  { id: 22, name: 'Katapulta',    type: 'siege',  power: 8,  effect: null,       art: '🏰' },
  { id: 23, name: 'Baran',        type: 'siege',  power: 5,  effect: null,       art: '🔨' },
  { id: 24, name: 'Bombardier',   type: 'siege',  power: 7,  effect: null,       art: '💣' },
  { id: 25, name: 'Inżynier',     type: 'siege',  power: 6,  effect: null,       art: '⚙️' },
  { id: 26, name: 'Szpieg',       type: 'siege',  power: 0,  effect: 'spy',      art: '🕵️' },
  { id: 27, name: 'Lecznik',      type: 'siege',  power: 3,  effect: 'medic',    art: '❤️' },
  { id: 28, name: 'Dowódca',      type: 'siege',  power: 4,  effect: 'commander',art: '⭐' },
  { id: 29, name: 'Balisty',      type: 'siege',  power: 10, effect: null,       art: '🎯' },
  { id: 30, name: 'Oblężnik',     type: 'siege',  power: 5,  effect: null,       art: '🏰' },
];

// ============================================================
// STAN GRY
// ============================================================

let state = {};

function createDeck() {
  // Tasujemy kopię szablonów kart, każda karta jako nowy obiekt
  return CARD_TEMPLATES.map(t => ({ ...t, uid: Math.random() }))
    .sort(() => Math.random() - 0.5);
}

function initGame() {
  const playerDeck = createDeck();
  const enemyDeck  = createDeck();

  state = {
    round:        1,
    playerLives:  2,
    enemyLives:   2,
    playerHand:   playerDeck.splice(0, 10),
    enemyHand:    enemyDeck.splice(0, 10),
    playerDeck,
    enemyDeck,
    playerGraveyard: [],
    enemyGraveyard:  [],
    board: {
      player: { melee: [], ranged: [], siege: [] },
      enemy:  { melee: [], ranged: [], siege: [] },
    },
    selectedCard:  null,
    playerPassed:  false,
    enemyPassed:   false,
    playerTurn:    true,
    roundOver:     false,
    gameOver:      false,
  };
}

// ============================================================
// DOM HELPERS
// ============================================================

const $ = id => document.getElementById(id);

function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  $(id).classList.add('active');
}

function notify(msg, duration = 2200) {
  const n = $('notification');
  n.textContent = msg;
  n.classList.remove('hidden');
  n.classList.add('visible');
  clearTimeout(n._t);
  n._t = setTimeout(() => {
    n.classList.remove('visible');
    n.classList.add('hidden');
  }, duration);
}

// ============================================================
// RENDEROWANIE KART
// ============================================================

function cardEffectLabel(effect) {
  if (effect === 'spy')       return '🕵️';
  if (effect === 'medic')     return '❤️';
  if (effect === 'commander') return '⭐';
  return '';
}

function createCardEl(card, isEnemy = false, inHand = false) {
  const el = document.createElement('div');
  el.className = `card ${card.type}${card.effect ? ' ' + card.effect : ''}${isEnemy ? ' enemy-card' : ''}`;
  el.dataset.uid = card.uid;

  const effectLabel = cardEffectLabel(card.effect);

  el.innerHTML = `
    <div class="card-art">${card.art}</div>
    <div class="card-name">${card.name}</div>
    <div class="card-power">${card.power}</div>
    ${effectLabel ? `<div class="card-effect">${effectLabel}</div>` : ''}
  `;

  if (inHand && !isEnemy) {
    el.addEventListener('click', () => selectCard(card, el));
  }

  return el;
}

function renderHand() {
  const container = $('hand-cards');
  container.innerHTML = '';
  state.playerHand.forEach(card => {
    const el = createCardEl(card, false, true);
    if (state.selectedCard && state.selectedCard.uid === card.uid) {
      el.classList.add('selected');
    }
    container.appendChild(el);
  });
  $('hand-count').textContent = `Ręka: ${state.playerHand.length} kart`;
}

function renderBoard() {
  const rows = ['melee', 'ranged', 'siege'];

  rows.forEach(row => {
    // GRACZ
    const pContainer = $(`cards-player-${row}`);
    pContainer.innerHTML = '';
    state.board.player[row].forEach(card => {
      const el = createCardEl(card, false, false);
      pContainer.appendChild(el);
    });

    // WRÓG
    const eContainer = $(`cards-enemy-${row}`);
    eContainer.innerHTML = '';
    state.board.enemy[row].forEach(card => {
      const el = createCardEl(card, true, false);
      eContainer.appendChild(el);
    });
  });

  updateScores();
}

function rowScore(cards) {
  if (!cards.length) return 0;
  const hasCommander = cards.some(c => c.effect === 'commander');
  const base = cards.reduce((sum, c) => sum + c.power, 0);
  return hasCommander ? base * 2 : base;
}

function totalScore(side) {
  return ['melee', 'ranged', 'siege'].reduce((sum, row) => sum + rowScore(state.board[side][row]), 0);
}

function updateScores() {
  ['melee', 'ranged', 'siege'].forEach(row => {
    $(`score-player-${row}`).textContent = rowScore(state.board.player[row]);
    $(`score-enemy-${row}`).textContent  = rowScore(state.board.enemy[row]);
  });

  const pTotal = totalScore('player');
  const eTotal = totalScore('enemy');
  $('player-total').textContent = pTotal;
  $('enemy-total').textContent  = eTotal;
}

function renderLives() {
  function buildLives(containerId, lives) {
    const el = $(containerId);
    el.innerHTML = '';
    for (let i = 0; i < 2; i++) {
      const dot = document.createElement('div');
      dot.className = 'life' + (i >= lives ? ' lost' : '');
      el.appendChild(dot);
    }
  }
  buildLives('player-lives', state.playerLives);
  buildLives('enemy-lives',  state.enemyLives);
}

function renderTurnIndicator() {
  const ind = $('turn-indicator');
  if (state.playerPassed && state.enemyPassed) {
    ind.textContent = 'Koniec rundy';
  } else if (state.playerPassed) {
    ind.textContent = 'Spasowano';
  } else if (state.playerTurn) {
    ind.textContent = 'Twój ruch';
  } else {
    ind.textContent = 'Ruch wroga...';
  }
}

function highlightValidRows(card) {
  clearRowHighlights();
  if (!card) return;

  // Szpieg gra NA POLU WROGA (ale dla gracza to "rzędy wroga" – tutaj upraszczamy:
  // szpieg gra na WŁASNYM rzędzie ale siłę 0 zgarnia wróg, dobieramy karty)
  // Uproszczenie: szpieg gra w swój rząd normalnie, efekt odpalamy przy zagraniu
  const rowId = `row-player-${card.type}`;
  const el = $(rowId);
  if (el) {
    el.classList.add('valid-target');
  }
}

function clearRowHighlights() {
  document.querySelectorAll('.field-row').forEach(r => {
    r.classList.remove('valid-target', 'highlight');
  });
}

// ============================================================
// SELEKCJA KARTY
// ============================================================

function selectCard(card, el) {
  if (!state.playerTurn || state.playerPassed || state.roundOver) return;

  // Odznacz poprzednią
  document.querySelectorAll('#hand-cards .card.selected').forEach(c => c.classList.remove('selected'));

  if (state.selectedCard && state.selectedCard.uid === card.uid) {
    // Kliknięto ponownie tę samą – odznacz
    state.selectedCard = null;
    $('selected-panel').style.display = 'none';
    clearRowHighlights();
    return;
  }

  state.selectedCard = card;
  el.classList.add('selected');

  const effectDesc = {
    spy: '🕵️ Szpieg: dobierasz 2 karty',
    medic: '❤️ Lecznik: wskrzesza kartę',
    commander: '⭐ Dowódca: podwaja rząd',
  };

  $('selected-info').textContent =
    `${card.art} ${card.name} [${card.power}]` +
    (card.effect ? ` — ${effectDesc[card.effect]}` : '');
  $('selected-panel').style.display = 'flex';

  highlightValidRows(card);
}

// ============================================================
// ZAGRYWANIE KART
// ============================================================

function playCard(card, side, row) {
  // Usuń z ręki / talii wroga
  if (side === 'player') {
    state.playerHand = state.playerHand.filter(c => c.uid !== card.uid);
  } else {
    state.enemyHand = state.enemyHand.filter(c => c.uid !== card.uid);
  }

  // Efekt: SZPIEG – gra po stronie wroga, właściciel dobiera 2 karty
  if (card.effect === 'spy') {
    const targetSide = side === 'player' ? 'enemy' : 'player';
    state.board[targetSide][row].push(card);
    notify(`🕵️ Szpieg wysłany do wroga! Dobierasz 2 karty.`);
    if (side === 'player') {
      drawCards('player', 2);
    } else {
      drawCards('enemy', 2);
    }
  }
  // Efekt: LECZNIK – gra normalnie, potem wskrzesza kartę z cmentarza
  else if (card.effect === 'medic') {
    state.board[side][row].push(card);
    if (side === 'player') {
      reviveFromGraveyard('player');
    }
    // AI lecznik: po prostu gra
  }
  // Normalnie (lub Dowódca – efekt obliczany przy score)
  else {
    state.board[side][row].push(card);
    if (card.effect === 'commander') {
      notify(`⭐ Dowódca na polu! Siła rzędu podwojona.`);
    }
  }
}

function drawCards(side, count) {
  for (let i = 0; i < count; i++) {
    if (side === 'player' && state.playerDeck.length > 0) {
      state.playerHand.push(state.playerDeck.pop());
    } else if (side === 'enemy' && state.enemyDeck.length > 0) {
      state.enemyHand.push(state.enemyDeck.pop());
    }
  }
}

// Wskrzeszenie – gracz wybiera pierwszą kartę z cmentarza
function reviveFromGraveyard(side) {
  if (side === 'player' && state.playerGraveyard.length > 0) {
    const revived = state.playerGraveyard.pop();
    // Powróć do ręki
    state.playerHand.push(revived);
    notify(`❤️ Wskrzeszono: ${revived.art} ${revived.name}!`);
  }
}

// ============================================================
// AKCJA GRACZA: ZAGRANIE KARTY NA RÄD
// ============================================================

function handleRowClick(rowType) {
  if (!state.playerTurn || !state.selectedCard || state.playerPassed || state.roundOver) return;

  const card = state.selectedCard;

  // Sprawdź czy karta pasuje do rzędu (szpieg może iść w swój domyślny rząd)
  if (card.type !== rowType && card.effect !== 'spy') {
    notify(`❌ Ta karta należy do rzędu: ${rowLabel(card.type)}`);
    return;
  }

  const targetRow = (card.effect === 'spy') ? card.type : rowType;

  // Animacja
  const handEl = document.querySelector(`#hand-cards .card[data-uid="${card.uid}"]`);
  if (handEl) handEl.classList.add('playing');

  playCard(card, 'player', targetRow);

  state.selectedCard = null;
  $('selected-panel').style.display = 'none';
  clearRowHighlights();

  renderHand();
  renderBoard();

  // Koniec tury gracza
  state.playerTurn = false;
  renderTurnIndicator();

  checkRoundEnd();
  if (!state.roundOver) {
    setTimeout(enemyTurn, 900);
  }
}

function rowLabel(type) {
  return { melee: 'Piechota ⚔️', ranged: 'Łucznicy 🏹', siege: 'Oblężenie 💣' }[type] || type;
}

// ============================================================
// AI WROGA
// ============================================================

function enemyTurn() {
  if (state.enemyPassed || state.roundOver) {
    state.playerTurn = true;
    renderTurnIndicator();
    return;
  }

  if (state.enemyHand.length === 0) {
    state.enemyPassed = true;
    notify('👹 Nilfgaard spasował!');
    state.playerTurn = true;
    renderTurnIndicator();
    checkRoundEnd();
    return;
  }

  // Prosta AI: oceń sytuację
  const playerScore = totalScore('player');
  const enemyScore  = totalScore('enemy');

  // Jeśli wróg wygrywa znacznie i nie ma już zbyt wielu kart, może spasowaæ
  if (enemyScore > playerScore + 8 && state.enemyHand.length <= 3 && Math.random() < 0.55) {
    state.enemyPassed = true;
    notify('👹 Nilfgaard spasował – oszczędza siły!');
    state.playerTurn = true;
    renderTurnIndicator();
    checkRoundEnd();
    return;
  }

  // Wybierz najlepszą kartę
  const card = chooseBestCard(state.enemyHand, enemyScore, playerScore);
  playCard(card, 'enemy', card.type);

  if (card.effect === 'spy') {
    notify(`👹 Wróg gra szpiega w Twoje szeregi!`);
  } else if (card.effect === 'commander') {
    notify(`👹 Wróg gra Dowódcę! Siła rzędu podwojona.`);
  }

  renderBoard();

  state.playerTurn = true;
  renderTurnIndicator();
  checkRoundEnd();
}

function chooseBestCard(hand, enemyScore, playerScore) {
  // Sortuj: priorytet – efekty specjalne, potem najwyższa siła
  const spies = hand.filter(c => c.effect === 'spy');
  if (spies.length > 0 && Math.random() < 0.6) return spies[0];

  const commanders = hand.filter(c => c.effect === 'commander');
  if (commanders.length > 0 && enemyScore < playerScore && Math.random() < 0.5) return commanders[0];

  // Jeśli wróg przegrywa – graj najmocniejszą kartę
  if (enemyScore < playerScore) {
    return hand.reduce((best, c) => c.power > best.power ? c : best, hand[0]);
  }

  // Losowa karta (ale nie szpieg jeśli już wygrywa)
  const nonSpies = hand.filter(c => c.effect !== 'spy');
  return nonSpies.length ? nonSpies[Math.floor(Math.random() * nonSpies.length)] : hand[0];
}

// ============================================================
// PAS
// ============================================================

function playerPass() {
  if (!state.playerTurn || state.playerPassed || state.roundOver) return;
  state.playerPassed = true;
  notify('🏳️ Spasowałeś – zachowujesz karty na następną rundę.');
  state.playerTurn = false;
  renderTurnIndicator();
  checkRoundEnd();
  if (!state.roundOver) {
    setTimeout(enemyTurn, 800);
  }
}

// ============================================================
// KONIEC RUNDY
// ============================================================

function checkRoundEnd() {
  if (state.playerPassed && state.enemyPassed) {
    endRound();
  }
  // Jeden z graczy nie ma kart – pasuje automatycznie
  if (!state.playerPassed && state.playerHand.length === 0) {
    state.playerPassed = true;
    notify('Brak kart – automatyczny pas.');
    renderTurnIndicator();
    checkRoundEnd();
  }
}

function endRound() {
  state.roundOver = true;

  const pScore = totalScore('player');
  const eScore = totalScore('enemy');

  // Wyślij karty na cmentarz
  ['melee', 'ranged', 'siege'].forEach(row => {
    state.playerGraveyard.push(...state.board.player[row]);
    state.enemyGraveyard.push(...state.board.enemy[row]);
    state.board.player[row] = [];
    state.board.enemy[row]  = [];
  });

  let resultIcon, resultTitle, resultDesc;
  let playerWon = false, enemyWon = false;

  if (pScore > eScore) {
    playerWon = true;
    state.enemyLives--;
    resultIcon  = '🏆';
    resultTitle = 'Wygrałeś rundę!';
    resultDesc  = `Twoje ${pScore} pkt pokonało ${eScore} pkt Nilfgaardu.`;
  } else if (eScore > pScore) {
    enemyWon = true;
    state.playerLives--;
    resultIcon  = '💀';
    resultTitle = 'Przegrałeś rundę';
    resultDesc  = `Nilfgaard (${eScore} pkt) pokonał Cię (${pScore} pkt).`;
  } else {
    // Remis – obaj tracą życie
    state.playerLives--;
    state.enemyLives--;
    resultIcon  = '⚖️';
    resultTitle = 'Remis!';
    resultDesc  = `Oba oddziały zdobyły po ${pScore} pkt.`;
  }

  // Sprawdź koniec gry
  if (state.playerLives <= 0 || state.enemyLives <= 0) {
    showGameEnd(state.playerLives > state.enemyLives);
    return;
  }

  // Pokaż ekran końca rundy
  $('round-result-icon').textContent  = resultIcon;
  $('round-result-title').textContent = resultTitle;
  $('round-result-desc').textContent  = resultDesc;

  $('score-breakdown').innerHTML = `
    <div class="breakdown-item">
      <span class="breakdown-num player-color">${pScore}</span>
      <span class="breakdown-label">Północ</span>
    </div>
    <div class="breakdown-item">
      <span class="breakdown-num enemy-color">${eScore}</span>
      <span class="breakdown-label">Nilfgaard</span>
    </div>
  `;

  showScreen('screen-round-end');
}

function startNextRound() {
  state.round++;
  state.roundOver   = false;
  state.playerPassed = false;
  state.enemyPassed  = false;
  state.playerTurn   = true;
  state.selectedCard = null;

  // Dobierz po 3 karty
  drawCards('player', 3);
  drawCards('enemy',  3);

  $('round-label').textContent = `Runda ${state.round}`;
  $('selected-panel').style.display = 'none';
  clearRowHighlights();

  renderLives();
  renderHand();
  renderBoard();
  renderTurnIndicator();

  showScreen('screen-game');
}

// ============================================================
// KONIEC GRY
// ============================================================

function showGameEnd(playerWon) {
  state.gameOver = true;

  if (playerWon) {
    $('final-icon').textContent  = '🏆';
    $('final-title').textContent = 'Zwycięstwo!';
    $('final-desc').textContent  = 'Północ triumfuje! Nilfgaard odwrócił się do ucieczki.';
  } else if (state.playerLives === state.enemyLives) {
    $('final-icon').textContent  = '⚖️';
    $('final-title').textContent = 'Remis!';
    $('final-desc').textContent  = 'Żadna ze stron nie może ogłosić zwycięstwa.';
  } else {
    $('final-icon').textContent  = '☠️';
    $('final-title').textContent = 'Porażka';
    $('final-desc').textContent  = 'Nilfgaard przełamał Twoje szeregi. Północ upada.';
  }

  showScreen('screen-game-end');
}

// ============================================================
// EVENT LISTENERY
// ============================================================

// Tytuł
$('btn-start').addEventListener('click', () => {
  initGame();
  renderLives();
  renderHand();
  renderBoard();
  renderTurnIndicator();
  $('round-label').textContent = 'Runda 1';
  $('selected-panel').style.display = 'none';
  showScreen('screen-game');
});

$('btn-rules').addEventListener('click', () => showScreen('screen-rules'));
$('btn-rules-back').addEventListener('click', () => showScreen('screen-title'));

// Rzędy gracza
['melee', 'ranged', 'siege'].forEach(row => {
  $(`row-player-${row}`).addEventListener('click', () => handleRowClick(row));
});

// Pas
$('btn-pass').addEventListener('click', playerPass);

// Anuluj wybór karty
$('btn-cancel').addEventListener('click', () => {
  state.selectedCard = null;
  $('selected-panel').style.display = 'none';
  clearRowHighlights();
  renderHand();
});

// Następna runda
$('btn-next-round').addEventListener('click', startNextRound);

// Koniec gry – zagraj ponownie / menu
$('btn-play-again').addEventListener('click', () => {
  initGame();
  renderLives();
  renderHand();
  renderBoard();
  renderTurnIndicator();
  $('round-label').textContent = 'Runda 1';
  $('selected-panel').style.display = 'none';
  showScreen('screen-game');
});

$('btn-menu').addEventListener('click', () => showScreen('screen-title'));
