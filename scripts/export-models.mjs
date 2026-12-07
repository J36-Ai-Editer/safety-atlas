import {mkdir,writeFile} from 'node:fs/promises';
import {buildGroundMesh,meshToObj} from '../ground-mesh.mjs';
import {PUBLIC_GROUND} from '../gadeok-data.mjs';
const root=new URL('../models/',import.meta.url);await mkdir(root,{recursive:true});
for(const mode of ['ground','pbd','dcm','airport','seabed'])await writeFile(new URL(`${mode}-concept.obj`,root),meshToObj(buildGroundMesh(mode,26.95)),'utf8');
await writeFile(new URL('README.txt',root),'안전.net 3D 개념 모형 / 2026-12-07\nY축 상향. 지반은 m 단위.\nseabed: 공개 대표단면의 상대거리·DL 표고, 수직20배 확대, 횡폭240m·하부경계는 표시용. 좌표·DEM 없음.\nground/pbd/dcm: H26.95m(공개 범위 중간값), 가정 형상·하부경계.\npbd: 간격1.5m 삼각배치, 폭0.1m 두께0.004m 전층관통 가정.\ndcm: 직경1m 정방형간격2m 전층개량 가정.\nairport: 활주로3500x45m 외 모든 배치·지형 개념.\nOBJ는 색상 없이 그룹별 메시를 포함. 현장 측량·설계 BIM·안전검사 결과 아님.\n출처: '+PUBLIC_GROUND.source+' (p.2,15)\n','utf8');
