// cloudfunctions/login/index.js
const cloud = require('wx-server-sdk')
cloud.init()

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const db = cloud.database()
  
  try {
    // 查找用户是否已存在
    const userResult = await db.collection('users')
      .where({
        _openid: wxContext.OPENID
      })
      .get()
    
    let userData = event.userInfo || {}
    
    if (userResult.data.length > 0) {
      // 用户已存在，更新信息（不包含 _id）
      const existingUser = userResult.data[0]
      const updateData = {
        nickName: userData.nickName || existingUser.nickName,
        avatarUrl: userData.avatarUrl || existingUser.avatarUrl,
        lastLogin: new Date()
      }
      
      // 只更新允许更新的字段
      await db.collection('users')
        .doc(existingUser._id)
        .update({
          data: updateData
        })
      
      // 返回完整的用户数据（包含原有的积分等信息）
      userData = {
        ...existingUser,
        ...updateData
      }
    } else {
      // 新用户，创建记录
      const newUserData = {
        _openid: wxContext.OPENID,
        nickName: userData.nickName || '微信用户',
        avatarUrl: userData.avatarUrl || '',
        points: 0,
        totalCheckIns: 0,
        checkInDays: 0,
        level: 1,
        recentPoints: [],
        createTime: new Date(),
        lastLogin: new Date()
      }
      
      const addResult = await db.collection('users').add({
        data: newUserData
      })
      userData = {
        ...newUserData,
        _id: addResult._id
      }
    }
    
    return {
      success: true,
      data: userData
    }
  } catch (error) {
    console.error('登录云函数错误:', error)
    return {
      success: false,
      error: error.message
    }
  }
}