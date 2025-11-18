// cloudfunctions/manageRules/index.js
const cloud = require('wx-server-sdk')
cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

exports.main = async (event, context) => {
  const { action, ruleData } = event
  
  console.log('=== manageRules 云函数开始执行 ===');
  console.log('action:', action);
  console.log('ruleData:', ruleData);
  
  try {
    switch (action) {
      case 'getAllRules':
        // 获取所有打卡规则
        const result = await db.collection('checkin_rules')
          .orderBy('points', 'desc')
          .get()
        
        console.log('获取规则成功，数量:', result.data.length);
        return {
          success: true,
          data: result.data
        }
        
      case 'getRuleById':
        // 根据ID获取规则
        if (!ruleData || !ruleData.ruleId) {
          return {
            success: false,
            error: '缺少规则ID'
          }
        }
        
        const rule = await db.collection('checkin_rules')
          .doc(ruleData.ruleId)
          .get()
        
        return {
          success: true,
          data: rule.data
        }
        
      default:
        return {
          success: false,
          error: '未知操作: ' + action
        }
    }
  } catch (error) {
    console.error('管理规则云函数错误:', error)
    
    // 如果是集合不存在，返回空数组而不是错误
    if (error.errCode === -501011) { // 集合不存在错误码
      console.log('规则集合不存在，返回空数组');
      return {
        success: true,
        data: []
      }
    }
    
    return {
      success: false,
      error: error.message
    }
  }
}