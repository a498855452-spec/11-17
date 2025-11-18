// pages/checkin/checkin.js
Page({
  data: {
    rules: [],
    categories: {},
    loading: true
  },

  onLoad() {
    console.log('=== 打卡页面加载 ===');
    this.loadCheckInRules();
  },

  onShow() {
    console.log('=== 打卡页面显示 ===');
    this.loadCheckInRules();
  },

  onPullDownRefresh() {
    console.log('下拉刷新');
    this.loadCheckInRules();
    wx.stopPullDownRefresh();
  },

  loadCheckInRules() {
    const app = getApp();
    
    console.log('开始加载打卡规则...');
    this.setData({ loading: true });
    
    if (app.globalData.rulesLoaded) {
      console.log('规则已加载，数量:', app.globalData.checkInRules.length);
      this.processRules(app.globalData.checkInRules);
    } else {
      console.log('规则未加载，等待加载完成...');
      app.waitForRulesLoaded().then(() => {
        console.log('规则加载完成，数量:', app.globalData.checkInRules.length);
        this.processRules(app.globalData.checkInRules);
      }).catch(err => {
        console.error('规则加载失败:', err);
        this.setData({ loading: false });
      });
    }
  },

  processRules(allRules) {
    console.log('处理规则数据，总数:', allRules.length);
    
    if (!allRules || allRules.length === 0) {
      console.warn('规则数据为空！');
      this.setData({ 
        rules: [],
        categories: {},
        loading: false 
      });
      return;
    }
    
    // 详细记录规则信息
    console.log('所有规则:');
    allRules.forEach((rule, index) => {
      console.log(`${index + 1}. ${rule.id} - ${rule.name}`);
    });
    
    // 按分类分组
    const categories = {};
    allRules.forEach(rule => {
      const category = rule.category || '未分类';
      if (!categories[category]) {
        categories[category] = [];
      }
      categories[category].push(rule);
    });
    
    console.log('分类统计:');
    Object.keys(categories).forEach(cat => {
      console.log(`- ${cat}: ${categories[cat].length}个规则`);
    });
    
    this.setData({
      rules: allRules,
      categories: categories,
      loading: false
    });
    
    console.log('页面数据设置完成，显示规则数:', this.data.rules.length);
  },

  onRuleTap(e) {
    const rule = e.currentTarget.dataset.rule;
    console.log('点击规则:', rule.name);
    
    wx.navigateTo({
      url: `/pages/checkin-detail/checkin-detail?ruleId=${rule.id}`
    });
  },

  onReLoadRules() {
    const app = getApp();
    console.log('=== 强制重新加载规则 ===');
    
    this.setData({ loading: true });
    
    // 清空现有规则
    app.globalData.checkInRules = [];
    app.globalData.rulesLoaded = false;
    
    // 重新初始化
    setTimeout(() => {
      app.safeInitRules().then(() => {
        console.log('规则重新初始化完成');
        setTimeout(() => {
          this.loadCheckInRules();
        }, 500);
      });
    }, 300);
  }
});