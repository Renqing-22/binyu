<template>
	<view class="course-container">
		<!-- 顶部搜索栏 -->
		<view class="search-bar">
			<view class="search-input-wrapper">
				<input 
					type="text" 
					v-model="keyword" 
					placeholder="搜索课程名称、讲师或关键词..."
					@confirm="handleSearch"
					class="search-input"
				/>
				<text v-if="keyword" @click="clearKeyword" class="clear-btn">✕</text>
			<view @click="handleSearch" class="search-btn">
				<image src="/static/icon/search.png" class="search-icon-img" mode="aspectFit"></image>
			</view>
			</view>
			<view class="cart-wrapper" @click="goToCart">
				<image src="/static/icon/cart.png" class="cart-icon-img" mode="aspectFit"></image>
				<view class="cart-badge" v-if="cartCount > 0">{{ cartCount }}</view>
			</view>
		</view>

		<!-- 加载状态 -->
		<view v-if="loading" class="loading-container">
			<view class="loading-spinner"></view>
			<text class="loading-text">加载中...</text>
		</view>

		<!-- 课程列表 - 两列布局 -->
		<view v-else-if="courseList.length > 0" class="course-grid">
			<view 
				v-for="course in courseList" 
				:key="course.id" 
				class="course-card"
				@click="goToCourseDetail(course.id)"
			>
				<view class="course-cover">
					<image 
						:src="getImageUrl(course.cover)" 
						mode="aspectFill" 
						lazy-load
						class="cover-image"
					></image>
					<view class="course-badge" v-if="course.is_hot === 1">热门</view>
					<view class="course-chapters">{{ course.chapter_count || 0 }}节课</view>
				</view>
				<view class="course-info">
					<text class="course-title">{{ course.title }}</text>
					<text class="course-desc">{{ truncateText(course.description, 50) }}</text>
				<view class="course-meta">
							<view class="meta-row">
								<view class="instructor">
									<image 
										v-if="course.instructor_avatar" 
										:src="getImageUrl(course.instructor_avatar)" 
										class="instructor-avatar"
										mode="aspectFill"
									></image>
									<text class="instructor-name">{{ course.instructor }}</text>
								</view>
								<text class="play-count">{{ formatPlayCount(course.total_views) }}</text>
							</view>
						<view class="price-row">
							<text class="course-price" v-if="course.price > 0">¥{{ course.price }}</text>
							<text class="course-free" v-else>免费</text>
							<view v-if="purchasedIds[course.id]" class="learn-btn" @click.stop="goToCourseDetail(course.id)">
								<text class="learn-btn-text">立即学习</text>
							</view>
							<view v-else class="add-cart-btn" @click.stop="addToCart(course)">
								<text class="add-cart-icon">加入购物车</text>
							</view>
						</view>
						</view>
				</view>
			</view>
		</view>

		<!-- 空状态 -->
		<view v-else-if="!loading && courseList.length === 0" class="empty-state">
			<text class="icon-empty">📚</text>
			<text class="empty-text">暂无相关课程</text>
			<button @click="resetSearch" class="reset-btn" size="mini" type="primary">重置搜索</button>
		</view>

		<!-- 加载更多 -->
		<view v-if="hasMore && courseList.length > 0" class="load-more">
			<button @click="loadMore" :disabled="loadingMore" class="load-more-btn" size="mini" plain="true">
				{{ loadingMore ? '加载中...' : '加载更多' }}
			</button>
		</view>

		<!-- 加入购物车成功弹窗 -->
		<view class="cart-modal-overlay" v-if="showCartModal" @click="closeCartModal">
			<view class="cart-modal-box" @click.stop>
				<view class="cart-modal-title">加入成功</view>
				<view class="cart-modal-content">课程已加入购物车</view>
				<view class="cart-modal-buttons">
					<view class="cart-modal-btn cancel" @click="closeCartModal">我再逛逛</view>
					<view class="cart-modal-btn confirm" @click="gotoCart">去购物车结算</view>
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
			keyword: '',           // 搜索关键词
			courseList: [],        // 课程列表
			loading: true,         // 加载状态
			loadingMore: false,    // 加载更多状态
			page: 1,               // 当前页码
			pageSize: 10,          // 每页数量
			total: 0,              // 总数量
			cartCountData: 0,      // 购物车数量
			showCartModal: false,  // 加入购物车成功弹窗
			purchasedIds: {},      // 已购买课程ID（用于快速查找）
			// API配置
			apiBaseUrl: config.baseUrl  // 后端API地址
		}
	},
	computed: {
		// 购物车数量
		cartCount() {
			return this.cartCountData;
		},
		// 是否还有更多数据
		hasMore() {
			return this.courseList.length < this.total;
		}
	},
	onLoad(options) {
		// 页面加载时获取数据
		if (options && options.keyword) {
			this.keyword = decodeURIComponent(options.keyword);
		}
		this.loadCourses();
	},
	onShow() {
		this.loadCartCount();
		this.loadPurchasedCourses();
	},
	onPullDownRefresh() {
		// 下拉刷新
		this.page = 1;
		this.loadCourses().then(() => {
			uni.stopPullDownRefresh();
		});
	},
	onReachBottom() {
		// 上拉加载更多
		if (this.hasMore && !this.loadingMore) {
			this.loadMore();
		} else if (!this.hasMore && this.courseList.length > 0) {
			uni.showToast({ title: '已经到底了', icon: 'none', duration: 1500 });
		}
	},
	methods: {
		// 获取图片完整URL
		getImageUrl(path) {
			if (!path) return '/static/placeholder.png';
			if (path.startsWith('http')) return path;
			if (path.startsWith('/upload')) {
				return this.apiBaseUrl + path;
			}
			return path;
		},
		
		// 截断文本
		truncateText(text, maxLength) {
			if (!text) return '';
			if (text.length <= maxLength) return text;
			return text.substring(0, maxLength) + '...';
		},
		
		// 格式化播放次数
		formatPlayCount(count) {
			if (!count) return '0次播放';
			const num = Number(count);
			if (num >= 10000) {
				return (num / 10000).toFixed(1).replace(/\.0$/, '') + 'w次播放';
			}
			return num + '次播放';
		},
		
		// 加载课程数据（从数据库）
		async loadCourses(isLoadMore = false) {
			if (!isLoadMore) {
				this.loading = true
				this.page = 1
			} else {
				this.loadingMore = true
			}

			try {
				// 手动拼接URL参数，确保微信小程序GET请求参数正确传递
				const params = []
				if (this.keyword) params.push(`keyword=${encodeURIComponent(this.keyword)}`)
				params.push(`page=${this.page}`)
				params.push(`pageSize=${this.pageSize}`)
				const requestUrl = `${this.apiBaseUrl}/api/courses/list?${params.join('&')}`

				const res = await uni.request({
					url: requestUrl,
					method: 'GET',
					timeout: 10000
				})

				const body = (res && res.data) || {}
				if (res.statusCode === 200 && body.code === 200) {
					const newCourses = (body.data || []).map(course => ({
						...course,
						adding: false
					}))
					if (isLoadMore) {
						this.courseList = [...this.courseList, ...newCourses]
					} else {
						this.courseList = newCourses
					}
					this.total = body.total || 0
				} else {
					uni.showToast({ title: body.message || '加载失败', icon: 'none' })
				}
			} catch (error) {
				console.error('请求失败:', error)
				uni.showToast({ title: '网络错误，请稍后重试', icon: 'none' })
			} finally {
				this.loading = false
				this.loadingMore = false
			}
		},
		
		// 处理搜索
		handleSearch() {
			this.loadCourses();
		},
		
		// 清除关键词
		clearKeyword() {
			this.keyword = '';
			this.loadCourses();
		},
		
		// 重置搜索
		resetSearch() {
			this.keyword = '';
			this.loadCourses();
		},
		
		// 加载更多
		loadMore() {
			if (this.courseList.length >= this.total) {
				uni.showToast({
					title: '没有更多了',
					icon: 'none'
				});
				return;
			}
			this.page++;
			this.loadCourses(true);
		},
		
		// 添加到购物车
		async addToCart(course) {
			if (course.adding) return;
			
			const userId = uni.getStorageSync('currentUserId');
			if (!userId) {
				uni.showToast({ title: '请先登录', icon: 'none' });
				setTimeout(() => { uni.navigateTo({ url: '/pages/login/login' }); }, 1500);
				return;
			}
			
			this.$set(course, 'adding', true);
			
			try {
				const res = await uni.request({
					url: `${this.apiBaseUrl}/api/cart/add`,
					method: 'POST',
					data: { user_id: userId, course_id: course.id }
				});
				
				if (res.statusCode === 200 && res.data.code === 200) {
					if (res.data.data && res.data.data.exists) {
						uni.showToast({ title: '课程已在购物车中', icon: 'none' });
					} else {
						this.loadCartCount();
						this.showCartModal = true;
					}
				} else {
					console.error('addToCart failed:', res.data);
					uni.showToast({ title: '添加失败，请稍后重试', icon: 'none' });
				}
				
				setTimeout(() => {
					this.$set(course, 'adding', false);
				}, 500);
				
			} catch (e) {
				console.error('addToCart error:', e);
				uni.showToast({ title: '添加失败，请检查网络', icon: 'none' });
				this.$set(course, 'adding', false);
			}
		},
		
		// 跳转到课程详情
		goToCourseDetail(id) {
			uni.navigateTo({
				url: `/pages/course-detail/course-detail?id=${id}`
			});
		},
		
		// 加载购物车数量
		async loadCartCount() {
			const userId = uni.getStorageSync('currentUserId');
			if (!userId) {
				this.cartCountData = 0;
				return;
			}
			try {
				const res = await uni.request({
					url: `${this.apiBaseUrl}/api/cart/count`,
					method: 'GET',
					data: { user_id: userId }
				});
				if (res.statusCode === 200 && res.data.code === 200) {
					this.cartCountData = res.data.data.count || 0;
				}
			} catch (error) {
				console.error('获取购物车数量失败:', error);
			}
		},
		// 加载用户已购买的课程ID列表
		async loadPurchasedCourses() {
			const userId = uni.getStorageSync('currentUserId');
			if (!userId) {
				this.purchasedIds = {};
				return;
			}
			try {
				const res = await uni.request({
					url: `${this.apiBaseUrl}/api/cart/myCourses`,
					method: 'GET',
					data: { user_id: userId }
				});
				if (res.statusCode === 200 && res.data.code === 200) {
					const courses = res.data.data || [];
					const idMap = {};
					courses.forEach(c => { idMap[c.id] = true; });
					this.purchasedIds = idMap;
				}
			} catch (error) {
				console.error('获取已购课程失败:', error);
			}
		},
		// 跳转到购物车
		goToCart() {
			uni.navigateTo({ url: '/pages/cart/cart' });
		},
		// 关闭购物车成功弹窗
		closeCartModal() {
			this.showCartModal = false;
		},
		// 弹窗中点击"去购物车结算"
		gotoCart() {
			this.showCartModal = false;
			uni.navigateTo({ url: '/pages/cart/cart' });
		}
	}
}
</script>

<style lang="scss" scoped>
.course-container {
	min-height: 100vh;
	background: #ffffff;
	padding: 20rpx;
}

// 搜索栏样式
.search-bar {
	display: flex;
	align-items: center;
	margin-bottom: 16rpx;
	background: #ffffff;
	padding: 0 auto;

	.search-input-wrapper {
		flex: 1;
		display: flex;
		align-items: center;
		gap: 8rpx;

		.search-input {
			flex: 1;
			height: 70rpx;
			padding: 0 20rpx;
			border: 2rpx solid #e0e0e0;
			border-radius: 30rpx;
			font-size: 28rpx;
			background: #ffffff;

			&:focus {
				border-color: #667eea;
				box-shadow: 0 0 0 4rpx rgba(102, 126, 234, 0.1);
			}
		}

		.clear-btn {
			flex-shrink: 0;
			width: 30rpx;
			height: 30rpx;
			display: flex;
			align-items: center;
			justify-content: center;
			font-size: 28rpx;
			color: #000000;
			margin-right: 6rpx;
		}

		.search-btn {
			width: 70rpx;
			height: 70rpx;
			display: flex;
			align-items: center;
			justify-content: center;
			flex-shrink: 0;

			.search-icon-img {
				width: 40rpx;
				height: 40rpx;
			}
		}
	}

	.cart-wrapper {
		position: relative;
		width: 70rpx;
		height: 70rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		background: transparent;
		
		&:active {
			transform: scale(0.95);
		}

		.cart-icon-img {
			width: 40rpx;
			height: 40rpx;
		}

		.cart-badge {
			position: absolute;
			top: -10rpx;
			right: -10rpx;
			background: #ff4444;
			color: #ffffff;
			border-radius: 50%;
			min-width: 22rpx;
			height: 34rpx;
			display: flex;
			align-items: center;
			justify-content: center;
			font-size: 22rpx;
			padding: 0 8rpx;
			font-weight: bold;
		}
	}
}

// 课程网格 - 两列布局
.course-grid {
	display: flex;
	flex-wrap: wrap;
	justify-content: space-between;

	.course-card {
		width: calc(50% - 20rpx);
		margin-bottom: 30rpx;
		background: #ffffff;
		border-radius: 20rpx;
		overflow: hidden;
		box-shadow: 0 5rpx 15rpx rgba(0, 0, 0, 0.1);
		transition: transform 0.3s;

		&:active {
			transform: scale(0.98);
		}

		.course-cover {
			position: relative;
			width: 100%;
			height: 320rpx;
			overflow: hidden;

			.cover-image {
				width: 100%;
				height: 100%;
				transition: transform 0.3s;
			}

			&:active .cover-image {
				transform: scale(1.05);
			}

			.course-badge {
				position: absolute;
				top: 20rpx;
				left: 20rpx;
				background: linear-gradient(135deg, #ff6b6b, #ff8e53);
				color: #ffffff;
				padding: 6rpx 20rpx;
				border-radius: 30rpx;
				font-size: 22rpx;
				font-weight: bold;
			}

			.course-chapters {
				position: absolute;
				bottom: 20rpx;
				right: 20rpx;
				background: rgba(0, 0, 0, 0.7);
				color: #ffffff;
				padding: 6rpx 20rpx;
				border-radius: 30rpx;
				font-size: 22rpx;
			}
		}

		.course-info {
			padding: 20rpx;

			.course-title {
				font-size: 30rpx;
				font-weight: bold;
				color: #333333;
				margin-bottom: 15rpx;
				display: block;
				overflow: hidden;
				text-overflow: ellipsis;
				white-space: nowrap;
			}

			.course-desc {
				font-size: 24rpx;
				color: #666666;
				line-height: 1.4;
				margin-bottom: 20rpx;
				display: -webkit-box;
				-webkit-line-clamp: 2;
				line-clamp: 2;
				-webkit-box-orient: vertical;
				overflow: hidden;
			}

			.course-meta {
				display: flex;
				flex-direction: column;
				gap: 12rpx;

				.meta-row {
					display: flex;
					align-items: center;
					justify-content: space-between;

					.instructor {
						display: flex;
						align-items: center;
						gap: 10rpx;
						flex: 1;

						.instructor-avatar {
							width: 36rpx;
							height: 36rpx;
							border-radius: 50%;
						}

						.instructor-name {
							font-size: 22rpx;
							color: #999999;
							overflow: hidden;
							text-overflow: ellipsis;
							white-space: nowrap;
						}
					}

					.play-count {
						font-size: 22rpx;
						color: #999999;
						flex-shrink: 0;
					}
				}

				.price-row {
					display: flex;
					justify-content: space-between;
					align-items: center;

					.course-price {
						font-size: 30rpx;
						font-weight: bold;
						color: #ff6600;
					}

					.course-free {
						font-size: 26rpx;
						color: #4caf50;
						font-weight: bold;
					}

				.add-cart-btn {
					width: 140rpx;
					height: 44rpx;
					border-radius: 50rpx;
					background: linear-gradient(135deg, #4caf50, #66bb6a);
					display: flex;
					align-items: center;
					justify-content: center;
					flex-shrink: 0;

					.add-cart-icon {
						font-size: 24rpx;
						color: #ffffff;
						font-weight: bold;
						line-height: 1;
					}
				}

				.learn-btn {
					width: 140rpx;
					height: 44rpx;
					border-radius: 50rpx;
					background: #e8f5e9;
					display: flex;
					align-items: center;
					justify-content: center;
					flex-shrink: 0;

					&:active {
						opacity: 0.85;
						transform: scale(0.96);
					}

					.learn-btn-text {
						font-size: 24rpx;
						color: #4caf50;
						font-weight: bold;
						line-height: 1;
					}
				}
				}
			}
		}
	}
}

// 加载状态
.loading-container {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	padding: 120rpx 40rpx;

	.loading-spinner {
		width: 60rpx;
		height: 60rpx;
		border: 4rpx solid #f3f3f3;
		border-top: 4rpx solid #667eea;
		border-radius: 50%;
		animation: spin 1s linear infinite;
	}

	.loading-text {
		margin-top: 20rpx;
		font-size: 28rpx;
		color: #999999;
	}
}

@keyframes spin {
	0% {
		transform: rotate(0deg);
	}
	100% {
		transform: rotate(360deg);
	}
}

// 空状态
.empty-state {
	text-align: center;
	padding: 120rpx 40rpx;
	background: #ffffff;
	border-radius: 20rpx;
	display: flex;
	flex-direction: column;
	align-items: center;

	.icon-empty {
		font-size: 100rpx;
		color: #cccccc;
	}

	.empty-text {
		margin: 30rpx 0;
		color: #999999;
		font-size: 28rpx;
	}

	.reset-btn {
		padding: 15rpx 40rpx;
	}
}

// 加载更多
.load-more {
	text-align: center;
	margin-top: 40rpx;

	.load-more-btn {
		padding: 20rpx 50rpx;
		background: #ffffff;
		border: 2rpx solid #667eea;
		color: #667eea;
		border-radius: 50rpx;
		font-size: 28rpx;
	}
}

// 已经到底了
.no-more {
	text-align: center;
	padding: 30rpx 0 50rpx;
	font-size: 24rpx;
	color: #cccccc;
}

// 加入购物车成功弹窗
.cart-modal-overlay {
	position: fixed;
	top: 0;
	left: 0;
	right: 0;
	bottom: 0;
	background: rgba(0, 0, 0, 0.5);
	display: flex;
	align-items: center;
	justify-content: center;
	z-index: 9999;
}
.cart-modal-box {
	width: 560rpx;
	background: #ffffff;
	border-radius: 24rpx;
	padding: 50rpx 40rpx 30rpx;
	text-align: center;
}
.cart-modal-title {
	font-size: 34rpx;
	font-weight: bold;
	color: #333333;
	margin-bottom: 16rpx;
}
.cart-modal-content {
	font-size: 28rpx;
	color: #666666;
	margin-bottom: 40rpx;
}
.cart-modal-buttons {
	display: flex;
	gap: 20rpx;
}
.cart-modal-btn {
	flex: 1;
	height: 80rpx;
	line-height: 80rpx;
	border-radius: 40rpx;
	font-size: 28rpx;
	text-align: center;
	&.cancel {
		background: #f5f5f5;
		color: #666666;
	}
	&.confirm {
		background: linear-gradient(135deg, #4caf50, #66bb6a);
		color: #ffffff;
	}
}
</style>