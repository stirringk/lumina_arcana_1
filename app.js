const topics = {
  daily: {
    title: '오늘의 조언', icon: '☼',
    slots: [['오늘의 초점','오늘 일정에서 이 카드가 떠오르는 순간을 하나 골라 보세요.']],
    lens: '하루를 돌아볼 때 이 주제와 연결되는 순간을 하나 찾아보세요.'
  },
  love: {
    title: '연애·관계', icon: '♡',
    slots: [['내 마음','최근 상대와 함께 있을 때 어떤 순간에 이런 마음이 들었나요?'],['관계의 흐름','최근 나눈 대화나 약속 중 이 카드와 닮은 일이 있었나요?'],['다음 대화','이 카드가 짚은 문제를 이야기한다면 어떤 말로 시작할 수 있을까요?']],
    lens: '내가 바라는 점을 상대가 대답할 수 있는 질문으로 바꿔 보세요.'
  },
  work: {
    title: '일·학업', icon: '✧',
    slots: [['현재 상황','최근 일이나 공부에서 무엇이 이 카드와 가장 닮았나요?'],['막히는 지점','시간, 정보, 협업 중에서 지금 가장 먼저 풀어야 할 문제가 무엇인지 짚어 보세요.'],['활용할 자원','이 상황에서 바로 도움을 받을 수 있는 사람이나 자료가 있나요?'],['다음 실행','이번 주에 달력에 넣을 수 있는 작은 행동 하나를 정해 보세요.']],
    lens: '다음 행동을 이번 주에 해 볼 수 있는 크기로 줄이고, 끝냈다고 판단할 기준을 정해 보세요.'
  },
  money: {
    title: '금전·재정', icon: '◇',
    slots: [['현재의 자원','이번 달에 이미 잡힌 지출을 빼고 얼마를 쓸 수 있는지 확인해 보세요.'],['놓치기 쉬운 부분','최근 한 달 내역에서 생각보다 자주 나간 비용이 있나요?'],['정리할 우선순위','이번 달에 유지할 지출과 다시 살펴볼 지출을 하나씩 골라 보세요.']],
    lens: '최근의 수입과 지출 기록에서 점검할 항목을 하나 골라 보세요.'
  },
  choice: {
    title: '선택·갈림길', icon: '☽',
    slots: [['선택의 핵심','두 선택지 중 어느 쪽이든 꼭 지키고 싶은 조건을 하나 적어 보세요.'],['첫 번째 선택지','첫 번째를 고르면 실제로 얻는 것과 감수할 부담을 하나씩 적어 보세요.'],['두 번째 선택지','두 번째도 같은 기준으로 비교해 보세요.'],['놓치기 쉬운 조건','결정하기 전에 추측으로 남겨 둔 사실 하나를 확인해 보세요.'],['결정의 기준','이 카드를 참고해 한 달 뒤에도 납득할 수 있는 기준을 한 문장으로 적어 보세요.']],
    lens: '두 선택지 모두에 같은 기준을 적용한 뒤, 더 확인해야 할 사실을 하나 정해 보세요.'
  },
  general: {
    title: '자유 질문', icon: '✦',
    slots: [['지금의 흐름','최근 이 고민이 가장 크게 느껴졌던 상황을 떠올려 보세요.'],['놓치고 있는 점','확인한 사실과 아직 추측하고 있는 부분을 나눠 보세요.'],['다음 걸음','내가 직접 바꿀 수 있는 일 중 오늘 시작할 수 있는 것 하나를 골라 보세요.']],
    lens: '내가 바꿀 수 있는 부분을 찾아 이번 주에 해 볼 행동 하나로 좁혀 보세요.'
  }
};

const byId = id => document.getElementById(id);
const form = byId('question-form');
const question = byId('question');
const selection = byId('selection');
const results = byId('results');
const choices = byId('choices');
const reveal = byId('reveal');
let reading;

// Resolve recognizable question intents in priority order when auto is selected.
function classify(value) {
  if (/(갈림길|비교|중에|선택지|고민 중|어느 쪽|할까.{0,25}할까|할지.{0,25}할지|할까요.{0,15}아니면)/.test(value)) return 'choice';
  if (/(연애|짝사랑|재회|이별|애인|남친|여친|좋아하|썸|연인|결혼|가족|친구|관계)/.test(value)) return 'love';
  if (/(이직|취업|직장|회사|커리어|업무|시험|학업|공부|면접|진로|프로젝트|학교)/.test(value)) return 'work';
  if (/(금전|재정|저축|돈|수입|지출|투자|월급|대출|부채|소비)/.test(value)) return 'money';
  if (/(오늘|하루|데일리)/.test(value) || !value) return 'daily';
  return 'general';
}

const baseRoles = {
  daily: ['action'], love: ['observe', 'obstacle', 'action'],
  work: ['observe', 'obstacle', 'support', 'action'],
  money: ['observe', 'obstacle', 'action'],
  choice: ['observe', 'option', 'option', 'obstacle', 'action'],
  general: ['observe', 'obstacle', 'action']
};
const extraSlots = [
  ['이전의 영향', '이 고민이 커지기 시작했을 때 어떤 일이 있었는지 떠올려 보세요.', 'observe'],
  ['내가 바라는 것', '지금 이 문제를 풀었을 때 가장 달라졌으면 하는 것을 한 문장으로 적어 보세요.', 'observe'],
  ['내가 바꿀 수 있는 것', '상대의 결정이나 외부 상황과 별개로 내가 직접 정할 수 있는 부분을 찾아보세요.', 'support'],
  ['주변 조건', '결정에 영향을 주는 일정, 비용, 다른 사람의 역할 중 하나를 실제로 확인해 보세요.', 'obstacle'],
  ['도움을 받을 곳', '혼자 해결하려던 일 중 누구에게 무엇을 물어보면 풀릴지 적어 보세요.', 'support'],
  ['앞으로의 흐름', '지금 방식을 계속한다면 가까운 시일 안에 어떤 변화가 보일지 살펴보세요.', 'direction'],
  ['다시 판단할 신호', '어떤 일이 생기면 계획을 다시 살펴볼지 미리 정해 보세요.', 'direction'],
  ['작게 시험할 방법', '결정을 확정하기 전에 가장 되돌리기 쉬운 방법으로 시험해 보세요.', 'support']
];

function recommendDepth(value) {
  const questions = value.match(/[?？]|(?:어떻|어떨까|어느 쪽|언제|왜|무엇을|할지|할까|괜찮을지)/g) ?? [];
  const clauses = value.split(/[?？\n]|그리고|아니면|동시에|뿐만 아니라|또한/).filter(part => part.trim());
  if (clauses.length >= 3 && questions.length >= 3) return 'full';
  if ((clauses.length >= 2 && questions.length >= 2) || /복잡|종합적|자세히|장기적|여러 가지/.test(value)) return 'deep';
  return 'standard';
}

const topicOptions = [['auto', '☾', '자동 선택'], ...Object.entries(topics).map(([key, topic]) => [key, topic.icon, topic.title])];
for (const [key, icon, title] of topicOptions) {
  const label = document.createElement('label');
  label.className = 'topic';
  const radio = document.createElement('input');
  radio.type = 'radio';
  radio.name = 'topic';
  radio.value = key;
  radio.checked = key === 'auto';
  label.append(radio, `${icon}  ${title}`);
  byId('topics').append(label);
}

function activeSpread() {
  const fields = new FormData(form);
  const value = question.value.trim();
  const manual = fields.get('topic');
  const key = manual === 'auto' ? classify(value) : manual;
  const topic = topics[key];
  const depth = fields.get('depth') === 'auto' ? recommendDepth(value) : fields.get('depth');
  const slots = topic.slots.map((slot, index) => [...slot, baseRoles[key][index]]);
  if (depth !== 'standard') {
    const target = depth === 'full' ? 10 : 7;
    if (slots.length === 1) {
      slots[0][2] = 'observe';
      slots.push(['다음 행동', '오늘 시작할 수 있는 작은 행동 하나를 골라 보세요.', 'action']);
    }
    const additions = extraSlots.slice(0, target - slots.length);
    if (!additions.includes(extraSlots[5])) additions[additions.length - 1] = extraSlots[5];
    slots.splice(-1, 0, ...additions);
  }
  return {key, topic, slots, depth, question: value};
}

function describeSpread() {
  const {topic, slots, depth} = activeSpread();
  const count = document.createElement('strong');
  count.textContent = `${slots.length}장`;
  const depthLabel = {standard: '기본', deep: '심층', full: '상세'}[depth];
  byId('spread').replaceChildren(count, ` · ${topic.title} · ${depthLabel} 배열 · ${slots.map(([name]) => name).join(' / ')}`);
}

function shuffle(cards) {
  const pool = [...cards];
  for (let index = pool.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [pool[index], pool[other]] = [pool[other], pool[index]];
  }
  return pool;
}

function updateSelection() {
  const required = reading.slots.length;
  const selected = reading.selected.length;
  const next = reading.slots[selected]?.[0];
  byId('pick-progress').textContent = next
    ? `${selected} / ${required}장 선택 · 다음 카드 — ${next}`
    : `${selected} / ${required}장 선택 · 리딩을 확인할 수 있어요.`;
  reveal.disabled = selected !== required;
  Array.from(choices.children).forEach((button, index) => {
    const order = reading.selected.indexOf(index);
    button.setAttribute('aria-pressed', String(order !== -1));
    button.textContent = order === -1 ? '' : String(order + 1);
    button.setAttribute('aria-label', order === -1 ? `카드 ${index + 1}` : `카드 ${index + 1}, ${reading.slots[order][0]}에 선택됨`);
    button.disabled = order === -1 && selected === required;
  });
}

form.addEventListener('input', describeSpread);
form.addEventListener('submit', event => {
  event.preventDefault();
  reading = {
    ...activeSpread(),
    pool: shuffle(deck).map(card => ({...card, flipped: Math.random() < 0.35})),
    selected: []
  };
  choices.replaceChildren();
  reading.pool.forEach((_, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'card-back tarot-art';
    button.addEventListener('click', () => {
      const order = reading.selected.indexOf(index);
      if (order === -1) reading.selected.push(index);
      else reading.selected.splice(order, 1);
      updateSelection();
    });
    choices.append(button);
  });
  results.hidden = true;
  selection.hidden = false;
  updateSelection();
  byId('pick-title').focus();
});

reveal.addEventListener('click', () => {
  const {key, topic, slots, question: askedQuestion, selected, pool} = reading;
  const cards = selected.map(index => pool[index]);
  byId('asked').textContent = reading.question ? `“${reading.question}”` : topic.title;
  const articles = cards.map((card, index) => {
    const slot = slots[index];
    const [position] = slot;
    const article = document.createElement('article');
    article.className = 'interpretation';
    const face = document.createElement('div');
    face.className = `card-face${card.flipped ? ' card-face--reversed' : ''}`;
    face.setAttribute('aria-hidden', 'true');
    const artwork = document.createElement('div');
    artwork.className = `card-face__art tarot-art tarot-art--${card.art}`;
    const mark = document.createElement('span');
    mark.className = 'card-face__mark';
    mark.textContent = card.mark;
    face.append(artwork, mark);
    const label = document.createElement('p');
    label.className = 'position';
    label.textContent = `${position} · ${card.flipped ? '역방향' : '정방향'}`;
    const title = document.createElement('h3');
    title.textContent = card.name;
    const notes = document.createElement('dl');
    notes.className = 'meaning';
    for (const [heading, copy] of [
      ['전통 카드 속 장면', describeCard(card)],
      [card.flipped ? '역방향이라면' : '그림이 말하는 뜻', plainMeaning(card)],
      ['내 질문에서는', questionReading(card, slot, key, askedQuestion)]
    ]) {
      const term = document.createElement('dt');
      term.textContent = heading;
      const detail = document.createElement('dd');
      detail.textContent = copy;
      notes.append(term, detail);
    }
    article.append(face, label, title, notes);
    return article;
  });
  byId('interpretations').replaceChildren(...articles);
  const summary = summarizeReading(cards, slots, key, askedQuestion).map(([heading, copy]) => {
    const paragraph = document.createElement('p');
    const title = document.createElement('strong');
    title.textContent = heading;
    paragraph.append(title, document.createElement('br'), copy);
    return paragraph;
  });
  byId('summary').replaceChildren(...summary);
  selection.hidden = true;
  results.hidden = false;
  byId('result-title').focus();
});

byId('reset').addEventListener('click', () => {
  results.hidden = true;
  form.reset();
  describeSpread();
  question.focus();
});

describeSpread();
