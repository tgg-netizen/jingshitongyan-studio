# 《警世通言·灯下听话》 MVP

基于 [《中国古典经典交互学习引擎》SRS v2.0](docs/SRS.md) 构建的明代白话短篇小说沉浸阅读与助眠听书应用（独立仓库，复用 `qianziwen-studio` 通用底座）。

## 首期 MVP 范围（v0.1.0）

- **完整四十卷总目**（`public/data/catalog.json`，仅 `3.5 KB gz`），按「知音交谊 / 世态奇情 / 奇幻志怪 / 文人风流 / 吏治公案 / 劝世人情 / 史事风云 / 释道度世」分类与实时搜索。
- **首批 3 卷精校上线（按卷懒加载）**：
  - **第一卷**《俞伯牙摔琴谢知音》（`18.8 KB gz`，36 段 / 7,013 字）
  - **第二十八卷**《白娘子永镇雷峰塔》（`41.2 KB gz`，74 段 / 18,245 字）
  - **第三十二卷**《杜十娘怒沉百宝箱》（`26.7 KB gz`，45 段 / 10,027 字）
- **专属视觉与导航**：**「绛褐 + 檀木夜灯」** 双主题；四栏裁剪导航 **`回目 / 听读 / 人物 / 书摘`**（隐藏田字格临摹与飞花令）。
- **核心能力**：
  - **入话诗 / 入话引子 / 正话叙事 / 人物对白 / 赞诗结语** 分层排版，支持四档字号与明代俗语词注气泡。
  - **10 种纯 Web Audio API 助记/助眠背景音景** + 双独立音量滑块 + **睡眠定时（8 秒双轨同步渐隐）**。
  - **全屏睡前专注模式**（`100dvh`，Wake Lock 防熄屏，打开瞬间居中当前段）。
  - **可插拔分卷音频流水线**（`scripts/generate-volume-audio.py` 支持 `edge-tts` 与 `openai-compat`）+ 页面内 BYOK `/v1/audio/speech` 单段试听 + `标错读音 → 勘误` 导出。
  - 书摘批注与 Markdown 导出，进度独立存储于 `localStorage`（`classics_jingshitongyan_v4`）。

## 常用命令

```bash
npm install
npm run data:gen   # 从 data/raw 维基文库公有领域繁体底本重建 40 卷目录与 3 卷 JSON 并校验
npm run verify     # 校验 40 卷完整度、引号闭合、人物引用与单卷 gzip 体积预算
npm run lint       # oxlint 检查
npm run build      # 校验 + TypeScript + Vite 生产构建

# 为任意卷生成离线神经语音包（示例：第一卷 云扬）
python3 scripts/generate-volume-audio.py --vol 1 --id yunyang --voice zh-CN-YunyangNeural
```

## 底本来源

- 原文采用明代天启四年（1624 年）冯梦龙辑《警世通言》金陵兼善堂足本体系（维基文库公有领域繁体未删节校本），简体由 OpenCC 自动转换。
