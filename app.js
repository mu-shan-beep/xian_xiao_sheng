App({
  onLaunch: function () {
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力')
    } else {
      wx.cloud.init({
        env: 'your-env-id',
        traceUser: true
      })
    }

    this.checkExpiredItems()
    this.initDefaultSettings()
  },

  onShow: function () {
    this.checkExpiredItems()
  },

  initDefaultSettings: function () {
    const settings = wx.getStorageSync('settings')
    if (!settings) {
      const defaultSettings = {
        remindDays: 3,
        subscribeEnabled: false,
        useCloud: true,
        sortBy: 'expireDate',
        sortOrder: 'asc'
      }
      wx.setStorageSync('settings', defaultSettings)
    }
  },

  checkExpiredItems: function () {
    const storage = require('./utils/storage')
    const settings = storage.getSettings()

    storage.getItems().then(items => {
      const today = new Date()
      today.setHours(0, 0, 0, 0)

      const expiredItems = items.filter(item => {
        const expireDate = new Date(item.expireDate)
        expireDate.setHours(0, 0, 0, 0)
        return expireDate < today
      })

      const expiringItems = items.filter(item => {
        const expireDate = new Date(item.expireDate)
        expireDate.setHours(0, 0, 0, 0)
        const diffDays = Math.ceil((expireDate - today) / (1000 * 60 * 60 * 24))
        return diffDays >= 0 && diffDays <= settings.remindDays
      })

      if (expiredItems.length > 0 || expiringItems.length > 0) {
        const expiredNames = expiredItems.map(item => item.name).join('、')
        const expiringNames = expiringItems.map(item => item.name).join('、')

        let content = ''
        if (expiredItems.length > 0) {
          content += `已过期：${expiredNames}\n`
        }
        if (expiringItems.length > 0) {
          content += `即将过期：${expiringNames}`
        }

        wx.showModal({
          title: '保质期提醒',
          content: content.trim(),
          showCancel: false,
          confirmText: '知道了'
        })
      }
    })
  },

  globalData: {
    userInfo: null,
    locations: ['冷藏', '冷冻', '常温'],
    categories: ['蔬菜', '水果', '肉类', '海鲜', '乳制品', '饮料', '调味品', '零食', '其他'],
    categoryExpireDays: {
      '蔬菜': 5,
      '水果': 7,
      '肉类': 30,
      '海鲜': 7,
      '乳制品': 14,
      '饮料': 180,
      '调味品': 365,
      '零食': 90,
      '其他': 30
    }
  }
})
