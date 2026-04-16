const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const { operation, data, id } = event
  const wxContext = cloud.getWXContext()
  const userId = wxContext.OPENID

  switch (operation) {
    case 'add':
      return await addHistory(userId, data)
    case 'getList':
      return await getHistoryList(userId, data)
    case 'getStats':
      return await getStats(userId, data)
    case 'delete':
      return await deleteHistory(userId, id)
    default:
      return { success: false, message: '未知操作' }
  }
}

async function addHistory(userId, data) {
  try {
    const history = {
      ...data,
      userId,
      createTime: db.serverDate()
    }
    const result = await db.collection('history').add({ data: history })
    return { success: true, data: { _id: result._id, ...history } }
  } catch (err) {
    return { success: false, message: err.message }
  }
}

async function getHistoryList(userId, options = {}) {
  try {
    const { page = 1, pageSize = 20, action, startDate, endDate } = options
    let query = db.collection('history').where({ userId })

    if (action) {
      query = query.where({ action })
    }

    if (startDate && endDate) {
      query = query.where({
        createTime: _.gte(new Date(startDate)).and(_.lte(new Date(endDate)))
      })
    }

    const countResult = await query.count()
    const total = countResult.total

    const result = await query
      .orderBy('createTime', 'desc')
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .get()

    return {
      success: true,
      data: result.data,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize)
      }
    }
  } catch (err) {
    return { success: false, message: err.message }
  }
}

async function getStats(userId, options = {}) {
  try {
    const { startDate, endDate } = options
    let dateQuery = {}

    if (startDate && endDate) {
      dateQuery = {
        createTime: _.gte(new Date(startDate)).and(_.lte(new Date(endDate)))
      }
    }

    const eatResult = await db.collection('history').where({
      userId,
      action: 'eat',
      ...dateQuery
    }).get()

    const discardResult = await db.collection('history').where({
      userId,
      action: 'discard',
      ...dateQuery
    }).get()

    const eatCount = eatResult.data.length
    const discardCount = discardResult.data.length
    const total = eatCount + discardCount

    const categoryStats = {}
    eatResult.data.forEach(item => {
      if (item.category) {
        categoryStats[item.category] = (categoryStats[item.category] || 0) + 1
      }
    })
    discardResult.data.forEach(item => {
      if (item.category) {
        categoryStats[item.category] = (categoryStats[item.category] || 0) + 1
      }
    })

    return {
      success: true,
      data: {
        eatCount,
        discardCount,
        total,
        wasteRate: total > 0 ? Math.round((discardCount / total) * 100) : 0,
        categoryStats
      }
    }
  } catch (err) {
    return { success: false, message: err.message }
  }
}

async function deleteHistory(userId, id) {
  try {
    const result = await db.collection('history').where({
      _id: id,
      userId
    }).remove()
    return { success: result.stats.removed > 0 }
  } catch (err) {
    return { success: false, message: err.message }
  }
}
