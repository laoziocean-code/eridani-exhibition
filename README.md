# 去波江座 · Eridani Digital Exhibition

> **星际拓荒 × 挽救计划** 致敬主题的电子声画典藏展览馆（React 19 · TypeScript · Three.js · Electron · Liquid Glass）。  
> *An interactive digital exhibition hall tribute to **Outer Wilds** & **Project Hail Mary** — featuring procedural 3D physical media vaults, NASA/Poly Haven 3D models, a Web Audio vinyl turntable, and a streaming PDF artbook reader.*

[![License: MIT](https://img.shields.io/badge/License-MIT-amber.svg)](LICENSE)
[![React](https://img.shields.io/badge/React-19-61dafb.svg)](https://react.dev/)
[![Three.js](https://img.shields.io/badge/Three.js-0.187-000000.svg)](https://threejs.org/)
[![Electron](https://img.shields.io/badge/Electron-35-47848f.svg)](https://www.electronjs.org/)

---

## 核心亮点 / Highlights

- **程序化 3D 实体典藏陈列柜 (`PhysicalVaultStage` / `vaultGeometry.ts` / `vaultTextures.ts`)**
  - 纯 Three.js 几何体与 Canvas/GLSL 程序化贴图构建，零外部版权建模依赖
  - Switch 实体卡带盒铰链开盒与可弹出 **24K 镀金金手指** 实体卡带
  - 4 层物理结构光盘 / 4K 蓝光铁盒抽盘 + **自定义 GLSL 薄膜干涉彩虹衍射着色器**
  - 180g 密纹黑胶封套抽拉检视
- **星海真实 3D 模型馆 (`CosmicModelStage`)**
  - 内置 **NASA 3D Resources**（Public Domain）高精度 GLB 航天器模型：EVA 宇航服、阿波罗登月舱、詹姆斯·韦布望远镜（JWST）、旅行者号探测器、70 米深空射电天线
  - 内置 **Poly Haven**（CC0）2K 扫描道具：8mm 复古胶片投影仪、黄铜提灯
  - 支持 360° 自由拖动、视角重置、灯光切换与展厅联动
- **拟真直驱黑胶唱机 (`VinylTurntable`) & 环境声景合成器 (`AudioContext`)**
  - Web Audio API 实时合成落针触感音效与三档深空环境声景（篝火 / 飞船舱鸣 / A 大调极光谐波）
  - 开源演示版未挂载本地音频时，点击播放自动触发对应展厅的实时合成声景
- **铜版纸精装翻页画册阅读器 (`ArtbookFlipReader`)**
  - 基于 `pdfjs-dist` + `page-flip` 的大体积 PDF 流式按需翻页，内置 Web Audio 合成翻页微声
- **Liquid Glass 界面、多视图画廊与星海弹幕 (`DanmakuOverlay`)**
  - 支持 **Coverflow / Cinema / Filmstrip** 三种画廊浏览模式与 `S0–S3` 无剧透分级开关
  - 鼠标悬停定格弹幕、点击展开详情、快捷键：`1-4` 切展厅、`D` 弹幕密度、`M` 流星雨、`R` 星海偶遇、`?` 快捷键面板
- **双模式本地流媒体服务 (`server.py` & `electron/main.cjs`)**
  - **开箱即用演示模式**：零版权素材，直接体验全部 3D、UI 与交互
  - **自有本地素材挂载模式**：通过 `--media-root` 或 `ERIDANI_MEDIA_ROOT` 挂载合法自有的本地音画目录，支持 **HTTP Range（206）** 无损 FLAC 拖动与大体积 PDF 流式翻页

---

## 快速开始 / Quick Start

### 1. 前端开发模式（推荐，开箱即用演示模式）

```bash
npm install
npm run dev
```

打开浏览器访问 `http://localhost:5178`，页面会自动加载 `public/manifest.demo.json`。

### 2. 构建并以独立 Python 服务启动（零第三方依赖）

```bash
npm run build

# 演示模式（零版权素材）
python server.py

# 挂载自有本地素材目录（自动扫描图片/视频/PDF/音频，或读取目录下 manifest.json）
python server.py --media-root /path/to/your/media
```

### 3. 启动 / 打包 Electron 桌面端

```bash
# 本地启动桌面窗口（先执行 npm run build）
npm run electron:start

# 打包 Windows 绿色便携版
npm run electron:dir
# 或同时生成 zip
npm run electron:zip
```

> 桌面端按以下优先级自动探测本地素材目录：
> 1. 环境变量 `ERIDANI_MEDIA_ROOT`
> 2. 可执行文件同级 `media/` 目录
> 3. 向上逐级探测包含标准素材子目录的路径
> 4. 未找到时自动回退为内置演示模式

---

## 目录结构 / Project Structure

```text
eridani-exhibition/
├── electron/              # Electron 主进程（内建 HTTP Range 服务器）、preload、Win64 启动器包装
├── public/
│   ├── curated/           # 经核验无版权标识的原创演示主视觉（3 张）
│   ├── draco/             # Google Draco 解码器（Apache-2.0）
│   ├── models/            # NASA 3D（Public Domain）+ Poly Haven（CC0）真实模型
│   ├── pdfjs/             # Mozilla PDF.js 运行资源（Apache-2.0）
│   └── manifest.demo.json # 开源演示编目数据
├── src/
│   ├── components/        # 3D 展柜、NASA 模型台、黑胶唱机、翻页画册、弹幕、三视图画廊
│   ├── lib/               # Three.js 几何/程序化贴图引擎、Web Audio 引擎、剧透与动效工具
│   ├── types/             # TypeScript 编目类型定义
│   └── views/             # 序厅、星际拓荒、挽救计划、信号交汇四大展厅
├── server.py              # 零依赖 Python 静态与 HTTP Range 流媒体服务
├── NOTICE.md              # 第三方资产署名与非商业致敬声明
└── LICENSE                # MIT License
```

---

## 版权与非商业声明 / Disclaimer

- 本仓库源代码采用 [MIT License](LICENSE) 开源；内置 3D 模型与运行库授权详见 [NOTICE.md](NOTICE.md)。
- 本项目为致敬 *Outer Wilds* 与 *Project Hail Mary* 的**非商业个人技术作品**，**不包含**任何第三方官方原声音乐、电影剧照、官方封面海报、实体画册 PDF 或社区同人作品。
- 请勿在公共分支或 Pull Request 中提交受版权保护的个人媒体文件。
