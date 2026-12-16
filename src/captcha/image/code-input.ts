import { type CaptchaContext } from 'xq-captcha-core';
import { CLS, SEL } from '../core/selectors';
import type { Options } from '../core/options';

/**
 * 图像验证码的作答输入：读值、填满即自动提交、回车 / 按钮兜底提交、空作答反馈。
 *
 * 能否作答只问内核的 `ctx.acceptsInput()`（图片就绪且轮次 ready），本类不维护输入锁；
 * 空作答由 `collectAnswer()` 返回 null 让内核直接跳过提交，这里只补一条可见提示。
 */
export class CodeInput {
  private enter: ((event: KeyboardEvent) => void) | null = null;
  private tap: (() => void) | null = null;
  private typed: (() => void) | null = null;
  private compose: ((event: Event) => void) | null = null;
  /** 本轮应填字符数，来自后端 `char_count`；0 表示后端没给，只能手动提交。 */
  private charCount = 0;
  /** 输入法合成中：此期间的 input 事件带的是候选未定的半截文本，提交必然错。 */
  private composing = false;

  constructor(
    private readonly ctx: CaptchaContext,
    private readonly options: Options,
  ) {}

  private get input(): HTMLInputElement | null {
    return this.ctx.dom.query<HTMLInputElement>(SEL.code);
  }

  /** 本轮作答内容（去首尾空白），空串表示未作答。 */
  get value(): string {
    return (this.input?.value ?? '').trim();
  }

  /**
   * 本轮提示文案、长度上限与提交方式。
   * 只有后端下发 char_count 才限长：长度口径由服务端定，前端限死会让正确答案输不进去。
   * 长度已知就填满即交并把「确定」藏掉（与点选 / 滑动包一致，它们本就没有提交按钮）；
   * 长度未知时提交时机无从判断，按钮留着作唯一出口。
   */
  expect(hint: string, length: number | undefined): void {
    const input = this.input;

    if (!input) {
      return;
    }

    input.setAttribute('aria-label', hint);

    const max = Number(length) || 0;

    this.charCount = max;
    this.composing = false;
    this.ctx.dom.query<HTMLButtonElement>(SEL.submit)?.classList.toggle(CLS.hidden, max > 0);

    if (max > 0) {
      input.maxLength = max;
    } else {
      input.removeAttribute('maxlength');
    }
  }

  attach(): void {
    const input = this.input;
    const button = this.ctx.dom.query<HTMLButtonElement>(SEL.submit);

    if (this.enter || this.tap) {
      return;
    }

    const submit = () => this.submit();

    if (input) {
      this.enter = (event) => {
        // 弹窗不是 form，回车得自己接；preventDefault 防宿主表单被隐式提交。
        if (event.key !== 'Enter') {
          return;
        }

        event.preventDefault();
        submit();
      };
      this.typed = () => {
        this.clearInvalid();

        if (!this.composing) {
          this.commitIfFull();
        }
      };
      this.compose = (event) => {
        this.composing = event.type === 'compositionstart';

        if (event.type === 'compositionend') {
          this.clearInvalid();
          this.commitIfFull();
        }
      };
      input.addEventListener('keydown', this.enter);
      input.addEventListener('input', this.typed);
      input.addEventListener('compositionstart', this.compose);
      input.addEventListener('compositionend', this.compose);
    }

    if (button) {
      this.tap = submit;
      button.addEventListener('click', this.tap);
    }
  }

  detach(): void {
    const input = this.input;
    const button = this.ctx.dom.query<HTMLButtonElement>(SEL.submit);

    if (input && this.enter) {
      input.removeEventListener('keydown', this.enter);
    }

    if (input && this.typed) {
      input.removeEventListener('input', this.typed);
    }

    if (input && this.compose) {
      input.removeEventListener('compositionstart', this.compose);
      input.removeEventListener('compositionend', this.compose);
    }

    if (button && this.tap) {
      button.removeEventListener('click', this.tap);
    }

    this.enter = null;
    this.tap = null;
    this.typed = null;
    this.compose = null;
  }

  /** 换图 / 复位：清掉本轮输入与错误态。 */
  reset(): void {
    const input = this.input;

    if (input) {
      input.value = '';
    }

    this.composing = false;
    this.clearInvalid();
  }

  /** 校验失败：红框标出输入框，本轮输入留着，便于看清自己错在哪（随后自动换图会清空）。 */
  markInvalid(): void {
    this.input?.classList.add(CLS.invalid);
  }

  /** 图片就绪后调用：弹窗已挡住页面，直接聚焦输入框省掉一次点击。 */
  focus(): void {
    this.input?.focus();
  }

  /** 空作答反馈：把提示条改成本地文案并聚焦，不打后端。 */
  private submit(): void {
    if (!this.ctx.acceptsInput()) {
      return;
    }

    const input = this.input;

    if (this.value === '') {
      this.ctx.setHint(this.options.emptyText);
      input?.classList.add(CLS.invalid);
      input?.focus();

      return;
    }

    this.ctx.commit();
  }

  /** 填满即交：提交后进 submitting，内核的 acceptsInput() 自然挡住后续输入再触发。 */
  private commitIfFull(): void {
    if (this.charCount <= 0 || this.value.length < this.charCount) {
      return;
    }

    this.submit();
  }

  private clearInvalid(): void {
    this.input?.classList.remove(CLS.invalid);
  }
}
