(() => {
  'use strict';
  const root = document.documentElement;
  const select = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));

  function save(key, value) {
    root.dataset[key] = value;
    try { localStorage.setItem('cl-' + key, value); } catch {}
  }

  const theme = select('#theme');
  theme.value = root.dataset.theme || 'system';
  theme.addEventListener('change', () => save('theme', theme.value));

  const motion = select('#motion');
  const plane = select('.plane');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let motionSetting = root.dataset.motion || 'auto';
  let flight;
  function applyMotion() {
    motion.checked = motionSetting === 'auto' ? !reduceMotion.matches : motionSetting === 'on';
    root.dataset.motion = motion.checked ? 'on' : 'off';
    plane.disabled = !motion.checked;
    if (plane.disabled) flight?.cancel();
  }
  motion.addEventListener('change', () => {
    motionSetting = motion.checked ? 'on' : 'off';
    save('motion', motionSetting);
    applyMotion();
  });
  reduceMotion.addEventListener('change', applyMotion);
  applyMotion();
  select('.settings').hidden = false;

  plane.addEventListener('click', () => {
    flight?.cancel();
    flight = plane.animate([
      { transform: 'translate(0,0) rotate(-4deg)' },
      { transform: 'translate(180%,-120%) rotate(-25deg)', opacity: 1, offset: .32 },
      { transform: 'translate(260%,-150%)', opacity: 0, offset: .45 },
      { transform: 'translate(-300%,130%)', opacity: 0, offset: .46 },
      { transform: 'translate(-170%,45%) rotate(-18deg)', opacity: 1, offset: .7 },
      { transform: 'translate(0,0) rotate(-4deg)' }
    ], { duration: 1700, easing: 'ease-in-out' });
  });

  const more = select('.more');
  const earlier = all('.timeline li').slice(3);
  function showEarlier(open) {
    earlier.forEach(item => item.hidden = !open);
    more.setAttribute('aria-expanded', String(open));
    more.querySelector('span').textContent = open ? more.dataset.less : more.dataset.more;
  }
  if (earlier.length) {
    more.hidden = false;
    showEarlier(false);
    more.addEventListener('click', () => showEarlier(more.getAttribute('aria-expanded') !== 'true'));
  }

  const form = select('form[role=search]');
  const query = select('#query');
  const category = select('#category');
  const posts = all('.entry').map(element => ({
    element,
    text: (element.dataset.keys + ' ' + element.textContent).toLowerCase()
  }));
  function filterPosts() {
    const terms = query.value.trim().toLowerCase().split(/\s+/);
    let visible = 0;
    for (const { element, text } of posts) {
      const matches = !category.value || element.dataset.category === category.value;
      element.hidden = !matches || !terms.every(term => text.includes(term));
      if (!element.hidden) visible++;
    }
    select('.empty').hidden = visible > 0;
  }
  form.hidden = false;
  form.addEventListener('submit', event => event.preventDefault());
  form.addEventListener('input', filterPosts);
  form.addEventListener('reset', () => requestAnimationFrame(filterPosts));
  window.addEventListener('pageshow', filterPosts);
  // A link to the notes section should also work after a restrictive search.
  for (const link of all('a[href="#notes"]')) link.addEventListener('click', () => form.reset());

  const dialog = select('dialog');
  for (const link of all('.figure')) {
    link.addEventListener('click', event => {
      if (!dialog.showModal || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      select('#caption').textContent = link.title;
      const image = new Image();
      image.src = link.href;
      image.alt = link.title;
      const original = dialog.querySelector('.full-figure');
      original.href = link.href;
      original.replaceChildren(image);
      dialog.querySelector('.text-link').href = link.dataset.pdf;
      dialog.querySelector('.text-link span').textContent = link.dataset.source + ' · PDF';
      dialog.showModal();
    });
  }
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });

  const nav = select('nav');
  const links = all('nav a[href^="#"]');
  const sections = links.map(link => select(link.hash));
  const progress = select('.progress');
  const languages = all('.languages a');
  let current = -1;
  function markSection() {
    const maxScroll = root.scrollHeight - innerHeight;
    const ratio = maxScroll > 0 ? Math.max(0, Math.min(1, scrollY / maxScroll)) : 0;
    progress.style.transform = 'scaleX(' + ratio + ')';
    let index = 0;
    sections.forEach((section, position) => {
      if (section.getBoundingClientRect().top <= innerHeight * .25 || ratio >= .999) index = position;
    });
    if (index === current) return;
    current = index;
    links.forEach(link => link.removeAttribute('aria-current'));
    links[index].setAttribute('aria-current', 'location');
    languages.forEach(link => link.hash = index ? links[index].hash : '');
    if (nav.scrollWidth > nav.clientWidth) {
      const link = links[index];
      nav.scrollLeft = link.offsetLeft + (link.offsetWidth - nav.clientWidth) / 2;
    }
  }
  markSection();
  window.addEventListener('scroll', markSection, { passive: true });
  window.addEventListener('resize', markSection);
  new ResizeObserver(markSection).observe(select('main'));
})();
