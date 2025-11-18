// app.js
const cloudRulesManager = require('./utils/cloudRulesManager');

App({
  onLaunch() {
    console.log('=== 小程序启动 ===');
    // 初始化云开发
    this.initCloud();
    this.checkLoginStatus();
    this.initDefaultData();
    // 使用安全的规则初始化方法
    this.safeInitRules();
  },

  initCloud() {
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力');
    } else {
      wx.cloud.init({
        env: 'cloud1-8grtajbk573247bd', 
        traceUser: true,
      });
      console.log('云开发初始化成功');
    }
  },

  globalData: {
    userInfo: null,
    isLoggedIn: false,
    userId: null,
    checkInRules: [],
    systemInfo: null,
    openid: null,
    rulesLoaded: false
  },

  // === 检查登录状态方法 ===
  checkLoginStatus() {
    const userInfo = wx.getStorageSync('userInfo');
    
    console.log('检查登录状态:', {
      hasUserInfo: !!userInfo,
      userInfo: userInfo
    });
    
    if (userInfo && userInfo._id) {
      this.globalData.isLoggedIn = true;
      this.globalData.userInfo = userInfo;
      this.globalData.userId = userInfo._id;
      this.globalData.openid = userInfo._openid;
      console.log('从本地存储恢复登录状态，userId:', this.globalData.userId, '积分:', userInfo.points);
      
      // 检查是否需要从云端刷新数据
      this.refreshUserDataFromCloud().then(latestData => {
        if (latestData && latestData.points !== userInfo.points) {
          console.log('检测到积分不一致，更新本地数据');
          this.globalData.userInfo = latestData;
          wx.setStorageSync('userInfo', latestData);
        }
      });
      
      return true;
    } else {
      this.globalData.isLoggedIn = false;
      this.globalData.userInfo = null;
      this.globalData.userId = null;
      this.globalData.openid = null;
      console.log('未找到登录状态，需要重新登录');
      return false;
    }
  },

  // === 初始化默认数据 ===
  initDefaultData() {
    this.getSystemInfo();
    
    if (!wx.getStorageSync('checkInRecords')) {
      wx.setStorageSync('checkInRecords', []);
    }
    
    if (!wx.getStorageSync('dailyCheckIns')) {
      wx.setStorageSync('dailyCheckIns', {});
    }
    
    if (!wx.getStorageSync('rankingData')) {
      wx.setStorageSync('rankingData', []);
    }
  },

  // === 获取系统信息 ===
  getSystemInfo() {
    if (!this.globalData.systemInfo) {
      this.globalData.systemInfo = wx.getSystemInfoSync();
    }
    return this.globalData.systemInfo;
  },

  // 在 app.js 中修改 safeInitRules 方法
async safeInitRules() {
  try {
    console.log('=== 开始安全初始化规则 ===');
    
    // 先设置默认规则，确保有数据可用
    this.globalData.checkInRules = this.getDefaultRules();
    this.globalData.rulesLoaded = true;
    console.log('默认规则设置完成，数量:', this.globalData.checkInRules.length);
    
    // 然后异步尝试加载云端规则（但不会覆盖默认规则）
    setTimeout(async () => {
      try {
        console.log('开始异步加载云端规则...');
        const success = await cloudRulesManager.initRules();
        if (success) {
          const cloudRules = cloudRulesManager.getRules();
          console.log('云端规则管理器返回数量:', cloudRules.length);
          
          // 重要修改：只有当云端规则数量足够时才更新
          if (cloudRules && cloudRules.length >= this.globalData.checkInRules.length) {
            this.globalData.checkInRules = cloudRules;
            console.log('使用云端规则，数量:', this.globalData.checkInRules.length);
          } else {
            console.log(`云端规则数量(${cloudRules.length})不足，继续使用默认规则(${this.globalData.checkInRules.length})`);
          }
        }
      } catch (error) {
        console.log('云端规则加载失败，继续使用默认规则:', error);
      }
    }, 1000);
    
  } catch (error) {
    console.error('规则初始化异常:', error);
    // 确保无论如何都有规则数据
    this.globalData.checkInRules = this.getDefaultRules();
    this.globalData.rulesLoaded = true;
    console.log('异常处理：使用默认规则，数量:', this.globalData.checkInRules.length);
  }
},

  // === 微信登录方法 ===
  wechatLogin(code, userInfo) {
    return new Promise((resolve, reject) => {
      console.log('=== 开始云开发登录 ===');
      console.log('用户信息:', userInfo);
      
      // 调用云函数
      wx.cloud.callFunction({
        name: 'login',
        data: {
          userInfo: userInfo,
          code: code
        },
        success: (res) => {
          console.log('云函数 login 调用成功:', res);
          
          if (res.result && res.result.success) {
            const userData = res.result.data;
            
            // 更新全局数据
            this.globalData.userInfo = userData;
            this.globalData.isLoggedIn = true;
            this.globalData.userId = userData._id;
            this.globalData.openid = userData._openid;
            
            // 保存到本地存储（用于离线访问）
            wx.setStorageSync('userInfo', userData);
            wx.setStorageSync('openid', userData._openid);
            wx.setStorageSync('userId', userData._id);
            
            console.log('云开发登录成功，用户积分:', userData.points);
            resolve(userData);
          } else {
            console.error('云函数返回失败:', res.result);
            reject(new Error(res.result.error || '登录失败'));
          }
        },
        fail: (err) => {
          console.error('云函数调用失败:', err);
          reject(err);
        }
      });
    });
  },

  // === 上传头像登录方法 ===
  uploadLogin(userInfo) {
    return new Promise((resolve, reject) => {
      try {
        console.log('开始上传头像登录流程...');
        
        // 使用云开发登录
        wx.cloud.callFunction({
          name: 'login',
          data: {
            userInfo: userInfo
          },
          success: (res) => {
            if (res.result && res.result.success) {
              const userData = res.result.data;
              
              this.globalData.userInfo = userData;
              this.globalData.isLoggedIn = true;
              this.globalData.userId = userData._id;
              this.globalData.openid = userData._openid;
              
              wx.setStorageSync('userInfo', userData);
              wx.setStorageSync('openid', userData._openid);
              wx.setStorageSync('userId', userData._id);
              
              console.log('上传头像登录成功，用户积分:', userData.points);
              resolve(userData);
            } else {
              reject(new Error(res.result.error || '登录失败'));
            }
          },
          fail: (err) => {
            reject(err);
          }
        });
        
      } catch (error) {
        console.error('上传头像登录过程中出错:', error);
        reject(error);
      }
    });
  },

  // === 从云端获取最新用户数据 ===
  async refreshUserDataFromCloud() {
    if (!this.globalData.userId) {
      console.log('用户未登录，无法刷新数据');
      return null;
    }
    
    try {
      const result = await wx.cloud.callFunction({
        name: 'getUser',
        data: {
          userId: this.globalData.userId
        }
      });
      
      if (result.result && result.result.success) {
        const latestUserData = result.result.data;
        
        // 更新全局数据和本地存储
        this.globalData.userInfo = latestUserData;
        wx.setStorageSync('userInfo', latestUserData);
        
        console.log('用户数据从云端刷新成功，积分:', latestUserData.points);
        return latestUserData;
      } else {
        console.error('获取用户数据失败:', result.result);
        return null;
      }
    } catch (error) {
      console.error('刷新用户数据失败:', error);
      return null;
    }
  },

  // === 增强云端更新方法 ===
  updateUserToCloud(userData) {
    return new Promise((resolve, reject) => {
      if (!userData || !userData._id) {
        console.error('用户数据不完整，无法同步到云端');
        resolve({ success: false, error: '用户数据不完整' });
        return;
      }
      
      // 确保数据完整性，但不包含 _id
      const updateData = {
        _id: userData._id, // 这个只用于查询，不会在更新数据中
        nickName: userData.nickName || '',
        avatarUrl: userData.avatarUrl || '',
        points: userData.points || 0,
        totalCheckIns: userData.totalCheckIns || 0,
        checkInDays: userData.checkInDays || 0,
        level: userData.level || 1,
        recentPoints: userData.recentPoints || [],
        lastUpdate: new Date()
      };
      
      wx.cloud.callFunction({
        name: 'updateUser',
        data: {
          userData: updateData
        },
        success: (res) => {
          if (res.result && res.result.success) {
            console.log('用户数据同步到云端成功，积分:', updateData.points);
            resolve(res.result);
          } else {
            console.error('云函数返回失败:', res.result);
            resolve({ success: false, error: res.result.error });
          }
        },
        fail: (err) => {
          console.error('同步用户数据失败:', err);
          // 这里不reject，因为可能是网络问题，数据会在下次同步
          resolve({ success: false, error: err });
        }
      });
    });
  },

  // === 更新用户积分方法 ===
  updateUserPoints(points, reason = '') {
    const userInfo = this.globalData.userInfo;
    if (!userInfo) {
      console.error('用户未登录，无法更新积分');
      return null;
    }

    // 更新本地数据
    const oldPoints = userInfo.points || 0;
    userInfo.points = oldPoints + points;
    userInfo.totalCheckIns = (userInfo.totalCheckIns || 0) + 1;
    
    // 记录最近积分变化
    if (!userInfo.recentPoints) {
      userInfo.recentPoints = [];
    }
    
    userInfo.recentPoints.unshift({
      points: points,
      reason: reason,
      time: new Date().toLocaleTimeString('zh-CN', { hour12: false }),
      timestamp: Date.now()
    });
    
    // 只保留最近10条记录
    if (userInfo.recentPoints.length > 10) {
      userInfo.recentPoints = userInfo.recentPoints.slice(0, 10);
    }
    
    // 更新等级
    userInfo.level = this.calculateUserLevel(userInfo.points);
    
    this.globalData.userInfo = userInfo;
    
    // 立即保存到本地存储
    wx.setStorageSync('userInfo', userInfo);
    
    console.log(`积分更新: ${oldPoints} -> ${userInfo.points} (${points > 0 ? '+' : ''}${points})`);
    
    // 同步到云端（等待完成）
    this.updateUserToCloud(userInfo).then(result => {
      if (result.success) {
        console.log('积分同步到云端成功');
      } else {
        console.error('积分同步到云端失败:', result.error);
        // 失败时记录到本地，下次重试
        this.recordPendingSync(userInfo);
      }
    }).catch(err => {
      console.error('积分同步异常:', err);
      this.recordPendingSync(userInfo);
    });
    
    return userInfo;
  },

  // === 记录待同步的数据 ===
  recordPendingSync(userData) {
    let pendingSyncs = wx.getStorageSync('pendingUserSyncs') || [];
    pendingSyncs.push({
      userData: userData,
      timestamp: Date.now()
    });
    
    // 只保留最近5次待同步记录
    if (pendingSyncs.length > 5) {
      pendingSyncs = pendingSyncs.slice(-5);
    }
    
    wx.setStorageSync('pendingUserSyncs', pendingSyncs);
    console.log('记录待同步的用户数据');
  },

  getDefaultRules() {
  console.log('=== 获取默认规则 ===');
  const rules = [
    // === 负分规则 ===
    {
      id: 'penalty_1',
      name: '迟到早退漏打卡',
      points: -50,
      type: 'penalty',
      category: '考勤',
      description: '迟到早退漏打卡/次',
      dailyLimit: null,
      needImage: false,
      needDescription: true
    },

    // === 正分规则 - 10分档 ===
    {
      id: 'bonus_1',
      name: '部门内部分享',
      points: 10,
      type: 'bonus',
      category: '学习分享',
      description: '部门内部分享一段视频/文字/资料+30字数感悟（每日2次封顶）',
      dailyLimit: 2,
      needImage: false,
      needDescription: true
    },
    {
      id: 'bonus_2',
      name: '周积分第三名',
      points: 10,
      type: 'bonus',
      category: '排行榜',
      description: '周积分排行榜第三名',
      dailyLimit: 1,
      needImage: false,
      needDescription: false
    },
    {
      id: 'bonus_3',
      name: '节能关电',
      points: 10,
      type: 'bonus',
      category: '环境维护',
      description: '关灯、关空调、关窗',
      dailyLimit: null,
      needImage: true,
      needDescription: false
    },
    {
      id: 'bonus_4',
      name: '维护公共设备',
      points: 10,
      type: 'bonus',
      category: '环境维护',
      description: '帮助维护冰箱/微波炉整洁',
      dailyLimit: null,
      needImage: true,
      needDescription: false
    },
    {
      id: 'bonus_5',
      name: '换桶装水',
      points: 10,
      type: 'bonus',
      category: '环境维护',
      description: '换桶装水',
      dailyLimit: null,
      needImage: true,
      needDescription: false
    },
    {
      id: 'bonus_6',
      name: '搬东西',
      points: 10,
      type: 'bonus',
      category: '团队协作',
      description: '搬东西',
      dailyLimit: null,
      needImage: true,
      needDescription: false
    },
    {
      id: 'bonus_7',
      name: '整理茶水间',
      points: 10,
      type: 'bonus',
      category: '环境维护',
      description: '帮助公司人事行政收拾茶水间/门口快餐袋',
      dailyLimit: null,
      needImage: true,
      needDescription: false
    },

    // === 正分规则 - 20分档 ===
    {
      id: 'bonus_8',
      name: '微信朋友圈分享',
      points: 20,
      type: 'bonus',
      category: '社交媒体',
      description: '个人微信朋友圈分享公司各类活动（15字数以上+三张图片/视频），出现公司相关关键词',
      dailyLimit: null,
      needImage: true,
      needDescription: true
    },
    {
      id: 'bonus_9',
      name: '小红书分享',
      points: 20,
      type: 'bonus',
      category: '社交媒体',
      description: '个人小红书分享公司各类活动（15字数以上+三张图片/视频）出现公司相关关键词',
      dailyLimit: null,
      needImage: true,
      needDescription: true
    },
    {
      id: 'bonus_10',
      name: '抖音分享',
      points: 20,
      type: 'bonus',
      category: '社交媒体',
      description: '个人抖音分享公司各类活动（15字数以上+三张图片/视频）出现公司相关关键词',
      dailyLimit: null,
      needImage: true,
      needDescription: true
    },
    {
      id: 'bonus_11',
      name: '微信视频号分享',
      points: 20,
      type: 'bonus',
      category: '社交媒体',
      description: '个人微信视频号公司各类活动（15字数以上+三张图片/视频）出现公司相关关键词',
      dailyLimit: null,
      needImage: true,
      needDescription: true
    },
    {
      id: 'bonus_12',
      name: '协助公司活动',
      points: 20,
      type: 'bonus',
      category: '团队协作',
      description: '对公司安排的各项活动主动积极的协助',
      dailyLimit: null,
      needImage: true,
      needDescription: true
    },
    {
      id: 'bonus_13',
      name: '周积分第二名',
      points: 20,
      type: 'bonus',
      category: '排行榜',
      description: '周积分排行榜第二名',
      dailyLimit: 1,
      needImage: false,
      needDescription: false
    },
    {
      id: 'bonus_14',
      name: '个人周全勤',
      points: 20,
      type: 'bonus',
      category: '考勤',
      description: '个人周全勤（人事操作）',
      dailyLimit: 1,
      needImage: false,
      needDescription: false
    },

    // === 正分规则 - 30分档 ===
    {
      id: 'bonus_15',
      name: '推荐书籍分享',
      points: 30,
      type: 'bonus',
      category: '学习分享',
      description: '主动推荐一本书并分享其FTA读书心得',
      dailyLimit: null,
      needImage: true,
      needDescription: true
    },
    {
      id: 'bonus_16',
      name: '分享技巧被采纳',
      points: 30,
      type: 'bonus',
      category: '技能分享',
      description: '分享优秀脚本、剪辑技巧和剪辑工具并且被采纳使用',
      dailyLimit: null,
      needImage: true,
      needDescription: true
    },
    {
      id: 'bonus_17',
      name: '活动拍摄剪辑',
      points: 30,
      type: 'bonus',
      category: '创作贡献',
      description: '主动帮公司大小活动进行拍摄剪辑出短视频',
      dailyLimit: null,
      needImage: true,
      needDescription: true
    },
    {
      id: 'bonus_18',
      name: '仓库拿样',
      points: 30,
      type: 'bonus',
      category: '工作协助',
      description: '主动去仓库拿样',
      dailyLimit: null,
      needImage: true,
      needDescription: false
    },
    {
      id: 'bonus_19',
      name: '运动打卡',
      points: 30,
      type: 'bonus',
      category: '健康生活',
      description: '运动打卡30分钟以上（每日1次上限）',
      dailyLimit: 1,
      needImage: true,
      needDescription: true
    },
    {
      id: 'bonus_20',
      name: '周积分第一名',
      points: 30,
      type: 'bonus',
      category: '排行榜',
      description: '周积分排行榜第一名',
      dailyLimit: 1,
      needImage: false,
      needDescription: false
    },
    {
      id: 'bonus_21',
      name: '提出建设性建议',
      points: 30,
      type: 'bonus',
      category: '创新建议',
      description: '给公司提出建设性好建议',
      dailyLimit: null,
      needImage: false,
      needDescription: true
    },

    // === 正分规则 - 50分档 ===
    {
      id: 'bonus_22',
      name: '活动出镜',
      points: 50,
      type: 'bonus',
      category: '团队协作',
      description: '积极参与公司各项拍摄活动的出镜',
      dailyLimit: null,
      needImage: true,
      needDescription: false
    },
    {
      id: 'bonus_23',
      name: '会议室经验分享',
      points: 50,
      type: 'bonus',
      category: '学习分享',
      description: '会议室分享10分钟以上有结果的经验',
      dailyLimit: null,
      needImage: true,
      needDescription: true
    },
    {
      id: 'bonus_24',
      name: '个人月全勤',
      points: 50,
      type: 'bonus',
      category: '考勤',
      description: '个人月全勤（人事操作）',
      dailyLimit: 1,
      needImage: false,
      needDescription: false
    },
    {
      id: 'bonus_25',
      name: '会议积分币最高',
      points: 50,
      type: 'bonus',
      category: '会议表现',
      description: '会议上得积分币最高分者',
      dailyLimit: null,
      needImage: false,
      needDescription: false
    },
    {
      id: 'bonus_26',
      name: '活动会议主持',
      points: 50,
      type: 'bonus',
      category: '领导能力',
      description: '公司大小活动/会议主持',
      dailyLimit: null,
      needImage: true,
      needDescription: false
    },

    // === 正分规则 - 100分档 ===
    {
      id: 'bonus_27',
      name: '人才内推',
      points: 100,
      type: 'bonus',
      category: '人才推荐',
      description: '人才内推',
      dailyLimit: null,
      needImage: false,
      needDescription: true
    },
    {
      id: 'bonus_28',
      name: '月积分第三名',
      points: 100,
      type: 'bonus',
      category: '排行榜',
      description: '当月获取积分第三名者',
      dailyLimit: 1,
      needImage: false,
      needDescription: false
    },
    {
      id: 'bonus_29',
      name: '团队月全勤',
      points: 100,
      type: 'bonus',
      category: '团队考勤',
      description: '团队月全勤，团队每人得分',
      dailyLimit: 1,
      needImage: false,
      needDescription: false
    },
    {
      id: 'bonus_30',
      name: '建议被采纳',
      points: 100,
      type: 'bonus',
      category: '创新建议',
      description: '被采纳的建议',
      dailyLimit: null,
      needImage: false,
      needDescription: true
    },

    // === 正分规则 - 200分档 ===
    {
      id: 'bonus_31',
      name: '月积分第二名',
      points: 200,
      type: 'bonus',
      category: '排行榜',
      description: '当月获取积分第二名者',
      dailyLimit: 1,
      needImage: false,
      needDescription: false
    },
    {
      id: 'bonus_32',
      name: '团队十人月全勤',
      points: 200,
      type: 'bonus',
      category: '团队考勤',
      description: '团队十人以上月全勤，团队每人得分',
      dailyLimit: 1,
      needImage: false,
      needDescription: false
    },

    // === 正分规则 - 300分档 ===
    {
      id: 'bonus_33',
      name: '月积分第一名',
      points: 300,
      type: 'bonus',
      category: '排行榜',
      description: '当月获取积分第一名者',
      dailyLimit: 1,
      needImage: false,
      needDescription: false
    },

    // === 正分规则 - 1000分档 ===
    {
      id: 'bonus_34',
      name: '人才内推录用',
      points: 1000,
      type: 'bonus',
      category: '人才推荐',
      description: '人才内推并录用',
      dailyLimit: null,
      needImage: false,
      needDescription: true
    },
    {
      id: 'bonus_35',
      name: '外出学习PK第一',
      points: 1000,
      type: 'bonus',
      category: '学习竞赛',
      description: '外出学习团队PK拿到第一，团队每人',
      dailyLimit: 1,
      needImage: true,
      needDescription: true
    }
  ];
  
  console.log('默认规则定义数量:', rules.length);
  return rules;
},

  // === 其他辅助方法 ===
  
  // 检查规则是否加载完成
  checkRulesLoaded() {
    return this.globalData.rulesLoaded;
  },

  // 等待规则加载完成
  waitForRulesLoaded() {
    return new Promise((resolve) => {
      if (this.globalData.rulesLoaded) {
        resolve();
        return;
      }
      
      // 每隔100ms检查一次，最多等待5秒
      const checkInterval = setInterval(() => {
        if (this.globalData.rulesLoaded) {
          clearInterval(checkInterval);
          resolve();
        }
      }, 100);
      
      // 5秒后超时
      setTimeout(() => {
        clearInterval(checkInterval);
        console.warn('规则加载超时，继续执行');
        resolve();
      }, 5000);
    });
  },

  // 获取打卡规则
  getCheckInRules() {
    if (!this.globalData.rulesLoaded) {
      console.warn('规则尚未加载完成，返回空数组');
      return [];
    }
    return this.globalData.checkInRules;
  },

  // 根据ID获取规则
  getRuleById(ruleId) {
    if (!this.globalData.rulesLoaded) {
      console.warn('规则尚未加载完成，尝试从本地存储获取');
      // 尝试从本地存储获取
      const localRules = wx.getStorageSync('checkInRules') || [];
      return localRules.find(rule => rule.id === ruleId) || null;
    }
    return this.globalData.checkInRules.find(rule => rule.id === ruleId);
  },

  // 计算用户等级
  calculateUserLevel(points) {
    if (points >= 5000) return 5;
    if (points >= 2000) return 4;
    if (points >= 1000) return 3;
    if (points >= 500) return 2;
    return 1;
  },

  // 按分类获取规则
  getRulesByCategory() {
    const rules = this.globalData.checkInRules;
    const categories = {};
    
    rules.forEach(rule => {
      if (!categories[rule.category]) {
        categories[rule.category] = [];
      }
      categories[rule.category].push(rule);
    });
    
    return categories;
  }
});