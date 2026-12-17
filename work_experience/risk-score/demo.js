(() => {
  // One integer risk score per fictional signup. Ties enter review together.
  const fraud = [12, 28, 36, 46, 50, 57, 62, 69, 70, 74, 77, 79, 80, 83, 85, 89, 92, 94, 96, 99];
  const legitimate = [
    1, 2, 2, 3, 4, 4, 5, 5, 6, 7, 7, 8, 9, 10, 10, 11,
    11, 12, 12, 13, 13, 14, 14, 15, 16, 16, 17, 18, 18, 19, 19, 20,
    20, 21, 21, 22, 23, 24, 25, 26, 26, 27, 28, 29, 30, 30, 31, 32,
    33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 49,
    50, 51, 52, 54, 55, 56, 57, 59, 61, 63, 66, 68, 70, 75, 81, 90
  ];
  const el = id => document.getElementById('risk-' + id);
  const cutoff = el('cutoff');

  function showRate(id, count, total) {
    const percent = (100 * count / total) + '%';
    el(id).textContent = count + ' of ' + total + ' · ' + percent;
    el(id + '-bar').style.width = percent;
  }

  function update() {
    const threshold = Number(cutoff.value);
    const count = scores => scores.filter(score => score >= threshold).length;
    const flagged = count(fraud);
    const extra = count(legitimate);
    const missed = fraud.length - flagged;
    el('value').textContent = threshold;
    showRate('fraud', flagged, fraud.length);
    showRate('legitimate', extra, legitimate.length);
    showRate('total', flagged + extra, fraud.length + legitimate.length);
    el('summary').textContent =
      extra + ' legitimate ' + (extra === 1 ? 'signup faces' : 'signups face') +
      ' an extra check. ' + missed + ' fraudulent ' +
      (missed === 1 ? 'signup passes' : 'signups pass') + ' without review.';
  }
  cutoff.addEventListener('input', update);
  update();
  el('controls').hidden = false;
})();
