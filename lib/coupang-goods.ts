/** 쿠팡 파트너스 소개 링크. 상품이 아니라 파트너 경유로 들어감 */
export const COUPANG_PARTNERS_HOME_URL =
  "https://link.coupang.com/a/jn95WptSvI";

export const COUPANG_PARTNERS_DISCLOSURE =
  "이 게시물은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.";

/** 한국 밖에서 쿠팡이 막는 안내. 사장님이 본 권한 없음 화면이 이 경우 */
export const COUPANG_OVERSEAS_NOTICE =
  "외국에서는 쿠팡에서 구매해서 배달받을 수 없지만 한국 국내 주소로는 배달시킬 수 있어요.\n외국에서는 권한이 없다는 화면이 나올 수 있습니다.";

/** 각 상품 칸에서 목록에 없는 상품을 찾는 안내 */
export const COUPANG_GROUP_FIND_NOTICE =
  "아래 항목에 원하시는 상품이 없으면\n아무곳이나 누르고 들어가서 찾으시는 상품 검색해서 구매 하시면 됩니다";

export type CoupangGoodsGroupId =
  | "age-0-3"
  | "age-3-5"
  | "age-6-7"
  | "age-0-7"
  | "general"
  | "general-food"
  | "general-living"
  | "general-season"
  | "general-etc"
  | "cosmetics";

export type CoupangGoodsGroup = {
  id: CoupangGoodsGroupId;
  label: string;
};

export type CoupangGoodsProduct = {
  id: string;
  groupId: CoupangGoodsGroupId;
  ageLabel: string;
  productName: string;
  coupangUrl: string;
  imageUrl?: string;
};

/** 로비 2번 첫 화면 버튼. 화장품 코너는 일반 상품 바로 아래 */
export const COUPANG_GOODS_GROUPS: CoupangGoodsGroup[] = [
  { id: "age-0-3", label: "0-3세용 물품" },
  { id: "age-3-5", label: "3-5세용 물품" },
  { id: "age-6-7", label: "6-7세용 물품" },
  { id: "age-0-7", label: "0-7세용 공통" },
  { id: "general", label: "일반 상품" },
  { id: "cosmetics", label: "화장품 코너" },
];

/** 일반 상품 안에서 나누는 네 칸. 상품 링크는 나중에 넣음 */
export const COUPANG_GENERAL_CORNERS: CoupangGoodsGroup[] = [
  { id: "general-food", label: "식품 코너" },
  { id: "general-living", label: "생활 용품 코너" },
  { id: "general-season", label: "계절 용품 코너" },
  { id: "general-etc", label: "기타" },
];

/**
 * 이미 방에 있던 파트너 상품만 나이 칸으로 옮김.
 * 없는 칸은 비워 두고, 상품을 지어내지 않음.
 */
export const COUPANG_GOODS_PRODUCTS: CoupangGoodsProduct[] = [
  {
    id: "tulip-0-4",
    groupId: "age-0-3",
    ageLabel: "0~4세 · 국민 육아템 아기 동요",
    productName:
      "스마트베어 튤립 사운드북 분홍이 3종 + 실리콘 커버 세트 (예쁜아기동요·아기동요세상·아기똑똑동요)",
    coupangUrl: "https://link.coupang.com/a/jpFoaPoOjs",
    imageUrl: "https://exit.ohou.se/b9bd42f57cde7357afa0ba336e7d72844bb54d43/sunbook.com/upload/hd/220901/1-35ts/main.jpg",
  },
  {
    id: "greenfinger-baby-lotion",
    groupId: "age-0-3",
    ageLabel: "아기 보습 · 매일 바르는 베이비 로션",
    productName: "그린핑거 촉촉한 자연보습 베이비 로션, 500ml, 1개",
    coupangUrl: "https://link.coupang.com/a/jJq0zrS0cK",
    imageUrl:
      "https://thumbnail8.coupangcdn.com/thumbnails/remote/492x492ex/image/vendor_inventory/31be/548f5d6cb6b0a3b3b57dd971d2a7f7c0c0db8b77473518c8fbef73f50d89.jpg",
  },
  {
    id: "atopalm-mle-lotion",
    groupId: "age-0-3",
    ageLabel: "유아 보습 · MLE 로션",
    productName: "아토팜 MLE 유아로션, 300ml, 1개",
    coupangUrl: "https://link.coupang.com/a/jJq38rJ9W0",
    imageUrl: "https://cashcow-partners.vercel.app/images/026-hero.jpg",
  },
  {
    id: "hauzian-uv-sterilizer-uvl900",
    groupId: "age-0-3",
    ageLabel: "아기 필수품 · 젖병 소독기",
    productName: "하우지안 UV 살균기 젖병소독기, UVL900",
    coupangUrl: "https://link.coupang.com/a/jJZRkowDfM",
    imageUrl:
      "https://thumbnail.coupangcdn.com/thumbnails/remote/492x492ex/image/vendor_inventory/436a/af64841a3083ad1edc2a6992db92056e221696d6c47ad08a6b426315e132.jpg",
  },
  {
    id: "huggies-naturemade-band-2-58",
    groupId: "age-0-3",
    ageLabel: "아기 필수품 · 밴드형 기저귀",
    productName: "하기스 2025 네이처메이드 밴드형 기저귀 남녀공용, 2단계, 58매",
    coupangUrl: "https://link.coupang.com/a/jJZSxuQwX6",
    imageUrl:
      "https://shopping.toss.im/live/taca/ai/OGFlOTQw/QUs4YjdMUTNOazdjN0V1WmE4emt4bU41bUMzTFp2U3RucGVVNXpzSGhGalU.png",
  },
  {
    id: "babypuree-trike-t2-black",
    groupId: "age-0-3",
    ageLabel: "아기 필수품 · 트라이크 유모차",
    productName: "베이블퓨어리 트라이크 유모차 T2, 블랙",
    coupangUrl: "https://link.coupang.com/a/jJZTJ2jzaK",
    imageUrl:
      "https://t2a.coupangcdn.com/thumbnails/remote/705x705ex/image/retail/images/1421314276978778-0d5daa54-6e97-4ddf-94ad-af3b6982659f.jpg",
  },
  {
    id: "doubleheart-bottle-160-twin",
    groupId: "age-0-3",
    ageLabel: "출산 준비 · 젖병",
    productName: "더블하트 모유실감 3세대 PPSU 노꼭지 젖병 트윈팩, 제뉴인화이트, 160ml, 2개",
    coupangUrl: "https://link.coupang.com/a/jMMqEL5MJM",
    imageUrl:
      "https://t2a.coupangcdn.com/thumbnails/remote/212x212ex/image/vendor_inventory/2acd/1cc1b0b0051e2b3c7ed99fcaa54979797123cf61ff6ba50b223182d3863f.jpg",
  },
  {
    id: "sense2030-baby-bath-ivory",
    groupId: "age-0-3",
    ageLabel: "출산 준비 · 아기 욕조",
    productName: "센스2030 베이비 다용도 욕조, 아이보리, 1개",
    coupangUrl: "https://link.coupang.com/a/jMMsn0ApAO",
    imageUrl:
      "https://t2c.coupangcdn.com/thumbnails/remote/212x212ex/image/retail/images/340299011759912-5cc19ce3-b534-4f05-8ca9-9494db633e24.jpg",
  },
  {
    id: "mallanghani-swaddle-organic-mesh",
    groupId: "age-0-3",
    ageLabel: "출산 준비 · 속싸개",
    productName: "말랑하니 국내생산 스와들 속싸개 오가닉 메쉬",
    coupangUrl: "https://link.coupang.com/a/jMMZzDbR9M",
    imageUrl:
      "https://thumbnail1.coupangcdn.com/thumbnails/remote/212x212ex/image/vendor_inventory/2868/6162c0fdea095c758e18fd8220ae704cd31089c4d4a62bb5bc5d091782a2.jpg",
  },
  {
    id: "mothersbaby-waffle-nursing-pillow-beige",
    groupId: "age-0-3",
    ageLabel: "출산 준비 · 수유쿠션",
    productName: "마더스베이비 유아용 와플 D자형 수유쿠션, 베이지",
    coupangUrl: "https://link.coupang.com/a/jMM2a8FhJI",
    imageUrl:
      "https://thumbnail7.coupangcdn.com/thumbnails/remote/212x212ex/image/retail/images/2025/04/03/15/5/664dd2b3-12e7-4c45-8ef0-af369d172852.jpg",
  },
  {
    id: "magnet-3-4",
    groupId: "age-3-5",
    ageLabel: "3~4세 · 숫자 감각 익히기",
    productName: "마이리틀타이거 한글 숫자 자석 놀이 가방, 혼합색상, 1개",
    coupangUrl: "https://link.coupang.com/a/jpkBOAuTw4",
    imageUrl: "https://media.ssbooks.com/Shop/productimages/45000/C1210_44876_1.jpg",
  },
  {
    id: "magnet-4-5",
    groupId: "age-3-5",
    ageLabel: "4~5세 · 한글 자음·모음과 친해지기",
    productName: "자석글자 세종 한글, 1개, 78피스",
    coupangUrl: "https://link.coupang.com/a/jpkFsxGvBY",
    imageUrl:
      "https://cdn.ownerclan.com/_4B8wD7XNo~84nbDSC31MFOFZxNV~v~y8W70ZjI~EhY/marketize/640/as/v1.jpg",
  },
  {
    id: "magnet-5-6",
    groupId: "age-3-5",
    ageLabel: "5~6세 · 한글 글자 조합하기",
    productName:
      "리드앤플레이 한글떼기 5세 6세 7세 가르치기 자석글자 한글교구 빨간색 자음 + 파란색 모음 세트, 1세트, 154피스",
    coupangUrl: "https://link.coupang.com/a/jpkJVkQ7yu",
    imageUrl: "https://thumbnail.coupangcdn.com/thumbnails/remote/492x492ex/image/vendor_inventory/image_audit/advertiser/1760540264532/f995b6cf-335f-4583-aa30-e2e778a0cb62.jpg",
  },
  {
    id: "peppa-3-6",
    groupId: "age-3-5",
    ageLabel: "3~6세 · 엄마표 영어 입문",
    productName:
      "Peppa Pig Favourite Stories: 10 Books Boxed Set (페파피그 영어 그림책 10권 박스 세트, 동방북스)",
    coupangUrl: "https://link.coupang.com/a/jpv7w3Z0OO",
    imageUrl: "https://image.coupangcdn.com/image/vendor_inventory/9532/8b538d6327d50b167e8b64422139fa26c53dbd86e3c7c90ebd334203aeb6.jpg",
  },
  {
    id: "mikou-kickboard-3-5",
    groupId: "age-3-5",
    ageLabel: "3~5세 · 접이식 발광 킥보드",
    productName: "미코우 아동용 접이식 발광 킥보드, 쿨스토리, 1개",
    coupangUrl: "https://link.coupang.com/a/jMYo2E3VMO",
    imageUrl:
      "https://t4c.coupangcdn.com/thumbnails/remote/212x212ex/image/retail/images/10556624066528-6e3f5a42-973e-4749-8cf9-3572d18ca180.jpg",
  },
  {
    id: "lego-duplo-10913-3-5",
    groupId: "age-3-5",
    ageLabel: "3~5세 · 브릭 놀이",
    productName: "레고 듀플로 브릭 박스 10913, 혼합 색상, 1개",
    coupangUrl: "https://link.coupang.com/a/jMYjZrNYgm",
    imageUrl:
      "https://t3a.coupangcdn.com/thumbnails/remote/212x212ex/image/retail/images/187819524542020-d666be77-580a-49cc-be07-a6cb964640aa.jpg",
  },
  {
    id: "dalnim-kitchen-play-3-5",
    groupId: "age-3-5",
    ageLabel: "3~5세 · 주방놀이",
    productName: "달님이 행복한 요리시간 주방놀이 세트, 혼합색상, 1개",
    coupangUrl: "https://link.coupang.com/a/jMYl8p1B6a",
    imageUrl:
      "https://thumbnail4.coupangcdn.com/thumbnails/remote/212x212ex/image/retail/images/34686228813551-c4e0915c-f261-4c45-9f63-88202a032e77.jpg",
  },
  {
    id: "plesta-multi-desk-3-5",
    groupId: "age-3-5",
    ageLabel: "3~5세 · 유아 책상 의자 세트",
    productName: "플레스타 멀티데스크 유아 책상 의자 세트, 멀티데스크세트, 베이지",
    coupangUrl: "https://link.coupang.com/a/jMYnQKdOUu",
    imageUrl:
      "https://thumbnail6.coupangcdn.com/thumbnails/remote/212x212ex/image/vendor_inventory/4b68/51f15397402e66b16e855aa010198a972285054d4bf3544b9e6d62c1897d.jpg",
  },
  {
    id: "magnet-6-7",
    groupId: "age-6-7",
    ageLabel: "6~7세 · 영어 알파벳 익히기",
    productName:
      "리틀빈 자석글자 한글교구 세이펜호환 4세 5세 6세 7세 유아 한글공부 입학전 학습 EVA KC인증, 4개, 145피스",
    coupangUrl: "https://link.coupang.com/a/jpkOpMirRs",
    imageUrl:
      "https://cdn-optimized.imweb.me/upload/S202509162bd86b7a4b4a8/1755e06dca015.jpg?w=750",
  },
  {
    id: "namecoco-name-sticker",
    groupId: "age-6-7",
    ageLabel: "준비물 이름표 · 방수 네임스티커",
    productName:
      "네임코코 방수네임스티커 실속구성 패키지, 패키지 SP4-홀로그램종합세트, 288개입, 1개",
    coupangUrl: "https://link.coupang.com/a/jJHn8pm8js",
    imageUrl:
      "https://thumbnail7.coupangcdn.com/thumbnails/remote/492x492ex/image/vendor_inventory/images/2018/12/28/16/5/8f90e9b9-6941-4e9a-b0c4-1aa5cd85f066.jpg",
  },
  {
    id: "tuco-coma-pencil-2b",
    groupId: "age-6-7",
    ageLabel: "취학 준비 · 삼각그립 교정연필",
    productName:
      "투코비 코마 삼각그립 교정연필 세트 2B TC-P11, 혼합색상, 12개",
    coupangUrl: "https://link.coupang.com/a/jJHpIPJwUm",
    imageUrl:
      "https://thumbnail.coupangcdn.com/thumbnails/remote/640x640ex/image/retail/images/2024/02/29/12/6/5bca4571-582d-428a-a758-4c139e57e3ff.png",
  },
  {
    id: "pororo-spoon-set",
    groupId: "age-0-7",
    ageLabel: "어린이집·유치원 등원 준비물",
    productName:
      "릴팡 뽀로로잡스 입체 편한 어린이 스푼+포크+케이스 세트 PR5980, 혼합색상, 1세트",
    coupangUrl: "https://link.coupang.com/a/jAXj7YcckC",
    imageUrl: "https://thumbnail.coupangcdn.com/thumbnails/remote/640x640ex/image/retail/images/1136994796675829-ff0ff492-d8f1-423f-b407-2ed0c1ab0501.png",
  },
  {
    id: "nap-blanket",
    groupId: "age-0-7",
    ageLabel: "어린이집·유치원 등원 준비물",
    productName: "아리베베 어린이집 낮잠이불 세트 분리형, 화이트베어핑크",
    coupangUrl: "https://link.coupang.com/a/jq8dR0VsVU",
    imageUrl: "https://thumbnail.coupangcdn.com/thumbnails/remote/492x492ex/image/retail/images/482055527687626-87c385b2-20a6-4a65-a12f-5e57e921b4e6.jpg",
  },
  {
    id: "kamill-hand-cream",
    groupId: "cosmetics",
    ageLabel: "엄마 손 보습 · 자주 씻는 손에",
    productName: "카밀 핸드크림 클래식, 100ml, 3개",
    coupangUrl: "https://link.coupang.com/a/jO3rDlnD6y",
    imageUrl:
      "https://t4c.coupangcdn.com/thumbnails/remote/212x212ex/image/retail/images/329801364733669-f77b85a1-2098-437b-8ce2-7edaa31d3f91.jpg",
  },
  {
    id: "senka-perfect-whip",
    groupId: "cosmetics",
    ageLabel: "엄마 세안 · 매일 쓰는 클렌징폼",
    productName: "센카 퍼펙트 휩 페이셜 워시 FA 클렌징폼, 120g, 2개",
    coupangUrl: "https://link.coupang.com/a/jO3lSgZurk",
    imageUrl:
      "https://thumbnail8.coupangcdn.com/thumbnails/remote/212x212ex/image/retail/images/2026/03/24/12/4/83b59b3e-3a6d-4a39-b2f7-607a2cf6b40f.jpg",
  },
  {
    id: "laneige-waterbank-2step",
    groupId: "cosmetics",
    ageLabel: "엄마 수분 케어 · 토너+에멀전",
    productName:
      "라네즈 워터뱅크 블루 히알루로닉 2 스텝 에센셜 중건성용 기초 2종, 1세트",
    coupangUrl: "https://link.coupang.com/a/jJbgB3Z5R6",
    imageUrl:
      "https://thumbnail.coupangcdn.com/thumbnails/remote/640x640ex/image/vendor_inventory/d3f3/d15de535b2738a608adc2718cf65427d9ff3e30ef48e77c7f5ef3aa9d8e3.png",
  },
  {
    id: "drg-black-snail-prestige-4set",
    groupId: "cosmetics",
    ageLabel: "엄마 탄력 케어 · 기초 4종 세트",
    productName: "닥터지 블랙 스네일 프레스티지 기초화장품 4종 세트, 1세트",
    coupangUrl: "https://link.coupang.com/a/jJbko9gYQS",
    imageUrl:
      "https://thumbnail.coupangcdn.com/thumbnails/remote/492x492ex/image/retail/images/432775067372324-865789fe-313c-443b-be11-4d0580e08920.jpg",
  },
  {
    id: "tonymoly-ceramide-mochi-toner-500",
    groupId: "cosmetics",
    ageLabel: "엄마 토너 · 대용량 보습 토너",
    productName: "토니모리 세라마이드 모찌 토너, 500ml, 1개",
    coupangUrl: "https://link.coupang.com/a/jJYXpsSRH2",
    imageUrl:
      "https://thumbnail7.coupangcdn.com/thumbnails/remote/500x500ex/image/retail/images/7109154958678430-062f5089-3b66-4c5a-b70d-43a6272fcd1a.png",
  },
  {
    id: "wellage-real-hyaluronic-blue-ampoule-100",
    groupId: "cosmetics",
    ageLabel: "엄마 앰플 · 히알루로닉 수분 앰플",
    productName: "웰라쥬 리얼 히알루로닉 블루 앰플, 100ml, 1개",
    coupangUrl: "https://link.coupang.com/a/jJYYo3gTrU",
    imageUrl:
      "https://thumbnail9.coupangcdn.com/thumbnails/remote/492x492ex/image/rs_quotation_api/pw21iaqw/55c83009ff2d4be2a77c94c8bbc7debe.jpg",
  },
  {
    id: "physiogel-daily-moisture-facial-cream-75",
    groupId: "cosmetics",
    ageLabel: "엄마 보습 크림 · 매일 쓰는 페이셜 크림",
    productName: "피지오겔 데일리 모이스쳐 테라피 페이셜 크림, 75ml, 1개",
    coupangUrl: "https://link.coupang.com/a/jJYZndWRZQ",
    imageUrl:
      "https://thumbnail.coupangcdn.com/thumbnails/remote/640x640ex/image/retail/images/299045051060997-32aaa76d-060a-432f-98c0-2e18724f15d9.png",
  },
  {
    id: "ahc-premier-line-tightening-eye-cream-60",
    groupId: "cosmetics",
    ageLabel: "엄마 아이크림 · 눈가 케어",
    productName: "AHC 프리미어 라인 타이트닝 앰플 인 아이크림, 60ml, 1개",
    coupangUrl: "https://link.coupang.com/a/jJY0KjJ6HJ",
    imageUrl:
      "https://t4c.coupangcdn.com/thumbnails/remote/492x492ex/image/rs_quotation_api/ioluict5/77c449cd1c6c497eb5c643d7d8aa8102.png",
  },
  {
    id: "estee-lauder-advanced-night-repair-50",
    groupId: "cosmetics",
    ageLabel: "엄마 세럼 · 갈색병 세럼",
    productName:
      "에스티로더 어드밴스드 나이트 리페어 싱크로나이즈드 멀티 리커버리 콤플렉스 세럼, 50ml, 1개",
    coupangUrl: "https://link.coupang.com/a/jKLwJMQneK",
    imageUrl:
      "https://sep-item.ssgcdn.com/84/35/24/item/1000601243584_i1_350.jpg",
  },
  {
    id: "hera-black-cushion-duo-21n1",
    groupId: "cosmetics",
    ageLabel: "엄마 쿠션 · 블랙 쿠션 듀오",
    productName:
      "HERA 본사 정품 헤라 블랙 쿠션 파운데이션 듀오 본품 15g + 리필 15g 세트, 21N1, 1개",
    coupangUrl: "https://link.coupang.com/a/jKLIKVuy5c",
    imageUrl:
      "https://thumbnail.coupangcdn.com/thumbnails/remote/657x657q90trim/image/retail/images/2024/10/21/10/5/a9139142-4d4d-4cd9-a57d-b48b2c8d19a1.jpg",
  },
  {
    id: "sulwhasoo-essential-firming-3set",
    groupId: "cosmetics",
    ageLabel: "엄마 기초 세트 · 설화수 탄력 3종",
    productName: "설화수 탄력 3종 세트, 1세트",
    coupangUrl: "https://link.coupang.com/a/jKLYKs5iy4",
    imageUrl:
      "https://item.elandrs.com/r/image/item/2024-10-23/d4d61a88-6662-47a6-891d-7fa29200d4f4.jpg",
  },
  {
    id: "sulwhasoo-first-care-serum-vi-set-90",
    groupId: "cosmetics",
    ageLabel: "엄마 에센스 · 윤조 6세대 에센스",
    productName: "설화수 윤조 6세대 에센스 세트, 1개, 90ml",
    coupangUrl: "https://link.coupang.com/a/jKL0mgdULk",
    imageUrl: "https://asset.m-gs.kr/prod/1021458362/1/550",
  },
  {
    id: "ottogi-cooked-rice-210-12",
    groupId: "general-food",
    ageLabel: "떨어지면 사는 것 · 즉석밥",
    productName: "오뚜기 흰밥, 210g, 12개",
    coupangUrl: "https://link.coupang.com/a/jJHVTKvP2q",
    imageUrl:
      "https://image2.coupangcdn.com/image/vendor_inventory/b795/49e76b5e1c607c8fbabab100c7c2bae5b7da4b8444f8e749974a2263e79b.jpg",
  },
  {
    id: "yangban-perilla-seaweed-48",
    groupId: "general-food",
    ageLabel: "아이 반찬 · 들기름 도시락김",
    productName: "양반 들기름 도시락김, 4.5g, 48개",
    coupangUrl: "https://link.coupang.com/a/jJHWWPRfrw",
    imageUrl:
      "https://image12.coupangcdn.com/image/retail/images/257329882298154-ec30ecb3-ec2d-4f2f-b7b8-7530cfa6eb6f.jpg",
  },
  {
    id: "sajo-tuna-150-8",
    groupId: "general-food",
    ageLabel: "상비 식품 · 참치캔",
    productName: "사조참치 살코기 안심따개, 150g, 8개",
    coupangUrl: "https://link.coupang.com/a/jJHX7rb98C",
    imageUrl:
      "https://thumbnail.coupangcdn.com/thumbnails/remote/492x492ex/image/retail/images/250528606154598-be17028a-db37-415a-bff2-310d67f5d427.jpg",
  },
  {
    id: "shin-ramyun-120-10",
    groupId: "general-food",
    ageLabel: "상비 식품 · 신라면",
    productName: "신라면, 120g, 10개",
    coupangUrl: "https://link.coupang.com/a/jJ4UhUpwR2",
    imageUrl:
      "https://image6.coupangcdn.com/image/vendor_inventory/8f85/43a2985ac0abe796f1267e2bac971c8e6791be8d0f24ccf7827eb7948d04.jpg",
  },
  {
    id: "haitai-baked-potato-24-12",
    groupId: "general-food",
    ageLabel: "아이 간식 · 구운감자",
    productName: "해태제과 구운감자, 24g, 12개",
    coupangUrl: "https://link.coupang.com/a/jJ47b7roHc",
    imageUrl:
      "https://thumbnail.coupangcdn.com/thumbnails/remote/492x492ex/image/vendor_inventory/bf05/909b3490c66225802f522914e99f6edd7765218937b39b7d90acd7725b5b.png",
  },
  {
    id: "honeyland-acacia-honey-2-4kg",
    groupId: "general-food",
    ageLabel: "부모님 선물 · 아카시아꿀",
    productName: "허니랜드 지리산 아카시아꿀, 2.4kg, 1개",
    coupangUrl: "https://link.coupang.com/a/jKPkgOwSbc",
    imageUrl:
      "https://img.danuri.io/catalog-image/845/900/039/0d88438100434cb2883fd0e6482d974e.jpg",
  },
  {
    id: "yoongojip-daily-nuts-3set",
    groupId: "general-food",
    ageLabel: "부모님 선물 · 데일리 너츠 견과세트",
    productName: "윤고집 데일리 너츠 견과세트, 3세트",
    coupangUrl: "https://link.coupang.com/a/jO3oY0Jpp6",
    imageUrl:
      "https://thumbnail3.coupangcdn.com/thumbnails/remote/212x212ex/image/vendor_inventory/images/06ec7358-6096-48c6-b0e1-f339bf240cca6314113618937739639.png",
  },
  {
    id: "beksul-european-pure-olive-oil-500-3",
    groupId: "general-food",
    ageLabel: "집안 살림 · 퓨어 올리브유",
    productName: "백설 유러피안 퓨어 올리브유, 500ml, 3개",
    coupangUrl: "https://link.coupang.com/a/jKPxbzepjg",
    imageUrl:
      "https://ads-partners.coupang.com/image1/vUG68LG9o5gq1zxQvUjQ5uH0JFhL_DpUWzcLJ59PD3jyGruceXMEutdJbASK57n792IFoQpqHq-B8IzUDANkqQllgxSAsAHbE0o1rhEeYT2gz_Li_VbDlbmt2oMNFGtR1n99bgBTHa7jOeoLm5ac-H8TwzandmHoc9vRBUIhxsZ61KHv2eIIlJVL3JCMOr5lkDoXvQS9tRDKGDqYLoB9gE7pOJXtXY-4PKH7Hz7TodTGBYh0gayrdPQmYbwze_dUSAM_zJUxz9nYQQIky0Av46dhlOJTtECrjQ==",
  },
  {
    id: "richam-gift-set-2",
    groupId: "general-food",
    ageLabel: "부모님 선물 · 리챔 햄 선물세트",
    productName: "리챔 2호 햄 선물세트 + 부직포백, 1세트",
    coupangUrl: "https://link.coupang.com/a/jKPzqRmV6O",
    imageUrl:
      "https://image2.lotteimall.com/goods/45/35/93/1287933545_1.jpg/dims/resizemc/550x550/optimize",
  },
  {
    id: "comet-baby-wipes-original-100-10",
    groupId: "general-living",
    ageLabel: "떨어지면 사는 것 · 아기물티슈",
    productName: "코멧 오리지널 유아용 아기물티슈 캡형, 50g, 100매, 10개",
    coupangUrl: "https://link.coupang.com/a/jJI2BdzXFY",
    imageUrl:
      "https://thumbnail.coupangcdn.com/thumbnails/remote/492x492ex/image/retail/images/2280411951926949-3681fab3-309f-43c2-84df-a7a19335b9de.jpg",
  },
  {
    id: "codi-lavender-toilet-paper-30",
    groupId: "general-living",
    ageLabel: "떨어지면 사는 것 · 롤화장지",
    productName: "코디 라벤더 스페셜 3겹 롤화장지, 30m, 30롤, 1개",
    coupangUrl: "https://link.coupang.com/a/jJM8PwkIA8",
    imageUrl:
      "https://thumbnail.coupangcdn.com/thumbnails/remote/492x492ex/image/retail/images/456804861050169-8bd5b2cd-23f9-47aa-951d-bf6956fef124.jpg",
  },
  {
    id: "pongpong-dish-soap-refill-1-2-2",
    groupId: "general-living",
    ageLabel: "떨어지면 사는 것 · 주방세제 리필",
    productName:
      "퐁퐁 천연 오렌지 오일 담은 친환경 주방세제 코코넛 오일 유래 세정 성분 함유 리필, 1.2L, 2개",
    coupangUrl: "https://link.coupang.com/a/jJNikj8guG",
    imageUrl:
      "https://thumbnail.coupangcdn.com/thumbnails/remote/657x657q90trim/image/vendor_inventory/image_audit/stage/manual/b58b62d7-963b-40dd-b294-b2d1f0c23703_1758004099665.jpeg",
  },
  {
    id: "comet-kitchen-towel-150-8",
    groupId: "general-living",
    ageLabel: "떨어지면 사는 것 · 키친타월",
    productName: "코멧 깨끗한 천연펄프 2겹 키친타월 150매, 8롤, 1개",
    coupangUrl: "https://link.coupang.com/a/jJNfrRL1TE",
    imageUrl:
      "https://thumbnail.coupangcdn.com/thumbnails/remote/492x492ex/image/retail/images/77501536142093-e3d45edd-9f61-4817-9073-b527fca4280f.png",
  },
  {
    id: "homeplanet-humidifier-rd210-4l",
    groupId: "general-season",
    ageLabel: "겨울 준비 · 초음파 가습기",
    productName: "홈플래닛 초음파 가습기 4L, RD210, 화이트",
    coupangUrl: "https://link.coupang.com/a/jJO7uLa7A4",
    imageUrl:
      "https://thumbnail.coupangcdn.com/thumbnails/remote/640x640ex/image/retail/images/323618008542155-4fc1aca1-01d2-410e-a476-9abb9c4030b6.jpg",
  },
  {
    id: "rollitree-kids-fake-turtleneck-neckwarmer",
    groupId: "general-season",
    ageLabel: "겨울 준비 · 아동 넥워머",
    productName: "롤리트리 아동용 페이크 목폴라 넥워머",
    coupangUrl: "https://link.coupang.com/a/jJO8xI27ky",
    imageUrl:
      "https://img2a.coupangcdn.com/image/retail/images/367416249466866-08069b22-39ce-46c4-bed7-c8767dfac88d.jpg",
  },
  {
    id: "locknlock-daily-slimfit-tumbler-blue-400",
    groupId: "general-season",
    ageLabel: "겨울 준비 · 원터치 텀블러",
    productName: "락앤락 데일리 슬림핏 원터치 텀블러, 블루, 400ml, 1개",
    coupangUrl: "https://link.coupang.com/a/jJO9ArCOQe",
    imageUrl:
      "https://image6.coupangcdn.com/image/vendor_inventory/9bb9/ca934dcb5a435260c74a80bc52f2d25b9e1db8f38e64086518353999033e.jpg",
  },
  {
    id: "pinkfong-babyshark-bag-sticker",
    groupId: "general-etc",
    ageLabel: "아이 놀이 · 아기상어 가방스티커",
    productName: "가방스티커, 아기상어, 핑크퐁",
    coupangUrl: "https://link.coupang.com/a/jJRQ1xUqQ0",
    imageUrl:
      "https://thumbnail.coupangcdn.com/thumbnails/remote/640x640ex/image/1025_amir_coupang_oct_80k/a426/6e2a6f24a866a2f2e705892aa151a8fb86e6fcf576af71db9aa37782b54e.jpg",
  },
  {
    id: "iris-living-box-mcb-34-clear-8",
    groupId: "general-etc",
    ageLabel: "장난감 정리 · 속이 보이는 리빙박스",
    productName: "아이리스 국내생산 속이 보이는 리빙박스 MCB-34, 투명, 8개",
    coupangUrl: "https://link.coupang.com/a/jJRSNKfhHU",
    imageUrl:
      "https://thumbnail.coupangcdn.com/thumbnails/remote/1000x1000ex/image/retail/images/2150667066829473-dcab3e01-1e12-48d7-bc8f-c589414e2e7f.jpg",
  },
  {
    id: "ai-kkaekkeuthae-handwash-powder-250-2",
    groupId: "general-etc",
    ageLabel: "손 씻기 습관 · 거품 핸드워시",
    productName: "아이깨끗해 핸드워시 순 보송보송 파우더향, 250ml, 2개",
    coupangUrl: "https://link.coupang.com/a/jJRUFVNFcW",
    imageUrl:
      "https://thumbnail.coupangcdn.com/thumbnails/remote/640x640ex/image/retail/images/76305410199903-5338eb25-e307-4cb3-8c48-23573eaddfab.jpg",
  },
  {
    id: "samhu-knee-brace-black-2",
    groupId: "general-etc",
    ageLabel: "부모님 선물 · 무릎보호대",
    productName: "삼후 무릎보호대, 2개, 블랙",
    coupangUrl: "https://link.coupang.com/a/jJVUwFJFka",
    imageUrl:
      "https://thumbnail9.coupangcdn.com/thumbnails/remote/490x490ex/image/vendor_inventory/2032/e26c930da885b5c057551a11eb64b3706738e2d7dab1683dbc6c6741c967.png",
  },
  {
    id: "senior-nonslip-socks-6pairs",
    groupId: "general-etc",
    ageLabel: "부모님 선물 · 미끄럼방지 양말",
    productName: "어르신 요양원 노약자 노인 미끄럼방지 양말 논슬립삭스 6켤레 세트",
    coupangUrl: "https://link.coupang.com/a/jJVWw66y16",
    imageUrl:
      "https://thumbnail.coupangcdn.com/thumbnails/remote/492x492ex/image/vendor_inventory/image_audit/stage/manual/88849f65ad0c7af09c6ba213a8218975dde9ae3818b328cd355cf9650606_1764226023240.jpg",
  },
  {
    id: "jespa-heating-pad-shp6751-black-stripe",
    groupId: "general-etc",
    ageLabel: "부모님 선물 · 전기 온열 찜질기",
    productName:
      "제스파 국내제조 전기 온열 찜질기, SHP6751, 블랙스트라이프3",
    coupangUrl: "https://link.coupang.com/a/jJV8emO8VU",
    imageUrl:
      "https://thumbnail8.coupangcdn.com/thumbnails/remote/492x492ex/image/product/image/vendoritem/2019/04/23/4203322541/d3cc154c-6116-4250-84b5-edd6dc8e14a2.jpg",
  },
  {
    id: "allcover-light-large-magnifier-1",
    groupId: "general-etc",
    ageLabel: "부모님 선물 · 대형 돋보기",
    productName: "올커버 라이트 대형돋보기, 1개",
    coupangUrl: "https://link.coupang.com/a/jJV6VJkcXA",
    imageUrl:
      "https://image1.coupangcdn.com/image/retail/images/342998321442575-ef467800-b3df-4570-8b2c-8eca49d7f679.jpg",
  },
  {
    id: "elephant-cane-quad-folding-brown-1",
    groupId: "general-etc",
    ageLabel: "부모님 선물 · 네발 지팡이",
    productName:
      "코끼리지팡이 초경량 네발 4발 노인 어르신 할머니 할아버지 가벼운 접이식 길이조절용 지팡이, 브라운, 1개",
    coupangUrl: "https://link.coupang.com/a/jJ3fThyUI8",
    imageUrl:
      "https://image.couspi.com/cdn/6633322735/vendor_inventory/3093/594f267539f3bcdf629b3faa1aa95c4f15d2e37495e38ed0fd6d6233c2da.jpg",
  },
  {
    id: "harukkum-wide-bath-chair-gray",
    groupId: "general-etc",
    ageLabel: "부모님 선물 · 목욕 의자",
    productName: "하루꿈 넓은 목욕의자 욕실 미끄럼방지 의자 튼튼한 다용도 스툴, 그레이",
    coupangUrl: "https://link.coupang.com/a/jJ3qksv7QW",
    imageUrl:
      "https://thumbnail.coupangcdn.com/thumbnails/remote/492x492ex/image/vendor_inventory/2a05/b3d1e2886eaed7ff829cc3576a1784a8be969caa79aff747f02666c6acd8.png",
  },
  {
    id: "beat-ttaga-ssok-mite-liquid-refill-2l-2",
    groupId: "general-living",
    ageLabel: "떨어지면 사는 것 · 액상세제 리필",
    productName: "비트 때가쏙 진드기 일반 액상세제 리필, 2L, 2개",
    coupangUrl: "https://link.coupang.com/a/jJ5QC2ticC",
    imageUrl:
      "https://thumbnail.coupangcdn.com/thumbnails/remote/492x492ex/image/retail/images/245457818332822-787f56d4-c524-45ce-86de-e850cd4fc9dc.jpg",
  },
  {
    id: "perioe-new-fresh-alpha-toothpaste-170g-10",
    groupId: "general-living",
    ageLabel: "떨어지면 사는 것 · 치약",
    productName: "페리오 뉴 후레쉬 알파 치약, 170g, 10개",
    coupangUrl: "https://link.coupang.com/a/jJ50yEOM68",
    imageUrl:
      "https://thumbnail14.coupangcdn.com/thumbnails/remote/492x492ex/image/retail/images/188403084963689-47857b3a-1ee0-4ddb-b30c-8cfa6b3c2f59.jpg",
  },
  {
    id: "comet-recycling-bag-60l-200",
    groupId: "general-living",
    ageLabel: "떨어지면 사는 것 · 분리수거 비닐봉투",
    productName: "코멧 뽑아쓰는 분리수거 배접 비닐봉투, 200개, 60L",
    coupangUrl: "https://link.coupang.com/a/jJ52p79xOm",
    imageUrl:
      "https://thumbnail.coupangcdn.com/thumbnails/remote/492x492ex/image/retail/images/5799846670344-7cae1351-565d-4150-83e7-72756ac547bb.jpg",
  },
  {
    id: "downy-aromafloral-softener-8-5l-1",
    groupId: "general-living",
    ageLabel: "떨어지면 사는 것 · 섬유유연제",
    productName: "다우니 고농축 섬유유연제 아로마플로럴 본품, 8.5L, 1개",
    coupangUrl: "https://link.coupang.com/a/jJ7nWB8qnk",
    imageUrl:
      "https://thumbnail.coupangcdn.com/thumbnails/remote/492x492ex/image/retail/images/509746002366895-167cb8e3-c7c7-4241-9221-3fa8787830fc.jpg",
  },
  {
    id: "pantene-severe-damage-shampoo-1-2l-2",
    groupId: "general-living",
    ageLabel: "떨어지면 사는 것 · 극손상케어 샴푸",
    productName: "팬틴 극손상케어 샴푸, 1.2L, 2개",
    coupangUrl: "https://link.coupang.com/a/jJ7p0tRkbc",
    imageUrl:
      "https://thumbnail.coupangcdn.com/thumbnails/remote/640x640ex/image/retail/images/406500172653528-3f432113-e255-4572-8c8b-b55336a84695.png",
  },
  {
    id: "cottoncloud-hotel-towel-200g-softbrown-10",
    groupId: "general-living",
    ageLabel: "집안 살림 · 호텔수건 10장",
    productName: "코튼클라우드 호텔수건 200g 40수 코마사, 소프트브라운, 10개",
    coupangUrl: "https://link.coupang.com/a/jJ7rIo4PxQ",
    imageUrl:
      "https://thumbnail.coupangcdn.com/thumbnails/remote/640x640ex/image/retail/images/2025/09/17/10/0/60ba05a6-4d47-4f25-86bf-c77813cb4bb3.jpg",
  },
  {
    id: "dorco-pace7-razor-blades-11p-1",
    groupId: "general-living",
    ageLabel: "집안 살림 · 면도기 기획세트",
    productName: "PACE7기획세트, 면도기 + 면도날 11p, 1개",
    coupangUrl: "https://link.coupang.com/a/jJ7tsP1v88",
    imageUrl:
      "https://images.jkn.co.kr/data/images/full/112/99/1129972.jpg?v=1795622441&width=1200",
  },
  {
    id: "oralb-crossaction-pro-expert-toothbrush-6",
    groupId: "general-living",
    ageLabel: "집안 살림 · 칫솔",
    productName: "오랄비 크로스액션 프로 엑스퍼트 탁월한 세정 칫솔 랜덤색상, 6개입, 1개",
    coupangUrl: "https://link.coupang.com/a/jMINiJfZ3A",
    imageUrl:
      "https://t2a.coupangcdn.com/thumbnails/remote/212x212ex/image/retail/images/2025/11/18/16/4/fd0c9665-9ee9-4ca3-8647-6546ce9fa71b.png",
  },
  {
    id: "motherk-laundry-net-square-3",
    groupId: "general-living",
    ageLabel: "집안 살림 · 세탁망",
    productName: "마더케이 무형광 세탁망 사각 3종, 혼합색상, 1세트",
    coupangUrl: "https://link.coupang.com/a/jMIOjWpCYm",
    imageUrl:
      "https://t4a.coupangcdn.com/thumbnails/remote/212x212ex/image/retail/images/99984638326419-68e38f36-f84c-4ba2-a2a4-3d81f0a01d8c.jpg",
  },
  {
    id: "risco-nitrile-rubber-gloves-m-white-4",
    groupId: "general-living",
    ageLabel: "집안 살림 · 고무장갑",
    productName: "리스코 튼튼탄탄 니트릴 고무장갑 질긴 고리형, 4개, 중(M), 화이트",
    coupangUrl: "https://link.coupang.com/a/jMIP5BVBUy",
    imageUrl:
      "https://thumbnail2.coupangcdn.com/thumbnails/remote/212x212ex/image/vendor_inventory/777c/6a29da662b1397a1c0e108b9f43ab9f6d13ef7f3b7407e3fcb7b6f2bac9e.jpg",
  },
  {
    id: "comet-double-zipper-bag-m50-l50",
    groupId: "general-living",
    ageLabel: "집안 살림 · 지퍼백",
    productName: "코멧 더블 지퍼백 중형 50매 + 대형 50매, 혼합, 1세트, 100개입",
    coupangUrl: "https://link.coupang.com/a/jMISmM8lOK",
    imageUrl:
      "https://thumbnail6.coupangcdn.com/thumbnails/remote/212x212ex/image/retail/images/2494822962977525-b7062d7c-231a-4284-92e5-20588a0a0b85.jpg",
  },
  {
    id: "hanilmedical-carbon-electric-blanket-hl-d205-polar-bear-m",
    groupId: "general-season",
    ageLabel: "겨울 준비 · 탄소열선 전기요",
    productName:
      "HanilMedical 탄소열선 고급 전기요 HL-D205(25), 북극곰, M (100 x 180 cm)",
    coupangUrl: "https://link.coupang.com/a/jJ7WeB5Jcq",
    imageUrl:
      "https://shop.etf-rebalancing.com/media/9150828084/3.webp",
  },
  {
    id: "kurua-sherpa-microfiber-winter-blanket-bohemian",
    groupId: "general-season",
    ageLabel: "겨울 준비 · 양털 극세사 이불",
    productName:
      "KURUA 두툼포근 양털 극세사 양면 보온력 겨울 이불 양털이불, 보헤미안",
    coupangUrl: "https://link.coupang.com/a/jJ7YRhnEGG",
    imageUrl:
      "https://thumbnail.coupangcdn.com/thumbnails/remote/492x492ex/image/vendor_inventory/af4b/fdcf11821c9c5a68c1e9a37219b8d33c42b7e41a861170d08a775918bc19.jpg",
  },
  {
    id: "ozero-leather-touch-gloves-men-5022",
    groupId: "general-season",
    ageLabel: "겨울 준비 · 남성 가죽 장갑",
    productName:
      "오제로 가죽 장갑 스마트 터치 가죽 캐주얼 안감 남성용 방한 선물용 (5022)",
    coupangUrl: "https://link.coupang.com/a/jJ704yZq3g",
    imageUrl:
      "https://static.coupangcdn.com/image/vendor_inventory/817d/b53501d2f04a172f07887a384a4505217edd23f66d0aa07e7497f3a74972.jpg",
  },
  {
    id: "shinil-quartz-heater-seh-sy800cp-ivory",
    groupId: "general-season",
    ageLabel: "겨울 준비 · 석영관히터",
    productName: "신일 2단 석영관히터, SEH-SY800CP, 아이보리",
    coupangUrl: "https://link.coupang.com/a/jJ746rohiu",
    imageUrl:
      "https://yeokdaega.pages.dev/assets/coupang-shinil-quartz-seh-sy800cp.png",
  },
  {
    id: "deluce-ptc-circulator-heater-in-h1000",
    groupId: "general-season",
    ageLabel: "겨울 준비 · 써큘레이터형 온풍기",
    productName: "델루체 PTC 써큘레이터형 헤드 온풍기 팬히터, IN-H1000",
    coupangUrl: "https://link.coupang.com/a/jM4R77Tja0",
    imageUrl:
      "https://thumbnail6.coupangcdn.com/thumbnails/remote/212x212ex/image/retail/images/142372252476993-00e42dd8-30ef-4a72-8192-86adde59afd4.jpg",
  },
  {
    id: "supercarmit-waterproof-winter-boots",
    groupId: "general-season",
    ageLabel: "겨울 준비 · 방수 방한부츠",
    productName: "슈퍼카미트 방수 방한부츠",
    coupangUrl: "https://link.coupang.com/a/jM4TKobr6y",
    imageUrl:
      "https://t5a.coupangcdn.com/thumbnails/remote/212x212ex/image/retail/images/2019/09/24/13/0/77b459ae-40b2-43d6-8b4e-59456b4f8406.jpg",
  },
  {
    id: "saenghwal-deohagi-transparent-door-seal-1plus1-2set",
    groupId: "general-season",
    ageLabel: "겨울 준비 · 투명 문풍지",
    productName: "생활더하기 5중날 투명문풍지 1+1 세트, 2세트",
    coupangUrl: "https://link.coupang.com/a/jM5d7WvJrF",
    imageUrl:
      "https://thumbnail3.coupangcdn.com/thumbnails/remote/212x212ex/image/vendor_inventory/da20/9cfeb8b0bdde870b3134d51e415ea851b329bd6067c363f1cb5755ecd168.png",
  },
  {
    id: "homeplanet-dehumidifier-260g-24",
    groupId: "general-season",
    ageLabel: "계절 준비 · 습기제거제",
    productName: "홈플래닛 습기제거제, 260g, 24개",
    coupangUrl: "https://link.coupang.com/a/jM41XdivgO",
    imageUrl:
      "https://t1a.coupangcdn.com/thumbnails/remote/212x212ex/image/retail/images/1021366722303263-723ee59b-29bb-45c2-922f-3ff63a8f60a8.jpg",
  },
  {
    id: "lilfant-thebottle-snow-rabbit-470ml",
    groupId: "age-6-7",
    ageLabel: "취학 준비 · 어깨끈 물병",
    productName:
      "릴팡 더보틀 원터치 어깨끈 트라이탄물통, 스노우래빗, 470ml, 1개",
    coupangUrl: "https://link.coupang.com/a/jKJHcvyTUy",
    imageUrl:
      "https://www.bebeangbaby.com/cdn/shop/files/20231120141731.jpg?v=1700508254&width=1288",
  },
  {
    id: "pokemon-53-friends-umbrella-lupmu10004",
    groupId: "age-6-7",
    ageLabel: "취학 준비 · 어린이 안전우산",
    productName: "포켓몬스터 아동용 53 프렌즈 장우산 LUPMU10004",
    coupangUrl: "https://link.coupang.com/a/jKJIZsfwDk",
    imageUrl:
      "https://image3.coupangcdn.com/image/retail/images/2023/05/04/10/1/c23ba49f-27e9-46ed-95f6-091b67de07dd.jpg",
  },
  {
    id: "earth-chemistry-tumyeongi-colored-pencils-50",
    groupId: "age-6-7",
    ageLabel: "취학 준비 · 샤프식 색연필 50색",
    productName: "지구화학 투명이 색연필 샤프식, 50색, 1개",
    coupangUrl: "https://link.coupang.com/a/jKJKvs5c0O",
    imageUrl:
      "https://sitem.ssgcdn.com/89/62/80/item/2097001806289_i1_750.jpg",
  },
  {
    id: "fila-kids-iron-570-backpack-fk3beg1007m",
    groupId: "age-6-7",
    ageLabel: "취학 준비 · 초등 책가방",
    productName: "휠라키즈 아이언 570 책가방 FK3BEG1007M",
    coupangUrl: "https://link.coupang.com/a/jM12vwrPYi",
    imageUrl:
      "https://thumbnail10.coupangcdn.com/thumbnails/remote/212x212ex/image/retail/images/2025/11/10/14/2/a928389f-44bb-4abd-ae4c-9b0b9abea8e1.jpg",
  },
  {
    id: "lego-classic-medium-brick-box-10696",
    groupId: "age-6-7",
    ageLabel: "창의 놀이 · 레고 클래식 조립박스",
    productName: "레고클래식 미디엄 조립박스 10696, 혼합색상, 1개",
    coupangUrl: "https://link.coupang.com/a/jM14yq5QR2",
    imageUrl:
      "https://thumbnail15.coupangcdn.com/thumbnails/remote/212x212ex/image/vendor_inventory/b18b/23833290476520846cdf985e1b30d39655b7c35aa58f160be4a47e280b65.jpg",
  },
  {
    id: "korea-boardgames-blokus",
    groupId: "age-6-7",
    ageLabel: "두뇌 놀이 · 블로커스 보드게임",
    productName: "코리아보드게임즈 블로커스 두뇌트레이닝게임, 혼합색상, 1개",
    coupangUrl: "https://link.coupang.com/a/jM2ChinX52",
    imageUrl:
      "https://thumbnail1.coupangcdn.com/thumbnails/remote/212x212ex/image/retail/images/180367099884076-96344a35-a83f-4abd-8143-0ff0bcdf2570.jpg",
  },
  {
    id: "airboss-viewtech-deluxe-stroller-vanilla-cream",
    groupId: "age-0-7",
    ageLabel: "아기 필수품 · 디럭스 유모차",
    productName: "에어보스 뷰텍 디럭스 유모차, 바닐라 크림",
    coupangUrl: "https://link.coupang.com/a/jKKO3ka9YW",
    imageUrl:
      "https://thumbnail2.coupangcdn.com/thumbnails/remote/492x492ex/image/retail/images/2026/06/30/10/4/db1de4a8-3463-4bf2-9204-a7435d27523a.jpg",
  },
  {
    id: "daiichi-innofix-prime-junior-carseat-midnight-black",
    groupId: "age-0-7",
    ageLabel: "아기 필수품 · 주니어 카시트",
    productName:
      "다이치 아동용 이노픽스 프라임 주니어 카시트 분리형, 미드나잇 블랙",
    coupangUrl: "https://link.coupang.com/a/jKKPZAYrSK",
    imageUrl:
      "https://t1a.coupangcdn.com/thumbnails/remote/512x512ex/image/retail/images/2026/02/09/17/2/e1cd9813-2ff3-46c2-be2f-3d931d034319.jpg",
  },
  {
    id: "wonderpapa-adjustable-footrest-highchair-beige-cream",
    groupId: "age-0-7",
    ageLabel: "아기 필수품 · 발받침 하이체어",
    productName:
      "원더파파 높이조절 가능한 발받침 유아용 하이체어, 베이지크림",
    coupangUrl: "https://link.coupang.com/a/jKKRI3vnsO",
    imageUrl:
      "https://choicemon.com/wp-content/uploads/2026/11/%EC%9B%90%EB%8D%94%ED%8C%8C%ED%8C%8C-%EB%86%92%EC%9D%B4%EC%A1%B0%EC%A0%88-%ED%95%98%EC%9D%B4%EC%B2%B4%EC%96%B4-%EC%95%84%EA%B8%B0-%EC%9D%98%EC%9E%90.jpg",
  },
  {
    id: "mommaum-self-install-roll-mat-herringbone-gray-1",
    groupId: "age-0-7",
    ageLabel: "아이 놀이 · 셀프시공 롤매트",
    productName: "맘앤마음 셀프시공 유아 롤매트, 헤링본그레이, 1개",
    coupangUrl: "https://link.coupang.com/a/jKKTJv0FG0",
    imageUrl:
      "https://thumbnail9.coupangcdn.com/thumbnails/remote/492x492ex/image/rs_quotation_api/x06wuwzy/459c3ca3217546f9a11b452aafc1c3ac.jpg",
  },
  {
    id: "hueplus-happyroom-neck-shoulder-massager-hpr-150",
    groupId: "general-etc",
    ageLabel: "부모님 선물 · 목어깨 안마기",
    productName: "휴플러스 해피룸 목어깨 안마기, HPR-150",
    coupangUrl: "https://link.coupang.com/a/jO3pB4TqZ3",
    imageUrl:
      "https://t4a.coupangcdn.com/thumbnails/remote/212x212ex/image/product/image/vendoritem/2019/01/29/3173471954/45a1a962-c919-4f5e-9c5b-9343bf98a97b.jpg",
  },
  {
    id: "vivre-wireless-stick-vacuum-v25000-white",
    groupId: "general-etc",
    ageLabel: "집안 살림 · 무선 스틱 청소기",
    productName:
      "최신형 비브르 무선 스틱 청소기 BLDC 흡입력 좋은 진공 청소기 + 다양한 구성품 V25000, 화이트",
    coupangUrl: "https://link.coupang.com/a/jKM9SEVu32",
    imageUrl:
      "https://t2a.coupangcdn.com/thumbnails/remote/512x512ex/image/vendor_inventory/2f35/9dc36c51805633e6b7f30fd9be2d8a540de44cc1e442c900ff11dfc0d849.png",
  },
  {
    id: "runiel-glassy-air-fryer-5-5l-white",
    groupId: "general-etc",
    ageLabel: "집안 살림 · 유리 에어프라이어",
    productName:
      "최신형 에어프라이어 유리 글라스 대용량 저소음 5.5L, 루니엘 글래시 화이트",
    coupangUrl: "https://link.coupang.com/a/jKNcarXaAS",
    imageUrl:
      "https://runiel.com/web/product/big/202608/b5a1bdbf6e6fb34962a65b313f971f40.png",
  },
  {
    id: "samsung-bluesky-3100-air-purifier-ap70f03102rtd",
    groupId: "general-etc",
    ageLabel: "집안 살림 · 공기청정기",
    productName:
      "삼성전자 블루스카이 3100 공기청정기 33.1㎡, AP70F03102RTD, 그레이지 + 어스 브라운",
    coupangUrl: "https://link.coupang.com/a/jKNfSGeEwu",
    imageUrl:
      "https://thumbnail.coupangcdn.com/thumbnails/remote/657x657q90trim/image/retail/images/2025/04/10/10/3/9a307cc8-0370-48ff-a58a-1da4da8e44bb.jpg",
  },
  {
    id: "cuchen-thefit-slim-rice-cooker-crs-fswd0640w-white",
    groupId: "general-etc",
    ageLabel: "집안 살림 · 전기 압력밥솥",
    productName: "쿠첸 더핏 슬림 전기 압력밥솥 6인용, CRS-FSWD0640W, WHITE",
    coupangUrl: "https://link.coupang.com/a/jMLQFp1j7Q",
    imageUrl:
      "https://thumbnail4.coupangcdn.com/thumbnails/remote/212x212ex/image/retail/images/936473410487268-493dc6d2-d694-41ce-9636-efec59a6e902.jpg",
  },
  {
    id: "jmw-bldc-hair-dryer-mg1700-plus-black",
    groupId: "general-etc",
    ageLabel: "집안 살림 · 헤어 드라이기",
    productName: "JMW BLDC 항공모터 헤어 드라이기 MG1700 PLUS 1600W, 블랙",
    coupangUrl: "https://link.coupang.com/a/jMLRWkM5bU",
    imageUrl:
      "https://thumbnail1.coupangcdn.com/thumbnails/remote/212x212ex/image/retail/images/2025/11/27/9/1/5f349074-5366-4bbf-9144-9fbf63b3d1a9.jpg",
  },
  {
    id: "ninja-professional-blender-2-br201kr",
    groupId: "general-etc",
    ageLabel: "집안 살림 · 블렌더",
    productName: "닌자 프로페셔널 블렌더 2.0, BR201KR",
    coupangUrl: "https://link.coupang.com/a/jMLTsMKYge",
    imageUrl:
      "https://thumbnail5.coupangcdn.com/thumbnails/remote/212x212ex/image/vendor_inventory/f7ee/58733c65d36d6bf1c3a7f350038027eaf0748804d94deae13900cdc4d385.jpg",
  },
  {
    id: "philips-sonicare-3100-hx4031-32-black",
    groupId: "general-etc",
    ageLabel: "집안 살림 · 전동칫솔",
    productName: "필립스 소닉케어 3100 시리즈 전동칫솔, HX4031/32, 블랙, 1개",
    coupangUrl: "https://link.coupang.com/a/jMLWNapQHY",
    imageUrl:
      "https://thumbnail8.coupangcdn.com/thumbnails/remote/212x212ex/image/retail/images/756112396063317-e83a46d7-d72b-4849-88dc-66246a1b4032.Jpg",
  },
  {
    id: "bibigo-wang-gyoja-1-715kg",
    groupId: "general-food",
    ageLabel: "자주 사는 식품 · 왕교자",
    productName: "비비고 왕교자 (냉동), 1.715kg, 1개",
    coupangUrl: "https://link.coupang.com/a/jKUCqCy46u",
    imageUrl:
      "https://image6.coupangcdn.com/image/rs_quotation_api/nkhh36jm/928268f27d3f46e68b4a4dd99cd9329a.jpg",
  },
  {
    id: "post-corn-flight-600g",
    groupId: "general-food",
    ageLabel: "아이 아침 · 콘푸라이트",
    productName: "포스트 콘푸라이트, 600g, 1개",
    coupangUrl: "https://link.coupang.com/a/jKUDnxnOlo",
    imageUrl:
      "https://thumbnail.coupangcdn.com/thumbnails/remote/492x492ex/image/retail/images/396000670699379-d45e5327-dfab-4ffa-b7a2-6b58d098e4ec.jpg",
  },
  {
    id: "yonsei-soymilk-black-bean-190-24",
    groupId: "general-food",
    ageLabel: "자주 사는 식품 · 검은콩 두유",
    productName: "연세두유 뼈를 생각한 고칼슘 두유 검은콩, 190ml, 24개",
    coupangUrl: "https://link.coupang.com/a/jKUEIpLKAC",
    imageUrl:
      "https://thumbnail8.coupangcdn.com/thumbnails/remote/492x492ex/image/0814_christian_image_composition_v1/6457/297e7b81e869aedfbb07ff50a4c0a73b4be9a573cf4e8c1ad9b90d9ee7ca.jpg",
  },
  {
    id: "curry-queen-garlic-onion-108-3",
    groupId: "general-food",
    ageLabel: "상비 식품 · 카레여왕",
    productName: "카레여왕 구운마늘 앤 양파 진한 맛, 108g, 3개",
    coupangUrl: "https://link.coupang.com/a/jKUFY7tXFI",
    imageUrl:
      "https://cdn89.dasaja.co.kr:4443/files/shop_item_img/1782781624.jpg",
  },
  {
    id: "freshine-gap-apple-gift-3kg",
    groupId: "general-food",
    ageLabel: "부모님 선물 · 사과 선물세트",
    productName: "프레샤인 GAP 인증 껍질째 먹는 깨끗한 사과 선물세트, 1개, 3kg(11~12입)",
    coupangUrl: "https://link.coupang.com/a/jO3nCvKRXg",
    imageUrl:
      "https://thumbnail15.coupangcdn.com/thumbnails/remote/212x212ex/image/rs_quotation_api/hri8jopw/3ce31bbe66854865912e41db698bda4d.jpg",
  },
  {
    id: "nonghyup-hanwoo-gift-set-3-1kg",
    groupId: "general-food",
    ageLabel: "부모님 선물 · 한우 선물세트",
    productName:
      "[농협안심한우]구이용 1등급이상 한우선물세트, 1세트, 구이3호(등심500g+채끝500g), 1kg",
    coupangUrl: "https://link.coupang.com/a/jMSCzBx9H2",
    imageUrl:
      "https://thumbnail1.coupangcdn.com/thumbnails/remote/212x212ex/image/vendor_inventory/ab80/0095da97ab46c67b4856e6168b93aaff81eece0c4d08f03eeeb017cfc325.jpg",
  },
  {
    id: "sangju-dried-persimmon-gift-1-2kg",
    groupId: "general-food",
    ageLabel: "부모님 선물 · 곶감 선물세트",
    productName:
      "상주으뜸농원곶감 상주곶감 선물세트, 1박스, 1.2kg, 1.곶감1.2kg(32개)",
    coupangUrl: "https://link.coupang.com/a/jMSGrQrm9s",
    imageUrl:
      "https://thumbnail11.coupangcdn.com/thumbnails/remote/212x212ex/image/vendor_inventory/2d1e/0ab22558dc64ab7b3f4918c498dad4eb0515a2d6743a9d93854eb22489d3.jpg",
  },
  {
    id: "jeju-hangwa-gift-set-650g",
    groupId: "general-food",
    ageLabel: "부모님 선물 · 한과 선물세트",
    productName: "제주 액상차 고향 한과 혼합선물 + 보자기 세트, 650g, 1세트",
    coupangUrl: "https://link.coupang.com/a/jMSNLvB3w4",
    imageUrl:
      "https://thumbnail1.coupangcdn.com/thumbnails/remote/212x212ex/image/retail/images/733085438398825-f1ca2bee-b8dd-4921-977f-311e68100e28.jpg",
  },
];

export function coupangGoodsGroupById(
  id: string,
): CoupangGoodsGroup | undefined {
  return (
    COUPANG_GOODS_GROUPS.find((group) => group.id === id) ??
    COUPANG_GENERAL_CORNERS.find((group) => group.id === id)
  );
}

export function isCoupangGeneralCorner(id: string): boolean {
  return COUPANG_GENERAL_CORNERS.some((group) => group.id === id);
}

export function coupangGoodsProductsIn(
  id: CoupangGoodsGroupId,
): CoupangGoodsProduct[] {
  return COUPANG_GOODS_PRODUCTS.filter((item) => item.groupId === id);
}
