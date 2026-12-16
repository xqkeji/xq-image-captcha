export { ImageCaptcha } from './image-captcha';
export { DEFAULT_OPTIONS, resolveOptions } from './core/options';
export type { Copyright, Options } from './core/options';
export { FetchTransport, HttpError, type HttpMethod, type Transport } from 'xq-captcha-core';
// 手抄清单而非 `export type *`：unbuild 会把星号转出写成 d.ts 的 `export *`，
// 而运行时包只转出下面这些名字，类型与产物不一致会让宿主 import 到不存在的导出。
export type {
  CallbackMap,
  CallbackName,
  CaptchaData,
  CaptchaType,
  CheckResult,
  Theme,
} from 'xq-captcha-core';

import { ImageCaptcha } from './image-captcha';

/** 页面级默认实例。弹窗 DOM 是单例，一个页面共用它即可。 */
export const imageCaptcha = new ImageCaptcha();

declare global {
  interface Window {
    xqImageCaptcha?: ImageCaptcha;
  }
}

/** 显式挂到 window，供不用模块打包器的宿主页面直接取用。 */
export function installGlobal(instance: ImageCaptcha = imageCaptcha): ImageCaptcha {
  window.xqImageCaptcha = instance;
  return instance;
}
