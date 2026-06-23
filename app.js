// ES5 — sem let/const, sem arrow functions, sem template literals

var cartoes = [
  { id: 'agua',      nome: 'Água',      categoria: 'necessidades',   imagem: 'img/agua.png' },
  { id: 'comer',     nome: 'Comer',     categoria: 'necessidades',   imagem: 'img/comer.png' },
  { id: 'banheiro',  nome: 'Banheiro',  categoria: 'necessidades',   imagem: 'img/banheiro.png' },
  { id: 'dormir',    nome: 'Dormir',    categoria: 'necessidades',   imagem: 'img/dormir.png' },
  { id: 'tv',        nome: 'TV',        categoria: 'entretenimento', imagem: 'img/tv.png' },
  { id: 'celular',   nome: 'Celular',   categoria: 'entretenimento', imagem: 'img/celular.png' },
  { id: 'brinquedo', nome: 'Brinquedo', categoria: 'entretenimento', imagem: 'img/brinquedo.png' },
  { id: 'mamae',     nome: 'Mamãe',     categoria: 'social',         imagem: 'img/mamae.png' },
  { id: 'ajuda',     nome: 'Ajuda',     categoria: 'social',         imagem: 'img/ajuda.png' },
  { id: 'nao',       nome: 'Não',       categoria: 'social',         imagem: 'img/nao.png' }
];

var audioMap = {};
var modoEdicao = false;
var cartaoEmEdicao = null;
var categoriaAtual = 'todas';

// Web Audio API para amplificação de volume
var audioCtx = null;
var gainNode = null;
var audioSourceNodes = {}; // id → MediaElementAudioSourceNode

function obterAudioCtx() {
  var Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    audioCtx = new Ctor();
    gainNode = audioCtx.createGain();
    gainNode.gain.value = 2.5;
    gainNode.connect(audioCtx.destination);
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

function conectarAudioGain(id) {
  if (!audioMap[id] || audioSourceNodes[id]) return;
  var ctx = obterAudioCtx();
  if (!ctx || !gainNode) return;
  try {
    var source = ctx.createMediaElementSource(audioMap[id]);
    source.connect(gainNode);
    audioSourceNodes[id] = source;
  } catch (e) {}
}

function desconectarAudio(id) {
  if (audioSourceNodes[id]) {
    try { audioSourceNodes[id].disconnect(); } catch (e) {}
    delete audioSourceNodes[id];
  }
}

var mediaRecorder = null;
var audioChunks = [];
var audioPreviewBlob = null;
var audioPreviewUrl = null;
var timerInterval = null;
var timerSegundos = 0;

var suportaGravacao = !!(
  navigator.mediaDevices &&
  navigator.mediaDevices.getUserMedia &&
  window.MediaRecorder
);

// ——— Áudio: carrega do localStorage ———

function carregarAudios() {
  for (var i = 0; i < cartoes.length; i++) {
    var id = cartoes[i].id;
    var base64 = localStorage.getItem('audio_' + id);
    if (base64) {
      audioMap[id] = new Audio(base64);
    }
  }
}

// ——— Render dos cartões ———

function renderCartoes(categoria) {
  categoriaAtual = categoria;
  var grade = document.getElementById('grade');
  grade.innerHTML = '';

  for (var i = 0; i < cartoes.length; i++) {
    var cartao = cartoes[i];
    if (categoria !== 'todas' && cartao.categoria !== categoria) continue;
    grade.appendChild(criarElementoCartao(cartao));
  }
}

function criarElementoCartao(cartao) {
  var div = document.createElement('div');
  div.className = 'cartao';
  div.setAttribute('data-id', cartao.id);

  var img = document.createElement('img');
  img.src = cartao.imagem;
  img.alt = cartao.nome;
  div.appendChild(img);

  var span = document.createElement('span');
  span.textContent = cartao.nome;
  div.appendChild(span);

  if (audioMap[cartao.id]) {
    div.appendChild(criarIndicador());
  }

  if (modoEdicao) {
    var overlay = document.createElement('div');
    overlay.className = 'overlay-edicao';
    overlay.textContent = '✏️';
    div.appendChild(overlay);
  }

  adicionarHandlers(div, cartao);
  return div;
}

function criarIndicador() {
  var dot = document.createElement('div');
  dot.className = 'indicador-audio';
  return dot;
}

function adicionarHandlers(el, cartao) {
  // touchend para iOS — síncrono, sem await/setTimeout antes do play
  el.addEventListener('touchend', function(e) {
    e.preventDefault();
    if (modoEdicao) {
      abrirModal(cartao.id);
    } else {
      tocarAudio(cartao.id, el);
    }
  });
  // click para desktop (não dispara no mobile graças ao preventDefault)
  el.addEventListener('click', function() {
    if (modoEdicao) {
      abrirModal(cartao.id);
    } else {
      tocarAudio(cartao.id, el);
    }
  });
}

// ——— Reprodução ———
// Chamada síncrona dentro do event handler — obrigatório para iOS

function tocarAudio(id, el) {
  for (var k in audioMap) {
    if (k !== id) {
      try { audioMap[k].pause(); audioMap[k].currentTime = 0; } catch (e) {}
    }
  }
  if (window.speechSynthesis) window.speechSynthesis.cancel();

  el.className = 'cartao ativo';
  setTimeout(function() {
    el.className = 'cartao';
  }, 200);

  if (audioMap[id]) {
    conectarAudioGain(id); // conecta ao gain na primeira vez (gesto do usuário)
    audioMap[id].currentTime = 0;
    audioMap[id].play();
    return;
  }

  // Padrão: voz sintetizada com o nome do cartão
  if (window.speechSynthesis) {
    var nome = '';
    for (var i = 0; i < cartoes.length; i++) {
      if (cartoes[i].id === id) { nome = cartoes[i].nome; break; }
    }
    var utt = new SpeechSynthesisUtterance(nome);
    utt.lang = 'pt-BR';
    utt.rate = 0.85;
    window.speechSynthesis.speak(utt);
  }
}

// ——— Indicador de áudio ———

function atualizarIndicador(id) {
  var cartaoEl = document.querySelector('[data-id="' + id + '"]');
  if (!cartaoEl) return;
  var dot = cartaoEl.querySelector('.indicador-audio');
  if (audioMap[id]) {
    if (!dot) cartaoEl.appendChild(criarIndicador());
  } else {
    if (dot) cartaoEl.removeChild(dot);
  }
}

// ——— Modal ———

function abrirModal(id) {
  cartaoEmEdicao = id;

  var nome = '';
  for (var i = 0; i < cartoes.length; i++) {
    if (cartoes[i].id === id) { nome = cartoes[i].nome; break; }
  }

  document.getElementById('modal-titulo').textContent = nome;
  document.getElementById('btn-gravar').style.display = suportaGravacao ? '' : 'none';
  document.getElementById('btn-remover').style.display = audioMap[id] ? '' : 'none';

  mostrarOpcoes();
  document.getElementById('modal-backdrop').className = 'visivel';
}

function fecharModal() {
  pararGravacaoForcar();
  cartaoEmEdicao = null;
  document.getElementById('modal-backdrop').className = '';
}

function mostrarOpcoes() {
  document.getElementById('modal-opcoes').style.display = '';
  document.getElementById('modal-gravacao').style.display = 'none';
}

function mostrarPainelGravacao() {
  document.getElementById('modal-opcoes').style.display = 'none';
  document.getElementById('modal-gravacao').style.display = '';
  document.getElementById('gravacao-status').textContent = 'Toque em Iniciar para gravar';
  document.getElementById('gravacao-timer').textContent = '0s';
  document.getElementById('btn-iniciar-rec').style.display = '';
  document.getElementById('btn-parar-rec').style.display = 'none';
  document.getElementById('gravacao-acoes').style.display = 'none';
  audioPreviewBlob = null;
}

// ——— Importar arquivo de áudio ———

var inputAudio = document.getElementById('input-audio');

document.getElementById('btn-importar').addEventListener('click', function() {
  inputAudio.click();
});

inputAudio.addEventListener('change', function() {
  if (!this.files || !this.files[0] || !cartaoEmEdicao) return;
  var reader = new FileReader();
  var id = cartaoEmEdicao;
  reader.onload = function(e) {
    var base64 = e.target.result;
    localStorage.setItem('audio_' + id, base64);
    desconectarAudio(id);
    audioMap[id] = new Audio(base64);
    conectarAudioGain(id);
    atualizarIndicador(id);
    fecharModal();
  };
  reader.readAsDataURL(this.files[0]);
  this.value = '';
});

// ——— Gravar com MediaRecorder ———

document.getElementById('btn-gravar').addEventListener('click', mostrarPainelGravacao);

document.getElementById('btn-iniciar-rec').addEventListener('click', function() {
  navigator.mediaDevices.getUserMedia({ audio: true })
    .then(function(stream) {
      audioChunks = [];
      audioPreviewBlob = null;

      var mimeType = 'audio/webm';
      if (typeof MediaRecorder.isTypeSupported === 'function') {
        if (!MediaRecorder.isTypeSupported('audio/webm') && MediaRecorder.isTypeSupported('audio/mp4')) {
          mimeType = 'audio/mp4';
        }
      }

      try {
        mediaRecorder = new MediaRecorder(stream, { mimeType: mimeType });
      } catch (e) {
        mediaRecorder = new MediaRecorder(stream);
      }

      mediaRecorder.ondataavailable = function(e) {
        if (e.data && e.data.size > 0) audioChunks.push(e.data);
      };

      mediaRecorder.onstop = function() {
        var mime = (mediaRecorder && mediaRecorder.mimeType) ? mediaRecorder.mimeType : 'audio/webm';
        audioPreviewBlob = new Blob(audioChunks, { type: mime });
        if (audioPreviewUrl) { try { URL.revokeObjectURL(audioPreviewUrl); } catch (e) {} }
        audioPreviewUrl = URL.createObjectURL(audioPreviewBlob);

        stream.getTracks().forEach(function(t) { t.stop(); });
        clearInterval(timerInterval);

        document.getElementById('gravacao-status').textContent = 'Gravação pronta!';
        document.getElementById('btn-parar-rec').style.display = 'none';
        document.getElementById('gravacao-acoes').style.display = '';
      };

      mediaRecorder.start();
      timerSegundos = 0;
      document.getElementById('gravacao-timer').textContent = '0s';
      document.getElementById('gravacao-status').textContent = 'Gravando...';
      document.getElementById('btn-iniciar-rec').style.display = 'none';
      document.getElementById('btn-parar-rec').style.display = '';

      timerInterval = setInterval(function() {
        timerSegundos++;
        document.getElementById('gravacao-timer').textContent = timerSegundos + 's';
        if (timerSegundos >= 10) {
          pararGravacaoForcar();
        }
      }, 1000);
    })
    .catch(function() {
      document.getElementById('gravacao-status').textContent = 'Erro: permissão de microfone negada';
    });
});

document.getElementById('btn-parar-rec').addEventListener('click', function() {
  pararGravacaoForcar();
});

document.getElementById('btn-ouvir-rec').addEventListener('click', function() {
  if (audioPreviewUrl) {
    var a = new Audio(audioPreviewUrl);
    a.play();
  }
});

document.getElementById('btn-salvar-rec').addEventListener('click', function() {
  if (!audioPreviewBlob || !cartaoEmEdicao) return;
  var id = cartaoEmEdicao;
  var reader = new FileReader();
  reader.onload = function(e) {
    var base64 = e.target.result;
    localStorage.setItem('audio_' + id, base64);
    desconectarAudio(id);
    audioMap[id] = new Audio(base64);
    conectarAudioGain(id);
    atualizarIndicador(id);
    fecharModal();
  };
  reader.readAsDataURL(audioPreviewBlob);
});

document.getElementById('btn-regravar').addEventListener('click', mostrarPainelGravacao);

function pararGravacaoForcar() {
  clearInterval(timerInterval);
  if (mediaRecorder && mediaRecorder.state === 'recording') {
    try { mediaRecorder.stop(); } catch (e) {}
  }
  mediaRecorder = null;
}

// ——— Remover áudio ———

document.getElementById('btn-remover').addEventListener('click', function() {
  if (!cartaoEmEdicao) return;
  var id = cartaoEmEdicao;
  localStorage.removeItem('audio_' + id);
  desconectarAudio(id);
  delete audioMap[id];
  atualizarIndicador(id);
  fecharModal();
});

// ——— Fechar modal ———

document.getElementById('btn-modal-cancelar').addEventListener('click', fecharModal);

document.getElementById('modal-backdrop').addEventListener('click', function(e) {
  if (e.target === this) fecharModal();
});

// ——— Filtros de categoria ———

var botoesFiltro = document.querySelectorAll('.filtro');
for (var fi = 0; fi < botoesFiltro.length; fi++) {
  (function(btn) {
    btn.addEventListener('click', function() {
      for (var j = 0; j < botoesFiltro.length; j++) {
        botoesFiltro[j].className = 'filtro';
      }
      btn.className = 'filtro ativo';
      renderCartoes(btn.getAttribute('data-categoria'));
    });
  })(botoesFiltro[fi]);
}

// ——— Modo edição ———

document.getElementById('btn-editar').addEventListener('click', function() {
  modoEdicao = !modoEdicao;
  this.textContent = modoEdicao ? 'Concluir' : 'Editar';
  this.className = modoEdicao ? 'ativo' : '';
  renderCartoes(categoriaAtual);
});

// ——— Inicialização ———

carregarAudios();
renderCartoes('todas');
