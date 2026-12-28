import inviteDrawingUrl from '../assets/entry/invite-drawing.jpg'

/*
 * 첫 화면: 대리석 책상 위에 책이 놓여 있고, 화면 밖에서 편지 봉투가 날아와 떨어진다.
 * 봉투를 누르면 안에 든 하트 편지지가 크게 펼쳐지고(전시 안내), "입장하기"를 누르면 깨북이 꾸미기 화면으로 간다.
 * 닉네임은 이제 꾸미기 화면에서 입력한다.
 *
 * 그림은 모두 코드(HTML·SVG·CSS)로 그렸다. 사진 파일은 책상 무늬(style.css)와 편지 속 그림 두 개뿐이다.
 * "For you", "click!" 손글씨는 Nothing You Could Do 글꼴(무료, SIL OFL)의 글자 모양을 선으로 바꿔 넣어서
 * 글꼴 파일을 따로 내려받지 않는다.
 */
const FOR_YOU_PATH = 'M18 -11Q13 -25 16 -40Q18 -54 24 -69Q30 -84 38 -98Q45 -112 50 -125Q55 -135 66 -160Q78 -186 90 -214Q103 -243 114 -269Q125 -295 130 -305Q136 -317 128 -326Q121 -336 112 -345Q104 -354 100 -363Q95 -372 107 -384Q114 -391 125 -393Q136 -395 148 -396Q160 -398 170 -402Q180 -406 186 -418L300 -634Q293 -661 296 -679Q298 -697 308 -710Q317 -723 332 -734Q348 -745 368 -759Q471 -775 570 -786Q670 -797 775 -792Q781 -791 790 -784Q799 -776 805 -766Q811 -757 810 -748Q810 -739 797 -736Q796 -736 791 -738Q786 -739 780 -741Q774 -743 769 -745Q764 -747 763 -747Q683 -747 624 -745Q565 -743 522 -736Q478 -730 446 -717Q415 -704 390 -682Q366 -659 344 -625Q323 -591 300 -542Q289 -521 280 -502Q272 -485 267 -468Q262 -452 266 -441Q322 -431 380 -443Q437 -455 495 -472Q553 -489 612 -502Q670 -516 729 -509V-486Q729 -484 692 -478Q655 -471 598 -460Q540 -448 472 -432Q403 -415 340 -393Q277 -371 229 -343Q181 -315 164 -282Q132 -217 103 -148Q74 -80 50 -11Q44 -2 34 0Q23 2 18 -11ZM823 -11Q781 -28 770 -62Q760 -96 771 -138Q782 -179 809 -224Q836 -268 869 -305Q902 -342 936 -368Q969 -393 993 -396Q1055 -404 1090 -388Q1126 -371 1139 -340Q1152 -309 1146 -268Q1140 -226 1120 -184Q1099 -142 1066 -103Q1034 -64 994 -38Q955 -11 911 -2Q867 6 823 -11ZM812 -68Q820 -36 846 -32Q872 -29 906 -46Q941 -62 979 -94Q1017 -125 1048 -162Q1080 -199 1100 -236Q1121 -274 1120 -302Q1120 -330 1094 -344Q1067 -359 1005 -350Q991 -337 969 -318Q947 -300 924 -278Q900 -256 877 -230Q854 -205 837 -178Q820 -151 812 -123Q805 -95 812 -68ZM1203 -11Q1201 -12 1204 -34Q1206 -57 1211 -91Q1216 -125 1224 -166Q1232 -207 1241 -244Q1250 -282 1260 -310Q1271 -339 1281 -350Q1288 -357 1295 -350Q1302 -344 1309 -334Q1316 -325 1323 -318Q1330 -310 1338 -316Q1366 -355 1400 -390Q1433 -426 1474 -452Q1478 -455 1496 -462Q1514 -468 1537 -474Q1560 -481 1584 -486Q1609 -490 1626 -490Q1644 -489 1650 -480Q1657 -472 1644 -452Q1584 -451 1532 -417Q1480 -383 1436 -333Q1392 -283 1356 -224Q1320 -166 1294 -116Q1267 -66 1250 -33Q1232 0 1224 0Q1223 0 1215 -4Q1207 -9 1203 -11ZM2028 384Q2019 370 2028 340Q2038 311 2056 280Q2073 248 2092 220Q2110 193 2119 181Q2127 170 2144 148Q2160 126 2181 98Q2202 70 2226 39Q2249 8 2270 -20Q2291 -47 2308 -69Q2325 -91 2333 -102Q2341 -111 2333 -130Q2325 -149 2308 -174Q2292 -200 2272 -230Q2251 -261 2234 -292Q2218 -324 2210 -355Q2201 -386 2209 -413Q2220 -421 2233 -404Q2246 -386 2260 -356Q2275 -325 2291 -288Q2307 -252 2322 -222Q2337 -193 2352 -176Q2366 -159 2379 -169Q2405 -188 2430 -218Q2455 -247 2478 -279Q2501 -311 2522 -342Q2542 -372 2560 -395Q2567 -404 2574 -408Q2580 -411 2594 -406Q2605 -402 2590 -371Q2575 -340 2543 -291Q2511 -242 2466 -180Q2422 -117 2372 -50Q2323 18 2274 85Q2224 152 2182 210Q2141 267 2112 310Q2082 354 2073 374Q2069 383 2064 392Q2060 401 2052 407Q2050 406 2046 403Q2043 400 2040 396Q2036 393 2032 390Q2029 386 2028 384ZM2718 -11Q2676 -28 2666 -62Q2655 -96 2666 -138Q2677 -179 2704 -224Q2731 -268 2764 -305Q2797 -342 2830 -368Q2864 -393 2888 -396Q2950 -404 2986 -388Q3021 -371 3034 -340Q3047 -309 3041 -268Q3035 -226 3014 -184Q2994 -142 2962 -103Q2929 -64 2890 -38Q2850 -11 2806 -2Q2762 6 2718 -11ZM2707 -68Q2715 -36 2741 -32Q2767 -29 2802 -46Q2836 -62 2874 -94Q2912 -125 2944 -162Q2975 -199 2996 -236Q3016 -274 3016 -302Q3015 -330 2988 -344Q2962 -359 2900 -350Q2886 -337 2864 -318Q2842 -300 2818 -278Q2795 -256 2772 -230Q2749 -205 2732 -178Q2715 -151 2708 -123Q2700 -95 2707 -68ZM3499 -11Q3472 -22 3456 -40Q3440 -58 3431 -81Q3422 -104 3417 -130Q3412 -155 3408 -181Q3399 -187 3376 -170Q3353 -152 3323 -126Q3293 -100 3258 -72Q3224 -45 3192 -32Q3160 -19 3134 -27Q3107 -35 3092 -79Q3087 -94 3096 -122Q3104 -151 3121 -185Q3138 -219 3160 -256Q3183 -292 3204 -324Q3226 -355 3244 -378Q3263 -400 3273 -407Q3296 -396 3294 -374Q3291 -351 3276 -322Q3260 -293 3236 -260Q3211 -227 3190 -194Q3168 -162 3155 -132Q3142 -102 3148 -79Q3170 -70 3202 -88Q3235 -107 3272 -140Q3310 -173 3350 -216Q3389 -258 3423 -298Q3457 -337 3483 -367Q3509 -397 3521 -407Q3542 -397 3542 -374Q3542 -352 3530 -323Q3519 -294 3502 -260Q3486 -227 3474 -194Q3462 -161 3460 -131Q3458 -101 3476 -79L3510 -39H3611Q3618 -39 3614 -33Q3610 -27 3602 -20Q3595 -13 3587 -6Q3579 0 3578 0Q3552 5 3536 2Q3520 -2 3499 -11Z'
const CLICK_PATH = 'M102 -11Q51 -28 34 -64Q18 -100 26 -146Q33 -191 60 -242Q87 -292 124 -338Q161 -384 202 -421Q243 -458 280 -477Q316 -496 342 -492Q368 -488 374 -452Q377 -436 370 -417Q364 -398 352 -380Q341 -363 326 -348Q312 -334 298 -327Q285 -320 274 -322Q264 -324 261 -339Q273 -359 288 -380Q303 -400 317 -418Q311 -429 294 -423Q277 -417 253 -399Q229 -381 202 -354Q176 -326 151 -294Q126 -262 106 -228Q87 -193 78 -161Q69 -129 74 -102Q78 -74 102 -57Q135 -54 178 -64Q221 -73 266 -88Q311 -103 356 -120Q400 -138 436 -153Q473 -168 498 -176Q524 -185 532 -181Q551 -171 534 -152Q518 -133 479 -111Q440 -89 386 -68Q333 -46 279 -30Q225 -15 177 -8Q129 -2 102 -11ZM616 -11Q587 -32 578 -64Q570 -96 576 -134Q582 -171 598 -211Q613 -251 632 -288Q650 -325 668 -356Q685 -387 695 -407Q698 -413 710 -436Q721 -459 734 -486Q747 -513 758 -536Q770 -560 773 -566Q776 -571 782 -586Q787 -600 794 -617Q801 -634 810 -650Q818 -665 828 -672Q837 -679 846 -674Q856 -669 865 -644Q861 -634 846 -604Q830 -574 809 -532Q788 -490 762 -439Q737 -388 713 -336Q689 -284 668 -234Q647 -185 634 -144Q620 -104 618 -78Q615 -51 627 -45Q641 -38 664 -40Q686 -41 710 -45Q734 -49 757 -54Q780 -58 797 -57Q801 -48 791 -40Q781 -31 763 -24Q745 -18 722 -14Q698 -9 676 -7Q655 -5 638 -6Q622 -7 616 -11ZM898 -11Q939 -143 972 -220Q1006 -298 1028 -329Q1051 -360 1059 -349Q1067 -338 1058 -293Q1048 -248 1018 -172Q987 -97 932 0Q924 3 913 1Q902 -1 898 -11ZM1073 -492Q1071 -497 1071 -510Q1071 -523 1073 -526Q1096 -534 1108 -528Q1120 -522 1123 -510Q1126 -499 1122 -486Q1119 -473 1111 -466Q1103 -460 1092 -464Q1082 -469 1073 -492ZM1243 -11Q1192 -28 1176 -64Q1159 -100 1166 -146Q1174 -191 1201 -242Q1228 -292 1265 -338Q1302 -384 1343 -421Q1384 -458 1420 -477Q1457 -496 1483 -492Q1509 -488 1515 -452Q1518 -436 1512 -417Q1505 -398 1494 -380Q1482 -363 1468 -348Q1453 -334 1440 -327Q1426 -320 1416 -322Q1405 -324 1402 -339Q1414 -359 1429 -380Q1444 -400 1458 -418Q1452 -429 1435 -423Q1418 -417 1394 -399Q1370 -381 1344 -354Q1317 -326 1292 -294Q1267 -262 1248 -228Q1228 -193 1219 -161Q1210 -129 1214 -102Q1219 -74 1243 -57Q1276 -54 1319 -64Q1362 -73 1407 -88Q1452 -103 1496 -120Q1541 -138 1578 -153Q1614 -168 1640 -176Q1665 -185 1673 -181Q1692 -171 1676 -152Q1659 -133 1620 -111Q1581 -89 1528 -68Q1474 -46 1420 -30Q1366 -15 1318 -8Q1270 -2 1243 -11ZM2124 -34Q2060 -122 2021 -180Q1982 -237 1957 -265Q1932 -293 1916 -292Q1900 -291 1882 -262Q1863 -232 1836 -175Q1809 -118 1762 -34Q1756 -23 1750 -20Q1743 -18 1737 -20Q1731 -23 1726 -30Q1721 -37 1718 -45Q1715 -55 1725 -84Q1735 -112 1754 -152Q1774 -193 1800 -242Q1827 -292 1856 -344Q1886 -396 1916 -447Q1945 -498 1970 -542Q1996 -585 2016 -618Q2036 -651 2045 -667Q2052 -672 2060 -668Q2067 -664 2072 -656Q2078 -647 2080 -638Q2082 -628 2078 -622L1988 -464V-441Q2009 -436 2040 -444Q2072 -453 2108 -469Q2145 -485 2183 -506Q2221 -528 2256 -550Q2290 -571 2318 -590Q2345 -610 2361 -622Q2374 -629 2384 -626Q2395 -623 2400 -615Q2406 -607 2405 -596Q2404 -585 2395 -576Q2367 -547 2328 -526Q2290 -506 2247 -490Q2204 -473 2160 -458Q2115 -444 2074 -427Q2033 -410 1999 -389Q1965 -368 1943 -339Q1956 -328 1978 -304Q1999 -281 2024 -252Q2050 -223 2076 -190Q2102 -158 2122 -128Q2143 -97 2156 -72Q2170 -48 2170 -34V-11Q2162 -7 2156 -8Q2149 -10 2143 -14Q2137 -18 2132 -24Q2128 -29 2124 -34ZM2440 -23Q2432 -35 2438 -49Q2445 -63 2457 -72Q2469 -82 2481 -82Q2493 -83 2497 -68Q2501 -53 2498 -37Q2494 -21 2486 -11Q2477 -1 2465 -2Q2453 -3 2440 -23ZM2497 -305Q2495 -311 2499 -335Q2503 -359 2511 -394Q2519 -428 2531 -470Q2543 -512 2557 -554Q2571 -596 2586 -635Q2601 -674 2616 -703Q2630 -732 2644 -747Q2657 -762 2668 -757Q2669 -752 2664 -724Q2660 -695 2651 -654Q2642 -612 2630 -562Q2617 -512 2604 -464Q2590 -416 2575 -374Q2560 -333 2546 -308Q2532 -283 2519 -280Q2506 -277 2497 -305Z'

const ENTRY_HTML = `
  <svg class="entry-defs" width="0" height="0" aria-hidden="true" focusable="false">
    <defs>
      <!-- 종이 구김: 울퉁불퉁한 무늬에 빛을 비춰 그림자를 만들고, 종이 색에 곱한다 -->
      <filter id="entry-crumple" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.018 0.026" numOctaves="4" seed="9" result="noise"/>
        <feDiffuseLighting in="noise" surfaceScale="2.4" lighting-color="#fff" result="light"><feDistantLight azimuth="235" elevation="58"/></feDiffuseLighting>
        <feComposite in="light" in2="SourceGraphic" operator="in" result="lit"/>
        <feBlend in="SourceGraphic" in2="lit" mode="multiply"/>
      </filter>
      <!-- 크라프트지: 구김 + 작은 갈색 알갱이 -->
      <filter id="entry-kraft" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.02 0.03" numOctaves="4" seed="5" result="noise"/>
        <feDiffuseLighting in="noise" surfaceScale="2.2" lighting-color="#fff" result="light"><feDistantLight azimuth="235" elevation="58"/></feDiffuseLighting>
        <feComposite in="light" in2="SourceGraphic" operator="in" result="lit"/>
        <feBlend in="SourceGraphic" in2="lit" mode="multiply" result="paper"/>
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="2" result="grain"/>
        <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0.28  0 0 0 0 0.2  0 0 0 0 0.1  0 0 0 -3 1.75" result="speck"/>
        <feComposite in="speck" in2="SourceGraphic" operator="in" result="speckIn"/>
        <feMerge><feMergeNode in="paper"/><feMergeNode in="speckIn"/></feMerge>
      </filter>
      <!-- 하트 편지지용 구김 (그림 크기가 작은 좌표계라 무늬 크기를 따로 맞춤) -->
      <filter id="entry-crumple-heart" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.07 0.1" numOctaves="4" seed="11" result="noise"/>
        <feDiffuseLighting in="noise" surfaceScale="0.7" lighting-color="#fff" result="light"><feDistantLight azimuth="235" elevation="55"/></feDiffuseLighting>
        <feComposite in="light" in2="SourceGraphic" operator="in" result="lit"/>
        <feBlend in="SourceGraphic" in2="lit" mode="multiply"/>
      </filter>
    </defs>
  </svg>

  <div class="entry-desk">
    <div class="entry-stage">
      <div class="entry-book" aria-hidden="true">
        <div class="entry-book__pages"></div>
        <div class="entry-book__cover">
          <div class="entry-book__art"></div>
          <div class="entry-book__bar"></div>
          <p class="entry-book__title">비정형 온기</p>
          <p class="entry-book__sub">: 사랑의 반경</p>
          <div class="entry-book__bar entry-book__bar--thin"></div>
          <p class="entry-book__lib">비서재</p>
          <p class="entry-book__handle">@non.ordinary.library</p>
        </div>
      </div>

      <button class="entry-note" type="button" aria-label="편지 열어 보기">
        <svg viewBox="0 -40 260 280" aria-hidden="true" focusable="false">
          <g class="entry-note__wiggle">
            <g filter="url(#entry-kraft)">
              <polygon points="22,108 128,-28 238,106" fill="#cfb890"/>
              <polygon points="22,108 238,106 236,234 24,232" fill="#b39771"/>
            </g>
            <g filter="url(#entry-crumple)" transform="translate(0 22)">
              <path d="M130 106 C123 90 108 83 94 85 C75 87 65 102 68 121 C72 140 104 166 130 198 Z" fill="#a3302a"/>
              <path d="M130 106 C137 90 152 83 166 85 C185 87 195 102 192 121 C188 140 156 166 130 198 Z" fill="#b53a32"/>
            </g>
            <g filter="url(#entry-kraft)">
              <polygon points="22,108 122,180 24,232" fill="#c6ab82"/>
              <polygon points="238,106 138,180 236,234" fill="#c0a47b"/>
              <polygon points="24,232 130,158 236,234" fill="#cbb189"/>
            </g>
            <polyline points="22,108 122,180 24,232" fill="none" stroke="rgb(60 40 20 / 22%)" stroke-width="1"/>
            <polyline points="238,106 138,180 236,234" fill="none" stroke="rgb(60 40 20 / 22%)" stroke-width="1"/>
            <polyline points="24,232 130,158 236,234" fill="none" stroke="rgb(60 40 20 / 30%)" stroke-width="1.2"/>
            <path d="${FOR_YOU_PATH}" fill="#2b2119" transform="translate(86 66) rotate(-8) scale(0.025)"/>
          </g>
          <g class="entry-note__click">
            <path d="${CLICK_PATH}" fill="#ffe7a8" transform="translate(212 -14) scale(0.0195)"/>
            <path d="M222 -6 q-6 16 -22 26" fill="none" stroke="#ffe7a8" stroke-width="1.8" stroke-linecap="round"/>
            <path d="M203 11 l-4 10 9 -2" fill="none" stroke="#ffe7a8" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
          </g>
        </svg>
      </button>
    </div>
    <p class="entry-privacy">이 사이트는 방문 통계를 위해 Google 애널리틱스를 사용해요. 쿠키로 방문 횟수, 머문 시간, 기기, 대략적인 지역 같은 정보가 익명으로 모이며, 닉네임과 방명록 내용은 모으지 않아요. 브라우저 설정에서 쿠키를 거부할 수 있어요.</p>
  </div>

  <div class="entry-letter-layer" hidden>
    <article class="heart-letter" role="dialog" aria-modal="true" aria-labelledby="entry-title">
      <svg class="heart-letter__paper" viewBox="0 0 100 96" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <g filter="url(#entry-crumple-heart)">
          <path d="M50.5 14 C46 5 37.5 1 27 1.2 C11 1.6 0.8 13 1 29 C1.4 52 24 71 50 95 Z" fill="#9e2c26"/>
          <path d="M50.5 14 C55 4.6 63 0.6 73.5 1 C89.5 1.6 99.4 13.4 99 29.6 C98.4 52.4 76 71.4 50 95 Z" fill="#b2382f"/>
        </g>
        <path d="M50.5 14 L50 95" stroke="rgb(0 0 0 / 18%)" stroke-width=".25" fill="none"/>
        <path d="M4 22 Q30 30 50 26 M60 70 Q72 58 92 44" stroke="rgb(255 255 255 / 7%)" stroke-width=".35" fill="none"/>
      </svg>
      <button class="heart-letter__close" type="button" aria-label="편지 접기">×</button>
      <div class="heart-letter__content">
        <figure class="heart-letter__photo"><img src="${inviteDrawingUrl}" alt="비서재 사람들을 그린 크레용 그림"></figure>
        <p class="heart-letter__eyebrow">2026 비서재 사진전</p>
        <h1 id="entry-title">비정형 온기</h1>
        <p class="heart-letter__theme">사랑의 반경</p>
        <p class="heart-letter__date">2026.12.18 — 2027.01.31</p>
        <p class="heart-letter__text">정의하지 않아도 연결될 수 있고, 정해진 형태가 없어도<br>여전히 사랑을 해 나가는 2026년 비서재 사람들의 이야기.</p>
        <p class="heart-letter__text heart-letter__text--sub">전시관 깊은 곳으로 들어갈수록 사랑의 반경이 넓어집니다. 올해 비서재에서 나눈 비정형의 온기를 다시 만나 보세요.</p>
        <button class="heart-letter__enter" type="button">입장하기</button>
      </div>
    </article>
  </div>
`

export class EntryScreen {
  private readonly host: HTMLElement
  private readonly letterLayer: HTMLElement
  private readonly note: HTMLButtonElement
  private readonly enterButton: HTMLButtonElement
  private readonly onEnter: () => void

  constructor(host: HTMLElement, onEnter: () => void) {
    host.innerHTML = ENTRY_HTML
    const letterLayer = host.querySelector<HTMLElement>('.entry-letter-layer')
    const note = host.querySelector<HTMLButtonElement>('.entry-note')
    const closeButton = host.querySelector<HTMLButtonElement>('.heart-letter__close')
    const enterButton = host.querySelector<HTMLButtonElement>('.heart-letter__enter')

    if (!letterLayer || !note || !closeButton || !enterButton) {
      throw new Error('Entry screen could not be created.')
    }

    this.host = host
    this.onEnter = onEnter
    this.letterLayer = letterLayer
    this.note = note
    this.enterButton = enterButton
    note.addEventListener('click', () => this.openLetter())
    closeButton.addEventListener('click', () => this.closeLetter())
    enterButton.addEventListener('click', () => this.onEnter())
    // 편지 바깥(어두운 배경)을 누르거나 Esc를 누르면 편지를 다시 접는다
    letterLayer.addEventListener('click', (event) => { if (event.target === letterLayer) this.closeLetter() })
    host.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !this.letterLayer.hidden) this.closeLetter() })
    // 편지는 처음에 숨겨져 있어서 브라우저가 글꼴을 미리 받지 않는다 → 첫 화면이 뜨자마자 받아 둔다
    this.fontsReady = loadLetterFonts()
  }

  show(): void {
    this.host.hidden = false
  }

  hide(): void {
    this.letterLayer.hidden = true
    this.host.hidden = true
  }

  private readonly fontsReady: Promise<void>
  private opening = false

  /** 글꼴이 다 오면 편지를 연다 (기본 글꼴로 잠깐 보였다가 바뀌지 않게). 글꼴이 늦으면 최대 1.2초만 기다린다 */
  private openLetter(): void {
    if (this.opening || !this.letterLayer.hidden) return
    this.opening = true
    const timeout = new Promise<void>((resolve) => window.setTimeout(resolve, 1200))
    void Promise.race([this.fontsReady, timeout]).then(() => {
      this.opening = false
      this.showLetter()
    })
  }

  private showLetter(): void {
    this.letterLayer.hidden = false
    window.requestAnimationFrame(() => this.enterButton.focus({ preventScroll: true }))
  }

  private closeLetter(): void {
    this.letterLayer.hidden = true
    this.note.focus({ preventScroll: true })
  }
}

/** 초대장에 쓰는 Gothic A1 굵기들 (본문 500 · 날짜 600 · 버튼 700 · 제목 800) */
function loadLetterFonts(): Promise<void> {
  if (!document.fonts?.load) return Promise.resolve()
  const sample = '비정형 온기 사랑의 반경 2026'
  return Promise.all(['500', '600', '700', '800'].map((weight) => document.fonts.load(`${weight} 16px "Gothic A1"`, sample)))
    .then(() => undefined)
    .catch(() => undefined)
}
