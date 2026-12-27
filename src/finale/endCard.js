// The last sign of the game. The total time is inside an orbit, and each level is a part of it: longer if it took more time.
const COLORS = ['#74ecff', '#62b6ff', '#8a92ff', '#bb83ff', '#ff8fc7'];
const GAP = 1.4; // between two parts. The whole orbit is 100.
const SECONDS = 1.8; // that the orbit takes to close

export function fillEndCard(rows, total) {
  const orbit = document.querySelector('#orbit-parts');
  const list = document.querySelector('#level-times');
  document.querySelector('#total-time').textContent = total;
  orbit.replaceChildren();
  list.replaceChildren();
  const all = rows.reduce((sum, { seconds }) => sum + seconds, 0);
  const gap = rows.filter(({ seconds }) => seconds > 0).length > 1 ? GAP : 0;
  let start = 0;
  rows.forEach(({ name, time, seconds }, i) => {
    const row = document.createElement('li');
    row.style.setProperty('--color', COLORS[i]);
    row.classList.toggle('not-played', seconds === 0);
    row.append(name, Object.assign(document.createElement('span'), { textContent: time }));
    list.append(row);
    if (seconds === 0) return;

    const part = (seconds / all) * 100;
    const arc = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    // Here the length of the circle is 100, so the numbers are percentages.
    for (const [key, value] of Object.entries({ cx: 100, cy: 100, r: 88, pathLength: 100, stroke: COLORS[i] })) arc.setAttribute(key, value);
    arc.style.strokeDasharray = `${Math.max(0.5, part - gap)} 100`;
    arc.style.strokeDashoffset = -start - gap / 2;
    arc.style.animationDelay = `${0.5 + (start / 100) * SECONDS}s`;
    arc.style.animationDuration = `${(part / 100) * SECONDS}s`;
    orbit.append(arc);
    start += part;
  });
}
