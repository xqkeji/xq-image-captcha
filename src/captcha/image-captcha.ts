import {
  BaseCaptcha,
  CanvasAdapter,
  CanvasSurface,
  type BaseOptions,
  type CaptchaContext,
  type CaptchaData,
  type CaptchaHooks,
} from 'xq-captcha-core';
import { resolveOptions, type Options } from './core/options';
import { BOUND_ATTR, CLS, SEL } from './core/selectors';
import { CodeInput } from './image/code-input';
import { buildModal, LOADING_SPEC } from './ui/template';

const HOOKS: CaptchaHooks = {
  logPrefix: 'xq-image-captcha',
  type: 'image',
  defaultOptions: resolveOptions({}),
  shell: {
    modal: SEL.modal,
    content: SEL.content,
    shakeClass: CLS.shake,
    messages: { msgOk: SEL.msgOk, msgError: SEL.msgError },
    refresh: SEL.refresh,
    hint: SEL.hint,
    boundAttr: BOUND_ATTR,
  },
  loading: LOADING_SPEC,
  // 通过态沿用实心 btn-success（摘掉 btn-outline-primary），呼吸点类名是本包自有的。
  trigger: {
    selector: SEL.trigger,
    classes: { ripple: CLS.triggerPulse, success: 'btn-success', successSolid: true },
  },
};

/**
 * 图像类型的适配器：一张后端下发的字符图 + 一个输入框。
 * 弹窗骨架、加载遮罩、反馈条、守卫与轮次状态机全部由 core 提供，
 * 背景图的渲染仪式走 `CanvasAdapter`，答案通过 `ctx.commit()` 交回内核，本类不直接发校验请求。
 */
class ImageAdapter extends CanvasAdapter {
  private input!: CodeInput;

  override bindContext(ctx: CaptchaContext): void {
    super.bindContext(ctx);
    // core 只有一张背景画布；换图时用 visibility 收起，舞台高度才不会塌。
    this.canvas = new CanvasSurface(ctx.dom, ctx.state, { selectors: [SEL.image], hide: 'visibility' });
    this.input = new CodeInput(ctx, ctx.options as Options);
  }

  buildModal(): HTMLElement {
    return buildModal(this.ctx.options as Options);
  }

  override attach(): void {
    super.attach();
    this.input.attach();
  }

  override detach(): void {
    super.detach();
    this.input.detach();
  }

  reset(): void {
    this.input.reset();
  }

  /** 换图前：清掉本轮输入与红框，收起旧图并亮出遮罩（默认实现会漏掉画布清理）。 */
  override prepareRefresh(): void {
    this.input.reset();
    this.clearCanvas();
  }

  /**
   * 画布以 `.w-100` 铺满模态内容盒，`scale` 取决于弹窗真正定稿后的显示宽度：
   * 首绘时 Bootstrap 还没补滚动条宽度，折算基准会偏，`shown` 之后重测一次才对。
   */
  override onShown(): void {
    this.canvas.measure();
  }

  async render(data: CaptchaData): Promise<void> {
    const hint = data.hint ?? (this.ctx.options as Options).hintText;

    this.input.expect(hint, data.char_count);
    this.ctx.setHint(hint);

    const image = await this.paintBackground(data);

    if (!image) {
      // 解码在途时已换图：这一轮的图不画了，什么都不做才对。
      return;
    }

    this.markReady();
    // 图一就绪就聚焦输入框：弹窗本来就挡住了页面，省掉一次点击。
    this.input.focus();
  }

  /** 空作答返回 null，内核据此跳过提交与状态迁移。 */
  collectAnswer(): Record<string, unknown> | null {
    const code = this.input.value;

    return code === '' ? null : { code };
  }

  override markFailures(): void {
    this.input.markInvalid();
  }

  /** 本轮已输入的字符。 */
  getCode(): string {
    return this.input.value;
  }

  /**
   * 提交在途或本轮已通过时不许换图：`refresh()` 会中止本轮请求，
   * 已经打出去的正确答案会被白白丢掉，用户得重输一遍。
   */
  get locked(): boolean {
    const phase = this.ctx.phase;

    return phase === 'submitting' || phase === 'passed';
  }
}

/**
 * 图像字符验证码前端门面。
 * 公开 API 与轮次状态机由 xq-captcha-core 的 BaseCaptcha 提供。
 */
export class ImageCaptcha extends BaseCaptcha<ImageAdapter> {
  constructor(options: Partial<Options> = {}) {
    super(new ImageAdapter(), HOOKS, options);
  }

  /** 除了内核的绑定，再接上「点图片换一张」——宿主登录页沿用多年的肌肉记忆。 */
  override init(options?: Partial<BaseOptions>): this {
    super.init(options);

    if (this.options.showRefresh) {
      this.dialog.bindButton(SEL.image, () => {
        if (!this.adapter.locked) {
          this.refresh();
        }
      });
    }

    return this;
  }

  /** 本轮已输入的字符，供宿主演示与自测查看。 */
  getCode(): string {
    return this.adapter.getCode();
  }
}
