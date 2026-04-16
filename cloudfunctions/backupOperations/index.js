const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

exports.main = async (event, context) => {
  const { operation, data } = event
  const wxContext = cloud.getWXContext()
  const userId = wxContext.OPENID

  switch (operation) {
    case 'backup':
      return await createBackup(userId)
    case 'restore':
      return await restoreData(userId, data)
    case 'getBackupList':
      return await getBackupList(userId)
    case 'deleteBackup':
      return await deleteBackup(userId, data.id)
    default:
      return { success: false, message: '未知操作' }
  }
}

async function createBackup(userId) {
  try {
    const itemsResult = await db.collection('items').where({ userId }).get()
    const settingsResult = await db.collection('settings').where({ userId }).get()

    const backup = {
      userId,
      items: itemsResult.data,
      settings: settingsResult.data[0] || {},
      createTime: db.serverDate(),
      version: '1.0.0'
    }

    const result = await db.collection('backups').add({ data: backup })
    return {
      success: true,
      data: {
        _id: result._id,
        itemCount: itemsResult.data.length,
        createTime: backup.createTime
      }
    }
  } catch (err) {
    return { success: false, message: err.message }
  }
}

async function restoreData(userId, data) {
  try {
    const { backupId } = data
    const backupResult = await db.collection('backups').where({
      _id: backupId,
      userId
    }).get()

    if (backupResult.data.length === 0) {
      return { success: false, message: '备份不存在' }
    }

    const backup = backupResult.data[0]

    await db.collection('items').where({ userId }).remove()

    if (backup.items && backup.items.length > 0) {
      const itemsToAdd = backup.items.map(item => ({
        ...item,
        userId,
        _id: undefined
      }))
      await db.collection('items').add({ data: itemsToAdd })
    }

    await db.collection('settings').where({ userId }).remove()
    if (backup.settings && Object.keys(backup.settings).length > 0) {
      await db.collection('settings').add({
        data: {
          ...backup.settings,
          userId,
          _id: undefined
        }
      })
    }

    return { success: true, restoredItems: backup.items?.length || 0 }
  } catch (err) {
    return { success: false, message: err.message }
  }
}

async function getBackupList(userId) {
  try {
    const result = await db.collection('backups')
      .where({ userId })
      .orderBy('createTime', 'desc')
      .limit(10)
      .get()

    return { success: true, data: result.data }
  } catch (err) {
    return { success: false, message: err.message }
  }
}

async function deleteBackup(userId, backupId) {
  try {
    const result = await db.collection('backups').where({
      _id: backupId,
      userId
    }).remove()
    return { success: result.stats.removed > 0 }
  } catch (err) {
    return { success: false, message: err.message }
  }
}
