// pages/login/login.js
Page({
  data: {
    userInfo: null,
    isLoginLoading: false
  },

  onLoad() {
    console.log('登录页面加载');
    this.checkAppMethods();
  },

  // 检查 app 方法是否存在
  checkAppMethods() {
    const app = getApp();
    console.log('检查 app 方法:');
    console.log('wechatLogin:', typeof app.wechatLogin);
    console.log('uploadLogin:', typeof app.uploadLogin);
    console.log('全局数据:', app.globalData);
  },

  // 微信登录 - 加强版
  onWechatLogin() {
    const app = getApp();
    
    if (this.data.isLoginLoading) {
      return;
    }
    
    this.setData({ isLoginLoading: true });
    
    console.log('开始微信登录流程...');
    console.log('app.wechatLogin 类型:', typeof app.wechatLogin);
    
    // 方法不存在时的备用方案
    if (typeof app.wechatLogin !== 'function') {
      console.error('wechatLogin 方法不存在，使用备用登录方案');
      this.fallbackLogin();
      return;
    }
    
    // 先获取用户信息
    wx.getUserProfile({
      desc: '用于完善用户资料',
      success: (res) => {
        console.log('获取用户信息成功:', res.userInfo);
        
        // 调用 app 的登录方法
        app.wechatLogin(null, res.userInfo)
          .then(userData => {
            console.log('登录成功:', userData);
            this.setData({ isLoginLoading: false });
            
            wx.showToast({
              title: '登录成功',
              icon: 'success',
              duration: 1500
            });
            
            setTimeout(() => {
              wx.switchTab({
                url: '/pages/index/index'
              });
            }, 1500);
          })
          .catch(error => {
            console.error('登录失败:', error);
            this.setData({ isLoginLoading: false });
            wx.showToast({
              title: '登录失败: ' + (error.message || '未知错误'),
              icon: 'none',
              duration: 3000
            });
          });
      },
      fail: (err) => {
        console.error('获取用户信息失败:', err);
        this.setData({ isLoginLoading: false });
        wx.showToast({
          title: '获取用户信息失败',
          icon: 'none'
        });
      }
    });
  },

  // 备用登录方案
  fallbackLogin() {
    console.log('使用备用登录方案');
    
    const userInfo = {
      nickName: '微信用户',
      avatarUrl: '/images/default-avatar.png'
    };
    
    // 直接调用云函数
    wx.cloud.callFunction({
      name: 'login',
      data: {
        userInfo: userInfo
      },
      success: (res) => {
        console.log('备用登录成功:', res);
        
        if (res.result && res.result.success) {
          const userData = res.result.data;
          const app = getApp();
          
          // 手动更新全局数据
          app.globalData.userInfo = userData;
          app.globalData.isLoggedIn = true;
          app.globalData.userId = userData._id;
          app.globalData.openid = userData._openid;
          
          // 保存到本地存储
          wx.setStorageSync('userInfo', userData);
          wx.setStorageSync('openid', userData._openid);
          wx.setStorageSync('userId', userData._id);
          
          this.setData({ isLoginLoading: false });
          
          wx.showToast({
            title: '登录成功',
            icon: 'success'
          });
          
          setTimeout(() => {
            wx.switchTab({
              url: '/pages/index/index'
            });
          }, 1500);
        } else {
          throw new Error(res.result.error || '登录失败');
        }
      },
      fail: (err) => {
        console.error('备用登录失败:', err);
        this.setData({ isLoginLoading: false });
        wx.showToast({
          title: '登录失败',
          icon: 'none'
        });
      }
    });
  },

  // 快速体验登录
  onQuickLogin() {
    const app = getApp();
    
    if (this.data.isLoginLoading) {
      return;
    }
    
    this.setData({ isLoginLoading: true });
    
    const userInfo = {
      nickName: '体验用户',
      avatarUrl: '/images/default-avatar.png'
    };
    
    // 优先使用 app 方法
    if (typeof app.wechatLogin === 'function') {
      app.wechatLogin(null, userInfo)
        .then(userData => {
          this.handleLoginSuccess(userData);
        })
        .catch(error => {
          this.fallbackLogin();
        });
    } else {
      this.fallbackLogin();
    }
  },

  handleLoginSuccess(userData) {
    console.log('登录成功:', userData);
    this.setData({ isLoginLoading: false });
    
    wx.showToast({
      title: '登录成功',
      icon: 'success'
    });
    
    setTimeout(() => {
      wx.switchTab({
        url: '/pages/index/index'
      });
    }, 1500);
  }
});