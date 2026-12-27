# 《警世通言·灯下听话》开发约定（AGENTS.md）

本文件供 Google Antigravity Remote Agents 及其他 AI 编程助手在新会话中自动加载。

## 1. 仓库定位与部署

- **仓库**：`tgg-netizen/jingshitongyan-studio`
- **当前预览地址**：`https://tgg-netizen.github.io/jingshitongyan-studio/`（GitHub Actions 部署时设置 `VITE_BASE=/jingshitongyan-studio/`；绑定自定义域名后再移除 `VITE_BASE` 并添加 `public/CNAME`）。
- **规范与配置包**：
  - 软件需求说明书（v2.0）：`docs/SRS.md`
  - 经典配置清单（`schemaVersion: 2`）：`classics/jingshitongyan.manifest.json`
  - 音色与分卷清单：`public/audio/voices.json`

## 2. 长篇话本架构与工程红线

1. **按卷懒加载**：
   - 全书 40 卷总目存于 `public/data/catalog.json`（gzip ≤ 25 KB）。
   - 单卷正文存于 `public/data/chapters/vol-XX.json`（当前 MVP：第 1、28、32 卷），单卷 gzip ≤ 60 KB，禁止全书合并进主包。
   - 长篇离线音频必须按卷切片放于 `public/audio/vol-XX/`（`scripts/generate-volume-audio.py`），严禁合并为单轨 MP3。
2. **构建门禁**：每次修改后必须通过：
   ```bash
   npm run lint       # oxlint，要求 0 warnings / 0 errors
   npm run typecheck  # tsc -b --noEmit
   npm run build      # 含 scripts/verify-novel.mjs（40 卷完整性、引号闭合、人物引用与 gzip 预算）
   ```
3. **子路径兼容**：所有 `fetch`、封面图、`sw.js` 注册与音频 URL 均须基于 `import.meta.env.BASE_URL` 解析，确保子路径托管不出现 404。
4. **产品个性与状态隔离**：
   - 维持「绛褐 + 檀木夜灯」双主题与 **`回目 / 听读 / 人物 / 书摘`** 四栏裁剪导航（不开启田字格临摹）。
   - `localStorage` 命名空间：`classics_jingshitongyan_v4`。
   - 首次打开默认睡前预设（专注 + 卷轴连读 + `译` + `0.75x` + `xiaoxiao` 90% + `guqin` 75% + `30m / 23:30` 双保险定时）仅对无缓存新读者生效。
   - 严禁硬编码 API Key 或要求用户在对话中粘贴明文密钥。

## 3. 常用脚本

```bash
npm run dev
npm run data:gen   # 从 data/raw 维基文库繁体底本重建 40 卷目录与 3 卷 JSON 并校验
npm run verify
# 按卷生成离线语音（需要时再执行: pip3 install --user edge-tts）
python3 scripts/generate-volume-audio.py --vol 1 --id xiaoxiao --voice zh-CN-XiaoxiaoNeural
```
