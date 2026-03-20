// ========================================
// SEÑAL EN LA OSCURIDAD - LÓGICA DEL JUEGO
// ========================================

// Variables globales
let storyData = null;
let currentScene = null;
let isTyping = false;
let typingTimeout = null;
let audioContext = null;

// Elementos del DOM
const titleScreen = document.getElementById('title-screen');
const gameScreen = document.getElementById('game-screen');
const startBtn = document.getElementById('start-btn');
const sceneImage = document.getElementById('scene-image');
const sceneTitle = document.getElementById('scene-title');
const sceneText = document.getElementById('scene-text');
const choicesContainer = document.getElementById('choices-container');
const endingContainer = document.getElementById('ending-container');
const endingLabel = document.getElementById('ending-label');
const restartBtn = document.getElementById('restart-btn');

// Cargar historia desde archivo JSON
async function loadStory() {
  try {
    const response = await fetch('historia.json');
    const data = await response.json();
    storyData = data.story;
    startBtn.textContent = 'PRESIONA PARA COMENZAR';
    startBtn.disabled = false;
  } catch (error) {
    console.error('Error cargando la historia:', error);
    startBtn.textContent = 'ERROR AL CARGAR';
  }
}

// Inicializar audio context (requiere interacción del usuario)
function initAudio() {
  if (!audioContext) {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
  }
}

// Sonidos retro (usando Web Audio API)
function playSound(type) {
  if (!audioContext) return;
  
  const oscillator = audioContext.createOscillator();
  const gainNode = audioContext.createGain();
  
  oscillator.connect(gainNode);
  gainNode.connect(audioContext.destination);
  
  switch(type) {
    case 'click':
      oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(400, audioContext.currentTime + 0.1);
      gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.1);
      break;
    case 'select':
      oscillator.frequency.setValueAtTime(400, audioContext.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(800, audioContext.currentTime + 0.15);
      gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.15);
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.15);
      break;
    case 'ending':
      const notes = [523, 659, 784, 1047];
      notes.forEach((freq, i) => {
        setTimeout(() => {
          const osc = audioContext.createOscillator();
          const gain = audioContext.createGain();
          osc.type = 'square';
          osc.connect(gain);
          gain.connect(audioContext.destination);
          osc.frequency.setValueAtTime(freq, audioContext.currentTime);
          gain.gain.setValueAtTime(0.1, audioContext.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);
          osc.start(audioContext.currentTime);
          osc.stop(audioContext.currentTime + 0.2);
        }, i * 150);
      });
      return;
  }
}

// Efecto de escritura tipo máquina
function typeWriter(element, text, speed = 30, callback) {
  isTyping = true;
  element.innerHTML = '';
  let i = 0;
  
  // Procesar texto con itálicas (*texto*)
  const formattedText = text.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  
  // Crear elemento temporal para parsear HTML
  const tempDiv = document.createElement('div');
  tempDiv.innerHTML = formattedText;
  const plainText = tempDiv.textContent;
  const htmlText = formattedText;
  
  function type() {
    if (i < plainText.length) {
      // Construir HTML parcial
      let currentHtml = '';
      let plainIndex = 0;
      let inTag = false;
      let tagBuffer = '';
      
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
      
      // Cerrar tags abiertos
      const openTags = currentHtml.match(/<em>/g) || [];
      const closeTags = currentHtml.match(/<\/em>/g) || [];
      const unclosed = openTags.length - closeTags.length;
      for (let k = 0; k < unclosed; k++) {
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

// Saltar efecto de escritura
function skipTypewriter() {
  if (isTyping && currentScene) {
    clearTimeout(typingTimeout);
    isTyping = false;
    const formattedText = currentScene.text.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    sceneText.innerHTML = formattedText;
    showChoices();
  }
}

// Mostrar escena
function showScene(sceneId) {
  const scene = storyData.scenes[sceneId];
  if (!scene) return;
  
  currentScene = scene;
  
  // Limpiar opciones anteriores
  choicesContainer.innerHTML = '';
  endingContainer.classList.add('hidden');
  endingContainer.className = 'ending-container hidden';
  
  // Actualizar imagen
  sceneImage.src = scene.image;
  sceneImage.alt = scene.title;
  
  // Actualizar título
  sceneTitle.textContent = '[ ' + scene.title.toUpperCase() + ' ]';
  
  // Efecto de escritura para el texto
  typeWriter(sceneText, scene.text, 25, () => {
    showChoices();
  });
}

// Mostrar opciones o final
function showChoices() {
  const scene = currentScene;
  
  if (scene.ending) {
    // Es un final
    playSound('ending');
    endingContainer.classList.remove('hidden');
    endingContainer.classList.add(scene.ending);
    endingLabel.textContent = scene.ending_label;
  } else if (scene.choices && scene.choices.length > 0) {
    // Mostrar opciones con animación
    scene.choices.forEach((choice, index) => {
      setTimeout(() => {
        const btn = document.createElement('button');
        btn.className = 'choice-btn';
        btn.textContent = choice.text;
        btn.addEventListener('click', () => {
          playSound('select');
          showScene(choice.next);
        });
        choicesContainer.appendChild(btn);
      }, index * 200);
    });
  }
}

// Iniciar juego
function startGame() {
  if (!storyData) return;
  
  initAudio();
  playSound('click');
  titleScreen.classList.remove('active');
  gameScreen.classList.add('active');
  showScene(storyData.start);
}

// Reiniciar juego
function restartGame() {
  playSound('click');
  gameScreen.classList.remove('active');
  titleScreen.classList.add('active');
}

// Event Listeners
startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', restartGame);

// Clic para saltar escritura
document.addEventListener('click', (e) => {
  if (gameScreen.classList.contains('active') && 
      !e.target.classList.contains('choice-btn') &&
      !e.target.classList.contains('pixel-btn')) {
    skipTypewriter();
  }
});

// Tecla espacio/enter para saltar
document.addEventListener('keydown', (e) => {
  if (e.code === 'Space' || e.code === 'Enter') {
    if (titleScreen.classList.contains('active')) {
      startGame();
    } else if (isTyping) {
      skipTypewriter();
    }
  }
});

// Cargar historia al iniciar
startBtn.textContent = 'CARGANDO...';
startBtn.disabled = true;
loadStory();

// Mensaje de consola retro
console.log('%c\n' +
  '  ======================================\n' +
  '     SEÑAL EN LA OSCURIDAD            \n' +
  '     Una Aventura Espacial            \n' +
  '     (c) 2387 Galactic Games          \n' +
  '  ======================================\n',
  'color: #00ff88; font-family: monospace;'
);
