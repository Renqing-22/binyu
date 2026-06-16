<template>
	<view class="detail-container">
		<!-- 加载状态 -->
		<view v-if="loading" class="loading-wrap">
			<text class="loading-text">加载中...</text>
		</view>
		<template v-else-if="news.id">
			<!-- 标题区域 -->
			<view class="title-section">
				<text class="news-title">{{ news.title }}</text>
			</view>

			<!-- 信息栏 -->
			<view class="info-bar">
		<view class="info-left">
				<text class="info-label">发布时间</text>
				<text class="info-time">{{ formatDate(news.create_time) }}</text>
			</view>
				<view class="info-right">
					<view class="info-icon-text">
						<text class="icon-eye">👁</text>
						<text class="info-num">{{ formatNum(news.view_count) }}</text>
					</view>
				</view>
			</view>

			<!-- 正文内容 -->
			<view class="content-section">
				<rich-text :nodes="news.content" class="news-content"></rich-text>
			</view>

			<!-- 评论区域 -->
			<view class="comment-section">
				<view class="comment-header">
					<text class="comment-title">评论 {{ commentList.length > 0 ? '(' + commentList.length + ')' : '' }}</text>
				</view>

				<!-- 评论列表 -->
				<view class="comment-list" v-if="commentList.length > 0">
					<view v-for="(item, index) in commentList" :key="index" class="comment-item">
						<image class="comment-avatar" :src="item.user_avatar || config.imgUrl()" mode="aspectFill"></image>
						<view class="comment-body">
							<view class="comment-user-row">
								<text class="comment-user">{{ item.user_name || '匿名用户' }}</text>
								<text class="comment-time">{{ item.time }}</text>
							</view>
							<text class="comment-content">{{ item.content }}</text>
						</view>
					</view>
				</view>

				<view class="comment-empty" v-else>
					<text class="empty-hint">暂无评论，快来抢沙发吧~</text>
				</view>
			</view>
		</template>

		<view v-else class="error-wrap">
			<text class="error-text">数据加载失败</text>
			<view class="retry-btn" @click="fetchNewsDetail(newsId)">重试</view>
		</view>

		<!-- 底部输入栏：输入状态 -->
		<view class="comment-input-bar" :style="{ paddingBottom: safeBottom + 'px' }" v-show="isInputActive">
			<input
				class="comment-input"
				v-model="commentText"
				placeholder="说点什么吧..."
				:maxlength="500"
				:focus="true"
				confirm-type="send"
				@confirm="submitComment"
				@blur="onInputBlur"
			/>
			<text class="send-btn" @click="submitComment">发送</text>
		</view>

		<!-- 底部输入栏：默认状态 -->
		<view class="comment-input-bar" :style="{ paddingBottom: safeBottom + 'px' }" v-show="!isInputActive">
			<view class="input-placeholder-wrap" @click="activeInput">
				<text class="input-placeholder">说点什么吧...</text>
			</view>
		<view class="action-item" @click="handleLike">
			<image :src="isLiked ? '/static/course_detail/zan_active.png' : '/static/course_detail/zan.png'" mode="aspectFit" class="like-icon"></image>
			<text :class="['action-text', isLiked ? 'liked' : '']">{{ formatNum(news.like_count) }}</text>
		</view>
			<view class="action-item" @click="handleShare">
				<image :src="isShared ? '/static/course_detail/send_active.png' : '/static/course_detail/send.png'" mode="aspectFit" class="share-icon"></image>
				<text :class="['action-text', isShared ? 'active-text' : '']">分享</text>
			</view>
		</view>
	</view>
</template>

<script>
import config from '@/common/config.js'
const BASE_URL = config.baseUrl

export default {
	data() {
		return {
			news: {},
			newsId: null,
			isLiked: false,
			isShared: false,
			loading: true,
			isInputActive: false,
			commentText: '',
			safeBottom: 0,
			commentList: []
		}
	},
	onLoad(options) {
		const id = options.id
		this.newsId = id || null
		if (id) {
			this.fetchNewsDetail(id)
		} else {
			uni.showToast({ title: '参数错误', icon: 'none' })
			this.loading = false
		}
		const systemInfo = uni.getSystemInfoSync()
		this.safeBottom = systemInfo.safeAreaInsets ? systemInfo.safeAreaInsets.bottom : 0
	},
	methods: {
		async fetchNewsDetail(id) {
			this.loading = true
			try {
				const res = await uni.request({
					url: `${BASE_URL}/api/activities/detail/${id}`,
					method: 'GET',
					timeout: 5000
				})
				if (res.statusCode === 200 && res.data.code === 200) {
					this.news = res.data.data || {}
					this.fetchComments()
				} else {
					uni.showToast({ title: '加载失败', icon: 'none' })
				}
			} catch (error) {
				console.error('获取资讯详情失败:', error)
				uni.showToast({ title: '网络错误', icon: 'none' })
			} finally {
				this.loading = false
			}
		},
		async fetchComments() {
			if (!this.newsId) return
			try {
				const res = await uni.request({
					url: `${BASE_URL}/api/news/comments/${this.newsId}`,
					method: 'GET',
					timeout: 5000
				})
				if (res.statusCode === 200 && res.data.code === 200) {
					const list = res.data.data || []
					this.commentList = list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
				}
			} catch (error) {
				console.error('获取评论失败:', error)
			}
		},
		formatNum(num) {
			if (!num) return '0'
			num = Number(num)
			if (num >= 10000) {
				return (num / 10000).toFixed(1).replace(/\.0$/, '') + 'w'
			}
			return num.toString()
		},
		formatDate(dateStr) {
			if (!dateStr) return ''
			const d = new Date(dateStr)
			const month = d.getMonth() + 1
			const day = d.getDate()
			const hour = d.getHours().toString().padStart(2, '0')
			const min = d.getMinutes().toString().padStart(2, '0')
			return `${month}月${day}日 ${hour}:${min}`
		},
		handleLike() {
			this.isLiked = !this.isLiked
			if (this.isLiked) {
				this.news.like_count = (Number(this.news.like_count) || 0) + 1
			} else {
				this.news.like_count = Math.max(0, (Number(this.news.like_count) || 1) - 1)
			}
		},
		activeInput() {
			this.isInputActive = true
		},
		onInputBlur() {
			if (!this.commentText.trim()) {
				this.isInputActive = false
			}
		},
		async submitComment() {
			const text = this.commentText.trim()
			if (!text) {
				uni.showToast({ title: '请输入评论内容', icon: 'none' })
				return
			}
			const userInfo = uni.getStorageSync('userInfo')
			if (!userInfo || !userInfo.id) {
				uni.showToast({ title: '请先登录', icon: 'none' })
				return
			}
			try {
				const res = await uni.request({
					url: `${BASE_URL}/api/news/comments`,
					method: 'POST',
					header: { 'Content-Type': 'application/json' },
					data: {
						news_id: this.newsId,
						user_id: userInfo.id,
						content: text
					}
				})
				if (res.statusCode === 200 && res.data.code === 200) {
					this.commentText = ''
					this.isInputActive = false
					this.fetchComments()
					uni.showToast({ title: '评论成功', icon: 'success' })
				} else {
					uni.showToast({ title: res.data.message || '评论失败', icon: 'none' })
				}
			} catch (error) {
				console.error('发表评论失败:', error)
				uni.showToast({ title: '网络错误', icon: 'none' })
			}
		},
		handleShare() {
			this.isShared = !this.isShared
			uni.showToast({ title: this.isShared ? '分享成功' : '已取消分享', icon: 'success' })
		}
	}
}
</script>

<style lang="scss">
.detail-container {
	min-height: 100vh;
	background: #ffffff;
	padding: 30rpx 30rpx 0;
}

.loading-wrap {
	display: flex;
	justify-content: center;
	align-items: center;
	padding: 200rpx 0;
}
.loading-text {
	font-size: 28rpx;
	color: #999999;
}

// 错误状态
.error-wrap {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	padding: 200rpx 0;
}
.error-text {
	font-size: 28rpx;
	color: #999;
	margin-bottom: 20rpx;
}
.retry-btn {
	padding: 16rpx 48rpx;
	background-color: #4caf50;
	color: #fff;
	border-radius: 40rpx;
	font-size: 28rpx;
}

// 标题
.title-section {
	padding: 20rpx 0 30rpx;
}
.news-title {
	font-size: 44rpx;
	font-weight: bold;
	color: #1a1a1a;
	line-height: 1.4;
}

// 信息栏：时间 + 阅读量
.info-bar {
	display: flex;
	justify-content: space-between;
	align-items: center;
	padding-bottom: 30rpx;
	border-bottom: 1rpx solid #f0f0f0;
	margin-bottom: 30rpx;
}
.info-left {
	display: flex;
	align-items: center;
	gap: 12rpx;
}
.info-label {
	font-size: 22rpx;
	color: #999999;
	background-color: #f5f5f5;
	padding: 4rpx 14rpx;
	border-radius: 8rpx;
}
.info-time {
	font-size: 24rpx;
	color: #666666;
}
.info-right {
	display: flex;
	align-items: center;
	gap: 30rpx;
}
.info-icon-text {
	display: flex;
	align-items: center;
	gap: 8rpx;
}
.icon-eye {
	font-size: 28rpx;
}
.info-num {
	font-size: 24rpx;
	color: #999999;
}

// 正文
.content-section {
	margin-bottom: 50rpx;
}
.news-content {
	font-size: 32rpx;
	color: #333333;
	line-height: 1.8;
}

// 评论区域
.comment-section {
	padding-bottom: 160rpx;
}
.comment-header {
	padding: 10rpx 0 30rpx;
	border-bottom: 1rpx solid #f0f0f0;
	margin-bottom: 10rpx;
}
.comment-title {
	font-size: 30rpx;
	font-weight: bold;
	color: #1a1a1a;
}
.comment-list {
	padding: 10rpx 0;
}
.comment-item {
	display: flex;
	gap: 20rpx;
	padding: 28rpx 0;
	border-bottom: 1rpx solid #f5f5f5;
}
.comment-item:last-child {
	border-bottom: none;
}
.comment-avatar {
	width: 72rpx;
	height: 72rpx;
	border-radius: 50%;
	background: #f0f0f0;
	flex-shrink: 0;
}
.comment-body {
	flex: 1;
}
.comment-user-row {
	display: flex;
	justify-content: space-between;
	align-items: center;
	margin-bottom: 10rpx;
}
.comment-user {
	font-size: 26rpx;
	color: #666666;
}
.comment-time {
	font-size: 22rpx;
	color: #cccccc;
}
.comment-content {
	font-size: 28rpx;
	color: #333333;
	line-height: 1.6;
}
.comment-empty {
	text-align: center;
	padding: 80rpx 0;
}
.empty-hint {
	font-size: 26rpx;
	color: #cccccc;
}

// 底部输入栏
.comment-input-bar {
	position: fixed;
	bottom: 0;
	left: 0;
	right: 0;
	background: #ffffff;
	padding: 16rpx 24rpx;
	border-top: 1rpx solid #f0f0f0;
	display: flex;
	align-items: center;
	gap: 8rpx;
	z-index: 100;
}
.input-placeholder-wrap {
	flex: 1;
	background: #f5f5f5;
	border-radius: 40rpx;
	padding: 18rpx 30rpx;
}
.input-placeholder {
	font-size: 26rpx;
	color: #bbbbbb;
}
.comment-input {
	flex: 1;
	background: #f5f5f5;
	border-radius: 40rpx;
	padding: 18rpx 30rpx;
	font-size: 26rpx;
	height: 36rpx;
	line-height: 36rpx;
}
.send-btn {
	font-size: 26rpx;
	color: #a8c46c;
	font-weight: bold;
	padding: 14rpx 28rpx;
	border-radius: 40rpx;
	background: rgba(168, 196, 108, 0.1);
	flex-shrink: 0;
}
.action-item {
	display: flex;
	align-items: center;
	gap: 8rpx;
	padding: 10rpx 16rpx;
	flex-shrink: 0;
}
.share-icon,
.like-icon {
	width: 40rpx;
	height: 40rpx;
}
.action-text {
	font-size: 24rpx;
	color: #666666;
}
.action-text.liked {
	color: #a8c46c;
}
.action-text.active-text {
	color: #a8c46c;
}
</style>
