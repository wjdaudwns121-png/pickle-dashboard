// 오이피클·부이가 작업 결과를 보고하는 주소.
// POST {"id":"T-0001","status":"진행|완료|막힘","result":"한 줄 결과"}
// 헤더 Authorization: Bearer <BOARD_REPORT_TOKEN>
const { mutate, updateTask, LABEL, STATUS } = require('./_board');

async function notify(text) {
  const chat = process.env.TELEGRAM_CHAT_ID;
  if (!chat || !process.env.TELEGRAM_BOT_TOKEN) return;
  await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chat_id: chat, text: text.slice(0, 3800) }),
  });
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: 'POST only' };
  const auth = event.headers.authorization || '';
  if (!process.env.BOARD_REPORT_TOKEN || auth !== `Bearer ${process.env.BOARD_REPORT_TOKEN}`) return { statusCode: 401, body: 'no' };
  let b;
  try { b = JSON.parse(event.body || '{}'); } catch (e) { return { statusCode: 400, body: 'bad json' }; }
  if (!/^T-\d+$/.test(String(b.id || '')) || STATUS.indexOf(b.status) === -1) return { statusCode: 400, body: 'bad id/status' };
  try {
    const t = await mutate((board) => updateTask(board, b.id, b.status, b.result == null ? null : b.result), `${b.id} ${b.status}`);
    if (!t) return { statusCode: 404, body: 'not found' };
    await notify(`✅ ${t.id} [${LABEL[t.to]}] ${t.status}${t.result ? '\n' + t.result : ''}`);
    return { statusCode: 200, body: JSON.stringify({ ok: true, id: t.id, status: t.status }) };
  } catch (e) {
    return { statusCode: 500, body: 'error' };
  }
};
