// 대시보드용 공개 요약: 건수와 최근 항목 제목만 돌려줍니다(결과 본문은 제외).
const { readBoard, LABEL, STATUS } = require('./_board');

const scrub = (s) => String(s || '').replace(/T:\d{5,}-\d{5,}/g, '').slice(0, 60);

exports.handler = async () => {
  try {
    const { board } = await readBoard();
    const counts = {};
    ['pickle', 'vooy', 'claude'].forEach((w) => {
      counts[w] = { name: LABEL[w] };
      STATUS.forEach((s) => { counts[w][s] = board.tasks.filter((t) => t.to === w && t.status === s).length; });
    });
    const recent = board.tasks.slice(-6).reverse().map((t) => ({ id: t.id, to: LABEL[t.to], status: t.status, title: scrub(t.text), at: t.updated_at }));
    return { statusCode: 200, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' }, body: JSON.stringify({ counts, recent }) };
  } catch (e) {
    return { statusCode: 200, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ counts: null, recent: [] }) };
  }
};
