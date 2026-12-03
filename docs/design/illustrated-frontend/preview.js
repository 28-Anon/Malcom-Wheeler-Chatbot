'use strict';

const layouts = globalThis.majorDeskBoards;
const viewport = document.querySelector('#viewport');
const screenPicker = document.querySelector('#screen');
const themePicker = document.querySelector('#theme');
const families = { d: 'DM Sans', b: 'DM Sans', s: 'Instrument Serif', t: 'Barlow Condensed' };

for (const [key, board] of Object.entries(layouts.desktop)) {
  if (key.startsWith('N')) continue;
  const label = key === '@start' ? 'Screen index' : board.title.split('  /  ')[1].split('  ·  ').slice(0, -1).join(' · ');
  screenPicker.add(new Option(label, key === '@start' ? key : key.slice(1)));
}

function position(node, x, y, width, height) {
  Object.assign(node.style, { left: x + 'px', top: y + 'px', width: width + 'px', height: height + 'px' });
}

function paintLine(points, colour, weight, closed, container) {
  const chain = closed ? [...points, points[0]] : points;
  chain.slice(1).forEach(([x, y], index) => {
    const [startX, startY] = chain[index];
    const line = document.createElement('span');
    line.className = 'layer';
    position(line, startX, startY - weight / 2, Math.hypot(x - startX, y - startY), weight);
    Object.assign(line.style, {
      background: colour, transformOrigin: '0 50%',
      transform: 'rotate(' + Math.atan2(y - startY, x - startX) + 'rad)',
    });
    container.append(line);
  });
}

function addLayer(layer, container) {
  const { ty, x, y, w, h } = layer;
  if (ty === 'path') {
    if (layer.c) {
      const fill = document.createElement('span');
      fill.className = 'layer';
      position(fill, x, y, w, h);
      fill.style.background = layer.c;
      const points = layer.pts.map(([px, py]) => ((px - x) / w * 100) + '% ' + ((py - y) / h * 100) + '%');
      fill.style.clipPath = 'polygon(' + points.join(',') + ')';
      container.append(fill);
    }
    paintLine(layer.pts, layer.line, layer.lw, layer.closed, container);
    return;
  }

  const node = document.createElement(ty === 'pic' ? 'img' : 'span');
  node.className = 'layer';
  node.dataset.layer = layer.name;
  position(node, x, y, w, h);
  if (ty === 'text') {
    node.classList.add('text');
    node.textContent = layer.t;
    Object.assign(node.style, {
      fontFamily: families[layer.f], fontSize: layer.s + 'px',
      fontWeight: layer.f === 'b' ? '700' : '400', color: layer.c,
    });
  } else if (ty === 'pic') {
    node.classList.add('photo');
    node.src = layer.src + '.jpg';
    node.alt = layer.name;
  } else {
    Object.assign(node.style, {
      background: layer.c || 'transparent',
      border: layer.line ? layer.lw + 'px solid ' + layer.line : '',
      borderRadius: ty === 'circle' ? '50%' : (layer.r || 0) + 'px',
      opacity: layer.alpha ?? 1,
    });
  }
  container.append(node);
}

// Keep the menu inside the scaled board so its position follows the profile icon.
function addAccountMenu(board, action, theme) {
  const menu = document.createElement('details');
  menu.className = 'account-menu';
  position(menu, action.x, action.y, action.w, action.h);

  const trigger = document.createElement('summary');
  trigger.setAttribute('aria-label', action.n);
  trigger.title = action.n;
  const options = document.createElement('nav');
  options.setAttribute('aria-label', action.n);
  for (const label of ['Account', 'Settings']) {
    const option = document.createElement('a');
    option.textContent = label;
    option.href = '#' + theme + label.toLowerCase();
    option.addEventListener('click', () => { menu.open = false; });
    options.append(option);
  }
  menu.append(trigger, options);
  menu.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      menu.open = false;
      trigger.focus();
    }
  });
  menu.addEventListener('focusout', event => {
    if (event.relatedTarget && !menu.contains(event.relatedTarget)) menu.open = false;
  });
  board.append(menu);
}

document.addEventListener('click', event => {
  const menu = viewport.querySelector('.account-menu[open]');
  if (menu && !menu.contains(event.target)) menu.open = false;
});

function render() {
  const device = window.innerWidth < 720 ? 'phone' : 'desktop';
  const boards = layouts[device];
  const requested = location.hash.slice(1);
  const key = Object.hasOwn(boards, requested) ? requested : '@start';
  const model = boards[key];
  const board = document.createElement('article');
  board.className = key.startsWith('N') ? 'board dark' : 'board';
  board.setAttribute('aria-label', model.title);
  const width = Math.min(window.innerWidth, model.width);
  const scale = width / model.width;
  Object.assign(viewport.style, { width: width + 'px', height: model.height * scale + 'px' });
  Object.assign(board.style, {
    width: model.width + 'px', height: model.height + 'px', background: model.background,
    transform: 'scale(' + scale + ')',
  });
  board.style.setProperty('--focus', key.startsWith('N') ? '#ffd372' : '#005ec0');
  for (const element of model.elements) addLayer(element, board);
  for (const action of model.links) {
    if (action.to === 'menu') {
      addAccountMenu(board, action, key[0]);
      continue;
    }
    const link = document.createElement('a');
    link.className = 'hotspot';
    link.href = '#' + action.to;
    link.setAttribute('aria-label', action.n);
    position(link, action.x, action.y, action.w, action.h);
    board.append(link);
  }
  viewport.replaceChildren(board);
  screenPicker.value = key === '@start' ? key : key.slice(1);
  if (key !== '@start') themePicker.value = key[0];
}

function pickScreen() {
  const screen = screenPicker.value;
  location.hash = screen === '@start' ? screen : themePicker.value + screen;
}

screenPicker.addEventListener('change', pickScreen);
themePicker.addEventListener('change', pickScreen);
window.addEventListener('resize', render);
window.addEventListener('hashchange', () => {
  render();
  window.scrollTo(0, 0);
  viewport.tabIndex = -1;
  viewport.focus({ preventScroll: true });
});
render();
