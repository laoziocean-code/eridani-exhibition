export type VaultArtifactKind =
  | 'switch-box-and-cart'
  | 'optical-disc'
  | 'bluray-steelbook'
  | 'vinyl-sleeve';

export interface VaultArtifactSpec {
  id: string;
  wingId: 'outer-wilds' | 'project-hail-mary' | 'convergence';
  kind: VaultArtifactKind;
  badge: string;
  title: string;
  subtitle: string;
  edition: string;
  catalogNo: string;
  description: string;
  frontArtUrl: string;
  innerArtUrl?: string;
  discArtUrl?: string;
  accent: string;
  caseBg: string;
  spineBg?: string;
  spineTag: string;
  discTint: 'silver' | 'bluray';
  supportsEject: boolean;
  ejectLabel?: string;
  retractLabel?: string;
  backSynopsis: string;
  backSpecs: string[];
  backTracks: string[];
  linkedTrackId: string;
  linkedTrackTitle: string;
}

// 开源演示版默认使用仓库内经核验无版权风险的原创主视觉（public/curated/*）
// 挂载本地自有素材目录后，可替换为个人典藏高清封面与封绘
const OW_DEMO_HERO = '/curated/eridani_aurora_hero.jpg';
const OW_DEMO_EMBLEM = '/curated/eridani_emblem_art.jpg';
const PHM_DEMO_WINDOW = '/curated/hail_mary_aurora_window.jpg';
const CONV_FRONT = '/curated/eridani_emblem_art.jpg';
const CONV_BADGE = '/curated/eridani_emblem_art.jpg';

export const VAULT_ARTIFACTS: VaultArtifactSpec[] = [
  {
    id: 'ow-switch-cart',
    wingId: 'outer-wilds',
    kind: 'switch-box-and-cart',
    badge: 'NINTENDO SWITCH · CASE + CARTRIDGE',
    title: '《星际拓荒：考古学家版》Switch 实体卡带盒 + 卡带',
    subtitle: 'Outer Wilds: Archaeologist Edition · iam8bit Retail',
    edition: '真实官方封面卡带盒 + 可取出卡带',
    catalogNo: 'LA-H-AT33A-USA',
    description:
      '严格复刻 Nintendo Switch 实体卡带盒（105×170mm 透明聚丙烯盒壳 + 红底白字书脊）。点击「开盒 · 取出实体卡带」可沿铰链展开盒盖，并弹出内藏实体卡带 360° 检视背面 24K 镀金金手指。开源演示版默认采用原创极光主视觉，挂载本地素材后可替换为典藏封绘。',
    frontArtUrl: OW_DEMO_HERO,
    innerArtUrl: PHM_DEMO_WINDOW,
    discArtUrl: OW_DEMO_EMBLEM,
    accent: '#e60012',
    caseBg: '#121926',
    spineBg: '#e60012',
    spineTag: 'NSW',
    discTint: 'silver',
    supportsEject: true,
    ejectLabel: '开盒 · 取出实体卡带',
    retractLabel: '放回卡带 · 合上盒盖',
    backSynopsis:
      '包含屡获殊荣的《星际拓荒》本体与大型扩展包《眼之回响》。你是一名刚刚加入星际拓荒探险队的新手宇航员，身处一个每 22 分钟便会重启的微型太阳系，唯一能带进下一个循环的只有你的知识。',
    backSpecs: ['FULL ON CART', 'DLC INCLUDED', 'TV / TABLETOP / HANDHELD'],
    backTracks: [
      '• 真实官方 Annapurna 正版竖版封绘',
      '• 内附出水明日香绘《考古学家版》双面内封',
      '• 盒内卡槽内藏 24K 镀金金手指实体卡带',
    ],
    linkedTrackId: 'outer-wilds-track-01',
    linkedTrackTitle: 'Timber Hearth',
  },
  {
    id: 'ow-collector-disc',
    wingId: 'outer-wilds',
    kind: 'optical-disc',
    badge: 'COLLECTOR OPTICAL DISC · OST & ARCHIVE',
    title: '《星际拓荒》官方原声与典藏光盘',
    subtitle: 'Outer Wilds · Official Soundtrack Optical Disc',
    edition: '官方原声主视觉丝印 + 彩虹衍射面',
    catalogNo: 'MOBIUS-OW-OST-BD',
    description:
      '正面丝印搭配透明聚碳酸酯固定圈；翻转至光学数据面可欣赏随视角实时流动的 GLSL 物理薄膜干涉彩虹衍射光斑与细密同心数据环纹。开源演示版采用原创徽章贴图。',
    frontArtUrl: OW_DEMO_EMBLEM,
    discArtUrl: OW_DEMO_EMBLEM,
    accent: '#f09747',
    caseBg: '#101822',
    spineTag: 'DISC',
    discTint: 'silver',
    supportsEject: false,
    backSynopsis: '收录 Andrew Prahlow 28 首无损母带与炉边星全套档案视觉。',
    backSpecs: ['BD-50', '24-BIT / 96KHZ', 'REGION FREE'],
    backTracks: ['02. Outer Wilds', '17. Final Voyage', '22. 14.3 Billion Years'],
    linkedTrackId: 'outer-wilds-track-02',
    linkedTrackTitle: 'Outer Wilds',
  },
  {
    id: 'phm-bluray-steelbook',
    wingId: 'project-hail-mary',
    kind: 'bluray-steelbook',
    badge: '4K ULTRA HD · OFFICIAL BLU-RAY',
    title: '《挽救计划》4K Ultra HD 官方蓝光铁盒',
    subtitle: 'Project Hail Mary · IMAX 1.43 4K Collector Edition',
    edition: '官方院线海报铁盒 + 4K 蓝光抽盘',
    catalogNo: 'MGM-PHM-4KUHD-040',
    description:
      '搭配 4K Ultra HD 曜石黑银顶条与金属拉丝质感；点击「抽出 4K 蓝光盘」可让光盘从盒内滑出，翻转检视湛蓝激光数据层。开源演示版采用原创深空舷窗主视觉。',
    frontArtUrl: PHM_DEMO_WINDOW,
    discArtUrl: CONV_FRONT,
    accent: '#49b5f2',
    caseBg: '#0c1524',
    spineBg: '#0f1c30',
    spineTag: '4K UHD',
    discTint: 'bluray',
    supportsEject: true,
    ejectLabel: '抽出 4K 蓝光盘',
    retractLabel: '收回 4K 蓝光盘',
    backSynopsis:
      '12 光年外，天仓五轨道上两位孤单的科学家跨越物种与语言壁垒，以好奇心与科学精神点亮两个星球的希望。收录 IMAX 1.43 全画幅正片与 Framestore 幕后实拍特辑。',
    backSpecs: ['4K UHD', 'IMAX 1.43', 'DOLBY ATMOS', 'HDR10+'],
    backTracks: [
      '01. Tau Ceti Arrival — Daniel Pemberton',
      '14. Petrova Line Discovery',
      '34. Amaze Amaze Amaze (Fist My Bump)',
      '38. Amaze Amaze Amaze (Life on Erid)',
    ],
    linkedTrackId: 'project-hail-mary-track-34',
    linkedTrackTitle: 'Amaze Amaze Amaze',
  },
  {
    id: 'conv-vinyl-edition',
    wingId: 'convergence',
    kind: 'vinyl-sleeve',
    badge: '180G GATEFOLD VINYL · LIMITED',
    title: '《去波江座 · 信号交汇》典藏黑胶封套',
    subtitle: 'Travelers × Amaze · 98 BPM A Major Master',
    edition: '双面磨砂封套 + 抽拉黑胶母盘',
    catalogNo: 'ERIDANI-LP-007-A',
    description:
      '为《信号交汇》特展定制的 12 寸厚磅典藏黑胶封套，可一键抽出内藏 180g 密纹黑胶母盘 360° 检视微纹高光与复古太空露营徽章画芯。',
    frontArtUrl: CONV_FRONT,
    discArtUrl: CONV_BADGE,
    accent: '#dfb15b',
    caseBg: '#16141b',
    spineBg: '#1c1824',
    spineTag: '33⅓ RPM',
    discTint: 'silver',
    supportsEject: true,
    ejectLabel: '抽出 180g 黑胶碟',
    retractLabel: '收回黑胶碟',
    backSynopsis:
      '将《星际拓荒》炉边班卓琴与《挽救计划》异星管弦合奏精准对齐于 A 大调 98 BPM，构筑四幕递进的星海共鸣母带。',
    backSpecs: ['180G VINYL', '33⅓ RPM', 'A MAJOR · 98 BPM'],
    backTracks: [
      'ACT I  · 00:00 炉边信号初响',
      'ACT II · 00:42 天仓五轨道对接',
      'ACT III· 01:28 双曲声部对话',
      'ACT IV · 02:02 星海交汇终章',
    ],
    linkedTrackId: 'convergence-v7',
    linkedTrackTitle: 'Travelers × Amaze (v7)',
  },
];
