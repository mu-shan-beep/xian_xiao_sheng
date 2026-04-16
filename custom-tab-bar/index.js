Component({
  data: {
    selected: 0,
    color: "#999999",
    selectedColor: "#FF69B4",
    list: [
      {
        pagePath: "/pages/index/index",
        text: "首页",
        icon: "🏠"
      },
      {
        pagePath: "/pages/add/add",
        text: "录入",
        icon: "➕"
      },
      {
        pagePath: "/pages/inventory/inventory",
        text: "库存",
        icon: "📦"
      },
      {
        pagePath: "/pages/mine/mine",
        text: "我的",
        icon: "👤"
      }
    ]
  },

  methods: {
    switchTab(e) {
      const data = e.currentTarget.dataset
      const url = data.path
      wx.switchTab({ url })
      this.setData({
        selected: data.index
      })
    }
  }
})
