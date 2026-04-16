const storage = require('../../utils/storage')

Page({
  data: {
    historyList: [],
    currentFilter: 'all',
    page: 1,
    pageSize: 20,
    hasMore: true
  },

  onLoad: function () {
    this.loadHistory()
  },

  onShow: function () {
    this.loadHistory()
  },

  loadHistory: function () {
    const { currentFilter, page, pageSize } = this.data

    storage.getHistory({
      action: currentFilter === 'all' ? undefined : currentFilter,
      page,
      pageSize
    }).then(res => {
      const historyList = res.data.map(item => ({
        ...item,
        timeStr: this.formatTime(item.createTime)
      }))

      this.setData({
        historyList: page === 1 ? historyList : [...this.data.historyList, ...historyList],
        hasMore: res.pagination.page < res.pagination.totalPages
      })
    })
  },

  formatTime: function (time) {
    const date = new Date(time)
    const now = new Date()
    const diff = now - date

    if (diff < 60000) {
      return '刚刚'
    } else if (diff < 3600000) {
      return Math.floor(diff / 60000) + '分钟前'
    } else if (diff < 86400000) {
      return Math.floor(diff / 3600000) + '小时前'
    } else if (diff < 604800000) {
      return Math.floor(diff / 86400000) + '天前'
    } else {
      const year = date.getFullYear()
      const month = (date.getMonth() + 1).toString().padStart(2, '0')
      const day = date.getDate().toString().padStart(2, '0')
      return `${year}-${month}-${day}`
    }
  },

  filterHistory: function (e) {
    const filter = e.currentTarget.dataset.filter
    this.setData({
      currentFilter: filter,
      page: 1,
      historyList: []
    })
    this.loadHistory()
  },

  loadMore: function () {
    if (this.data.hasMore) {
      this.setData({ page: this.data.page + 1 })
      this.loadHistory()
    }
  },

  goToStats: function () {
    wx.navigateTo({ url: '/pages/stats/stats' })
  }
})
