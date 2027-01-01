// Use local calendar keys for recording and UTC arithmetic for date-only values.
const dayAfter = (key, delta) =>
  new Date(Date.parse(key) + delta * 86400000).toISOString().slice(0, 10);

function activityByDate(data, labels) {
  const days = new Map();
  function add(day, label) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return;
    if (!days.has(day)) days.set(day, []);
    days.get(day).push(label);
  }
  for (const [day, flags] of Object.entries(data.daily)) {
    labels.forEach((label, i) => { if (flags?.[i]) add(day, label); });
  }
  for (const [day, note] of Object.entries(data.notes)) {
    if (typeof note === 'string' && note.trim()) add(day, 'Journal reflection');
  }
  for (const [id, item] of Object.entries(data.completed)) {
    if (data.checks[id] && typeof item?.label === 'string') add(item.date, item.label);
  }
  return days;
}

function activityStats(days, now, year) {
  let current = 0, best = 0, run = 0, previous, active = 0, total = 0;
  for (const key of [...days.keys()].sort()) {
    if (key > now || !Number.isFinite(Date.parse(key))) continue;
    run = previous && dayAfter(previous, 1) === key ? run + 1 : 1;
    previous = key;
    if (key.startsWith(year + '-')) {
      active++;
      total += days.get(key).length;
      best = Math.max(best, Math.min(run, 1 + (Date.parse(key) - Date.parse(year+'-01-01')) / 86400000));
    }
  }
  if (previous === now || previous === dayAfter(now, -1)) current = run;
  return {current, best, active, total};
}

let selectedDay;
function drawActivity(day) {
  const days = activityByDate(state, habits);
  const year = day.slice(0, 4);
  const {current, best, active, total} = activityStats(days, today, year);
  const count = days.get(today)?.length || 0;
  const chip = $('activityChip');
  chip.classList.toggle('active', count > 0);
  chip.textContent = 'Today · ' + count + ' completed';
  const first = year + '-01-01';
  const start = (new Date(first).getUTCDay()+6)%7;
  const length = (Date.parse(year+'-12-31') - Date.parse(first))/86400000 + 1;
  const cols = Math.ceil((start+length)/7);
  let cells = '', headings = '';
  for (let i=0; i<length; i++) {
    const key = dayAfter(first, i);
    const n = days.get(key)?.length || 0;
    const col = 1 + Math.floor((start+i)/7);
    if (key.endsWith('-01')) {
      const name = new Date(key).toLocaleDateString('en',{month:'short',timeZone:'UTC'});
      headings += `<span style="grid-column:${col} / span 3;grid-row:1">${name}</span>`;
    }
    const title = key+' · '+n+' completed';
    cells += `<button class="square" data-key="${key}" data-level="${Math.min(n,4)}"
      style="grid-column:${col};grid-row:${2+(start+i)%7}" title="${title}" aria-label="${title}"
      aria-pressed="${key===day}" ${key===today?'aria-current="date"':''}></button>`;
  }
  const labels = ['Mon','','Wed','','Fri','','Sun'].map(s=>'<span>'+s+'</span>').join('');
  const years = [...new Set(['2027',today.slice(0,4),...[...days.keys()].map(k=>k.slice(0,4))])].sort();
  $('activity').innerHTML = `
    <div class="activityTop"><h2>Activity</h2><select aria-label="Activity year" id="yearChoice">
    ${years.map(y=>`<option ${year===y?'selected':''}>${y}</option>`).join('')}</select></div>
    <div class="numbers"><span><b>${active}</b> active days</span><span><b>${total}</b> completed</span>
    <span><b>${current}</b> current streak</span><span><b>${best}</b> best this year</span></div>
    <div class="calendar"><div class="weekdays">${labels}</div><div class="viewport">
    <div class="squares" style="--weeks:${cols}">${headings}${cells}</div></div></div>
    <div class="activityTop"><button id="jumpToday">Today</button><div class="legend">Less
    ${[0,1,2,3,4].map(n=>`<i data-level="${n}"></i>`).join('')} More</div></div>
    <div id="dayInfo" aria-live="polite"></div>`;
  const viewport = document.querySelector('.viewport');
  function inspect(key, center) {
    selectedDay = key;
    const button = viewport.querySelector('[data-key="'+key+'"]');
    viewport.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed','false');
    button.setAttribute('aria-pressed','true');
    if (center) viewport.scrollLeft = button.offsetLeft - viewport.clientWidth/2;
    const list = days.get(key)||[];
    const label = new Date(key).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
    $('dayInfo').innerHTML = `<strong>${label} · ${list.length} completed</strong> ` +
      (list.length ? list.map(item=>'<span>'+esc(item)+'</span>').join('') :
       key===today?'Check off a task to turn today green.':'No recorded activity.');
  }
  viewport.onclick = e => {if(e.target.dataset.key) inspect(e.target.dataset.key,false)};
  $('jumpToday').onclick = () => drawActivity(today);
  $('yearChoice').onchange = e => drawActivity(e.target.value===today.slice(0,4)?today:e.target.value+'-01-01');
  inspect(day,true);
}
if (typeof module !== 'undefined') module.exports={activityByDate,activityStats};
