# 王婧的专属圣诞奇遇 🎄

一个为 **王婧** 定制的手机端圣诞互动小站。纯静态 HTML / CSS / JavaScript，无前端框架、无外部 CDN，第一次打开后还能离线使用。

- **在线网址**：https://zyl0723.github.io/wangjing-christmas/
- **项目目录**：`E:\Projects\ChristmasGift-WangJing`
- **发布目录**：`docs/`（GitHub Pages）
- **开发目录**：`site/`（与 `docs/` 内容一致）

## 四个互动场景

1. **圣诞开场**：写着“致王婧收”的礼盒与金色火漆印，轻点拆开礼物。
2. **心愿水晶球**：摇一摇水晶球，随机抽取一句给王婧的圣诞祝福，共 8 条不重复小笺。
3. **圣诞来信**：点火漆印拆开信封，里面是写给王婧的圣诞卡。
4. **专属圣诞树**：
   - 树上挂着 **5 排共 15 只**从用户提供图片中自行抠出的“奶娃”；
   - 5 排共 15 只奶娃、树顶星星都可以点击，会有摆动、彩纸和专属小祝福；
   - 点击“点亮王婧的圣诞树”，彩灯逐颗亮起；
   - “再下一场雪”会有额外飘雪；
   - “收下祝福”弹出最终祝福卡，并支持系统分享 / 复制链接。

## 视觉与移动端

- 手机优先设计，适配 `390×844`、`360×640` 及桌面 `1440×900` 等尺寸。
- 深松绿夜色、暖金色标题、酒红礼盒和奶油色圣诞卡。
- Canvas 飘雪、前景彩纸粒子、CSS 摇摆动画。
- Web Audio 合成的八音盒版《Jingle Bells》，无外部音频文件；右上角可开关。
- 支持 `prefers-reduced-motion`、键盘操作、ARIA 标签与弹窗焦点管理。
- 加入 Web App Manifest 与 Service Worker，可添加到手机主屏幕并离线打开。

## 奶娃抠图

原始图片位于 `source-assets/naiwa-original.jpg`（仅保留在 E 盘本地，不提交公开仓库）。

处理流程：

1. 用 `rembg` 的 `u2netp` 模型去掉白色背景；
2. 使用 alpha matting 细化头发、手指、脚趾与轮廓边缘；
3. 保留最大连通主体，清理孤立噪点；
4. 裁切为 `461×900` 透明 WebP（约 42 KB）与透明 PNG 备用；
5. 在深绿、奶油色、棋盘格三种底色上做边缘 QA，结果见 `previews/naiwa-cutout-qa.jpg`。

可复现脚本：`scripts/cutout.py`。

## 目录说明

```text
E:\Projects\ChristmasGift-WangJing
├─ site\                  # 静态站源码
│  ├─ index.html
│  ├─ styles.css
│  ├─ app.js
│  ├─ sw.js
│  ├─ manifest.webmanifest
│  └─ assets\             # 奶娃透明图、图标、favicon
├─ docs\                  # GitHub Pages 实际发布目录（由 site 同步）
├─ source-assets\         # 用户提供的原图（本地）
├─ working\               # 抠图全尺寸文件、模型、Python/Node 依赖、测试缓存（本地）
├─ previews\              # 各尺寸与交互状态的 QA 截图（本地）
├─ scripts\               # 抠图、图标生成、Playwright QA 脚本（本地）
└─ README.md
```

## 本地预览

直接双击 `site\index.html` 即可体验核心内容；若需测试 PWA / 离线缓存，请在项目根目录执行：

```powershell
python -m http.server 4173 --bind 127.0.0.1 --directory site
```

然后打开 `http://127.0.0.1:4173/`。

## 修改与重新发布

- 修改文案：`site/index.html`（圣诞卡与最终祝福）或 `site/app.js`（水晶球祝福与奶娃小笺）。
- 修改颜色与排版：`site/styles.css` 顶部的 CSS 变量与对应场景区块。
- 修改完后，把 `site/` 内容同步到 `docs/`，提交并推送到 `main` 分支即可自动更新 GitHub Pages。
- 若修改了 CSS / JS / 图片，请同时提升 `site/sw.js` 与 `docs/sw.js` 里的 `CACHE_NAME` 版本号。

## 已完成的检查

- `390×844` 手机、`360×640` 小屏手机、`1440×900` 桌面逐屏截图检查；
- 完整点击链路：开场 → 水晶球 → 圣诞卡 → 圣诞树 → 点亮 → 收下祝福；
- 水晶球连续 4 次祝福不重复；
- 点奶娃、点星星、再下一场雪、信封重封、音乐开关、Esc 关闭弹窗；
- `file://` 直接打开验证；
- Service Worker 安装后断网刷新验证；
- 浏览器控制台零报错、零资源加载失败、无横向溢出。

---

愿王婧的每一个冬天，都有光、有惊喜，也有好心情。✦

