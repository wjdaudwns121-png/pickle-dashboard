// 텔레그램 웹훅: 사용자의 명령 → 분배 → 게시판 기록 → 텔레그램 알림
const { mutate, readBoard, addTasks, updateTask, LABEL, STATUS } = require('./_board');
const { route } = require('./_route');

const OK = { statusCode: 200, body: 'ok' };

async function send(chatId, text, replyTo) {
  await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text: text.slice(0, 3800), reply_to_message_id: replyTo, allow_sending_without_reply: true }),
  });
}

function summarize(board) {
  const lines = [];
  ['pickle', 'vooy', 'claude'].forEach((who) => {
    const mine = board.tasks.filter((t) => t.to === who);
    const c = {};
    STATUS.forEach((s) => { c[s] = mine.filter((t) => t.status === s).length; });
    lines.push(`${LABEL[who]}: 대기 ${c['대기']} · 진행 ${c['진행']} · 막힘 ${c['막힘']} · 완료 ${c['완료']}`);
  });
  const open = board.tasks.filter((t) => t.status !== '완료').slice(-8);
  if (open.length) lines.push('', ...open.map((t) => `${t.id} [${LABEL[t.to]}] ${t.status} · ${t.text}`));
  return lines.join('\n');
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: 'POST only' };
  // 텔레그램이 보낸 요청인지 확인
  const secret = event.headers['x-telegram-bot-api-secret-token'];
  if (!process.env.TELEGRAM_WEBHOOK_SECRET || secret !== process.env.TELEGRAM_WEBHOOK_SECRET) return { statusCode: 401, body: 'no' };

  let upd;
  try { upd = JSON.parse(event.body || '{}'); } catch (e) { return OK; }
  const msg = upd.message || upd.edited_message;
  if (!msg || !msg.text || !msg.from) return OK;
  // 사용자 본인만 명령 가능
  if (String(msg.from.id) !== String(process.env.TELEGRAM_ALLOWED_USER_ID)) return OK;
  if (process.env.TELEGRAM_CHAT_ID && String(msg.chat.id) !== String(process.env.TELEGRAM_CHAT_ID)) return OK;

  const chat = msg.chat.id, mid = msg.message_id;
  const text = msg.text.trim();
  try {
    if (/^\/(상태|status)(?=\s|$)/.test(text)) {
      const { board } = await readBoard();
      await send(chat, summarize(board), mid);
      return OK;
    }
    const d = /^\/(완료|진행|막힘|대기)\s+(T-\d+)\s*(.*)$/.exec(text);
    if (d) {
      const t = await mutate((b) => updateTask(b, d[2], d[1], d[3] || null), `${d[2]} ${d[1]}`);
      await send(chat, t ? `${t.id} → ${t.status}` : `${d[2]} 번호를 찾지 못했어요.`, mid);
      return OK;
    }
    if (/^\/(도움말|help|start)(?=\s|$)/.test(text)) {
      await send(chat, '명령 예시\n- @부이 카드뉴스 오늘 주제 정해서 제작\n- @피클 블로그 임시저장 2건 정리\n- @전체 현황 한 줄씩 보고\n- 그냥 쓰면 분담표대로 나눠요\n- /상태 : 게시판 현황\n- /완료 T-0001 결과 : 수동 완료 처리', mid);
      return OK;
    }
    const plan = await route(text);
    if (!plan.tasks.length) { await send(chat, plan.reply || '지시할 내용을 찾지 못했어요.', mid); return OK; }
    const created = await mutate((b) => addTasks(b, plan.tasks), `지시 ${plan.tasks.length}건`);
    const out = created.map((t) => `📌 ${t.id} → ${LABEL[t.to]}\n${t.text}`).join('\n\n');
    await send(chat, out + (plan.reply ? `\n\n${plan.reply}` : '') + '\n\n끝나면 게시판에 결과를 적고 알려 주세요.', mid);
  } catch (e) {
    await send(chat, '처리 중 오류가 났어요. 잠시 뒤 다시 시도해 주세요.', mid);
  }
  return OK;
};
