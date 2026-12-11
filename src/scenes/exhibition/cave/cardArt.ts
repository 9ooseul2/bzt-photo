/* eslint-disable */
// @ts-nocheck — 시안(cards.js)에서 그대로 옮긴 그림 코드. 캔버스에 트럼프 카드를 직접 그린다.
/**
 * 마술쇼 동굴 바깥에 붙이는 큰 트럼프 카드 그림.
 * 킹 · 퀸은 전통 카드 그림 스타일로 직접 그렸고, 조커는 특정 회사 그림을 복제하지 않고 새로 디자인했다
 * (세 갈래 방울 모자 어릿광대 + 하트 카드 부채). kind: 'HA','H7','H3','H9','H5','HK','HQ','J'
 */
const FONT = "'Noto Serif CJK KR','Noto Serif KR',serif"
const RED = '#d4202c', YEL = '#f2c12e', BLK = '#161616', BLU = '#2f5fae', SKIN = '#fdf3e7', WHT = '#ffffff'
function heart(g, x, y, s, flip = false) {
  g.save(); g.translate(x, y); if (flip) g.rotate(Math.PI); g.beginPath()
  g.moveTo(0, s * 0.42); g.bezierCurveTo(-s * 0.62, -s * 0.05, -s * 0.36, -s * 0.62, 0, -s * 0.24)
  g.bezierCurveTo(s * 0.36, -s * 0.62, s * 0.62, -s * 0.05, 0, s * 0.42); g.fill(); g.restore()
}
function index(g, w, h, lab) {
  g.fillStyle = RED; g.textAlign = 'center'; g.textBaseline = 'alphabetic'
  for (const flip of [false, true]) {
    g.save(); if (flip) { g.translate(w, h); g.rotate(Math.PI) }
    g.font = `700 ${w * 0.15}px ${FONT}`; g.fillText(lab, w * 0.1, h * 0.105); heart(g, w * 0.1, h * 0.15, w * 0.085)
    g.restore()
  }
}
const PIPS = { 3: [[.5, .2], [.5, .5], [.5, .8]], 5: [[.3, .2], [.7, .2], [.5, .5], [.3, .8], [.7, .8]], 7: [[.3, .2], [.7, .2], [.5, .35], [.3, .5], [.7, .5], [.3, .8], [.7, .8]], 9: [[.3, .2], [.7, .2], [.3, .4], [.7, .4], [.5, .5], [.3, .6], [.7, .6], [.3, .8], [.7, .8]] }
// 반쪽 인물: (0,0)~(fw,fh) 안에 그리고 아래 반쪽은 180도 돌려 반복
function courtHalf(g, fw, fh, king) {
  const cx = fw * 0.5, line = fw * 0.008
  g.lineWidth = line; g.strokeStyle = BLK; g.lineJoin = 'round'
  const P = (pts, fill) => { g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x * fw, y * fh)); g.closePath(); g.fillStyle = fill; g.fill(); g.stroke() }
  // 옷 (어깨 → 가운데선까지 넓게)
  P([[0.1, 0.58], [0.9, 0.58], [1, 1], [0, 1]], RED)
  P([[0.0, 0.66], [0.22, 0.6], [0.34, 1], [0, 1]], BLK)
  P([[1.0, 0.66], [0.78, 0.6], [0.66, 1], [1, 1]], king ? BLU : BLK)
  // 노란 무늬 띠 + 점
  P([[0.04, 0.72], [0.2, 0.66], [0.28, 0.98], [0.1, 0.98]], YEL)
  g.fillStyle = RED; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc((0.12 + i * 0.03) * fw, (0.74 + i * 0.05) * fh, fw * 0.012, 0, 7); g.fill() }
  P([[0.96, 0.72], [0.8, 0.66], [0.72, 0.98], [0.9, 0.98]], YEL)
  g.fillStyle = BLK; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc((0.88 - i * 0.03) * fw, (0.74 + i * 0.05) * fh, fw * 0.012, 0, 7); g.fill() }
  // 가운데 세로 띠 (흰 바탕 + 그리스 무늬 느낌)
  for (const x0 of [0.36, 0.56]) {
    P([[x0, 0.6], [x0 + 0.08, 0.6], [x0 + 0.08, 1], [x0, 1]], WHT)
    g.strokeStyle = king ? BLU : BLK; g.lineWidth = line * 1.2
    for (let y = 0.63; y < 0.98; y += 0.05) { g.beginPath(); g.moveTo((x0 + 0.015) * fw, y * fh); g.lineTo((x0 + 0.065) * fw, y * fh); g.lineTo((x0 + 0.065) * fw, (y + 0.03) * fh); g.lineTo((x0 + 0.03) * fw, (y + 0.03) * fh); g.stroke() }
    g.strokeStyle = BLK; g.lineWidth = line
  }
  P([[0.44, 0.6], [0.56, 0.6], [0.56, 1], [0.44, 1]], king ? RED : BLK)
  g.fillStyle = YEL; for (let y = 0.66; y < 1; y += 0.08) { g.beginPath(); g.arc(cx, y * fh, fw * 0.018, 0, 7); g.fill() }
  // 옷깃
  P([[0.2, 0.56], [0.8, 0.56], [0.72, 0.64], [0.28, 0.64]], YEL)
  g.fillStyle = RED; for (let x = 0.3; x < 0.72; x += 0.06) { g.beginPath(); g.arc(x * fw, 0.6 * fh, fw * 0.01, 0, 7); g.fill() }
  // 머리카락 / 수염
  if (king) {
    P([[0.3, 0.2], [0.24, 0.42], [0.3, 0.52], [0.36, 0.44]], WHT); P([[0.7, 0.2], [0.76, 0.42], [0.7, 0.52], [0.64, 0.44]], WHT)
    P([[0.38, 0.42], [0.62, 0.42], [0.6, 0.55], [0.5, 0.58], [0.4, 0.55]], WHT)
    g.strokeStyle = BLU; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo((0.41 + i * 0.035) * fw, 0.45 * fh); g.quadraticCurveTo((0.4 + i * 0.037) * fw, 0.5 * fh, (0.43 + i * 0.028) * fw, 0.55 * fh); g.stroke() }
    g.strokeStyle = BLK
  } else {
    P([[0.32, 0.16], [0.25, 0.5], [0.34, 0.56], [0.38, 0.3]], WHT); P([[0.68, 0.16], [0.75, 0.5], [0.66, 0.56], [0.62, 0.3]], WHT)
    g.strokeStyle = '#9a8f80'; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo((0.31 + i * 0.015) * fw, 0.22 * fh); g.lineTo((0.27 + i * 0.02) * fw, 0.5 * fh); g.stroke(); g.beginPath(); g.moveTo((0.69 - i * 0.015) * fw, 0.22 * fh); g.lineTo((0.73 - i * 0.02) * fw, 0.5 * fh); g.stroke() }
    g.strokeStyle = BLK
  }
  // 얼굴
  g.fillStyle = SKIN; g.beginPath(); g.ellipse(cx, 0.33 * fh, 0.13 * fw, 0.13 * fh, 0, 0, 7); g.fill(); g.stroke()
  g.lineWidth = line * 1.3
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * 0.03 * fw, 0.3 * fh); g.quadraticCurveTo(cx + s * 0.06 * fw, 0.285 * fh, cx + s * 0.09 * fw, 0.3 * fh); g.stroke(); g.fillStyle = BLK; g.beginPath(); g.arc(cx + s * 0.06 * fw, 0.31 * fh, fw * 0.008, 0, 7); g.fill() }
  g.beginPath(); g.moveTo(cx, 0.31 * fh); g.lineTo(cx - 0.015 * fw, 0.36 * fh); g.lineTo(cx + 0.005 * fw, 0.365 * fh); g.stroke()
  if (!king) { g.beginPath(); g.moveTo(cx - 0.03 * fw, 0.4 * fh); g.quadraticCurveTo(cx, 0.385 * fh, cx + 0.03 * fw, 0.4 * fh); g.stroke() }
  else { g.beginPath(); g.moveTo(cx - 0.06 * fw, 0.4 * fh); g.quadraticCurveTo(cx, 0.43 * fh, cx + 0.06 * fw, 0.4 * fh); g.stroke() }
  g.lineWidth = line
  // 왕관 / 머리장식
  if (king) {
    P([[0.34, 0.2], [0.66, 0.2], [0.66, 0.1], [0.6, 0.15], [0.55, 0.06], [0.5, 0.13], [0.45, 0.06], [0.4, 0.15], [0.34, 0.1]], YEL)
    g.fillStyle = RED; g.fillRect(0.36 * fw, 0.165 * fh, 0.28 * fw, 0.025 * fh); g.strokeRect(0.36 * fw, 0.165 * fh, 0.28 * fw, 0.025 * fh)
    // 검: 머리 뒤로 올린 칼
    P([[0.72, 0.04], [0.76, 0.04], [0.78, 0.34], [0.74, 0.34]], '#cfd8e6')
    P([[0.68, 0.34], [0.84, 0.34], [0.84, 0.37], [0.68, 0.37]], YEL)
    g.fillStyle = SKIN; g.beginPath(); g.ellipse(0.77 * fw, 0.42 * fh, 0.045 * fw, 0.04 * fh, 0, 0, 7); g.fill(); g.stroke()
  } else {
    P([[0.34, 0.18], [0.66, 0.18], [0.62, 0.08], [0.38, 0.08]], YEL)
    P([[0.36, 0.08], [0.64, 0.08], [0.6, 0.03], [0.4, 0.03]], RED)
    g.fillStyle = RED; for (let x = 0.39; x < 0.62; x += 0.05) { g.beginPath(); g.arc(x * fw, 0.13 * fh, fw * 0.012, 0, 7); g.fill() }
    // 꽃 한 송이
    g.strokeStyle = '#3d7a2e'; g.lineWidth = line * 2.2; g.beginPath(); g.moveTo(0.8 * fw, 0.46 * fh); g.quadraticCurveTo(0.86 * fw, 0.3 * fh, 0.82 * fw, 0.18 * fh); g.stroke(); g.strokeStyle = BLK; g.lineWidth = line
    g.fillStyle = YEL; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; g.beginPath(); g.ellipse(0.82 * fw + Math.cos(a) * 0.035 * fw, 0.18 * fh + Math.sin(a) * 0.03 * fh, 0.025 * fw, 0.02 * fh, a, 0, 7); g.fill(); g.stroke() }
    g.fillStyle = RED; g.beginPath(); g.arc(0.82 * fw, 0.18 * fh, 0.015 * fw, 0, 7); g.fill()
    g.fillStyle = SKIN; g.beginPath(); g.ellipse(0.8 * fw, 0.47 * fh, 0.045 * fw, 0.04 * fh, 0, 0, 7); g.fill(); g.stroke()
  }
}
function court(g, w, h, lab, king) {
  index(g, w, h, lab)
  const fx = w * 0.2, fy = h * 0.06, fw = w * 0.6, fh = h * 0.88
  g.save(); g.beginPath(); g.rect(fx, fy, fw, fh); g.clip()
  g.save(); g.translate(fx, fy); courtHalf(g, fw, fh / 2, king); g.restore()
  g.save(); g.translate(fx + fw, fy + fh); g.rotate(Math.PI); courtHalf(g, fw, fh / 2, king); g.restore()
  g.restore()
  g.strokeStyle = king ? BLU : BLK; g.lineWidth = w * 0.008; g.strokeRect(fx, fy, fw, fh)
  g.fillStyle = RED; heart(g, fx + fw * 0.16, fy + fh * 0.09, fw * 0.24); heart(g, fx + fw * 0.84, fy + fh * 0.91, fw * 0.24, true)
}
// 조커: 직접 디자인한 어릿광대 (세 갈래 방울 모자, 주름 옷깃, 부채꼴 카드를 든 손)
function joker(g, w, h) {
  g.fillStyle = RED; g.font = `700 ${w * 0.11}px ${FONT}`; g.textAlign = 'center'
  for (const flip of [false, true]) { g.save(); if (flip) { g.translate(w, h); g.rotate(Math.PI) } 'JOKER'.split('').forEach((c, i) => g.fillText(c, w * 0.1, h * 0.1 + i * w * 0.12)); g.restore() }
  const cx = w * 0.52, cy = h * 0.5, s = w * 0.0034, L = w * 0.006
  g.lineWidth = L; g.strokeStyle = BLK; g.lineJoin = g.lineCap = 'round'
  const T = (x, y) => [cx + x * s, cy + y * s]
  const P = (pts, fill) => { g.beginPath(); pts.forEach((p, i) => { const [x, y] = T(...p); g[i ? 'lineTo' : 'moveTo'](x, y) }); g.closePath(); g.fillStyle = fill; g.fill(); g.stroke() }
  const C = (x, y, r, fill) => { const [a, b] = T(x, y); g.beginPath(); g.arc(a, b, r * s, 0, 7); g.fillStyle = fill; g.fill(); g.stroke() }
  // 몸통 (반반 색)
  P([[-38, 20], [0, 22], [0, 120], [-52, 118]], RED); P([[0, 22], [38, 20], [52, 118], [0, 120]], BLK)
  // 다리
  P([[-40, 118], [-4, 118], [-8, 175], [-30, 178]], BLK); P([[4, 118], [40, 118], [32, 178], [10, 175]], RED)
  P([[-30, 172], [-8, 172], [-4, 186], [-46, 190], [-58, 176]], RED); C(-58, 174, 5, YEL)
  P([[10, 172], [32, 172], [52, 178], [56, 192], [12, 188]], BLK); C(57, 190, 5, YEL)
  // 주름 옷깃
  for (let i = 0; i < 7; i++) { const a = -0.9 + i * 0.3; P([[0, 14], [Math.sin(a - 0.15) * 46, 14 + Math.cos(a - 0.15) * 24], [Math.sin(a) * 56, 18 + Math.cos(a) * 30], [Math.sin(a + 0.15) * 46, 14 + Math.cos(a + 0.15) * 24]], i % 2 ? WHT : YEL) }
  // 팔 + 부채꼴 카드
  P([[30, 30], [52, 40], [74, 10], [64, 4]], BLK)
  for (let i = 0; i < 5; i++) { g.save(); const [x, y] = T(72, 4); g.translate(x, y); g.rotate(-0.7 + i * 0.32); g.fillStyle = WHT; g.fillRect(-7 * s, -30 * s, 14 * s, 22 * s); g.strokeRect(-7 * s, -30 * s, 14 * s, 22 * s); g.fillStyle = RED; heart(g, 0, -19 * s, 9 * s); g.restore() }
  C(70, 6, 7, SKIN)
  P([[-30, 30], [-56, 52], [-48, 64], [-22, 46]], RED); C(-52, 60, 7, SKIN)
  // 얼굴
  C(0, -8, 22, SKIN)
  g.fillStyle = BLK; for (const sx of [-8, 8]) { const [a, b] = T(sx, -12); g.beginPath(); g.arc(a, b, 2.6 * s, 0, 7); g.fill() }
  g.beginPath(); { const [a, b] = T(-10, 0); const [c, d] = T(0, 9); const [e, f] = T(10, 0); g.moveTo(a, b); g.quadraticCurveTo(c, d, e, f) } g.stroke()
  C(0, -3, 3.5, RED)
  // 세 갈래 방울 모자
  P([[-22, -20], [-62, -44], [-54, -30], [-18, -12]], RED); P([[-14, -26], [2, -78], [12, -58], [14, -26]], YEL); P([[18, -14], [64, -40], [56, -26], [22, -20]], RED)
  P([[-24, -24], [24, -24], [22, -14], [-22, -14]], BLK)
  C(-64, -46, 6, YEL); C(3, -82, 6, RED); C(66, -42, 6, YEL)
}
export function drawCard(g: CanvasRenderingContext2D, w: number, h: number, kind: string): void {
  g.fillStyle = '#fdfbf6'; g.beginPath(); g.roundRect(0, 0, w, h, w * 0.06); g.fill()
  g.strokeStyle = '#d8d0c2'; g.lineWidth = w * 0.01; g.stroke()
  if (kind === 'J') return joker(g, w, h)
  if (kind === 'HK') return court(g, w, h, 'K', true)
  if (kind === 'HQ') return court(g, w, h, 'Q', false)
  const lab = kind.slice(1); index(g, w, h, lab); g.fillStyle = RED
  if (lab === 'A') return heart(g, w / 2, h / 2, w * 0.42)
  PIPS[+lab].forEach(([x, y]) => heart(g, w * (0.22 + x * 0.56), h * (0.12 + y * 0.76), w * 0.17, y > 0.55))
}
