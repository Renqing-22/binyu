<template>
  <view class="container">

    <!-- 课程列表 -->
    <view class="course-list">
      <view 
        class="course-card" 
        v-for="course in courses" 
        :key="course.id"
      >
        <image :src="course.cover" mode="aspectFill" class="course-cover" @click="goToCourse(course)"></image>
        <view class="course-info" @click="goToCourse(course)">
          <text class="course-title">{{ course.title }}</text>
          <text class="course-desc">{{ course.description }}</text>
          <view class="course-meta">
            <view class="instructor">
              <image :src="course.instructor_avatar" class="instructor-avatar"></image>
              <text>{{ course.instructor }}</text>
            </view>
            <view class="progress-wrap" v-if="course.progress !== undefined">
              <text class="progress-text">{{ course.progress }}%</text>
              <view class="progress">
                <view class="progress-bar" :style="{ width: course.progress + '%' }"></view>
              </view>
            </view>
          </view>
        </view>
      </view>
    </view>

    <!-- 空状态 -->
    <view class="empty-state" v-if="courses.length === 0">
      <text class="empty-icon">📚</text>
      <text class="empty-text">暂无课程，快去加入学习吧~</text>
      <button class="go-browse" @click="goToBrowse">浏览课程</button>
    </view>

    <!-- 底部安全区 -->
    <view class="safe-bottom"></view>
  </view>
</template>

<script>
import config from '@/common/config.js'
export default {
  data() {
    return {
      statusBarHeight: 0,
      courses: []
    }
  },
  onLoad() {
    try {
      const windowInfo = uni.getWindowInfo()
      this.statusBarHeight = windowInfo.statusBarHeight || 20
    } catch(e) {
      const systemInfo = uni.getSystemInfoSync()
      this.statusBarHeight = systemInfo.statusBarHeight || 20
    }
  },
  onShow() {
    this.loadMyCourses()
  },
  methods: {
    async loadMyCourses() {
      uni.showLoading({ title: '加载中...' })
      try {
        const userId = uni.getStorageSync('currentUserId')
        if (!userId) {
          uni.hideLoading()
          uni.showToast({ title: '请先登录', icon: 'none' })
          setTimeout(() => {
            uni.navigateTo({ url: '/pages/login/login' })
          }, 1500)
          return
        }
        const res = await uni.request({
          url: `${config.baseUrl}/api/cart/myCourses?user_id=${userId}`,
          method: 'GET',
          timeout: 5000
        })
        if (res.statusCode === 200 && res.data.code === 200) {
          this.courses = (res.data.data || []).map(item => ({
            ...item,
            cover: item.cover ? (item.cover.startsWith('http') ? item.cover : `${config.baseUrl}${item.cover}`) : '/static/placeholder.png',
            instructor_avatar: item.instructor_avatar ? (item.instructor_avatar.startsWith('http') ? item.instructor_avatar : `${config.baseUrl}${item.instructor_avatar}`) : '/static/default-avatar.png',
            view_count: this.formatCount(item.total_views || 0),
            progress: item.progress || 0
          }))
        } else {
          uni.showToast({ title: '加载失败', icon: 'none' })
        }
      } catch (error) {
        console.error('获取已购课程失败:', error)
        uni.showToast({ title: '网络错误', icon: 'none' })
      } finally {
        uni.hideLoading()
      }
    },
    formatCount(num) {
      const n = Number(num) || 0
      if (n >= 10000) return (n / 10000).toFixed(1).replace(/\.0$/, '') + 'w'
      return n + ''
    },
    goToCourse(course) {
      uni.navigateTo({
        url: `/pages/course-detail/course-detail?id=${course.id}`
      })
    },
    goToBrowse() {
      uni.switchTab({
        url: '/pages/course/course'
      })
    }
  }
}
</script>

<style scoped>
.container {
  min-height: 100vh;
  background: linear-gradient(135deg, #f5f5f5 0%, #ffffff 50%, #f0f8f0 100%);
  padding: 0 30rpx;
  padding-bottom: 120rpx;
}

/* 自定义导航栏 */
.custom-nav {
  background: transparent;
  padding-bottom: 20rpx;
}

.nav-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.nav-title {
  font-size: 40rpx;
  font-weight: bold;
  color: #2E7D32;
}

/* 头部 */
.header {
  margin-bottom: 40rpx;
}

.title {
  display: block;
  font-size: 44rpx;
  font-weight: bold;
  color: #2E7D32;
  margin-bottom: 12rpx;
}

.subtitle {
  font-size: 26rpx;
  color: #888888;
}

/* 课程列表 */
.course-list {
  display: flex;
  flex-direction: column;
  gap: 30rpx;
  padding-top: 20rpx;
}

.course-card {
  background: #ffffff;
  border-radius: 30rpx;
  overflow: hidden;
  border: 1rpx solid #e8f5e9;
  display: flex;
  transition: all 0.3s;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.04);
}

.course-card:active {
  transform: scale(0.98);
  background: #f9f9f9;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.04);
}

.course-cover {
  width: 200rpx;
  height: 130rpx;
  flex-shrink: 0;
  border-radius: 12rpx;
  align-self: center;
  margin-left: 24rpx;
}

.course-info {
  flex: 1;
  padding: 24rpx;
}

.course-title {
  display: block;
  font-size: 32rpx;
  font-weight: bold;
  color: #2E7D32;
  margin-bottom: 12rpx;
}

.course-desc {
  font-size: 24rpx;
  color: #666666;
  line-height: 1.4;
  margin-bottom: 20rpx;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  line-clamp: 2;
  -webkit-box-orient: vertical;
}

.course-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16rpx;
}

.instructor {
  display: flex;
  align-items: center;
  gap: 12rpx;
}

.instructor-avatar {
  width: 40rpx;
  height: 40rpx;
  border-radius: 50%;
}

.instructor text {
  font-size: 22rpx;
  color: #999999;
}

.progress-wrap {
  display: flex;
  align-items: center;
  gap: 12rpx;
}

.progress-text {
  font-size: 20rpx;
  color: #4CAF50;
  white-space: nowrap;
}

.progress {
  position: relative;
  width: 120rpx;
  height: 24rpx;
  background: #e8f5e9;
  border-radius: 12rpx;
  overflow: hidden;
}

.progress-bar {
  height: 100%;
  background: linear-gradient(90deg, #4CAF50, #2E7D32);
  border-radius: 12rpx;
  transition: width 0.3s;
}

/* 空状态 */
.empty-state {
  text-align: center;
  padding: 150rpx 0;
}

.empty-icon {
  font-size: 100rpx;
  display: block;
  margin-bottom: 30rpx;
}

.empty-text {
  font-size: 28rpx;
  color: #999999;
  margin-bottom: 40rpx;
  display: block;
}

.go-browse {
  background: linear-gradient(135deg, #4CAF50, #2E7D32);
  color: #ffffff;
  font-size: 28rpx;
  font-weight: bold;
  padding: 20rpx 50rpx;
  border-radius: 50rpx;
  display: inline-block;
  width: auto;
  border: none;
}

.go-browse:active {
  opacity: 0.9;
  transform: scale(0.98);
}

.safe-bottom {
  height: 100rpx;
}
</style>