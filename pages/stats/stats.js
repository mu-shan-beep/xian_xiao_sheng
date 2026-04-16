const storage = require('../../utils/storage')

Page({
  data: {
    stats: {
      eatCount: 0,
      discardCount: 0,
      total: 0,
      wasteRate: 0
    },
    categoryStats: [],
    inventoryStats: {
      total: 0,
      expired: 0,
      expiring: 0,
      fresh: 0
    },
    locationStats: []
  },

  onLoad: function () {
    this.loadStats()
  },

  onShow: function () {
    this.loadStats()
  },

  loadStats: function () {
    this.loadHistoryStats()
    this.loadInventoryStats()
  },

  loadHistoryStats: function () {
    storage.getHistoryStats().then(stats => {
      const categoryStatsObj = stats.categoryStats || {}
      const categoryStats = Object.keys(categoryStatsObj).map(name => ({
        name,
        count: categoryStatsObj[name]
      })).sort((a, b) => b.count - a.count)

      const maxCount = categoryStats.length > 0 ? categoryStats[0].count : 1
      categoryStats.forEach(item => {
        item.percent = Math.round((item.count / maxCount) * 100)
      })

      this.setData({ stats, categoryStats })
    })
  },

  loadInventoryStats: function () {
    const settings = storage.getSettings()

    storage.getItems().then(items => {
      const today = new Date()
      today.setHours(0, 0, 0, 0)

      let expired = 0
      let expiring = 0
      let fresh = 0

      items.forEach(item => {
        const expireDate = new Date(item.expireDate)
        expireDate.setHours(0, 0, 0, 0)
        const diffDays = Math.ceil((expireDate - today) / (1000 * 60 * 60 * 24))

        if (diffDays < 0) {
          expired++
        } else if (diffDays <= settings.remindDays) {
          expiring++
        } else {
          fresh++
        }
      })

      const locationCount = {
        '冷藏': 0,
        '冷冻': 0,
        '常温': 0
      }

      items.forEach(item => {
        if (locationCount[item.location] !== undefined) {
          locationCount[item.location]++
        }
      })

      const total = items.length
      const locationStats = Object.keys(locationCount).map(name => ({
        name,
        icon: name === '冷藏' ? '🧊' : name === '冷冻' ? '❄️' : '🌡️',
        count: locationCount[name],
        percent: total > 0 ? Math.round((locationCount[name] / total) * 100) : 0
      }))

      this.setData({
        inventoryStats: {
          total,
          expired,
          expiring,
          fresh
        },
        locationStats
      })
    })
  }
})
