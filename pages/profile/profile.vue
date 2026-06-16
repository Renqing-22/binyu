<template>
  <view class="container">
    <view class="form-container">
      <!-- 头像 -->
      <view class="avatar-section" @click="changeAvatar">
        <image :src="getAvatarUrl(form.avatar)" mode="aspectFill"></image>
        <view class="change-avatar">
          <text>更换头像</text>
        </view>
      </view>

      <!-- 表单 -->
      <view class="form-group">
        <view class="form-label">昵称</view>
        <input type="text" v-model="form.nickname" placeholder="请输入昵称" placeholder-class="placeholder" />
      </view>

      <!-- 用户名修改 - 现在可以编辑了 -->
      <view class="form-group">
        <view class="form-label">用户名</view>
        <input type="text" v-model="form.username" placeholder="请输入用户名" placeholder-class="placeholder" />
      </view>

      <view class="form-group">
        <view class="form-label">性别</view>
        <picker mode="selector" :range="genderOptions" :value="genderIndex" @change="onGenderChange">
          <view class="picker-value">
            {{ genderOptions[genderIndex] || '请选择性别' }}
          </view>
        </picker>
      </view>

      <view class="form-group">
        <view class="form-label">生日</view>
        <picker mode="date" :value="form.birthday" @change="onBirthdayChange">
          <view class="picker-value">
            {{ form.birthday || '请选择生日' }}
          </view>
        </picker>
      </view>

      <view class="form-group">
        <view class="form-label">手机号</view>
        <input type="number" v-model="form.phone" placeholder="请输入手机号" placeholder-class="placeholder" />
      </view>

      <view class="form-group">
        <view class="form-label">邮箱</view>
        <input type="text" v-model="form.email" placeholder="请输入邮箱" placeholder-class="placeholder" />
      </view>

      <view class="form-group">
        <view class="form-label">个人简介</view>
        <textarea 
          v-model="form.bio" 
          placeholder="介绍一下自己吧~" 
          placeholder-class="placeholder"
          maxlength="200"
          auto-height
        />
        <view class="char-count">{{ form.bio ? form.bio.length : 0 }}/200</view>
      </view>

      <!-- 提交按钮 -->
      <button class="submit-btn" @click="handleSubmit" :disabled="isSubmitting">
        {{ isSubmitting ? '保存中...' : '保存修改' }}
      </button>
    </view>
  </view>
</template>

<script>
import config from '@/common/config.js'
export default {
  data() {
    return {
      isSubmitting: false,
      genderOptions: ['男', '女'],
      form: {
        id: '',
        nickname: '',
        username: '',
        gender: 0,
        birthday: '',
        phone: '',
        email: '',
        bio: '',
        avatar: ''
      }
    }
  },
  computed: {
    genderIndex() {
      // 数据库 gender: 0=男, 1=女
      return this.form.gender === 1 ? 1 : 0
    }
  },
  onLoad() {
    this.loadUserInfo()
  },
  methods: {
    // API 地址
    getApiUrl(path) {
      return config.baseUrl + '/api' + path
    },

    // 处理头像 URL：相对路径拼接为完整 URL
    getAvatarUrl(avatar) {
      return config.imgUrl(avatar)
    },
    
    // 计算年龄
    calculateAge(birthday) {
      if (!birthday) return ''
      const birthDate = new Date(birthday)
      const today = new Date()
      let age = today.getFullYear() - birthDate.getFullYear()
      const monthDiff = today.getMonth() - birthDate.getMonth()
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--
      }
      return age
    },
    
    async loadUserInfo() {
      uni.showLoading({ title: '加载中...', mask: true })
      
      try {
        // 从本地存储获取用户ID
        const userId = uni.getStorageSync('currentUserId')
        if (!userId) {
          uni.hideLoading()
          uni.showToast({ title: '请先登录', icon: 'none' })
          setTimeout(() => {
            uni.reLaunch({ url: '/pages/login/login' })
          }, 1500)
          return
        }
        
        // 从后端获取用户信息
        const res = await uni.request({
          url: this.getApiUrl('/users/' + userId),
          method: 'GET'
        })
        
        uni.hideLoading()
        
        if (res.data.code === 200) {
          const user = res.data.data
          this.form = {
            id: user.id,
            nickname: user.nickname || '',
            username: user.username || '',
            gender: user.gender || 0,
            birthday: user.birthday || '',
            phone: user.phone || '',
            email: user.email || '',
            bio: user.bio || '',
            avatar: user.avatar || ''
          }
        } else {
          // 如果后端获取失败，从本地存储获取
          const userInfo = uni.getStorageSync('userInfo')
          if (userInfo) {
            this.form = {
              id: userInfo.id || '',
              nickname: userInfo.nickname || '',
              username: userInfo.username || '',
              gender: userInfo.gender || 0,
              birthday: userInfo.birthday || '',
              phone: userInfo.phone || '',
              email: userInfo.email || '',
              bio: userInfo.bio || '',
              avatar: userInfo.avatar || ''
            }
          }
        }
      } catch (err) {
        uni.hideLoading()
        console.error('加载用户信息失败:', err)
        // 降级：从本地存储获取
        const userInfo = uni.getStorageSync('userInfo')
        if (userInfo) {
          this.form = {
            id: userInfo.id || '',
            nickname: userInfo.nickname || '',
            username: userInfo.username || '',
            gender: userInfo.gender || 0,
            birthday: userInfo.birthday || '',
            phone: userInfo.phone || '',
            email: userInfo.email || '',
            bio: userInfo.bio || '',
            avatar: userInfo.avatar || ''
          }
        }
      }
    },

    changeAvatar() {
      uni.chooseImage({
        count: 1,
        sizeType: ['compressed'],
        sourceType: ['album', 'camera'],
        success: (res) => {
          const tempFilePath = res.tempFilePaths[0]
          // 上传到服务器
          uni.showLoading({ title: '上传中...', mask: true })
          uni.uploadFile({
            url: this.getApiUrl('/upload/single'),
            filePath: tempFilePath,
            name: 'file',
            success: (uploadRes) => {
              uni.hideLoading()
              try {
                const data = JSON.parse(uploadRes.data)
                if (data.code === 200) {
                  this.form.avatar = data.url
                  uni.showToast({ title: '头像已更新', icon: 'success' })
                } else {
                  uni.showToast({ title: '上传失败', icon: 'none' })
                }
              } catch (e) {
                uni.showToast({ title: '上传失败', icon: 'none' })
              }
            },
            fail: () => {
              uni.hideLoading()
              uni.showToast({ title: '上传失败', icon: 'none' })
            }
          })
        }
      })
    },
    
    onBirthdayChange(e) {
      this.form.birthday = e.detail.value
    },

    onGenderChange(e) {
      // picker index: 0=男, 1=女，直接对应数据库 gender 值
      this.form.gender = e.detail.value
    },
    
    async handleSubmit() {
      // 验证必填项
      if (!this.form.nickname) {
        uni.showToast({ title: '请填写昵称', icon: 'none' })
        return
      }
      
      if (!this.form.username) {
        uni.showToast({ title: '请填写用户名', icon: 'none' })
        return
      }
      
      // 验证用户名格式（字母数字下划线，3-20位）
      const usernameRegex = /^[a-zA-Z0-9_]{3,20}$/
      if (!usernameRegex.test(this.form.username)) {
        uni.showToast({ title: '用户名必须为3-20位字母、数字或下划线', icon: 'none' })
        return
      }
      
      if (this.form.phone && !/^1[3-9]\d{9}$/.test(this.form.phone)) {
        uni.showToast({ title: '请输入正确的手机号', icon: 'none' })
        return
      }
      
      if (this.form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.form.email)) {
        uni.showToast({ title: '请输入正确的邮箱', icon: 'none' })
        return
      }
      
      this.isSubmitting = true
      uni.showLoading({ title: '保存中...', mask: true })
      
      try {
        // 准备要提交的数据（包含用户名）
        const submitData = {
          nickname: this.form.nickname,
          username: this.form.username,  // 添加用户名
          gender: this.form.gender,
          birthday: this.form.birthday,
          phone: this.form.phone,
          email: this.form.email,
          bio: this.form.bio,
          avatar: this.form.avatar
        }
        
        // 调用后端接口更新用户信息
        const res = await uni.request({
          url: this.getApiUrl('/users/' + this.form.id),
          method: 'PUT',
          data: submitData
        })
        
        uni.hideLoading()
        this.isSubmitting = false
        
        if (res.data.code === 200) {
          // 计算年龄
          const age = this.calculateAge(this.form.birthday)
          
          // 更新本地存储的用户信息
          const updatedUserInfo = {
            id: this.form.id,
            username: this.form.username,
            nickname: this.form.nickname,
            avatar: this.form.avatar,
            bio: this.form.bio,
            gender: this.form.gender,
            email: this.form.email,
            phone: this.form.phone,
            birthday: this.form.birthday,
            age: age
          }
          uni.setStorageSync('userInfo', updatedUserInfo)
          
          uni.showToast({ title: '保存成功', icon: 'success' })
          setTimeout(() => {
            uni.navigateBack()
          }, 1500)
        } else {
          uni.showToast({ title: res.data.message || '保存失败', icon: 'none' })
        }
      } catch (err) {
        uni.hideLoading()
        this.isSubmitting = false
        console.error('保存失败:', err)
        
        if (err.errMsg && err.errMsg.includes('timeout')) {
          uni.showToast({ title: '网络超时，请检查后端服务', icon: 'none' })
        } else {
          uni.showToast({ title: '保存失败，请重试', icon: 'none' })
        }
      }
    }
  }
}
</script>

<style scoped>
.container {
  min-height: 100vh;
  background: linear-gradient(135deg, #f5f5f5 0%, #ffffff 50%, #f0f8f0 100%);
  padding: 20rpx;
}

.form-container {
  background: #ffffff;
  border-radius: 20rpx;
  padding: 30rpx;
  border: 1rpx solid #e8f5e9;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.04);
}

/* 头像区域 */
.avatar-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 36rpx;
}

.avatar-section image {
  width: 160rpx;
  height: 160rpx;
  border-radius: 50%;
  border: 3rpx solid #4CAF50;
  margin-bottom: 20rpx;
}

.change-avatar {
  background: rgba(76, 175, 80, 0.1);
  padding: 10rpx 30rpx;
  border-radius: 40rpx;
}

.change-avatar text {
  font-size: 24rpx;
  color: #4CAF50;
}

/* 表单项 */
.form-group {
  margin-bottom: 28rpx;
}

.form-label {
  font-size: 28rpx;
  color: #333333;
  margin-bottom: 16rpx;
  font-weight: 500;
}

.form-group input,
.picker-value {
  width: 100%;
  height: 80rpx;
  line-height: 80rpx;
  background: #f8f8f8;
  border-radius: 16rpx;
  padding: 0 24rpx;
  font-size: 28rpx;
  color: #333333;
  border: 1rpx solid #e8e8e8;
  box-sizing: border-box;
}

.form-group textarea {
  width: 100%;
  min-height: 160rpx;
  background: #f8f8f8;
  border-radius: 16rpx;
  padding: 20rpx 24rpx;
  font-size: 28rpx;
  color: #333333;
  border: 1rpx solid #e8e8e8;
  box-sizing: border-box;
}

.placeholder {
  color: #cccccc;
}

.disabled-tip {
  font-size: 22rpx;
  color: #aaaaaa;
  margin-top: 12rpx;
  display: block;
}

/* 字数统计 */
.char-count {
  text-align: right;
  font-size: 22rpx;
  color: #aaaaaa;
  margin-top: 12rpx;
}

/* 提交按钮 */
.submit-btn {
  width: 100%;
  background: linear-gradient(135deg, #4CAF50, #2E7D32);
  border: none;
  border-radius: 50rpx;
  padding: 28rpx;
  font-size: 32rpx;
  font-weight: bold;
  color: #ffffff;
  margin-top: 40rpx;
}

.submit-btn:active {
  opacity: 0.9;
  transform: scale(0.98);
}

.submit-btn[disabled] {
  opacity: 0.6;
}
</style>