// ========================================
// ECOS EN LA OSCURIDAD - LÓGICA DEL JUEGO
// ========================================

// Variables globales
let storyData = null;
let currentScene = null;
let isTyping = false;
let typingTimeout = null;
let audioContext = null;

// Elementos del DOM
const titleScreen      = document.getElementById('title-screen');
const gameScreen       = document.getElementById('game-screen');
const startBtn         = document.getElementById('start-btn');
const sceneImage       = document.getElementById('scene-image');
const sceneTitle       = document.getElementById('scene-title');
const sceneText        = document.getElementById('scene-text');
const choicesContainer = document.getElementById('choices-container');
const endingContainer  = document.getElementById('ending-container');
const endingLabel      = document.getElementById('ending-label');
const restartBtn       = document.getElementById('restart-btn');

// ----------------------------------------
// Cargar historia desde archivo JSON
// ----------------------------------------
async function loadStory() {
  try {
    const response = await fetch('historia.json');
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const data = await response.json();
    storyData = data.story;
    startBtn.textContent = 'PRESIONA PARA COMENZAR';
    startBtn.disabled = false;
  } catch (error) {
    console.error('Error cargando la historia:', error);
    startBtn.textContent = 'ERROR AL CARGAR';
  }
}

// ----------------------------------------
// Inicializar audio context (requiere gesto del usuario)
// ----------------------------------------
function initAudio() {
  if (!audioContext) {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
  }
}

// ----------------------------------------
// Utilidades de audio
// ----------------------------------------
function createNoiseBuffer(duration) {
  const sr     = audioContext.sampleRate;
  const frames = sr * duration;
  const buf    = audioContext.createBuffer(1, frames, sr);
  const data   = buf.getChannelData(0);
  for (let i = 0; i < frames; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

function noise(duration) {
  const src  = audioContext.createBufferSource();
  src.buffer = createNoiseBuffer(duration);
  return src;
}

function osc(type, freq) {
  const o = audioContext.createOscillator();
  o.type = type;
  o.frequency.value = freq;
  return o;
}

function gain(val) {
  const g = audioContext.createGain();
  g.gain.value = val;
  return g;
}

function bpf(freq, q) {
  const f = audioContext.createBiquadFilter();
  f.type            = 'bandpass';
  f.frequency.value = freq;
  f.Q.value         = q || 1;
  return f;
}

function lpf(freq) {
  const f = audioContext.createBiquadFilter();
  f.type            = 'lowpass';
  f.frequency.value = freq;
  return f;
}

// Encadena nodos: connect(a, b, c, d) → a→b→c→d→destination
function chain() {
  const nodes = Array.from(arguments);
  for (let i = 0; i < nodes.length - 1; i++) nodes[i].connect(nodes[i + 1]);
  nodes[nodes.length - 1].connect(audioContext.destination);
}

// ----------------------------------------
// SONIDOS DE TERROR
// ----------------------------------------
function playSound(type) {
  if (!audioContext) return;
  const t = audioContext.currentTime;

  switch (type) {

    // ── CLICK: crujido de madera vieja ─────────────────────────────────
    case 'click': {
      // Golpe grave sordo (tabla que cede)
      const thud  = osc('sine', 100);
      const thudG = gain(0);
      chain(thud, thudG);
      thud.frequency.setValueAtTime(100, t);
      thud.frequency.exponentialRampToValueAtTime(28, t + 0.14);
      thudG.gain.setValueAtTime(0.35, t);
      thudG.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      thud.start(t); thud.stop(t + 0.14);

      // Crujido fibroso (ruido de banda media-alta)
      const crk  = noise(0.1);
      const crkF = bpf(2800, 9);
      const crkG = gain(0);
      chain(crk, crkF, crkG);
      crkG.gain.setValueAtTime(0.18, t);
      crkG.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      crk.start(t); crk.stop(t + 0.1);
      break;
    }

    // ── SELECT: tensión — pulso grave + susurro inquietante ──────────
    case 'select': {
      // Pulso sub-grave (como algo que se acerca)
      const pulse  = osc('sine', 48);
      const pulseG = gain(0);
      chain(pulse, pulseG);
      pulse.frequency.setValueAtTime(48, t);
      pulse.frequency.linearRampToValueAtTime(38, t + 0.3);
      pulseG.gain.setValueAtTime(0, t);
      pulseG.gain.linearRampToValueAtTime(0.3, t + 0.04);
      pulseG.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      pulse.start(t); pulse.stop(t + 0.3);

      // Susurro rápido (viento entre dientes)
      const wh  = noise(0.35);
      const whF = bpf(3600, 6);
      const whG = gain(0);
      chain(wh, whF, whG);
      whG.gain.setValueAtTime(0, t);
      whG.gain.linearRampToValueAtTime(0.13, t + 0.06);
      whG.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      wh.start(t); wh.stop(t + 0.35);

      // Nota disonante corta (cuerda que vibra mal)
      const str  = osc('sawtooth', 185);
      const strF = bpf(900, 14);
      const strG = gain(0);
      chain(str, strF, strG);
      str.frequency.setValueAtTime(185, t + 0.05);
      str.frequency.linearRampToValueAtTime(178, t + 0.4);
      strG.gain.setValueAtTime(0, t + 0.05);
      strG.gain.linearRampToValueAtTime(0.1, t + 0.1);
      strG.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      str.start(t + 0.05); str.stop(t + 0.45);
      break;
    }

    // ── PRE-ENDING: tensión antes del final (drone + estática) ──────
    case 'pre-ending': {
      // Drone disonante grave que sube lentamente
      const d1  = osc('sawtooth', 55);
      const d1g = gain(0);
      chain(d1, d1g);
      d1.frequency.setValueAtTime(55, t);
      d1.frequency.linearRampToValueAtTime(58, t + 2.5);
      d1g.gain.setValueAtTime(0, t);
      d1g.gain.linearRampToValueAtTime(0.18, t + 0.5);
      d1g.gain.setValueAtTime(0.18, t + 2);
      d1g.gain.exponentialRampToValueAtTime(0.001, t + 2.8);
      d1.start(t); d1.stop(t + 2.8);

      // Segunda capa disonante (tritono — el intervalo del diablo)
      const d2  = osc('sine', 77.8);
      const d2g = gain(0);
      chain(d2, d2g);
      d2.frequency.setValueAtTime(77.8, t + 0.2);
      d2g.gain.setValueAtTime(0, t + 0.2);
      d2g.gain.linearRampToValueAtTime(0.1, t + 0.8);
      d2g.gain.setValueAtTime(0.1, t + 2);
      d2g.gain.exponentialRampToValueAtTime(0.001, t + 2.8);
      d2.start(t + 0.2); d2.stop(t + 2.8);

      // Estática que crece (como señal que se pierde)
      const st  = noise(3);
      const stF = lpf(2200);
      const stG = gain(0);
      chain(st, stF, stG);
      stG.gain.setValueAtTime(0, t);
      stG.gain.linearRampToValueAtTime(0.0, t + 1);
      stG.gain.linearRampToValueAtTime(0.2, t + 2.6);
      stG.gain.exponentialRampToValueAtTime(0.001, t + 3);
      st.start(t); st.stop(t + 3);
      break;
    }

    // ── ENDING: grito único al revelarse el final ─────────────────────
    case 'ending': {
      // Grito largo y desesperado — sube en espiral y cae
      const e1  = osc('sawtooth', 550);
      const e1f = bpf(1900, 10);
      const e1g = gain(0);
      chain(e1, e1f, e1g);
      e1.frequency.setValueAtTime(550, t);
      e1.frequency.linearRampToValueAtTime(1200, t + 0.18);
      e1.frequency.linearRampToValueAtTime(280, t + 1.9);
      e1g.gain.setValueAtTime(0, t);
      e1g.gain.linearRampToValueAtTime(0.35, t + 0.06);
      e1g.gain.setValueAtTime(0.35, t + 1.3);
      e1g.gain.exponentialRampToValueAtTime(0.001, t + 2.2);
      e1.start(t); e1.stop(t + 2.2);

      // Golpe final profundo
      const boom  = osc('sine', 50);
      const boomG = gain(0);
      chain(boom, boomG);
      boomG.gain.setValueAtTime(0, t + 1.8);
      boomG.gain.linearRampToValueAtTime(0.55, t + 1.85);
      boomG.gain.exponentialRampToValueAtTime(0.001, t + 3);
      boom.frequency.exponentialRampToValueAtTime(18, t + 3);
      boom.start(t + 1.8); boom.stop(t + 3);
      return;
    }

    // ── AMBIENCE: respiración entrecortada al entrar al juego ────────
    case 'ambience': {
      // Inhalar
      const inh  = noise(0.6);
      const inhF = bpf(1600, 3);
      const inhG = gain(0);
      chain(inh, inhF, inhG);
      inhG.gain.setValueAtTime(0, t);
      inhG.gain.linearRampToValueAtTime(0.09, t + 0.25);
      inhG.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
      inh.start(t); inh.stop(t + 0.6);

      // Exhalar (más grave)
      const exh  = noise(0.7);
      const exhF = bpf(900, 2);
      const exhG = gain(0);
      chain(exh, exhF, exhG);
      exhG.gain.setValueAtTime(0, t + 0.7);
      exhG.gain.linearRampToValueAtTime(0.07, t + 0.95);
      exhG.gain.exponentialRampToValueAtTime(0.001, t + 1.4);
      exh.start(t + 0.7); exh.stop(t + 1.4);

      // Gemido suave lejano
      const moan  = osc('sine', 220);
      const moanF = bpf(500, 8);
      const moanG = gain(0);
      chain(moan, moanF, moanG);
      moan.frequency.setValueAtTime(220, t + 1.5);
      moan.frequency.linearRampToValueAtTime(180, t + 2.5);
      moanG.gain.setValueAtTime(0, t + 1.5);
      moanG.gain.linearRampToValueAtTime(0.06, t + 1.8);
      moanG.gain.exponentialRampToValueAtTime(0.001, t + 2.8);
      moan.start(t + 1.5); moan.stop(t + 2.8);
      break;
    }
  }
}

// ----------------------------------------
// Efecto de escritura tipo máquina
// ----------------------------------------
function typeWriter(element, text, speed, callback) {
  speed = speed || 30;
  isTyping = true;
  element.innerHTML = '';

  // Convertir *texto* en <em>texto</em>
  const htmlText = text.replace(/\*([^*]+)\*/g, '<em>$1</em>');

  // Texto plano para contar caracteres visibles
  const tempDiv   = document.createElement('div');
  tempDiv.innerHTML = htmlText;
  const plainText = tempDiv.textContent;

  let i = 0;

  function type() {
    if (i < plainText.length) {
      // Reconstruir HTML parcial carácter a carácter
      let currentHtml = '';
      let plainIndex  = 0;
      let inTag       = false;
      let tagBuffer   = '';

      for (let j = 0; j < htmlText.length && plainIndex <= i; j++) {
        const char = htmlText[j];
        if (char === '<') {
          inTag = true;
          tagBuffer = '<';
        } else if (char === '>') {
          inTag = false;
          tagBuffer += '>';
          currentHtml += tagBuffer;
          tagBuffer = '';
        } else if (inTag) {
          tagBuffer += char;
        } else {
          currentHtml += char;
          plainIndex++;
        }
      }

      // Cerrar etiquetas <em> abiertas sin cerrar
      const openTags  = (currentHtml.match(/<em>/g)  || []).length;
      const closeTags = (currentHtml.match(/<\/em>/g) || []).length;
      for (let k = 0; k < openTags - closeTags; k++) {
        currentHtml += '</em>';
      }

      element.innerHTML = currentHtml + '<span class="cursor"></span>';
      i++;
      typingTimeout = setTimeout(type, speed);
    } else {
      element.innerHTML = htmlText;
      isTyping = false;
      if (callback) callback();
    }
  }

  type();
}

// ----------------------------------------
// Saltar efecto de escritura
// ----------------------------------------
function skipTypewriter() {
  if (isTyping && currentScene) {
    clearTimeout(typingTimeout);
    isTyping = false;
    const htmlText = currentScene.text.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    sceneText.innerHTML = htmlText;
    showChoices();
  }
}

// ----------------------------------------
// Mostrar escena
// ----------------------------------------
function showScene(sceneId) {
  const scene = storyData.scenes[sceneId];
  if (!scene) {
    console.error('Escena no encontrada:', sceneId);
    return;
  }

  currentScene = scene;

  // Limpiar estado anterior
  choicesContainer.innerHTML = '';
  endingContainer.className  = 'ending-container hidden';

  // Imagen
  sceneImage.src = scene.image;
  sceneImage.alt = scene.title;

  // Título
  sceneTitle.textContent = '[ ' + scene.title.toUpperCase() + ' ]';

  // Texto con efecto de máquina de escribir
  typeWriter(sceneText, scene.text, 25, function () {
    if (scene.ending) playSound('pre-ending');
    showChoices();
  });
}

// ----------------------------------------
// Mostrar opciones o pantalla de final
// ----------------------------------------
function showChoices() {
  const scene = currentScene;

  if (scene.ending) {
    // El grito llega cuando la tensión del drone alcanza su pico
    setTimeout(function () { playSound('ending'); }, 2200);
    setTimeout(function () {
      endingContainer.classList.remove('hidden');
      endingContainer.classList.add(scene.ending);
      endingLabel.textContent = scene.ending_label;
    }, 2400);
    return;
  }

  if (scene.choices && scene.choices.length > 0) {
    scene.choices.forEach(function (choice, index) {
      setTimeout(function () {
        const btn = document.createElement('button');
        btn.className   = 'choice-btn';
        btn.textContent = choice.text;
        btn.addEventListener('click', function () {
          playSound('select');
          showScene(choice.next);
        });
        choicesContainer.appendChild(btn);
      }, index * 200);
    });
  }
}

// ----------------------------------------
// Iniciar juego
// ----------------------------------------
function startGame() {
  if (!storyData) return;
  initAudio();
  playSound('click');
  setTimeout(function () { playSound('ambience'); }, 300);
  titleScreen.classList.remove('active');
  gameScreen.classList.add('active');
  showScene(storyData.start);
}

// ----------------------------------------
// Reiniciar juego
// ----------------------------------------
function restartGame() {
  playSound('click');
  // Limpiar estado
  currentScene = null;
  isTyping     = false;
  clearTimeout(typingTimeout);
  gameScreen.classList.remove('active');
  titleScreen.classList.add('active');
}

// ----------------------------------------
// Event Listeners
// ----------------------------------------
startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', restartGame);

// Clic para saltar escritura (ignorar clics en botones de opción)
document.addEventListener('click', function (e) {
  if (
    gameScreen.classList.contains('active') &&
    !e.target.classList.contains('choice-btn') &&
    !e.target.classList.contains('restart-btn')
  ) {
    skipTypewriter();
  }
});

// Teclado: Espacio / Enter para iniciar o saltar
document.addEventListener('keydown', function (e) {
  if (e.code === 'Space' || e.code === 'Enter') {
    if (titleScreen.classList.contains('active')) {
      startGame();
    } else if (isTyping) {
      e.preventDefault();
      skipTypewriter();
    }
  }
});

// ----------------------------------------
// Cargar historia al iniciar página
// ----------------------------------------
loadStory();