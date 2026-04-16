const storage = require('../../utils/storage')

const PAGE_SIZE = 20

Page({
  data: {
    currentTab: 'expired',
    expiredList: [],
    expiringList: [],
    freshList: [],
    currentList: [],
    expiredCount: 0,
    expiringCount: 0,
    freshCount: 0,
    searchKeyword: '',
    showSortPanel: false,
    sortBy: 'expireDate',
    sortOrder: 'asc',
    loading: false,
    actionLoading: false,
    pageIndex: 1,
    hasMore: true,
    allExpiredItems: [],
    allExpiringItems: [],
    allFreshItems: [],
    batchMode: false,
    selectedIds: [],
    isAllSelected: false
  },

  onLoad: function () {
    this.loadItems()
  },

  onShow: function () {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 0 })
    }
    this.loadItems()
  },

  loadItems: function () {
    if (this.data.loading) return

    this.setData({ loading: true })

    const settings = storage.getSettings()
    const { sortBy, sortOrder } = this.data

    storage.getItems({ sortBy, sortOrder }).then(items => {
      const expiredItems = []
      const expiringItems = []
      const freshItems = []

      items.forEach(item => {
        const statusInfo = storage.getItemStatus(item.expireDate)
        const expireDate = new Date(item.expireDate)
        const buyDate = item.buyDate ? new Date(item.buyDate) : null

        const processedItem = {
          ...item,
          statusInfo,
          expireDateStr: this.formatDate(expireDate),
          buyDateStr: buyDate ? this.formatDate(buyDate) : '',
          isFavorite: storage.isFavorite(item.name)
        }

        if (statusInfo.status === 'expired') {
          expiredItems.push(processedItem)
        } else if (statusInfo.status === 'expiring' || statusInfo.diffDays <= settings.remindDays) {
          expiringItems.push(processedItem)
        } else {
          freshItems.push(processedItem)
        }
      })

      this.setData({
        allExpiredItems: expiredItems,
        allExpiringItems: expiringItems,
        allFreshItems: freshItems,
        expiredCount: expiredItems.length,
        expiringCount: expiringItems.length,
        freshCount: freshItems.length,
        loading: false,
        pageIndex: 1,
        hasMore: true,
        batchMode: false,
        selectedIds: [],
        isAllSelected: false
      })

      this.loadCurrentPage()
    }).catch(error => {
      console.error('加载物品失败:', error)
      this.setData({ loading: false })
      wx.showToast({
        title: '加载失败，请重试',
        icon: 'none'
      })
    })
  },

  loadCurrentPage: function () {
    const { currentTab, pageIndex, searchKeyword } = this.data
    let allItems = []

    switch (currentTab) {
      case 'expired':
        allItems = this.data.allExpiredItems
        break
      case 'expiring':
        allItems = this.data.allExpiringItems
        break
      case 'fresh':
        allItems = this.data.allFreshItems
        break
    }

    if (searchKeyword) {
      allItems = allItems.filter(item =>
        item.name.toLowerCase().includes(searchKeyword.toLowerCase())
      )
    }

    const startIndex = 0
    const endIndex = pageIndex * PAGE_SIZE
    const currentList = allItems.slice(startIndex, endIndex)
    const hasMore = endIndex < allItems.length

    this.setData({
      currentList,
      hasMore
    })
  },

  loadMore: function () {
    const { loading, hasMore, pageIndex } = this.data

    if (loading || !hasMore) return

    this.setData({
      pageIndex: pageIndex + 1
    })

    this.loadCurrentPage()
  },

  onReachBottom: function () {
    this.loadMore()
  },

  formatDate: function (date) {
    const year = date.getFullYear()
    const month = (date.getMonth() + 1).toString().padStart(2, '0')
    const day = date.getDate().toString().padStart(2, '0')
    return `${year}-${month}-${day}`
  },

  switchTab: function (e) {
    const tab = e.currentTarget.dataset.tab
    this.setData({
      currentTab: tab,
      pageIndex: 1,
      hasMore: true,
      batchMode: false,
      selectedIds: [],
      isAllSelected: false
    })
    this.loadCurrentPage()
  },

  onSearchInput: function (e) {
    this.setData({
      searchKeyword: e.detail.value,
      pageIndex: 1,
      batchMode: false,
      selectedIds: []
    })
    this.loadCurrentPage()
  },

  doSearch: function () {
    this.setData({ pageIndex: 1 })
    this.loadCurrentPage()
  },

  clearSearch: function () {
    this.setData({
      searchKeyword: '',
      pageIndex: 1
    })
    this.loadCurrentPage()
  },

  toggleSortPanel: function () {
    this.setData({ showSortPanel: !this.data.showSortPanel })
  },

  changeSort: function (e) {
    const sortBy = e.currentTarget.dataset.by
    this.setData({ sortBy, showSortPanel: false })
    this.loadItems()
  },

  changeOrder: function (e) {
    const sortOrder = e.currentTarget.dataset.order
    this.setData({ sortOrder, showSortPanel: false })
    this.loadItems()
  },

  toggleBatchMode: function () {
    const { batchMode } = this.data
    this.setData({
      batchMode: !batchMode,
      selectedIds: [],
      isAllSelected: false
    })
  },

  toggleSelectItem: function (e) {
    const id = e.currentTarget.dataset.id
    const { selectedIds, currentList } = this.data
    const index = selectedIds.indexOf(id)

    if (index > -1) {
      selectedIds.splice(index, 1)
    } else {
      selectedIds.push(id)
    }

    const isAllSelected = selectedIds.length === currentList.length

    this.setData({
      selectedIds: [...selectedIds],
      isAllSelected
    })
  },

  toggleSelectAll: function () {
    const { isAllSelected, currentList } = this.data

    if (isAllSelected) {
      this.setData({
        selectedIds: [],
        isAllSelected: false
      })
    } else {
      const allIds = currentList.map(item => item._id)
      this.setData({
        selectedIds: allIds,
        isAllSelected: true
      })
    }
  },

  handleEat: function (e) {
    const item = e.currentTarget.dataset.item
    wx.showModal({
      title: '确认操作',
      content: `确认吃掉 ${item.name}？`,
      confirmText: '确认',
      cancelText: '取消',
      confirmColor: '#52C41A',
      success: (res) => {
        if (res.confirm) {
          this.consumeItem(item, 'eat')
        }
      }
    })
  },

  handleDiscard: function (e) {
    const item = e.currentTarget.dataset.item
    wx.showModal({
      title: '确认操作',
      content: `确认丢弃 ${item.name}？`,
      confirmText: '确认',
      cancelText: '取消',
      confirmColor: '#FF4D4F',
      success: (res) => {
        if (res.confirm) {
          this.consumeItem(item, 'discard')
        }
      }
    })
  },

  consumeItem: function (item, action) {
    if (this.data.actionLoading) return

    this.setData({ actionLoading: true })

    wx.showLoading({ title: '处理中...', mask: true })

    const historyRecord = {
      name: item.name,
      action: action,
      quantity: 1,
      unit: item.unit,
      category: item.category,
      location: item.location
    }

    storage.addHistory(historyRecord).catch(error => {
      console.error('记录历史失败:', error)
    })

    const operation = item.quantity > 1
      ? storage.updateItem(item._id, { quantity: item.quantity - 1 })
      : storage.deleteItem(item._id)

    operation.then(() => {
      wx.hideLoading()
      wx.showToast({
        title: action === 'eat' ? '已记录食用' : '已记录丢弃',
        icon: 'success',
        duration: 1500
      })
      this.setData({ actionLoading: false })
      this.loadItems()
    }).catch(error => {
      wx.hideLoading()
      console.error('操作失败:', error)
      wx.showToast({
        title: '操作失败，请重试',
        icon: 'none',
        duration: 2000
      })
      this.setData({ actionLoading: false })
    })
  },

  batchEat: function () {
    this.batchConsume('eat')
  },

  batchDiscard: function () {
    this.batchConsume('discard')
  },

  batchConsume: function (action) {
    const { selectedIds, currentList } = this.data

    if (selectedIds.length === 0) {
      wx.showToast({
        title: '请选择物品',
        icon: 'none'
      })
      return
    }

    const actionText = action === 'eat' ? '吃掉' : '丢弃'
    wx.showModal({
      title: '确认操作',
      content: `确认批量${actionText} ${selectedIds.length} 个物品？`,
      confirmText: '确认',
      cancelText: '取消',
      confirmColor: action === 'eat' ? '#52C41A' : '#FF4D4F',
      success: (res) => {
        if (res.confirm) {
          this.doBatchConsume(selectedIds, action, currentList)
        }
      }
    })
  },

  doBatchConsume: function (ids, action, items) {
    if (this.data.actionLoading) return

    this.setData({ actionLoading: true })
    wx.showLoading({ title: '处理中...', mask: true })

    const promises = ids.map(id => {
      const item = items.find(i => i._id === id)
      if (!item) return Promise.resolve()

      const historyRecord = {
        name: item.name,
        action: action,
        quantity: 1,
        unit: item.unit,
        category: item.category,
        location: item.location
      }

      storage.addHistory(historyRecord).catch(error => {
        console.error('记录历史失败:', error)
      })

      return storage.deleteItem(id)
    })

    Promise.all(promises).then(() => {
      wx.hideLoading()
      wx.showToast({
        title: action === 'eat' ? '已批量记录食用' : '已批量记录丢弃',
        icon: 'success',
        duration: 1500
      })
      this.setData({
        actionLoading: false,
        batchMode: false,
        selectedIds: [],
        isAllSelected: false
      })
      this.loadItems()
    }).catch(error => {
      wx.hideLoading()
      console.error('批量操作失败:', error)
      wx.showToast({
        title: '操作失败，请重试',
        icon: 'none',
        duration: 2000
      })
      this.setData({ actionLoading: false })
    })
  },

  onPullDownRefresh: function () {
    this.loadItems()
    wx.stopPullDownRefresh()
  }
})
