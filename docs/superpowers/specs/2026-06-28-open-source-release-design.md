# Tokyo Rail Viz 开源发布准备设计

## 目标

将当前可运行的东京轨道可视化项目整理为可公开发布、法律边界明确、依赖可复现、数据维护可靠并具备自动化质量门禁的 GitHub 开源仓库。准备工作覆盖许可证、第三方数据声明、生产字体、结构化数据源、代码规范、CI、GitHub Pages、社区文件、截图和本地 Git 初始化。

本次只准备本地仓库和工作流，不创建远程 GitHub 仓库、不推送代码、不启用线上 Pages，也不代表用户对任何外部平台完成授权。

## 许可证与版权边界

### 项目代码

项目原创代码采用 MIT License。根目录新增 `LICENSE`，版权主体写为 `Tokyo Rail Viz contributors`，避免在尚未确定个人或组织公开身份时写入错误姓名。

`package.json` 增加 `license: "MIT"`，同时保持 `private: true`，防止误发布到 npm。公开 GitHub 仓库与 npm 私有发布保护互不冲突。

### N02 数据

`src/data/n02Geometry.ts` 是由国土交通省国土数值信息 N02-2025 派生的数据文件，不纳入 MIT 再许可。该文件和生成脚本输出头部明确：

- `SPDX-License-Identifier: CC-BY-4.0`
- 数据名称、基准日、来源 URL 和署名要求
- 文件由脚本生成，不应手工编辑

新增 `LICENSES/CC-BY-4.0.txt` 保存 Creative Commons Attribution 4.0 法律文本，新增 `THIRD_PARTY_NOTICES.md` 解释代码与派生数据的许可边界。

### 地图与依赖

`THIRD_PARTY_NOTICES.md` 同时记录：

- 国土地理院淡色地理院瓦片及出典链接；
- MapLibre GL JS 及其许可证；
- Lucide 图标许可证；
- React/Vite/TypeScript 等构建依赖由各自许可证约束。

应用中的 MapLibre attribution 必须继续显示 GSI 与 N02 的可点击来源。README 增加“许可证”章节并链接上述文件。

## 生产字体与 MapLibre

将 `maplibre-gl` 升级到支持省略 `glyphs` 并使用浏览器本地字体的 5.x 版本，最低功能基线为 5.11。地图样式删除 `https://demotiles.maplibre.org/font/...`。

站名符号层不指定远程字体栈，由 MapLibre 使用本地系统字体。这样消除 demo 服务的生产依赖和字体文件再分发问题。接受的权衡是不同操作系统可能出现细微字形和文本宽度差异，因此浏览器验收必须覆盖中、日、英文标签和碰撞布局。

升级后运行现有测试、TypeScript 构建和浏览器验收；若 MapLibre 5 API 或样式类型发生变化，只做兼容迁移，不改变地图功能。

## 结构化网络数据

当前 `scripts/import-n02.mjs` 使用正则从 `src/data/network.ts` 提取 `s(...)` 调用。该耦合对格式变化敏感，不适合作为公开维护接口。

新增 `src/data/networkData.json` 作为线路和站点元数据的唯一事实来源，保存：

- 线路 ID、代码、三语名称、颜色；
- 主线与支线的站序；
- 站点 ID、站号、中日英名称；
- 显式异名换乘站组。

`src/data/network.ts` 只负责：

1. 导入 JSON；
2. 结合 `n02StationCoordinates` 构造强类型运行时对象；
3. 合并重复站点的线路与站号；
4. 计算显式换乘关系和索引。

`scripts/import-n02.mjs` 直接读取同一 JSON 文件获得站点 ID 与官方日文名，不再解析 TypeScript 文本。导入器继续强制 13 条线路、216 个站点和完整几何覆盖。

JSON 迁移必须保持现有线路顺序、站序、站号、名称、颜色、支线和换乘结果不变。现有数据不变式测试作为回归门禁。

## 工程质量

### 代码规范

新增 ESLint flat config 和 Prettier：

- ESLint 检查 TypeScript、React Hooks、未使用变量和明显错误；
- Prettier统一 TypeScript、JavaScript、JSON、Markdown、CSS 和 YAML；
- 排除 `node_modules/`、`dist/` 和自动生成的 `src/data/n02Geometry.ts`。

`package.json` 增加：

- `lint`
- `format`
- `format:check`
- `typecheck`
- `check`，依次执行格式检查、lint、类型检查、测试和构建

`engines.node` 设置为 `>=20`，CI 使用 Node.js 20。

### 依赖维护

升级 MapLibre 及直接依赖到当前兼容版本，保留锁文件。执行 `npm audit`；可在不破坏行为的范围内修复告警。若只有需要主版本破坏性升级才能修复的告警，记录包名、影响和后续计划，不使用 `npm audit fix --force`。

## GitHub 自动化

### CI

新增 `.github/workflows/ci.yml`，在 push 和 pull request 时执行：

1. checkout；
2. setup Node.js 20 并启用 npm 缓存；
3. `npm ci`；
4. `npm run format:check`；
5. `npm run lint`；
6. `npm run typecheck`；
7. `npm test`；
8. `npm run build`。

### GitHub Pages

新增 `.github/workflows/pages.yml`：

- 只在 `main` 分支手动触发或 push 时构建；
- 使用 GitHub Pages 官方 artifact/deploy 流程；
- Vite 使用相对资源路径，使未知仓库子路径也可部署；
- 工作流只准备配置，不在本地启用 Pages 或触发远程部署。

### 模板

新增：

- `.github/ISSUE_TEMPLATE/bug_report.yml`
- `.github/ISSUE_TEMPLATE/feature_request.yml`
- `.github/pull_request_template.md`

模板要求问题报告包含复现步骤、浏览器、屏幕尺寸和控制台信息；数据问题还需注明线路、站点和权威来源。

## 社区与发布文档

新增：

- `CONTRIBUTING.md`：开发环境、测试命令、数据修改流程、PR 要求；
- `SECURITY.md`：通过 GitHub 私密漏洞报告联系维护者，不在公开 Issue 泄露漏洞细节；
- `CODE_OF_CONDUCT.md`：Contributor Covenant 行为准则及通过仓库维护者处理事件；
- `CHANGELOG.md`：以 `0.1.0` 记录首次公开版本内容；
- `DATA_SOURCES.md`：N02、GSI、版本、许可、下载和更新流程；
- README 的许可证、贡献、CI、部署、截图和已知边界章节。

`package.json` 增加描述、关键词、许可证和 Node 引擎；在远程仓库 URL 未知时不伪造 `repository`、`homepage` 或 badge 地址。

## 项目截图

通过本地开发服务器生成桌面端截图，保存为 `docs/tokyo-rail-viz.png` 并嵌入 README。截图必须显示地图、控制面板、线路和 N02/GSI attribution，不包含个人信息、浏览器账号或本地绝对路径。

截图是文档资产，不使用 AI 重绘，确保与真实应用一致。验证图片可渲染且尺寸适合 GitHub README。

## Git 仓库

在所有文件与验证完成后执行本地 `git init -b main`。检查全局 Git 用户身份；只有在身份已配置且用户未禁止提交时，才创建初始提交。若身份缺失，则保留已初始化但未提交的仓库并明确报告，不伪造作者。

不配置远程地址、不运行 `git push`、不创建 GitHub 仓库，也不改变 GitHub Pages 仓库设置。

## 测试与验收

自动化验收：

- JSON 网络数据的 13 条线路、216 站、站序、站号和换乘不变；
- N02 生成输出可重复，派生文件许可头正确；
- 导入器不再包含解析 `network.ts` 的正则；
- `npm run format:check`、`npm run lint`、`npm run typecheck`、`npm test`、`npm run build` 全部通过；
- `npm audit` 结果被检查并记录；
- CI/Pages YAML 可解析，所引用的 npm scripts 存在；
- 根目录和数据文件的许可证边界清晰。

浏览器验收：

- 1280×720 与 390×844 无横向溢出；
- 13 条线路、216 站和搜索/筛选/换乘功能正常；
- 中、日、英文地图标签在无远程 glyph URL 时正常显示；
- attribution 包含 GSI 与 N02；
- 控制台无错误或警告；
- README 截图来自最终版本。

## 非目标与外部阻塞

- 不创建或推送远程 GitHub 仓库；
- 不替用户选择 GitHub 用户名、组织、仓库名或公开 URL；
- 不启用 GitHub Pages 仓库设置；
- 不发布 npm 包；
- 不自动补全尚无权威来源的中文站名翻译；
- 不重新许可 N02 派生数据为 MIT。

## 完成标准

本地项目具备 MIT 代码许可证与 CC BY 4.0 数据许可边界；无 demo 字体依赖；网络数据有结构化单一来源；格式、lint、类型、测试和构建门禁完整；CI、Pages、模板、社区文档、数据来源文档和真实截图齐全；依赖审计完成；本地 Git 仓库已初始化；所有自动化和浏览器验收通过。用户只需创建远程仓库、设置 remote、推送并在 GitHub 中启用 Pages，即可公开发布。
