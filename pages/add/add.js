const storage = require('../../utils/storage')
const app = getApp()

Page({
  data: {
    loading: true,
    categories: ['蔬菜', '水果', '肉类', '海鲜', '乳制品', '饮料', '调味品', '零食', '其他'],
    currentCategory: '蔬菜',
    locations: ['冷藏', '冷冻', '常温'],
    locationIcons: {
      '冷藏': '🧊',
      '冷冻': '❄️',
      '常温': '🌡️'
    },
    units: ['个', '份', '袋', '盒', '瓶', '斤', '克'],
    quickDates: [
      { label: '3天后', days: 3 },
      { label: '7天后', days: 7 },
      { label: '14天后', days: 14 },
      { label: '30天后', days: 30 }
    ],
    quickItems: [],
    allItems: [
      { name: '西红柿', icon: '🍅', category: '蔬菜' },
      { name: '黄瓜', icon: '🥒', category: '蔬菜' },
      { name: '胡萝卜', icon: '🥕', category: '蔬菜' },
      { name: '土豆', icon: '🥔', category: '蔬菜' },
      { name: '茄子', icon: '🍆', category: '蔬菜' },
      { name: '玉米', icon: '🌽', category: '蔬菜' },
      { name: '西兰花', icon: '🥦', category: '蔬菜' },
      { name: '青椒', icon: '🌶️', category: '蔬菜' },
      { name: '苹果', icon: '🍎', category: '水果' },
      { name: '香蕉', icon: '🍌', category: '水果' },
      { name: '橙子', icon: '🍊', category: '水果' },
      { name: '葡萄', icon: '🍇', category: '水果' },
      { name: '西瓜', icon: '🍉', category: '水果' },
      { name: '草莓', icon: '🍓', category: '水果' },
      { name: '桃子', icon: '🍑', category: '水果' },
      { name: '梨', icon: '🍐', category: '水果' },
      { name: '猪肉', icon: '🥩', category: '肉类' },
      { name: '牛肉', icon: '🥩', category: '肉类' },
      { name: '鸡肉', icon: '🍗', category: '肉类' },
      { name: '羊肉', icon: '🥩', category: '肉类' },
      { name: '鱼', icon: '🐟', category: '海鲜' },
      { name: '虾', icon: '🦐', category: '海鲜' },
      { name: '螃蟹', icon: '🦀', category: '海鲜' },
      { name: '牛奶', icon: '🥛', category: '乳制品' },
      { name: '酸奶', icon: '🥛', category: '乳制品' },
      { name: '奶酪', icon: '🧀', category: '乳制品' },
      { name: '鸡蛋', icon: '🥚', category: '乳制品' },
      { name: '可乐', icon: '🥤', category: '饮料' },
      { name: '果汁', icon: '🧃', category: '饮料' },
      { name: '啤酒', icon: '🍺', category: '饮料' },
      { name: '酱油', icon: '🍶', category: '调味品' },
      { name: '醋', icon: '🍶', category: '调味品' },
      { name: '油', icon: '🫒', category: '调味品' },
      { name: '薯片', icon: '🍟', category: '零食' },
      { name: '饼干', icon: '🍪', category: '零食' },
      { name: '巧克力', icon: '🍫', category: '零食' },
      { name: '面包', icon: '🍞', category: '其他' },
      { name: '蛋糕', icon: '🎂', category: '其他' },
      { name: '米饭', icon: '🍚', category: '其他' }
    ],
    filteredItems: [],
    selectedItems: [],
    showModal: false,
    modalTitle: '',
    customName: '',
    today: '',
    favoritesCount: 0,
    recommendedDays: null,
    submitting: false,
    formData: {
      name: '',
      category: '',
      location: '冷藏',
      quantity: 1,
      unit: '个',
      buyDate: '',
      expireDate: '',
      remark: '',
      isFavorite: false
    }
  },

  onLoad: function () {
    this.setData({
      today: this.formatDate(new Date())
    })
    setTimeout(() => {
      this.filterItems()
      this.loadQuickItems()
      this.loadFavoritesCount()
      this.setData({ loading: false })
    }, 300)
  },

  onShow: function () {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 1 })
    }
    this.loadQuickItems()
    this.loadFavoritesCount()
    this.markFavorites()
  },

  formatDate: function (date) {
    const year = date.getFullYear()
    const month = (date.getMonth() + 1).toString().padStart(2, '0')
    const day = date.getDate().toString().padStart(2, '0')
    return `${year}-${month}-${day}`
  },

  loadQuickItems: function () {
    const favorites = storage.getFavorites()
    const defaultQuickItems = [
      { name: '牛奶', icon: '🥛', category: '乳制品', defaultLocation: '冷藏', defaultDays: 7 },
      { name: '鸡蛋', icon: '🥚', category: '乳制品', defaultLocation: '冷藏', defaultDays: 14 },
      { name: '面包', icon: '🍞', category: '其他', defaultLocation: '常温', defaultDays: 3 },
      { name: '苹果', icon: '🍎', category: '水果', defaultLocation: '冷藏', defaultDays: 7 },
      { name: '香蕉', icon: '🍌', category: '水果', defaultLocation: '常温', defaultDays: 3 },
      { name: '猪肉', icon: '🥩', category: '肉类', defaultLocation: '冷冻', defaultDays: 30 },
      { name: '青菜', icon: '🥬', category: '蔬菜', defaultLocation: '冷藏', defaultDays: 3 },
      { name: '酸奶', icon: '🥛', category: '乳制品', defaultLocation: '冷藏', defaultDays: 7 }
    ]

    const quickItems = defaultQuickItems.map(item => ({
      ...item,
      isFavorite: favorites.some(f => f.name === item.name)
    }))

    this.setData({ quickItems })
  },

  loadFavoritesCount: function () {
    const favorites = storage.getFavorites()
    this.setData({ favoritesCount: favorites.length })
  },

  markFavorites: function () {
    const favorites = storage.getFavorites()
    const { allItems, filteredItems } = this.data

    const markedAllItems = allItems.map(item => ({
      ...item,
      isFavorite: favorites.some(f => f.name === item.name)
    }))

    const markedFilteredItems = filteredItems.map(item => ({
      ...item,
      isFavorite: favorites.some(f => f.name === item.name)
    }))

    this.setData({ allItems: markedAllItems, filteredItems: markedFilteredItems })
  },

  filterItems: function () {
    const { currentCategory, allItems } = this.data
    const filtered = allItems.filter(item => item.category === currentCategory)
    this.setData({ filteredItems: filtered })
    this.markFavorites()
  },

  selectCategory: function (e) {
    const category = e.currentTarget.dataset.category
    this.setData({ currentCategory: category })
    this.filterItems()
  },

  getRecommendedDays: function (category) {
    const categoryExpireDays = app.globalData.categoryExpireDays || {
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
    return categoryExpireDays[category] || 7
  },

  selectQuickItem: function (e) {
    const item = e.currentTarget.dataset.item
    const defaultDate = new Date()
    defaultDate.setDate(defaultDate.getDate() + item.defaultDays)

    this.setData({
      showModal: true,
      modalTitle: '录入 ' + item.name,
      recommendedDays: item.defaultDays,
      formData: {
        name: item.name,
        category: item.category,
        location: item.defaultLocation,
        quantity: 1,
        unit: '个',
        buyDate: '',
        expireDate: this.formatDate(defaultDate),
        remark: '',
        isFavorite: storage.isFavorite(item.name)
      }
    })
  },

  toggleItem: function (e) {
    const item = e.currentTarget.dataset.item
    const recommendedDays = this.getRecommendedDays(item.category)
    const defaultDate = new Date()
    defaultDate.setDate(defaultDate.getDate() + recommendedDays)

    this.setData({
      showModal: true,
      modalTitle: '录入 ' + item.name,
      recommendedDays: recommendedDays,
      formData: {
        name: item.name,
        category: item.category,
        location: '冷藏',
        quantity: 1,
        unit: '个',
        buyDate: '',
        expireDate: this.formatDate(defaultDate),
        remark: '',
        isFavorite: storage.isFavorite(item.name)
      }
    })
  },

  onCustomNameInput: function (e) {
    this.setData({ customName: e.detail.value })
  },

  openCustomModal: function () {
    const { customName } = this.data
    if (!customName.trim()) {
      wx.showToast({ title: '请输入物品名称', icon: 'none' })
      return
    }

    const defaultDate = new Date()
    defaultDate.setDate(defaultDate.getDate() + 7)

    this.setData({
      showModal: true,
      modalTitle: '录入 ' + customName,
      recommendedDays: 7,
      formData: {
        name: customName,
        category: '其他',
        location: '冷藏',
        quantity: 1,
        unit: '个',
        buyDate: '',
        expireDate: this.formatDate(defaultDate),
        remark: '',
        isFavorite: false
      },
      customName: ''
    })
  },

  closeModal: function () {
    if (this.data.submitting) return
    this.setData({ showModal: false, recommendedDays: null })
  },

  toggleFavorite: function () {
    const { formData } = this.data
    this.setData({ 'formData.isFavorite': !formData.isFavorite })
  },

  selectFormCategory: function (e) {
    const category = e.currentTarget.dataset.category
    const recommendedDays = this.getRecommendedDays(category)
    this.setData({
      'formData.category': category,
      recommendedDays
    })
  },

  selectLocation: function (e) {
    const location = e.currentTarget.dataset.location
    this.setData({ 'formData.location': location })
  },

  decreaseQty: function () {
    const { quantity } = this.data.formData
    if (quantity > 1) {
      this.setData({ 'formData.quantity': quantity - 1 })
    }
  },

  increaseQty: function () {
    const { quantity } = this.data.formData
    this.setData({ 'formData.quantity': quantity + 1 })
  },

  onQtyInput: function (e) {
    const value = parseInt(e.detail.value) || 1
    this.setData({ 'formData.quantity': value > 0 ? value : 1 })
  },

  selectUnit: function (e) {
    const unit = e.currentTarget.dataset.unit
    this.setData({ 'formData.unit': unit })
  },

  onBuyDateChange: function (e) {
    this.setData({ 'formData.buyDate': e.detail.value })
  },

  onDateChange: function (e) {
    this.setData({ 'formData.expireDate': e.detail.value })
  },

  onRemarkInput: function (e) {
    this.setData({ 'formData.remark': e.detail.value })
  },

  setQuickDate: function (e) {
    const days = e.currentTarget.dataset.days
    const date = new Date()
    date.setDate(date.getDate() + days)
    this.setData({ 'formData.expireDate': this.formatDate(date) })
  },

  useRecommended: function () {
    const { recommendedDays } = this.data
    const date = new Date()
    date.setDate(date.getDate() + recommendedDays)
    this.setData({ 'formData.expireDate': this.formatDate(date) })
  },

  goToFavorites: function () {
    wx.navigateTo({ url: '/pages/favorites/favorites' })
  },

  confirmAdd: function () {
    if (this.data.submitting) return

    const { formData } = this.data

    if (!formData.expireDate) {
      wx.showToast({ title: '请选择过期日期', icon: 'none' })
      return
    }

    this.setData({ submitting: true })
    wx.showLoading({ title: '录入中...', mask: true })

    const item = {
      name: formData.name,
      category: formData.category,
      location: formData.location,
      quantity: formData.quantity,
      unit: formData.unit,
      buyDate: formData.buyDate,
      expireDate: formData.expireDate,
      remark: formData.remark
    }

    storage.addItem(item).then(() => {
      if (formData.isFavorite) {
        storage.addFavorite({
          name: formData.name,
          category: formData.category,
          defaultLocation: formData.location,
          defaultDays: this.getRecommendedDays(formData.category)
        })
      }

      wx.hideLoading()
      wx.showToast({
        title: '录入成功',
        icon: 'success',
        duration: 1500
      })

      this.setData({
        showModal: false,
        recommendedDays: null,
        submitting: false
      })
      this.loadFavoritesCount()
    }).catch(error => {
      wx.hideLoading()
      console.error('录入失败:', error)
      wx.showToast({
        title: error.message || '录入失败，请重试',
        icon: 'none',
        duration: 2000
      })
      this.setData({ submitting: false })
    })
  }
})
