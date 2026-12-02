# 砚境空间 · InkDesk Spatial（1:1 WebXR / Three.js GLB 空间多窗口仿真端）

本目录为原生 Android Kotlin + PICO Spatial SDK 6.2.8 工程 `../inkdesk-spatial/` 的 **1:1 同源 WebXR / WebGL 仿真预览端**（MIT License），用于在具备 WebXR 的 PICO 浏览器（`immersive-vr`）与桌面端浏览器（自动降级为 WebGL 轨道/拖拽交互）中完整体验三窗口空间书房：

- **标准 WebXR 接入与优雅降级（`src/three/webXrSupport.ts`）**：自动探测 `navigator.xr?.isSessionSupported('immersive-vr')`，配置 Three.js `renderer.xr.enabled = true`（`local-floor` 参考空间）及 `renderer.setAnimationLoop` 立体渲染管线；支持一键进入/退出 WebXR 会话，桌面端无头显运行时则平滑降级并提示。
- **双端 1:1 对齐的 4 套 `.glb` 资产与 3 张 1024×1024 PBR 贴图**：`yongle_dougong.glb`、`ming_armillary.glb`、`xuande_censer.glb`、`origami_pagoda.glb`，与 Android `app/src/main/assets/models/` 字节一致。
- **核心机械门禁**：`tsc --noEmit` 0 错、**Vitest 36/36 全绿**（榫卯磁吸 14 + 3D 锚点与影棚光 13 + 空间布局/拆解/HRTF/报告 6 + WebXR 生命周期 3）、Vite 生产构建与 Metal 无头 Playwright E2E 零控制台报错。

## 快速运行

```bash
npm install
npm run dev       # 启动本地 WebXR/WebGL 交互仿真端 (http://127.0.0.1:5173)
npm test          # 运行 36 项 Vitest 单元测试
npm run build     # TypeScript 严格校验 + Vite 生产构建
node scripts/build_glb_assets.mjs  # 重新导出并同步 4 套双端共享 .glb 资产
```

## 与原生 Kotlin 工程 1:1 数学对齐模块

| WebXR 仿真端 (`src/`) | 原生 PICO Spatial 工程 (`com.elidot.inkdesk`) | 核心能力 |
| :--- | :--- | :--- |
| `assembly/mortiseAssembly.ts` | `domain/MortiseAssemblyEngine.kt` | 4 套展品严序 3D 榫卯磁吸（统一 **`0.18m / 15°`** 阈值）与 Y/X/Z 三轴剖面 |
| `spatial/calloutAnchors.ts` | `domain/SpatialAnchorEngine.kt` | 16 枚 3D 双向锚点批注钉、自定义持久化/防撞号、`cameraFocus` 钳制与 3 档纯暖影棚光 |
| `three/webXrSupport.ts` + `SpatialStage3D.tsx` | `ui/StagePanel.kt` (`SpatialView`) | 标准 WebXR `immersive-vr` 会话接入 / 原生 `Entity.loadSuspend` + ECS 灯光锚点 |
| `engine/spatialLayout.ts` | `spatial/SpatialPanelLayoutEngine.kt` | 三窗弧形舒适区（1.15m–2.40m）防碰撞排布与三态布局切换 |
| `engine/explodedModel.ts` + `loadArtifactGlb.ts` | `spatial/ExplodedModelController.kt` | 共享 `.glb` 节点拆解插值、实时剖面与毫米卡尺测距 |
| `engine/spatialAudioMath.ts` + `engine/webSpatialAudio.ts` | `spatial/SpatialAudioEngine.kt` + `ui/PicoSpatialAudioBridge.kt` | 4 路声源 HRTF 方位角/仰角/距离衰减与京都桧木咬合声效 |
| `engine/studyReport.ts` | `spatial/SpatialSessionStore.kt` | 跨三窗统一状态与含光影/锚点/音频主控的 Markdown 研学报告导出 |
