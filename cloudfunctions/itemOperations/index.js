const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const { operation, data, id, ids } = event
  const wxContext = cloud.getWXContext()
  const userId = wxContext.OPENID

  switch (operation) {
    case 'add':
      return await addItem(userId, data)
    case 'update':
      return await updateItem(userId, id, data)
    case 'delete':
      return await deleteItem(userId, id)
    case 'batchDelete':
      return await batchDelete(userId, ids)
    case 'batchUpdate':
      return await batchUpdate(userId, ids, data)
    case 'getList':
      return await getList(userId, data)
    case 'getById':
      return await getById(userId, id)
    case 'search':
      return await searchItems(userId, data)
    default:
      return { success: false, message: '未知操作' }
  }
}

async function addItem(userId, data) {
  try {
    const item = {
      ...data,
      userId,
      createTime: db.serverDate(),
      updateTime: db.serverDate()
    }
    const result = await db.collection('items').add({ data: item })
    return { success: true, data: { _id: result._id, ...item } }
  } catch (err) {
    return { success: false, message: err.message }
  }
}

async function updateItem(userId, id, data) {
  try {
    const result = await db.collection('items').where({
      _id: id,
      userId
    }).update({
      data: {
        ...data,
        updateTime: db.serverDate()
      }
    })
    return { success: result.stats.updated > 0 }
  } catch (err) {
    return { success: false, message: err.message }
  }
}

async function deleteItem(userId, id) {
  try {
    const result = await db.collection('items').where({
      _id: id,
      userId
    }).remove()
    return { success: result.stats.removed > 0 }
  } catch (err) {
    return { success: false, message: err.message }
  }
}

async function batchDelete(userId, ids) {
  try {
    const result = await db.collection('items').where({
      _id: _.in(ids),
      userId
    }).remove()
    return { success: true, removed: result.stats.removed }
  } catch (err) {
    return { success: false, message: err.message }
  }
}

async function batchUpdate(userId, ids, data) {
  try {
    const result = await db.collection('items').where({
      _id: _.in(ids),
      userId
    }).update({
      data: {
        ...data,
        updateTime: db.serverDate()
      }
    })
    return { success: true, updated: result.stats.updated }
  } catch (err) {
    return { success: false, message: err.message }
  }
}

async function getList(userId, options = {}) {
  try {
    const { location, status, orderBy = 'expireDate', order = 'asc', limit = 100 } = options
    let query = db.collection('items').where({ userId })

    if (location) {
      query = query.where({ location })
    }

    let result = await query.orderBy(orderBy, order).limit(limit).get()
    return { success: true, data: result.data }
  } catch (err) {
    return { success: false, message: err.message }
  }
}

async function getById(userId, id) {
  try {
    const result = await db.collection('items').where({
      _id: id,
      userId
    }).get()
    return { success: true, data: result.data[0] || null }
  } catch (err) {
    return { success: false, message: err.message }
  }
}

async function searchItems(userId, options) {
  try {
    const { keyword, location } = options
    let query = { userId }

    if (location) {
      query.location = location
    }

    const result = await db.collection('items').where({
      ...query,
      name: db.RegExp({
        regexp: keyword,
        options: 'i'
      })
    }).orderBy('expireDate', 'asc').get()

    return { success: true, data: result.data }
  } catch (err) {
    return { success: false, message: err.message }
  }
}
