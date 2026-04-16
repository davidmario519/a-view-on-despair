const DURATION = 10000;
const ELEMENT_Y_PERCENTS = [10.614, 34.353, 67.092, 69.933, 90.155, 90.676];

let treeZoneTop, treeZoneBottom;

const TREE_FILES = [
  'src/tree/Group 1.svg',
  'src/tree/Group 2.svg',
  'src/tree/Group 3.svg',
  'src/tree/Group 4.svg',
  'src/tree/Group 5.svg',
  'src/tree/Group 6.svg',
  'src/tree/Group 7.svg',
  'src/tree/Group 8.svg',
];

const BG_DESIGN_H = 3190;  // background SVG original height
const TREE_RENDER_H = 600; // target render height in px for sharp rasterization

let container, canvasWrapper;
let elements;
let totalH, viewH, maxScroll;
let startTime = null;
let animationDone = false;
let ready = false;

let treeImages = [];    // { img, hRatio, aspect }
let placedTrees = [];   // { img, x, y, w, h }

// Fetch SVGs, scale up their width/height, then loadImage from blob URL
function loadTreeImages() {
  let promises = TREE_FILES.map(f =>
    fetch(f)
      .then(r => r.text())
      .then(svgText => {
        // Parse the SVG to read original dimensions
        let parser = new DOMParser();
        let doc = parser.parseFromString(svgText, 'image/svg+xml');
        let svgEl = doc.querySelector('svg');
        let origW = parseFloat(svgEl.getAttribute('width'));
        let origH = parseFloat(svgEl.getAttribute('height'));
        let aspect = origW / origH;
        let hRatio = origH / BG_DESIGN_H; // height as fraction of background

        // Set large pixel dimensions so rasterization is sharp
        let newH = TREE_RENDER_H;
        let newW = Math.round(newH * aspect);
        svgEl.setAttribute('width', newW);
        svgEl.setAttribute('height', newH);

        let blob = new Blob([svgEl.outerHTML], { type: 'image/svg+xml' });
        let url = URL.createObjectURL(blob);

        return new Promise((resolve, reject) => {
          loadImage(url, img => {
            URL.revokeObjectURL(url);
            resolve({ img, hRatio, aspect });
          }, () => reject(new Error('Failed to load ' + f)));
        });
      })
  );
  return Promise.all(promises);
}

function preload() {
  // trees are loaded async in setup via loadTreeImages()
}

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

  // Load tree SVGs at high resolution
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
  if (allDomLoaded && treeImages.length === TREE_FILES.length) {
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

  if (!animationDone) return;

  let my = mouseY;
  let mx = mouseX;

  let zoneTop = treeZoneTop * totalH;
  let zoneBottom = treeZoneBottom * totalH;

  if (my >= zoneTop && my <= zoneBottom) {
    placeTree(mx, my);
  }
}

function mouseDragged() {
  if (!animationDone || treeImages.length === 0) return;

  let zoneTop = treeZoneTop * totalH;
  let zoneBottom = treeZoneBottom * totalH;

  if (mouseY >= zoneTop && mouseY <= zoneBottom) {
    placeTree(mouseX, mouseY);
  }
}

function keyPressed() {
  if (keyCode === BACKSPACE && animationDone) {
    placedTrees = [];
  }
}

function placeTree(mx, my) {
  let tree = random(treeImages);
  let treeH = totalH * tree.hRatio;
  let treeW = treeH * tree.aspect;
  placedTrees.push({
    img: tree.img,
    x: mx - treeW / 2,
    y: my - treeH,
    w: treeW,
    h: treeH,
  });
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
