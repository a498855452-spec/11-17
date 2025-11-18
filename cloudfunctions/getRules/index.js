// cloudfunctions/getRules/index.js
const cloud = require('wx-server-sdk');
cloud.init();

const db = cloud.database();

exports.main = async (event) => {
  try {
    const result = await db.collection('rules').get();
    return {
      success: true,
      data: result.data
    };
  } catch (e) {
    return {
      success: false,
      error: e
    };
  }
};