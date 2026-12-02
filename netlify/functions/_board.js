// 명령 게시판(GitHub ops-board 브랜치의 ops/board.json) 읽기·쓰기 공용 코드.
// 토큰은 Netlify 환경변수에서만 읽습니다. 코드·저장소에 넣지 마세요.
const REPO = process.env.GITHUB_REPO || 'wjdaudwns121-png/pickle-dashboard';
const BRANCH = process.env.GITHUB_BOARD_BRANCH || 'ops-board';
const PATH = 'ops/board.json';
const API = `https://api.github.com/repos/${REPO}/contents/${PATH}`;

function headers() {
  return {
    Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'pickle-boss-bot',
    'X-GitHub-Api-Version': '2022-11-28',
  };
}

async function readBoard() {
  const r = await fetch(`${API}?ref=${encodeURIComponent(BRANCH)}`, { headers: headers() });
  if (!r.ok) throw new Error('board read ' + r.status);
  const j = await r.json();
  const board = JSON.parse(Buffer.from(j.content, 'base64').toString('utf8'));
  if (!Array.isArray(board.tasks)) board.tasks = [];
  if (!board.next_id) board.next_id = board.tasks.length + 1;
  return { board, sha: j.sha };
}

async function writeBoard(board, sha, message) {
  const body = {
    message: `${message} [skip ci]`,
    content: Buffer.from(JSON.stringify(board, null, 2) + '\n', 'utf8').toString('base64'),
    sha,
    branch: BRANCH,
  };
  const r = await fetch(API, { method: 'PUT', headers: { ...headers(), 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (r.status === 409 || r.status === 422) return false; // 동시에 바뀜 → 다시 시도
  if (!r.ok) throw new Error('board write ' + r.status);
  return true;
}

// 읽기 → 수정 → 쓰기를 충돌 시 3번까지 반복
async function mutate(fn, message) {
  for (let i = 0; i < 3; i++) {
    const { board, sha } = await readBoard();
    const out = fn(board);
    if (await writeBoard(board, sha, message)) return out;
  }
  throw new Error('board conflict');
}

const WHO = ['pickle', 'vooy', 'claude'];
const LABEL = { pickle: '오이피클', vooy: '부이', claude: '클로드' };
const STATUS = ['대기', '진행', '완료', '막힘'];
const pad = (n) => String(n).padStart(4, '0');
const nowKst = () => new Date(Date.now() + 9 * 3600000).toISOString().replace('T', ' ').slice(0, 16) + ' KST';

function addTasks(board, items) {
  const created = [];
  items.forEach((it) => {
    const t = {
      id: 'T-' + pad(board.next_id++),
      to: it.to,
      text: String(it.text || '').slice(0, 500),
      status: '대기',
      created_at: nowKst(),
      updated_at: nowKst(),
      result: '',
    };
    board.tasks.push(t);
    created.push(t);
  });
  // 오래된 완료 건은 200개까지만 유지
  const done = board.tasks.filter((t) => t.status === '완료');
  if (done.length > 200) {
    const drop = new Set(done.slice(0, done.length - 200).map((t) => t.id));
    board.tasks = board.tasks.filter((t) => !drop.has(t.id));
  }
  return created;
}

function updateTask(board, id, status, result) {
  const t = board.tasks.find((x) => x.id === id);
  if (!t) return null;
  if (STATUS.includes(status)) t.status = status;
  if (result != null) t.result = String(result).slice(0, 500);
  t.updated_at = nowKst();
  return t;
}

module.exports = { readBoard, mutate, addTasks, updateTask, WHO, LABEL, STATUS, nowKst };
