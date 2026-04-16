# 鲜小库 - 家庭库存与保质期提醒小程序

## 项目简介

鲜小库是一款家庭库存与保质期提醒小程序，致力于用最轻量的方式解决用户录入疲劳和物品遗忘痛点，整体采用零成本的微信本地存储方案。

## 功能特点

### 首页
- 红黄绿三色直观区分已过期、即将到期、状态良好的物品
- 提供一键"吃掉"或"丢弃"的快捷操作
- 顶部统计栏实时显示各状态物品数量

### 录入页
- 预设高频物品快捷网格，一键快速录入
- 分类选择物品，支持蔬菜、水果、肉类、海鲜等多种分类
- 底部弹窗选择存放位置、数量、过期日期
- 快捷日期选择（3天、7天、14天、30天后）
- 支持自定义物品录入

### 库存页
- 按冷藏、冷冻、常温等真实物理位置分类展示
- 滑动删除物品
- 点击编辑物品信息
- 三色状态条直观显示物品状态

### 我的页面
- 提前提醒天数设置（1-30天可选）
- 微信订阅消息授权
- 数据导出功能
- 清理过期物品
- 清空所有数据

## 项目结构

```
├── app.js                 # 小程序入口
├── app.json               # 小程序配置
├── app.wxss               # 全局样式
├── project.config.json    # 项目配置
├── sitemap.json           # 站点地图
├── images/                # 图标资源
│   ├── home.png
│   ├── home-active.png
│   ├── add.png
│   ├── add-active.png
│   ├── inventory.png
│   ├── inventory-active.png
│   ├── mine.png
│   └── mine-active.png
├── pages/
│   ├── index/             # 首页
│   ├── add/               # 录入页
│   ├── inventory/         # 库存页
│   └── mine/              # 我的页面
└── utils/
    └── storage.js         # 本地存储工具
```

## 图标准备

项目需要以下PNG格式图标（建议尺寸 81x81 像素）：

1. `home.png` / `home-active.png` - 首页图标
2. `add.png` / `add-active.png` - 录入图标
3. `inventory.png` / `inventory-active.png` - 库存图标
4. `mine.png` / `mine-active.png` - 我的图标

images目录下已提供SVG格式的源文件，可使用在线工具转换为PNG格式。

## 使用说明

1. 下载并安装[微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)
2. 在微信开发者工具中导入本项目
3. 在 `project.config.json` 中修改 `appid` 为你的小程序AppID
4. 准备好图标文件放入 `images` 目录
5. 点击编译预览

## 订阅消息配置

如需启用订阅消息功能：

1. 登录[微信公众平台](https://mp.weixin.qq.com/)
2. 进入"功能" -> "订阅消息"
3. 申请合适的模板
4. 在 `pages/mine/mine.js` 中修改 `tmplIds` 为你的模板ID

## 数据存储

本小程序使用微信本地存储（wx.setStorageSync / wx.getStorageSync），数据存储在用户设备本地，无需服务器支持。

## 版本信息

- 版本号：1.0.0
- 开发框架：微信小程序原生
- 最低基础库版本：3.3.4
