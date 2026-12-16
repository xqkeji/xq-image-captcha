import { defineBuildConfig } from 'unbuild'

export default defineBuildConfig({
  entries: ['src/ts/index'],
  // Bootstrap 保持在依赖里，但 ESM/CJS 产物不内联它；宿主自行解析 bootstrap。
  // 浏览器 IIFE 产物由 esbuild 单独打包，允许内联 Modal 逻辑。
  externals: ['vite', 'bootstrap', 'bootstrap/js/dist/modal'],
  clean: true,
  declaration: true,
  // exports 里的 dist/css/*.* 由 npm run sass / min-css 在 unbuild 之后生成，
  // 而 clean: true 每轮先清空 dist，故 unbuild 的「文件缺失」检查不能当失败。
  failOnWarn: false,
  rollup: {
    emitCJS: true,
    inlineDependencies: true
  }
})
