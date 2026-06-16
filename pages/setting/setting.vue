<template>
  <view class="container">
    <!-- 设置列表 -->
    <view class="setting-list">
      <!-- 检查更新 -->
      <view class="setting-item" @click="checkUpdate">
        <view class="item-left">
          <text class="item-icon">🔄</text>
          <text class="item-label">检查更新</text>
        </view>
        <view class="item-right">
          <text class="item-version">v10.0.0</text>
          <text class="item-arrow">›</text>
        </view>
      </view>

      <!-- 清除缓存 -->
      <view class="setting-item" @click="clearCache">
        <view class="item-left">
          <text class="item-icon">🗑️</text>
          <text class="item-label">清除缓存</text>
        </view>
        <view class="item-right">
          <text class="cache-size">{{ cacheSize }}</text>
          <text class="item-arrow">›</text>
        </view>
      </view>

      <!-- 用户协议 -->
      <view class="setting-item" @click="showUserAgreement">
        <view class="item-left">
          <text class="item-icon">📄</text>
          <text class="item-label">用户协议</text>
        </view>
        <view class="item-right">
          <text class="item-arrow">›</text>
        </view>
      </view>

      <!-- 隐私政策 -->
      <view class="setting-item" @click="showPrivacyPolicy">
        <view class="item-left">
          <text class="item-icon">📜</text>
          <text class="item-label">隐私政策</text>
        </view>
        <view class="item-right">
          <text class="item-arrow">›</text>
        </view>
      </view>

      <!-- 设置/修改密码 -->
      <view class="setting-item" @click="handlePassword">
        <view class="item-left">
          <text class="item-icon">🔐</text>
          <text class="item-label" :class="{ 'text-red': isWeChatUser() }">{{ isWeChatUser() ? '设置密码' : '修改密码' }}</text>
        </view>
        <view class="item-right">
          <text class="item-arrow">›</text>
        </view>
      </view>

      <!-- 注销账号 -->
      <view class="setting-item" @click="deleteAccount">
        <view class="item-left">
          <text class="item-icon">⚠️</text>
          <text class="item-label">注销账号</text>
        </view>
        <view class="item-right">
          <text class="item-arrow">›</text>
        </view>
      </view>

    </view>

    <!-- 退出登录按钮（底部） -->
    <view class="logout-section">
      <button class="logout-btn" @click="handleLogout">退出登录</button>
    </view>

    <!-- 密码设置/修改弹窗 -->
    <view class="pwd-modal" v-if="showPwdModal" @click="closePwdModal">
      <view class="pwd-modal-content" @click.stop>
        <view class="pwd-modal-header">
          <text class="pwd-modal-title">{{ isWeChatUser() ? '设置密码' : '修改密码' }}</text>
          <text class="pwd-modal-close" @click="closePwdModal">✕</text>
        </view>
        <view class="pwd-modal-body">
          <view class="pwd-form-item">
            <text class="pwd-form-label">手机号</text>
            <input type="number" :value="userInfo.phone" disabled placeholder="请前往个人资料添加" placeholder-class="placeholder" />
          </view>
          <view class="pwd-form-item code-item">
            <text class="pwd-form-label">验证码</text>
            <input type="number" v-model="pwdForm.code" placeholder="请输入验证码" placeholder-class="placeholder" maxlength="6" />
            <text class="btn-send-code" :class="{ disabled: countdown > 0 }" @click="sendCode">
              {{ countdown > 0 ? countdown + 's' : '获取验证码' }}
            </text>
          </view>
          <view class="pwd-form-item">
            <text class="pwd-form-label">新密码</text>
            <input :type="showPwd ? 'text' : 'password'" v-model="pwdForm.password" placeholder="请输入新密码（至少6位）" placeholder-class="placeholder" />
            <text class="toggle-pwd" @click="showPwd = !showPwd">{{ showPwd ? '👁️' : '👁️‍🗨️' }}</text>
          </view>
          <view class="pwd-form-item">
            <text class="pwd-form-label">确认密码</text>
            <input :type="showConfirmPwd ? 'text' : 'password'" v-model="pwdForm.confirmPassword" placeholder="请再次输入新密码" placeholder-class="placeholder" />
            <text class="toggle-pwd" @click="showConfirmPwd = !showConfirmPwd">{{ showConfirmPwd ? '👁️' : '👁️‍🗨️' }}</text>
          </view>
        </view>
        <view class="pwd-modal-footer">
          <button class="btn-submit-pwd" @click="submitPassword">确认</button>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import config from '@/common/config.js'
export default {
  data() {
    return {
      statusBarHeight: 0,
      cacheSize: '0KB',
      userInfo: {},
      showPwdModal: false,
      pwdForm: {
        code: '',
        password: '',
        confirmPassword: ''
      },
      showPwd: false,
      showConfirmPwd: false,
      countdown: 0,
      countdownTimer: null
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
    this.getCacheSize()
    this.loadUserInfo()
  },
  onUnload() {
    if (this.countdownTimer) {
      clearInterval(this.countdownTimer)
    }
  },
  methods: {
    // API 地址
    getApiUrl(path) {
      return config.baseUrl + '/api' + (path || '')
    },

    // 加载用户信息
    loadUserInfo() {
      const userInfo = uni.getStorageSync('userInfo')
      if (userInfo) {
        this.userInfo = userInfo
      }
    },

    // 判断是否为微信登录用户（未设置过密码）
    isWeChatUser() {
      return this.userInfo.username && this.userInfo.username.startsWith('wx_')
    },

    // 密码设置/修改入口
    handlePassword() {
      const phone = (this.userInfo.phone || '').toString().trim()
      if (!phone) {
        uni.showModal({
          title: '提示',
          content: '您尚未绑定手机号，请先前往个人资料添加手机号',
          confirmText: '去添加',
          cancelText: '取消',
          success: (res) => {
            if (res.confirm) {
              uni.navigateTo({ url: '/pages/profile/profile' })
            }
          }
        })
        return
      }
      this.pwdForm = { code: '', password: '', confirmPassword: '' }
      this.showPwd = false
      this.showConfirmPwd = false
      this.showPwdModal = true
    },

    // 关闭密码弹窗
    closePwdModal() {
      this.showPwdModal = false
      if (this.countdownTimer) {
        clearInterval(this.countdownTimer)
        this.countdownTimer = null
      }
      this.countdown = 0
    },

    // 发送验证码
    async sendCode() {
      if (this.countdown > 0) return
      const phone = (this.userInfo.phone || '').toString().trim()
      if (!phone) {
        uni.showToast({ title: '手机号不能为空，请前往个人资料添加', icon: 'none' })
        return
      }
      uni.showLoading({ title: '发送中...', mask: true })
      try {
        const res = await uni.request({
          url: this.getApiUrl('/users/sendCode'),
          method: 'POST',
          timeout: 10000,
          data: { phone, type: 'resetPassword' }
        })
        uni.hideLoading()
        if (res.statusCode === 200 && res.data && res.data.code === 200) {
          uni.showToast({ title: '验证码已发送', icon: 'success' })
          this.startCountdown()
        } else {
          const msg = (res.data && res.data.message) || `请求失败(${res.statusCode})`
          console.warn('[sendCode] 发送失败:', msg)
          uni.showToast({ title: msg, icon: 'none', duration: 2500 })
        }
      } catch (err) {
        uni.hideLoading()
        console.error('[sendCode] 网络异常:', JSON.stringify(err))
        const tip = err.errMsg || '网络错误，请检查网络连接'
        uni.showToast({ title: tip, icon: 'none', duration: 2500 })
      }
    },

    // 倒计时
    startCountdown() {
      this.countdown = 60
      this.countdownTimer = setInterval(() => {
        this.countdown--
        if (this.countdown <= 0) {
          clearInterval(this.countdownTimer)
          this.countdownTimer = null
        }
      }, 1000)
    },

    // 提交密码修改
    async submitPassword() {
      const { code, password, confirmPassword } = this.pwdForm
      const trimmedCode = code.trim()
      if (!trimmedCode) {
        uni.showToast({ title: '请输入验证码', icon: 'none' })
        return
      }
      if (!password) {
        uni.showToast({ title: '请输入新密码', icon: 'none' })
        return
      }
      if (password.length < 6) {
        uni.showToast({ title: '密码长度至少6位', icon: 'none' })
        return
      }
      if (password !== confirmPassword) {
        uni.showToast({ title: '两次输入的密码不一致', icon: 'none' })
        return
      }

      const userId = uni.getStorageSync('currentUserId')
      if (!userId) {
        uni.showToast({ title: '请先登录', icon: 'none' })
        return
      }

      uni.showLoading({ title: '提交中...', mask: true })
      try {
        const res = await uni.request({
          url: this.getApiUrl('/users/updatePassword'),
          method: 'POST',
          timeout: 10000,
          data: { userId, code: trimmedCode, newPassword: password }
        })
        uni.hideLoading()
        if (res.data && res.data.code === 200) {
          uni.showToast({ title: '密码修改成功', icon: 'success' })
          this.closePwdModal()
        } else {
          uni.showToast({ title: (res.data && res.data.message) || '修改失败', icon: 'none' })
        }
      } catch (err) {
        uni.hideLoading()
        uni.showToast({ title: '网络错误，请检查网络连接', icon: 'none' })
      }
    },

    // 获取缓存大小
    getCacheSize() {
      try {
        const info = uni.getStorageInfoSync()
        const sizeKB = (info.currentSize / 1024).toFixed(2)
        this.cacheSize = sizeKB + 'KB'
      } catch (e) {
        this.cacheSize = '0KB'
      }
    },

    // 检查更新
    checkUpdate() {
      uni.showModal({
        title: '检查更新',
        content: '当前已是最新版本 v10.0.0',
        showCancel: false,
        confirmText: '知道了'
      })
    },

    // 清除缓存
    clearCache() {
      uni.showModal({
        title: '清除缓存',
        content: `当前缓存大小：${this.cacheSize}\n确定要清除所有缓存吗？`,
        success: (res) => {
          if (res.confirm) {
            try {
              const isLogin = uni.getStorageSync('isLogin')
              const userInfo = uni.getStorageSync('userInfo')
              const currentUserId = uni.getStorageSync('currentUserId')
              
              uni.clearStorageSync()
              
              if (isLogin) {
                uni.setStorageSync('isLogin', isLogin)
                uni.setStorageSync('userInfo', userInfo)
                uni.setStorageSync('currentUserId', currentUserId)
              }
              
              this.getCacheSize()
              uni.showToast({ title: '缓存已清除', icon: 'success' })
            } catch (e) {
              uni.showToast({ title: '清除失败', icon: 'none' })
            }
          }
        }
      })
    },

    // 显示用户协议
    showUserAgreement() {
      uni.showModal({
        title: '用户协议',
        content: '欢迎使用濒危动物科普小程序！\n\n一、服务条款\n1. 本小程序旨在科普濒危动物知识，提高公众保护意识。\n2. 用户应遵守相关法律法规，不得发布违法信息。\n3. 我们保留修改服务条款的权利。\n\n二、用户行为规范\n1. 禁止发布虚假、违法信息。\n2. 尊重他人隐私，不泄露他人信息。\n3. 爱护环境，不传播破坏生态的内容。\n\n三、责任限制\n本小程序对用户发布的内容不承担直接责任。\n\n如有疑问，请联系客服。',
        confirmText: '同意',
        cancelText: '关闭'
      })
    },

    // 显示隐私政策
    showPrivacyPolicy() {
      uni.showModal({
        title: '隐私政策',
        content: '我们重视您的隐私保护：\n\n1. 信息收集：我们仅收集您提供的昵称、头像、手机号等必要信息。\n\n2. 信息使用：您的信息仅用于账号管理和小程序功能服务。\n\n3. 信息保护：我们采取加密措施保护您的个人信息。\n\n4. 信息共享：我们不会将您的信息出售给第三方。\n\n5. 您的权利：您可以随时查看、修改或删除您的个人信息。\n\n6. 政策更新：隐私政策如有变更，我们会及时通知您。\n\n如您有任何疑问，请联系我们。',
        confirmText: '我已阅读',
        cancelText: '关闭'
      })
    },

    // 注销账号
    deleteAccount() {
      // 第一次确认
      uni.showModal({
        title: '⚠️ 警告',
        content: '注销账号后，您的所有个人信息将从数据库中永久删除，且无法恢复！\n\n确定要注销吗？',
        confirmColor: '#ff4d4f',
        confirmText: '确认注销',
        cancelText: '再想想',
        success: (res) => {
          if (res.confirm) {
            // 第二次确认（输入验证）
            uni.showModal({
              title: '最后确认',
              content: '请输入 "确认注销" 以继续操作',
              editable: true,
              placeholderText: '请输入：确认注销',
              confirmColor: '#ff4d4f',
              confirmText: '确认注销',
              success: (res2) => {
                if (res2.confirm && res2.content === '确认注销') {
                  this.performDeleteAccount()
                } else if (res2.confirm && res2.content !== '确认注销') {
                  uni.showToast({ title: '输入错误，已取消注销', icon: 'none' })
                }
              }
            })
          }
        }
      })
    },

    // 执行注销账号（调用后端接口删除数据库记录）
    async performDeleteAccount() {
      uni.showLoading({ title: '正在注销账号...', mask: true })
      
      try {
        const userId = uni.getStorageSync('currentUserId')
        
        if (!userId) {
          uni.hideLoading()
          uni.showToast({ title: '请先登录', icon: 'none' })
          return
        }
        
        // 调用后端接口删除用户（物理删除）
        const res = await uni.request({
          url: this.getApiUrl('/users/' + userId),
          method: 'DELETE',
          timeout: 10000
        })
        
        uni.hideLoading()
        
        if (res.data.code === 200) {
          // 删除成功，清除本地所有数据
          uni.clearStorageSync()
          
          uni.showToast({ title: '账号已注销', icon: 'success', duration: 2000 })
          
          // 延迟跳转到登录页
          setTimeout(() => {
            uni.reLaunch({ url: '/pages/login/login' })
          }, 2000)
        } else {
          uni.showToast({ title: res.data.message || '注销失败，请重试', icon: 'none' })
        }
        
      } catch (err) {
        uni.hideLoading()
        console.error('注销请求失败:', err)
        
        // 网络错误提示
        uni.showModal({
          title: '网络错误',
          content: '无法连接到服务器，请检查网络后重试',
          showCancel: false,
          confirmText: '知道了'
        })
      }
    },

    // 退出登录
    handleLogout() {
      uni.showModal({
        title: '提示',
        content: '确定要退出登录吗？',
        success: (res) => {
          if (res.confirm) {
            uni.clearStorageSync()
            uni.showToast({ title: '已退出登录', icon: 'success' })
            setTimeout(() => {
              uni.reLaunch({ url: '/pages/login/login' })
            }, 1000)
          }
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
  display: flex;
  flex-direction: column;
}

/* 设置列表 */
.setting-list {
  background: #ffffff;
  margin: 30rpx;
  border-radius: 30rpx;
  overflow: hidden;
  border: 1rpx solid #e8f5e9;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.04);
}

.setting-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 32rpx 30rpx;
  border-bottom: 1rpx solid #f0f0f0;
}

.setting-item:last-child {
  border-bottom: none;
}

.item-left {
  display: flex;
  align-items: center;
  gap: 24rpx;
}

.item-icon {
  font-size: 36rpx;
}

.item-label {
  font-size: 30rpx;
  color: #333333;
}

.item-right {
  display: flex;
  align-items: center;
  gap: 16rpx;
}

.item-version {
  font-size: 26rpx;
  color: #aaaaaa;
}

.cache-size {
  font-size: 26rpx;
  color: #aaaaaa;
}

.item-arrow {
  font-size: 36rpx;
  color: #cccccc;
}

/* 退出登录区域 */
.logout-section {
  padding: 30rpx;
  margin-top: auto;
}

.logout-btn {
  width: 100%;
  background: rgba(244, 67, 54, 0.1);
  border: 1rpx solid rgba(244, 67, 54, 0.3);
  border-radius: 60rpx;
  padding: 28rpx;
  font-size: 32rpx;
  font-weight: 500;
  color: #f44336;
  margin-bottom: 60rpx;
}

.logout-btn:active {
  opacity: 0.8;
  transform: scale(0.98);
}

.text-red {
  color: #f44336;
}

/* 密码弹窗 */
.pwd-modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.pwd-modal-content {
  width: 80%;
  background: #ffffff;
  border-radius: 30rpx;
  padding: 40rpx;
}

.pwd-modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 40rpx;
}

.pwd-modal-title {
  font-size: 34rpx;
  font-weight: bold;
  color: #333333;
}

.pwd-modal-close {
  font-size: 36rpx;
  color: #999999;
  padding: 10rpx;
}

.pwd-form-item {
  display: flex;
  align-items: center;
  background: #f8f8f8;
  border-radius: 50rpx;
  padding: 20rpx 30rpx;
  margin-bottom: 30rpx;
}

.pwd-form-label {
  font-size: 28rpx;
  color: #666666;
  width: 140rpx;
  flex-shrink: 0;
}

.pwd-form-item input {
  flex: 1;
  font-size: 28rpx;
  color: #333333;
}

.code-item {
  position: relative;
}

.btn-send-code {
  font-size: 26rpx;
  color: #4CAF50;
  font-weight: bold;
  white-space: nowrap;
  flex-shrink: 0;
  margin-left: 16rpx;
}

.btn-send-code.disabled {
  color: #cccccc;
}

.toggle-pwd {
  font-size: 36rpx;
  padding: 0 10rpx;
  line-height: 44rpx;
  color: #999999;
}

.pwd-modal-footer {
  margin-top: 20rpx;
}

.btn-submit-pwd {
  width: 100%;
  background: linear-gradient(135deg, #4CAF50, #2E7D32);
  border: none;
  border-radius: 50rpx;
  padding: 28rpx;
  font-size: 32rpx;
  font-weight: bold;
  color: #ffffff;
}

.btn-submit-pwd:active {
  opacity: 0.9;
  transform: scale(0.98);
}
</style>