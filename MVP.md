# TDD — Comunicador Alternativo Infantil (MVP v0)

## 1. Visão geral

Aplicação web estática para auxiliar crianças não verbais a se comunicar através de cartões pictográficos com reprodução de áudio. Esta versão MVP é uma grade fixa de cartões pré-definidos, sem painel admin, destinada a demonstração para profissionais de CAA (fonoaudióloga e terapeuta ocupacional) e uso inicial em casa.

**Não há backend. Não há build. Arquivos estáticos servidos diretamente.**

---

## 2. Contexto de uso

- Duas crianças autistas não verbais, 6 e 8 anos
- Nível 2 e Nível 3 de suporte (classificação DSM-5)
- Usada pela mãe em casa como complemento à terapia CAA
- Dispositivo provável: tablet ou celular iOS antigo (iOS 10+)
- A mãe mostrará o app para a fono e T.O. em sessão para validar vocabulário e abordagem

---

## 3. Escopo do MVP v0

### O que está incluído

- Grade de cartões pictográficos com imagem + texto
- Toque no cartão → reprodução imediata do áudio
- Filtro por categoria (barra no topo)
- 11 cartões pré-definidos com áudios embutidos
- Layout responsivo, botões mínimo 120×120px
- Funciona offline após primeiro carregamento (todos os assets inline ou embutidos)

### O que NÃO está incluído nesta versão

- Painel admin
- Upload de imagem ou áudio
- Cadastro ou edição de cartões
- Autenticação
- Sincronização ou backend
- Gravação de áudio pelo browser
- Service Worker (adicionado pós-validação)

---

## 4. Cartões pré-definidos

| Categoria     | Nome      | Texto exibido | Arquivo de áudio        |
|---------------|-----------|---------------|-------------------------|
| Necessidades  | Água      | Água          | audio/agua.mp3          |
| Necessidades  | Comer     | Comer         | audio/comer.mp3         |
| Necessidades  | Banheiro  | Banheiro      | audio/banheiro.mp3      |
| Necessidades  | Dormir    | Dormir        | audio/dormir.mp3        |
| Entretenimento| TV        | TV            | audio/tv.mp3            |
| Entretenimento| Celular   | Celular       | audio/celular.mp3       |
| Entretenimento| Brinquedo | Brinquedo     | audio/brinquedo.mp3     |
| Social        | Mamãe     | Mamãe         | audio/mamae.mp3         |
| Social        | Ajuda     | Ajuda         | audio/ajuda.mp3         |
| Social        | Não       | Não           | audio/nao.mp3           |

Imagens: usar pictogramas do ARASAAC (https://arasaac.org) — licença Creative Commons NC.
Áudios: gravar voz humana (preferencialmente voz da mãe) em mp3, mono, 44.1kHz, ~5 segundos cada.

---

## 5. Estrutura de arquivos

```
/
├── index.html          ← app inteiro
├── style.css           ← estilos
├── app.js              ← lógica
├── img/
│   ├── agua.png
│   ├── comer.png
│   ├── banheiro.png
│   ├── dormir.png
│   ├── tv.png
│   ├── celular.png
│   ├── brinquedo.png
│   ├── mamae.png
│   ├── ajuda.png
│   └── nao.png
└── audio/
    ├── agua.mp3
    ├── comer.mp3
    ├── banheiro.mp3
    ├── dormir.mp3
    ├── tv.mp3
    ├── celular.mp3
    ├── brinquedo.mp3
    ├── mamae.mp3
    ├── ajuda.mp3
    └── nao.mp3
```

**Zero dependências externas. Zero bundler. Zero framework.**

---

## 6. Estrutura de dados (JS puro)

Os cartões são definidos como array estático em `app.js`:

```js
var cartoes = [
  {
    id: 'agua',
    nome: 'Água',
    categoria: 'necessidades',
    imagem: 'img/agua.png',
    audio: 'audio/agua.mp3'
  },
  // ... demais cartões
];
```

Categorias disponíveis: `'necessidades'`, `'entretenimento'`, `'social'`

---

## 7. Comportamento da interface

### 7.1 Tela principal

- Header fixo com nome do app e seletor de categoria
- Grade de cartões abaixo, scroll vertical se necessário
- Estado inicial: exibir todos os cartões (categoria "Tudo" selecionada)

### 7.2 Filtro de categoria

- Pills/botões no topo: **Tudo · Necessidades · Entretenimento · Social**
- Ao selecionar uma categoria, filtrar cartões sem recarregar a página
- Categoria ativa com destaque visual

### 7.3 Cartão

- Tamanho mínimo: 120×120px
- Conteúdo: imagem centralizada + texto abaixo
- Ao tocar (`touchend` no mobile, `click` no desktop):
  1. Feedback visual imediato (escala ou borda destacada, duração ~200ms)
  2. Reprodução do áudio associado
- Se outro áudio estiver tocando, parar e reproduzir o novo

### 7.4 Reprodução de áudio

**Crítico para iOS:** o `audio.play()` deve ser chamado **sincronamente** dentro do handler do evento de toque. Não pode haver `await`, `setTimeout` ou Promise antes do `.play()`.

Estratégia:
1. Na inicialização do app, criar um objeto `Audio` para cada cartão e fazer preload
2. No evento de toque, chamar `.play()` diretamente no objeto já carregado
3. Usar `audio.currentTime = 0` antes de `.play()` para reiniciar se já tocou

```js
// Correto — síncrono no evento de toque
cartaoEl.addEventListener('touchend', function(e) {
  e.preventDefault();
  var audio = audioMap[cartao.id];
  audio.currentTime = 0;
  audio.play();
});
```

---

## 8. Requisitos técnicos

### 8.1 Compatibilidade

| Browser            | Versão mínima | Status   |
|--------------------|---------------|----------|
| Safari iOS         | 10.0          | ✅ alvo  |
| Chrome Android     | 60+           | ✅       |
| Firefox            | 55+           | ✅       |
| Chrome Desktop     | 60+           | ✅       |

### 8.2 JavaScript

- Usar apenas **ES5** — sem arrow functions, sem `const/let`, sem template literals, sem módulos
- Sem `fetch`, sem Promises, sem async/await
- Sem frameworks (React, Vue, etc.)
- Sem bundler (Webpack, Vite, etc.)

```js
// ✅ ES5 correto
var nome = 'Água';
function renderCartao(cartao) { ... }
cartoes.forEach(function(cartao) { ... });

// ❌ ES6+ — não usar
const nome = 'Água';
const renderCartao = (cartao) => { ... };
cartoes.forEach(cartao => { ... });
```

### 8.3 CSS

- Sem CSS custom properties (variáveis) — iOS 10 Safari tem suporte parcial e bugado
- Usar valores fixos para cores e tamanhos
- Flexbox e Grid: usar com cuidado — preferir Flexbox (mais compatível no iOS 10)
- `-webkit-` prefixes onde necessário para iOS

### 8.4 Performance

- Tempo entre toque e início do áudio: < 300ms
- Imagens: máximo 100KB cada (PNG ou JPG, dimensão recomendada 200×200px)
- Áudios: máximo 100KB cada (mp3, mono, 44.1kHz, ~5s)
- Página deve carregar e ser utilizável em menos de 3s em 3G

### 8.5 Layout responsivo

- Mobile first
- Grade: 2 colunas em telas até 480px, 3 colunas acima
- Cartão: mínimo 120×120px, máximo 160×160px
- Fonte do texto do cartão: mínimo 16px, negrito
- Header: altura fixa 56px, posição fixa no topo

---

## 9. Acessibilidade

- Atributo `alt` descritivo em todas as imagens
- Área de toque mínima 120×120px (RNF003)
- Contraste de texto: mínimo 4.5:1 (WCAG AA)
- Sem dependência de gestos complexos — apenas toque simples
- Sem elementos que piscam ou animações longas

---

## 10. Não funcionais

| ID     | Requisito                            | Meta                          |
|--------|--------------------------------------|-------------------------------|
| RNF001 | Compatibilidade                      | Safari iOS 10+, Chrome, Firefox |
| RNF002 | Latência de resposta ao toque        | < 300ms para início do áudio  |
| RNF003 | Tamanho mínimo de botão              | 120×120px                     |
| RNF004 | Sem APIs modernas bloqueantes        | Apenas ES5 + APIs do iOS 10   |
| RNF005 | Peso total da página                 | < 5MB (imagens + áudios)      |
| RNF006 | Sem dependência de servidor em uso   | Funciona com arquivo local    |

---

## 11. O que validar com as terapeutas

Esta versão é intencionalmente simples para permitir feedback antes de construir mais. Pontos a validar na sessão:

1. **Vocabulário** — os 11 cartões são adequados para os dois perfis? Faltam palavras prioritárias?
2. **Sistema de símbolos** — as terapeutas já usam ARASAAC ou outro sistema (PCS, Widgit)? Os pictogramas devem ser os mesmos da terapia.
3. **Quantidade de itens** — grade com 11 itens é adequada para o nível 3? Pode ser muito estímulo visual.
4. **Voz nos áudios** — voz da mãe ou voz neutra? Voz familiar pode facilitar a associação.
5. **Dois perfis** — faz sentido ter grades separadas para cada criança no mesmo app?

---

## 12. Próximos passos pós-validação

Após feedback das terapeutas, a próxima versão (MVP v1) pode incluir:

- Painel admin com senha para a mãe gerenciar cartões
- Upload de imagem e áudio personalizados
- Dois perfis (um por criança)
- Service Worker para offline completo (iOS 11.3+)
- Exportação de backup em JSON