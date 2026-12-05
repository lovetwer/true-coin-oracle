# 真·铜钱摇卦

> 三钱问一事，六掷见其象。

一个用 Three.js 做的沉浸式铜钱起卦页面。青铜方孔钱落在暗色祭台上，六次摇掷自下而上成卦，动爻翻转，给出本卦与之卦——六十四卦齐备，不联网、不上传、不存档。

[![Deploy](https://github.com/lovetwer/true-coin-oracle/actions/workflows/deploy.yml/badge.svg)](https://github.com/lovetwer/true-coin-oracle/actions/workflows/deploy.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-c0392b.svg)](LICENSE)

**在线体验：<https://lovetwer.github.io/true-coin-oracle/>**

![首屏](docs/preview.jpg)

## 玩法

- 心中默念所问之事（也可以写在页面上，只留在本地，刷新即散）。
- 按「摇卦」或空格键掷出三枚铜钱，每次落定成一爻，自下而上共六爻。
- 背为阳、字为阴：

  | 组合 | 爻 | 数 | 动 |
  | --- | --- | --- | --- |
  | 三背 | 老阳 | 九 | 阳变阴 |
  | 两背一字 | 少阴 | 八 | 静 |
  | 一背两字 | 少阳 | 七 | 静 |
  | 三字 | 老阴 | 六 | 阴变阳 |

- 六爻齐备后自动开卷：本卦给出卦辞与象外，有动爻时再给出之卦，两象之间即是转折。
- 卦成后可「再摇一卦」，或「复制卦象」把结果抄成纯文本带走。

![卦象](docs/reading.jpg)

## 特性

- **实时 3D 祭台**：程序化铜钱纹理与方孔几何、法阵、浮尘粒子、Bloom 后处理、指针视差，落币有冲击环与火星。
- **声音全部合成**：摇币、落桌、开卷都由 Web Audio 实时生成，仓库里没有一个音频文件。
- **六十四卦完整数据**：卦名、上下卦、卦辞、象外、关键词，按自下而上的六位阴阳键检索。
- **响应式**：桌面、平板、手机横竖屏分别调过版；`prefers-reduced-motion` 下自动收敛动效。
- **可降级**：WebGL 不可用时自动退成纯卦象模式，摇卦与解卦照常，不会白屏。
- **字体自托管**：Noto Serif SC、Cormorant Garamond、IBM Plex Mono，以及子集化的马善政毛笔字（只用于印记），无第三方 CDN 请求。

## 技术

Vite + 原生 ES Modules，无框架。Three.js 负责场景与后处理，GSAP 负责掷币、开卷与弹层动画。

## 本地运行

```bash
npm install
npm run dev      # http://127.0.0.1:5173/
npm run build    # 产物在 dist/，相对路径，可直接放任意静态目录
npm run preview
```

## 目录

```text
index.html               页面结构
src/main.js              交互状态、摇卦流程、开卷与弹层
src/style.css            设计系统与响应式布局
src/three/scene.js       铜钱场景、相机、光影与掷币动画
src/three/textures.js    程序化纹理（铜钱、木案、法阵、烟尘）
src/audio/audio.js       Web Audio 实时音效
src/data/hexagrams.js    六十四卦数据
public/                  图标、分享图、子集字体
scripts/                 Puppeteer 截图、布局审计与流程自测脚本
docs/                    README 配图
```

`scripts/` 下的脚本需要本机装有 Chrome，默认路径为
`C:\Program Files\Google\Chrome\Application\chrome.exe`：

```bash
node scripts/verify.mjs   # 摇满六爻 + 复制卦象 + 无 WebGL 降级，跑一遍全流程
node scripts/audit.mjs    # 五种屏幕尺寸的溢出与重叠审计
node scripts/docs.mjs     # 重新生成 README 配图
```

## 部署

推到 `main` 后由 GitHub Actions 构建并发布到 GitHub Pages，配置见
[`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)。首次使用时在仓库
**Settings → Pages → Source** 里选择 **GitHub Actions** 即可。

## 说明

本页以随机数模拟掷钱，概率与古法三钱起卦一致（老阳老阴各 1/8，少阳少阴各 3/8）。
象为参照，断在人心——仅供静心参详，不作决策依据。

## License

[MIT](LICENSE) © 2026 lovetwer
