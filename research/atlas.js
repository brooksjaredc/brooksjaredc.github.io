(() => {
  const papers = [...document.querySelectorAll('[data-paper]')];
  const atlas = document.querySelector('.atlas');
  const spotlight = atlas.querySelector('.spotlight');
  const reader = document.querySelector('#reader');
  const viewport = reader.querySelector('.viewport');
  const image = viewport.querySelector('img');
  const levels = [1, 1.5, 2, 3, 4, 6];
  let selected = 0, position = 0, zoom = 0;
  // A null manuscript means the reader is browsing figures across papers.
  let manuscript = null;

  function revealPaper() {
    const paper = document.getElementById(location.hash.slice(1));
    if (papers.includes(paper)) paper.open = true;
  }
  window.addEventListener('hashchange', revealPaper);
  revealPaper();

  function thumbnails(container, paper = null) {
    const strip = container.querySelector('.strip');
    const count = paper ? Number(paper.dataset.pages) : papers.length;
    strip.replaceChildren();
    for (let i = 0; i < count; i++) {
      const button = document.createElement('button');
      button.type = 'button';
      const img = new Image();
      img.alt = '';
      img.src = paper ? 'papers/' + paper.dataset.paper + '/page' + (i+1) + '.jpg'
                      : 'figures/' + papers[i].dataset.paper + '-thumb.png';
      button.append(img);
      button.setAttribute('aria-label', paper ? 'Page ' + (i+1) : papers[i].dataset.title);
      if (paper) {
        const number = document.createElement('span');
        number.textContent = i+1;
        button.append(number);
      }
      button.addEventListener('click', () => container === atlas ? select(i) : display(i));
      strip.append(button);
    }
  }

  function indicate(container, index) {
    const strip = container.querySelector('.strip');
    const buttons = [...strip.children];
    container.querySelector('.counter').textContent = (index+1) + ' / ' + buttons.length;
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', i === index));
    const item = buttons[index].getBoundingClientRect();
    const bounds = strip.getBoundingClientRect();
    if (item.left < bounds.left || item.right > bounds.right) {
      strip.scrollLeft += item.left - bounds.left + (item.width - bounds.width)/2;
    }
  }

  function select(index) {
    selected = (index + papers.length) % papers.length;
    const paper = papers[selected];
    const plot = paper.querySelector('.plot').cloneNode(true);
    const caption = plot.querySelector('figcaption');
    const heading = document.createElement('h3');
    heading.textContent = paper.dataset.title;
    caption.prepend(heading);
    const link = document.createElement('a');
    link.href = '#' + paper.id;
    link.textContent = 'View publication ↓';
    link.className = 'more';
    link.addEventListener('click', () => { paper.open = true; });
    caption.append(link);
    plot.querySelector('img').loading = 'eager';
    spotlight.replaceChildren(plot);
    indicate(atlas, selected);
  }

  function setZoom(value) {
    const x = (viewport.scrollLeft + viewport.clientWidth/2) / Math.max(viewport.scrollWidth, 1);
    const y = (viewport.scrollTop + viewport.clientHeight/2) / Math.max(viewport.scrollHeight, 1);
    zoom = Math.max(0, Math.min(value, levels.length-1));
    viewport.classList.toggle('zoomed', zoom > 0);
    image.style.width = '';
    if (zoom && image.naturalWidth) {
      const fit = Math.min(viewport.clientWidth, viewport.clientHeight * image.naturalWidth / image.naturalHeight);
      image.style.width = fit * levels[zoom] + 'px';
    }
    viewport.scrollLeft = x * viewport.scrollWidth - viewport.clientWidth/2;
    viewport.scrollTop = y * viewport.scrollHeight - viewport.clientHeight/2;
    reader.querySelector('[data-zoom="-1"]').disabled = !zoom;
    reader.querySelector('[data-zoom="1"]').disabled = zoom === levels.length-1;
    reader.querySelector('[data-zoom="0"]').textContent = zoom ? levels[zoom] + '×' : 'Fit';
  }

  function display(index) {
    const count = manuscript ? Number(manuscript.dataset.pages) : papers.length;
    position = (index + count) % count;
    const paper = manuscript || papers[position];
    const plot = paper.querySelector('.plot img');
    const page = manuscript ? position+1 : paper.dataset.page;
    reader.querySelector('h2').textContent = paper.dataset.title;
    reader.querySelector('.pdf-link').href = paper.querySelector('.credit').href.split('#')[0] + '#page=' + page;
    image.alt = manuscript ? paper.querySelector('.citation').textContent + ', page ' + page : plot.alt;
    viewport.setAttribute('aria-busy', 'true');
    image.src = manuscript ? 'papers/' + paper.dataset.paper + '/read' + page + '.webp' : plot.src;
    setZoom(0);
    indicate(reader, position);
  }

  function openViewer(paper, index) {
    manuscript = paper;
    reader.showModal();
    thumbnails(reader, paper);
    display(index);
  }

  document.querySelectorAll('.plot .browse').forEach(button => { button.hidden = false; });
  document.querySelector('.story').addEventListener('click', event => {
    const control = event.target.closest('.expand,.browse');
    if (!control || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    const paper = control.closest('[data-paper]') || papers[selected];
    if (control.matches('.browse')) openViewer(paper, Number(paper.dataset.page)-1);
    else openViewer(null, papers.indexOf(paper));
  });
  reader.querySelector('.close').addEventListener('click', () => reader.close());
  reader.querySelectorAll('[data-zoom]').forEach(button => {
    const delta = Number(button.dataset.zoom);
    button.addEventListener('click', () => setZoom(delta ? zoom + delta : 0));
  });
  image.addEventListener('load', () => {
    viewport.removeAttribute('aria-busy');
    setZoom(zoom);
  });
  image.addEventListener('error', () => {
    viewport.removeAttribute('aria-busy');
    image.alt = 'Preview unavailable. Use Open PDF to read the original.';
  });
  window.addEventListener('resize', () => { if (reader.open) setZoom(zoom); });

  function controls(container, surface, step) {
    container.querySelectorAll('[data-step]').forEach(button =>
      button.addEventListener('click', () => step(Number(button.dataset.step))));
    container.addEventListener('keydown', event => {
      if (event.altKey || event.metaKey || event.ctrlKey) return;
      if (container === reader && zoom && event.target === viewport) return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        step(event.key === 'ArrowLeft' ? -1 : 1);
        if (event.target.closest('.strip')) {
          container.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
        }
      }
    });
    let start;
    surface.addEventListener('touchstart', event => {
      start = event.touches.length === 1 ? event.touches[0] : null;
    }, {passive:true});
    surface.addEventListener('touchend', event => {
      if (!start || (container === reader && zoom)) return;
      const end = event.changedTouches[0];
      const dx = end.clientX - start.clientX;
      if (Math.abs(dx) > 50 && Math.abs(dx) > 2*Math.abs(end.clientY - start.clientY)) step(dx < 0 ? 1 : -1);
      start = null;
    }, {passive:true});
  }
  controls(atlas, spotlight, delta => select(selected + delta));
  controls(reader, viewport, delta => display(position + delta));

  // Touch users pan with native scrolling. Provide grab-to-pan for mouse users.
  viewport.addEventListener('pointerdown', event => {
    if (zoom && event.pointerType === 'mouse') viewport.setPointerCapture(event.pointerId);
  });
  viewport.addEventListener('pointermove', event => {
    if (event.pointerType === 'mouse' && viewport.hasPointerCapture(event.pointerId)) {
      viewport.scrollBy(-event.movementX, -event.movementY);
    }
  });
  atlas.hidden = false;
  thumbnails(atlas);
  select(0);
})();
