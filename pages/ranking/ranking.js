// pages/ranking/ranking.js
Page({
  data: {
    rankingList: [],
    currentUserRank: null
  },

  onLoad() {
    this.loadRankingData();
  },

  onShow() {
    this.loadRankingData();
  },

  loadRankingData() {
    // 模拟排行榜数据
    const mockUsers = [
      { id: 1, nickName: '科技先锋', avatarUrl: '/images/avatar1.png', points: 450, checkInDays: 45 },
      { id: 2, nickName: '代码达人', avatarUrl: '/images/avatar2.png', points: 380, checkInDays: 38 },
      { id: 3, nickName: '学习之星', avatarUrl: '/images/avatar3.png', points: 320, checkInDays: 32 },
      { id: 4, nickName: '进步青年', avatarUrl: '/images/avatar4.png', points: 280, checkInDays: 28 },
      { id: 5, nickName: '坚持王者', avatarUrl: '/images/avatar5.png', points: 250, checkInDays: 25 },
      { id: 6, nickName: '早起鸟', avatarUrl: '/images/avatar6.png', points: 200, checkInDays: 20 }
    ];

    // 添加当前用户
    const app = getApp();
    const currentUser = app.globalData.userInfo;
    
    if (currentUser) {
      const userWithRank = {
        ...currentUser,
        isCurrentUser: true
      };
      
      const allUsers = [...mockUsers, userWithRank];
      
      // 按积分排序
      allUsers.sort((a, b) => b.points - a.points);
      
      // 添加排名信息
      const rankingList = allUsers.map((user, index) => ({
        ...user,
        rank: index + 1
      }));

      // 找到当前用户排名
      const currentUserRank = rankingList.find(user => user.isCurrentUser);

      this.setData({
        rankingList: rankingList,
        currentUserRank: currentUserRank
      });
    } else {
      // 如果没有登录，只显示模拟数据
      const rankingList = mockUsers.map((user, index) => ({
        ...user,
        rank: index + 1
      }));

      this.setData({
        rankingList: rankingList,
        currentUserRank: null
      });
    }
  }
});