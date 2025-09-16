const tileSize = 20;
const cols = 20;
const rows = 10;
const canvas = document.getElementById('game');
canvas.width = cols * tileSize;
canvas.height = rows * tileSize;
const ctx = canvas.getContext('2d');

const map = [];
const fishMap = [];
const treeHits = {};
const rockHits = {};
const player = { x: 1, y: 1 };
let facing = 'right';
let hasHacha = false;
let hasPico = false;
let hachaPos = null;
let picoPos = null;
let pecesRecolectados = 0;
let mineralesRecolectados = 0;

function estaCerca(tipo) {
  const { x, y } = player;
  const vecinos = [
    { x: x - 1, y }, { x: x + 1, y },
    { x, y: y - 1 }, { x, y: y + 1 }
  ];
  return vecinos.some(pos => map[pos.y]?.[pos.x] === tipo);
}

function estaEnAgua() {
  return map[player.y][player.x] === '~';
}

function actualizarInventario() {
  const slotHacha = document.getElementById('slot-hacha');
  if (hasHacha) {
    slotHacha.textContent = '🪓 Hacha';
    slotHacha.classList.remove('disabled');
    slotHacha.classList.add('selected');
    slotHacha.style.borderColor = (estaCerca('t') && !estaEnAgua()) ? '#ffd700' : '#00f';
  } else {
    slotHacha.textContent = '🕳️ Vacío';
    slotHacha.classList.add('disabled');
    slotHacha.classList.remove('selected');
    slotHacha.style.borderColor = '#555';
  }

  const slotPico = document.getElementById('slot-pico');
  if (hasPico) {
    slotPico.textContent = '⛏️ Pico';
    slotPico.classList.remove('disabled');
    slotPico.classList.add('selected');
    slotPico.style.borderColor = (estaCerca('r') && !estaEnAgua()) ? '#ffd700' : '#00f';
  } else {
    slotPico.textContent = '🕳️ Vacío';
    slotPico.classList.add('disabled');
    slotPico.classList.remove('selected');
    slotPico.style.borderColor = '#555';
  }

  const slotPez = document.getElementById('slot-pez');
  slotPez.textContent = pecesRecolectados > 0 ? `🐟 x${pecesRecolectados}` : '🕳️ Vacío';
  slotPez.classList.toggle('disabled', pecesRecolectados === 0);
  slotPez.classList.toggle('selected', pecesRecolectados > 0);
  slotPez.style.borderColor = pecesRecolectados > 0 ? '#0af' : '#555';

  const slotMineral = document.getElementById('slot-mineral');
  slotMineral.textContent = mineralesRecolectados > 0 ? `🪨 x${mineralesRecolectados}` : '🕳️ Vacío';
  slotMineral.classList.toggle('disabled', mineralesRecolectados === 0);
  slotMineral.classList.toggle('selected', mineralesRecolectados > 0);
  slotMineral.style.borderColor = mineralesRecolectados > 0 ? '#aaa' : '#555';
}

function colocarHerramienta(tipo) {
  let intentos = 100;
  while (intentos--) {
    const x = Math.floor(Math.random() * cols);
    const y = Math.floor(Math.random() * rows);
    if (map[y][x] === 'c' && (x !== player.x || y !== player.y)) {
      if (tipo === 'hacha') hachaPos = { x, y };
      if (tipo === 'pico') picoPos = { x, y };
      break;
    }
  }
}

for (let y = 0; y < rows; y++) {
  map[y] = [];
  fishMap[y] = [];
  for (let x = 0; x < cols; x++) {
    if (x === player.x && y === player.y) {
      map[y][x] = 'c';
      fishMap[y][x] = false;
    } else {
      const r = Math.random();
      if (r < 0.05) {
        map[y][x] = 't';
      } else if (r < 0.10) {
        map[y][x] = 'r';
      } else if (r < 0.25) {
        map[y][x] = '~';
        fishMap[y][x] = Math.random() < 0.15;
      } else {
        map[y][x] = 'c';
      }
    }
  }
}

colocarHerramienta('hacha');
colocarHerramienta('pico');

function drawTile(x, y, type) {
  const px = x * tileSize;
  const py = y * tileSize;

  ctx.fillStyle = type === 'c' || type === 't' || type === 'r' ? '#0f0' : '#00f';
  ctx.fillRect(px, py, tileSize, tileSize);

  ctx.font = '16px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (type === 't') ctx.fillText('🌲', px + tileSize / 2, py + tileSize / 2);
  if (type === 'r') ctx.fillText('⛰️', px + tileSize / 2, py + tileSize / 2);
  if (type === '~' && fishMap[y][x]) ctx.fillText('🐟', px + tileSize / 2, py + tileSize / 2);
  if (hachaPos && x === hachaPos.x && y === hachaPos.y && !hasHacha) ctx.fillText('🪓', px + tileSize / 2, py + tileSize / 2);
  if (picoPos && x === picoPos.x && y === picoPos.y && !hasPico) ctx.fillText('⛏️', px + tileSize / 2, py + tileSize / 2);
}

function drawPlayer(x, y) {
  const px = x * tileSize + tileSize / 2;
  const py = y * tileSize + tileSize / 2;
  const emoji = estaEnAgua() ? '🏊‍♂️' : '🚶‍♂️';

  ctx.save();
  ctx.translate(px, py);
  if (facing === 'right') ctx.scale(-1, 1);
  ctx.font = '16px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(emoji, 0, 0);
  ctx.restore();
}

function drawMap() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      drawTile(x, y, map[y][x]);
    }
  }
  drawPlayer(player.x, player.y);
  actualizarInventario();
}

function tryMove(x, y) {
  const dx = x - player.x;
  const dy = y - player.y;
  const isStraight = (Math.abs(dx) === 1 && dy === 0) || (Math.abs(dy) === 1 && dx === 0);
  const target = map[y]?.[x];
  if (!target || !isStraight) return;

  if (dx === 1) facing = 'right';
  else if (dx === -1) facing = 'left';

  if (hachaPos && x === hachaPos.x && y === hachaPos.y && !hasHacha) {
    hasHacha = true;
    hachaPos = null;
  }
  if (picoPos && x === picoPos.x && y === picoPos.y && !hasPico) {
    hasPico = true;
    picoPos = null;
  }

  if (target === 'c' || target === '~') {
    player.x = x;
    player.y = y;
    if (target === '~' && fishMap[y][x]) {
      fishMap[y][x] = false;
      pecesRecolectados++;
    }
    drawMap();
  }
}

canvas.addEventListener('click', e => {
  const rect = canvas.getBoundingClientRect();
  const x = Math.floor((e.clientX - rect.left) / tileSize);
  const y = Math.floor((e.clientY - rect.top) / tileSize);
  const target = map[y]?.[x];
  const esAdyacente = Math.abs(x - player.x) + Math.abs(y - player.y) === 1;

  // Recolección de hacha
  if (hachaPos && x === hachaPos.x && y === hachaPos.y && esAdyacente && !hasHacha) {
    hasHacha = true;
    hachaPos = null;
    drawMap();
    return;
  }

  // Recolección de pico
  if (picoPos && x === picoPos.x && y === picoPos.y && esAdyacente && !hasPico) {
    hasPico = true;
    picoPos = null;
    drawMap();
    return;
  }

  // Recolección de pez al caer sobre él
  if (x === player.x && y === player.y && target === '~' && fishMap[y][x]) {
    fishMap[y][x] = false;
    pecesRecolectados++;
    drawMap();
    return;
  }

  // Tala directa con hacha
  if (target === 't' && hasHacha && esAdyacente && !estaEnAgua()) {
    const key = `${x},${y}`;
    treeHits[key] = (treeHits[key] || 0) + 1;
    if (treeHits[key] >= 5) {
      map[y][x] = 'c';
      delete treeHits[key];
    }
    drawMap();
    return;
  }

  // Minado directo con pico
  if (target === 'r' && hasPico && esAdyacente && !estaEnAgua()) {
    const key = `${x},${y}`;
    rockHits[key] = (rockHits[key] || 0) + 1;
    if (rockHits[key] >= 5) {
      map[y][x] = 'c';
      mineralesRecolectados++;
      delete rockHits[key];
    }
    drawMap();
    return;
  }

  // Movimiento normal si no hay acción contextual
  tryMove(x, y);
});

drawMap();
