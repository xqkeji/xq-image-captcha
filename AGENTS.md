# 本仓库开发规范（AI 必读）

这里是 **`xq-image-captcha` 组件包**：TypeScript + SCSS + Bootstrap 5.3 的图像字符验证码前端组件，同目录还带一个 Vite 演示页。它**不是** `xq-template` 生成的多页面原型——`src/pages/`、`src/scss/`、根目录 `vite.config.mjs`、`bootstrap-classic` / `stripCrossorigin` 插件这些都不存在，别照原型的形状改。同族参考实现：`xq-click-captcha`（点选）、`xq-slide-captcha`（滑动）。

## 1. 两条互不覆盖的构建链

| 命令 | 产物 | 说明 |
| --- | --- | --- |
| `npm run build` | `dist/` | 组件库：`index.mjs` / `index.cjs` / `index.d.ts` + `js/xq-image-captcha[.min].js` + `css/xq-image-captcha[.min].css` |
| `npm run html` | `html/` | 演示页静态产物（`npm run preview` 预览它） |
| `npm run dev` | —— | Vite 开发服务器，演示页在 http://localhost:5173/ |
| `npm run typecheck` | —— | `tsc --noEmit` |

`dist/` 是唯一发布目录（`files: ["dist"]`）。`src/public/` 由 `vite-plugin-xq-cp-dep` 在构建期从 `node_modules` 拷依赖，`dist/`、`html/` 同为生成物，都已 gitignore，**不要手改或提交**。

## 2. 目录职责（改动前先认清落在哪一层）

- `src/captcha/`：组件本体。`image-captcha.ts`（适配器 + hooks + 门面）、`core/options.ts`（本包默认选项，唯一真源）、`core/selectors.ts`（DOM 契约）、`ui/template.ts`（弹窗骨架 spec）、`image/code-input.ts`（输入框行为）、`index.ts`（公共导出 + 页面级实例 + `installGlobal`）。
- `src/ts/index.ts`：**库入口，对外 API 只从这里导出**；演示页继续直引 `src/captcha/**` 源文件，所以改组件不用先 `build` 也能在 dev 里生效。
- `src/main.ts` + `src/index.html` + `src/partials/`：演示页。`src/demo/`：浏览器内模拟后端与程序化字符图，**不进发布产物**。
- `src/styles/`：`index.scss` 是组件样式入口（`_trigger` / `_modal` / `_stage`），`demo.scss` 只管演示页布局——**别把演示样式混进 `index.scss`**。
- `src/vite.config.mjs`：演示页构建（`root=src/`、`base:'./'`、`outDir ../html/`）。新增演示页要在这里加 `rollupOptions.input` 入口。

## 3. Bootstrap 优先，不手写布局 CSS

- 布局、间距、排版、卡片、按钮、表单、提示、徽章一律**优先用 Bootstrap 5.3 class**；仅在 Bootstrap 覆盖不到时（弹窗宽度、抖动动画、反馈条绝对定位）写自定义规则，且放进 `src/styles/` 的 SCSS，用 `--bs-*` 设计令牌扩展。
- **禁止**在 HTML 或 JS 里自写 `<style>` / 内联 `style=` 实现 Bootstrap 已有的效果；不要引入 Tailwind / Bulma / React / Vue 或第三方图标库。
- 主题走 `data-bs-theme` 与 `--bs-*`，**不复制暗色令牌**；`auto` 由 core 的 `ThemeController` 在 JS 层用 `matchMedia` 解析后写到**弹窗根节点**（不写 `<html>`），保证同页多个验证码实例互不覆盖。
- Bootstrap CSS 由 `src/main.ts` `import 'bootstrap/dist/css/bootstrap.min.css'` 经 Vite 打包注入；演示页**只额外引 `bootstrap/js/dist/collapse`**（导航折叠），Modal 由组件自身从 `bootstrap/js/dist/modal` 引入——重复 `import 'bootstrap'` 会二次注册 `data-bs-dismiss` 委托监听。

## 4. 弹窗 DOM 契约

- 所有选择器与类名集中在 `src/captcha/core/selectors.ts`，改结构就改这一处，`ui/template.ts` 与组件代码都从它取。
- 内部命名空间沿用同族共享的 `xq-captcha-*`（`.xq-captcha-image` / `-hint` / `-code` / `-submit` / `-loading` / `-message` / `-refresh`），弹窗根**同时**带共享 class `.xq-captcha-modal`（吃尺寸与抖动规则）与本包私有的 `.xq-image-captcha-modal` + `#xq-image-captcha-modal`——这样三个包能同页共存且不重复 CSS。
- 弹窗结构保持 Bootstrap 标准三层：`.modal > .modal-dialog.modal-dialog-centered > .modal-content > header/body/footer`；遮罩、焦点陷阱、ESC、`body` 滚动锁定都交给 Bootstrap Modal JS，组件**不再自建遮罩**或接管 `body.style.overflow`。
- 反馈条（`.xq-captcha-message`）绝对定位浮在画布下沿并 `pointer-events: none`；点图换一张的作用区就是这张图，别把它挡住。
- 画布以 CSS `width:100%` / `height:auto` 显示，尺寸由后端 `bg_width` / `bg_height` 决定，**不要在前端写死像素**。
- 弹窗一律用 DOM API 构建、文案走 `textContent`（后端下发的 `hint` / `message` 不能当 HTML 解析），**禁止 `innerHTML` 注入后端数据**。

## 5. 能力放内核，类型包只做差异

状态机（idle/loading/ready/submitting/passed/failed/disposed）、轮次与 `challenge_id` 绑定、令牌缓存、表单守卫、传输层、响应判定、反馈条、加载遮罩、触发器文案与状态类、画布渲染仪式都在依赖包 `xq-captcha-core` 里。本包只提供**弹窗骨架 + 字符输入行为 + 答案载荷**：

- 新增交互要写进适配器（`ImageAdapter`）的钩子或 `CodeInput`，**不要改 core**，也不要在本包复制一份状态机。
- 作答完成只能调 `ctx.commit()`；本包没有直接提交请求或写令牌的通道。空输入时 `collectAnswer()` 返回 `null` 让内核在进入 `submitting` 前就放弃本轮，本地提示由 `CodeInput` 给——**不要为错误状态新增 core 分支**。
- **提交时机是 `CodeInput` 的行为约定，改动前务必保持**：`char_count > 0` 时 `input` 里填满即自动 `commit()` 并把「确定」按钮加 `.d-none` 藏掉；**IME 合成期间（`compositionstart`～`compositionend`）一律不判长度**，否则拼音输入的半截文本必然废掉一轮；`char_count` 缺省或 0 时不自动提交、按钮恢复显示。回车任何时候都可提前提交。加锁/藏按钮都由 `expect()` 每轮设置，别把它做成构建期常量——同一实例会跨轮次收到不同的 `char_count`。
- `window.xqImageCaptcha` 不是可选的：esbuild `--bundle` 产 IIFE 会丢弃顶层 export，`<script>` 用法只能靠这个全局。改名时同步改 `src/ts/index.ts` 与 README。
- `build.config.ts` 里的 `failOnWarn: false` **不要删**：`clean: true` 每轮先清空 `dist/`，而 `exports` 指向的 `dist/css/*` 要到后面的 `sass` / `min-css` 步骤才存在，unbuild 会把它当失败并以退出码 1 中断链路。
- `package.json` 的 `exports` 已开 `"./dist/*"` 子路径；新增对外文件要在 `exports` 里补一条，别靠深层相对路径绕过。
- core 若用 `file:` 链接，`xq-cp-dep` 无法对 symlink 建链（EPERM）；本地验证时把 `node_modules/xq-captcha-core` 换成真实目录拷贝。

## 6. 后端接口契约（改动前先读）

- GET `dataUrl` → `{success, type:'image', image_base64, bg_width, bg_height, char_count, hint, challenge_id}`；**正确字符绝不下发**。这是 core `unwrap()` 之后组件看到的形状——后端实际返回信封 `{code:200, data:{…}}` 且在 action 里 `unset data["success"]`，`code === 200` 时由 `unwrap()` 补出 `success: true`。`success` 非 boolean、`type` 非 `image`/`null`、`image_base64` 非 string 时 core 直接判「格式不正确」。
- POST `checkUrl` → 检验发 `{code, challenge_id}`；宿主表单提交另发 `{token}` 做二次校验。`buildCheckPayload()` 永远删除 `token`，**校验请求不能带令牌**，否则会把令牌消费掉。
- 演示页默认走 `src/demo/mock-backend.ts`（`src/main.ts` 顶部 `USE_REAL_BACKEND = false`）。后端**已有 `image` 支路**（`mvc/action/Captchadata.zep` 按 `type` 分 click/slide/image，image 载荷出自 `captcha/image/ImageDisplay::data()`），但有三条真实口径：`dataUrl` 必须自带 `?type=image`（core 的 GET 不追加参数，裸地址拿到默认的 slide 载荷）；`hint` 不含字符数，长度只在 `char_count`；`captcha/image/ImageVerifier` 固定 `backend_only`、不读 `verify_mode`，所以真实环境暂时拿不到令牌（`dual` 待后端补 SuccessHandler，前端不用改）。详见 README「接口契约」。

## 7. 运行与验收

- **`src/` 下的 HTML 不能用浏览器直接打开**：`<xq-include>` 只有经过 Vite（dev / build）才会被替换。要预览就给 `npm run dev` 的 URL 或 `html/` 产物，别传 `src/index.html`。
- 改完必须跑：`npm run typecheck` → `npm run build` → `npm run html`。
- 交互改动要在 dev 页面实测这条主链路，别只看类型通过：点触发器开弹窗 → 画布真画出图（读像素非白）→ 输入框自动聚焦且 `maxlength` 对上 `char_count` → **填满最后一位即自动提交（此时「确定」应为 `d-none`）**、IME 合成中即使凑满也不发请求 → 回车与「确定」（限长未知那轮）各能提前提交 → 空输入只给本地提示且**不发请求** → 答错抖动 + 红条 + 输入清空 + 约 1.2s 自动换图（挑战 id 变化）→ 答对拿到令牌、守卫输入框被填、`validationMessage` 清空、约 `successHideMs`（默认 1.2s）后自动关弹窗，且**触发按钮的「✓ 验证成功」与这次关闭同时落下**（弹窗还开着时按钮不该先变绿） → 宿主表单提交二次校验成功、**同一令牌再用一次必须失败** → `↻` 与点图换一张各能换图 → 主题切换只影响弹窗 → 重新初始化不产生重复弹窗节点与重复请求。
- 演示页把答案暴露给验收脚本：`window.__xqDemo.backend.peek(window.__xqDemo.backend.latestId)`，状态面板 `#demo-state`、事件日志 `#demo-log`。

## 8. 发布

- 仓库已 `git init` 并把 `origin` 指向 `https://github.com/xqkeji/xq-image-captcha.git`；`.githooks/pre-push`（推 `v*` 标签时同步产物到 Composer 资源包）与 `package.json` 的 `prepare` 脚本已按 `xq-click-captcha` 同构接好，钩子内容与 click 版逐行只差 10 处包名，入库模式 `100755`，本仓 `core.hooksPath=.githooks` 已生效。
- **同步只由「推 `v*` 标签」触发**：`git commit` 和 `git push origin main` 都不动资源包（钩子读 stdin，没有 `refs/tags/v*` 就 `exit 0`）；GitHub Actions 的 `npm-publish.yml` 里也没有任何 res 步骤——click / slide / image 三个包都是这个形状。临时跳过用 `XQ_SKIP_RES=1 git push --tags`，改位置用 `XQ_RES_DIR`。
- 资源包 `F:\docker\code\xq-res\xq-res-image-captcha` 已建好（origin 指向 GitHub、`main` 分支、工作树干净、已配 `remote.origin.fetch`，远端 `main` = `0fd843c`、已打 `v1.0.2`）。钩子的五道门（`.git` 存在 / origin 名字对得上 / 工作树干净 / 无未推提交 / 在 main）全绿，实测跑通过：重新构建 → 拷 `dist/js` + `dist/css` → commit `chore: sync xq-image-captcha <tag> 产物` → 推 origin，blob 与 `dist/` 逐字节一致。
- **「有没有未推提交」以 `git ls-remote` 取到的资源包远端 `main` 为基准**，不是本地 `origin/main` 引用（`commit 8d8d6d0`，click / slide 同步改）：缺引用时旧写法会恒真放行，真实踩过一次——同步 commit 已生成但 res push 失败，下一次推标签时产物已一致、钩子早退 `exit 0`，那个 commit 差点永远留在本地。断网时才退回本地引用比对，两者都取不到就中止。
- res 产物已随 `v2.1.0` 同步过一次：`main` = `0fd843c`（`chore: sync xq-image-captcha v2.1.0 产物`），`src/js` + `src/css` 的 banner 已是 `xq-image-captcha v2.1.0`，不再是初始化时那份 `v0.1.0`。**Packagist 出新版仍要人工给 res 打 tag**（钩子按设计只推 commit），这次已手工补 `v1.0.2` → `0fd843c` 并推上远端；`packagist.org` 与 composer 实际查询的 `repo.packagist.org` 两个 `p2` 端点现在都返 200（早先只有前者有索引、后者 404，属于镜像追及时的正常延迟，`composer require` 报找不到包先等一会儿再判）。
- `git add` 这个钩子要带 `--chmod=+x`（本机 `core.filemode=false`，否则入库成 100644，钩子在 CI/别人机器上不执行）。
- npm 包已建（`0.0.0-stage` / `0.0.0` 是 `setup-npm-trusted-publish` 的占位版本），GitHub Trusted Publisher 在 2026-12-16 注册并已跑成功一次 `v2.1.0` 发布——OIDC 链路验证通过，先前那条「没发过一次配置会在 2026-12-18 过期」的风险不再存在。`private` 已删、版本定为 `2.1.0`（与 click 2.1.6 / slide 2.1.5 同代）。**AI 不要自行改版本号、打标签或推送**；发布前由人工放行。
- `v2.1.0` 已发布：GitHub 远端 `main` = `2d84386` + 标签 `v2.1.0`，Actions 跑完后 npm `latest` = `2.1.0`，带 SLSA provenance 与 `gitHead`（占位版本没有）；发布产物由 CI 从标签提交构建，本地 `dist/` 不入库也不影响。本机到 github.com 的 443 时通时断，`ls-remote` / `push` 失败就**重试**（曾连续 4 次 reset/timeout 才推上标签）而不是改判成仓库不存在；`npm view` 读的是会滞后约 2 分钟的 CDN 边缘，核对发布结果直接查 `https://registry.npmjs.org/<pkg>`。
- 每次发版在 `CHANGELOG.md` 顶部补一条（还没发布的改动记在 `## [未发布]` 里，发版时改成版本号），条目内容取自该 tag 的 annotated message；README 的「更新日志」章节指向它。同族四个仓（core / click / slide / image）都有同一份，改产物行为时别忘了同步写。
- 定版本号前先查本地 tag、远端 tag 和 npm 上已存在的版本。
- 许可是双许可（AGPL-3.0-only **或** xqkeji 商业许可），`package.json` 的 `license` 字段与 `LICENSE` 文件要保持一致，别单方面改成纯 AGPL。
