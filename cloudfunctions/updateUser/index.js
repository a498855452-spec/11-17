// cloudfunctions/updateUser/index.js
const cloud = require('wx-server-sdk')
cloud.init()

exports.main = async (event, context) => {
  const db = cloud.database()
  
  try {
    const userData = event.userData
    
    if (!userData || !userData._id) {
      return {
        success: false,
        error: '用户数据不完整'
      }
    }
    
    // 构建更新数据，排除 _id 字段
    const updateData = {
      nickName: userData.nickName || '',
      avatarUrl: userData.avatarUrl || '',
      points: userData.points || 0,
      totalCheckIns: userData.totalCheckIns || 0,
      checkInDays: userData.checkInDays || 0,
      level: userData.level || 1,
      recentPoints: userData.recentPoints || [],
      lastUpdate: new Date()
    }
    
    // 更新用户数据
    await db.collection('users')
      .doc(userData._id)
      .update({
        data: updateData
      })
    
    return {
      success: true,
      message: '用户数据更新成功'
    }
  } catch (error) {
    console.error('更新用户数据错误:', error)
    return {
      success: false,
      error: error.message
    }
  }
}