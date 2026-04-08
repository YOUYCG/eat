const { defineConfig } = require('@vue/cli-service')
module.exports = defineConfig({
  transpileDependencies: true,
  // 设置页面标题
  chainWebpack: config => {
    config
      .plugin('html')
      .tap(args => {
        args[0].title = '吃啥好呢 - 让灵感喂饱你';
        return args;
      })
  }
})
