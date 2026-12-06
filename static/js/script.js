(() => {
  'use strict';

  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const state = { method: 'golden', objective: 'min', result: null, index: 0, timer: null, lastExample: { golden: -1, secant: -1 } };
  const colors = { primary: '#6366F1', accent: '#818CF8', amber: '#F59E0B', grid: '#E8E8EE', ink: '#1D1D1F' };
  const examples = {
    golden: [
      { function: '(x - 2.4)^2 + 1.2', lower: '0', upper: '5', objective: 'min' },
      { function: 'x^2 + 4*x + 7', lower: '-6', upper: '2', objective: 'min' },
      { function: '-2*(x - 1.5)^2 + 8', lower: '-2', upper: '5', objective: 'max' },
      { function: '(x + 1)^4 + 0.5', lower: '-3', upper: '2', objective: 'min' },
      { function: '5 - (x + 2)^2', lower: '-5', upper: '1', objective: 'max' }
    ],
    secant: [
      { function: 'x^4 - 3*x^2 + 2', x0: '0.5', x1: '2' },
      { function: '(x - 3)^2 + 2', x0: '0', x1: '5' },
      { function: 'x^3 - 6*x^2 + 9*x + 1', x0: '0', x1: '2' },
      { function: 'x^4 + 2*x^2 - 8*x', x0: '0', x1: '2' },
      { function: '-x^2 + 4*x + 1', x0: '0', x1: '4' }
    ]
  };

  const els = {
    form: $('#solverForm'), function: $('#functionInput'), golden: $('#goldenFields'), secant: $('#secantFields'),
    lower: $('#lower'), upper: $('#upper'), x0: $('#x0'), x1: $('#x1'), tolerance: $('#tolerance'),
    max: $('#maxIterations'), alert: $('#alert'), solve: $('#solveBtn'), formula: $('#formula'), plot: $('#plot'),
    prev: $('#prevBtn'), next: $('#nextBtn'), play: $('#playBtn'), range: $('#iterationRange'),
    iterationLabel: $('#iterationLabel'), tableHead: $('#tableHead'), tableBody: $('#tableBody'), steps: $('#steps'),
    solutionLabel: $('#solutionLabel'), solution: $('#solutionValue'), value: $('#functionValue'),
    error: $('#errorValue'), iterations: $('#iterationsValue'), detailLabel: $('#detailLabel'), detail: $('#detailValue')
  };

  const fmt = (n, digits = 7) => {
    if (n === null || n === undefined || !Number.isFinite(Number(n))) return '—';
    const value = Number(n);
    if (value === 0) return '0';
    if (Math.abs(value) >= 1e6 || Math.abs(value) < 1e-5) return value.toExponential(4);
    return Number(value.toPrecision(digits)).toString();
  };
  const esc = (value) => String(value).replace(/[&<>'"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[c]));

  function showError(message) {
    els.alert.textContent = message;
    els.alert.hidden = false;
  }
  function clearError() { els.alert.hidden = true; els.alert.textContent = ''; }

  function setMethod(method) {
    stopPlaying();
    state.method = method;
    state.result = null;
    $$('.tab').forEach(tab => tab.classList.toggle('active', tab.dataset.method === method));
    els.golden.hidden = method !== 'golden';
    els.secant.hidden = method !== 'secant';
    els.solutionLabel.textContent = method === 'golden' ? 'Optimal x' : 'Stationary x';
    loadExample();
  }

  function loadExample() {
    clearError();
    const choices = examples[state.method];
    let exampleIndex;
    do exampleIndex = Math.floor(Math.random() * choices.length);
    while (choices.length > 1 && exampleIndex === state.lastExample[state.method]);
    state.lastExample[state.method] = exampleIndex;
    const example = choices[exampleIndex];

    if (state.method === 'golden') {
      els.function.value = example.function; els.lower.value = example.lower; els.upper.value = example.upper;
      els.tolerance.value = '0.001'; els.max.value = '100'; state.objective = example.objective;
      $$('.segment button').forEach(b => b.classList.toggle('active', b.dataset.objective === example.objective));
    } else {
      els.function.value = example.function; els.x0.value = example.x0; els.x1.value = example.x1;
      els.tolerance.value = '0.000001'; els.max.value = '100';
    }
    els.formula.textContent = `f(x) = ${example.function}`;
    resetOutput();
    drawPlaceholder();
  }

  function resetOutput() {
    stopPlaying(); state.result = null; state.index = 0;
    [els.solution, els.value, els.error, els.iterations, els.detail].forEach(el => el.textContent = '—');
    els.detailLabel.textContent = state.method === 'golden' ? 'Final interval' : 'Classification';
    els.tableHead.innerHTML = '';
    els.tableBody.innerHTML = '<tr><td class="empty">No iterations yet.</td></tr>';
    els.steps.innerHTML = '<p class="empty">Solve a problem to see its mathematical steps.</p>';
    els.iterationLabel.textContent = 'Solve to view iterations';
    els.range.min = 0; els.range.max = 0; els.range.value = 0; els.range.disabled = true;
    [els.prev, els.next, els.play].forEach(el => el.disabled = true);
  }

  function requestPayload() {
    const common = { method: state.method, function: els.function.value, tolerance: els.tolerance.value, max_iterations: els.max.value };
    return state.method === 'golden'
      ? { ...common, lower: els.lower.value, upper: els.upper.value, objective: state.objective }
      : { ...common, x0: els.x0.value, x1: els.x1.value };
  }

  async function solve(event) {
    event.preventDefault(); clearError(); stopPlaying();
    els.solve.disabled = true;
    els.solve.querySelector('span').textContent = 'Solving…';
    try {
      const response = await fetch('/api/solve', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(requestPayload()) });
      const data = await response.json().catch(() => ({ success: false, message: 'The server returned an invalid response.' }));
      if (!response.ok || !data.success) {
        showError(data.message || 'The method did not converge.');
        resetOutput();
        return;
      }
      state.result = data; state.index = data.iterations.length - 1;
      render(true);
    } catch (_) {
      showError('Could not reach the solver. Make sure the Flask server is running.'); resetOutput();
    } finally {
      els.solve.disabled = false; els.solve.querySelector('span').textContent = 'Solve';
    }
  }

  function render(showResults = true) {
    const result = state.result;
    if (!result || !result.iterations?.length) return;
    const count = result.iterations.length;
    state.index = Math.max(0, Math.min(state.index, count - 1));
    els.range.disabled = false; els.range.min = 0; els.range.max = count - 1; els.range.value = state.index;
    els.prev.disabled = state.index === 0; els.next.disabled = state.index === count - 1; els.play.disabled = count < 2;
    els.iterationLabel.textContent = `Iteration ${state.index + 1} of ${count}`;
    els.formula.textContent = `f(x) = ${els.function.value}`;
    if (window.MathJax?.typesetPromise) MathJax.typesetPromise([els.steps]).catch(() => {});
    if (showResults && result.success) renderResults(result);
    renderTable(result); renderSteps(result); drawPlot(result);
  }

  function renderResults(result) {
    els.solution.textContent = fmt(result.optimal_x);
    els.value.textContent = fmt(result.function_value);
    els.error.textContent = fmt(result.error);
    els.iterations.textContent = result.total_iterations;
    els.detailLabel.textContent = result.method === 'golden' ? 'Final interval' : 'Classification';
    els.detail.textContent = result.method === 'golden'
      ? `[${fmt(result.final_interval[0], 6)}, ${fmt(result.final_interval[1], 6)}]`
      : result.classification.charAt(0).toUpperCase() + result.classification.slice(1);
  }

  function renderTable(result) {
    const golden = result.method === 'golden' || state.method === 'golden';
    const headers = golden ? ['n', 'a', 'b', 'x₁', 'x₂', 'f(x₁)', 'f(x₂)', 'width'] : ['n', 'xᵢ₋₁', 'xᵢ', "f′(xᵢ₋₁)", "f′(xᵢ)", 'xᵢ₊₁', 'error'];
    els.tableHead.innerHTML = `<tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr>`;
    els.tableBody.innerHTML = result.iterations.map((row, i) => {
      const cells = golden
        ? [row.iteration, row.a, row.b, row.x1, row.x2, row.fx1, row.fx2, row.width]
        : [row.iteration, row.x_prev, row.x_curr, row.g_prev, row.g_curr, row.x_next, row.error];
      return `<tr data-index="${i}" class="${i === state.index ? 'selected' : ''}">${cells.map((v, j) => `<td>${j ? fmt(v, 6) : v}</td>`).join('')}</tr>`;
    }).join('');
    els.tableBody.querySelector('.selected')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function renderSteps(result) {
    const row = result.iterations[state.index];
    let steps;
    if (state.method === 'golden') {
      const goal = result.objective === 'max' ? 'larger' : 'smaller';
      steps = [
        ['Place the interior points', `Using r=(√5−1)/2, x₁=${fmt(row.x1)} and x₂=${fmt(row.x2)} inside [${fmt(row.a)}, ${fmt(row.b)}].`],
        ['Evaluate the objective', `f(x₁)=${fmt(row.fx1)} and f(x₂)=${fmt(row.fx2)}. For ${result.objective === 'max' ? 'maximization' : 'minimization'}, the ${goal} value guides the reduction.`],
        ['Reduce the bracket', `Keep the ${row.decision} subinterval [${fmt(row.next_a)}, ${fmt(row.next_b)}]; its width is ${fmt(row.next_b - row.next_a)}.`],
        ['Check convergence', `${fmt(row.next_b - row.next_a)} ${row.next_b - row.next_a <= Number(els.tolerance.value) ? '≤' : '>'} ${esc(els.tolerance.value)}. ${row.next_b - row.next_a <= Number(els.tolerance.value) ? 'The tolerance is satisfied.' : 'Continue to the next iteration.'}`]
      ];
    } else {
      const denominator = row.g_curr - row.g_prev;
      steps = [
        ['Differentiate the objective', `\\(f'(x)=${result.derivative_latex}\\). The stationary point solves \\(f'(x)=0\\).`],
        ['Evaluate two approximations', `f′(${fmt(row.x_prev)})=${fmt(row.g_prev)} and f′(${fmt(row.x_curr)})=${fmt(row.g_curr)}.`],
        ['Apply the secant update', `xᵢ₊₁ = xᵢ − f′(xᵢ)(xᵢ−xᵢ₋₁)/(f′(xᵢ)−f′(xᵢ₋₁)) = ${fmt(row.x_next)}. The slope denominator is ${fmt(denominator)}.`],
        ['Check convergence', `|xᵢ₊₁−xᵢ|=${fmt(row.error)} and |f′(xᵢ₊₁)|=${fmt(Math.abs(row.g_next))}.${result.success && state.index === result.iterations.length - 1 ? ` Classification: <span class="classification">${esc(result.classification)}</span>.` : ''}`]
      ];
    }
    els.steps.innerHTML = steps.map((step, i) => `<div class="step"><span class="step-number">${i + 1}</span><div><strong>${step[0]}</strong><p>${step[1]}</p></div></div>`).join('');
    if (window.MathJax?.typesetPromise) MathJax.typesetPromise([els.steps]).catch(() => {});
  }

  function drawPlot(result) {
    const row = result.iterations[state.index];
    let minX, maxX;
    if (state.method === 'golden') { const pad = (row.b - row.a) * .12; minX = Number(els.lower.value) - pad; maxX = Number(els.upper.value) + pad; }
    else { const all = result.iterations.flatMap(r => [r.x_prev, r.x_curr, r.x_next]); minX = Math.min(...all); maxX = Math.max(...all); const pad = Math.max((maxX - minX) * .3, 1); minX -= pad; maxX += pad; }
    const curve = result.graph;
    const traces = [{ x: curve.x, y: curve.y, type: 'scatter', mode: 'lines', name: 'f(x)', line: { color: colors.primary, width: 3 }, hovertemplate: 'x=%{x:.5g}<br>f(x)=%{y:.5g}<extra></extra>' }];
    const shapes = [];
    if (state.method === 'golden') {
      const markerY = interpolateY(curve, [row.a, row.x1, row.x2, row.b]);
      traces.push({ x: [row.a, row.x1, row.x2, row.b], y: markerY, type: 'scatter', mode: 'markers', name: 'Iteration points', marker: { color: [colors.accent, colors.amber, colors.amber, colors.accent], size: [9, 11, 11, 9] }, text: ['a','x₁','x₂','b'], hovertemplate: '%{text}=%{x:.6g}<br>f(x)=%{y:.6g}<extra></extra>' });
      shapes.push({ type: 'rect', xref: 'x', yref: 'paper', x0: row.a, x1: row.b, y0: 0, y1: 1, fillcolor: 'rgba(99,102,241,.08)', line: { width: 0 }, layer: 'below' });
      shapes.push({ type: 'rect', xref: 'x', yref: 'paper', x0: row.next_a, x1: row.next_b, y0: 0, y1: .04, fillcolor: colors.primary, line: { width: 0 } });
    } else {
      const fPoints = interpolateY(curve, [row.x_prev, row.x_curr, row.x_next]);
      traces.push({ x: [row.x_prev, row.x_curr, row.x_next], y: fPoints, type: 'scatter', mode: 'markers+lines', name: 'Approximations', marker: { color: colors.amber, size: 10 }, line: { color: 'rgba(245,158,11,.35)', dash: 'dot' } });
      const secX = [row.x_prev, row.x_curr];
      traces.push({ x: secX, y: [row.g_prev, row.g_curr], type: 'scatter', mode: 'lines+markers', name: "Secant on f′", yaxis: 'y2', line: { color: colors.accent, width: 2, dash: 'dash' }, marker: { size: 8 }, hovertemplate: "x=%{x:.5g}<br>f′(x)=%{y:.5g}<extra></extra>" });
    }
    Plotly.react(els.plot, traces, plotLayout(shapes, state.method === 'secant'), { responsive: true, displaylogo: false, modeBarButtonsToRemove: ['lasso2d', 'select2d'] });
  }

  function interpolateY(curve, xs) {
    return xs.map(x => { let best = 0; for (let i = 1; i < curve.x.length; i++) if (Math.abs(curve.x[i] - x) < Math.abs(curve.x[best] - x)) best = i; return curve.y[best]; });
  }
  function plotLayout(shapes = [], secondAxis = false) {
    return { margin: { l: 57, r: secondAxis ? 58 : 18, t: 25, b: 50 }, paper_bgcolor: '#fff', plot_bgcolor: '#fff', hovermode: 'closest', showlegend: true,
      legend: { orientation: 'h', x: 1, xanchor: 'right', y: 1.13, font: { family: 'Inter', size: 12 } },
      font: { family: 'Inter', color: colors.ink }, shapes,
      xaxis: { title: { text: 'x', standoff: 10 }, gridcolor: colors.grid, zerolinecolor: '#cfcfd8', automargin: true },
      yaxis: { title: { text: 'f(x)', standoff: 8 }, gridcolor: colors.grid, zerolinecolor: '#cfcfd8', automargin: true },
      ...(secondAxis ? { yaxis2: { title: "f′(x)", overlaying: 'y', side: 'right', showgrid: false, zeroline: true, zerolinecolor: colors.accent } } : {}) };
  }
  function drawPlaceholder() {
    Plotly.react(els.plot, [], { ...plotLayout(), annotations: [{ x: .5, y: .5, xref: 'paper', yref: 'paper', showarrow: false, text: 'Configure the method and select Solve', font: { family: 'Inter', size: 15, color: '#6E6E73' } }] }, { responsive: true, displaylogo: false });
  }

  function selectIteration(index) { stopPlaying(); state.index = index; render(false); }
  function stopPlaying() { if (state.timer) clearInterval(state.timer); state.timer = null; const icon = els.play?.querySelector('svg'); if (icon) { icon.setAttribute('data-lucide', 'play'); lucide.createIcons(); } }
  function togglePlay() {
    if (state.timer) { stopPlaying(); return; }
    if (state.index >= state.result.iterations.length - 1) state.index = 0;
    els.play.querySelector('svg').setAttribute('data-lucide', 'pause'); lucide.createIcons(); render(false);
    state.timer = setInterval(() => { if (state.index >= state.result.iterations.length - 1) { stopPlaying(); return; } state.index++; render(false); }, 850);
  }

  $$('.tab').forEach(tab => tab.addEventListener('click', () => setMethod(tab.dataset.method)));
  $$('.segment button').forEach(button => button.addEventListener('click', () => { state.objective = button.dataset.objective; $$('.segment button').forEach(b => b.classList.toggle('active', b === button)); }));
  els.form.addEventListener('submit', solve);
  $('#exampleBtn').addEventListener('click', loadExample);
  $('#resetBtn').addEventListener('click', loadExample);
  els.prev.addEventListener('click', () => selectIteration(state.index - 1));
  els.next.addEventListener('click', () => selectIteration(state.index + 1));
  els.play.addEventListener('click', togglePlay);
  els.range.addEventListener('input', () => selectIteration(Number(els.range.value)));
  els.tableBody.addEventListener('click', event => { const row = event.target.closest('tr[data-index]'); if (row) selectIteration(Number(row.dataset.index)); });
  window.addEventListener('DOMContentLoaded', () => { lucide.createIcons(); drawPlaceholder(); });
})();
