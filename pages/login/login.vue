<template>
  <view class="container">
    <!-- 顶部装饰 -->
    <view class="top-decoration">
      <view class="circle circle-1"></view>
      <view class="circle circle-2"></view>
      <view class="circle circle-3"></view>
    </view>

    <!-- Logo区域 -->
    <view class="logo-area">
      <view class="logo-icon">
        <text class="icon">🐼</text>
      </view>
      <text class="app-name">濒语</text>
      <text class="slogan">守护生命 · 记录自然</text>
    </view>

    <!-- 表单区域 -->
    <view class="form-area">
      <!-- 登录表单 -->
      <view class="form" v-if="isLogin">
        <!-- 验证码登录 -->
        <template v-if="isCodeLogin">
          <view class="input-group">
            <text class="input-icon">📞</text>
            <input 
              type="number" 
              v-model="loginForm.phone" 
              placeholder="手机号"
              placeholder-class="placeholder"
              maxlength="11"
            />
          </view>
          <view class="input-group code-group">
            <text class="input-icon">✉️</text>
            <input 
              type="number" 
              v-model="loginForm.code" 
              placeholder="验证码"
              placeholder-class="placeholder"
              maxlength="6"
            />
            <text 
              class="btn-code" 
              :class="{ disabled: countdown > 0 }"
              @click="sendCode"
            >
              {{ countdown > 0 ? countdown + 's' : '获取验证码' }}
            </text>
          </view>
          <view class="login-type-switch">
            <text @click="switchLoginType(false)">使用密码登录</text>
          </view>
        </template>

        <!-- 密码登录 -->
        <template v-else>
          <view class="input-group">
            <text class="input-icon">👤</text>
            <input 
              type="text" 
              v-model="loginForm.account" 
              placeholder="用户名/手机号/邮箱"
              placeholder-class="placeholder"
            />
          </view>
          <view class="input-group">
            <text class="input-icon">🔒</text>
            <input 
              :type="showPassword ? 'text' : 'password'" 
              v-model="loginForm.password" 
              placeholder="密码"
              placeholder-class="placeholder"
            />
            <text class="toggle-pwd" @click="togglePasswordVisibility('login')">
              {{ showPassword ? '👁️' : '👁️‍🗨️' }}
            </text>
          </view>
          <view class="login-type-switch">
            <text @click="switchLoginType(true)">使用验证码登录</text>
          </view>
        </template>

        <button class="btn-login" @click="handleLogin">登录</button>
        
        <view class="register-link">
          <text>还没有账号？</text>
          <text class="link" @click="switchTab(false)">立即注册</text>
        </view>

        <!-- 微信一键登录 -->
        <view class="wx-login-wrap">
          <view class="divider">
            <view class="line"></view>
            <text class="divider-text">其他登录方式</text>
            <view class="line"></view>
          </view>
          <button class="btn-wx-login" @click="handleWxLogin">
            <image class="wx-icon-img" src="/static/icon/wechat.png" mode="aspectFit" />
            <text>微信一键登录</text>
          </button>
        </view>

        <view class="agree">
          <checkbox value="agree" :checked="agreeTerms" @click="agreeTerms = !agreeTerms" checked/>
          <text>我已阅读并同意《用户协议》和《隐私政策》</text>
        </view>
      </view>

      <!-- 注册表单 -->
      <view class="form" v-else style="padding-top: 20rpx;">
        <view class="input-group">
          <text class="input-icon">👤</text>
          <input type="text" v-model="registerForm.username" placeholder="用户名（必填）" placeholder-class="placeholder" />
        </view>
        <view class="input-group">
          <text class="input-icon">📱</text>
          <input type="text" v-model="registerForm.phone" placeholder="手机号（必填）" placeholder-class="placeholder" />
        </view>
        <view class="input-group code-group">
          <text class="input-icon">📩</text>
          <input 
            type="text" 
            v-model="registerForm.code" 
            placeholder="验证码" 
            placeholder-class="placeholder"
          />
          <text 
            class="btn-code" 
            :class="{ disabled: countdown > 0 }"
            @click="sendCode('register')"
          >
            {{ countdown > 0 ? countdown + 's' : '获取验证码' }}
          </text>
        </view>
        <view class="input-group">
          <text class="input-icon">🔒</text>
          <input 
            :type="showRegPwd ? 'text' : 'password'" 
            v-model="registerForm.password" 
            placeholder="密码（至少6位）"
            placeholder-class="placeholder"
          />
          <text class="toggle-pwd" @click="togglePasswordVisibility('register')">
            {{ showRegPwd ? '👁️' : '👁️‍🗨️' }}
          </text>
        </view>
        <view class="input-group">
          <text class="input-icon">🔒</text>
          <input 
            :type="showConfirmPwd ? 'text' : 'password'" 
            v-model="registerForm.confirmPassword" 
            placeholder="确认密码"
            placeholder-class="placeholder"
          />
          <text class="toggle-pwd" @click="togglePasswordVisibility('confirm')">
            {{ showConfirmPwd ? '👁️' : '👁️‍🗨️' }}
          </text>
        </view>
        <view class="agree">
          <checkbox value="agree" :checked="agreeTerms" @click="agreeTerms = !agreeTerms" checked/>
          <text>我已阅读并同意《用户协议》和《隐私政策》</text>
        </view>
        <button class="btn-register" @click="handleRegister">注册</button>
        
        <view class="register-link">
          <text>已有账号？</text>
          <text class="link" @click="switchTab(true)">返回登录</text>
        </view>
      </view>
    </view>

    <!-- 底部提示 -->
    <view class="footer">
      <text>© 2024 濒危动物科普 | 守护生物多样性</text>
    </view>
  </view>
</template>

<script>
import config from '@/common/config.js'
export default {
  data() {
    return {
      isLogin: true,
      isCodeLogin: true,        // 验证码登录/密码登录切换，默认验证码登录
      showPassword: false,      // 登录密码显示/隐藏
      showRegPwd: false,        // 注册密码显示/隐藏
      showConfirmPwd: false,    // 确认密码显示/隐藏
      countdown: 0,             // 验证码倒计时
      countdownTimer: null,
      agreeTerms: true,
      loginForm: {
        account: '',
        password: '',
        phone: '',
        code: ''
      },
      registerForm: {
        username: '',
        email: '',
        phone: '',
        code: '',
        password: '',
        confirmPassword: '',
        nickname: ''
      }
    }
  },
  onLoad() {
    // 页面加载
  },
  onUnload() {
    if (this.countdownTimer) {
      clearInterval(this.countdownTimer)
    }
  },
  methods: {
    // 切换密码可见性
    togglePasswordVisibility(type) {
      if (type === 'login') {
        this.showPassword = !this.showPassword
      } else if (type === 'register') {
        this.showRegPwd = !this.showRegPwd
      } else if (type === 'confirm') {
        this.showConfirmPwd = !this.showConfirmPwd
      }
    },
    
    // API 地址
    getApiUrl() {
      return config.baseUrl + '/api/users'
    },
    
    switchTab(isLogin) {
      this.isLogin = isLogin
      this.agreeTerms = true
      // 切换时重置倒计时
      if (this.countdownTimer) {
        clearInterval(this.countdownTimer)
        this.countdownTimer = null
      }
      this.countdown = 0
    },

    // 切换登录方式
    switchLoginType(isCode) {
      this.isCodeLogin = isCode
    },

    // 发送验证码
    async sendCode(type = 'login') {
      if (this.countdown > 0) return
      const phone = type === 'register'
        ? this.registerForm.phone.trim()
        : this.loginForm.phone.trim()
      const phoneRegex = /^1[3-9]\d{9}$/
      if (!phoneRegex.test(phone)) {
        uni.showToast({ title: '请输入正确的手机号', icon: 'none', duration: 2000 })
        return
      }
      uni.showLoading({ title: '发送中...', mask: true })
      try {
        const res = await uni.request({
          url: this.getApiUrl() + '/sendCode',
          method: 'POST',
          data: { phone, type }
        })
        uni.hideLoading()
        if (res.data.code === 200) {
          uni.showToast({ title: '验证码已发送', icon: 'success', duration: 2000 })
          this.startCountdown()
        } else {
          const msg = res.data.message || '发送失败'
          // 登录场景：手机号未注册时弹窗引导去注册
          if (msg.includes('未注册')) {
            uni.showModal({
              title: '提示',
              content: '该手机号尚未注册，是否前往注册？',
              confirmText: '去注册',
              cancelText: '关闭',
              success: (modalRes) => {
                if (modalRes.confirm) {
                  this.isLogin = false
                  this.registerForm.phone = phone
                }
              }
            })
          } else {
            uni.showToast({ title: msg, icon: 'none', duration: 2000 })
          }
        }
      } catch (err) {
        uni.hideLoading()
        console.error('发送验证码失败:', err)
        // 后端未实现时，模拟倒计时
        this.startCountdown()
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

    // 登录成功处理
    loginSuccess(user) {
      const userInfo = {
        id: user.id,
        username: user.username,
        nickname: user.nickname,
        avatar: user.avatar || config.imgUrl(),
        bio: user.bio || '热爱自然，保护动物',
        gender: user.gender || 0,
        email: user.email,
        phone: user.phone
      }
      uni.setStorageSync('isLogin', true)
      uni.setStorageSync('userInfo', userInfo)
      uni.setStorageSync('currentUserId', user.id)
      uni.showToast({ title: '登录成功', icon: 'success', duration: 1500 })
      setTimeout(() => {
        uni.switchTab({ url: '/pages/index/index' })
      }, 1500)
    },

    async handleLogin() {
      if (this.isCodeLogin) {
        await this.handleCodeLogin()
      } else {
        await this.handlePasswordLogin()
      }
    },

    // 验证码登录
    async handleCodeLogin() {
      const phone = this.loginForm.phone.trim()
      const code = this.loginForm.code.trim()
      const phoneRegex = /^1[3-9]\d{9}$/
      
      if (!phoneRegex.test(phone)) {
        uni.showToast({ title: '请输入正确的手机号', icon: 'none', duration: 2000 })
        return
      }
      if (!code) {
        uni.showToast({ title: '请输入验证码', icon: 'none', duration: 2000 })
        return
      }
      if (!this.agreeTerms) {
        uni.showToast({ title: '请先同意用户协议', icon: 'none', duration: 2000 })
        return
      }

      uni.showLoading({ title: '登录中...', mask: true })
      try {
        const res = await uni.request({
          url: this.getApiUrl() + '/codeLogin',
          method: 'POST',
          data: { phone, code }
        })
        uni.hideLoading()
        if (res.data.code === 200) {
          this.loginSuccess(res.data.data)
        } else {
          const msg = res.data.message || '验证码错误'
          // 如果手机号未注册，弹窗引导去注册
          if (msg.includes('未注册')) {
            uni.showModal({
              title: '提示',
              content: '该手机号尚未注册，是否前往注册？',
              confirmText: '去注册',
              cancelText: '关闭',
              success: (modalRes) => {
                if (modalRes.confirm) {
                  this.isLogin = false
                  this.registerForm.phone = phone
                }
              }
            })
          } else {
            uni.showToast({ title: msg, icon: 'none', duration: 2000 })
          }
        }
      } catch (err) {
        uni.hideLoading()
        console.error('验证码登录失败:', err)
        uni.showToast({ title: '网络错误，请检查后端服务是否启动', icon: 'none', duration: 2000 })
      }
    },

    // 密码登录
    async handlePasswordLogin() {
      const account = this.loginForm.account.trim()
      const password = this.loginForm.password

      if (!account || !password) {
        uni.showToast({ title: '请填写完整信息', icon: 'none', duration: 2000 })
        return
      }

      if (!this.agreeTerms) {
        uni.showToast({ title: '请先同意用户协议', icon: 'none', duration: 2000 })
        return
      }

      uni.showLoading({ title: '登录中...', mask: true })

      try {
        const res = await uni.request({
          url: this.getApiUrl() + '/login',
          method: 'POST',
          data: { account, password }
        })

        uni.hideLoading()

        if (res.data.code === 200) {
          this.loginSuccess(res.data.data)
        } else {
          const msg = res.data.message || '登录失败'
          // 账号不存在时弹窗引导去注册
          if (msg.includes('不存在')) {
            uni.showModal({
              title: '提示',
              content: '该账号尚未注册，是否前往注册？',
              confirmText: '去注册',
              cancelText: '关闭',
              success: (modalRes) => {
                if (modalRes.confirm) {
                  this.isLogin = false
                  // 尝试提取手机号
                  if (/^1[3-9]\d{9}$/.test(account)) {
                    this.registerForm.phone = account
                  }
                }
              }
            })
          } else {
            uni.showToast({ title: msg, icon: 'none', duration: 2000 })
          }
        }
      } catch (err) {
        uni.hideLoading()
        console.error('登录失败:', err)
        uni.showToast({ title: '网络错误，请检查后端服务是否启动', icon: 'none', duration: 2000 })
      }
    },

    // 微信一键登录
    handleWxLogin() {
      uni.showLoading({ title: '登录中...', mask: true })
      uni.login({
        success: async (loginRes) => {
          if (!loginRes.code) {
            uni.hideLoading()
            // #ifndef MP-WEIXIN
            uni.showToast({ title: '请在微信小程序中测试微信登录', icon: 'none', duration: 2000 })
            // #endif
            return
          }
          try {
            const res = await uni.request({
              url: this.getApiUrl() + '/wxLogin',
              method: 'POST',
              data: { code: loginRes.code }
            })
            uni.hideLoading()
            if (res.data.code === 200) {
              this.loginSuccess(res.data.data)
            } else {
              uni.showToast({ title: res.data.message || '微信登录失败', icon: 'none', duration: 2000 })
            }
          } catch (err) {
            uni.hideLoading()
            console.error('微信登录失败:', err)
            uni.showToast({ title: '网络错误，请检查后端服务是否启动', icon: 'none', duration: 2000 })
          }
        },
        fail: () => {
          uni.hideLoading()
          // #ifdef MP-WEIXIN
          uni.showToast({ title: '微信授权失败', icon: 'none', duration: 2000 })
          // #endif
          // #ifndef MP-WEIXIN
          uni.showToast({ title: '请在微信小程序中测试微信登录', icon: 'none', duration: 2000 })
          // #endif
        }
      })
    },
    
    async handleRegister() {
      const { username, phone, password, confirmPassword } = this.registerForm
      const trimmedUsername = username.trim()
      const trimmedPhone = phone.trim()

      if (!trimmedUsername) {
        uni.showToast({ title: '请填写用户名', icon: 'none', duration: 2000 })
        return
      }

      if (!trimmedPhone) {
        uni.showToast({ title: '请填写手机号', icon: 'none', duration: 2000 })
        return
      }
      
      const phoneRegex = /^1[3-9]\d{9}$/
      if (!phoneRegex.test(trimmedPhone)) {
        uni.showToast({ title: '请输入正确的手机号', icon: 'none', duration: 2000 })
        return
      }
      
      const code = this.registerForm.code.trim()
      if (!code) {
        uni.showToast({ title: '请输入验证码', icon: 'none', duration: 2000 })
        return
      }

      if (!password) {
        uni.showToast({ title: '请填写密码', icon: 'none', duration: 2000 })
        return
      }

      if (password !== confirmPassword) {
        uni.showToast({ title: '两次输入的密码不一致', icon: 'none', duration: 2000 })
        return
      }

      if (!this.agreeTerms) {
        uni.showToast({ title: '请同意用户协议', icon: 'none', duration: 2000 })
        return
      }

      if (password.length < 6) {
        uni.showToast({ title: '密码长度至少6位', icon: 'none', duration: 2000 })
        return
      }
      
      uni.showLoading({ title: '注册中...', mask: true })
      
      try {
        const res = await uni.request({
          url: this.getApiUrl() + '/register',
          method: 'POST',
          data: {
            username: trimmedUsername,
            phone: trimmedPhone,
            password: password
          }
        })
        
        uni.hideLoading()
        
        if (res.data.code === 200) {
          uni.showToast({ title: '注册成功！', icon: 'success', duration: 2500 })
          
          this.registerForm = {
            username: '',
            phone: '',
            code: '',
            password: '',
            confirmPassword: ''
          }
          setTimeout(() => {
            this.isLogin = true
            this.loginForm.account = trimmedUsername
            this.loginForm.password = ''
          }, 2500)
        } else {
          uni.showToast({ title: res.data.message, icon: 'none', duration: 2000 })
        }
      } catch (err) {
        uni.hideLoading()
        console.error('注册失败:', err)
        uni.showToast({ title: '网络错误，请检查后端服务是否启动', icon: 'none', duration: 2000 })
      }
    }
  }
}
</script>

<style scoped>
.container {
  min-height: 100vh;
  background: linear-gradient(135deg, #f5f5f5 0%, #ffffff 50%, #f0f8f0 100%);
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60rpx 0;
}

.top-decoration {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 400rpx;
  overflow: hidden;
}

.circle {
  position: absolute;
  border-radius: 50%;
  background: rgba(76, 175, 80, 0.08);
}

.circle-1 {
  width: 300rpx;
  height: 300rpx;
  top: -100rpx;
  left: -100rpx;
}

.circle-2 {
  width: 500rpx;
  height: 500rpx;
  top: -200rpx;
  right: -150rpx;
}

.circle-3 {
  width: 200rpx;
  height: 200rpx;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
}

.logo-area {
  text-align: center;
  margin-bottom: 60rpx;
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
  box-shadow: 0 10rpx 30rpx rgba(76, 175, 80, 0.3);
}

.logo-icon .icon {
  font-size: 80rpx;
}

.app-name {
  display: block;
  font-size: 40rpx;
  font-weight: bold;
  color: #2E7D32;
  margin-bottom: 16rpx;
}

.slogan {
  font-size: 24rpx;
  color: #666666;
}

.form-area {
  margin: 0 60rpx;
  width: calc(100% - 120rpx);
  background: rgba(255, 255, 255, 0.95);
  border-radius: 40rpx;
  padding: 40rpx;
  backdrop-filter: blur(10px);
  border: 1rpx solid rgba(76, 175, 80, 0.2);
  box-shadow: 0 8rpx 32rpx rgba(0, 0, 0, 0.05);
}

.input-group {
  display: flex;
  align-items: center;
  background: #f8f8f8;
  border-radius: 50rpx;
  padding: 20rpx 30rpx;
  margin-bottom: 30rpx;
  border: 1rpx solid #e8e8e8;
  transition: all 0.3s;
}

.input-group:focus-within {
  border-color: #4CAF50;
  box-shadow: 0 0 20rpx rgba(76, 175, 80, 0.15);
  background: #ffffff;
}

.input-icon {
  font-size: 36rpx;
  margin-right: 20rpx;
}

.input-group input {
  flex: 1;
  font-size: 28rpx;
  color: #333333;
  height: 44rpx;
  line-height: 44rpx;
}

.placeholder {
  color: #cccccc;
}

/* 密码眼睛按钮样式 */
.toggle-pwd {
  font-size: 36rpx;
  padding: 0 10rpx;
  line-height: 44rpx;
  color: #999999;
}

/* 登录方式切换 */
.login-type-switch {
  text-align: right;
  margin-bottom: 30rpx;
  padding-right: 30rpx;
}

.login-type-switch text {
  font-size: 26rpx;
  color: #4CAF50;
}

/* 还没有账号?立即注册 */
.register-link {
  text-align: center;
  margin-bottom: 30rpx;
  font-size: 26rpx;
  color: #999;
}

.register-link .link {
  color: #4CAF50;
  font-weight: bold;
}

/* 微信登录 */
.wx-login-wrap {
  margin-bottom: 30rpx;
}

.divider {
  display: flex;
  align-items: center;
  margin-bottom: 30rpx;
}

.divider .line {
  flex: 1;
  height: 1rpx;
  background: #e8e8e8;
}

.divider-text {
  padding: 0 30rpx;
  font-size: 24rpx;
  color: #bbbbbb;
}

.btn-wx-login {
  width: 100%;
  background: #ffffff;
  border: 2rpx solid #4CAF50;
  border-radius: 50rpx;
  padding: 16rpx 24rpx;
  font-size: 28rpx;
  color: #4CAF50;
  font-weight: bold;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12rpx;
}

.btn-wx-login .wx-icon-img {
  width: 36rpx;
  height: 36rpx;
}

.btn-wx-login:active {
  background: #f0f8f0;
}

/* 验证码按钮 */
.code-group {
  position: relative;
}

.btn-code {
  font-size: 26rpx;
  color: #4CAF50;
  font-weight: bold;
  padding: 0 10rpx;
  white-space: nowrap;
  flex-shrink: 0;
}

.btn-code.disabled {
  color: #cccccc;
}

.btn-login, .btn-register {
  width: 100%;
  background: linear-gradient(135deg, #4CAF50, #2E7D32);
  border: none;
  border-radius: 50rpx;
  padding: 28rpx;
  font-size: 32rpx;
  font-weight: bold;
  color: #ffffff;
  margin-bottom: 24rpx;
}

.btn-login:active, .btn-register:active {
  opacity: 0.9;
  transform: scale(0.98);
}

.agree {
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 40rpx;
  font-size: 24rpx;
  color: #666666;
}

.agree checkbox {
  transform: scale(0.7);
}

.agree text {
  margin-left: 8rpx;
}

.footer {
  text-align: center;
  font-size: 22rpx;
  color: #aaaaaa;
  margin-top: 60rpx;
}
</style>