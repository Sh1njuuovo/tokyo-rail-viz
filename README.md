# Tokyo Rail Viz

东京 Metro 与都营地下铁的交互式地理可视化。项目使用 React、TypeScript、Vite 和 MapLibre GL，在国土地理院浅色底图上显示 13 条地下铁线路、216 个唯一站点及范围内换乘关系。

![Tokyo Rail Viz 截图](docs/tokyo-rail-viz.png)

目前尚无公开托管的演示地址。仓库已包含 GitHub Pages 工作流，建立远程仓库并启用 Pages 后可部署静态站点。

## 功能

- 基于国土交通省 N02-2025 官方 GIS 数据绘制线路与站体代表点；
- 覆盖东京 Metro 9 条线路和都营地下铁 4 条线路，包括丸之内线方南町支线；
- 按中、日、英文站名或站号搜索，点击站点定位并显示详情；
- 线路筛选、可见线路/站点/换乘统计，以及中、英、日界面切换；
- 显式表示不同站名的正式换乘站组，不强行合并地理坐标；
- 桌面与移动端响应式布局。

## 为什么前端项目需要 npm

生产结果是纯静态 HTML、CSS 和 JavaScript，不包含业务后端。但开发源码包含 TypeScript、JSX、模块依赖、测试和质量工具，浏览器不能直接完成这些转换。npm 根据锁文件安装工具和库；Vite 提供开发服务器、模块转换与生产打包。`npm run build` 之后可将 `dist/` 部署到任意静态托管服务。

## 本地开发

要求 Node.js 20.19+、22.12+ 或更新的长期支持版本及 npm。运行地图时需要网络访问 GSI 底图瓦片；线路数据和字体不依赖额外 API 或公共 glyph 服务。

```bash
npm ci
npm run dev
```

开发地址通常为 <http://localhost:5173/>。完整发布检查：

```bash
npm run check
```

也可分别运行：

```bash
npm run format:check
npm run lint
npm run typecheck
npm test
npm run build
npm run preview
```

## 架构与数据流

| 路径                        | 作用                                                   |
| --------------------------- | ------------------------------------------------------ |
| `src/data/networkData.json` | 线路、站序、站号、三语名称、支线与换乘站组的单一数据源 |
| `src/data/network.ts`       | 将结构化元数据与坐标组合为应用运行时对象               |
| `src/data/n02Geometry.ts`   | 由 N02-2025 生成的精简线路和站点坐标，不应手改         |
| `scripts/import-n02.mjs`    | 从官方 GeoJSON 过滤、校验并确定性生成几何数据          |
| `src/mapData.ts`            | 将网络对象转换为 MapLibre GeoJSON                      |
| `src/TokyoRailMap.tsx`      | 地图样式、图层、事件、弹窗与 GSI/N02 署名              |
| `src/App.tsx`               | 搜索、筛选、语言和选择状态                             |

线路形状直接使用 N02 `RailroadSection` 几何；站点坐标来自 N02 站体 `LineString` 的长度中点，同名的多个站体按长度加权。详细来源、转换方法、许可边界与更新流程见 [DATA_SOURCES.md](DATA_SOURCES.md)。

## 数据范围与准确性

当前仅包含东京 Metro 与都营地下铁共 13 条线路，不绘制 JR、其他私铁或范围外换乘。N02 的基准日为 2025-12-31，坐标参考为 JGD2011。

N02 适合城市尺度 GIS 可视化，不是工程测量或地下构筑物施工数据。本项目不得用于厘米级测量、隧道施工、站内入口导航或安全关键定位，也不提供实时列车、延误、拥挤度、票价、时刻表或路径规划。

## 外部运行资源

浏览器运行时访问 GSI pale tiles：`https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png`。瓦片未打包进仓库，断网时底图可能为空。MapLibre 5 使用浏览器本地字体渲染文字，不访问 MapLibre demo glyphs；不同设备的字形可能略有差异。

## N02 数据更新

应用运行不需要下载全国数据。更新生成文件时，从 [MLIT N02-2025 页面](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-2025.html)取得 GeoJSON，然后运行：

```bash
node scripts/import-n02.mjs \
  /path/to/N02_RailroadSection.geojson \
  /path/to/N02_Station.geojson \
  src/data/n02Geometry.ts
```

导入器要求 13 条线路和 216 个站点全部获得几何，缺失时会失败。完整证据和提交要求见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 部署

`npm run build` 生成 `dist/`。`vite.config.ts` 使用相对资源基路径，可部署在 GitHub Pages 的项目子路径或其他静态托管服务。推送到远程 `main` 后，`.github/workflows/pages.yml` 会构建并发布；仓库仍需在 GitHub 设置中选择 **GitHub Actions** 作为 Pages 来源。

## 参与与安全

提交代码前请阅读 [CONTRIBUTING.md](CONTRIBUTING.md) 和 [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)。安全漏洞请按 [SECURITY.md](SECURITY.md) 私下报告，不要创建公开 Issue。第三方与数据来源声明见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

## 许可

项目代码使用 [MIT License](LICENSE)。由 N02-2025 派生的 `src/data/n02Geometry.ts` 使用 CC BY 4.0，完整文本位于 [LICENSES/CC-BY-4.0.txt](LICENSES/CC-BY-4.0.txt)。MIT 许可不会覆盖或替代该数据许可。详情见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) 与 [DATA_SOURCES.md](DATA_SOURCES.md)。
