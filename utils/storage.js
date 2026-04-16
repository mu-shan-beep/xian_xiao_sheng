/**
 * 存储管理模块
 * 提供本地存储和云端存储的统一接口
 * 支持自动降级：云端失败时自动使用本地存储
 */

const ITEMS_KEY = 'items'
const SETTINGS_KEY = 'settings'
const HISTORY_KEY = 'history'
const FAVORITES_KEY = 'backups'

let useCloud = true

/**
 * 初始化云开发环境
 * @param {string} env - 云开发环境ID
 */
function initCloud(env) {
  try {
    if (wx.cloud) {
      wx.cloud.init({ env, traceUser: true })
      useCloud = true
    }
  } catch (error) {
    console.error('云开发初始化失败:', error)
    useCloud = false
  }
}

/**
 * 设置是否使用云存储
 * @param {boolean} value - 是否使用云存储
 */
function setUseCloud(value) {
  useCloud = value
  const settings = getSettings()
  saveSettings({ ...settings, useCloud: value })
}

/**
 * 获取用户设置
 * @returns {Object} 用户设置对象
 */
function getSettings() {
  try {
    return wx.getStorageSync(SETTINGS_KEY) || {
      remindDays: 3,
      subscribeEnabled: false,
      useCloud: true,
      sortBy: 'expireDate',
      sortOrder: 'asc'
    }
  } catch (error) {
    console.error('获取设置失败:', error)
    return {
      remindDays: 3,
      subscribeEnabled: false,
      useCloud: true,
      sortBy: 'expireDate',
      sortOrder: 'asc'
    }
  }
}

/**
 * 保存用户设置
 * @param {Object} settings - 设置对象
 * @returns {boolean} 是否保存成功
 */
function saveSettings(settings) {
  try {
    wx.setStorageSync(SETTINGS_KEY, settings)
    return true
  } catch (error) {
    console.error('保存设置失败:', error)
    return false
  }
}

/**
 * 调用云函数
 * @param {string} name - 云函数名称
 * @param {Object} data - 传递给云函数的数据
 * @returns {Promise} 云函数返回结果
 */
function callCloud(name, data) {
  return new Promise((resolve, reject) => {
    if (!wx.cloud) {
      reject(new Error('云开发不可用'))
      return
    }

    wx.cloud.callFunction({
      name,
      data
    }).then(res => {
      if (res.result) {
        resolve(res.result)
      } else {
        reject(new Error('云函数返回数据为空'))
      }
    }).catch(error => {
      console.error(`云函数 ${name} 调用失败:`, error)
      reject(error)
    })
  })
}

/**
 * 获取物品列表
 * @param {Object} options - 查询选项
 * @param {string} options.location - 存储位置筛选
 * @param {string} options.sortBy - 排序字段
 * @param {string} options.sortOrder - 排序顺序
 * @returns {Promise<Array>} 物品列表
 */
function getItems(options = {}) {
  const settings = getSettings()

  if (useCloud && settings.useCloud) {
    return callCloud('itemOperations', {
      operation: 'getList',
      data: options
    }).then(res => {
      if (res && res.success) {
        return res.data || []
      }
      return []
    }).catch(error => {
      console.error('云端获取物品失败，使用本地数据:', error)
      return getLocalItems(options)
    })
  }

  return Promise.resolve(getLocalItems(options))
}

/**
 * 从本地获取物品列表
 * @param {Object} options - 查询选项
 * @returns {Array} 物品列表
 */
function getLocalItems(options = {}) {
  try {
    let items = wx.getStorageSync(ITEMS_KEY) || []
    const { location, sortBy = 'expireDate', sortOrder = 'asc' } = options

    if (location) {
      items = items.filter(item => item.location === location)
    }

    items.sort((a, b) => {
      let valueA = a[sortBy]
      let valueB = b[sortBy]

      if (sortBy === 'expireDate' || sortBy === 'createTime' || sortBy === 'buyDate') {
        valueA = new Date(valueA || 0).getTime()
        valueB = new Date(valueB || 0).getTime()
      }

      if (sortOrder === 'asc') {
        return valueA > valueB ? 1 : -1
      }
      return valueA < valueB ? 1 : -1
    })

    return items
  } catch (error) {
    console.error('获取本地物品失败:', error)
    return []
  }
}

/**
 * 添加物品
 * @param {Object} item - 物品信息
 * @param {string} item.name - 物品名称
 * @param {string} item.category - 分类
 * @param {string} item.location - 存储位置
 * @param {number} item.quantity - 数量
 * @param {string} item.unit - 单位
 * @param {string} item.expireDate - 过期日期
 * @returns {Promise<Object>} 添加的物品
 */
function addItem(item) {
  if (!item || !item.name) {
    return Promise.reject(new Error('物品名称不能为空'))
  }

  const settings = getSettings()

  if (useCloud && settings.useCloud) {
    return callCloud('itemOperations', {
      operation: 'add',
      data: item
    }).then(res => {
      if (res && res.success) {
        return res.data
      }
      throw new Error(res?.message || '添加失败')
    }).catch(error => {
      console.error('云端添加物品失败:', error)
      return addLocalItem(item)
    })
  }

  return addLocalItem(item)
}

/**
 * 本地添加物品
 * @param {Object} item - 物品信息
 * @returns {Promise<Object>} 添加的物品
 */
function addLocalItem(item) {
  return new Promise((resolve, reject) => {
    try {
      const items = wx.getStorageSync(ITEMS_KEY) || []
      item._id = Date.now().toString()
      item.createTime = new Date().toISOString()
      items.push(item)
      wx.setStorageSync(ITEMS_KEY, items)
      resolve(item)
    } catch (error) {
      console.error('本地添加物品失败:', error)
      reject(new Error('保存失败，请检查存储空间'))
    }
  })
}

/**
 * 更新物品信息
 * @param {string} id - 物品ID
 * @param {Object} updates - 更新内容
 * @returns {Promise<boolean>} 是否更新成功
 */
function updateItem(id, updates) {
  if (!id) {
    return Promise.reject(new Error('物品ID不能为空'))
  }

  const settings = getSettings()

  if (useCloud && settings.useCloud) {
    return callCloud('itemOperations', {
      operation: 'update',
      id,
      data: updates
    }).then(res => {
      return res && res.success
    }).catch(error => {
      console.error('云端更新物品失败:', error)
      return updateLocalItem(id, updates)
    })
  }

  return updateLocalItem(id, updates)
}

/**
 * 本地更新物品
 * @param {string} id - 物品ID
 * @param {Object} updates - 更新内容
 * @returns {Promise<boolean>} 是否更新成功
 */
function updateLocalItem(id, updates) {
  return new Promise((resolve, reject) => {
    try {
      const items = wx.getStorageSync(ITEMS_KEY) || []
      const index = items.findIndex(item => item._id === id)
      if (index !== -1) {
        items[index] = { ...items[index], ...updates, updateTime: new Date().toISOString() }
        wx.setStorageSync(ITEMS_KEY, items)
        resolve(true)
      } else {
        resolve(false)
      }
    } catch (error) {
      console.error('本地更新物品失败:', error)
      reject(new Error('更新失败'))
    }
  })
}

/**
 * 删除物品
 * @param {string} id - 物品ID
 * @returns {Promise<boolean>} 是否删除成功
 */
function deleteItem(id) {
  if (!id) {
    return Promise.reject(new Error('物品ID不能为空'))
  }

  const settings = getSettings()

  if (useCloud && settings.useCloud) {
    return callCloud('itemOperations', {
      operation: 'delete',
      id
    }).then(res => res && res.success).catch(error => {
      console.error('云端删除物品失败:', error)
      return deleteLocalItem(id)
    })
  }

  return deleteLocalItem(id)
}

/**
 * 本地删除物品
 * @param {string} id - 物品ID
 * @returns {Promise<boolean>} 是否删除成功
 */
function deleteLocalItem(id) {
  return new Promise((resolve, reject) => {
    try {
      const items = wx.getStorageSync(ITEMS_KEY) || []
      const newItems = items.filter(item => item._id !== id)
      wx.setStorageSync(ITEMS_KEY, newItems)
      resolve(true)
    } catch (error) {
      console.error('本地删除物品失败:', error)
      reject(new Error('删除失败'))
    }
  })
}

/**
 * 批量删除物品
 * @param {Array<string>} ids - 物品ID数组
 * @returns {Promise<boolean>} 是否删除成功
 */
function batchDelete(ids) {
  if (!ids || !Array.isArray(ids) || ids.length === 0) {
    return Promise.reject(new Error('请选择要删除的物品'))
  }

  const settings = getSettings()

  if (useCloud && settings.useCloud) {
    return callCloud('itemOperations', {
      operation: 'batchDelete',
      ids
    }).then(res => res && res.success).catch(error => {
      console.error('云端批量删除失败:', error)
      return batchDeleteLocal(ids)
    })
  }

  return batchDeleteLocal(ids)
}

/**
 * 本地批量删除
 * @param {Array<string>} ids - 物品ID数组
 * @returns {Promise<boolean>} 是否删除成功
 */
function batchDeleteLocal(ids) {
  return new Promise((resolve, reject) => {
    try {
      const items = wx.getStorageSync(ITEMS_KEY) || []
      const newItems = items.filter(item => !ids.includes(item._id))
      wx.setStorageSync(ITEMS_KEY, newItems)
      resolve(true)
    } catch (error) {
      console.error('本地批量删除失败:', error)
      reject(new Error('删除失败'))
    }
  })
}

/**
 * 批量更新物品
 * @param {Array<string>} ids - 物品ID数组
 * @param {Object} updates - 更新内容
 * @returns {Promise<boolean>} 是否更新成功
 */
function batchUpdate(ids, updates) {
  if (!ids || !Array.isArray(ids) || ids.length === 0) {
    return Promise.reject(new Error('请选择要更新的物品'))
  }

  const settings = getSettings()

  if (useCloud && settings.useCloud) {
    return callCloud('itemOperations', {
      operation: 'batchUpdate',
      ids,
      data: updates
    }).then(res => res && res.success).catch(error => {
      console.error('云端批量更新失败:', error)
      return batchUpdateLocal(ids, updates)
    })
  }

  return batchUpdateLocal(ids, updates)
}

/**
 * 本地批量更新
 * @param {Array<string>} ids - 物品ID数组
 * @param {Object} updates - 更新内容
 * @returns {Promise<boolean>} 是否更新成功
 */
function batchUpdateLocal(ids, updates) {
  return new Promise((resolve, reject) => {
    try {
      const items = wx.getStorageSync(ITEMS_KEY) || []
      const newItems = items.map(item => {
        if (ids.includes(item._id)) {
          return { ...item, ...updates, updateTime: new Date().toISOString() }
        }
        return item
      })
      wx.setStorageSync(ITEMS_KEY, newItems)
      resolve(true)
    } catch (error) {
      console.error('本地批量更新失败:', error)
      reject(new Error('更新失败'))
    }
  })
}

/**
 * 搜索物品
 * @param {string} keyword - 搜索关键词
 * @param {string} location - 存储位置筛选
 * @returns {Promise<Array>} 搜索结果
 */
function searchItems(keyword, location) {
  const settings = getSettings()

  if (useCloud && settings.useCloud) {
    return callCloud('itemOperations', {
      operation: 'search',
      data: { keyword, location }
    }).then(res => {
      if (res && res.success) {
        return res.data || []
      }
      return []
    }).catch(error => {
      console.error('云端搜索失败:', error)
      return searchLocalItems(keyword, location)
    })
  }

  return searchLocalItems(keyword, location)
}

/**
 * 本地搜索物品
 * @param {string} keyword - 搜索关键词
 * @param {string} location - 存储位置筛选
 * @returns {Promise<Array>} 搜索结果
 */
function searchLocalItems(keyword, location) {
  return new Promise((resolve) => {
    try {
      let items = wx.getStorageSync(ITEMS_KEY) || []

      if (keyword) {
        items = items.filter(item =>
          item.name.toLowerCase().includes(keyword.toLowerCase())
        )
      }

      if (location) {
        items = items.filter(item => item.location === location)
      }

      resolve(items)
    } catch (error) {
      console.error('本地搜索失败:', error)
      resolve([])
    }
  })
}

/**
 * 根据ID获取物品详情
 * @param {string} id - 物品ID
 * @returns {Promise<Object>} 物品详情
 */
function getItemById(id) {
  if (!id) {
    return Promise.reject(new Error('物品ID不能为空'))
  }

  const settings = getSettings()

  if (useCloud && settings.useCloud) {
    return callCloud('itemOperations', {
      operation: 'getById',
      id
    }).then(res => res?.data).catch(error => {
      console.error('云端获取物品详情失败:', error)
      return getLocalItemById(id)
    })
  }

  return getLocalItemById(id)
}

/**
 * 本地获取物品详情
 * @param {string} id - 物品ID
 * @returns {Promise<Object>} 物品详情
 */
function getLocalItemById(id) {
  return new Promise((resolve) => {
    try {
      const items = wx.getStorageSync(ITEMS_KEY) || []
      resolve(items.find(item => item._id === id))
    } catch (error) {
      console.error('本地获取物品详情失败:', error)
      resolve(null)
    }
  })
}

/**
 * 根据位置获取物品列表
 * @param {string} location - 存储位置
 * @returns {Promise<Array>} 物品列表
 */
function getItemsByLocation(location) {
  return getItems({ location })
}

/**
 * 获取已过期物品
 * @returns {Promise<Array>} 过期物品列表
 */
function getExpiredItems() {
  return getItems().then(items => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    return items.filter(item => {
      const expireDate = new Date(item.expireDate)
      expireDate.setHours(0, 0, 0, 0)
      return expireDate < today
    })
  }).catch(error => {
    console.error('获取过期物品失败:', error)
    return []
  })
}

/**
 * 获取即将过期物品
 * @param {number} days - 天数阈值
 * @returns {Promise<Array>} 即将过期物品列表
 */
function getExpiringItems(days) {
  return getItems().then(items => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    return items.filter(item => {
      const expireDate = new Date(item.expireDate)
      expireDate.setHours(0, 0, 0, 0)
      const diffDays = Math.ceil((expireDate - today) / (1000 * 60 * 60 * 24))
      return diffDays >= 0 && diffDays <= days
    })
  }).catch(error => {
    console.error('获取即将过期物品失败:', error)
    return []
  })
}

/**
 * 获取状态良好物品
 * @param {number} days - 天数阈值
 * @returns {Promise<Array>} 状态良好物品列表
 */
function getFreshItems(days) {
  return getItems().then(items => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    return items.filter(item => {
      const expireDate = new Date(item.expireDate)
      expireDate.setHours(0, 0, 0, 0)
      const diffDays = Math.ceil((expireDate - today) / (1000 * 60 * 60 * 24))
      return diffDays > days
    })
  }).catch(error => {
    console.error('获取状态良好物品失败:', error)
    return []
  })
}

/**
 * 获取物品状态
 * @param {string} expireDate - 过期日期
 * @returns {Object} 状态信息 {status, text, color, diffDays}
 */
function getItemStatus(expireDate) {
  if (!expireDate) {
    return { status: 'unknown', text: '未知', color: 'gray', diffDays: 0 }
  }

  try {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const exp = new Date(expireDate)
    exp.setHours(0, 0, 0, 0)
    const diffDays = Math.ceil((exp - today) / (1000 * 60 * 60 * 24))

    if (diffDays < 0) {
      return { status: 'expired', text: '已过期', color: 'red', diffDays: Math.abs(diffDays) }
    } else if (diffDays <= 3) {
      return { status: 'expiring', text: `${diffDays}天后过期`, color: 'orange', diffDays }
    } else {
      return { status: 'fresh', text: `${diffDays}天后过期`, color: 'green', diffDays }
    }
  } catch (error) {
    console.error('获取物品状态失败:', error)
    return { status: 'unknown', text: '未知', color: 'gray', diffDays: 0 }
  }
}

/**
 * 添加历史记录
 * @param {Object} data - 历史记录数据
 * @returns {Promise<Object>} 添加的记录
 */
function addHistory(data) {
  if (!data || !data.name) {
    return Promise.reject(new Error('记录数据无效'))
  }

  const settings = getSettings()

  if (useCloud && settings.useCloud) {
    return callCloud('historyOperations', {
      operation: 'add',
      data
    }).then(res => res?.data).catch(error => {
      console.error('云端添加历史失败:', error)
      return addLocalHistory(data)
    })
  }

  return addLocalHistory(data)
}

/**
 * 本地添加历史记录
 * @param {Object} data - 历史记录数据
 * @returns {Promise<Object>} 添加的记录
 */
function addLocalHistory(data) {
  return new Promise((resolve, reject) => {
    try {
      const history = wx.getStorageSync(HISTORY_KEY) || []
      const record = {
        ...data,
        _id: Date.now().toString(),
        createTime: new Date().toISOString()
      }
      history.unshift(record)
      if (history.length > 500) {
        history.pop()
      }
      wx.setStorageSync(HISTORY_KEY, history)
      resolve(record)
    } catch (error) {
      console.error('本地添加历史失败:', error)
      reject(new Error('保存历史失败'))
    }
  })
}

/**
 * 获取历史记录
 * @param {Object} options - 查询选项
 * @returns {Promise<Object>} 历史记录列表和分页信息
 */
function getHistory(options = {}) {
  const settings = getSettings()

  if (useCloud && settings.useCloud) {
    return callCloud('historyOperations', {
      operation: 'getList',
      data: options
    }).then(res => res).catch(error => {
      console.error('云端获取历史失败:', error)
      return getLocalHistory(options)
    })
  }

  return getLocalHistory(options)
}

/**
 * 本地获取历史记录
 * @param {Object} options - 查询选项
 * @returns {Promise<Object>} 历史记录列表和分页信息
 */
function getLocalHistory(options = {}) {
  return new Promise((resolve) => {
    try {
      let history = wx.getStorageSync(HISTORY_KEY) || []
      const { action, page = 1, pageSize = 20 } = options

      if (action) {
        history = history.filter(h => h.action === action)
      }

      const total = history.length
      const start = (page - 1) * pageSize
      const data = history.slice(start, start + pageSize)

      resolve({
        success: true,
        data,
        pagination: {
          page,
          pageSize,
          total,
          totalPages: Math.ceil(total / pageSize)
        }
      })
    } catch (error) {
      console.error('本地获取历史失败:', error)
      resolve({
        success: false,
        data: [],
        pagination: { page: 1, pageSize: 20, total: 0, totalPages: 0 }
      })
    }
  })
}

/**
 * 获取历史统计
 * @param {Object} options - 查询选项
 * @returns {Promise<Object>} 统计数据
 */
function getHistoryStats(options = {}) {
  const settings = getSettings()

  if (useCloud && settings.useCloud) {
    return callCloud('historyOperations', {
      operation: 'getStats',
      data: options
    }).then(res => res?.data).catch(error => {
      console.error('云端获取统计失败:', error)
      return getLocalHistoryStats(options)
    })
  }

  return getLocalHistoryStats(options)
}

/**
 * 本地获取历史统计
 * @param {Object} options - 查询选项
 * @returns {Promise<Object>} 统计数据
 */
function getLocalHistoryStats(options = {}) {
  return new Promise((resolve) => {
    try {
      const history = wx.getStorageSync(HISTORY_KEY) || []

      const eatCount = history.filter(h => h.action === 'eat').length
      const discardCount = history.filter(h => h.action === 'discard').length
      const total = eatCount + discardCount

      const categoryStats = {}
      history.forEach(h => {
        if (h.category) {
          categoryStats[h.category] = (categoryStats[h.category] || 0) + 1
        }
      })

      resolve({
        eatCount,
        discardCount,
        total,
        wasteRate: total > 0 ? Math.round((discardCount / total) * 100) : 0,
        categoryStats
      })
    } catch (error) {
      console.error('本地获取统计失败:', error)
      resolve({
        eatCount: 0,
        discardCount: 0,
        total: 0,
        wasteRate: 0,
        categoryStats: {}
      })
    }
  })
}

/**
 * 获取收藏列表
 * @returns {Array} 收藏列表
 */
function getFavorites() {
  try {
    return wx.getStorageSync(FAVORITES_KEY) || []
  } catch (error) {
    console.error('获取收藏失败:', error)
    return []
  }
}

/**
 * 添加收藏
 * @param {Object} item - 物品信息
 * @returns {Object} 操作结果
 */
function addFavorite(item) {
  if (!item || !item.name) {
    return { success: false, message: '物品名称不能为空' }
  }

  try {
    const favorites = getFavorites()
    const exists = favorites.find(f => f.name === item.name)
    if (!exists) {
      favorites.push({
        name: item.name,
        icon: item.icon || '📦',
        category: item.category,
        defaultLocation: item.defaultLocation || '冷藏',
        defaultDays: item.defaultDays || 7,
        addTime: new Date().toISOString()
      })
      wx.setStorageSync(FAVORITES_KEY, favorites)
    }
    return { success: true, data: favorites }
  } catch (error) {
    console.error('添加收藏失败:', error)
    return { success: false, message: '添加收藏失败' }
  }
}

/**
 * 移除收藏
 * @param {string} name - 物品名称
 * @returns {Object} 操作结果
 */
function removeFavorite(name) {
  try {
    let favorites = getFavorites()
    favorites = favorites.filter(f => f.name !== name)
    wx.setStorageSync(FAVORITES_KEY, favorites)
    return { success: true, data: favorites }
  } catch (error) {
    console.error('移除收藏失败:', error)
    return { success: false, message: '移除收藏失败' }
  }
}

/**
 * 检查是否已收藏
 * @param {string} name - 物品名称
 * @returns {boolean} 是否已收藏
 */
function isFavorite(name) {
  try {
    const favorites = getFavorites()
    return favorites.some(f => f.name === name)
  } catch (error) {
    console.error('检查收藏状态失败:', error)
    return false
  }
}

/**
 * 创建备份
 * @returns {Promise<Object>} 操作结果
 */
function createBackup() {
  const settings = getSettings()

  if (useCloud && settings.useCloud) {
    return callCloud('backupOperations', {
      operation: 'backup'
    }).then(res => res).catch(error => {
      console.error('云端创建备份失败:', error)
      return createLocalBackup()
    })
  }

  return createLocalBackup()
}

/**
 * 本地创建备份
 * @returns {Promise<Object>} 操作结果
 */
function createLocalBackup() {
  return new Promise((resolve) => {
    try {
      const items = wx.getStorageSync(ITEMS_KEY) || []
      const backup = {
        _id: Date.now().toString(),
        items,
        settings: getSettings(),
        createTime: new Date().toISOString(),
        version: '1.0.0'
      }

      let backups = wx.getStorageSync('backups') || []
      backups.unshift(backup)
      if (backups.length > 5) {
        backups = backups.slice(0, 5)
      }
      wx.setStorageSync('backups', backups)

      resolve({
        success: true,
        data: {
          _id: backup._id,
          itemCount: items.length,
          createTime: backup.createTime
        }
      })
    } catch (error) {
      console.error('本地创建备份失败:', error)
      resolve({
        success: false,
        message: '创建备份失败，请检查存储空间'
      })
    }
  })
}

/**
 * 获取备份列表
 * @returns {Promise<Array>} 备份列表
 */
function getBackupList() {
  const settings = getSettings()

  if (useCloud && settings.useCloud) {
    return callCloud('backupOperations', {
      operation: 'getBackupList'
    }).then(res => res?.data || []).catch(error => {
      console.error('云端获取备份列表失败:', error)
      return getLocalBackupList()
    })
  }

  return getLocalBackupList()
}

/**
 * 本地获取备份列表
 * @returns {Promise<Array>} 备份列表
 */
function getLocalBackupList() {
  return new Promise((resolve) => {
    try {
      const backups = wx.getStorageSync('backups') || []
      resolve(backups.map(b => ({
        ...b,
        timeStr: formatBackupTime(b.createTime)
      })))
    } catch (error) {
      console.error('本地获取备份列表失败:', error)
      resolve([])
    }
  })
}

/**
 * 格式化备份时间
 * @param {string} isoString - ISO时间字符串
 * @returns {string} 格式化后的时间
 */
function formatBackupTime(isoString) {
  try {
    const date = new Date(isoString)
    const year = date.getFullYear()
    const month = (date.getMonth() + 1).toString().padStart(2, '0')
    const day = date.getDate().toString().padStart(2, '0')
    const hour = date.getHours().toString().padStart(2, '0')
    const minute = date.getMinutes().toString().padStart(2, '0')
    return `${year}-${month}-${day} ${hour}:${minute}`
  } catch (error) {
    return '未知时间'
  }
}

/**
 * 恢复备份
 * @param {string} backupId - 备份ID
 * @returns {Promise<Object>} 操作结果
 */
function restoreBackup(backupId) {
  if (!backupId) {
    return Promise.resolve({ success: false, message: '备份ID无效' })
  }

  const settings = getSettings()

  if (useCloud && settings.useCloud) {
    return callCloud('backupOperations', {
      operation: 'restore',
      data: { backupId }
    }).then(res => res).catch(error => {
      console.error('云端恢复备份失败:', error)
      return restoreLocalBackup(backupId)
    })
  }

  return restoreLocalBackup(backupId)
}

/**
 * 本地恢复备份
 * @param {string} backupId - 备份ID
 * @returns {Promise<Object>} 操作结果
 */
function restoreLocalBackup(backupId) {
  return new Promise((resolve) => {
    try {
      const backups = wx.getStorageSync('backups') || []
      const backup = backups.find(b => b._id === backupId)

      if (backup) {
        wx.setStorageSync(ITEMS_KEY, backup.items || [])
        if (backup.settings) {
          wx.setStorageSync(SETTINGS_KEY, backup.settings)
        }
        resolve({ success: true, restoredItems: backup.items?.length || 0 })
      } else {
        resolve({ success: false, message: '备份不存在' })
      }
    } catch (error) {
      console.error('本地恢复备份失败:', error)
      resolve({ success: false, message: '恢复备份失败' })
    }
  })
}

/**
 * 删除备份
 * @param {string} backupId - 备份ID
 * @returns {Promise<boolean>} 是否删除成功
 */
function deleteBackup(backupId) {
  if (!backupId) {
    return Promise.resolve(false)
  }

  const settings = getSettings()

  if (useCloud && settings.useCloud) {
    return callCloud('backupOperations', {
      operation: 'deleteBackup',
      data: { id: backupId }
    }).then(res => res?.success).catch(error => {
      console.error('云端删除备份失败:', error)
      return deleteLocalBackup(backupId)
    })
  }

  return deleteLocalBackup(backupId)
}

/**
 * 本地删除备份
 * @param {string} backupId - 备份ID
 * @returns {Promise<boolean>} 是否删除成功
 */
function deleteLocalBackup(backupId) {
  return new Promise((resolve) => {
    try {
      let backups = wx.getStorageSync('backups') || []
      backups = backups.filter(b => b._id !== backupId)
      wx.setStorageSync('backups', backups)
      resolve(true)
    } catch (error) {
      console.error('本地删除备份失败:', error)
      resolve(false)
    }
  })
}

/**
 * 清空所有数据
 * @returns {Promise<Object>} 操作结果
 */
function clearAllData() {
  return new Promise((resolve) => {
    try {
      wx.removeStorageSync(ITEMS_KEY)
      wx.removeStorageSync(HISTORY_KEY)
      wx.removeStorageSync(FAVORITES_KEY)
      wx.removeStorageSync('backups')
      resolve({ success: true })
    } catch (error) {
      console.error('清空数据失败:', error)
      resolve({ success: false, message: '清空数据失败' })
    }
  })
}

module.exports = {
  initCloud,
  setUseCloud,
  getSettings,
  saveSettings,
  getItems,
  addItem,
  updateItem,
  deleteItem,
  batchDelete,
  batchUpdate,
  searchItems,
  getItemById,
  getItemsByLocation,
  getExpiredItems,
  getExpiringItems,
  getFreshItems,
  getItemStatus,
  addHistory,
  getHistory,
  getHistoryStats,
  getFavorites,
  addFavorite,
  removeFavorite,
  isFavorite,
  createBackup,
  getBackupList,
  restoreBackup,
  deleteBackup,
  clearAllData
}
