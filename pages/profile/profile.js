// pages/profile/profile.js
Page({
  data: {
    userInfo: null,
    currentStreak: 0
  },

  onLoad() {
    this.loadUserInfo();
    this.calculateCurrentStreak();
  },

  onShow() {
    this.loadUserInfo();
  },

  loadUserInfo() {
    const app = getApp();
    if (app.globalData.userInfo) {
      this.setData({
        userInfo: app.globalData.userInfo
      });
    } else {
      // 如果没有登录信息，跳转到首页
      wx.redirectTo({
        url: '/pages/index/index'
      });
    }
  },

  calculateCurrentStreak() {
    // 模拟计算连续打卡天数
    const records = wx.getStorageSync('checkInRecords') || [];
    let streak = 0;
    let currentDate = new Date();
    
    // 简单的连续打卡计算逻辑
    for (let i = 0; i < 7; i++) {
      const checkDate = new Date(currentDate);
      checkDate.setDate(checkDate.getDate() - i);
      const dateStr = checkDate.toLocaleDateString();
      
      if (records.some(record => record.date === dateStr)) {
        streak++;
      } else {
        break;
      }
    }
    
    this.setData({
      currentStreak: streak
    });
  },

  onChangeAvatar() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const tempFilePath = res.tempFiles[0].tempFilePath;
        const app = getApp();
        const userInfo = { ...this.data.userInfo, avatarUrl: tempFilePath };
        
        app.globalData.userInfo = userInfo;
        wx.setStorageSync('userInfo', userInfo);
        
        this.setData({
          userInfo: userInfo
        });
        
        wx.showToast({
          title: '头像更新成功',
          icon: 'success'
        });
      }
    });
  },

  onEditProfile() {
    wx.showModal({
      title: '编辑资料',
      content: '此功能正在开发中',
      showCancel: false
    });
  },

  onCheckRecords() {
    wx.showModal({
      title: '打卡记录',
      content: '可以查看详细的打卡历史记录',
      showCancel: false
    });
  },

  onViewRanking() {
    wx.switchTab({
      url: '/pages/ranking/ranking'
    });
  },

  onSettings() {
    wx.showModal({
      title: '设置',
      content: '设置功能正在开发中',
      showCancel: false
    });
  },

  onLogout() {
    wx.showModal({
      title: '确认退出',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          // 清除登录状态
          const app = getApp();
          app.globalData.isLoggedIn = false;
          app.globalData.userInfo = null;
          app.globalData.userId = null;
          
          wx.removeStorageSync('userInfo');
          wx.removeStorageSync('token');
          
          // 跳转到首页
          wx.switchTab({
            url: '/pages/index/index'
          });
        }
      }
    });
  }
});