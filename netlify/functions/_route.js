// 명령을 누구에게 줄지 정합니다. 기본은 분담표 규칙(무료·즉시),
// ANTHROPIC_API_KEY가 있으면 클로드가 직접 쪼개고 분배합니다.
const ROLES = `담당 분담표:
- 카드뉴스 제작: vooy(부이)
- 인스타그램 게시(22:30): pickle(오이피클)
- 쿠팡 리뷰 작성·수정: vooy(부이)
- 블로그, 체험단, 앱테크, 경품 응모, 포인트 관리: pickle(오이피클)
- 현황판(대시보드)·명령 창구·분배: claude(클로드)`;

const RULES = [
  { to: 'claude', re: /현황판|대시보드|디자인|창구|게시판|분담/ },
  { to: 'vooy', re: /카드\s?뉴스|쿠팡|리뷰/ },
  { to: 'pickle', re: /인스타|블로그|체험단|앱테크|응모|포인트|설문|핫딜|발행/ },
];

function mentionTarget(text) {
  if (/^\s*(\/전체|@전체)/.test(text)) return { all: true, text: text.replace(/^\s*(\/전체|@전체)\s*/, '') };
  const m = /^\s*@(피클|오이피클|pickle|부이|vooy|클로드|claude)(?=\s|$)\s*/i.exec(text);
  if (!m) return null;
  const k = m[1].toLowerCase();
  const to = /피클|pickle/.test(k) ? 'pickle' : /부이|vooy/.test(k) ? 'vooy' : 'claude';
  return { to, text: text.slice(m[0].length) };
}

function routeByRules(text) {
  const tag = mentionTarget(text);
  if (tag && tag.all) return { tasks: ['pickle', 'vooy'].map((to) => ({ to, text: tag.text })), reply: '' };
  if (tag) return { tasks: [{ to: tag.to, text: tag.text }], reply: '' };
  const hits = [];
  RULES.forEach((r) => { if (r.re.test(text) && hits.indexOf(r.to) === -1) hits.push(r.to); });
  if (!hits.length) {
    return { tasks: [], reply: '누가 할지 모르겠어요. 앞에 @피클 / @부이 / @클로드 / @전체 를 붙여 주세요.' };
  }
  // 한 문장에 여러 영역이 섞이면 모두에게 같은 지시를 보내되, 분배가 필요하니 LLM 모드를 권장
  return { tasks: hits.map((to) => ({ to, text })), reply: hits.length > 1 ? '여러 영역이 섞여 있어 각자에게 같은 내용을 보냈어요.' : '' };
}

async function routeByClaude(text) {
  const system = `너는 비서실 대장이다. 사용자의 명령을 담당자별 작업으로 나눠라.
${ROLES}
규칙:
- 반드시 JSON만 출력한다. 형식: {"tasks":[{"to":"pickle|vooy|claude","text":"한 줄 지시(한국어)"}],"reply":"사용자에게 보낼 한 줄"}
- 한 담당자의 일이 겹치지 않게 나누고, 분담표에 없는 일은 가장 가까운 담당에게 준다.
- 사용자가 승인·확인을 해야 하는 일은 지시에 포함하지 말고 reply에 적는다.
- 비밀번호, 계정, 주소 같은 민감정보는 지시에 넣지 않는다.
- 최대 4개 작업.`;
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5', max_tokens: 600, system, messages: [{ role: 'user', content: text }] }),
  });
  if (!r.ok) throw new Error('claude ' + r.status);
  const j = await r.json();
  const raw = (j.content || []).map((c) => c.text || '').join('');
  const m = /\{[\s\S]*\}/.exec(raw);
  if (!m) throw new Error('claude json');
  const out = JSON.parse(m[0]);
  const tasks = (Array.isArray(out.tasks) ? out.tasks : [])
    .filter((t) => t && ['pickle', 'vooy', 'claude'].indexOf(t.to) !== -1 && t.text)
    .slice(0, 4)
    .map((t) => ({ to: t.to, text: String(t.text).slice(0, 300) }));
  return { tasks, reply: String(out.reply || '').slice(0, 300) };
}

async function route(text) {
  if (mentionTarget(text)) return routeByRules(text); // 사용자가 직접 지정하면 그대로
  if (process.env.ANTHROPIC_API_KEY) {
    try { return await routeByClaude(text); } catch (e) { /* 실패하면 규칙으로 */ }
  }
  return routeByRules(text);
}

module.exports = { route, ROLES };
