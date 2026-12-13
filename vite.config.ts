import { defineConfig } from 'vite'

export default defineConfig({
  // 상대 경로로 빌드: github.io/bzt-photo/ 같은 하위 주소와 정식 도메인(루트) 어디에 올려도
  // 같은 결과물이 동작한다. 도메인을 바꿔도 이 값은 고칠 필요가 없다.
  base: './',
  // npm run dev 만으로 같은 와이파이의 휴대폰에서도 열리게 한다 (터미널의 Network 주소로 접속).
  // 개발할 때만 쓰는 설정이라 실제 사이트(빌드 결과)에는 영향이 없다.
  server: { host: true },
})
