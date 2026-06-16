<template>
	<view class="container">
		<!-- 筛选栏 -->
		<view class="filter-bar">
			<view class="search-box">
				<image class="search-icon" src="/static/icon/search.png" mode="aspectFit"></image>
				<input
					class="search-input"
					v-model="searchKeyword"
					placeholder="搜索贴子内容..."
					placeholder-class="search-placeholder"
					@confirm="onSearch"
				/>
				<text class="search-clear" v-if="searchKeyword" @click="clearSearch">✕</text>
			</view>
			<view class="date-row">
				<picker mode="date" :value="dateFrom" :end="todayDate" @change="onDateFromChange">
					<view class="date-picker" :class="{ active: !!dateFrom }">
						<text class="dp-label">{{ dateFrom || '开始日期' }}</text>
						<text class="dp-arrow">▼</text>
					</view>
				</picker>
				<text class="date-sep">~</text>
				<picker mode="date" :value="dateTo" :end="todayDate" @change="onDateToChange">
					<view class="date-picker" :class="{ active: !!dateTo }">
						<text class="dp-label">{{ dateTo || '结束日期' }}</text>
						<text class="dp-arrow">▼</text>
					</view>
				</picker>
				<view class="filter-reset" v-if="hasFilter" @click="clearFilters">
					<text>重置</text>
				</view>
			</view>
		</view>

		<!-- 加载状态 -->
		<view class="loading-wrap" v-if="loading && postList.length === 0">
			<text class="loading-text">加载中...</text>
		</view>

		<!-- 帖子列表 -->
		<scroll-view
			v-else
			scroll-y
			class="list-scroll"
			@scrolltolower="loadMore"
			:refresher-enabled="true"
			:refresher-triggered="refreshing"
			@refresherrefresh="onRefresh"
		>
			<view class="post-card" v-for="post in postList" :key="post.id">
				<!-- 用户信息 -->
				<view class="post-header" @click="goPostDetail(post)">
					<image :src="post.userAvatar" mode="aspectFill" class="user-avatar"></image>
					<view class="user-info">
						<text class="user-name">{{ post.userName }}</text>
						<text class="post-time">{{ post.time }}</text>
					</view>
					<view class="more-btn" @click.stop="toggleMenu(post)">
						<text class="more-icon">•••</text>
					</view>
				</view>

				<!-- 文字内容 -->
				<view class="post-content" v-if="post.content" @click="goPostDetail(post)">
					<text class="post-text">{{ post.content }}</text>
				</view>

				<!-- 图片内容 -->
				<swiper v-if="post.images && post.images.length > 1" class="post-swiper" indicator-dots indicator-color="rgba(255,255,255,0.4)" indicator-active-color="#ffffff" circular :autoplay="false" @click="goPostDetail(post)">
					<swiper-item v-for="(img, imgIdx) in post.images" :key="imgIdx">
						<image :src="img" mode="aspectFill" class="post-image"></image>
					</swiper-item>
				</swiper>
				<image v-else-if="post.images && post.images.length === 1" :src="post.images[0]" mode="aspectFill" class="post-image single" @click="goPostDetail(post)"></image>

				<!-- 互动数据 -->
				<view class="post-actions">
					<view class="action-item">
						<image class="action-icon-img" :src="post.isLiked ? '/static/post/zan_active.png' : '/static/post/zan.png'" mode="aspectFit"></image>
						<text :class="['action-count', post.isLiked ? 'liked' : '']">{{ formatCount(post.likes) }}</text>
					</view>
					<view class="action-item">
						<image class="action-icon-img" src="/static/post/comment.png" mode="aspectFit"></image>
						<text class="action-count">{{ formatCount(post.comments) }}</text>
					</view>
					<view class="action-item">
						<image class="action-icon-img" src="/static/post/send.png" mode="aspectFit"></image>
						<text class="action-count">{{ formatCount(post.shares) }}</text>
					</view>
				</view>
			</view>

			<!-- 加载更多 -->
			<view class="loading-more" v-if="postList.length">
				<text v-if="postLoading">加载中...</text>
				<text v-else-if="noMore">没有更多了</text>
			</view>

			<!-- 空状态 -->
			<view class="empty-state" v-if="!postList.length && !loading">
				<text class="empty-icon">📝</text>
				<text class="empty-text">还没有发布过贴子</text>
				<view class="publish-btn" @click="goPublish">去发布</view>
			</view>

			<view style="height: 40rpx;"></view>
		</scroll-view>

		<!-- 操作菜单 弹窗 -->
		<view class="menu-mask" v-if="showMenu" @click="showMenu = false"></view>
		<view class="menu-popup" v-if="showMenu">
			<view class="menu-item" @click="editPost(menuTarget)">
				<text class="menu-icon">✏️</text>
				<text class="menu-text">编辑</text>
			</view>
			<view class="menu-item danger" @click="confirmDelete(menuTarget)">
				<text class="menu-icon">🗑️</text>
				<text class="menu-text">删除</text>
			</view>
			<view class="menu-item cancel" @click="showMenu = false">
				<text class="menu-text">取消</text>
			</view>
		</view>

		<!-- 编辑弹窗 -->
		<view class="edit-mask" v-if="showEdit" @click="cancelEdit"></view>
		<view class="edit-popup" v-if="showEdit">
			<view class="edit-header">
				<text class="edit-title">编辑贴子</text>
				<text class="edit-close" @click="cancelEdit">✕</text>
			</view>
			<scroll-view scroll-y class="edit-body">
				<textarea
					class="edit-textarea"
					v-model="editContent"
					placeholder="说点什么..."
					:maxlength="500"
				></textarea>
				<!-- 图片编辑区 -->
				<view class="edit-images">
					<view class="edit-image-item" v-for="(img, idx) in editImages" :key="'old-'+idx">
						<image :src="img" mode="aspectFill" class="edit-img-preview"></image>
						<view class="edit-img-remove" @click="removeEditImage(idx)">×</view>
					</view>
					<view class="edit-image-item" v-for="(img, idx) in editNewImages" :key="'new-'+idx">
						<image :src="img" mode="aspectFill" class="edit-img-preview"></image>
						<view class="edit-img-remove" @click="removeNewImage(idx)">×</view>
					</view>
					<view class="edit-image-add" v-if="editImages.length + editNewImages.length < 9" @click="chooseEditImage">
						<text class="add-icon">+</text>
						<text class="add-text">添加图片</text>
					</view>
				</view>
			</scroll-view>
			<view class="edit-footer">
				<view class="edit-cancel-btn" @click="cancelEdit">取消</view>
				<view class="edit-submit-btn" @click="submitEdit">保存</view>
			</view>
		</view>

		<!-- 删除确认弹窗 -->
		<view class="confirm-mask" v-if="showConfirm" @click="showConfirm = false"></view>
		<view class="confirm-popup" v-if="showConfirm">
			<text class="confirm-title">确认删除</text>
			<text class="confirm-desc">删除后无法恢复，确定要删除这条贴子吗？</text>
			<view class="confirm-btns">
				<view class="confirm-btn cancel" @click="showConfirm = false">取消</view>
				<view class="confirm-btn danger" @click="doDelete">删除</view>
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
			postList: [],
			page: 1,
			limit: 10,
			loading: false,
			postLoading: false,
			noMore: false,
			refreshing: false,
			currentUserId: 1,

			// 筛选
			searchKeyword: '',
			dateFrom: '',
			dateTo: '',
			todayDate: '',

			// 菜单
			showMenu: false,
			menuTarget: null,

			// 编辑
			showEdit: false,
			editTarget: null,
			editContent: '',
			editImages: [],
			editNewImages: [],

			// 删除确认
			showConfirm: false,
			deleteTarget: null
		};
	},
	computed: {
		hasFilter: function() {
			return !!(this.searchKeyword || this.dateFrom || this.dateTo);
		}
	},

	onLoad: function() {
		var uid = uni.getStorageSync('currentUserId');
		if (uid) {
			this.currentUserId = parseInt(uid);
		}
		// 初始化今天日期
		var now = new Date();
		var y = now.getFullYear();
		var m = String(now.getMonth() + 1).padStart(2, '0');
		var d = String(now.getDate()).padStart(2, '0');
		this.todayDate = y + '-' + m + '-' + d;
		this.fetchPosts();
	},

	onShow: function() {
		// 从发布页返回时，可能需要刷新列表
		if (this.postList.length > 0) {
			var self = this;
			uni.$on('mypostsRefresh', function() {
				self.page = 1;
				self.noMore = false;
				self.fetchPosts(true);
			});
		}
	},

	onUnload: function() {
		uni.$off('mypostsRefresh');
	},

	methods: {
		fetchPosts: function(isRefresh) {
			var self = this;
			if (self.postLoading) return;

			if (isRefresh) {
				self.page = 1;
				self.noMore = false;
			}

			self.postLoading = true;
			if (!isRefresh && self.postList.length === 0) {
				self.loading = true;
			}

			uni.request({
				url: BASE_URL + '/posts',
				method: 'GET',
				data: {
					page: self.page,
					limit: self.limit,
					user_id: self.currentUserId,
					filter_user_id: self.currentUserId,
					keyword: self.searchKeyword || '',
					date_from: self.dateFrom || '',
					date_to: self.dateTo || ''
				},
				timeout: 8000,
				success: function(res) {
					if (res.data && res.data.code === 200) {
						var list = res.data.data || [];
						var pagination = res.data.pagination || {};

					var formattedList = list.map(function(p) {
						return {
							id: p.id,
							user_id: p.user_id,
							userName: p.user_name || '匿名用户',
							userAvatar: p.user_avatar || '/static/post/default_avatar.png',
							time: p.time || '',
							content: p.content || '',
							images: p.images || [],
							likes: p.like_count || 0,
							comments: p.comment_count || 0,
							shares: p.share_count || 0,
							isLiked: p.is_liked || false,
							isShared: p.is_shared || false
						};
					}).filter(function(p) {
						// 兜底：只保留当前用户的帖子
						return p.user_id === self.currentUserId;
					});

						if (isRefresh) {
							self.postList = formattedList;
						} else {
							self.postList = self.postList.concat(formattedList);
						}

						if (self.postList.length >= pagination.total) {
							self.noMore = true;
						}
					} else {
						uni.showToast({ title: '获取贴子失败', icon: 'none' });
					}
				},
				fail: function(e) {
					console.error('获取我的贴子失败:', e);
					uni.showToast({ title: '网络请求失败', icon: 'none' });
				},
				complete: function() {
					self.loading = false;
					self.postLoading = false;
					self.refreshing = false;
				}
			});
		},

		onRefresh: function() {
			this.refreshing = true;
			this.fetchPosts(true);
		},

		loadMore: function() {
			if (!this.noMore && !this.postLoading) {
				this.page++;
				this.fetchPosts();
			}
		},

		// 搜索
		onSearch: function() {
			this.page = 1;
			this.noMore = false;
			this.postList = [];
			this.fetchPosts();
		},

		onDateFromChange: function(e) {
			this.dateFrom = e.detail.value;
			this.page = 1;
			this.noMore = false;
			this.postList = [];
			this.fetchPosts();
		},

		onDateToChange: function(e) {
			this.dateTo = e.detail.value;
			this.page = 1;
			this.noMore = false;
			this.postList = [];
			this.fetchPosts();
		},

		clearSearch: function() {
			this.searchKeyword = '';
			this.page = 1;
			this.noMore = false;
			this.postList = [];
			this.fetchPosts();
		},

		clearFilters: function() {
			this.searchKeyword = '';
			this.dateFrom = '';
			this.dateTo = '';
			this.page = 1;
			this.noMore = false;
			this.postList = [];
			this.fetchPosts();
		},

		goPostDetail: function(post) {
			uni.navigateTo({
				url: '/pages/postDetail/postDetail?id=' + post.id
			});
		},

		goPublish: function() {
			uni.navigateTo({
				url: '/pages/postPublish/postPublish'
			});
		},

		formatCount: function(n) {
			if (!n && n !== 0) return '0';
			if (n >= 10000) return (n / 10000).toFixed(1) + '万';
			if (n >= 1000) return (n / 1000).toFixed(1) + 'k';
			return String(n);
		},

		// 操作菜单
		toggleMenu: function(post) {
			this.menuTarget = post;
			this.showMenu = true;
		},

		// 编辑
		editPost: function(post) {
			this.showMenu = false;
			this.editTarget = post;
			this.editContent = post.content;
			this.editImages = post.images ? post.images.slice() : [];
			this.editNewImages = [];
			this.showEdit = true;
		},

		cancelEdit: function() {
			this.showEdit = false;
			this.editTarget = null;
			this.editContent = '';
			this.editImages = [];
			this.editNewImages = [];
		},

		chooseEditImage: function() {
			var self = this;
			var remain = 9 - self.editImages.length - self.editNewImages.length;
			uni.chooseImage({
				count: remain,
				sizeType: ['compressed'],
				sourceType: ['album', 'camera'],
				success: function(res) {
					self.editNewImages = self.editNewImages.concat(res.tempFilePaths);
				}
			});
		},

		removeEditImage: function(index) {
			this.editImages.splice(index, 1);
		},

		removeNewImage: function(index) {
			this.editNewImages.splice(index, 1);
		},

		submitEdit: function() {
			var self = this;
			var content = self.editContent.trim();

			if (!content) {
				uni.showToast({ title: '内容不能为空', icon: 'none' });
				return;
			}

			// 检查是否有变更
			var contentChanged = content !== self.editTarget.content;
			var oldLen = (self.editTarget.images && self.editTarget.images.length) || 0;
			var imagesChanged = self.editImages.length !== oldLen || self.editNewImages.length > 0;

			if (!contentChanged && !imagesChanged) {
				self.cancelEdit();
				return;
			}

			uni.showLoading({ title: '保存中...', mask: true });

			// 如果有新图片，先上传
			if (self.editNewImages.length > 0) {
				self.uploadEditImagesAndSubmit(content);
			} else {
				// 直接用现有图片列表提交
				self.doEditSubmit(content, self.editImages);
			}
		},

		uploadEditImagesAndSubmit: function(content) {
			var self = this;
			var uploadedUrls = [];
			var total = self.editNewImages.length;
			var done = 0;

			self.editNewImages.forEach(function(path, idx) {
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
							var allImages = self.editImages.concat(validUrls);
							self.doEditSubmit(content, allImages);
						}
					}
				});
			});
		},

		doEditSubmit: function(content, images) {
			var self = this;
			uni.request({
				url: BASE_URL + '/posts/' + self.editTarget.id,
				method: 'PUT',
				data: {
					user_id: self.currentUserId,
					content: content,
					images: images
				},
				timeout: 8000,
				success: function(res) {
					uni.hideLoading();
					if (res.data && res.data.code === 200) {
						// 更新列表中的数据
						self.editTarget.content = content;
						self.editTarget.images = images;
						uni.showToast({ title: '修改成功', icon: 'success' });
						self.cancelEdit();
					} else {
						uni.showToast({ title: res.data.message || '修改失败', icon: 'none' });
					}
				},
				fail: function(e) {
					uni.hideLoading();
					console.error('编辑帖子失败:', e);
					uni.showToast({ title: '网络请求失败', icon: 'none' });
				}
			});
		},

		// 删除
		confirmDelete: function(post) {
			this.showMenu = false;
			this.deleteTarget = post;
			this.showConfirm = true;
		},

		doDelete: function() {
			var self = this;
			self.showConfirm = false;

			uni.showLoading({ title: '删除中...' });
			uni.request({
				url: BASE_URL + '/posts/' + self.deleteTarget.id,
				method: 'DELETE',
				data: {
					user_id: self.currentUserId
				},
				timeout: 8000,
				success: function(res) {
					uni.hideLoading();
					if (res.data && res.data.code === 200) {
						// 从列表中移除
						self.postList = self.postList.filter(function(p) {
							return p.id !== self.deleteTarget.id;
						});
						self.deleteTarget = null;
						uni.showToast({ title: '删除成功', icon: 'success' });
					} else {
						uni.showToast({ title: res.data.message || '删除失败', icon: 'none' });
					}
				},
				fail: function(e) {
					uni.hideLoading();
					console.error('删除帖子失败:', e);
					uni.showToast({ title: '网络请求失败', icon: 'none' });
				}
			});
		}
	}
};
</script>

<style lang="scss" scoped>
.container {
	min-height: 100vh;
	background: linear-gradient(135deg, #f5f5f5 0%, #ffffff 50%, #f0f8f0 100%);
}

/* 筛选栏 */
.filter-bar {
	background: #ffffff;
	padding: 20rpx 24rpx 24rpx;
	border-bottom: 1rpx solid #e8e8e8;
}

.search-box {
	display: flex;
	align-items: center;
	background: #f8f9fa;
	border: 1rpx solid #eaeaea;
	border-radius: 36rpx;
	padding: 0 24rpx;
	height: 68rpx;

	.search-icon {
		width: 30rpx;
		height: 30rpx;
		margin-right: 14rpx;
		opacity: 0.35;
	}

	.search-input {
		flex: 1;
		font-size: 26rpx;
		color: #333;
	}

	.search-placeholder {
		color: #bbb;
	}

	.search-clear {
		font-size: 26rpx;
		color: #ccc;
		padding: 8rpx 0 8rpx 12rpx;
	}
}

.date-row {
	display: flex;
	align-items: center;
	justify-content: flex-end;
	margin-top: 18rpx;
	gap: 12rpx;

	.date-picker {
		width: 190rpx;
		height: 64rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		background: #ffffff;
		border: 1rpx solid #e0e0e0;
		border-radius: 32rpx;
		font-size: 24rpx;
		color: #bbb;

		.dp-label {
			margin-right: 6rpx;
		}

		.dp-arrow {
			font-size: 18rpx;
			color: #ccc;
			transform: scale(0.8);
		}

		&.active {
			color: #4a8f4a;
			border-color: #a8d5a2;
			background: #f4faf4;

			.dp-arrow {
				color: #7bc87b;
			}
		}
	}

	.date-sep {
		font-size: 22rpx;
		color: #ccc;
		flex-shrink: 0;
		font-weight: 500;
	}

	.filter-reset {
		flex-shrink: 0;
		padding: 0 22rpx;
		height: 64rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 24rpx;
		color: #e57373;
		background: #fef5f5;
		border-radius: 32rpx;
	}
}

/* 加载状态 */
.loading-wrap {
	display: flex;
	align-items: center;
	justify-content: center;
	min-height: 200rpx;

	.loading-text {
		font-size: 28rpx;
		color: #999;
	}
}

/* 列表滚动区 */
.list-scroll {
	height: 100vh;
}

/* 动态卡片 */
.post-card {
	background-color: #ffffff;
	padding: 24rpx;
	border-bottom: 1rpx solid #e8e8e8;
}

.post-header {
	display: flex;
	align-items: center;
	gap: 16rpx;
	margin-bottom: 20rpx;

	.user-avatar {
		width: 80rpx;
		height: 80rpx;
		border-radius: 50%;
		flex-shrink: 0;
	}

	.user-info {
		flex: 1;

		.user-name {
			font-size: 28rpx;
			font-weight: 600;
			color: #333;
			display: block;
		}

		.post-time {
			font-size: 22rpx;
			color: #999;
		}
	}

	.more-btn {
		padding: 10rpx;

		.more-icon {
			font-size: 32rpx;
			color: #999;
		}
	}
}

.post-content {
	padding-bottom: 16rpx;

	.post-text {
		font-size: 28rpx;
		color: #333;
		line-height: 1.6;
	}
}

.post-swiper {
	width: 100%;
	height: 600rpx;
	border-radius: 16rpx;
	overflow: hidden;
	margin-bottom: 20rpx;

	.post-image {
		width: 100%;
		height: 100%;
	}
}

.post-image.single {
	width: 100%;
	height: 550rpx;
	border-radius: 16rpx;
	margin-bottom: 20rpx;
}

/* 互动数据 */
.post-actions {
	display: flex;
	align-items: center;
	justify-content: flex-end;
	gap: 30rpx;

	.action-item {
		display: flex;
		align-items: center;
		gap: 8rpx;
		background-color: #f5f5f5;
		padding: 12rpx 24rpx;
		border-radius: 40rpx;

		.action-icon-img {
			width: 36rpx;
			height: 36rpx;
		}

		.action-count {
			font-size: 24rpx;
			color: #666;

			&.liked {
				color: #a8c46c;
				font-weight: 500;
			}
		}
	}
}

/* 加载更多 */
.loading-more {
	text-align: center;
	padding: 24rpx 0;
	font-size: 24rpx;
	color: #999;
}

/* 空状态 */
.empty-state {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	padding-top: 200rpx;

	.empty-icon {
		font-size: 100rpx;
		margin-bottom: 30rpx;
	}

	.empty-text {
		font-size: 28rpx;
		color: #999;
		margin-bottom: 40rpx;
	}

	.publish-btn {
		padding: 16rpx 56rpx;
		background-color: #a8c46c;
		color: #fff;
		border-radius: 40rpx;
		font-size: 28rpx;
		font-weight: 500;
	}
}

/* ---------- 操作菜单 弹窗 ---------- */
.menu-mask {
	position: fixed;
	top: 0;
	left: 0;
	right: 0;
	bottom: 0;
	background: rgba(0, 0, 0, 0.4);
	z-index: 200;
}

.menu-popup {
	position: fixed;
	bottom: 0;
	left: 0;
	right: 0;
	background: #ffffff;
	border-radius: 24rpx 24rpx 0 0;
	padding: 16rpx 0;
	padding-bottom: calc(16rpx + env(safe-area-inset-bottom));
	z-index: 201;

	.menu-item {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 12rpx;
		padding: 28rpx 0;
		border-bottom: 1rpx solid #f0f0f0;

		.menu-icon {
			font-size: 32rpx;
		}

		.menu-text {
			font-size: 30rpx;
			color: #333;
		}

		&.danger .menu-text {
			color: #e74c3c;
		}

		&.cancel {
			border-bottom: none;
			margin-top: 8rpx;

			.menu-text {
				color: #999;
			}
		}
	}
}

/* ---------- 编辑弹窗 ---------- */
.edit-mask {
	position: fixed;
	top: 0;
	left: 0;
	right: 0;
	bottom: 0;
	background: rgba(0, 0, 0, 0.5);
	z-index: 300;
}

.edit-popup {
	position: fixed;
	top: 50%;
	left: 50%;
	transform: translate(-50%, -50%);
	width: 660rpx;
	max-height: 80vh;
	background: #ffffff;
	border-radius: 20rpx;
	z-index: 301;
	padding: 32rpx;
	display: flex;
	flex-direction: column;

	.edit-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 24rpx;
		flex-shrink: 0;

		.edit-title {
			font-size: 32rpx;
			font-weight: 600;
			color: #333;
		}

		.edit-close {
			font-size: 32rpx;
			color: #999;
			padding: 8rpx;
		}
	}

	.edit-body {
		flex: 1;
		overflow-y: auto;
		margin-bottom: 20rpx;
	}

	.edit-textarea {
		width: 100%;
		min-height: 200rpx;
		padding: 20rpx;
		background-color: #f5f5f5;
		border-radius: 12rpx;
		font-size: 28rpx;
		color: #333;
		line-height: 1.6;
		box-sizing: border-box;
		margin-bottom: 16rpx;
	}

	.edit-images {
		display: flex;
		flex-wrap: wrap;
		gap: 12rpx;

		.edit-image-item {
			position: relative;
			width: 152rpx;
			height: 152rpx;
			border-radius: 10rpx;
			overflow: hidden;
			background-color: #f0f0f0;

			.edit-img-preview {
				width: 100%;
				height: 100%;
			}

			.edit-img-remove {
				position: absolute;
				top: 2rpx;
				right: 2rpx;
				width: 36rpx;
				height: 36rpx;
				background: rgba(0, 0, 0, 0.5);
				border-radius: 50%;
				display: flex;
				align-items: center;
				justify-content: center;
				color: #fff;
				font-size: 24rpx;
				line-height: 1;
			}
		}

		.edit-image-add {
			width: 152rpx;
			height: 152rpx;
			border: 2rpx dashed #d0d0d0;
			border-radius: 10rpx;
			display: flex;
			flex-direction: column;
			align-items: center;
			justify-content: center;
			gap: 6rpx;
			background-color: #fafafa;

			.add-icon {
				color: #bbb;
				font-size: 44rpx;
				line-height: 1;
			}

			.add-text {
				color: #bbb;
				font-size: 20rpx;
			}
		}
	}

	.edit-footer {
		display: flex;
		gap: 20rpx;
		flex-shrink: 0;

		.edit-cancel-btn,
		.edit-submit-btn {
			flex: 1;
			text-align: center;
			padding: 20rpx 0;
			border-radius: 40rpx;
			font-size: 28rpx;
			font-weight: 500;
		}

		.edit-cancel-btn {
			background-color: #f5f5f5;
			color: #666;
		}

		.edit-submit-btn {
			background-color: #a8c46c;
			color: #ffffff;
		}
	}
}

/* ---------- 删除确认弹窗 ---------- */
.confirm-mask {
	position: fixed;
	top: 0;
	left: 0;
	right: 0;
	bottom: 0;
	background: rgba(0, 0, 0, 0.5);
	z-index: 300;
}

.confirm-popup {
	position: fixed;
	top: 50%;
	left: 50%;
	transform: translate(-50%, -50%);
	width: 560rpx;
	background: #ffffff;
	border-radius: 20rpx;
	z-index: 301;
	padding: 40rpx 32rpx 32rpx;
	text-align: center;

	.confirm-title {
		font-size: 34rpx;
		font-weight: 600;
		color: #333;
		display: block;
		margin-bottom: 16rpx;
	}

	.confirm-desc {
		font-size: 26rpx;
		color: #999;
		display: block;
		margin-bottom: 32rpx;
		line-height: 1.5;
	}

	.confirm-btns {
		display: flex;
		gap: 20rpx;

		.confirm-btn {
			flex: 1;
			padding: 20rpx 0;
			border-radius: 40rpx;
			font-size: 28rpx;
			font-weight: 500;

			&.cancel {
				background-color: #f5f5f5;
				color: #666;
			}

			&.danger {
				background-color: #e74c3c;
				color: #ffffff;
			}
		}
	}
}
</style>
