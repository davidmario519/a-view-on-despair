const DURATION = 10000;
const ELEMENT_Y_PERCENTS = [10.614, 34.353, 67.092, 69.933, 90.155, 90.676];

// tree zone (percentage of totalH)
const TREE_ZONE_TOP = 0.68;
const TREE_ZONE_BOTTOM = 0.88;

const TREE_FILES = [
  'src/tree/tree-20.svg',
  'src/tree/tree-20-30.svg',
  'src/tree/tree-30-40.svg',
  'src/tree/tree-40-50.svg',
  'src/tree/tree-50-60.svg',
  'src/tree/tree-60-70.svg',
  'src/tree/tree-70-80.svg',
  'src/tree/tree-80.svg',
];

let container, canvasWrapper;
let elements;
let totalH, viewH, maxScroll;
let startTime = null;
let animationDone = false;
let ready = false;

let treeImages = [];
let placedTrees = []; // { img, x, y, w, h }

function preload() {
  for (let f of TREE_FILES) {
    treeImages.push(loadImage(f));
  }
}

function setup() {
  container = document.getElementById('container');
  canvasWrapper = document.getElementById('canvas-wrapper');
  elements = document.querySelectorAll('.element');
  let bgEl = document.getElementById('bg');

  viewH = window.innerHeight;
  totalH = bgEl.clientHeight;
  maxScroll = totalH - viewH;

  let canvas = createCanvas(bgEl.clientWidth, totalH);
  canvas.parent('canvas-wrapper');
  clear();

  let images = document.querySelectorAll('#container img');
  let loaded = 0;
  let total = images.length;

  images.forEach(img => {
    if (img.complete) {
      loaded++;
    } else {
      img.addEventListener('load', () => {
        loaded++;
        if (loaded >= total) onAllLoaded();
      });
    }
  });

  if (loaded >= total) onAllLoaded();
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

  if (!animationDone) return;

  let my = mouseY;
  let mx = mouseX;

  let zoneTop = TREE_ZONE_TOP * totalH;
  let zoneBottom = TREE_ZONE_BOTTOM * totalH;

  if (my >= zoneTop && my <= zoneBottom) {
    let treeImg = random(treeImages);
    let treeH = totalH * 0.06;
    let treeW = treeH * (treeImg.width / treeImg.height);
    placedTrees.push({
      img: treeImg,
      x: mx - treeW / 2,
      y: my - treeH,
      w: treeW,
      h: treeH,
    });
  }
}

function draw() {
  clear();

  // draw placed trees
  for (let t of placedTrees) {
    image(t.img, t.x, t.y, t.w, t.h);
  }

  if (!ready || startTime === null) return;

  if (!animationDone) {
    let elapsed = millis() - startTime;
    let t = constrain(elapsed / DURATION, 0, 1);

    let eased = t < 0.5
      ? 2 * t * t
      : 1 - Math.pow(-2 * t + 2, 2) / 2;

    let scrollPos = eased * maxScroll;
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
      cursor(HAND);
    }
  }
}
