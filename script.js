const video = document.getElementById('video');
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d', { willReadFrequently: true });
const pickBtn = document.getElementById('pickBtn');
const result = document.getElementById('result');
const hexDisplay = document.getElementById('hexDisplay');
const copyBtn = document.getElementById('copyBtn');
const againBtn = document.getElementById('againBtn');
const cameraBox = document.getElementById('cameraBox');
const controls = document.getElementById('controls');
const status = document.getElementById('status');
const spreadLayer = document.getElementById('spreadLayer');
const guide = document.getElementById('guide');

let stream = null;
let currentHex = '#000000';
let isDragging = false;

// ---------- Dragging the guide ----------
guide.addEventListener('mousedown', (e) => {
  e.preventDefault();
  isDragging = true;
  guide.classList.add('dragging');
});

document.addEventListener('mousemove', (e) => {
  if (!isDragging) return;

  const rect = cameraBox.getBoundingClientRect();
  let x = e.clientX - rect.left;
  let y = e.clientY - rect.top;

  // Keep the guide inside the camera container
  x = Math.max(0, Math.min(x, rect.width));
  y = Math.max(0, Math.min(y, rect.height));

  guide.style.left = `${x}px`;
  guide.style.top = `${y}px`;
});

document.addEventListener('mouseup', () => {
  if (isDragging) {
    isDragging = false;
    guide.classList.remove('dragging');
  }
});

// Also allow clicking anywhere on the camera to move the guide
cameraBox.addEventListener('click', (e) => {
  if (e.target === guide) return;
  const rect = cameraBox.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  guide.style.left = `${x}px`;
  guide.style.top = `${y}px`;
});

// ---------- Camera ----------
async function startCamera() {
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: {
        width: { ideal: 1280 },
        height: { ideal: 720 },
        facingMode: 'environment'
      },
      audio: false
    });
    video.srcObject = stream;
  } catch (err) {
    status.textContent = 'Camera access denied or not available';
    console.error(err);
  }
}

// ---------- Color sampling from guide position ----------
function getColorAtGuide() {
  const size = 90; // sampling diameter
  const videoW = video.videoWidth;
  const videoH = video.videoHeight;

  if (!videoW || !videoH) return { r: 0, g: 0, b: 0 };

  canvas.width = videoW;
  canvas.height = videoH;
  ctx.drawImage(video, 0, 0, videoW, videoH);

  // Map guide position (CSS pixels) → video pixels
  // Because of object-fit: cover we need to calculate the visible area
  const containerW = cameraBox.clientWidth;
  const containerH = cameraBox.clientHeight;

  const videoAspect = videoW / videoH;
  const containerAspect = containerW / containerH;

  let renderW, renderH, offsetX, offsetY;

  if (videoAspect > containerAspect) {
    // video is wider → cropped left/right
    renderH = containerH;
    renderW = containerH * videoAspect;
    offsetX = (containerW - renderW) / 2;
    offsetY = 0;
  } else {
    // video is taller → cropped top/bottom
    renderW = containerW;
    renderH = containerW / videoAspect;
    offsetX = 0;
    offsetY = (containerH - renderH) / 2;
  }

  // Guide position relative to the rendered video
  const guideX = parseFloat(guide.style.left) || containerW / 2;
  const guideY = parseFloat(guide.style.top) || containerH / 2;

  const relX = (guideX - offsetX) / renderW;
  const relY = (guideY - offsetY) / renderH;

  const videoX = Math.floor(relX * videoW);
  const videoY = Math.floor(relY * videoH);

  const startX = Math.max(0, Math.min(videoX - size / 2, videoW - size));
  const startY = Math.max(0, Math.min(videoY - size / 2, videoH - size));

  const imageData = ctx.getImageData(startX, startY, size, size);
  const data = imageData.data;

  let r = 0, g = 0, b = 0;
  let count = 0;
  const radius = size / 2;
  const radiusSq = radius * radius;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x - radius;
      const dy = y - radius;
      if (dx * dx + dy * dy <= radiusSq) {
        const i = (y * size + x) * 4;
        r += data[i];
        g += data[i + 1];
        b += data[i + 2];
        count++;
      }
    }
  }

  return {
    r: Math.round(r / count),
    g: Math.round(g / count),
    b: Math.round(b / count)
  };
}

function rgbToHex(r, g, b) {
  return '#' + [r, g, b]
    .map(x => x.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
}

function getContrastColor(r, g, b) {
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.55 ? '#111' : '#fff';
}

// ---------- Organic spread animation ----------
function createSpreadAnimation(hex) {
  spreadLayer.innerHTML = '';

  const blobCount = 14;
  const centerX = window.innerWidth / 2;
  const centerY = window.innerHeight / 2;

  for (let i = 0; i < blobCount; i++) {
    const blob = document.createElement('div');
    blob.className = 'blob';

    const offsetX = (Math.random() - 0.5) * 180;
    const offsetY = (Math.random() - 0.5) * 140;
    const size = 280 + Math.random() * 420;
    const delay = Math.random() * 0.45;
    const duration = 1.35 + Math.random() * 0.6;
    const finalScale = 4.5 + Math.random() * 3.5;

    blob.style.width = `${size}px`;
    blob.style.height = `${size}px`;
    blob.style.left = `${centerX + offsetX}px`;
    blob.style.top = `${centerY + offsetY}px`;
    blob.style.background = hex;
    blob.style.transition = `transform ${duration}s cubic-bezier(0.22, 0.61, 0.36, 1) ${delay}s,
                             opacity ${duration * 0.9}s ease ${delay}s`;

    spreadLayer.appendChild(blob);

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        blob.style.transform = `translate(-50%, -50%) scale(${finalScale})`;
        blob.style.opacity = '0.95';
      });
    });
  }

  setTimeout(() => {
    document.body.style.backgroundColor = hex;
  }, 1100);
}

// ---------- Pick color ----------
pickBtn.addEventListener('click', () => {
  if (!video.videoWidth) return;

  const { r, g, b } = getColorAtGuide();
  currentHex = rgbToHex(r, g, b);

  createSpreadAnimation(currentHex);

  cameraBox.classList.add('fade-out');
  controls.classList.add('fade-out');

  const textColor = getContrastColor(r, g, b);
  hexDisplay.style.color = textColor;
  copyBtn.style.color = textColor;
  againBtn.style.color = textColor;
  againBtn.style.borderColor = textColor === '#111' 
    ? 'rgba(0,0,0,0.35)' 
    : 'rgba(255,255,255,0.4)';

  hexDisplay.textContent = currentHex;

  setTimeout(() => {
    result.classList.add('show');
  }, 900);

  setTimeout(() => {
    cameraBox.classList.add('hidden');
    controls.classList.add('hidden');
  }, 1000);
});

// ---------- Copy ----------
copyBtn.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(currentHex);
    copyBtn.textContent = 'Copied!';
    copyBtn.classList.add('copied');
    setTimeout(() => {
      copyBtn.textContent = 'Copy Hex';
      copyBtn.classList.remove('copied');
    }, 1800);
  } catch (err) {
    const input = document.createElement('input');
    input.value = currentHex;
    document.body.appendChild(input);
    input.select();
    document.execCommand('copy');
    document.body.removeChild(input);
    copyBtn.textContent = 'Copied!';
  }
});

// ---------- Reset ----------
againBtn.addEventListener('click', () => {
  result.classList.remove('show');
  spreadLayer.innerHTML = '';
  document.body.style.backgroundColor = '#111';

  setTimeout(() => {
    cameraBox.classList.remove('hidden', 'fade-out');
    controls.classList.remove('hidden', 'fade-out');
  }, 400);
});

startCamera();
