import lazyload from './lazyload';

export default {
  install(app) {
    // 注册v-lazy指令
    app.directive('lazy', lazyload);
  }
};