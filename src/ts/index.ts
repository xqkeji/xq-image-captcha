// 组件库入口：对外 API 从这里导出，npm run build 产出
//   dist/index.mjs + index.cjs + index.d.ts        —— 打包器 / TS 工程 import 用
//   dist/js/xq-image-captcha.js + .min.js          —— classic <script> 直接引入用
// 组件本体在 ../captcha，演示页入口在 ../main.ts（不参与库构建）。
import { imageCaptcha } from '../captcha/index';

export * from '../captcha/index';
export { ImageCaptcha as default } from '../captcha/image-captcha';

// 供 <script> 直接引入的宿主取用，与 installGlobal() 共用同一个页面级实例。
if (typeof window !== 'undefined') {
  window.xqImageCaptcha = imageCaptcha;
}
