import {
  BASE_OPTIONS,
  createTransport as createCoreTransport,
  resolveOptions as resolveCoreOptions,
  type BaseOptions,
  type Transport,
} from 'xq-captcha-core';

/** 图像包特有配置：弹窗内的文案，全部可被宿主 init() 覆盖。 */
export interface Options extends BaseOptions {
  /** 后端未下发 hint 时的提示文案。 */
  hintText: string;
  /** 输入框占位文案。 */
  codePlaceholder: string;
  /** 提交按钮文案。 */
  submitText: string;
  /** 输入框为空就提交时的提示（此时不发请求）。 */
  emptyText: string;
}

export const DEFAULT_OPTIONS: Options = {
  ...BASE_OPTIONS,
  hintText: '请输入图中的字符',
  codePlaceholder: '请输入字符',
  submitText: '确定',
  emptyText: '请先输入验证码',
};

export function resolveOptions(overrides: Partial<Options> = {}): Options {
  return resolveCoreOptions(DEFAULT_OPTIONS, overrides);
}

export function createTransport(options: Options): Transport {
  return createCoreTransport(options);
}

export type { Copyright } from 'xq-captcha-core';
