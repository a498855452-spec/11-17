// pages/index/index.js
Page({
  data: {
    isLoggedIn: false,
    userInfo: null,
    hasCheckedIn: false,
    checkInRecords: []
  },

  onLoad() {
    console.log('=== index.onLoad 开始 ===');
    this.checkLoginStatus();
  },

  onShow() {
    console.log('=== index.onShow 开始 ===');
    const app = getApp();
    
    // 检查登录状态
    if (!app.globalData.isLoggedIn) {
      console.log('未登录，跳转到登录页');
      wx.redirectTo({
        url: '/pages/login/login'
      });
      return;
    }
    
    // 已登录，继续正常逻辑
    console.log('已登录，加载数据');
    this.setData({
      isLoggedIn: true,
      userInfo: app.globalData.userInfo
    });
    
    this.loadCheckInRecords();
    this.checkTodayCheckIn();
  },

  checkLoginStatus() {
    const app = getApp();
    console.log('检查登录状态:', {
      globalIsLoggedIn: app.globalData.isLoggedIn,
      globalUserInfo: app.globalData.userInfo
    });
    
    if (app.globalData.isLoggedIn && app.globalData.userInfo) {
      this.setData({
        isLoggedIn: true,
        userInfo: app.globalData.userInfo
      });
      console.log('从全局数据恢复登录状态');
    } else {
      console.log('未登录状态');
    }
  },

  // 修改：首页的微信登录方法改为跳转到登录页面
  onWechatLogin(e) {
    console.log('=== 首页微信登录流程 ===');
    console.log('登录事件:', e);
    
    // 直接跳转到登录页面，让用户在专门的登录页面完成登录
    wx.navigateTo({
      url: '/pages/login/login'
    });
  },

  onUploadAvatar() {
    console.log('=== 首页上传头像登录 ===');
    
    // 跳转到登录页面，使用上传头像登录
    wx.navigateTo({
      url: '/pages/login/login'
    });
  },

  goToCheckIn() {
    // 检查登录状态
    if (!this.data.isLoggedIn) {
      wx.showToast({
        title: '请先登录',
        icon: 'none'
      });
      return;
    }
    
    wx.navigateTo({
      url: '/pages/checkin/checkin'
    });
  },

  quickCheckIn(e) {
    const points = parseInt(e.currentTarget.dataset.points);
    this.simpleCheckIn(points, '快速打卡');
  },

  simpleCheckIn(points, reason) {
    const app = getApp();
    const userInfo = this.data.userInfo;
    
    if (!userInfo) {
      wx.showToast({
        title: '请先登录',
        icon: 'none'
      });
      return;
    }
    
    userInfo.points = (userInfo.points || 0) + points;
    userInfo.totalCheckIns = (userInfo.totalCheckIns || 0) + 1;
    
    // 更新全局数据
    app.globalData.userInfo = userInfo;
    wx.setStorageSync('userInfo', userInfo);
    
    // 记录打卡
    const now = new Date();
    const checkInRecord = {
      userId: app.globalData.userId,
      ruleId: 'quick_' + Date.now(),
      ruleName: reason,
      points: points,
      date: now.toLocaleDateString(),
      time: now.toLocaleTimeString('zh-CN', { hour12: false }),
      type: 'quick'
    };

    let records = wx.getStorageSync('checkInRecords') || [];
    records.unshift(checkInRecord);
    wx.setStorageSync('checkInRecords', records);

    this.setData({
      userInfo: userInfo
    });

    // 更新排行榜
    app.updateUserInRanking(userInfo);

    wx.showToast({
      title: `打卡成功！+${points}积分`,
      icon: 'success'
    });
  },

  onCheckIn() {
    if (!this.data.userInfo) {
      wx.showToast({
        title: '请先登录',
        icon: 'none'
      });
      return;
    }

    if (this.data.hasCheckedIn) {
      wx.showToast({
        title: '今日已打卡',
        icon: 'none'
      });
      return;
    }

    const app = getApp();
    const userInfo = this.data.userInfo;
    
    // 更新用户信息
    userInfo.points = (userInfo.points || 0) + 10;
    userInfo.checkInDays = (userInfo.checkInDays || 0) + 1;
    userInfo.totalCheckIns = (userInfo.totalCheckIns || 0) + 1;
    
    // 保存到全局数据
    app.globalData.userInfo = userInfo;
    wx.setStorageSync('userInfo', userInfo);
    
    // 记录打卡时间
    const now = new Date();
    const checkInRecord = {
      userId: app.globalData.userId,
      date: now.toLocaleDateString(),
      time: now.toLocaleTimeString('zh-CN', { hour12: false }),
      points: 10,
      ruleName: '每日打卡',
      type: 'daily'
    };

    let records = wx.getStorageSync('checkInRecords') || [];
    records.unshift(checkInRecord);
    wx.setStorageSync('checkInRecords', records);

    this.setData({
      userInfo: userInfo,
      hasCheckedIn: true,
      checkInRecords: records.filter(record => record.userId === app.globalData.userId).slice(0, 5)
    });

    // 更新排行榜
    app.updateUserInRanking(userInfo);

    wx.showToast({
      title: '打卡成功！+10积分',
      icon: 'success'
    });
  },

  checkTodayCheckIn() {
    const app = getApp();
    const userId = app.globalData.userId;
    if (!userId) return;
    
    const records = wx.getStorageSync('checkInRecords') || [];
    const today = new Date().toLocaleDateString();
    
    const userRecords = records.filter(record => record.userId === userId);
    const hasCheckedIn = userRecords.some(record => record.date === today && record.type === 'daily');
    
    this.setData({
      hasCheckedIn: hasCheckedIn,
      checkInRecords: userRecords.slice(0, 5)
    });
  },

  loadCheckInRecords() {
    const app = getApp();
    const userId = app.globalData.userId;
    if (!userId) return;
    
    const records = wx.getStorageSync('checkInRecords') || [];
    const userRecords = records.filter(record => record.userId === userId);
    this.setData({
      checkInRecords: userRecords.slice(0, 5)
    });
  },

  refreshPage() {
    console.log('刷新页面数据');
    this.checkLoginStatus();
    this.loadCheckInRecords();
    this.checkTodayCheckIn();
  },

  // 查看积分详情
  viewPointsDetail() {
    if (!this.data.isLoggedIn) {
      wx.showToast({
        title: '请先登录',
        icon: 'none'
      });
      return;
    }
    
    wx.navigateTo({
      url: '/pages/points/points'
    });
  },

  // 查看排行榜
  viewRanking() {
    wx.navigateTo({
      url: '/pages/ranking/ranking'
    });
  }
});