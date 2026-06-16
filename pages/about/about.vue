<template>
  <view class="container">
    <!-- Logo和名称 -->
    <view class="logo-section">
      <view class="logo-icon">
        <text class="icon">🐼</text>
      </view>
      <text class="app-name">濒语</text>
      <text class="version">版本 v10.0.0</text>
    </view>

    <!-- 介绍内容 -->
    <view class="about-content">
      <view class="section">
        <text class="section-title">📖 关于我们</text>
        <text class="section-text">「濒危动物科普」是一款致力于野生动物保护知识传播的公益小程序。我们希望通过生动有趣的科普内容，让更多人了解和关注濒危动物的生存现状，共同参与生物多样性保护。</text>
      </view>

      <view class="section">
        <text class="section-title">🎯 我们的使命</text>
        <text class="section-text">普及濒危动物知识，提高公众保护意识，连接每一位热爱自然的你，共同守护地球上的生命奇迹。</text>
      </view>

      <view class="section">
        <text class="section-title">🤝 合作联系</text>
        <text class="section-text">如果您是保护组织、科研机构或热爱自然的个人，欢迎与我们合作！</text>
        <view class="contact-info" @click="copyEmail">
          <text>📧 邮箱：</text>
          <text class="email">cooperation@qq.com</text>
        </view>
      </view>
    </view>

    <!-- 底部版权 -->
    <view class="footer">
      <text>© 2024 濒危动物科普 | 守护生物多样性</text>
    </view>
  </view>
</template>

<script>
export default {
  methods: {
    copyEmail() {
      uni.setClipboardData({
        data: 'cooperation@qq.com',
        success: () => {
          uni.showToast({ title: '邮箱已复制', icon: 'success' })
        }
      })
    }
  }
}
</script>

<style scoped>
.container {
  min-height: 100vh;
  background: linear-gradient(135deg, #f5f5f5 0%, #ffffff 50%, #f0f8f0 100%);
  padding: 30rpx;
}

.logo-section {
  text-align: center;
  padding: 60rpx 0 40rpx;
}

.logo-icon {
  width: 140rpx;
  height: 140rpx;
  background: linear-gradient(135deg, #4CAF50, #2E7D32);
  border-radius: 40rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 30rpx;
}

.logo-icon .icon {
  font-size: 80rpx;
}

.app-name {
  display: block;
  font-size: 40rpx;
  font-weight: bold;
  color: #2E7D32;
  margin-bottom: 12rpx;
}

.version {
  font-size: 24rpx;
  color: #aaaaaa;
}

.about-content {
  background: #ffffff;
  border-radius: 30rpx;
  padding: 40rpx;
  border: 1rpx solid #e8f5e9;
  margin-bottom: 40rpx;
}

.section {
  margin-bottom: 40rpx;
}

.section:last-child {
  margin-bottom: 0;
}

.section-title {
  display: block;
  font-size: 32rpx;
  font-weight: bold;
  color: #2E7D32;
  margin-bottom: 20rpx;
}

.section-text {
  font-size: 28rpx;
  color: #666666;
  line-height: 1.6;
}

.stats {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 30rpx;
  margin-top: 20rpx;
}

.stat-item {
  text-align: center;
  background: #f8f8f8;
  border-radius: 20rpx;
  padding: 24rpx;
}

.stat-number {
  display: block;
  font-size: 44rpx;
  font-weight: bold;
  color: #4CAF50;
  margin-bottom: 8rpx;
}

.stat-label {
  font-size: 24rpx;
  color: #888888;
}

.contact-info {
  display: flex;
  align-items: center;
  margin-top: 20rpx;
  padding: 20rpx;
  background: #f8f8f8;
  border-radius: 20rpx;
  font-size: 28rpx;
  color: #666666;
}

.email {
  color: #4CAF50;
  margin-left: 8rpx;
}

.footer {
  text-align: center;
  padding: 30rpx 0;
}

.footer text {
  display: block;
  font-size: 22rpx;
  color: #aaaaaa;
}

.icp {
  margin-top: 8rpx;
}
</style>