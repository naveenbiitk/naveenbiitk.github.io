// Set this once the YouTube channel URL is final, e.g. 'https://www.youtube.com/@naveenbalaji'.
const CHANNEL_URL = 'https://www.youtube.com/channel/UCsQ-KJ6FEx-5hLe6-uKr7KQ';

const $ = id => document.getElementById(id);
const term = $('term'), search = $('search'), results = $('results'), onlyVideos = $('only-videos');
const buttons = [...document.querySelectorAll('[data-view]')];
const VALID = /^[A-Za-z0-9_-]{11}$/;
const hasVideo = r => VALID.test(r.youtubeId || '');
const hasRecap = r => VALID.test(r.recapId || '');
const termOrder = t => { const [s, y] = t.split(' '); return +y * 10 + ({ Spring: 1, Summer: 2, Fall: 3 }[s] || 0); };
const byNewest = (a, b) => termOrder(b.term) - termOrder(a.term) || (b.date || '9').localeCompare(a.date || '9');
let view = 'speakers';

recordings.sort(byNewest);
[...new Set(recordings.map(r => r.term))].sort((a, b) => termOrder(b) - termOrder(a)).forEach(t => term.append(new Option(t, t)));

// Live counts in the hero.
$('stat-terms').textContent = new Set(recordings.map(r => r.term)).size;
$('stat-speakers').textContent = new Set(recordings.filter(r => r.kind === 'guest').map(r => r.speaker)).size;
$('stat-videos').textContent = recordings.filter(hasVideo).length;
if (CHANNEL_URL) document.querySelectorAll('[data-channel]').forEach(a => { a.href = CHANNEL_URL + (a.hasAttribute("data-subscribe") ? "?sub_confirmation=1" : ""); a.hidden = false; });
else document.querySelectorAll('[data-channel-box]').forEach(b => b.hidden = true);

function node(tag, text, cls) { const n = document.createElement(tag); if (text) n.textContent = text; if (cls) n.className = cls; return n; }
function formatDate(d) { return d ? new Date(d + 'T12:00:00').toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : ''; }

function player(id, label, r) {
  // Click-to-load: show the thumbnail first, load YouTube only when the visitor asks.
  const btn = node('button', '', 'thumb');
  btn.type = 'button';
  btn.setAttribute('aria-label', `${label}: ${r.title} by ${r.speaker}`);
  const img = document.createElement('img');
  img.onerror = () => img.remove(); img.src = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`; img.alt = ''; img.loading = 'lazy'; img.width = 480; img.height = 360;
  btn.append(img, node('span', '▶', 'thumb-play'), node('span', label, 'thumb-label'));
  btn.addEventListener('click', () => {
    const frame = document.createElement('iframe');
    frame.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1`;
    frame.title = `${label}: ${r.title} by ${r.speaker}`;
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; frame.allowFullscreen = true;
    frame.referrerPolicy = 'strict-origin-when-cross-origin'; frame.className = 'video-frame';
    btn.replaceWith(frame);
  });
  return btn;
}

function session(r, showSpeaker = false) {
  const el = node('article', '', 'session'); el.id = `session-${r.id}`;
  const body = node('div', '', 'session-body');
  const meta = [r.titleStatus === 'Talk topic' ? 'Topic' : r.titleStatus, formatDate(r.date), r.term, `${r.minutes} min`].filter(Boolean).join(' · ');
  body.append(node('div', meta, 'caption'), node('h3', r.title));
  if (showSpeaker) body.append(node('p', r.speaker, 'speaker-name'));
  if (r.role) body.append(node('p', `${r.role} (at time of talk)`, 'caption'));
  if (r.summary) body.append(node('p', r.summary));
  const actions = node('div', '', 'actions');
  if (hasRecap(r)) { const a = node('a', 'Watch 5-min recap', 'button'); a.href = `https://www.youtube.com/watch?v=${r.recapId}`; a.target = '_blank'; a.rel = 'noopener'; actions.append(a); }
  if (hasVideo(r)) { const a = node('a', 'Watch full seminar on YouTube', hasRecap(r) ? 'button ghost' : 'button'); a.href = `https://www.youtube.com/watch?v=${r.youtubeId}`; a.target = '_blank'; a.rel = 'noopener'; actions.append(a); }
  else actions.append(node('span', 'Video coming soon', 'pill'));
  const share = node('a', 'Copy link', 'share'); share.href = `#session-${r.id}`;
  share.addEventListener('click', e => { e.preventDefault(); const url = location.href.split('#')[0] + `#session-${r.id}`; history.replaceState(null, '', `#session-${r.id}`); navigator.clipboard?.writeText(url).then(() => { share.textContent = 'Link copied'; setTimeout(() => share.textContent = 'Copy link', 1500); }); });
  actions.append(share);
  body.append(actions);
  el.append(body);
  const vid = hasRecap(r) ? r.recapId : r.youtubeId;
  if (vid) el.append(player(vid, hasRecap(r) ? 'Recap' : 'Full seminar', r));
  else el.classList.add('no-video');
  return el;
}

function render() {
  const q = search.value.trim().toLowerCase();
  const filtered = recordings.filter(r => (!term.value || r.term === term.value) && (!onlyVideos.checked || hasVideo(r)) &&
    `${r.speaker} ${r.title} ${r.date} ${r.term} ${r.summary || ''} ${r.role || ''}`.toLowerCase().includes(q));
  results.replaceChildren();
  if (view === 'speakers') {
    const groups = new Map();
    filtered.filter(r => r.kind === 'guest').forEach(r => { if (!groups.has(r.speaker)) groups.set(r.speaker, []); groups.get(r.speaker).push(r); });
    [...groups].sort((a, b) => a[0].localeCompare(b[0])).forEach(([name, items]) => {
      const d = node('details', '', 'speaker-entry'); d.dataset.ids = items.map(r => r.id).join(' ');
      const s = node('summary', '');
      s.append(node('span', name, 'speaker-label'));
      const n = items.filter(hasVideo).length;
      s.append(node('span', `${items.length} session${items.length === 1 ? '' : 's'}${n ? ` · ${n} video${n === 1 ? '' : 's'}` : ''}`, 'session-count'));
      d.append(s, node('p', [...new Set(items.map(r => r.title))].join(' · '), 'speaker-topics'));
      if (q) d.open = true;
      items.forEach(r => d.append(session(r)));
      results.append(d);
    });
    $('count').textContent = `${groups.size} speaker${groups.size === 1 ? '' : 's'}. Open a name to see their talks.`;
  } else {
    const items = filtered.filter(r => view === 'videos' || r.kind === 'course');
    items.forEach(r => results.append(session(r, true)));
    $('count').textContent = `${items.length} ${view === 'course' ? 'workshops and course sessions' : 'sessions'}, newest first`;
  }
  if (!results.childElementCount) results.append(node('p', 'No matches. Try another name, topic, or semester.'));
  buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === view)));
}

function setView(v) { view = v; render(); }
buttons.forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));
search.addEventListener('input', render); term.addEventListener('change', render); onlyVideos.addEventListener('change', render);
document.querySelectorAll('[data-archive-view]').forEach(a => a.addEventListener('click', () => { search.value = ''; term.value = ''; setView(a.dataset.archiveView); }));

// Deep links: #session-17 opens the right speaker and scrolls to the talk.
function openFromHash() {
  const m = location.hash.match(/^#session-(\w+)$/); if (!m) return;
  const r = recordings.find(x => x.id === m[1]); if (!r) return;
  search.value = ''; term.value = ''; onlyVideos.checked = false;
  setView(r.kind === 'guest' ? 'speakers' : 'course');
  const target = $(`session-${r.id}`); if (!target) return;
  const d = target.closest('details'); if (d) d.open = true;
  target.classList.add('highlight'); target.scrollIntoView({ block: 'start' });
}
window.addEventListener('hashchange', openFromHash);
render(); openFromHash();
