const storage = require('../../utils/storage')

const CATEGORY_COLORS = {
  '蔬菜': '#52C41A',
  '水果': '#FF6B9D',
  '肉类': '#FF4D4F',
  '海鲜': '#1890FF',
  '乳制品': '#FAAD14',
  '饮料': '#722ED1',
  '调味品': '#EB2F96',
  '零食': '#FA8C16',
  '其他': '#8C8C8C'
}

Page({
  data: {
    settings: {
      remindDays: 3,
      subscribeEnabled: false,
      useCloud: true
    },
    totalCount: 0,
    expiredCount: 0,
    expiringCount: 0,
    favoritesCount: 0,
    backupCount: 0,
    categoryStats: [],
    showPicker: false,
    pickerValue: [2],
    remindDaysOptions: [1, 2, 3, 5, 7, 10, 14, 30],
    showBackupModal: false,
    backupList: []
  },

  onLoad: function () {
    this.loadSettings()
    this.loadStats()
  },

  onShow: function () {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 3 })
    }
    this.loadStats()
  },

  loadSettings: function () {
    const settings = storage.getSettings()
    const index = this.data.remindDaysOptions.indexOf(settings.remindDays)
    this.setData({
      settings,
      pickerValue: [index >= 0 ? index : 2]
    })
  },

  loadStats: function () {
    storage.getItems().then(items => {
      const settings = storage.getSettings()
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

      const favorites = storage.getFavorites()

      const categoryCount = {}
      items.forEach(item => {
        const category = item.category || '其他'
        categoryCount[category] = (categoryCount[category] || 0) + 1
      })

      const maxCount = Math.max(...Object.values(categoryCount), 1)
      const categoryStats = Object.entries(categoryCount)
        .map(([category, count]) => ({
          category,
          count,
          percent: Math.round((count / maxCount) * 100),
          color: CATEGORY_COLORS[category] || CATEGORY_COLORS['其他']
        }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 6)

      storage.getBackupList().then(backups => {
        const backupList = backups.map(b => ({
          ...b,
          timeStr: this.formatTime(b.createTime)
        }))

        this.setData({
          totalCount: items.length,
          expiredCount: expiredItems.length,
          expiringCount: expiringItems.length,
          favoritesCount: favorites.length,
          backupCount: backups.length,
          categoryStats,
          backupList
        })
      })
    })
  },

  formatTime: function (time) {
    const date = new Date(time)
    const year = date.getFullYear()
    const month = (date.getMonth() + 1).toString().padStart(2, '0')
    const day = date.getDate().toString().padStart(2, '0')
    const hour = date.getHours().toString().padStart(2, '0')
    const minute = date.getMinutes().toString().padStart(2, '0')
    return `${year}-${month}-${day} ${hour}:${minute}`
  },

  goToHistory: function () {
    wx.navigateTo({ url: '/pages/history/history' })
  },

  goToStats: function () {
    wx.navigateTo({ url: '/pages/stats/stats' })
  },

  goToFavorites: function () {
    wx.navigateTo({ url: '/pages/favorites/favorites' })
  },

  showRemindDaysPicker: function () {
    this.setData({ showPicker: true })
  },

  closePicker: function () {
    this.setData({ showPicker: false })
  },

  onPickerChange: function (e) {
    this.setData({ pickerValue: e.detail.value })
  },

  confirmRemindDays: function () {
    const { pickerValue, remindDaysOptions } = this.data
    const days = remindDaysOptions[pickerValue[0]]
    const settings = { ...this.data.settings, remindDays: days }
    storage.saveSettings(settings)
    this.setData({ settings, showPicker: false })
    wx.showToast({
      title: '设置成功',
      icon: 'success'
    })
    this.loadStats()
  },

  requestSubscribe: function () {
    const tmplIds = ['your_template_id_here']

    wx.requestSubscribeMessage({
      tmplIds: tmplIds,
      success: (res) => {
        if (res[tmplIds[0]] === 'accept') {
          const settings = { ...this.data.settings, subscribeEnabled: true }
          storage.saveSettings(settings)
          this.setData({ settings })
          wx.showToast({
            title: '订阅成功',
            icon: 'success'
          })
        } else {
          wx.showToast({
            title: '您已拒绝订阅',
            icon: 'none'
          })
        }
      },
      fail: () => {
        wx.showToast({
          title: '订阅失败，请稍后重试',
          icon: 'none'
        })
      }
    })
  },

  toggleCloudStorage: function () {
    const useCloud = !this.data.settings.useCloud
    const settings = { ...this.data.settings, useCloud }
    storage.saveSettings(settings)
    storage.setUseCloud(useCloud)
    this.setData({ settings })
    wx.showToast({
      title: useCloud ? '已启用云存储' : '已切换本地存储',
      icon: 'success'
    })
  },

  createBackup: function () {
    wx.showLoading({ title: '创建备份中...' })

    storage.createBackup().then(res => {
      wx.hideLoading()
      if (res.success) {
        wx.showToast({
          title: '备份成功',
          icon: 'success'
        })
        this.loadStats()
      } else {
        wx.showToast({
          title: res.message || '备份失败',
          icon: 'none'
        })
      }
    })
  },

  showBackupList: function () {
    storage.getBackupList().then(backups => {
      const backupList = backups.map(b => ({
        ...b,
        timeStr: this.formatTime(b.createTime)
      }))
      this.setData({
        showBackupModal: true,
        backupList
      })
    })
  },

  closeBackupModal: function () {
    this.setData({ showBackupModal: false })
  },

  restoreBackup: function (e) {
    const backupId = e.currentTarget.dataset.id
    wx.showModal({
      title: '确认恢复',
      content: '恢复备份将覆盖当前数据，确定要恢复吗？',
      success: (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '恢复中...' })

          storage.restoreBackup(backupId).then(result => {
            wx.hideLoading()
            if (result.success) {
              wx.showToast({
                title: `已恢复${result.restoredItems}个物品`,
                icon: 'success'
              })
              this.closeBackupModal()
              this.loadStats()
            } else {
              wx.showToast({
                title: result.message || '恢复失败',
                icon: 'none'
              })
            }
          })
        }
      }
    })
  },

  deleteBackup: function (e) {
    const backupId = e.currentTarget.dataset.id
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这个备份吗？',
      success: (res) => {
        if (res.confirm) {
          storage.deleteBackup(backupId).then(() => {
            wx.showToast({
              title: '已删除',
              icon: 'success'
            })
            this.loadStats()
            this.showBackupList()
          })
        }
      }
    })
  },

  exportData: function () {
    storage.getItems().then(items => {
      if (items.length === 0) {
        wx.showToast({
          title: '暂无数据可导出',
          icon: 'none'
        })
        return
      }

      let content = '物品名称,数量,单位,存放位置,分类,购买日期,过期日期,备注\n'
      items.forEach(item => {
        content += `${item.name},${item.quantity},${item.unit},${item.location},${item.category || ''},${item.buyDate || ''},${item.expireDate},${item.remark || ''}\n`
      })

      wx.setClipboardData({
        data: content,
        success: () => {
          wx.showToast({
            title: '已复制到剪贴板',
            icon: 'success'
          })
        }
      })
    })
  },

  clearExpired: function () {
    const { expiredCount } = this.data
    if (expiredCount === 0) {
      wx.showToast({
        title: '暂无过期物品',
        icon: 'none'
      })
      return
    }

    wx.showModal({
      title: '确认清理',
      content: `确定要清理${expiredCount}件过期物品吗？`,
      success: (res) => {
        if (res.confirm) {
          storage.getItems().then(items => {
            const today = new Date()
            today.setHours(0, 0, 0, 0)
            const freshItems = items.filter(item => {
              const expireDate = new Date(item.expireDate)
              expireDate.setHours(0, 0, 0, 0)
              return expireDate >= today
            })

            storage.batchDelete(
              items.filter(item => {
                const expireDate = new Date(item.expireDate)
                expireDate.setHours(0, 0, 0, 0)
                return expireDate < today
              }).map(item => item._id)
            ).then(() => {
              wx.showToast({
                title: '清理完成',
                icon: 'success'
              })
              this.loadStats()
            })
          })
        }
      }
    })
  },

  clearAllData: function () {
    wx.showModal({
      title: '危险操作',
      content: '确定要清空所有数据吗？此操作不可恢复！',
      confirmText: '确定清空',
      confirmColor: '#f44336',
      success: (res) => {
        if (res.confirm) {
          wx.clearStorageSync()
          wx.showToast({
            title: '已清空所有数据',
            icon: 'success'
          })
          this.loadSettings()
          this.loadStats()
        }
      }
    })
  },

  showAbout: function () {
    wx.showModal({
      title: '关于鲜小库',
      content: '鲜小库是一款家庭库存与保质期提醒小程序，致力于用最轻量的方式解决用户录入疲劳和物品遗忘痛点。\n\n版本：1.0.0\n\n功能特点：\n• 三色状态区分物品状态\n• 极速录入，3秒入库\n• 按物理位置分类管理\n• 智能过期提醒\n• 消费历史记录\n• 数据统计分析\n• 云端数据备份',
      showCancel: false,
      confirmText: '知道了'
    })
  }
})
