// utils/cloudRulesManager.js
class CloudRulesManager {
  constructor() {
    this.rules = [];
    this.initialized = false;
    this.defaultRules = this.getDefaultRules();
  }

  async initRules() {
    try {
      console.log('开始从云端加载规则...');
      
      // 检查云开发是否可用
      if (!wx.cloud) {
        console.warn('云开发不可用，使用默认规则');
        return this.useDefaultRules();
      }
      
      // 尝试从云数据库获取规则
      const db = wx.cloud.database();
      const result = await db.collection('checkin_rules').get();
      
      if (result.data && result.data.length > 0) {
        console.log('云端规则数量:', result.data.length);
        
        // 重要修改：如果云端规则数量少于默认规则，使用默认规则
        if (result.data.length >= this.defaultRules.length) {
          this.rules = result.data;
          console.log('使用云端规则，数量:', this.rules.length);
        } else {
          console.warn(`云端规则数量(${result.data.length})少于默认规则(${this.defaultRules.length})，使用默认规则`);
          this.rules = this.defaultRules;
        }
        
        // 保存到本地存储作为备份
        wx.setStorageSync('checkInRules', this.rules);
        
        this.initialized = true;
        return true;
      } else {
        console.log('云端无规则数据，使用默认规则');
        return this.useDefaultRules();
      }
    } catch (error) {
      console.error('云端规则加载失败:', error);
      return this.useDefaultRules();
    }
  }  // 这里去掉逗号

  useDefaultRules() {
    this.rules = this.defaultRules;
    
    // 保存到本地存储
    wx.setStorageSync('checkInRules', this.rules);
    
    this.initialized = true;
    return true;
  }

  getDefaultRules() {
    // 这里返回完整的36条规则，与app.js中的保持一致
    return [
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
  }

  getRules() {
    return this.rules;
  }

  getRuleById(ruleId) {
    return this.rules.find(rule => rule.id === ruleId);
  }

  getRulesByCategory() {
    const categories = {};
    
    this.rules.forEach(rule => {
      if (!categories[rule.category]) {
        categories[rule.category] = [];
      }
      categories[rule.category].push(rule);
    });
    
    return categories;
  }

  isInitialized() {
    return this.initialized;
  }
}

module.exports = new CloudRulesManager();