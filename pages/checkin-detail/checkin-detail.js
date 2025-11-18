// pages/checkin-detail/checkin-detail.js
Page({
  data: {
    rule: null,
    isLoggedIn: false,
    description: '',
    images: [],
    canSubmit: false,
    isLoading: true
  },

  onLoad(options) {
    const ruleId = options.ruleId;
    this.loadRule(ruleId);
    this.checkLoginStatus();
  },

  // 修改：加载规则数据，添加等待逻辑
  async loadRule(ruleId) {
    this.setData({ isLoading: true });
    
    const app = getApp();
    
    try {
      // 等待规则加载完成
      await app.waitForRulesLoaded();
      
      // 从全局数据获取规则
      let rule = app.getRuleById(ruleId);
      
      if (!rule) {
        // 如果全局数据中没有，尝试从本地存储获取
        const localRules = wx.getStorageSync('checkInRules') || [];
        rule = localRules.find(r => r.id === ruleId);
      }
      
      if (rule) {
        this.setData({
          rule: rule,
          isLoading: false
        });
        console.log('加载规则成功:', rule.name);
      } else {
        console.error('规则不存在，ruleId:', ruleId);
        this.setData({ isLoading: false });
        wx.showToast({
          title: '打卡项目不存在',
          icon: 'none'
        });
        setTimeout(() => {
          wx.navigateBack();
        }, 1500);
      }
    } catch (error) {
      console.error('加载规则失败:', error);
      this.setData({ isLoading: false });
      wx.showToast({
        title: '加载失败，请重试',
        icon: 'none'
      });
    }
  },

  // 检查登录状态
  checkLoginStatus() {
    const app = getApp();
    this.setData({
      isLoggedIn: app.globalData.isLoggedIn
    });
  },

  onDescriptionInput(e) {
    const description = e.detail.value;
    this.setData({
      description: description,
      canSubmit: this.checkCanSubmit(description, this.data.images)
    });
  },

  onChooseImage() {
    wx.chooseMedia({
      count: 3,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const images = res.tempFiles.map(file => file.tempFilePath);
        this.setData({
          images: images,
          canSubmit: this.checkCanSubmit(this.data.description, images)
        });
      }
    });
  },

  onRemoveImage(e) {
    const index = e.currentTarget.dataset.index;
    const images = this.data.images;
    images.splice(index, 1);
    this.setData({
      images: images,
      canSubmit: this.checkCanSubmit(this.data.description, images)
    });
  },

  checkCanSubmit(description, images) {
    const { rule } = this.data;
    if (!rule) return false;
    
    let canSubmit = true;
    
    if (rule.needDescription) {
      canSubmit = canSubmit && description.trim().length > 0;
    }
    
    if (rule.needImage) {
      canSubmit = canSubmit && images.length > 0;
    }
    
    return canSubmit;
  },

  // 修改：提交打卡，添加登录检查和错误处理
  onSubmit() {
    if (!this.data.isLoggedIn) {
      wx.showToast({
        title: '请先登录',
        icon: 'none'
      });
      // 跳转到登录页
      wx.redirectTo({
        url: '/pages/login/login'
      });
      return;
    }

    if (!this.data.canSubmit) {
      wx.showToast({
        title: '请填写完整信息',
        icon: 'none'
      });
      return;
    }

    const app = getApp();
    const { rule, description, images } = this.data;
    
    // 再次检查用户登录状态
    if (!app.globalData.userInfo) {
      wx.showToast({
        title: '登录已过期，请重新登录',
        icon: 'none'
      });
      wx.redirectTo({
        url: '/pages/login/login'
      });
      return;
    }
    
    try {
      // 更新用户积分
      app.updateUserPoints(rule.points, rule.name);
      
      // 记录打卡
      const now = new Date();
      const checkInRecord = {
        userId: app.globalData.userId,
        ruleId: rule.id,
        ruleName: rule.name,
        points: rule.points,
        description: description,
        images: images,
        date: now.toLocaleDateString(),
        time: now.toLocaleTimeString('zh-CN', { hour12: false }),
        timestamp: now.getTime()
      };

      let records = wx.getStorageSync('checkInRecords') || [];
      records.unshift(checkInRecord);
      wx.setStorageSync('checkInRecords', records);

      wx.showToast({
        title: `打卡成功！${rule.points > 0 ? '+' : ''}${rule.points}积分`,
        icon: 'success'
      });

      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
      
    } catch (error) {
      console.error('打卡失败:', error);
      wx.showToast({
        title: '打卡失败，请重试',
        icon: 'none'
      });
    }
  },

  // === 添加返回方法 ===
  onBack() {
    wx.navigateBack();
  }
});