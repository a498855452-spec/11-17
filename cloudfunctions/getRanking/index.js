// cloudfunctions/getRanking/index.js
const cloud = require('wx-server-sdk')
cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

exports.main = async (event, context) => {
  console.log('=== 云函数 getRanking 开始执行 ===')
  
  try {
    const result = await db.collection('users')
      .field({
        _id: true,
        _openid: true,
        nickName: true,
        avatarUrl: true,
        points: true,
        checkInDays: true,
        totalCheckIns: true,
        level: true,
        joinDate: true
      })
      .orderBy('points', 'desc')
      .limit(100)
      .get()
    
    console.log('获取到用户数量:', result.data.length)
    
    return {
      success: true,
      data: result.data
    }
    
  } catch (error) {
    console.error('获取排行榜错误:', error)
    return {
      success: false,
      error: error.message
    }
  }
}