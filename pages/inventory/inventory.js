const storage = require('../../utils/storage')

Page({
  data: {
    loading: true,
    locations: ['冷藏', '冷冻', '常温'],
    locationIcons: {
      '冷藏': '🧊',
      '冷冻': '❄️',
      '常温': '🌡️'
    },
    units: ['个', '份', '袋', '盒', '瓶', '斤', '克'],
    currentLocation: '冷藏',
    allItems: [],
    itemList: [],
    locationList: [],
    searchKeyword: '',
    batchMode: false,
    selectedIds: [],
    isAllSelected: false,
    showModal: false,
    showMoveModal: false,
    editData: {},
    today: ''
  },

  onLoad: function () {
    this.setData({
      today: this.formatDate(new Date())
    })
  },

  onShow: function () {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 2 })
    }
    this.loadItems()
  },

  formatDate: function (date) {
    const year = date.getFullYear()
    const month = (date.getMonth() + 1).toString().padStart(2, '0')
    const day = date.getDate().toString().padStart(2, '0')
    return `${year}-${month}-${day}`
  },

  loadItems: function () {
    this.setData({ loading: true })

    storage.getItems().then(items => {
      const locationList = this.data.locations.map(loc => {
        const count = items.filter(item => item.location === loc).length
        return {
          location: loc,
          icon: this.data.locationIcons[loc],
          count
        }
      })

      const allItems = items.map(item => {
        const statusInfo = storage.getItemStatus(item.expireDate)
        return {
          ...item,
          statusInfo,
          expireDateStr: this.formatDate(new Date(item.expireDate))
        }
      })

      this.setData({
        allItems,
        locationList,
        loading: false
      })

      this.filterByLocation()
    }).catch(error => {
      console.error('加载物品失败:', error)
      this.setData({ loading: false })
      wx.showToast({
        title: '加载失败，请重试',
        icon: 'none'
      })
    })
  },

  filterByLocation: function () {
    const { currentLocation, allItems, searchKeyword } = this.data
    let itemList = allItems.filter(item => item.location === currentLocation)

    if (searchKeyword) {
      itemList = itemList.filter(item =>
        item.name.toLowerCase().includes(searchKeyword.toLowerCase())
      )
    }

    this.setData({ itemList })
  },

  switchLocation: function (e) {
    const location = e.currentTarget.dataset.location
    this.setData({
      currentLocation: location,
      batchMode: false,
      selectedIds: [],
      isAllSelected: false
    })
    this.filterByLocation()
  },

  onSearchInput: function (e) {
    this.setData({ searchKeyword: e.detail.value })
    this.filterByLocation()
  },

  doSearch: function () {
    this.filterByLocation()
  },

  clearSearch: function () {
    this.setData({ searchKeyword: '' })
    this.filterByLocation()
  },

  toggleBatchMode: function () {
    const { batchMode } = this.data
    this.setData({
      batchMode: !batchMode,
      selectedIds: [],
      isAllSelected: false
    })
  },

  toggleSelectAll: function () {
    const { isAllSelected, itemList } = this.data
    if (isAllSelected) {
      this.setData({
        selectedIds: [],
        isAllSelected: false
      })
    } else {
      const allIds = itemList.map(item => item._id)
      this.setData({
        selectedIds: allIds,
        isAllSelected: true
      })
    }
  },

  toggleSelectItem: function (e) {
    const id = e.currentTarget.dataset.id
    const { selectedIds, itemList } = this.data
    const index = selectedIds.indexOf(id)

    if (index > -1) {
      selectedIds.splice(index, 1)
    } else {
      selectedIds.push(id)
    }

    const isAllSelected = selectedIds.length === itemList.length

    this.setData({
      selectedIds: [...selectedIds],
      isAllSelected
    })
  },

  showEditModal: function (e) {
    const id = e.currentTarget.dataset.id
    const item = this.data.allItems.find(i => i._id === id)
    if (!item) return

    this.setData({
      showModal: true,
      editData: {
        _id: item._id,
        name: item.name,
        location: item.location,
        quantity: item.quantity,
        unit: item.unit,
        expireDate: item.expireDate,
        remark: item.remark || ''
      }
    })
  },

  closeModal: function () {
    this.setData({ showModal: false })
  },

  selectEditLocation: function (e) {
    const location = e.currentTarget.dataset.location
    this.setData({ 'editData.location': location })
  },

  decreaseEditQty: function () {
    const { quantity } = this.data.editData
    if (quantity > 1) {
      this.setData({ 'editData.quantity': quantity - 1 })
    }
  },

  increaseEditQty: function () {
    const { quantity } = this.data.editData
    this.setData({ 'editData.quantity': quantity + 1 })
  },

  onEditQtyInput: function (e) {
    const value = parseInt(e.detail.value) || 1
    this.setData({ 'editData.quantity': value > 0 ? value : 1 })
  },

  selectEditUnit: function (e) {
    const unit = e.currentTarget.dataset.unit
    this.setData({ 'editData.unit': unit })
  },

  onEditDateChange: function (e) {
    this.setData({ 'editData.expireDate': e.detail.value })
  },

  onEditRemarkInput: function (e) {
    this.setData({ 'editData.remark': e.detail.value })
  },

  confirmEdit: function () {
    const { editData } = this.data

    wx.showLoading({ title: '保存中...', mask: true })

    storage.updateItem(editData._id, {
      location: editData.location,
      quantity: editData.quantity,
      unit: editData.unit,
      expireDate: editData.expireDate,
      remark: editData.remark
    }).then(() => {
      wx.hideLoading()
      wx.showToast({
        title: '保存成功',
        icon: 'success'
      })
      this.setData({ showModal: false })
      this.loadItems()
    }).catch(error => {
      wx.hideLoading()
      console.error('保存失败:', error)
      wx.showToast({
        title: '保存失败，请重试',
        icon: 'none'
      })
    })
  },

  batchMove: function () {
    const { selectedIds } = this.data
    if (selectedIds.length === 0) {
      wx.showToast({
        title: '请选择物品',
        icon: 'none'
      })
      return
    }
    this.setData({ showMoveModal: true })
  },

  closeMoveModal: function () {
    this.setData({ showMoveModal: false })
  },

  moveToLocation: function (e) {
    const location = e.currentTarget.dataset.location
    const { selectedIds } = this.data

    wx.showLoading({ title: '移动中...', mask: true })

    storage.batchUpdate(selectedIds, { location }).then(() => {
      wx.hideLoading()
      wx.showToast({
        title: '移动成功',
        icon: 'success'
      })
      this.setData({
        showMoveModal: false,
        batchMode: false,
        selectedIds: [],
        isAllSelected: false
      })
      this.loadItems()
    }).catch(error => {
      wx.hideLoading()
      console.error('移动失败:', error)
      wx.showToast({
        title: '移动失败，请重试',
        icon: 'none'
      })
    })
  },

  batchDelete: function () {
    const { selectedIds } = this.data
    if (selectedIds.length === 0) {
      wx.showToast({
        title: '请选择物品',
        icon: 'none'
      })
      return
    }

    wx.showModal({
      title: '确认删除',
      content: `确定要删除 ${selectedIds.length} 个物品吗？`,
      confirmColor: '#FF4D4F',
      success: (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '删除中...', mask: true })

          storage.batchDelete(selectedIds).then(() => {
            wx.hideLoading()
            wx.showToast({
              title: '删除成功',
              icon: 'success'
            })
            this.setData({
              batchMode: false,
              selectedIds: [],
              isAllSelected: false
            })
            this.loadItems()
          }).catch(error => {
            wx.hideLoading()
            console.error('删除失败:', error)
            wx.showToast({
              title: '删除失败，请重试',
              icon: 'none'
            })
          })
        }
      }
    })
  },

  onPullDownRefresh: function () {
    this.loadItems()
    wx.stopPullDownRefresh()
  }
})
