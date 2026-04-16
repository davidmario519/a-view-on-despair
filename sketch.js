const DURATION = 10000;
const ELEMENT_Y_PERCENTS = [10.614, 34.353, 67.092, 69.933, 90.155, 90.676];

let treeZoneTop, treeZoneBottom;

const TREE_DATA = [
  { file: 'src/tree/Group 1.svg', label: 'Under 20' },
  { file: 'src/tree/Group 2.svg', label: '20s' },
  { file: 'src/tree/Group 3.svg', label: '30s' },
  { file: 'src/tree/Group 4.svg', label: '40s' },
  { file: 'src/tree/Group 5.svg', label: '50s' },
  { file: 'src/tree/Group 6.svg', label: '60s' },
  { file: 'src/tree/Group 7.svg', label: '70s' },
  { file: 'src/tree/Group 8.svg', label: 'Over 80' },
];

const BG_DESIGN_H = 3190;
const TREE_RENDER_H = 600;
const LABEL_FADE_IN = 1500;  // ms
const LABEL_STAY = 2500;     // ms
const LABEL_FADE_OUT = 2000; // ms

let container, canvasWrapper;
let elements;
let totalH, viewH, maxScroll;
let startTime = null;
let animationDone = false;
let ready = false;

let treeImages = [];    // { img, hRatio, aspect, label }
let placedTrees = [];   // { img, x, y, w, h, label, placedAt }

function loadTreeImages() {
  let promises = TREE_DATA.map(d =>
    fetch(d.file)
      .then(r => r.text())
      .then(svgText => {
        let parser = new DOMParser();
        let doc = parser.parseFromString(svgText, 'image/svg+xml');
        let svgEl = doc.querySelector('svg');
        let origW = parseFloat(svgEl.getAttribute('width'));
        let origH = parseFloat(svgEl.getAttribute('height'));
        let aspect = origW / origH;
        let hRatio = origH / BG_DESIGN_H;

        let newH = TREE_RENDER_H;
        let newW = Math.round(newH * aspect);
        svgEl.setAttribute('width', newW);
        svgEl.setAttribute('height', newH);

        let blob = new Blob([svgEl.outerHTML], { type: 'image/svg+xml' });
        let url = URL.createObjectURL(blob);

        return new Promise((resolve, reject) => {
          loadImage(url, img => {
            URL.revokeObjectURL(url);
            resolve({ img, hRatio, aspect, label: d.label });
          }, () => reject(new Error('Failed to load ' + d.file)));
        });
      })
  );
  return Promise.all(promises);
}

function preload() {}

function setup() {
  container = document.getElementById('container');
  canvasWrapper = document.getElementById('canvas-wrapper');

  elements = document.querySelectorAll('.element');
  let bgEl = document.getElementById('bg');

  viewH = window.innerHeight;
  totalH = bgEl.clientHeight;
  maxScroll = totalH - viewH;

  let treeRef = document.getElementById('tree-zone-ref');
  treeZoneTop = treeRef.offsetTop / totalH;
  treeZoneBottom = (treeRef.offsetTop + treeRef.clientHeight) / totalH;

  let canvas = createCanvas(bgEl.clientWidth, totalH);
  canvas.parent('canvas-wrapper');
  clear();

  loadTreeImages().then(imgs => {
    treeImages = imgs;
    checkAllLoaded();
  });

  let domImages = document.querySelectorAll('#container img');
  let loaded = 0;
  let total = domImages.length;

  domImages.forEach(img => {
    if (img.complete) {
      loaded++;
    } else {
      img.addEventListener('load', () => {
        loaded++;
        if (loaded >= total) checkAllLoaded();
      });
    }
  });

  if (loaded >= total) checkAllLoaded();
}

function checkAllLoaded() {
  let domImages = document.querySelectorAll('#container img');
  let allDomLoaded = [...domImages].every(img => img.complete);
  if (allDomLoaded && treeImages.length === TREE_DATA.length) {
    onAllLoaded();
  }
}

function onAllLoaded() {
  ready = true;
  document.getElementById('start-msg').style.opacity = 1;
}

function mousePressed() {
  if (ready && startTime === null) {
    document.getElementById('start-msg').style.opacity = 0;
    startTime = millis();
    return;
  }

  if (!animationDone || treeImages.length === 0) return;

  let zoneTop = treeZoneTop * totalH;
  let zoneBottom = treeZoneBottom * totalH;

  if (mouseY >= zoneTop && mouseY <= zoneBottom) {
    let tree = random(treeImages);
    let treeH = totalH * tree.hRatio;
    let treeW = treeH * tree.aspect;
    placedTrees.push({
      img: tree.img,
      x: mouseX - treeW / 2,
      y: mouseY - treeH,
      w: treeW,
      h: treeH,
      label: tree.label,
      placedAt: millis(),
    });
  }
}

function keyPressed() {
  if (keyCode === BACKSPACE && animationDone) {
    placedTrees = [];
  }
}

function draw() {
  clear();
  let now = millis();

  for (let t of placedTrees) {
    image(t.img, t.x, t.y, t.w, t.h);

    // label fade: in → stay → out
    let elapsed = now - t.placedAt;
    let alpha = 0;
    if (elapsed < LABEL_FADE_IN) {
      alpha = elapsed / LABEL_FADE_IN;
    } else if (elapsed < LABEL_FADE_IN + LABEL_STAY) {
      alpha = 1;
    } else {
      alpha = 1 - (elapsed - LABEL_FADE_IN - LABEL_STAY) / LABEL_FADE_OUT;
    }
    alpha = constrain(alpha, 0, 1);

    if (alpha > 0) {
      push();
      fill(255, alpha * 180);
      noStroke();
      textAlign(CENTER, BOTTOM);
      textFont('Georgia');
      textStyle(ITALIC);
      textSize(t.h * 0.2);
      text(t.label, t.x + t.w / 2, t.y - t.h * 0.08);
      pop();
    }
  }

  if (!ready || startTime === null) return;

  if (!animationDone) {
    let elapsed = now - startTime;
    let t = constrain(elapsed / DURATION, 0, 1);

    let eased = t < 0.5
      ? 2 * t * t
      : 1 - Math.pow(-2 * t + 2, 2) / 2;

    let treeCenter = (treeZoneTop + treeZoneBottom) / 2 * totalH;
    let stopScroll = constrain(treeCenter - viewH * (3 / 5), 0, maxScroll);
    let scrollPos = eased * stopScroll;
    container.style.transform = `translateY(${-scrollPos}px)`;

    elements.forEach((el, i) => {
      let elY = (ELEMENT_Y_PERCENTS[i] / 100) * totalH;
      if (elY < scrollPos + viewH * 0.5) {
        el.classList.add('visible');
      }
    });

    if (t >= 1) {
      animationDone = true;
      elements.forEach(el => el.classList.add('visible'));
      canvasWrapper.style.pointerEvents = 'auto';
      document.getElementById('help-msg').classList.add('visible');
      cursor(HAND);
    }
  }
}
