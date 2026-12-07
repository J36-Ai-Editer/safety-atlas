// Transcribed from the public tender summary, p.15; not a borehole database.
export const PUBLIC_GROUND = Object.freeze({
 checked:'2026-12-07',
 source:'https://www.cak.or.kr/download.do?uuid=839e7a74-7cc4-4c68-b067-7daf605cf7ab.pdf',
 title:'가덕도신공항 부지조성공사 입찰안내서 주요내용',
 stage:'기본계획·입찰 설명 단계 공개자료 / 최신 실시설계와 구분',
 section:'해상부 지층단면도 · 활주로 구간 대표단면',page:15,
 // Relative chainage read from labels between boreholes; no map coordinates.
 seabedProfile:[{id:'NHB-25',chainage:0,dl:-7.7},{id:'NHB-26',chainage:400.49,dl:-17.4},{id:'NHB-27',chainage:801.05,dl:-16.3},{id:'NHB-28',chainage:1200.73,dl:-16.1},{id:'NHB-29',chainage:1600.30,dl:-17},{id:'NHB-30',chainage:2000.86,dl:-18.1},{id:'NHB-31',chainage:2400.89,dl:-19.2},{id:'NHB-33',chainage:2942.62,dl:-20.9}],
 clay:{min:16.9,max:37,unit:'m'},sandSilt:{min:21,max:52.5,unit:'m'},
 seabedDL:{min:-20.9,max:-7.7,unit:'m'},meanSeaLevelDL:0.953,
 runway:{length:3500,width:45,count:1},
 caveat:'서로 다른 위치의 범위를 조합한 실측 단면이 아님. 시추 좌표·시험값·계측 시계열 미확보.',
 missing:['시추공 좌표·층별 원자료','현장 Cv·Ch·mv','PBD 간격·규격·관입 깊이·배수 저항','DCM 직경·배치·개량 깊이·설계 강도·탄성계수','시공 단계별 계측·시험시공 결과']
});
export const GROUND_REFERENCES=[
 {title:'입찰 공개자료 p.2·15',url:PUBLIC_GROUND.source,scope:PUBLIC_GROUND.stage},
 {title:'공단 · 공항시설',url:'https://www.g-airport.or.kr/kor/content.do?key=2509260002',scope:'활주로 3,500 × 45m · 1본'},
 {title:'공단 · 건설공사 공정 설명영상',url:'https://g-airport.or.kr/kor/bbsctt/view.do?bbscttSn=2511200002&key=2409020037',scope:'PBD·DCM 공법 및 공정 설명. 수치 설계값 출처가 아님.'},
 {title:'SCDOT GDM Ch.19 (2022)',url:'https://www.scdot.org/content/dam/scdot-legacy/business/pdf/geotech/2022-by-chapter/Chapter19-GroundImprovement-10182021.pdf',scope:'§19.2: 방사배수식·배치 / §19.6: 심층혼합·시험·품질 확인'},
 {title:'Fellenius · Basics of Foundation Design (2025)',url:'https://www.fellenius.net/papers/444_The_Red_Book-Basics_of_Foundation_Design_2025.pdf#page=112',scope:'§4.3: 수직·수평 압밀도 결합. 국내 현장 설계값 아님.'}
];
