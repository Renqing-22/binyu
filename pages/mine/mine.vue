<template>
  <view class="mine-container">
    <!-- 未登录状态 -->
    <view class="login-prompt" v-if="!isLogin" @click="goToLogin">
      <image class="default-avatar" src="/static/logo.png" mode="aspectFill"></image>
      <text class="login-text">点击登录</text>
      <text class="login-desc">登录后享受更多精彩内容</text>
    </view>

    <!-- 已登录状态 - 点击头像跳转编辑资料 -->
    <view class="user-info" v-else @click="goToProfileEdit">
      <image class="user-avatar" :src="getAvatarUrl(userInfo.avatar)" mode="aspectFill"></image>
      <view class="user-detail">
        <text class="user-name">{{ userInfo.nickname || userInfo.username }}</text>
        <text class="user-bio">{{ userInfo.bio || '热爱自然，保护动物' }}</text>
      </view>
      <text class="edit-icon">›</text>
    </view>

    <!-- 功能菜单 -->
    <view class="menu-list">
      <view class="menu-item" @click="goToMylikeani">
        <view class="menu-left">
          <image class="menu-icon-img" src="/static/icon/mylikeani.png" mode="aspectFit"></image>
          <text>收藏动物</text>
        </view>
        <text class="menu-arrow">›</text>
      </view>
      <view class="menu-item" @click="goToMyPosts">
        <view class="menu-left">
          <image class="menu-icon-img" src="/static/icon/zuopin.png" mode="aspectFit"></image>
          <text>我的贴子</text>
        </view>
        <text class="menu-arrow">›</text>
      </view>
      
      <view class="menu-item" @click="goToMyCourses">
        <view class="menu-left">
          <image class="menu-icon-img" src="/static/icon/mykecheng.png" mode="aspectFit"></image>
          <text>我的课程</text>
        </view>
        <text class="menu-arrow">›</text>
      </view>
      
      <!-- 意见反馈 -->
      <view class="menu-item" @click="goToFeedback">
        <view class="menu-left">
          <image class="menu-icon-img" src="/static/icon/feedback.png" mode="aspectFit"></image>
          <text>意见反馈</text>
        </view>
        <text class="menu-arrow">›</text>
      </view>
      
      <!-- 联系客服 -->
      <view class="menu-item" @click="goToContact">
        <view class="menu-left">
          <image class="menu-icon-img" src="/static/icon/lianxi.png" mode="aspectFit"></image>
          <text>联系客服</text>
        </view>
        <text class="menu-arrow">›</text>
      </view>
      
      <!-- 关于我们 -->
      <view class="menu-item" @click="goToAbout">
        <view class="menu-left">
          <image class="menu-icon-img" src="/static/icon/guanyuwomen.png" mode="aspectFit"></image>
          <text>关于我们</text>
        </view>
        <text class="menu-arrow">›</text>
      </view>
      
      <!-- 设置入口 -->
      <view class="menu-item" @click="goToSetting">
        <view class="menu-left">
          <image class="menu-icon-img" src="/static/icon/shezhi.png" mode="aspectFit"></image>
          <text>系统设置</text>
        </view>
        <text class="menu-arrow">›</text>
      </view>
    </view>

    <!-- 底部导航占位 -->
    <view class="tabbar-placeholder"></view>
  </view>
</template>

<script>
import config from '@/common/config.js'
export default {
  data() {
    return {
      isLogin: false,
      userInfo: {}
    }
  },
  onShow() {
    this.checkLogin()
    this.loadUserInfo()
  },
  methods: {
    checkLogin() {
      this.isLogin = uni.getStorageSync('isLogin') || false
    },
    loadUserInfo() {
      const userInfo = uni.getStorageSync('userInfo')
      if (userInfo && userInfo.id) {
        this.userInfo = userInfo
      } else {
        this.userInfo = {}
      }
    },

    getAvatarUrl(avatar) {
      return config.imgUrl(avatar)
    },
    goToLogin() {
      uni.navigateTo({
        url: '/pages/login/login'
      })
    },
    goToProfileEdit() {
      uni.navigateTo({
        url: '/pages/profile/profile'
      })
    },
    goToMylikeani() {
      uni.navigateTo({
        url: '/pages/mylikeani/mylikeani'
      })
    },
    goToMyPosts() {
      uni.navigateTo({
        url: '/pages/myposts/myposts'
      })
    },
    goToMyCourses() {
      uni.navigateTo({
        url: '/pages/mycourses/mycourses'
      })
    },
    goToFeedback() {
      uni.navigateTo({
        url: '/pages/feedback/feedback'
      })
    },
    goToContact() {
      uni.makePhoneCall({
        phoneNumber: '0817-27895643'
      })
    },
    goToAbout() {
      uni.navigateTo({
        url: '/pages/about/about'
      })
    },
    goToSetting() {
      uni.navigateTo({
        url: '/pages/setting/setting'
      })
    }
  }
}
</script>

<style scoped>
.mine-container {
  min-height: 100vh;
  background: linear-gradient(135deg, #f5f5f5 0%, #ffffff 50%, #f0f8f0 100%);
  padding: 30rpx;
  padding-bottom: 120rpx;
}

/* 未登录状态 */
.login-prompt {
  background: #ffffff;
  border-radius: 30rpx;
  padding: 60rpx;
  text-align: center;
  margin-bottom: 30rpx;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.04);
}

.default-avatar {
  width: 120rpx;
  height: 120rpx;
  border-radius: 50%;
  margin-bottom: 24rpx;
}

.login-text {
  display: block;
  font-size: 36rpx;
  font-weight: bold;
  color: #2E7D32;
  margin-bottom: 12rpx;
}

.login-desc {
  font-size: 24rpx;
  color: #999999;
}

/* 已登录状态 */
.user-info {
  background: linear-gradient(135deg, rgba(76, 175, 80, 0.08), rgba(46, 125, 50, 0.04));
  border-radius: 30rpx;
  padding: 40rpx;
  display: flex;
  align-items: center;
  margin-bottom: 30rpx;
  border: 1rpx solid rgba(76, 175, 80, 0.15);
}

.user-avatar {
  width: 100rpx;
  height: 100rpx;
  border-radius: 50%;
  margin-right: 24rpx;
  border: 2rpx solid #4CAF50;
}

.user-detail {
  flex: 1;
}

.user-name {
  display: block;
  font-size: 32rpx;
  font-weight: bold;
  color: #2E7D32;
  margin-bottom: 8rpx;
}

.user-bio {
  font-size: 24rpx;
  color: #888888;
  margin-bottom: 6rpx;
}

.edit-icon {
  font-size: 40rpx;
  color: #cccccc;
}

/* 菜单列表 */
.menu-list {
  background: #ffffff;
  border-radius: 30rpx;
  overflow: hidden;
  border: 1rpx solid #e8f5e9;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.04);
}

.menu-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 30rpx;
  border-bottom: 1rpx solid #f0f0f0;
}

.menu-item:last-child {
  border-bottom: none;
}

.menu-left {
  display: flex;
  align-items: center;
  gap: 24rpx;
}

.menu-icon-img {
  width: 40rpx;
  height: 40rpx;
}

.menu-left text:last-child {
  font-size: 28rpx;
  color: #333333;
}

.menu-arrow {
  font-size: 36rpx;
  color: #cccccc;
}

.tabbar-placeholder {
  height: 100rpx;
}
</style>