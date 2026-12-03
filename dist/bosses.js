export const BOSSES = {
  clicky: { name: 'CLICKY', hp: 42, waveLength: 9, damage: 3, cues: [
    'KEY 1: SNAKES CIRCLE FOUR TIMES', 'KEY 2: SQUARES WILL BURST',
    'KEY 3: DODGE THE VENOM FANGS', 'KEY 4: CLEAR THE MARKED HALF',
  ] },
  paperMan: { name: 'PAPER MAN', hp: 51, waveLength: 10, damage: 4, cues: [
    'RUN FROM THE PAPER BLAST', 'DUCK THE PLANE ON EVERY PASS',
    'SLIP BETWEEN THE PAPER KNIVES', 'DODGE THE TORN PAPER',
  ] },
};

const shot = (kind, x, y, warning, life, vx, vy, w, h) =>
  ({ kind, x, y, warning, life, vx, vy, w, h, age: 0 });
const aimedShot = (kind, x, y, target, warning, speed, size) => {
  const angle = Math.atan2(target.y - y, target.x - x);
  return shot(kind, x, y, warning, warning + 2.8, Math.cos(angle) * speed, Math.sin(angle) * speed, size, size);
};
const zone = (kind, x, y, warning, duration, w, h = w) =>
  ({ kind, x, y, warning, life: warning + duration, w, h, age: 0 });

export function bossWave(battle) {
  const { arena: a, player, wavesSpawned: key, turn, type } = battle;
  const reverse = turn % 2 === 0;
  const side = reverse ? a.x + a.w : a.x;
  const direction = reverse ? -1 : 1;
  const center = { x: a.x + a.w / 2, y: a.y + a.h / 2 };
  if (type === 'clicky') {
    if (key === 0) {
      return [0, 0.48].map(offset => ({
        ...zone('snake', center.x, center.y, .65, 8.25, 19, 13), offset, direction,
      }));
    }
    if (key === 1) {
      return Array.from({ length: 16 }, (_, i) => {
        const row = Math.floor(i / 4);
        const column = (i + turn + row) % 4;
        return zone('square', a.x + 48 + column * 101, a.y + 28 + (i % 3) * 62,
          .95 + row * 1.85 + (i % 4) * .13, .55, 76);
      });
    }
    if (key === 2) {
      return Array.from({ length: 10 }, (_, i) => {
        const top = (i + turn) % 2 === 0;
        return aimedShot('fang', a.x + 42 + ((i * 97 + turn * 53) % 320), top ? a.y : a.y + a.h,
          { x: player.x + (i % 3 - 1) * 124, y: top ? a.y + a.h : a.y }, .55 + i * .58, 166, 19);
      });
    }
    return Array.from({ length: 4 }, (_, i) => zone('laser',
      a.x + ((i + turn) % 2 ? .25 : .75) * a.w, center.y, .95 + i * 1.9, .8, a.w / 2, a.h));
  }
  if (key === 0) {
    return Array.from({ length: 5 }, (_, i) => {
      const x = a.x + 48 + ((turn * 91 + i * 143) % (a.w - 96));
      const y = i % 2 ? a.y + 46 : a.y + a.h - 46;
      return zone('blast', i === 0 ? player.x : x, i === 0 ? player.y : y, 1.35 + i * 1.75, .85, 112);
    });
  }
  if (key === 1) {
    // Each plane reverses at the edge and returns along the same straight lane.
    return [1, 2, 3, 1].map((lane, i) => ({
      ...shot('plane', side, a.y + ((lane + turn - 1) % 3 + 1) * a.h / 4,
        .8 + i * 1.05, 5.5 + i * 1.05, direction * 230, 0, 34, 18),
      side, direction,
    }));
  }
  if (key === 2) {
    return Array.from({ length: 25 }, (_, i) =>
      shot('knife', (Math.floor(i / 5) % 2 ? a.x + a.w - (side - a.x) : side),
        a.y + 18 + i % 5 * 36, .7 + Math.floor(i / 5) * 1.55 + i % 5 * .14,
        3.3 + Math.floor(i / 5) * 1.55 + i % 5 * .14,
        direction * (Math.floor(i / 5) % 2 ? -210 : 210), 0, 23, 12));
  }
  return Array.from({ length: 7 }, (_, i) => {
    const x = a.x + (i % 2 ? a.w : 0);
    const y = a.y + 30 + (i * 41 + turn * 14) % (a.h - 60);
    return aimedShot('scrap', x, y, i === 0 ? player : {
      x: a.x + a.w - (x - a.x), y: a.y + 25 + (i * 67) % (a.h - 50),
    }, .85 + i * 1.03, 117, 34);
  });
}

function snakePoint(a, h, offset = 0) {
  const w = a.w - 26, height = a.h - 26;
  const perimeter = 2 * (w + height);
  const lap = h.offset + offset + h.direction * Math.max(0, h.age - h.warning) / ((h.life - h.warning) / 4);
  const distance = ((lap % 1) + 1) % 1 * perimeter;
  const x = a.x + 13, y = a.y + 13;
  if (distance < w) return { x: x + distance, y };
  if (distance < w + height) return { x: x + w, y: y + distance - w };
  if (distance < 2 * w + height) return { x: x + 2 * w + height - distance, y: y + height };
  return { x, y: y + perimeter - distance };
}

function hazardPosition(a, h) {
  if (h.kind === 'snake') return snakePoint(a, h);
  const t = Math.max(0, h.age - h.warning);
  if (h.kind === 'plane') {
    const distance = t * Math.abs(h.vx) % (2 * a.w);
    return { x: h.side + h.direction * Math.min(distance, 2 * a.w - distance), y: h.y };
  }
  return { x: h.x + t * (h.vx ?? 0), y: h.y + t * (h.vy ?? 0) };
}

export function bossHazardHits(a, h, player) {
  if (h.age < h.warning || h.age >= h.life) return false;
  const p = hazardPosition(a, h);
  if (h.kind === 'blast') return Math.hypot(player.x - p.x, player.y - p.y) < h.w / 2 + 5;
  if (h.kind === 'snake') {
    return [p, snakePoint(a, h, -h.direction * .018), snakePoint(a, h, -h.direction * .036)]
      .some(segment => Math.abs(player.x - segment.x) < 16 && Math.abs(player.y - segment.y) < 13);
  }
  return Math.abs(player.x - p.x) < h.w / 2 + 5 && Math.abs(player.y - p.y) < h.h / 2 + 5;
}

function polygon(c, color, points) {
  c.fillStyle = color;
  c.beginPath();
  for (const [x, y] of points) c.lineTo(x, y);
  c.closePath();
  c.fill();
}

export function drawBossHazard(c, a, h) {
  const { x, y } = hazardPosition(a, h);
  const active = h.age >= h.warning;
  if (!active && h.warning - h.age > (h.kind === 'blast' ? 1.35 : .95)) return;

  c.save();
  if (h.kind === 'blast') {
    c.globalAlpha = active ? .78 : .25;
    c.fillStyle = active ? '#ff985e' : '#d66667';
    c.beginPath(); c.arc(x, y, h.w / 2, 0, Math.PI * 2); c.fill();
    c.globalAlpha = 1;
    c.strokeStyle = active ? '#ffdf95' : '#dc846b';
    c.stroke();
    if (!active && h.warning - h.age <= .22) {
      c.fillStyle = '#eee3c6'; c.fillRect(x - 11, y - 13, 22, 26);
      c.fillStyle = '#463a42';
      c.fillRect(x - 2, y - 7, 4, 3); c.fillRect(x - 7, y - 4, 14, 5);
      c.fillRect(x - 2, y + 1, 4, 5); c.fillRect(x - 5, y + 6, 10, 2);
    }
  } else if (h.kind === 'square' || h.kind === 'laser') {
    c.globalAlpha = active ? .85 : .23;
    c.fillStyle = active ? (h.kind === 'laser' ? '#f6df94' : '#ec8660') : '#d56469';
    c.fillRect(x - h.w / 2, y - h.h / 2, h.w, h.h);
    c.globalAlpha = 1;
    c.strokeStyle = active ? '#fff2bb' : '#b96469';
    c.strokeRect(x - h.w / 2, y - h.h / 2, h.w, h.h);
    if (active && h.kind === 'square') {
      c.fillStyle = '#ffdb8c'; c.fillRect(x - 9, y - 9, 18, 18);
    }
  } else if (h.kind === 'snake') {
    c.globalAlpha = active ? 1 : .45;
    for (let i = 2; i >= 0; i--) {
      const p = snakePoint(a, h, -h.direction * i * .018);
      c.fillStyle = i === 0 ? '#a4d078' : '#557448';
      c.fillRect(p.x - 10, p.y - 6, 20, 12);
      if (i === 0) {
        c.fillStyle = '#271e2c';
        c.fillRect(p.x - 5, p.y - 3, 3, 3); c.fillRect(p.x + 3, p.y - 3, 3, 3);
      }
    }
  } else {
    if (!active) {
      c.strokeStyle = '#925e66';
      c.beginPath(); c.moveTo(x, y);
      c.lineTo(h.kind === 'plane' ? x + h.direction * a.w : x + h.vx * .64, y + h.vy * .64);
      c.stroke();
    }
    c.translate(x, y);
    const angle = h.kind === 'plane' && (Math.max(0, h.age - h.warning) * Math.abs(h.vx) % (2 * a.w)) >= a.w
      ? Math.atan2(0, -h.vx) : Math.atan2(h.vy, h.vx);
    c.rotate(angle);
    c.globalAlpha = active ? 1 : .58;
    if (h.kind === 'fang') polygon(c, '#b0dc83', [[-9,-9], [10,0], [-9,9], [-5,0]]);
    if (h.kind === 'knife') polygon(c, '#f2dfa9', [[-12,-4], [1,-5], [12,0], [1,5], [-12,4]]);
    if (h.kind === 'plane') {
      polygon(c, '#fff1ce', [[-16,-9], [17,0], [-16,9], [-7,0]]);
      polygon(c, '#bcae96', [[-7,0], [17,0], [-16,9]]);
    }
    if (h.kind === 'scrap') {
      polygon(c, '#ede0bd', [[-15,-10], [-8,-16], [0,-12], [14,-15], [16,11], [8,15], [-2,11], [-16,15]]);
      c.fillStyle = '#655354'; c.fillRect(-9, -6, 5, 4); c.fillRect(5, -7, 5, 4);
    }
  }
  c.restore();
}
