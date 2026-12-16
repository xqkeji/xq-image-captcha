# 更新日志

本文件记录 `xq-image-captcha`（图像字符验证码）的变更，
格式遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，
版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。
状态机、传输层、响应判定、弹窗外壳等能力在依赖包 [xq-captcha-core](../xq-captcha-core/CHANGELOG.md) 里，本包只提供弹窗骨架、字符输入行为与答案载荷。

## [2.1.1] - 2026-12-16

### 变更
- 依赖锁定 `xq-captcha-core` 2.3.0，让 IIFE 产物带上新的成功态时序：判定通过后只有弹窗内的反馈条先显示「✓ 验证成功」，**触发按钮的同一句文案随弹窗关闭才落下**，不再出现按钮先变绿、弹窗还开着两秒的错位；自动关闭前的停留从写死的 2000ms 变成选项 `successHideMs`（默认 1200）。令牌写入、守卫放行与 `success` 回调仍在判定通过的瞬间，宿主自动提交不受影响。

### 修复
- pre-push 钩子里「资源包有无未推送提交」的基准改用 `git ls-remote` 取到的资源包**远端实际 `main`**：仓库缺 `origin/main` 跟踪引用时旧写法恒真放行，会把上次同步失败留下的产物提交静默跳过。断网时才退回本地引用比对，两者都取不到则中止（click / slide / core 同步改，三份钩子保持逐字同构）。

## [2.1.0] - 2026-12-16

### 新增
- 首个公开版本：图像字符验证码组件 —— Bootstrap 5.3 居中弹窗（`.modal > .modal-dialog > .modal-content` 标准三层，遮罩/焦点陷阱/ESC/滚动锁定交给 Bootstrap Modal JS）、后端下发的 `image_base64` 画布（CSS `width:100%` / `height:auto`，尺寸由 `bg_width` / `bg_height` 决定）、字符输入框与两段式令牌校验（`captchacheck` 只带 `{code, challenge_id}`，宿主表单提交另带 `token` 做二次校验）。
- **填满即自动提交**：`char_count > 0` 时输入长度凑满即调 `ctx.commit()` 并把「确定」按钮加 `.d-none`；IME 合成期间（`compositionstart`～`compositionend`）一律不判长度；`char_count` 缺省或 0 时不自动提交、按钮恢复显示；回车任何时候可提前提交。加锁与按钮显隐由每轮的 `expect()` 设置，同一实例跨轮次收到不同 `char_count` 也能对上。
- 空输入只给本地提示并让本轮作废（`collectAnswer()` 返回 `null`，内核在进入 `submitting` 前放弃），不发请求。
- 主题 `auto` 由 core 的 `ThemeController` 用 `matchMedia` 解析后写到**弹窗根节点**，同页多个验证码实例互不覆盖；弹窗根同时带共享 class `.xq-captcha-modal` 与本包私有的 `.xq-image-captcha-modal`，三个同族包可同页共存且不重复 CSS。
- `.githooks/pre-push` + `package.json` 的 `prepare`：推 `v*` 标签时自动把 `dist/{js,css}` 同步到 Composer 资源包 `xq-res-image-captcha` 并推其 `main`（只推 commit、不打标签，Packagist 版本仍等人工 tag）。与 `xq-click-captcha` / `xq-slide-captcha` 逐字同构，只差包名。
- 演示页（`npm run dev` / `npm run html`）带浏览器内 mock 后端与程序化字符图，并把答案暴露给验收脚本：`window.__xqDemo.backend.peek(window.__xqDemo.backend.latestId)`。

### 文档
- README 的接口契约章节写明真实后端口径：载荷出自 `captchadata?type=image`（`dataUrl` 必须自带 `?type=image`，core 的 GET 不追加参数）、`hint` 不含字符数而长度只在 `char_count`、`ImageVerifier` 固定 `backend_only` 故真实环境暂不发令牌（`dual` 待后端补 SuccessHandler，前端无需改动）。

### 其他
- npm 包经 `setup-npm-trusted-publish` 建立（`0.0.0-stage` / `0.0.0` 为该流程要求的占位版本，非功能版本），发布走 `v2.1.0` 标签触发的 GitHub Actions OIDC Trusted Publishing，产物带 SLSA provenance。
- 资源包 `xq-res-image-captcha` 首次同步产物随本标签完成，Packagist 侧对应人工补的 `v1.0.2`。
