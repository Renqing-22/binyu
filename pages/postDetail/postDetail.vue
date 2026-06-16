<template>
	<view class="post-detail">
		
		<!-- 加载状态 -->
		<view class="loading-wrap" v-if="loading">
			<text class="loading-text">加载中...</text>
		</view>

		<!-- 内容区 -->
		<scroll-view scroll-y class="content-scroll" v-else-if="post.id">
			<!-- 用户信息卡片 -->
			<view class="user-card">
				<image class="user-avatar" :src="post.user_avatar || defaultAvatar" mode="aspectFill" @error="onAvatarError"></image>
				<view class="user-info">
					<text class="user-name">{{ post.user_name || '匿名用户' }}</text>
					<text class="post-time">{{ post.time || '' }}</text>
				</view>
			</view>

			<!-- 文字内容 -->
			<view class="content-card" v-if="post.content">
				<text class="content-text">{{ post.content }}</text>
			</view>

			<!-- 图片轮播 -->
			<swiper v-if="postImages.length > 0" class="img-swiper" indicator-dots indicator-color="rgba(255,255,255,0.4)" indicator-active-color="#7cb342" circular :autoplay="false">
				<swiper-item v-for="(img, idx) in postImages" :key="idx">
					<image :src="img" mode="aspectFill" class="swipe-img" @error="onImageError"></image>
				</swiper-item>
			</swiper>

			<!-- 互动数据栏 -->
			<view class="action-bar">
			<view class="action-item" :class="{ liked: isLiked }" @click="toggleLike">
				<image class="action-icon-img" :src="isLiked ? '/static/post/zan_active.png' : '/static/post/zan.png'" mode="aspectFit"></image>
				<text class="action-count">{{ formatNum(post.like_count) }}</text>
			</view>
			<view class="action-item">
				<image class="action-icon-img" src="/static/post/comment.png" mode="aspectFit"></image>
				<text class="action-count">{{ formatNum(post.comment_count) }}</text>
			</view>
			<view class="action-item" @click="sharePost">
				<image class="action-icon-img" :src="isShared ? '/static/post/send_active.png' : '/static/post/send.png'" mode="aspectFit"></image>
			</view>
			</view>

			<!-- 评论列表 -->
			<view class="comment-section">
				<view class="section-header">
					<text class="section-title">评论 ({{ comments.length }})</text>
				</view>

				<view class="comment-item" v-for="(cmt, idx) in comments" :key="idx">
					<image class="cmt-avatar" :src="cmt.user_avatar || defaultAvatar" mode="aspectFill" @error="onAvatarError"></image>
					<view class="cmt-body">
						<view class="cmt-header">
							<text class="cmt-name">{{ cmt.user_name || '匿名用户' }}</text>
							<text class="cmt-time">{{ cmt.time || '' }}</text>
						</view>
						<text class="cmt-content">{{ cmt.content }}</text>
						<view class="cmt-like" :class="{ liked: cmt.is_liked }" @click="toggleCommentLike(cmt)">
							<image class="cmt-like-icon" :src="cmt.is_liked ? '/static/post/zan_active.png' : '/static/post/zan.png'" mode="aspectFit"></image>
							<text class="cmt-like-count">{{ formatNum(cmt.like_count) }}</text>
						</view>
					</view>
				</view>

				<view class="comment-tip" v-if="comments.length === 0">
					<text class="tip-text">暂无评论，快来抢沙发吧</text>
				</view>
			</view>

			<view style="height: 160rpx;"></view>
		</scroll-view>

		<!-- 加载失败 -->
		<view class="error-wrap" v-else>
			<text class="error-icon-text">数据加载失败</text>
			<view class="retry-btn" @click="fetchPost">重试</view>
		</view>

		<!-- 底部评论栏 -->
		<view class="bottom-bar">
			<view class="input-wrap">
				<input
					class="comment-input"
					v-model="commentText"
					placeholder="说点什么..."
					confirm-type="send"
					@confirm="submitComment"
				></input>
			</view>
			<view class="send-btn" @click="submitComment">
				<text class="send-text">发送</text>
			</view>
		</view>
	</view>
</template>

<script>
import config from '@/common/config.js'
var BASE_URL = config.baseUrl + '/api'

export default {
	data: function() {
		return {
			postId: null,
			post: {},
			comments: [],
			loading: true,
			isLiked: false,
			isShared: false,
			commentText: '',
			defaultAvatar: config.imgUrl(),
			currentUserId: 1
		};
	},

	computed: {
		postImages: function() {
			if (!this.post.images) return [];
			var imgs = Array.isArray(this.post.images) ? this.post.images : [this.post.images];
			return imgs.filter(function(img) { return img; });
		}
	},

	onLoad: function(options) {
		var uid = uni.getStorageSync('currentUserId');
		if (uid) {
			this.currentUserId = parseInt(uid);
		}
		if (options.id) {
			this.postId = options.id;
			this.fetchPost();
		} else {
			this.loading = false;
		}
		// 监听来自列表页的点赞变化
		var self = this;
		uni.$on('postLikeChanged', function(data) {
			if (parseInt(self.postId) === data.postId) {
				self.isLiked = data.isLiked;
				self.post.like_count = data.likeCount;
			}
		});
		// 监听来自列表页的转发变化
		uni.$on('postShareChanged', function(data) {
			if (parseInt(self.postId) === data.postId) {
				self.isShared = data.isShared;
				self.post.share_count = data.shareCount;
			}
		});
	},

	onUnload: function() {
		uni.$off('postLikeChanged');
		uni.$off('postShareChanged');
	},

	methods: {
		fetchPost: function() {
			var self = this;
			self.loading = true;
			uni.request({
				url: BASE_URL + '/posts/' + self.postId + '?user_id=' + self.currentUserId,
				method: 'GET',
				timeout: 5000,
				success: function(res) {
					if (res.data && res.data.code === 200) {
						var data = res.data.data;
						self.post = data;
						self.comments = data.comments || [];
						self.isLiked = data.is_liked || false;
						self.isShared = data.is_shared || false;
					} else {
						uni.showToast({ title: '获取详情失败', icon: 'none' });
					}
				},
				fail: function(e) {
					console.error('获取动态详情失败:', e);
					uni.showToast({ title: '网络请求失败', icon: 'none' });
				},
				complete: function() {
					self.loading = false;
				}
			});
		},

		goBack: function() {
			uni.navigateBack();
		},

		sharePost: function() {
			var self = this;
			uni.request({
				url: BASE_URL + '/posts/' + self.postId + '/share',
				method: 'POST',
				data: { user_id: self.currentUserId },
				success: function(res) {
					if (res.data && res.data.code === 200) {
						var data = res.data.data;
						self.isShared = data.is_shared;
						self.post.share_count = data.share_count;
						uni.showToast({ title: data.message || '转发成功', icon: 'success' });
						// 通知列表页同步
						uni.$emit('postShareChanged', {
							postId: parseInt(self.postId),
							isShared: self.isShared,
							shareCount: self.post.share_count
						});
					}
				},
				fail: function(e) {
					console.error('转发操作失败:', e);
					uni.showToast({ title: '转发失败', icon: 'none' });
				}
			});
		},

		toggleLike: function() {
			var self = this;
			uni.request({
				url: BASE_URL + '/posts/' + self.postId + '/like',
				method: 'POST',
				data: { user_id: self.currentUserId },
				success: function(res) {
					if (res.data && res.data.code === 200) {
						self.isLiked = res.data.data.is_liked;
						self.post.like_count = res.data.data.like_count;
						// 通知列表页同步点赞状态
						uni.$emit('postLikeChanged', {
							postId: parseInt(self.postId),
							isLiked: self.isLiked,
							likeCount: self.post.like_count
						});
					}
				},
				fail: function(e) {
					console.error('点赞操作失败:', e);
				}
			});
		},

		formatNum: function(n) {
			if (!n && n !== 0) return '0';
			if (n >= 10000) return (n / 10000).toFixed(1) + '万';
			if (n >= 1000) return (n / 1000).toFixed(1) + 'k';
			return String(n);
		},

		submitComment: function() {
			var self = this;
			var text = self.commentText.trim();
			if (!text) return;
			uni.request({
				url: BASE_URL + '/posts/' + self.postId + '/comment',
				method: 'POST',
				data: {
					user_id: self.currentUserId,
					content: text
				},
						success: function(res) {
						if (res.data && res.data.code === 200) {
							var comment = res.data.data;
							comment.like_count = 0;
							comment.is_liked = false;
							self.comments.unshift(comment);
							self.commentText = '';
							// 同步更新帖子评论数
							self.post.comment_count = self.comments.length;
							// 通知列表页同步
							uni.$emit('postCommentChanged', {
								postId: parseInt(self.postId),
								commentCount: self.post.comment_count
							});
							uni.showToast({ title: '评论成功', icon: 'success' });
						} else {
						uni.showToast({ title: res.data.message || '评论失败', icon: 'none' });
					}
				},
				fail: function(e) {
					console.error('发表评论失败:', e);
					uni.showToast({ title: '网络请求失败', icon: 'none' });
				}
			});
		},

		onImageError: function() {},

		onAvatarError: function() {},

		toggleCommentLike: function(cmt) {
			var self = this;
			uni.request({
				url: BASE_URL + '/posts/' + self.postId + '/comments/' + cmt.id + '/like',
				method: 'POST',
				data: { user_id: self.currentUserId },
				success: function(res) {
					if (res.data && res.data.code === 200) {
						cmt.is_liked = res.data.data.is_liked;
						cmt.like_count = res.data.data.like_count;
					}
				},
				fail: function(e) {
					console.error('评论点赞失败:', e);
				}
			});
		}
	}
};
</script>

<style lang="scss" scoped>
.post-detail {
	display: flex;
	flex-direction: column;
	min-height: 100vh;
	background-color: #f5f5f5;
	color: #333;
}

/* 导航栏 */
.nav-header {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 16rpx 30rpx;
	padding-top: calc(12rpx + var(--status-bar-height, 44px));
	background-color: #ffffff;

	.nav-left {
		width: 60rpx;
		height: 48rpx;
		display: flex;
		align-items: center;
		justify-content: flex-start;

		.back-icon {
			font-size: 40rpx;
			color: #222;
			line-height: 1;
		}
	}

	.nav-title {
		font-size: 28rpx;
		color: #333;
		font-weight: normal;
	}

	.nav-right {
		display: flex;
		align-items: center;
		gap: 20rpx;

		.more-dots {
			font-size: 32rpx;
			color: #333;
			line-height: 1;
		}

		.circle-btn {
			width: 44rpx;
			height: 44rpx;
			border-radius: 50%;
			border: 2rpx solid #333;
			display: flex;
			align-items: center;
			justify-content: center;

			.circle-icon {
				font-size: 24rpx;
				color: #333;
				line-height: 1;
			}
		}
	}
}

/* 加载状态 */
.loading-wrap {
	flex: 1;
	display: flex;
	align-items: center;
	justify-content: center;
	background-color: #f5f5f5;

	.loading-text {
		font-size: 28rpx;
		color: #999;
	}
}

/* 内容滚动区 */
.content-scroll {
	flex: 1;
}

/* 用户信息卡片 */
.user-card {
	display: flex;
	align-items: center;
	padding: 24rpx 30rpx;
	background-color: #ffffff;

	.user-avatar {
		width: 80rpx;
		height: 80rpx;
		border-radius: 50%;
		flex-shrink: 0;
	}

	.user-info {
		flex: 1;
		margin-left: 18rpx;

		.user-name {
			display: block;
			font-size: 28rpx;
			font-weight: 500;
			color: #222;
			margin-bottom: 6rpx;
		}

		.post-time {
			display: block;
			font-size: 23rpx;
			color: #888;
		}
	}
}

/* 图片轮播 */
.img-swiper {
	width: 100%;
	height: 560rpx;
	background-color: #e8e8e8;

	.swipe-img {
		width: 100%;
		height: 100%;
	}
}

/* 文字内容卡片 */
.content-card {
	padding: 28rpx 30rpx;
	background-color: #ffffff;

	.content-text {
		font-size: 27rpx;
		color: #666;
		line-height: 1.8;
	}
}

/* 互动数据栏 */
.action-bar {
	display: flex;
	align-items: center;
	justify-content: flex-end;
	gap: 24rpx;
	padding: 20rpx 30rpx;
	background-color: #ffffff;

	.action-item {
		display: flex;
		align-items: center;
		gap: 8rpx;

		.action-icon-img {
			width: 36rpx;
			height: 36rpx;
		}

		.action-count {
			font-size: 25rpx;
			color: #999;
		}

		&.liked {
			.action-count {
				color: #7cb342;
			}
		}
	}
}

/* 评论区域 */
.comment-section {
	background-color: #ffffff;
	padding: 0 30rpx;

	.section-header {
		padding: 28rpx 0 18rpx;

		.section-title {
			font-size: 29rpx;
			font-weight: 500;
			color: #222;
		}
	}

	.comment-item {
		display: flex;
		padding: 24rpx 0;
		border-bottom: 1rpx solid #f5f5f5;

		&:last-child {
			border-bottom: none;
		}

		.cmt-avatar {
			width: 68rpx;
			height: 68rpx;
			border-radius: 50%;
			flex-shrink: 0;
		}

		.cmt-body {
			flex: 1;
			margin-left: 16rpx;
			display: flex;
			flex-direction: column;

			.cmt-header {
				display: flex;
				align-items: center;
				justify-content: space-between;
				margin-bottom: 6rpx;

				.cmt-name {
					font-size: 25rpx;
					color: #333;
					font-weight: 500;
				}

				.cmt-time {
					font-size: 23rpx;
					color: #888;
				}
			}

			.cmt-content {
				font-size: 25rpx;
				color: #666;
				line-height: 1.7;
				margin-bottom: 10rpx;
			}

			.cmt-like {
				display: flex;
				align-items: center;
				gap: 6rpx;
				align-self: flex-end;

				.cmt-like-icon {
					width: 30rpx;
					height: 30rpx;
				}

				.cmt-like-count {
					font-size: 22rpx;
					color: #999;
				}

				&.liked {
					.cmt-like-count {
						color: #7cb342;
					}
				}
			}
		}
	}

	.comment-tip {
		padding: 48rpx 0;
		text-align: center;

		.tip-text {
			font-size: 25rpx;
			color: #888;
		}
	}
}

/* 错误状态 */
.error-wrap {
	flex: 1;
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	background-color: #f5f5f5;

	.error-icon-text {
		font-size: 28rpx;
		color: #999;
		margin-bottom: 20rpx;
	}

	.retry-btn {
		padding: 16rpx 48rpx;
		background-color: #a8c46c;
		color: #fff;
		border-radius: 40rpx;
		font-size: 28rpx;
	}
}

/* 底部评论栏 */
.bottom-bar {
	position: fixed;
	bottom: 0;
	left: 0;
	right: 0;
	display: flex;
	align-items: center;
	gap: 16rpx;
	padding: 14rpx 24rpx;
	padding-bottom: calc(14rpx + env(safe-area-inset-bottom));
	background-color: #ffffff;
	border-top: 1rpx solid #eee;
	z-index: 99;

	.input-wrap {
		flex: 1;

		.comment-input {
			height: 68rpx;
			padding: 0 28rpx;
			background-color: #f5f5f5;
			border-radius: 34rpx;
			font-size: 25rpx;
			color: #333;
		}
	}

	.send-btn {
		padding: 0 30rpx;
		height: 68rpx;
		background-color: #a8c46c;
		border-radius: 34rpx;
		display: flex;
		align-items: center;
		justify-content: center;

		.send-text {
			font-size: 25rpx;
			color: #ffffff;
			font-weight: 500;
		}
	}
}
</style>
