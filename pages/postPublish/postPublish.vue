<template>
	<view class="publish-container">
		<!-- 内容输入区 -->
		<view class="content-area">
			<textarea
				class="content-input"
				v-model="content"
				placeholder="分享你的想法..."
				maxlength="500"
				:auto-height="false"
				:focus="true"
			></textarea>
			<text class="word-count">{{ content.length }}/500</text>
		</view>

		<!-- 图片选择区 -->
		<view class="image-area">
			<view class="image-list">
				<view class="image-item" v-for="(img, index) in imageList" :key="index">
					<image :src="img" mode="aspectFill" class="preview-img"></image>
					<view class="delete-btn" @click="removeImage(index)">
						<text class="delete-icon">×</text>
					</view>
				</view>
				<view class="add-image-btn" @click="chooseImage" v-if="imageList.length < 9">
					<text class="add-icon">+</text>
					<text class="add-text">添加图片</text>
				</view>
			</view>
		</view>

		<!-- 底部发布按钮 -->
		<view class="bottom-bar">
			<view :class="['submit-btn', canSubmit ? 'active' : '']" @click="submitPost">
				<text class="submit-text">发布</text>
			</view>
		</view>
	</view>
</template>

<script>
import config from '@/common/config.js'
const BASE_URL = config.baseUrl + '/api'

export default {
	data() {
		return {
			content: '',
			imageList: [],
			currentUserId: 1
		}
	},

	onLoad() {
		var uid = uni.getStorageSync('currentUserId');
		if (uid) {
			this.currentUserId = parseInt(uid);
		}
	},

	computed: {
		canSubmit() {
			return this.content.trim().length > 0 || this.imageList.length > 0;
		}
	},

	methods: {
		goBack() {
			uni.navigateBack();
		},

		chooseImage() {
			var self = this;
			var remain = 9 - self.imageList.length;
			uni.chooseImage({
				count: remain,
				sizeType: ['compressed'],
				sourceType: ['album', 'camera'],
				success: function(res) {
					self.imageList = self.imageList.concat(res.tempFilePaths);
				}
			});
		},

		removeImage(index) {
			this.imageList.splice(index, 1);
		},

		submitPost() {
			var self = this;
			if (!self.canSubmit) {
				uni.showToast({ title: '请输入内容或添加图片', icon: 'none' });
				return;
			}

			uni.showLoading({ title: '发布中...', mask: true });

			// 如果有图片，先上传所有图片再提交
			if (self.imageList.length > 0) {
				self.uploadImagesAndSubmit();
			} else {
				self.doSubmit([]);
			}
		},

		uploadImagesAndSubmit() {
			var self = this;
			var uploadedUrls = [];
			var total = self.imageList.length;
			var done = 0;

			// 多张图片并发上传
			self.imageList.forEach(function(path, idx) {
				uni.uploadFile({
					url: BASE_URL + '/upload/single',
					filePath: path,
					name: 'file',
					success: function(res) {
						try {
							var data = JSON.parse(res.data);
							if (data.code === 200 && data.url) {
								uploadedUrls[idx] = data.url;
							}
						} catch (e) {
							console.error('解析上传结果失败:', e);
						}
					},
					fail: function(e) {
						console.error('图片上传失败:', e);
					},
					complete: function() {
						done++;
						if (done >= total) {
							var validUrls = uploadedUrls.filter(function(u) { return !!u; });
							self.doSubmit(validUrls);
						}
					}
				});
			});
		},

		doSubmit(imageUrls) {
			var self = this;
			uni.request({
				url: BASE_URL + '/posts',
				method: 'POST',
				data: {
					user_id: self.currentUserId,
					content: self.content.trim(),
					images: imageUrls
				},
				success: function(res) {
					uni.hideLoading();
					if (res.data && res.data.code === 200) {
						uni.showToast({ title: '发布成功', icon: 'success' });
						// 通知社区页刷新
						uni.$emit('postPublished', res.data.data);
						setTimeout(function() {
							uni.navigateBack();
						}, 800);
					} else {
						uni.showToast({ title: res.data.message || '发布失败', icon: 'none' });
					}
				},
				fail: function() {
					uni.hideLoading();
					uni.showToast({ title: '网络请求失败', icon: 'none' });
				}
			});
		}
	}
}
</script>

<style scoped>
.publish-container {
	min-height: 100vh;
	background-color: #ffffff;
	padding-bottom: 140rpx;
}

/* 内容输入区 */
.content-area {
	padding: 30rpx;
	margin: 24rpx;
	background-color: #ffffff;
	border-radius: 16rpx;
	border: 2rpx solid #e0e0e0;
	position: relative;
}

.content-input {
	width: 100%;
	min-height: 280rpx;
	color: #333;
	font-size: 28rpx;
	line-height: 1.6;
	background: transparent;
}

.word-count {
	position: absolute;
	bottom: 20rpx;
	right: 30rpx;
	color: #bbb;
	font-size: 22rpx;
}

/* 图片选择区 */
.image-area {
	padding: 0 24rpx;
	margin-bottom: 20rpx;
}

.image-list {
	display: flex;
	flex-wrap: wrap;
	gap: 16rpx;
}

.image-item {
	position: relative;
	width: 200rpx;
	height: 200rpx;
	border-radius: 12rpx;
	overflow: hidden;
	background-color: #ffffff;
}

.preview-img {
	width: 100%;
	height: 100%;
}

.delete-btn {
	position: absolute;
	top: 4rpx;
	right: 4rpx;
	width: 36rpx;
	height: 36rpx;
	background: rgba(0, 0, 0, 0.5);
	border-radius: 50%;
	display: flex;
	align-items: center;
	justify-content: center;
}

.delete-icon {
	color: #fff;
	font-size: 24rpx;
	line-height: 1;
}

.add-image-btn {
	width: 200rpx;
	height: 200rpx;
	border: 2rpx dashed #d0d0d0;
	border-radius: 12rpx;
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	gap: 8rpx;
	background-color: #ffffff;
}

.add-icon {
	color: #ccc;
	font-size: 48rpx;
	line-height: 1;
}

.add-text {
	color: #bbb;
	font-size: 22rpx;
}

/* 底部发布按钮 */
.bottom-bar {
	position: fixed;
	bottom: 0;
	left: 0;
	right: 0;
	padding: 20rpx 40rpx calc(20rpx + env(safe-area-inset-bottom));
	background-color: #ffffff;
	border-top: 1rpx solid #eee;
}

.submit-btn {
	width: 100%;
	height: 88rpx;
	border-radius: 44rpx;
	background-color: #d0d0d0;
	display: flex;
	align-items: center;
	justify-content: center;
}

.submit-btn.active {
	background-color: #a8c46c;
}

.submit-text {
	color: #ffffff;
	font-size: 32rpx;
	font-weight: 500;
}
</style>
