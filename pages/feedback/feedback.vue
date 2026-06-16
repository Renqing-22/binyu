<template>
  <view class="container">
    <view class="form-container">
      <!-- 反馈类型 -->
      <view class="form-group">
        <view class="form-label">反馈类型</view>
        <view class="type-options">
          <view 
            class="type-option" 
            :class="{ active: form.type === 'bug' }"
            @click="selectType('bug')"
          >🐛 功能异常</view>
          <view 
            class="type-option" 
            :class="{ active: form.type === 'suggestion' }"
            @click="selectType('suggestion')"
          >💡 功能建议</view>
          <view 
            class="type-option" 
            :class="{ active: form.type === 'content' }"
            @click="selectType('content')"
          >📝 内容错误</view>
          <view 
            class="type-option" 
            :class="{ active: form.type === 'other' }"
            @click="selectType('other')"
          >📢 其他</view>
        </view>
        <input 
          v-if="form.type === 'other'"
          class="other-type-input"
          v-model="form.otherType"
          placeholder="请输入具体反馈类型"
          placeholder-class="placeholder"
        />
      </view>

      <!-- 反馈内容 -->
      <view class="form-group">
        <view class="form-label">反馈内容</view>
        <textarea 
          v-model="form.content" 
          placeholder="请详细描述您的问题或建议，我们会尽快处理..."
          placeholder-class="placeholder"
          maxlength="500"
          auto-height
        />
        <view class="char-count">{{ form.content.length }}/500</view>
      </view>

      <!-- 联系方式（可选） -->
      <view class="form-group">
        <view class="form-label">联系方式（选填）</view>
        <input type="text" v-model="form.contact" placeholder="手机号/微信号/QQ，方便我们联系您" placeholder-class="placeholder" />
      </view>

      <!-- 上传图片 -->
      <view class="form-group">
        <view class="form-label">上传图片（选填，最多3张）</view>
        <view class="image-list">
          <view class="image-item" v-for="(img, index) in form.images" :key="index">
            <image :src="img" mode="aspectFill"></image>
            <text class="image-delete" @click="removeImage(index)">✕</text>
          </view>
          <view class="image-add" v-if="form.images.length < 3" @click="addImage">
            <text>+</text>
          </view>
        </view>
      </view>

      <!-- 提交按钮 -->
      <button class="submit-btn" @click="handleSubmit" :disabled="isSubmitting">
        {{ isSubmitting ? '提交中...' : '提交反馈' }}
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
      form: {
        type: 'bug',
        content: '',
        contact: '',
        images: [],
        otherType: ''
      }
    }
  },
  methods: {
    selectType(type) {
      this.form.type = type
      if (type !== 'other') {
        this.form.otherType = ''
      }
    },
    addImage() {
      uni.chooseImage({
        count: 3 - this.form.images.length,
        sizeType: ['compressed'],
        sourceType: ['album', 'camera'],
        success: (res) => {
          this.form.images.push(...res.tempFilePaths)
        }
      })
    },
    removeImage(index) {
      this.form.images.splice(index, 1)
    },
    async handleSubmit() {
      if (!this.form.content.trim()) {
        uni.showToast({ title: '请填写反馈内容', icon: 'none' })
        return
      }
      if (this.form.type === 'other' && !this.form.otherType.trim()) {
        uni.showToast({ title: '请输入具体反馈类型', icon: 'none' })
        return
      }

      this.isSubmitting = true
      uni.showLoading({ title: '提交中...', mask: true })

      try {
        // 1. 先上传图片（如果有）
        let imageUrls = []
        if (this.form.images.length > 0) {
          imageUrls = await this.uploadImages()
        }

        // 2. 提交反馈
        const uid = uni.getStorageSync('currentUserId') || ''
        const res = await this.request({
          url: config.baseUrl + '/api/feedback',
          method: 'POST',
          data: {
            user_id: uid,
            type: this.form.type,
            content: this.form.type === 'other'
              ? `【${this.form.otherType.trim()}】${this.form.content.trim()}`
              : this.form.content.trim(),
            contact: this.form.contact || '',
            images: imageUrls
          }
        })

        uni.hideLoading()
        this.isSubmitting = false

        if (res.data && res.data.code === 200) {
          uni.showToast({ title: '反馈已提交', icon: 'success' })
          setTimeout(() => {
            uni.navigateBack()
          }, 1500)
        } else {
          uni.showToast({ title: res.data.message || '提交失败', icon: 'none' })
        }
      } catch (e) {
        uni.hideLoading()
        this.isSubmitting = false
        console.error('提交反馈失败:', e)
        uni.showToast({ title: '网络错误，请稍后重试', icon: 'none' })
      }
    },

    uploadImages() {
      return new Promise((resolve, reject) => {
        const files = this.form.images.map(path => ({ uri: path, name: 'file' }))
        uni.uploadFile({
          url: config.baseUrl + '/api/upload/multiple',
          files: files,
          formData: {},
          success: (res) => {
            try {
              const data = JSON.parse(res.data)
              if (data.code === 200 && data.urls) {
                resolve(data.urls)
              } else {
                reject(new Error(data.message || '图片上传失败'))
              }
            } catch (e) {
              reject(new Error('图片上传响应解析失败'))
            }
          },
          fail: (err) => {
            reject(err)
          }
        })
      })
    },

    request(options) {
      return new Promise((resolve, reject) => {
        uni.request({
          ...options,
          success: resolve,
          fail: reject
        })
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
  box-sizing: border-box;
}

.form-container {
  background: #ffffff;
  border-radius: 30rpx;
  padding: 40rpx;
  border: 1rpx solid #e8f5e9;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.04);
  box-sizing: border-box;
}

.form-group {
  margin-bottom: 40rpx;
  box-sizing: border-box;
}

.form-label {
  font-size: 28rpx;
  color: #333333;
  margin-bottom: 16rpx;
  font-weight: 500;
}

.type-options {
  display: flex;
  flex-wrap: wrap;
  gap: 20rpx;
}

.type-option {
  padding: 16rpx 28rpx;
  background: #f8f8f8;
  border-radius: 50rpx;
  font-size: 26rpx;
  color: #666666;
  border: 1rpx solid #e8e8e8;
}

.type-option.active {
  background: rgba(76, 175, 80, 0.15);
  color: #4CAF50;
  border-color: #4CAF50;
}

.other-type-input {
  margin-top: 20rpx;
  width: 100%;
  box-sizing: border-box;
  height: 80rpx;
  background: #f8f8f8;
  border-radius: 20rpx;
  padding: 0 24rpx;
  font-size: 28rpx;
  color: #333333;
  border: 1rpx solid #e8e8e8;
}

.form-group textarea,
.form-group input {
  width: 100%;
  box-sizing: border-box;
  background: #f8f8f8;
  border-radius: 20rpx;
  padding: 0 24rpx;
  font-size: 28rpx;
  color: #333333;
  border: 1rpx solid #e8e8e8;
}

.form-group input {
  height: 80rpx;
}

.form-group textarea {
  min-height: 200rpx;
  padding: 24rpx;
}

.placeholder {
  color: #cccccc;
}

.char-count {
  text-align: right;
  font-size: 22rpx;
  color: #aaaaaa;
  margin-top: 12rpx;
}

.image-list {
  display: flex;
  flex-wrap: wrap;
  gap: 20rpx;
}

.image-item {
  position: relative;
  width: 160rpx;
  height: 160rpx;
  border-radius: 16rpx;
  overflow: hidden;
}

.image-item image {
  width: 100%;
  height: 100%;
}

.image-delete {
  position: absolute;
  top: 0;
  right: 0;
  width: 40rpx;
  height: 40rpx;
  background: rgba(0, 0, 0, 0.6);
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24rpx;
  border-radius: 0 16rpx 0 16rpx;
}

.image-add {
  width: 160rpx;
  height: 160rpx;
  background: #f8f8f8;
  border: 2rpx dashed #cccccc;
  border-radius: 16rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 60rpx;
  color: #cccccc;
}

.submit-btn {
  width: 100%;
  background: linear-gradient(135deg, #4CAF50, #2E7D32);
  border: none;
  border-radius: 50rpx;
  padding: 28rpx;
  font-size: 32rpx;
  font-weight: bold;
  color: #ffffff;
  margin-top: 20rpx;
}

.submit-btn:active {
  opacity: 0.9;
  transform: scale(0.98);
}
</style>