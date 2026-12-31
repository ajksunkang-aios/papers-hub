# Papers Hub

**Papers Hub** 是面向操作系统与系统研究的自动更新论文雷达，汇聚顶会 proceedings 与 arXiv 新文，按研究方向精选呈现，帮助研究者快速发现与跟进重要工作。

[English README](README.md)

**Agent Memory 周推荐**位于 `agent-memory.html#weekly`。每天按北京时间滚动展示近 7 天的 arXiv 首次投稿，优先筛选涉及内存管理、状态分支、故障恢复与隔离机制的论文。再次访问时可点击 **New** 只看新增，浏览器仅在本地保存近期论文 ID 和快照日期。

## 本地预览

默认站点是 OS 内核与系统方向的 `hubs/os-kernel`。使用 Node.js 22.12+ 和 pnpm 即可预览仓库自带的 `public/data/` 数据快照，无需抓取论文。

```bash
pnpm install --frozen-lockfile
pnpm run dev
# 打开 http://127.0.0.1:8765/
```

要在本地检查生产版本，先构建静态页面，再启动服务。手动修改数据后需重新构建。

```bash
pnpm run build
node --test tests/*.test.js
./scripts/serve_site.sh
# 在另一个终端检查构建产物和服务返回的数据
./scripts/verify_site_data.sh
```

服务默认监听 `127.0.0.1:8765`。可为两个脚本同时设置 `SITE_PORT=8080` 来修改端口，使用 `SITE_BIND` 更改服务监听地址。

## 刷新论文数据

安装上述前端依赖后，安装 Python 依赖并运行完整流水线。首次运行会下载 `data/dblp.xml.gz`。

```bash
python3 -m pip install -r requirements.txt
./publish.sh
```

`publish.sh` 会先更新 `public/data/`，再用 Astro 构建页面并启动 `dist/` 的静态服务。使用 `NO_SERVE=1 ./publish.sh` 可仅构建。配置了独立 `paths.site_dir` 的其他 hub 继续使用各自的静态目录。

只刷新 Agent Memory 时，运行 `python3 build_agent_memory.py --refresh`，再运行 `pnpm run build`。自动推荐会列出标题或摘要中匹配的机制词，可在 `hubs/os-kernel/agent-memory-picks.json` 中为入选论文补充推荐理由。年度和季度统计沿用首次投稿的 UTC 日期。

**年份窗口（默认）：** 已发表论文精选 `2023-2026`，arXiv 精选从 2025 年至当前年份。可通过 `PICK_YEARS` 和 `ARXIV_PICK_YEARS` 覆盖。

**摘要 enrichment：** `publish.sh` 默认仅处理 `2025,2026` 年。全量回填：`ABSTRACT_ENRICH_YEARS=2023,2024,2025,2026 ./publish.sh`。跳过：`ABSTRACT_SKIP=1`。

## 部署

| 目标 | 文档 |
|------|------|
| **GitHub Pages**（定时构建 + 托管） | **[docs/GITHUB_PAGES.md](docs/GITHUB_PAGES.md)** — `.github/workflows/deploy-pages.yml` |
| **Linux 服务器**（cron + 自建 HTTP 服务） | **[docs/DEPLOY.md](docs/DEPLOY.md)** |

## 每日自动更新（上午 9:00，UTC+8）

本地任务会刷新 dblp、arXiv 与精选列表，并重新构建静态站点，无需重启 HTTP 服务。请确保定时任务的 `PATH` 中有 Node.js。两个 GitHub Pages 工作流均单独执行 Astro 构建。

```bash
./scripts/install_daily_schedule.sh
./scripts/daily_update.sh
```

移除 cron：执行 `crontab -e`，删除包含 `papers-hub` 的行。

## 站点功能

近期论文和会议日历默认各预览 4 条。点击 **Show all** 可展开全部，在当前标签页内保留展开状态。按研究方向筛选后会显示全部匹配项。

- **近期论文** — 按方向汇总最近 7 天（UTC+8）的 arXiv 论文。按日期或关键词得分排列各组，展开标题旁的箭头可查看完整标题、作者和摘要。
- **分方向精选** — 先选年份，再切换 Published 和 arXiv，所选年份会保留。每行显示会议或预印本日期，提供可用的 PDF 链接。展开可查看作者及来源，进入方向页还可多选年份、搜索标题或作者。
- **会议论文集** — 可选择各会议最新收录的一届、全部年份或指定年份。会议名称直达 dblp 历届目录，年份和卷号直达对应论文列表。
- **搜索** — 用 `/` 聚焦搜索框。全站搜索在输入两个字符后加载索引，匹配标题和已有摘要。
- **技术地图** — 经典与扩展 OS 主题，可跳转至精选与搜索。
- **会议日历** — [2027 年](docs/2027-os-topconfs-timeline.zh-CN.md) 和 [2026 年](docs/2026-os-topconfs-timeline.zh-CN.md) 都可按方向筛选、查看会议数量，点击会议可直达官网。2026 年另有已收录的论文入口。
- **作者与国家分析** — 研究方向分布与机构归属视图。

新员工可从 [OS 内核与系统顶会论文地图](docs/OS_TOP_CONFERENCE_PAPER_MAP.zh-CN.md) 入门：它按当前收录的会议、内核子系统与站内检索入口组织代表论文和 12 周阅读路线。

站点自托管 IBM Plex Sans 字体，来自 [Fontsource 5.3.1](https://www.npmjs.com/package/@fontsource-variable/ibm-plex-sans/v/5.3.1)，随附 [SIL Open Font License](public/fonts/ibm-plex-sans-OFL.txt)。

## 多研究方向

配置位于 `hubs/<hub-id>/`。详见 **[docs/ADDING_A_HUB.md](docs/ADDING_A_HUB.md)**。

```bash
HUB=my-area ./publish.sh
```

## 仓库结构

| 路径 | 说明 |
|------|------|
| `hubs/os-kernel/` | 默认 hub 配置（venue、关键词、时间线） |
| `public/data/` | Python 生成的 JSON，供 Astro 和详情页读取 |
| `dist/` | `os-kernel` 的静态站点输出 |
| `scripts/serve_site.sh` | 静态 HTTP 服务（`SITE_PORT`，默认 **8765**） |
| `scripts/daily_update.sh` | 每日 dblp + arXiv 刷新 |
| `scripts/install_daily_schedule.sh` | 安装上午 9:00 cron（Linux） |
| `publish.sh` | 完整构建流水线（`HUB=` 环境变量） |
