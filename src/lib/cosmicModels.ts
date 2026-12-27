export interface CosmicModelSpec {
  id: string;
  wingId: 'outer-wilds' | 'project-hail-mary' | 'convergence';
  category: '飞船 / 航天器' | '人物 / 宇航服' | '星体 / 天文' | '故事核心器物';
  title: string;
  enTitle: string;
  modelUrl: string;
  sourceCredit: string;
  connectionNote: string;
  accent: string;
  defaultRotY?: number;
  defaultRotX?: number;
  initialZoom?: number;
  linkedTrackId: string;
  linkedTrackTitle: string;
}

/**
 * 真实高精度三维网格模型馆藏（全部采用真实开源 GLB / GLTF PBR 模型，零手工拼积木）
 * - NASA 3D Resources 官方开源航天器、宇航员与小行星高精度 3D 模型（Public Domain）
 * - Poly Haven 2K 实物扫描级 PBR 复古 8mm 胶片放映机与黄铜提灯（CC0）
 */
export const COSMIC_MODELS: CosmicModelSpec[] = [
  {
    id: 'nasa-astronaut',
    wingId: 'project-hail-mary',
    category: '人物 / 宇航服',
    title: '深空舱外航天服 · 宇航员',
    enTitle: 'NASA EVA Astronaut Spacesuit',
    modelUrl: '/models/nasa_astronaut.glb',
    sourceCredit: 'NASA 3D Resources · Official EVA Suit GLB (Public Domain)',
    connectionNote:
      '致敬《挽救计划》中瑞兰·格雷斯身着舱外航天服在天仓五轨道执行采样、对接与太空救援的硬核实拍美学。可 360° 旋转细赏头盔面罩、生命维持背包与关节褶皱。',
    accent: '#6eb5cc',
    defaultRotY: -0.45,
    defaultRotX: 0.08,
    initialZoom: 4.5,
    linkedTrackId: 'project-hail-mary-track-01',
    linkedTrackTitle: 'Tau Ceti Arrival',
  },
  {
    id: 'apollo-lunar-module',
    wingId: 'outer-wilds',
    category: '飞船 / 航天器',
    title: '阿波罗登月舱 · 复古星舰原型',
    enTitle: 'NASA Apollo Lunar Module',
    modelUrl: '/models/apollo_lunar_module.glb',
    sourceCredit: 'NASA 3D Resources · Apollo LM Official GLB (Public Domain)',
    connectionNote:
      '《星际拓荒》炉边星四足木制太空飞船的现实设计灵感原型：极具辨识度的四向起落支架、金色隔热箔与外露机械结构，满载人类最初奔赴星辰的手工浪漫。',
    accent: '#e28743',
    defaultRotY: 0.55,
    defaultRotX: 0.16,
    initialZoom: 4.7,
    linkedTrackId: 'outer-wilds-track-27',
    linkedTrackTitle: 'We Have Liftoff',
  },
  {
    id: 'james-webb-telescope',
    wingId: 'project-hail-mary',
    category: '飞船 / 航天器',
    title: '詹姆斯·韦布红外深空望远镜',
    enTitle: 'James Webb Space Telescope (JWST)',
    modelUrl: '/models/james_webb_telescope.glb',
    sourceCredit: 'NASA 3D Resources · JWST Official GLB (Public Domain)',
    connectionNote:
      '标志性 18 片镀金六边形蜂窝主镜与多层银色遮阳盾——正是人类观测红外佩特罗瓦光谱与 12 光年外天仓五深空秘密的现实科技化身。',
    accent: '#d96846',
    defaultRotY: -0.65,
    defaultRotX: 0.22,
    initialZoom: 5.0,
    linkedTrackId: 'project-hail-mary-track-34',
    linkedTrackTitle: 'Amaze Amaze Amaze',
  },
  {
    id: 'voyager-probe',
    wingId: 'outer-wilds',
    category: '飞船 / 航天器',
    title: '旅行者号星际探测器',
    enTitle: 'NASA Voyager Interstellar Probe',
    modelUrl: '/models/voyager_probe.glb',
    sourceCredit: 'NASA 3D Resources · Voyager Official GLB (Public Domain)',
    connectionNote:
      '携带着人类金唱片孤独飞越太阳系边缘的星际信使，恰如《星际拓荒》里孤身探索未知宇宙之眼、用信号镜捕捉远方旅伴琴声的浪漫回响。',
    accent: '#6aa8a6',
    defaultRotY: 0.45,
    defaultRotX: 0.18,
    initialZoom: 4.8,
    linkedTrackId: 'outer-wilds-track-08',
    linkedTrackTitle: 'The Search',
  },
  {
    id: 'filmstrip-projector',
    wingId: 'outer-wilds',
    category: '故事核心器物',
    title: '8mm 复古胶片幻灯投影仪',
    enTitle: '8mm Filmstrip Projector · Echoes of the Eye',
    modelUrl: '/models/filmstrip_projector_8mm/filmstrip_projector_8mm.gltf',
    sourceCredit: 'Poly Haven · 2K PBR Photogrammetry Scan (CC0)',
    connectionNote:
      '呼应《星际拓荒：眼之回响》DLC 中陌生人环形方舟的核心叙事道具：在咔嗒作响的胶片转盘光影里，一帧帧读懂那个曾封锁星光的流亡族群。',
    accent: '#c98856',
    defaultRotY: -0.5,
    defaultRotX: 0.18,
    initialZoom: 4.4,
    linkedTrackId: 'outer-wilds-track-04',
    linkedTrackTitle: 'Space',
  },
  {
    id: 'dream-lantern',
    wingId: 'outer-wilds',
    category: '故事核心器物',
    title: '黄铜梦境手提灯笼',
    enTitle: 'Brass Artifact Lantern · Simulation',
    modelUrl: '/models/Lantern_01/Lantern_01.gltf',
    sourceCredit: 'Poly Haven · 2K PBR Brass Lantern Scan (CC0)',
    connectionNote:
      '呼应《眼之回响》步入无尽长夜与禁忌档案馆时的手提绿火灯笼，2K 扫描级黄铜包浆与玻璃灯罩在棚拍柔光下流转温润金属光泽。',
    accent: '#78b0c4',
    defaultRotY: 0.3,
    defaultRotX: 0.14,
    initialZoom: 4.3,
    linkedTrackId: 'outer-wilds-track-09',
    linkedTrackTitle: 'The Uncertainty Principle',
  },
  {
    id: 'deep-space-antenna',
    wingId: 'convergence',
    category: '星体 / 天文',
    title: '70 米深空通信巨型射电天线',
    enTitle: 'NASA Deep Space Network 70m Antenna',
    modelUrl: '/models/deep_space_antenna.glb',
    sourceCredit: 'NASA 3D Resources · DSN 70m Official GLB (Public Domain)',
    connectionNote:
      '象征《信号交汇》特展接收来自 40 Eridani 波江座与 22 分钟微型太阳系跨越星海的无线电共鸣信号，精细桁架与巨型抛物面天线支持 360° 缩放细观。',
    accent: '#d98a54',
    defaultRotY: -0.55,
    defaultRotX: 0.2,
    initialZoom: 4.9,
    linkedTrackId: 'convergence-v7',
    linkedTrackTitle: 'Travelers × Amaze (v7)',
  },
  {
    id: 'astrolabe-orrery',
    wingId: 'project-hail-mary',
    category: '星体 / 天文',
    title: '波江座精密天文浑仪星盘',
    enTitle: '40 Eridani Brass Astrolabe Orrery',
    modelUrl: '/models/astrolabe_orrery.glb',
    sourceCredit: 'Eridani Museum 3D Archive · Brass Astrolabe GLB',
    connectionNote:
      '用于测绘天仓五、波江座 40 与微型太阳系轨道倾角的黄铜天文浑仪星盘，多环精密同心金属结构在棚拍柔光下呈现真实金属折射。',
    accent: '#8cb4c8',
    defaultRotY: 0.35,
    defaultRotX: 0.22,
    initialZoom: 4.3,
    linkedTrackId: 'project-hail-mary-track-38',
    linkedTrackTitle: 'Amaze Amaze Amaze (Life on Erid)',
  },
];
