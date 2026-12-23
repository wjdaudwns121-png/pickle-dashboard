#!/usr/bin/env python3
"""주식 카드뉴스 10장 생성. 사용: python3 make_cards.py data.json 출력폴더
필요: pip install playwright pillow --break-system-packages; playwright install chromium
사진(Pexels 무료 라이선스)과 글꼴(npm)은 실행 때 작업 폴더(.assets)에 받는다. 로고는 넣지 않는다."""
import json, sys, subprocess, asyncio, html, pathlib, urllib.request
PHOTOS = {  # 키: Pexels 사진 ID
 'nyse':28958001,'nyse_day':37558796,'nyse_night':10780842,'chip':6755065,'cpu':37052613,'board':2182863,
 'bitcoin':7267507,'coin':29110760,'oil':16862261,'store':28846853,'seoul':38966645}
ROOT = pathlib.Path('.assets').resolve(); OUT = pathlib.Path(sys.argv[2]).resolve()
D = json.load(open(sys.argv[1], encoding='utf-8'))

def photo(k):
    k = str(k); i = PHOTOS.get(k) or int(k); f = ROOT/f'{k}.jpg'   # 목록에 없으면 Pexels 사진 ID(숫자)
    if not f.exists():
        subprocess.run(['curl','-sfL','-m','60','-o',str(f),f'https://images.pexels.com/photos/{i}/pexels-photo-{i}.jpeg?cs=tinysrgb&w=1600'],check=True)
    return f.as_uri()

def fonts():
    if not (ROOT/'node_modules/pretendard').exists():
        subprocess.run(['npm','i','--silent','--prefix',str(ROOT),'pretendard@1','@fontsource/playfair-display@5'],check=True)
    p=ROOT/'node_modules/pretendard/dist/public/static'; q=ROOT/'node_modules/@fontsource/playfair-display/files'
    css=''.join(f"@font-face{{font-family:P;font-weight:{w};src:url({(p/f'Pretendard-{n}.otf').as_uri()})}}" for w,n in ((400,'Regular'),(500,'Medium'),(700,'Bold'),(800,'ExtraBold')))
    css+=''.join(f"@font-face{{font-family:S;font-weight:{w};src:url({(q/f'playfair-display-latin-{w}-normal.woff2').as_uri()})}}" for w in (500,700))
    return css

CSS='''
*{box-sizing:border-box;margin:0;padding:0}
body{width:1080px;height:1350px;overflow:hidden;font-family:P;letter-spacing:-.02em;word-break:keep-all}
.c{position:relative;width:1080px;height:1350px;color:#fff;background:#2b1f17}
.bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:sepia(.35) saturate(.85)}
.sh{position:absolute;inset:0;background:linear-gradient(180deg,rgba(38,26,18,.72),rgba(38,26,18,.62) 40%,rgba(24,16,11,.9))}
.in{position:relative;height:100%;padding:84px 80px 70px;display:flex;flex-direction:column;align-items:center;text-align:center}
.light{color:#3d2c20;background:#f4ede2}.light .bg{opacity:.16}.light .sh{display:none}
.k{font-family:S;font-weight:700;font-size:66px;letter-spacing:0;line-height:1.15}
.ks{font-size:30px;font-weight:500;opacity:.8;margin-top:10px}
h1{font-size:112px;line-height:1.2;font-weight:800;letter-spacing:-.045em}
h2{font-size:68px;line-height:1.28;font-weight:800;margin-top:58px}
p{font-size:35px;line-height:1.65;font-weight:400;opacity:.93}
.big{font-family:S;font-weight:700;font-size:150px;line-height:1.1;letter-spacing:-.01em}
.up{color:#ff8b7a}.down{color:#8fbcff}.light .up{color:#c0392b}.light .down{color:#2458a8}
.circles{display:flex;gap:34px;justify-content:center}
.o{width:276px;height:276px;border-radius:50%;border:2px solid rgba(255,255,255,.55);background:rgba(20,12,8,.35);display:flex;flex-direction:column;justify-content:center;align-items:center;padding:16px}
.o small{font-size:27px;opacity:.85;line-height:1.35}.o b{font-size:46px;font-weight:800;margin-top:8px}
.row{display:flex;justify-content:space-between;align-items:center;width:100%;padding:27px 8px;border-bottom:2px solid rgba(255,255,255,.22);font-size:40px;font-weight:700;text-align:left}
.light .row{border-color:rgba(61,44,32,.2)}
.row span:last-child{text-align:right;font-weight:800}
.box{border:2px solid currentColor;padding:14px 34px;font-size:30px;font-weight:700}
.foot{margin-top:auto;width:100%;display:flex;justify-content:space-between;font-size:26px;opacity:.75;padding-top:20px}
'''
e=lambda s:html.escape(str(s)).replace('\n','<br>')
def tone(v): return 'down' if str(v).startswith('-') else 'up' if str(v).startswith('+') else ''

def body(s):
    t=s.get('type'); h=''
    if t=='cover':
        return (f'<div class="k">{e(s["kicker"])}</div><div class="ks">{e(D["date"])}</div>'
          f'<div style="margin:auto 0"><h1>{e(s["title"])}</h1><div class="big {tone(s["number"])}" style="font-size:230px;margin:26px 0">{e(s["number"])}</div>'
          f'<h2 style="margin:0">{e(s["sub"])}</h2></div><div class="box">넘겨서 10장 요약 →</div>')
    h=f'<div class="k">{e(s["kicker"])}</div>'
    if s.get('name'):
        h+=(f'<h2 style="margin-top:44px">{e(s["name"])}</h2><div class="big {tone(s["change"])}">{e(s["change"])}</div>'
            f'<p style="font-weight:700">{e(s["price"])}</p>')
    else: h+=f'<h2>{e(s["title"])}</h2>'
    h+='<div style="margin:auto 0;width:100%">'
    if s.get('rows'):
        h+=''.join(f'<div class="row"><span>{e(r[0])}</span><span class="{tone(r[1])}">{e(r[1])}</span></div>' for r in s['rows'])
    if s.get('text'): h+=f'<p style="margin-top:{40 if s.get("rows") else 0}px">{e(s["text"])}</p>'
    if s.get('circles'):
        h+='<div class="circles" style="margin-top:56px">'+''.join(f'<div class="o"><small>{e(a)}</small><b class="{tone(b)}">{e(b)}</b></div>' for a,b in s['circles'])+'</div>'
    return h+'</div>'

async def main():
    from playwright.async_api import async_playwright
    ROOT.mkdir(exist_ok=True); OUT.mkdir(parents=True,exist_ok=True); face=fonts()
    n=len(D['slides'])
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1080,'height':1350})
        for i,s in enumerate(D['slides'],1):
            f=ROOT/'slide.html'
            f.write_text(f'<meta charset="utf-8"><style>{face}{CSS}</style><div class="c {"light" if s.get("light") else ""}"><img class="bg" src="{photo(s["photo"])}"><div class="sh"></div>'
              f'<div class="in">{body(s)}<div class="foot"><span>@dailynewsforeveryone_</span><span>{e(s.get("note","투자 권유가 아닙니다"))}</span><span>{i}/{n}</span></div></div></div>',encoding='utf-8')
            await pg.goto(f.as_uri()); await pg.evaluate('document.fonts.ready')
            await pg.evaluate('Promise.all([...document.images].map(i=>i.decode()))')
            # 넘침 검사
            if await pg.evaluate("document.querySelector('.in').scrollHeight>1350"): print(f'경고: {i}번 카드 글이 넘침')
            await pg.screenshot(path=str(OUT/f'{i:02d}.jpg'),type='jpeg',quality=90)
        await b.close()
    print('완료',n,'장',OUT)
asyncio.run(main())
