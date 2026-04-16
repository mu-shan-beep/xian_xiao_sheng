const storage = require('../../utils/storage')

Page({
  data: {
    favorites: [],
    categories: ['蔬菜', '水果', '肉类', '海鲜', '乳制品', '饮料', '调味品', '零食', '其他'],
    locations: ['冷藏', '冷冻', '常温'],
    locationIcons: {
      '冷藏': '🧊',
      '冷冻': '❄️',
      '常温': '🌡️'
    },
    showModal: false,
    editMode: false,
    formData: {
      name: '',
      category: '其他',
      defaultLocation: '冷藏',
      defaultDays: 7
    }
  },

  onLoad: function () {
    this.loadFavorites()
  },

  onShow: function () {
    this.loadFavorites()
  },

  loadFavorites: function () {
    const favorites = storage.getFavorites()
    this.setData({ favorites })
  },

  useFavorite: function (e) {
    const item = e.currentTarget.dataset.item
    const pages = getCurrentPages()
    const prevPage = pages[pages.length - 2]

    if (prevPage && prevPage.selectQuickItem) {
      prevPage.selectQuickItem({ currentTarget: { dataset: { item } } })
    }

    wx.navigateBack()
  },

  editFavorite: function (e) {
    const item = e.currentTarget.dataset.item
    this.setData({
      showModal: true,
      editMode: true,
      formData: {
        originalName: item.name,
        name: item.name,
        category: item.category || '其他',
        defaultLocation: item.defaultLocation || '冷藏',
        defaultDays: item.defaultDays || 7
      }
    })
  },

  removeFavorite: function (e) {
    const name = e.currentTarget.dataset.name
    wx.showModal({
      title: '确认删除',
      content: `确定要取消收藏 ${name} 吗？`,
      success: (res) => {
        if (res.confirm) {
          storage.removeFavorite(name)
          this.loadFavorites()
          wx.showToast({
            title: '已取消收藏',
            icon: 'success'
          })
        }
      }
    })
  },

  addCustomFavorite: function () {
    this.setData({
      showModal: true,
      editMode: false,
      formData: {
        name: '',
        category: '其他',
        defaultLocation: '冷藏',
        defaultDays: 7
      }
    })
  },

  closeModal: function () {
    this.setData({ showModal: false })
  },

  onNameInput: function (e) {
    this.setData({ 'formData.name': e.detail.value })
  },

  selectCategory: function (e) {
    const category = e.currentTarget.dataset.category
    this.setData({ 'formData.category': category })
  },

  selectLocation: function (e) {
    const location = e.currentTarget.dataset.location
    this.setData({ 'formData.defaultLocation': location })
  },

  onDaysInput: function (e) {
    const value = parseInt(e.detail.value) || 7
    this.setData({ 'formData.defaultDays': value })
  },

  saveFavorite: function () {
    const { formData, editMode } = this.data

    if (!formData.name.trim()) {
      wx.showToast({ title: '请输入物品名称', icon: 'none' })
      return
    }

    if (editMode && formData.originalName !== formData.name) {
      storage.removeFavorite(formData.originalName)
    }

    storage.addFavorite({
      name: formData.name,
      category: formData.category,
      defaultLocation: formData.defaultLocation,
      defaultDays: formData.defaultDays
    })

    wx.showToast({
      title: '保存成功',
      icon: 'success'
    })

    this.closeModal()
    this.loadFavorites()
  }
})
