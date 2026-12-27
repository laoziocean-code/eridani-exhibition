import * as THREE from 'three';
import type { VaultArtifactSpec } from './vaultItems';
import {
  createAuthenticDiscFaceTexture,
  createBlurayFrontTexture,
  createCaseBackTexture,
  createMicroGrainTexture,
  createOpticalDiscBackMaterial,
  createSpineTexture,
  createSwitchBackTextures,
  createSwitchBoxFrontTexture,
  createSwitchCartLabelTexture,
  createVinylGrooveMaps,
} from './vaultTextures';

export interface BuiltVaultArtifact {
  root: THREE.Group;
  /** 蓝光铁盒/黑胶封套的可滑出碟片 */
  ejectableDisc?: THREE.Group;
  /** Switch 实体卡带盒的前盖铰链轴（绕 Y 轴展开） */
  switchCoverPivot?: THREE.Group;
  /** Switch 实体卡带盒内藏的可弹出 3D 实体卡带 */
  switchCartridge?: THREE.Group;
  wearMaterials: THREE.MeshPhysicalMaterial[];
  dispose: () => void;
}

function loadImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function makeTextureFromImage(img: HTMLImageElement | null, fallbackBg: string): THREE.Texture {
  if (img && img.naturalWidth > 0) {
    const tex = new THREE.Texture(img);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return tex;
  }
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = fallbackBg;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** 将宽幅双面内封切成左页或右页贴图 */
function makeHalfInnerTexture(
  img: HTMLImageElement | null,
  side: 'left' | 'right',
  fallbackBg: string
): THREE.CanvasTexture {
  const w = 512;
  const h = 820;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = fallbackBg;
  ctx.fillRect(0, 0, w, h);

  if (img && img.naturalWidth > 0) {
    const halfSrcW = img.naturalWidth / 2;
    const sx = side === 'left' ? 0 : halfSrcW;
    const scale = Math.max(w / halfSrcW, h / img.naturalHeight);
    const dw = halfSrcW * scale;
    const dh = img.naturalHeight * scale;
    ctx.drawImage(
      img,
      sx,
      0,
      halfSrcW,
      img.naturalHeight,
      (w - dw) / 2,
      (h - dh) / 2,
      dw,
      dh
    );
    // 轻微柔和通透滤层模拟卡带盒内透明塑料衬底
    ctx.fillStyle = 'rgba(10,14,22,0.16)';
    ctx.fillRect(0, 0, w, h);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

/**
 * 构建独立 3D Switch 实体游戏卡带（正面真实官方微缩贴纸 + 背面 24K 镀金金手指与 ABS 导轨）
 */
function buildSwitchCartridgeMesh(
  artImg: HTMLImageElement | null,
  serial: string,
  microMatte: THREE.Texture,
  textures: THREE.Texture[],
  wearMaterials: THREE.MeshPhysicalMaterial[]
): THREE.Group {
  const cart = new THREE.Group();
  const w = 0.86;
  const h = 1.24;
  const depth = 0.075;

  const shape = createRoundedRectShape(w, h, 0.065);
  const bodyGeo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.012,
    bevelSegments: 3,
  });
  bodyGeo.translate(0, 0, -depth / 2);

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: '#25272d',
    roughness: 0.5,
    roughnessMap: microMatte,
    metalness: 0.08,
    clearcoat: 0.2,
    clearcoatRoughness: 0.42,
  });
  wearMaterials.push(bodyMat);
  cart.add(new THREE.Mesh(bodyGeo, bodyMat));

  // 顶部经典指捏横槽
  const grip = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.72, 0.03, 0.018),
    new THREE.MeshStandardMaterial({ color: '#16181c', roughness: 0.78 })
  );
  grip.position.set(0, h / 2 - 0.072, depth / 2 + 0.01);
  cart.add(grip);

  // 正面真实官方微缩贴纸
  const frontTex = createSwitchCartLabelTexture(artImg, serial);
  textures.push(frontTex);
  const labelMat = new THREE.MeshPhysicalMaterial({
    map: frontTex,
    roughness: 0.24,
    metalness: 0.04,
    clearcoat: 0.65,
    clearcoatRoughness: 0.18,
  });
  wearMaterials.push(labelMat);
  const labelMesh = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.84, h * 0.76), labelMat);
  labelMesh.position.set(0, -0.02, depth / 2 + 0.016);
  cart.add(labelMesh);

  // 背面 24K 镀金金手指 + 真实 3D 凸起黑色塑料导轨肋条（在棚拍环境光下产生真实立体金属高光与遮挡）
  const back = createSwitchBackTextures(serial);
  textures.push(back.colorMap, back.metalnessMap);
  const backMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 0.9, h * 0.92),
    new THREE.MeshPhysicalMaterial({
      map: back.colorMap,
      metalnessMap: back.metalnessMap,
      metalness: 0.98,
      roughness: 0.22,
      clearcoat: 0.25,
    })
  );
  backMesh.rotation.y = Math.PI;
  backMesh.position.set(0, 0, -(depth / 2 + 0.012));
  cart.add(backMesh);

  // 3D 实体镀金金手指触点片 + 9 条立体凸起塑料隔离肋条
  const slotW = w * 0.72;
  const slotH = h * 0.4;
  const slotY = -h * 0.22;
  const pinCount = 8;
  const ribW = 0.018;
  const pinW = (slotW - (pinCount + 1) * ribW) / pinCount;
  const goldPinMat = new THREE.MeshPhysicalMaterial({
    color: '#efc666',
    metalness: 1.0,
    roughness: 0.14,
    clearcoat: 0.5,
    envMapIntensity: 1.8,
  });
  const ribMat = new THREE.MeshStandardMaterial({
    color: '#17191e',
    roughness: 0.58,
    metalness: 0.06,
  });
  for (let i = 0; i < pinCount; i++) {
    const px = -slotW / 2 + ribW + pinW / 2 + i * (pinW + ribW);
    const pMesh = new THREE.Mesh(new THREE.BoxGeometry(pinW * 0.88, slotH * 0.92, 0.006), goldPinMat);
    pMesh.position.set(px, slotY, -(depth / 2 + 0.015));
    cart.add(pMesh);
  }
  for (let i = 0; i <= pinCount; i++) {
    const rx = -slotW / 2 + ribW / 2 + i * (pinW + ribW);
    const rMesh = new THREE.Mesh(new THREE.BoxGeometry(ribW, slotH, 0.024), ribMat);
    rMesh.position.set(rx, slotY, -(depth / 2 + 0.02));
    cart.add(rMesh);
  }

  return cart;
}

/**
 * 构建真实 4 层物理结构光学碟片 / 180g 物理密纹黑胶唱片
 * - 光盘/蓝光碟：真镂空中孔 + 透明无色聚碳酸酯固定环 + 凸起防磨环 + 镜面银内圈 + 官方原画丝印 + 背面彩虹衍射
 * - 180g 黑胶：高精 V 型同心音槽 bumpMap + roughnessMap + 曲目静音分隔高光环 + 哑光铜版纸中心画芯
 */
function buildOpticalDiscGroup(
  labelTex: THREE.Texture,
  tint: 'silver' | 'bluray',
  radius: number,
  textures: THREE.Texture[],
  isVinyl = false
): THREE.Group {
  const g = new THREE.Group();
  const centerHoleR = radius * (isVinyl ? 0.048 : 0.125);
  const clampOuterR = radius * 0.275; // 透明聚碳酸酯内圈外边界（仅光盘）
  const thick = isVinyl ? 0.046 : 0.028;

  if (isVinyl) {
    const vinylMaps = createVinylGrooveMaps(1024);
    textures.push(vinylMaps.bumpMap, vinylMaps.roughnessMap);

    const discGeo = new THREE.RingGeometry(centerHoleR, radius, 128, 1);
    const pos = discGeo.attributes.position;
    const uv = discGeo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, pos.getX(i) / (radius * 2) + 0.5, pos.getY(i) / (radius * 2) + 0.5);
    }

    const vinylMat = new THREE.MeshPhysicalMaterial({
      color: '#101216',
      roughness: 0.42,
      roughnessMap: vinylMaps.roughnessMap,
      bumpMap: vinylMaps.bumpMap,
      bumpScale: 0.022,
      metalness: 0.14,
      clearcoat: 0.92,
      clearcoatRoughness: 0.18,
      envMapIntensity: 1.55,
    });

    const frontVinyl = new THREE.Mesh(discGeo, vinylMat);
    frontVinyl.position.z = thick / 2 + 0.001;
    g.add(frontVinyl);

    const backVinyl = new THREE.Mesh(discGeo.clone(), vinylMat);
    backVinyl.rotation.y = Math.PI;
    backVinyl.position.z = -thick / 2 - 0.001;
    g.add(backVinyl);

    // 中心哑光铜版纸画芯贴纸（正反两面）
    const labelGeo = new THREE.RingGeometry(centerHoleR, radius * 0.365, 84);
    const lp = labelGeo.attributes.position;
    const luv = labelGeo.attributes.uv;
    for (let i = 0; i < lp.count; i++) {
      luv.setXY(i, lp.getX(i) / (radius * 0.73) + 0.5, lp.getY(i) / (radius * 0.73) + 0.5);
    }
    const paperMat = new THREE.MeshStandardMaterial({
      map: labelTex,
      roughness: 0.72,
      metalness: 0.02,
    });
    const frontLabel = new THREE.Mesh(labelGeo, paperMat);
    frontLabel.position.z = thick / 2 + 0.004;
    g.add(frontLabel);

    const backLabel = new THREE.Mesh(labelGeo.clone(), paperMat);
    backLabel.rotation.y = Math.PI;
    backLabel.position.z = -thick / 2 - 0.004;
    g.add(backLabel);

    // 180g 黑胶厚实微圆外缘
    const rimGeo = new THREE.CylinderGeometry(radius, radius, thick, 96, 1, true);
    rimGeo.rotateX(Math.PI / 2);
    g.add(
      new THREE.Mesh(
        rimGeo,
        new THREE.MeshPhysicalMaterial({ color: '#16181e', roughness: 0.25, clearcoat: 0.8 })
      )
    );
  } else {
    // 1. 光学数据印刷外环（从透明聚碳酸酯内圈外缘 clampOuterR 到外径 radius）
    const dataGeo = new THREE.RingGeometry(clampOuterR, radius, 112, 1);
    const pos = dataGeo.attributes.position;
    const uv = dataGeo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, pos.getX(i) / (radius * 2) + 0.5, pos.getY(i) / (radius * 2) + 0.5);
    }

    const frontMat = new THREE.MeshPhysicalMaterial({
      map: labelTex,
      roughness: 0.22,
      metalness: 0.24,
      clearcoat: 0.88,
      clearcoatRoughness: 0.12,
      envMapIntensity: 1.45,
    });
    const frontMesh = new THREE.Mesh(dataGeo, frontMat);
    frontMesh.position.z = thick / 2 + 0.001;
    g.add(frontMesh);

    const backMat = createOpticalDiscBackMaterial(tint);
    const backMesh = new THREE.Mesh(dataGeo.clone(), backMat);
    backMesh.rotation.y = Math.PI;
    backMesh.position.z = -thick / 2 - 0.001;
    g.add(backMesh);

    // 2. 真实透明无色聚碳酸酯中心固定环（透光可见背景，带玻璃级清漆高光！）
    const clearClampGeo = new THREE.RingGeometry(centerHoleR, clampOuterR, 84, 1);
    const clearPolyMat = new THREE.MeshPhysicalMaterial({
      color: tint === 'bluray' ? '#d8ecff' : '#eef4fb',
      roughness: 0.06,
      metalness: 0.08,
      transparent: true,
      opacity: 0.36,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      side: THREE.DoubleSide,
      envMapIntensity: 1.8,
    });
    const clampFront = new THREE.Mesh(clearClampGeo, clearPolyMat);
    clampFront.position.z = thick / 2;
    const clampBack = new THREE.Mesh(clearClampGeo.clone(), clearPolyMat);
    clampBack.position.z = -thick / 2;
    g.add(clampFront, clampBack);

    // 3. 真实凸起塑料防叠磨环（Stacking Ring）与内孔切面
    const stackRing = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.255, 0.011, 14, 72),
      new THREE.MeshPhysicalMaterial({
        color: '#f1f6fc',
        roughness: 0.1,
        metalness: 0.35,
        transparent: true,
        opacity: 0.65,
        clearcoat: 1.0,
      })
    );
    stackRing.position.z = thick / 2 + 0.004;
    g.add(stackRing);

    // 4. 外缘透明亚克力倒角棱边与内孔壁
    const rimGeo = new THREE.CylinderGeometry(radius, radius, thick, 96, 1, true);
    rimGeo.rotateX(Math.PI / 2);
    g.add(
      new THREE.Mesh(
        rimGeo,
        new THREE.MeshPhysicalMaterial({
          color: tint === 'bluray' ? '#9ed2ff' : '#eaf1fa',
          roughness: 0.08,
          metalness: 0.3,
          transparent: true,
          opacity: 0.78,
          clearcoat: 1.0,
        })
      )
    );

    const holeGeo = new THREE.CylinderGeometry(centerHoleR, centerHoleR, thick + 0.002, 56, 1, true);
    holeGeo.rotateX(Math.PI / 2);
    g.add(
      new THREE.Mesh(
        holeGeo,
        new THREE.MeshPhysicalMaterial({
          color: '#dce6f2',
          roughness: 0.1,
          metalness: 0.25,
          transparent: true,
          opacity: 0.72,
          side: THREE.DoubleSide,
        })
      )
    );
  }

  return g;
}

/**
 * 构建完整 3D 实体藏品模型：
 * - switch-box-and-cart：真机比例 Nintendo Switch 透明卡带盒（带开盖铰链、双面内封、盒内卡槽）+ 可取出 3D 实体卡带
 * - optical-disc：真实官方原声丝印光盘 + GLSL 彩虹衍射背面
 * - bluray-steelbook：真实官方院线海报 4K 蓝光铁盒 + 可抽出 4K 蓝光碟
 * - vinyl-sleeve：180g 典藏黑胶封套 + 可抽出黑胶碟
 */
export async function buildVaultArtifact(spec: VaultArtifactSpec): Promise<BuiltVaultArtifact> {
  const root = new THREE.Group();
  const wearMaterials: THREE.MeshPhysicalMaterial[] = [];
  const textures: THREE.Texture[] = [];
  let ejectableDisc: THREE.Group | undefined;
  let switchCoverPivot: THREE.Group | undefined;
  let switchCartridge: THREE.Group | undefined;

  const [frontImg, innerImg, discImg] = await Promise.all([
    loadImage(spec.frontArtUrl),
    spec.innerArtUrl ? loadImage(spec.innerArtUrl) : Promise.resolve(null),
    spec.discArtUrl ? loadImage(spec.discArtUrl) : Promise.resolve(null),
  ]);

  const microMatte = createMicroGrainTexture(256, 'matte');
  const microBrushed = createMicroGrainTexture(256, 'brushed');
  textures.push(microMatte, microBrushed);

  if (spec.kind === 'switch-box-and-cart') {
    // 严格真机 Nintendo Switch 实体卡带盒比例：105mm × 170mm × 11mm（留出真实内腔容纳卡带零穿模）
    const w = 2.1;
    const h = 3.4;
    const wallD = 0.06;
    const cavityHalf = 0.085; // 总盒厚约 0.29，前盖与后壳之间留出完整透明内腔

    const frontTex = createSwitchBoxFrontTexture(frontImg);
    const backTex = createCaseBackTexture({
      bg: spec.caseBg,
      accent: '#f09747',
      kicker: 'NINTENDO SWITCH · ARCHAEOLOGIST EDITION',
      title: 'OUTER WILDS',
      synopsis: spec.backSynopsis,
      specs: spec.backSpecs,
      tracks: spec.backTracks,
      code: spec.catalogNo,
    });
    const spineTex = createSpineTexture(
      spec.spineBg || '#e60012',
      '#ffffff',
      'OUTER WILDS',
      spec.spineTag
    );
    const leftInnerTex = makeHalfInnerTexture(innerImg || frontImg, 'left', '#0f1622');
    const rightInnerTex = makeHalfInnerTexture(innerImg || frontImg, 'right', '#0f1622');
    textures.push(frontTex, backTex, spineTex, leftInnerTex, rightInnerTex);

    // 透明聚丙烯 Switch 塑料盒边缘材质
    const clearShellMat = new THREE.MeshPhysicalMaterial({
      color: '#dce5f2',
      roughness: 0.16,
      metalness: 0.04,
      transparent: true,
      opacity: 0.42,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
    });

    // 1. 固定后半盒壳（含背面官方介绍 + 内部右页星系内封 + 透明卡带卡槽）
    const backShell = new THREE.Group();
    const backPlateMat = new THREE.MeshPhysicalMaterial({
      map: backTex,
      roughness: 0.28,
      metalness: 0.04,
      clearcoat: 0.72,
      clearcoatRoughness: 0.14,
    });
    const rightInnerMat = new THREE.MeshPhysicalMaterial({
      map: rightInnerTex,
      roughness: 0.35,
      metalness: 0.04,
      clearcoat: 0.45,
    });
    wearMaterials.push(backPlateMat);

    // 后壳盒体（左右上下侧壁透明塑料 + 前内面为内封 + 后外面为封底）
    const backBox = new THREE.Mesh(new THREE.BoxGeometry(w, h, wallD), [
      clearShellMat,
      clearShellMat,
      clearShellMat,
      clearShellMat,
      rightInnerMat,
      backPlateMat,
    ]);
    backBox.position.set(0, 0, -cavityHalf - wallD / 2);
    backShell.add(backBox);

    // 盒内透明塑料侧框围边（闭合时呈现真实透明塑料盒厚度）
    const rimDepth = cavityHalf * 2;
    const topRim = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, rimDepth), clearShellMat);
    topRim.position.set(0, h / 2 - 0.02, 0);
    const botRim = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, rimDepth), clearShellMat);
    botRim.position.set(0, -h / 2 + 0.02, 0);
    const rightRim = new THREE.Mesh(new THREE.BoxGeometry(0.04, h - 0.08, rimDepth), clearShellMat);
    rightRim.position.set(w / 2 - 0.02, 0, 0);
    backShell.add(topRim, botRim, rightRim);

    // 盒内中下部实体卡带塑料限位卡槽（精致透明凹框）
    const slotGroup = new THREE.Group();
    slotGroup.position.set(0, -0.35, -cavityHalf + 0.01);
    const slotFrameMat = new THREE.MeshPhysicalMaterial({
      color: '#e2eaf4',
      roughness: 0.2,
      transparent: true,
      opacity: 0.5,
      clearcoat: 0.85,
    });
    const railH = 1.32;
    const railW = 0.94;
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(railW + 0.08, 0.045, 0.075), slotFrameMat);
    topRail.position.set(0, railH / 2, 0.03);
    const leftRail = new THREE.Mesh(new THREE.BoxGeometry(0.045, railH, 0.075), slotFrameMat);
    leftRail.position.set(-railW / 2, 0, 0.03);
    const rightRail = new THREE.Mesh(new THREE.BoxGeometry(0.045, railH, 0.075), slotFrameMat);
    rightRail.position.set(railW / 2, 0, 0.03);
    const botLeftRail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.045, 0.075), slotFrameMat);
    botLeftRail.position.set(-railW / 2 + 0.14, -railH / 2, 0.03);
    const botRightRail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.045, 0.075), slotFrameMat);
    botRightRail.position.set(railW / 2 - 0.14, -railH / 2, 0.03);
    slotGroup.add(topRail, leftRail, rightRail, botLeftRail, botRightRail);
    backShell.add(slotGroup);

    // 经典红底白字 Switch 书脊条（覆盖在左侧铰链外缘）
    const spineMesh = new THREE.Mesh(
      new THREE.PlaneGeometry((cavityHalf + wallD) * 2.02, h),
      new THREE.MeshPhysicalMaterial({
        map: spineTex,
        roughness: 0.28,
        clearcoat: 0.7,
      })
    );
    spineMesh.rotation.y = -Math.PI / 2;
    spineMesh.position.set(-w / 2 - 0.004, 0, 0);
    backShell.add(spineMesh);
    root.add(backShell);

    // 2. 前半盒盖铰链组（铰链位于左侧 x = -w/2，z = cavityHalf + wallD/2，完全遮护内腔无穿模）
    const coverPivot = new THREE.Group();
    coverPivot.position.set(-w / 2, 0, cavityHalf);

    const frontFaceMat = new THREE.MeshPhysicalMaterial({
      map: frontTex,
      roughness: 0.22,
      metalness: 0.04,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
    });
    const leftInnerMat = new THREE.MeshPhysicalMaterial({
      map: leftInnerTex,
      roughness: 0.35,
      metalness: 0.04,
      clearcoat: 0.45,
    });
    wearMaterials.push(frontFaceMat);

    const frontBox = new THREE.Mesh(new THREE.BoxGeometry(w, h, wallD), [
      clearShellMat,
      clearShellMat,
      clearShellMat,
      clearShellMat,
      frontFaceMat,
      leftInnerMat,
    ]);
    frontBox.position.set(w / 2, 0, wallD / 2);
    coverPivot.add(frontBox);

    // 前盖内侧经典双塑料说明书夹扣
    const clipTop = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.36, 0.035), slotFrameMat);
    clipTop.position.set(w - 0.16, 0.85, -0.015);
    const clipBot = clipTop.clone();
    clipBot.position.set(w - 0.16, -0.85, -0.015);
    coverPivot.add(clipTop, clipBot);

    root.add(coverPivot);
    switchCoverPivot = coverPivot;

    // 3. 盒内卡槽里嵌着的 3D Switch 实体游戏卡带（安稳位于内腔 z = -0.025，闭合时绝不穿出前盖）
    const cart = buildSwitchCartridgeMesh(
      discImg || frontImg,
      spec.catalogNo,
      microMatte,
      textures,
      wearMaterials
    );
    cart.position.set(0, -0.35, -0.025);
    root.add(cart);
    switchCartridge = cart;
  } else if (spec.kind === 'optical-disc') {
    const labelTex = createAuthenticDiscFaceTexture(frontImg || discImg, {
      bg: spec.caseBg,
      accent: spec.accent,
      code: spec.catalogNo,
    });
    textures.push(labelTex);
    const disc = buildOpticalDiscGroup(labelTex, spec.discTint, 1.85, textures, false);
    root.add(disc);
  } else {
    // 4K 蓝光限量铁盒 (bluray-steelbook) 或 12寸典藏黑胶封套 (vinyl-sleeve)
    const isVinyl = spec.kind === 'vinyl-sleeve';
    const w = isVinyl ? 2.75 : 2.38;
    const h = isVinyl ? 2.75 : 3.24;
    const d = isVinyl ? 0.14 : 0.28;

    const frontTex = isVinyl
      ? makeTextureFromImage(frontImg, spec.caseBg)
      : createBlurayFrontTexture(frontImg);
    const backTex = createCaseBackTexture({
      bg: spec.caseBg,
      accent: spec.accent,
      kicker: spec.badge,
      title: spec.title.replace(/[《》]/g, ''),
      synopsis: spec.backSynopsis,
      specs: spec.backSpecs,
      tracks: spec.backTracks,
      code: spec.catalogNo,
    });
    const spineTex = createSpineTexture(
      spec.spineBg || spec.caseBg,
      spec.accent,
      spec.subtitle.split('·')[0].trim(),
      spec.spineTag
    );
    textures.push(frontTex, backTex, spineTex);

    const metalMat = new THREE.MeshPhysicalMaterial({
      color: isVinyl ? '#1f1d24' : '#253245',
      roughness: isVinyl ? 0.62 : 0.22,
      roughnessMap: isVinyl ? microMatte : microBrushed,
      metalness: isVinyl ? 0.08 : 0.88,
      clearcoat: isVinyl ? 0.12 : 0.78,
      clearcoatRoughness: 0.15,
      envMapIntensity: isVinyl ? 0.9 : 1.7,
    });
    const frontMat = new THREE.MeshPhysicalMaterial({
      map: frontTex,
      roughness: isVinyl ? 0.56 : 0.18,
      roughnessMap: isVinyl ? microMatte : microBrushed,
      metalness: isVinyl ? 0.04 : 0.42,
      clearcoat: isVinyl ? 0.14 : 0.85,
      clearcoatRoughness: 0.12,
      envMapIntensity: isVinyl ? 0.9 : 1.45,
    });
    const backMat = new THREE.MeshPhysicalMaterial({
      map: backTex,
      roughness: isVinyl ? 0.58 : 0.24,
      metalness: isVinyl ? 0.04 : 0.45,
      clearcoat: isVinyl ? 0.12 : 0.68,
      envMapIntensity: isVinyl ? 0.85 : 1.35,
    });
    const spineMat = new THREE.MeshPhysicalMaterial({
      map: spineTex,
      roughness: isVinyl ? 0.58 : 0.2,
      metalness: isVinyl ? 0.06 : 0.72,
      clearcoat: isVinyl ? 0.12 : 0.75,
      envMapIntensity: isVinyl ? 0.85 : 1.5,
    });
    wearMaterials.push(metalMat, frontMat, backMat);

    const boxGeo = new THREE.BoxGeometry(w, h, d);
    const boxMesh = new THREE.Mesh(boxGeo, [metalMat, spineMat, metalMat, metalMat, frontMat, backMat]);
    root.add(boxMesh);

    // 蓝光铁盒四边拉丝金属圆角护边饰框（消除尖锐塑料感）
    if (!isVinyl) {
      const frameShape = createRoundedRectShape(w + 0.03, h + 0.03, 0.12);
      const holePath = createRoundedRectShape(w - 0.03, h - 0.03, 0.09);
      frameShape.holes.push(holePath);
      const bezelGeo = new THREE.ExtrudeGeometry(frameShape, {
        depth: d + 0.02,
        bevelEnabled: true,
        bevelThickness: 0.015,
        bevelSize: 0.012,
        bevelSegments: 3,
      });
      bezelGeo.translate(0, 0, -(d + 0.02) / 2);
      root.add(new THREE.Mesh(bezelGeo, metalMat));
    }

    const discLabelTex = isVinyl
      ? makeTextureFromImage(discImg || frontImg, spec.caseBg)
      : createAuthenticDiscFaceTexture(discImg || frontImg, {
          bg: '#0b182a',
          accent: '#59bdf5',
          code: spec.catalogNo,
          badge: '4K ULTRA HD · BLU-RAY',
        });
    textures.push(discLabelTex);

    const discRadius = isVinyl ? 1.28 : 1.08;
    const discGroup = buildOpticalDiscGroup(discLabelTex, spec.discTint, discRadius, textures, isVinyl);
    discGroup.position.set(0.05, 0, -0.01);
    root.add(discGroup);
    ejectableDisc = discGroup;
  }

  const dispose = () => {
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => m?.dispose());
      }
    });
    textures.forEach((t) => t.dispose());
  };

  return { root, ejectableDisc, switchCoverPivot, switchCartridge, wearMaterials, dispose };
}
