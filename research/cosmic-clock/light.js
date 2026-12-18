(() => {
  const distance = document.querySelector('#distance');
  const ratio = document.querySelector('#ratio');
  const flux = document.querySelector('#flux');
  const bar = document.querySelector('#light-bar');
  function update() {
    const multiple = Number(distance.value);
    const percent = 100 / (multiple * multiple);
    ratio.textContent = multiple.toFixed(1) + '×';
    distance.setAttribute('aria-valuetext', multiple + ' times the reference distance');
    bar.style.width = percent + '%';
    flux.textContent = Number(percent.toFixed(1)) + '%';
  }
  distance.addEventListener('input', update);
  distance.parentElement.hidden = false;
  update();
})();
