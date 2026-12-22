// 옥상 살림 노드 검사용 묶음: 본체는 번들 밖 public/props/roof-life.js(make), 여기서 src 공용부를 넘겨 예전 이름 그대로 내보냄.
// 런타임 번들은 이 파일을 쓰지 않음(src/street-props-bundle.js가 URL로 받음), 같은 L을 넘김
import { BoxGeometry, CylinderGeometry, PlaneGeometry, CircleGeometry, SphereGeometry, InstancedMesh, MeshLambertMaterial, Matrix4, Quaternion, Vector3, Color, DoubleSide, FrontSide, DynamicDrawUsage, BufferAttribute, BufferGeometry } from './three-ns.js';
import { createStreetProps, pip, run, ring, edge, mergeParts, warm } from './street-props.js';
import { rnd, insideWithMargin, lin } from './rooftop-props.js';
import { make } from '../public/props/roof-life.js';

export const THREE_L = { BoxGeometry, CylinderGeometry, PlaneGeometry, CircleGeometry, SphereGeometry, InstancedMesh, MeshLambertMaterial, Matrix4, Quaternion, Vector3, Color, DoubleSide, FrontSide, DynamicDrawUsage, BufferAttribute, BufferGeometry };
export const { T, placeRoofLifeSteps, placeRoofLife, buildRoofGeometries, createRoofLife, placeMetalRoofs, buildMetalRoofGeometry, createMetalRoofs } = make({ THREE: THREE_L, createStreetProps, pip, run, ring, edge, mergeParts, warm, rnd, insideWithMargin, lin });
