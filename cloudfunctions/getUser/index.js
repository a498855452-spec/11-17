// cloudfunctions/getUser/index.js
const cloud = require('wx-server-sdk')
cloud.init()

exports.main = async (event, context) => {
  const db = cloud.database()
  
  try {
    const userId = event.userId
    
    if (!userId) {
      return {
        success: false,
        error: '用户ID不能为空'
      }
    }
    
    // 查找用户数据
    const userResult = await db.collection('users')
      .doc(userId)
      .get()
    
    if (userResult.data) {
      return {
        success: true,
        data: userResult.data
      }
    } else {
      return {
        success: false,
        error: '用户不存在'
      }
    }
  } catch (error) {
    console.error('获取用户数据错误:', error)
    return {
      success: false,
      error: error.message
    }
  }
}