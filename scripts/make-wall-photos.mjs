// 벽에 거는 작은 사진(긴 변 1024px)을 자동으로 만든다.
// `npm run dev`, `npm run build` 전에 저절로 실행되므로 따로 실행할 필요는 없다 (package.json의 predev · prebuild).
//
// - 원본: public/images/artworks/room-N/관-구역-순서.jpg   → 확대 화면에서만 받음
// - 결과: public/images/artworks/room-N/wall/관-구역-순서.jpg → 벽에 걸림 (데이터 약 1/3)
//
// 누가 사진을 추가·교체해도 원본만 넣으면 된다. 원본이 바뀐 사진만 새로 만들고,
// 원본이 없어진 작은 사진은 지운다. wall 폴더는 만들어지는 파일이라 git에 올리지 않는다(.gitignore).
import { mkdir, readdir, stat, unlink } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

// sharp가 아직 설치 안 됐으면(git pull 후 npm install을 안 한 경우) 멈추지 않고 건너뛴다.
// 그때는 벽에도 원본이 걸려 화면은 똑같이 보이고, 데이터만 더 쓴다.
let sharp
try {
  sharp = (await import('sharp')).default
} catch {
  console.warn('[벽 사진] sharp가 없어 건너뜀 → 터미널에서 npm install 을 한 번 실행해 주세요 (그전까지는 원본 사진이 벽에 걸림)')
  process.exit(0)
}

const LONG_EDGE = 1024
const QUALITY = 80
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../public/images/artworks')

async function modifiedTime(file) {
  try {
    return (await stat(file)).mtimeMs
  } catch {
    return undefined
  }
}

let made = 0
let kept = 0
let removed = 0

const rooms = (await readdir(root, { withFileTypes: true })).filter((entry) => entry.isDirectory() && entry.name.startsWith('room-'))
for (const room of rooms) {
  const roomDir = path.join(root, room.name)
  const wallDir = path.join(roomDir, 'wall')
  await mkdir(wallDir, { recursive: true })

  const photos = (await readdir(roomDir, { withFileTypes: true }))
    .filter((entry) => entry.isFile() && /\.jpe?g$/i.test(entry.name))
    .map((entry) => entry.name)

  for (const name of photos) {
    const source = path.join(roomDir, name)
    // 화면 코드는 '관-구역-순서.jpg' 이름으로 찾으므로 확장자는 .jpg로 맞춘다
    const target = path.join(wallDir, name.replace(/\.jpe?g$/i, '.jpg'))
    const sourceTime = await modifiedTime(source)
    const targetTime = await modifiedTime(target)
    if (targetTime !== undefined && sourceTime !== undefined && targetTime >= sourceTime) {
      kept += 1
      continue
    }
    await sharp(source)
      .rotate() // 사진 방향 정보가 있으면 똑바로 세움
      .resize(LONG_EDGE, LONG_EDGE, { fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: QUALITY, mozjpeg: true })
      .toFile(target)
    made += 1
  }

  // 원본이 지워진 작은 사진 정리
  const originals = new Set(photos.map((name) => name.replace(/\.jpe?g$/i, '.jpg')))
  for (const name of await readdir(wallDir)) {
    if (!originals.has(name)) {
      await unlink(path.join(wallDir, name))
      removed += 1
    }
  }
}

console.log(`[벽 사진] 새로 만듦 ${made} · 그대로 ${kept}${removed ? ` · 지움 ${removed}` : ''}`)
