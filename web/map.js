'use strict';
const QurbMap = (() => {
  const tile = 256;
  const maxLatitude = 85.05112878;
  const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
  const longitude = n => ((n + 180) % 360 + 360) % 360 - 180;
  const global = {lat: 28, lon: 33};
  const worldSize = zoom => tile * 2 ** zoom;

  function project({lat, lon}, zoom) {
    const y = clamp(lat, -maxLatitude, maxLatitude) * Math.PI / 180;
    const size = worldSize(zoom);
    return {x: (lon + 180) / 360 * size, y: (1 - Math.asinh(Math.tan(y)) / Math.PI) / 2 * size};
  }

  function unproject({x, y}, zoom) {
    const size = worldSize(zoom);
    return {lat: Math.atan(Math.sinh(Math.PI * (1 - 2 * clamp(y, 0, size) / size))) * 180 / Math.PI,
      lon: longitude(x / size * 360 - 180)};
  }

  function fitZoom(lat, radius) {
    return clamp(Math.floor(Math.log2(156543.03 * Math.max(.08, Math.cos(lat * Math.PI / 180)) * 106 / Math.max(radius, 75))), 2, 18);
  }

  function mount(root, {point, radius, onPick} = {}) {
    if (!root) return null;
    let centre = point || global;
    let zoom = point ? fitZoom(point.lat, radius) : 5;
    let activeDrag;
    let preventClick = false;
    let tiles = new Map();
    const panel = root.querySelector('.map-window');
    const imageLayer = root.querySelector('.map-tiles');
    const overlay = root.querySelector('.map-overlay');
    const message = root.querySelector('.map-message');
    const pin = root.querySelector('.geo-pin');
    const circle = root.querySelector('.geo-circle');

    function frame() {
      const {x, y} = project(centre, zoom);
      const width = panel.clientWidth;
      const height = panel.clientHeight;
      return {left: x - width / 2, top: y - height / 2, width, height};
    }

    function tileStatus() {
      const all = [...tiles.values()];
      message.hidden = !all.length || all.some(img => img.dataset.status !== 'failed');
    }

    function render() {
      if (!root.isConnected) return;
      const {left, top, width, height} = frame();
      const count = 2 ** zoom;
      const next = new Map();
      for (let col = Math.floor(left / tile); col <= Math.floor((left + width) / tile); col++) {
        for (let row = Math.max(0, Math.floor(top / tile)); row <= Math.min(count - 1, Math.floor((top + height) / tile)); row++) {
          const key = [zoom, col, row].join('/');
          const img = tiles.get(key) || document.createElement('img');
          if (!tiles.has(key)) {
            img.alt = '';
            img.draggable = false;
            img.onload = () => { img.dataset.status = 'loaded'; tileStatus(); };
            img.onerror = () => { img.dataset.status = 'failed'; tileStatus(); };
            img.src = 'https://tile.openstreetmap.org/' + [zoom, ((col % count) + count) % count, row].join('/') + '.png';
            imageLayer.append(img);
          }
          img.style.left = (col * tile - left) + 'px';
          img.style.top = (row * tile - top) + 'px';
          next.set(key, img);
        }
      }
      for (const [key, img] of tiles) if (!next.has(key)) img.remove();
      tiles = next;
      tileStatus();
      overlay.hidden = !point;
      if (point) {
        const projected = project(point, zoom);
        const size = worldSize(zoom);
        const dx = ((projected.x - left - width / 2 + size * 1.5) % size) - size / 2;
        const x = width / 2 + dx;
        const y = projected.y - top;
        const metresPerPixel = 156543.03 * Math.cos(clamp(point.lat, -maxLatitude, maxLatitude) * Math.PI / 180) / count;
        const diameter = Math.max(1, radius * 2 / metresPerPixel);
        pin.style.left = circle.style.left = x + 'px';
        pin.style.top = circle.style.top = y + 'px';
        circle.style.width = circle.style.height = diameter + 'px';
      }
      root.querySelector('[data-map="in"]').disabled = zoom === 18;
      root.querySelector('[data-map="out"]').disabled = zoom === 2;
    }

    function changeZoom(delta) {
      zoom = clamp(zoom + delta, 2, 18);
      render();
    }

    function move(dx, dy) {
      const position = project(centre, zoom);
      centre = unproject({x: position.x + dx, y: position.y + dy}, zoom);
      render();
    }

    root.addEventListener('click', event => {
      const action = event.target.closest('[data-map]')?.dataset.map;
      if (action === 'in' || action === 'out') changeZoom(action === 'in' ? 1 : -1);
      if (action === 'fit') {
        centre = point || global;
        zoom = point ? fitZoom(point.lat, radius) : 5;
        render();
      }

    });

    if (onPick) {
      root.parentElement.querySelector('[data-map="centre"]')?.addEventListener('click', () => onPick(centre));
      panel.addEventListener('pointerdown', event => {
        if (event.button !== 0) return;
        activeDrag = {id: event.pointerId, x: event.clientX, y: event.clientY, start: project(centre, zoom), moved: false};
        preventClick = false;
        panel.setPointerCapture(event.pointerId);
      });
      panel.addEventListener('pointermove', event => {
        const drag = activeDrag;
        if (drag?.id !== event.pointerId) return;
        const dx = event.clientX - drag.x;
        const dy = event.clientY - drag.y;
        if (!drag.moved && Math.hypot(dx, dy) < 5) return;
        drag.moved = preventClick = true;
        centre = unproject({x: drag.start.x - dx, y: drag.start.y - dy}, zoom);
        render();
      });
      panel.addEventListener('lostpointercapture', () => { activeDrag = undefined; });
      panel.addEventListener('click', event => {
        if (preventClick || !event.detail) return;
        const {left, top} = frame();
        const bounds = panel.getBoundingClientRect();
        onPick(unproject({x: left + event.clientX - bounds.left, y: top + event.clientY - bounds.top}, zoom));
      });
      panel.addEventListener('keydown', event => {
        const directions = {ArrowUp: [0, -60], ArrowDown: [0, 60], ArrowRight: [60, 0], ArrowLeft: [-60, 0]};
        if (event.key in directions) move(...directions[event.key]);
        else if (event.key === '+' || event.key === '=') changeZoom(1);
        else if (event.key === '-') changeZoom(-1);
        else if (event.key === 'Enter') onPick(centre);
        else return;
        event.preventDefault();
      });
    }

    const observer = new ResizeObserver(render);
    observer.observe(panel);
    render();
    return {
      setPoint(next, fit = false) {
        point = next;
        if (point && fit) {
          centre = point;
          zoom = fitZoom(point.lat, radius);
        }
        render();
      },
      view(next, nextZoom) { centre = next; zoom = nextZoom; render(); },
      setRadius(next) { radius = next; render(); },
      destroy() { observer.disconnect(); }
    };
  }

  return {mount};
})();
