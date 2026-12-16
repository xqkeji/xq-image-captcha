/**
 * 组件内部 DOM 契约。除公开的触发元素 `.xq-captcha` 外，所有类名都使用
 * `xq-captcha-*` 命名空间（与点选 / 滑动包共用同一套舞台与反馈条规则），
 * 弹窗 id 则各类型独占，避免同页两种组件抢同一个节点。
 * 复位事件 xq.form.error 由内核监听，本包不再重复声明。
 */

export const SEL = {
  /** 唯一公开的触发选择器，宿主页面按此放置触发元素。 */
  trigger: '.xq-captcha',
  /** Bootstrap 模态框根节点（含 .modal / .fade）。 */
  modal: '#xq-image-captcha-modal',
  /** 模态框内容盒，抖动动画作用在这里，避开 Bootstrap 对 dialog 的 transform。 */
  content: '.xq-image-captcha-modal .modal-content',
  /** 验证码图片画布。 */
  image: '.xq-captcha-image',
  /** 加载遮罩。 */
  loading: '.xq-captcha-loading',
  /** 提示条（Bootstrap alert-primary）。 */
  hint: '.xq-captcha-hint',
  /** 字符输入框。 */
  code: '.xq-captcha-code',
  /** 提交作答的按钮。 */
  submit: '.xq-captcha-submit',
  /** 成功 / 失败反馈条（Bootstrap alert）。 */
  msgError: '.xq-captcha-message--error',
  msgOk: '.xq-captcha-message--ok',
  /** 刷新按钮（Bootstrap btn）。 */
  refresh: '.xq-captcha-refresh',
} as const;

export const CLS = {
  /** 触发器上的呼吸点动画。 */
  triggerPulse: 'xq-captcha-pulse',
  /** 模态内容盒的失败抖动。 */
  shake: 'xq-captcha-shake',
  /** 加载失败态。 */
  loadingError: 'xq-captcha-loading-error',
  /** 隐藏工具类：loading 带 d-flex，必须用 d-none 覆盖而非 hidden 属性。 */
  hidden: 'd-none',
  /** 空作答时的输入框错误态（Bootstrap 表单校验类）。 */
  invalid: 'is-invalid',
  /** 图片可点击换一张时附加（仅 showRefresh 为真时渲染，指针才不会骗人）。 */
  imageRefresh: 'xq-captcha-image-refresh',
} as const;

/** 标记「已绑定」的 dataset 键，对应属性 data-xq-image-captcha-bound。 */
export const BOUND_ATTR = 'xqImageCaptchaBound';
