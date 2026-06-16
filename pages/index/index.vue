<template>
  <view class="home-container">
    <!-- 顶部搜索栏 -->
    <view class="search-bar">
      <view class="search-input-wrapper">
        <input 
          type="text" 
          v-model="keyword" 
          placeholder="请搜索您想查询的动物名称"
          @confirm="handleSearch"
          class="search-input"
        />
        <view @click="handleSearch" class="search-btn">
          <image src="/static/icon/search.png" class="search-icon-img" mode="aspectFit"></image>
        </view>
      </view>
    </view>

    <!-- 轮播图 -->
    <view class="banner-wrapper" v-if="bannerList.length > 0">
      <swiper class="banner-swiper" :autoplay="true" :interval="3000" :circular="true" indicator-dots indicator-color="rgba(255,255,255,0.5)" indicator-active-color="#ffffff">
        <swiper-item v-for="(item, index) in bannerList" :key="index">
          <view class="banner-item" :style="{backgroundImage: 'url(' + item.fullImg + ')'}"></view>
        </swiper-item>
      </swiper>
    </view>
    <view class="banner-empty" v-else>
      <text class="empty-text">暂无轮播图数据</text>
    </view>

    <!-- 课程推荐 -->
    <view class="section course-section">
      <view class="section-header">
        <text class="section-title">热门课程</text>
        <text class="section-more" @click="goToMoreCourse">更多 ›</text>
      </view>
      <scroll-view scroll-x class="course-scroll" v-if="courseList.length > 0" :show-scrollbar="false">
        <view class="course-scroll-inner">
          <view v-for="course in courseList" :key="course.id" class="course-card" @click="goToCourseDetail(course.id)">
            <view class="course-bg" :style="{backgroundImage: 'url(' + course.fullImg + ')'}">
              <view class="hot-badge">热门</view>
            </view>
            <view class="course-bottom">
              <text class="course-name">{{ course.title }}</text>
              <view class="course-detail">
                <text class="course-teacher">{{ course.instructor }}</text>
                <text class="course-join">{{ formatPlayCount(course.total_views) }}</text>
              </view>
            </view>
          </view>
        </view>
      </scroll-view>
      <view class="empty-state" v-else>
        <text>暂无课程数据</text>
      </view>
    </view>

    <!-- 新闻资讯 -->
    <view class="section activity-section">
      <view class="section-header">
        <text class="section-title">新闻资讯</text>
      </view>
      <view class="activity-list" v-if="activityList.length > 0">
        <view v-for="activity in activityList" :key="activity.id" class="activity-card" @click="goToActivityDetail(activity.id)">
          <view class="activity-bg" :style="{backgroundImage: 'url(' + activity.fullImg + ')'}">
            <view class="activity-overlay">
              <text class="activity-overlay-title">{{ activity.title }}</text>
            </view>
          </view>
        </view>
      </view>
      <view class="empty-state" v-else>
        <text>暂无资讯数据</text>
      </view>
    </view>

  </view>
</template>

<script>
import config from '@/common/config.js'
const BASE_URL = config.baseUrl

// 工具函数：拼接完整图片地址
function getFullImgPath(imgPath) {
  if (!imgPath) return ''
  if (imgPath.startsWith('http')) {
    return imgPath
  }
  return BASE_URL + imgPath
}

export default {
  data() {
    return {
      bannerList: [],
      courseList: [],
      activityList: [],
      loading: false,
      keyword: ''
    }
  },
  onLoad() {
    this.initData()
  },
  onReachBottom() {
    uni.showToast({ title: '已经到底啦', icon: 'none', duration: 1500 })
  },
  methods: {
    async initData() {
      if (this.loading) return
      this.loading = true
      uni.showLoading({ title: '加载中...', mask: true })
      try {
        await Promise.all([
          this.fetchBanner(),
          this.fetchRecommendCourses(),
          this.fetchRecommendActivities()
        ])
      } catch (error) {
        console.error('数据加载失败:', error)
      } finally {
        this.loading = false
        uni.hideLoading()
      }
    },

    fetchBanner() {
      return new Promise((resolve, reject) => {
        uni.request({
          url: `${BASE_URL}/api/banner/list`,
          method: 'GET',
          timeout: 10000,
          success: (res) => {
            if (res.statusCode === 200 && res.data.code === 200) {
              // 拿到数据后，直接拼接地址
              this.bannerList = (res.data.data || []).map(item => ({
                ...item,
                fullImg: getFullImgPath(item.image_url)
              }))
              resolve(res.data)
            } else {
              reject(new Error('获取轮播图失败'))
            }
          },
          fail: (err) => reject(err)
        })
      })
    },

    fetchRecommendCourses() {
      return new Promise((resolve, reject) => {
        uni.request({
          url: `${BASE_URL}/api/courses/recommend?limit=3`,
          method: 'GET',
          timeout: 10000,
          success: (res) => {
            if (res.statusCode === 200 && res.data.code === 200) {
              this.courseList = (res.data.data || []).map(item => ({
                ...item,
                fullImg: getFullImgPath(item.cover)
              }))
              resolve(res.data)
            } else {
              reject(new Error('获取课程失败'))
            }
          },
          fail: (err) => reject(err)
        })
      })
    },

    fetchRecommendActivities() {
      return new Promise((resolve, reject) => {
        uni.request({
          url: `${BASE_URL}/api/activities/recommend?limit=100`,
          method: 'GET',
          timeout: 10000,
          success: (res) => {
            if (res.statusCode === 200 && res.data.code === 200) {
              this.activityList = (res.data.data || []).map(item => ({
                ...item,
                fullImg: getFullImgPath(item.cover)
              }))
              resolve(res.data)
            } else {
              reject(new Error('获取活动失败'))
            }
          },
          fail: (err) => reject(err)
        })
      })
    },

    formatPlayCount(count) {
      if (!count) return '0次播放'
      const num = Number(count)
      if (num >= 10000) {
        return (num / 10000).toFixed(1).replace(/\.0$/, '') + 'w次播放'
      }
      return num + '次播放'
    },

    goToMoreCourse() {
      uni.switchTab({
        url: '/pages/course/course'
      })
    },

    goToPage(page) {
      uni.navigateTo({
        url: `/pages/${page}/${page}`,
        fail: () => uni.showToast({ title: '页面开发中', icon: 'none' })
      })
    },
    goToCourseDetail(id) {
      uni.navigateTo({
        url: `/pages/course-detail/course-detail?id=${id}`,
        fail: () => uni.showToast({ title: '详情开发中', icon: 'none' })
      })
    },
    goToActivityDetail(id) {
      uni.navigateTo({
        url: `/pages/activity-detail/activity-detail?id=${id}`,
        fail: () => uni.showToast({ title: '详情开发中', icon: 'none' })
      })
    },
    handleSearch() {
      if (!this.keyword.trim()) {
        uni.showToast({ title: '请输入搜索内容', icon: 'none' })
        return
      }
      uni.navigateTo({
        url: `/pages/course/course?keyword=${encodeURIComponent(this.keyword)}`
      })
    },
    goToCamera() {
      uni.showToast({ title: '拍照识别开发中', icon: 'none' })
    }
  }
}
</script>

<style lang="scss">
.home-container {
  min-height: 100vh;
  background: #ffffff;
  padding: 20rpx;
  padding-bottom: 60rpx;
}
.search-bar {
  display: flex;
  align-items: center;
  gap: 20rpx;
  margin-bottom: 16rpx;
  background: #ffffff;
  padding: 0 auto;
}
.search-input-wrapper {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 20rpx;
}
.search-input {
  flex: 1;
  height: 70rpx;
  padding: 0 20rpx;
  border: 2rpx solid #e0e0e0;
  border-radius: 50rpx;
  font-size: 28rpx;
  background: #ffffff;
}
.search-btn {
  width: 70rpx;
  height: 70rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.search-icon-img {
  width: 40rpx;
  height: 40rpx;
}
.banner-wrapper {
  margin: 0 auto;
  border-radius: 20rpx;
  overflow: hidden;
}
.banner-swiper {
  width: 100%;
  height: 400rpx;
}
.banner-item {
  width: 100%;
  height: 400rpx;
  background-size: cover;
  background-position: center;
  border-radius: 20rpx;
}
.banner-empty {
  margin: 0 30rpx;
  height: 400rpx;
  background-color: #eeeeee;
  border-radius: 20rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}
.empty-text {
  color: #999999;
  font-size: 28rpx;
}
.section {
  margin-top: 40rpx;
  padding: 0 auto;
}
.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24rpx;
}
.section-title {
  font-size: 36rpx;
  font-weight: bold;
  color: #000000;
}
.section-more {
  font-size: 26rpx;
  color: #a8c46c;
}
.course-scroll {
  width: 100%;
  white-space: nowrap;
}
.course-scroll-inner {
  display: flex;
  flex-direction: row;
  gap: 20rpx;
}
.course-card {
  width: 320rpx;
  flex-shrink: 0;
  background-color: #ffffff;
  border-radius: 16rpx;
  overflow: hidden;
  border: 1rpx solid #eeeeee;
  display: inline-block;
}
.course-bg {
  width: 100%;
  height: 260rpx;
  background-size: cover;
  background-position: center;
  display: flex;
  align-items: flex-start;
  justify-content: flex-start;
  position: relative;
}
.hot-badge {
  position: absolute;
  top: 12rpx;
  left: 12rpx;
  background: linear-gradient(135deg, #ff6b6b, #ee5a24);
  color: #ffffff;
  font-size: 20rpx;
  padding: 4rpx 14rpx;
  border-radius: 20rpx;
}
.course-overlay-title {
  font-size: 36rpx;
  color: #ffffff;
  font-weight: bold;
  text-align: center;
  z-index: 2;
  text-shadow: 0 2rpx 8rpx rgba(0,0,0,0.5);
}
.course-bottom {
  padding: 16rpx;
}
.course-name {
  display: block;
  font-size: 28rpx;
  color: #000000;
  margin-bottom: 8rpx;
}
.course-detail {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
}
.course-teacher,.course-join {
  font-size: 22rpx;
  color: #999999;
}
.activity-card {
  width: 100%;
  background-color: #ffffff;
  border-radius: 30rpx;
  overflow: hidden;
  margin-top: 8rpx;
  padding-bottom: 8rpx;
}
.activity-bg {
  width: 100%;
  height: 320rpx;
  background-size: cover;
  background-position: center;
  border-radius: 30rpx;
  position: relative;
}
.activity-overlay {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 30rpx;
}
.activity-overlay-title {
  font-size: 32rpx;
  color: #ffffff;
  font-weight: bold;
}
.empty-state {
  text-align: center;
  padding: 60rpx 0;
  color: #999999;
  font-size: 28rpx;
}
</style>