<template>
	<view class="kepu-container">
		<!-- 顶部导航 -->
		<view class="nav-header">
			<view class="nav-tabs">
				<text :class="['tab-item', activeTab === 'category' ? 'active' : '']" @click="switchTab('category')">分类</text>
				<text :class="['tab-item', activeTab === 'community' ? 'active' : '']" @click="switchTab('community')">社区</text>
			</view>
			<view class="filter-btn" v-if="activeTab === 'category'" @click="showSidebar = true">
				<text class="filter-icon-text">☰</text>
			</view>
			<view class="filter-btn" v-if="activeTab === 'community'" @click="goPublish">
					<text class="add-icon">+</text>
			</view>
		</view>

		<!-- 分类标签横向滚动 -->
		<scroll-view scroll-x class="category-scroll" v-if="activeTab === 'category'">
			<view class="category-tags">
				<view 
					v-for="(item, index) in regionCategories" 
					:key="index"
					:class="['tag-item', selectedRegion === item ? 'selected' : '']"
					@click="selectRegion(item)"
				>{{ item }}</view>
			</view>
		</scroll-view>

		<!-- 分类内容区 -->
		<scroll-view scroll-y class="main-content" @scrolltolower="loadMore" :refresher-enabled="true" :refresher-triggered="refreshing" @refresherrefresh="onRefresh" v-if="activeTab === 'category'">
			<!-- 地区地图 -->
			<view class="region-map">
				<image :src="getRegionMap(selectedRegion)" mode="aspectFill" class="map-img"></image>
				<view class="map-info">
					<view class="location-row">
						<text class="location-icon-text">📍</text>
						<text class="location-text">{{ getRegionLocation(selectedRegion) }}</text>
					</view>
					<text class="map-desc">{{ getRegionDesc(selectedRegion) }}</text>
				</view>
			</view>

			<!-- 动物列表 -->
			<view class="animal-grid">
				<view 
					class="animal-card" 
					v-for="animal in animalList" 
					:key="animal.id"
					@click="goDetail(animal.id)"
				>
					<view class="card-image-wrap">
						<image 
							:src="getImageUrl(animal)" 
							mode="aspectFill" 
							class="card-image"
						></image>
						<view class="card-like-btn" @click.stop="toggleLike(animal)">
							<text :class="['heart-text', animal.isLiked ? 'liked' : '']">{{ animal.isLiked ? '♥' : '♡' }}</text>
						</view>
					</view>
					<view class="card-info">
						<text class="animal-name">{{ animal.name }}</text>
						<text class="animal-family">{{ animal.family || animal.category }}</text>
					</view>
				</view>
			</view>

			<!-- 加载状态 -->
			<view class="loading-more" v-if="animalList.length">
				<text v-if="loading">加载中...</text>
				<text v-else-if="noMore">没有更多了</text>
			</view>

		<!-- 空状态 -->
			<view class="empty-state" v-if="!animalList.length && !loading">
				<text class="empty-text">暂无数据</text>
			</view>
		</scroll-view>

		<!-- 社区内容区 -->
		<scroll-view scroll-y class="community-content" @scrolltolower="loadMorePosts" :refresher-enabled="true" :refresher-triggered="postRefreshing" @refresherrefresh="onPostRefresh" v-if="activeTab === 'community'">
			<!-- 动态列表 -->
			<view class="post-card" v-for="post in postList" :key="post.id">
				<!-- 用户信息 -->
				<view class="post-header" @click="goPostDetail(post)">
					<image :src="post.userAvatar" mode="aspectFill" class="user-avatar" @click.stop="visitUser(post)"></image>
					<view class="user-info">
						<text class="user-name">{{ post.userName }}</text>
						<text class="post-time">{{ post.time }}</text>
					</view>
					<view class="more-btn" @click.stop>
						<text class="more-icon">•••</text>
					</view>
				</view>

				<!-- 文字内容 -->
				<view class="post-content" v-if="post.content" @click="goPostDetail(post)">
					<text class="post-text">{{ post.content }}</text>
				</view>

				<!-- 图片内容 -->
				<swiper v-if="post.images && post.images.length > 1" class="post-swiper" :indicator-dots="true" indicator-color="rgba(255,255,255,0.4)" indicator-active-color="#ffffff" circular :autoplay="false" @click="goPostDetail(post)">
					<swiper-item v-for="(img, imgIdx) in post.images" :key="imgIdx">
						<image :src="img" mode="aspectFill" class="post-image"></image>
					</swiper-item>
				</swiper>
				<image v-else-if="post.images && post.images.length === 1" :src="post.images[0]" mode="aspectFill" class="post-image single" @click="goPostDetail(post)"></image>

				<!-- 互动数据 -->
				<view class="post-actions">
					<view class="action-item" @click.stop="togglePostLike(post)">
						<image class="action-icon-img" :src="post.isLiked ? '/static/post/zan_active.png' : '/static/post/zan.png'" mode="aspectFit"></image>
						<text :class="['action-count', post.isLiked ? 'liked' : '']">{{ formatCount(post.likes) }}</text>
					</view>
					<view class="action-item" @click.stop="goPostDetail(post)">
						<image class="action-icon-img" src="/static/post/comment.png" mode="aspectFit"></image>
						<text class="action-count">{{ formatCount(post.comments) }}</text>
					</view>
					<view class="action-item" @click.stop="sharePost(post)">
						<image class="action-icon-img" :src="post.isShared ? '/static/post/send_active.png' : '/static/post/send.png'" mode="aspectFit"></image>
					</view>
				</view>
			</view>

			<!-- 加载状态 -->
			<view class="loading-more" v-if="postList.length">
				<text v-if="postLoading">加载中...</text>
				<text v-else-if="postNoMore">没有更多了</text>
			</view>

			<!-- 空状态 -->
			<view class="empty-state" v-if="!postList.length && !postLoading">
				<text class="empty-text">暂无动态，快来发布第一条吧</text>
			</view>
		</scroll-view>

		<!-- 筛选侧边栏遮罩 -->
		<view class="sidebar-mask" :class="{ show: showSidebar }" @click="showSidebar = false"></view>

		<!-- 筛选侧边栏 -->
		<view class="sidebar-panel" :class="{ show: showSidebar }">
			<view class="sidebar-header">
				<view class="back-btn" @click="showSidebar = false">
					<text class="back-text">‹</text>
				</view>
			</view>

			<scroll-view scroll-y class="sidebar-content">
				<!-- 保护等级 -->
				<view class="filter-section">
					<text class="section-title">保护等级</text>
					<view class="filter-tags">
						<view 
							v-for="(item, index) in filterData.conservation" 
							:key="index"
							:class="['filter-tag', isFilterSelected('conservation', item.id) ? 'selected' : '']"
							@click="toggleFilter('conservation', item.id, item.name)"
						>{{ item.name }}</view>
					</view>
				</view>

				<!-- 种类 -->
				<view class="filter-section">
					<text class="section-title">种类</text>
					<view class="filter-tags">
						<view 
							v-for="(item, cIdx) in filterData.categories" 
							:key="cIdx"
							:class="['filter-tag', isFilterSelected('category', item.id) ? 'selected' : '']"
							@click="toggleFilter('category', item.id, item.name)"
						>{{ item.name }}</view>
					</view>
				</view>

			</scroll-view>

			<!-- 底部操作按钮 -->
			<view class="sidebar-footer">
				<view class="reset-btn" @click="resetFilters">重置</view>
				<view class="confirm-btn" @click="applyFilters">确定</view>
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
			activeTab: 'category',
			showSidebar: false,
			
			// 区域分类标签（从数据库regions表动态获取）
			regionCategories: [],
			selectedRegion: '',
			
			// 地区列表（从数据库获取）
			regionsList: [],
			
			// 动物列表
			animalList: [],
			page: 1,
			limit: 10,
			loading: false,
			noMore: false,
			refreshing: false,
			
			// 筛选相关 - 匹配数据库字段
			filterData: {
				conservation: [
					{ id: 'CR', name: '极危' },
					{ id: 'EN', name: '濒危' },
					{ id: 'VU', name: '易危' },
					{ id: 'NT', name: '近危' }
				],
				categories: [
					{ id: '哺乳类', name: '哺乳类' },
					{ id: '鸟类', name: '鸟类' },
					{ id: '爬行类', name: '爬行类' },
					{ id: '两栖类', name: '两栖类' },
					{ id: '鱼类', name: '鱼类' },
					{ id: '昆虫类', name: '昆虫类' }
				]
			},
			
			// 已选筛选条件（临时）
			tempFilters: {
				conservation: null,
				category: null,
				habitat: null
			},
			
			// 当前生效的筛选条件
			currentFilters: {},

			// 社区 - 动态列表
			postList: [],
			postPage: 1,
			postLoading: false,
			postNoMore: false,
			postRefreshing: false,

			// 当前登录用户ID
			currentUserId: 1
		}
	},

	onLoad: function() {
		// 读取当前登录用户ID
		var uid = uni.getStorageSync('currentUserId');
		if (uid) {
			this.currentUserId = parseInt(uid);
		}
		this.fetchRegions();
		// 监听来自帖子详情页的点赞变化，同步更新列表
		var self = this;
		uni.$on('postLikeChanged', function(data) {
			var postList = self.postList || [];
			for (var i = 0; i < postList.length; i++) {
				if (postList[i].id === data.postId) {
					postList[i].isLiked = data.isLiked;
					postList[i].likes = data.likeCount;
					break;
				}
			}
		});
		// 监听转发变化
		uni.$on('postShareChanged', function(data) {
			var postList = self.postList || [];
			for (var i = 0; i < postList.length; i++) {
				if (postList[i].id === data.postId) {
					postList[i].isShared = data.isShared;
					postList[i].shares = data.shareCount;
					break;
				}
			}
		});
		// 监听评论数变化
		uni.$on('postCommentChanged', function(data) {
			var postList = self.postList || [];
			for (var i = 0; i < postList.length; i++) {
				if (postList[i].id === data.postId) {
					postList[i].comments = data.commentCount;
					break;
				}
			}
		});
		// 监听发布新帖子
		uni.$on('postPublished', function(data) {
			self.postList.unshift(data);
		});
		// 监听动物详情页收藏变化
		uni.$on('animalLikeChanged', function(data) {
			var animalList = self.animalList || [];
			var targetId = Number(data.animalId);
			for (var i = 0; i < animalList.length; i++) {
				if (Number(animalList[i].id) === targetId) {
					animalList[i].isLiked = data.isLiked;
					break;
				}
			}
		});
	},

	onShow: function() {
		// 从详情页返回时，同步本地收藏状态到列表
		var favMap = this.getFavoriteMap();
		var animalList = this.animalList || [];
		for (var i = 0; i < animalList.length; i++) {
			animalList[i].isLiked = !!favMap[animalList[i].id];
		}
	},

	onUnload: function() {
		// 移除事件监听
		uni.$off('postLikeChanged');
		uni.$off('postShareChanged');
		uni.$off('postCommentChanged');
		uni.$off('postPublished');
		uni.$off('animalLikeChanged');
	},

	methods: {
		// 切换Tab
		switchTab(tab) {
			this.activeTab = tab;
			if (tab === 'community') {
				if (this.postList.length === 0) {
					this.fetchPosts();
				}
			}
		},

		// 选择区域分类
		selectRegion(region) {
			this.selectedRegion = region;
			this.refreshList();
		},

		// 获取当前选中地区的数据
		getCurrentRegion() {
			return this.regionsList.find(r => r.name === this.selectedRegion) || {};
		},

		// 获取地区地图URL
		getRegionMap(region) {
			const r = this.regionsList.find(item => item.name === region);
			return r?.map_image || '/static/images/map_placeholder.png';
		},

		// 获取地区坐标位置
		getRegionLocation(region) {
			const r = this.regionsList.find(item => item.name === region);
			return r?.location || '';
		},

		// 获取地区描述
		getRegionDesc(region) {
			const r = this.regionsList.find(item => item.name === region);
			return r?.description || '';
		},

		// 获取地区列表（从数据库）
		async fetchRegions() {
			try {
				const res = await uni.request({
					url: `${BASE_URL}/animals/regions`,
					method: 'GET'
				});
				if (res.data && res.data.code === 200) {
					const list = res.data.data || [];
					this.regionsList = list;
					this.regionCategories = list.map(r => r.name);
					if (!this.selectedRegion && list.length) {
						this.selectedRegion = list[0].name;
					}
				} else {
					this.setFallbackRegions();
				}
			} catch (e) {
				console.error('获取地区列表失败:', e);
				this.setFallbackRegions();
			}
			// 地区数据加载完成后，再请求动物列表（确保 region 参数已就绪）
			this.fetchAnimals();
		},

		setFallbackRegions() {
			this.regionsList = [];
			this.regionCategories = [];
		},

		// 获取动物列表
		async fetchAnimals(isRefresh = false) {
			if (this.loading) return;
			
			if (isRefresh) {
				this.page = 1;
				this.noMore = false;
			}
			
			this.loading = true;
			
			try {
				const params = {
					page: this.page,
					limit: this.limit
				};
				
				// 添加筛选参数 - 匹配数据库字段 protection_level 和 category
				if (this.currentFilters.protection_level) {
					params.protection_level = this.currentFilters.protection_level;
				}
				if (this.currentFilters.category) {
					params.category = this.currentFilters.category;
				}
				if (this.selectedRegion && this.selectedRegion !== '全部') {
					params.region = this.selectedRegion;
				}
				
				const res = await uni.request({
					url: `${BASE_URL}/animals`,
					method: 'GET',
					data: params
				});
				
				if (res.data && res.data.code === 200) {
					const list = res.data.data || [];
					// 从服务器获取真实收藏状态（兜底本地缓存可能过期/丢失）
					const favMap = await this.fetchServerFavorites();
					list.forEach(a => { a.isLiked = !!favMap[a.id]; });

					if (isRefresh) {
						this.animalList = list;
					} else {
						this.animalList = [...this.animalList, ...list];
					}

					// 判断是否还有更多
				const pagination = res.data.pagination || {};
				if (this.animalList.length >= pagination.total) {
					this.noMore = true;
				}
			}
		} catch (e) {
			console.error('获取动物列表失败:', e);
		} finally {
			this.loading = false;
			this.refreshing = false;
		}
	},

		// 处理图片URL（相对路径补全为完整URL）
		resolveImageUrl(url) {
			if (!url) return '';
			if (url.startsWith('http')) return url;
			return config.baseUrl + url;
		},

		// 获取图片URL（优先 image_url，其次 images 数组第一张）
		getImageUrl(animal) {
			// 优先使用 image_url 字段
			if (animal.image_url) {
				return this.resolveImageUrl(animal.image_url);
			}
			// 其次使用 images 数组
			const images = animal.images;
			if (!images) return '/static/images/animal_placeholder.png';
			try {
				const arr = typeof images === 'string' ? JSON.parse(images) : images;
				return arr && arr.length ? this.resolveImageUrl(arr[0]) : '/static/images/animal_placeholder.png';
			} catch (e) {
				return '/static/images/animal_placeholder.png';
			}
		},

		// 从服务器拉取收藏状态并更新本地缓存
		async fetchServerFavorites() {
			const uid = this.currentUserId;
			if (!uid || uid <= 0) return this.getFavoriteMap();
			try {
				const res = await uni.request({
					url: `${BASE_URL}/favorites?user_id=${uid}`,
					method: 'GET'
				});
				if (res.data && res.data.code === 200) {
					const list = res.data.data || [];
					// 构建 { animalId: true } 的 Map
					const map = {};
					list.forEach(item => {
						const animalId = item.animal_id || item.animalId || item.id;
						if (animalId) map[animalId] = true;
					});
					// 更新本地缓存
					this.setFavoriteMap(map);
					return map;
				}
			} catch (e) {
				console.error('获取服务端收藏状态失败:', e);
			}
			return this.getFavoriteMap();
		},

		// 获取本地收藏Map
		getFavoriteMap() {
			const fav = uni.getStorageSync('favoriteAnimals');
			return fav ? JSON.parse(fav) : {};
		},

		// 保存本地收藏Map
		setFavoriteMap(map) {
			uni.setStorageSync('favoriteAnimals', JSON.stringify(map));
		},

		// 切换收藏
		async toggleLike(animal) {
			const map = this.getFavoriteMap();
			const newState = !map[animal.id];

			// 未登录提示
			if (!this.currentUserId || this.currentUserId <= 0) {
				uni.showToast({ title: '请先登录', icon: 'none' });
				return;
			}

			try {
				if (newState) {
					await uni.request({
						url: `${BASE_URL}/favorites/add`,
						method: 'POST',
						data: {
							user_id: this.currentUserId,
							animal_id: animal.id
						}
					});
				} else {
					await uni.request({
						url: `${BASE_URL}/favorites/remove`,
						method: 'DELETE',
						data: {
							user_id: this.currentUserId,
							animal_id: animal.id
						}
					});
				}
			} catch (e) {
				console.error('同步收藏到服务器失败:', e);
			}

			// 本地存储（兼容离线/缓存）
			if (newState) {
				map[animal.id] = true;
			} else {
				delete map[animal.id];
			}
			this.setFavoriteMap(map);
			animal.isLiked = newState;
			uni.showToast({
				title: newState ? '已收藏' : '已取消',
				icon: 'none'
			});
			// 通知详情页同步
			uni.$emit('animalLikeChanged', {
				animalId: animal.id,
				isLiked: newState
			});
		},

		// 跳转详情页
		goDetail(id) {
			if (!id) {
				uni.showToast({ title: '动物ID无效', icon: 'none' });
				return;
			}
			try {
				uni.navigateTo({
					url: `/pages/detail/detail?id=${id}`,
					fail: (err) => {
						console.error('navigateTo 失败:', err);
						uni.showToast({ title: '页面跳转失败', icon: 'none' });
					}
				});
			} catch (e) {
				console.error('goDetail 异常:', e);
				uni.showToast({ title: '跳转异常', icon: 'none' });
			}
		},

		// 跳转作品详情页
		goPostDetail(post) {
			uni.navigateTo({
				url: `/pages/postDetail/postDetail?id=${post.id}`
			});
		},

		// 下拉刷新
		onRefresh() {
			this.refreshing = true;
			this.fetchAnimals(true);
		},

		// 加载更多
		loadMore() {
			if (!this.noMore && !this.loading) {
				this.page++;
				this.fetchAnimals();
			}
		},

		// 刷新列表
		refreshList() {
			this.fetchAnimals(true);
		},

		// 判断筛选项是否选中
		isFilterSelected(type, value) {
			return this.tempFilters[type] === value;
		},

		// 切换筛选项
		toggleFilter(type, value, name) {
			if (this.tempFilters[type] === value) {
				this.tempFilters[type] = null;
			} else {
				this.tempFilters[type] = value;
				// 存储显示名称用于展示当前筛选状态
				if (!this.tempFilters.__names) this.tempFilters.__names = {};
				this.tempFilters.__names[type] = name;
			}
		},

		// 重置筛选
		resetFilters() {
			this.tempFilters = {
				conservation: null,
				category: null,
				habitat: null,
				__names: {}
			};
		},

		// 应用筛选
		applyFilters() {
			this.currentFilters = {};
			
			if (this.tempFilters.conservation) {
				this.currentFilters.protection_level = this.tempFilters.conservation;
			}
			if (this.tempFilters.category) {
				this.currentFilters.category = this.tempFilters.category;
			}
			if (this.tempFilters.habitat) {
				this.currentFilters.habitat = this.tempFilters.habitat;
			}
			
			this.showSidebar = false;
			this.fetchAnimals(true);
		},

		// ===== 社区相关方法 =====
		goPublish() {
			uni.navigateTo({
				url: '/pages/postPublish/postPublish'
			});
		},

		visitUser(post) {
		},

		formatCount(num) {
			if (!num && num !== 0) return '0';
			if (num >= 10000) return (num / 10000).toFixed(1) + '万';
			return num.toString();
		},

		togglePostLike(post) {
			uni.request({
				url: `${BASE_URL}/posts/${post.id}/like`,
				method: 'POST',
				data: { user_id: this.currentUserId },
				success: function(res) {
					if (res.data && res.data.code === 200) {
						post.isLiked = res.data.data.is_liked;
						post.likes = res.data.data.like_count;
						// 通知详情页同步
						uni.$emit('postLikeChanged', {
							postId: post.id,
							isLiked: post.isLiked,
							likeCount: post.likes
						});
					}
				},
				fail: function(e) {
					console.error('点赞操作失败:', e);
				}
			});
		},

		sharePost(post) {
			uni.request({
				url: `${BASE_URL}/posts/${post.id}/share`,
				method: 'POST',
				data: { user_id: this.currentUserId },
				success: function(res) {
					if (res.data && res.data.code === 200) {
						var data = res.data.data;
						post.isShared = data.is_shared;
						post.shares = data.share_count;
						uni.showToast({ title: data.message || '转发成功', icon: 'success' });
						// 通知详情页同步
						uni.$emit('postShareChanged', {
							postId: post.id,
							isShared: post.isShared,
							shareCount: post.shares
						});
					}
				},
				fail: function(e) {
					console.error('转发操作失败:', e);
					uni.showToast({ title: '转发失败', icon: 'none' });
				}
			});
		},

		async fetchPosts(isRefresh = false) {
			if (this.postLoading) return;
			
			if (isRefresh) {
				this.postPage = 1;
				this.postNoMore = false;
			}
			
			this.postLoading = true;
			
			try {
				// 调用真实API
				const res = await uni.request({
					url: `${BASE_URL}/posts`,
					method: 'GET',
					data: {
						page: this.postPage,
						limit: this.limit,
						user_id: this.currentUserId
					}
				});

				if (res.data && res.data.code === 200) {
					const list = res.data.data || [];
					const pagination = res.data.pagination || {};

					// 格式化数据（字段名转换）
					const formattedList = list.map(p => ({
						id: p.id,
						userName: p.user_name || '匿名用户',
						userAvatar: p.user_avatar || 'https://picsum.photos/100?random=0',
						time: p.time || '',
						content: p.content || '',
						images: p.images || [],
						shares: p.share_count || 0,
						comments: p.comment_count || 0,
						likes: p.like_count || 0,
						isLiked: p.is_liked || false,
						isShared: p.is_shared || false
					}));

					if (isRefresh) {
						this.postList = formattedList;
					} else {
						this.postList = [...this.postList, ...formattedList];
					}

					// 判断是否还有更多
					if (this.postList.length >= pagination.total) {
						this.postNoMore = true;
					}
				}
			} catch (e) {
				console.error('获取动态失败:', e);
			} finally {
				this.postLoading = false;
				this.postRefreshing = false;
			}
		},

		onPostRefresh() {
			this.postRefreshing = true;
			this.fetchPosts(true);
		},

		loadMorePosts() {
			if (!this.postNoMore && !this.postLoading) {
				this.postPage++;
				this.fetchPosts();
			}
		}
	}
}
</script>

<style lang="scss" scoped>
.kepu-container {
	display: flex;
	flex-direction: column;
	height: 100vh;
	background-color: #ffffff;
	color: #333;
}

/* 导航栏 */
.nav-header {
	display: flex;
	justify-content: space-between;
	align-items: center;
	padding: 20rpx 30rpx;
	background-color: #ffffff;
	position: relative;
	z-index: 10;

	.nav-tabs {
		display: flex;
		align-items: center;
		gap: 30rpx;

		.tab-item {
			font-size: 34rpx;
			color: #999;
			font-weight: 500;
			transition: color 0.2s;

			&.active {
				color: #a8c46c;
				font-size: 38rpx;
				font-weight: bold;
			}
		}
	}

	.filter-btn {
		width: 64rpx;
		height: 56rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		background-color: #e8f5e9;
		border-radius: 12rpx;

		.filter-icon-text {
			font-size: 32rpx;
			color: #4caf50;
		}
	}
}

/* 分类标签滚动 */
.category-scroll {
	white-space: nowrap;
	padding: 16rpx 24rpx;
	background-color: #ffffff;

	.category-tags {
		display: inline-flex;
		gap: 16rpx;

		.tag-item {
			display: inline-flex;
			padding: 12rpx 28rpx;
			border-radius: 30rpx;
			font-size: 26rpx;
			color: #666;
			background-color: #f0f0f0;
			border: 2rpx solid #e0e0e0;
			transition: all 0.2s;

		&.selected {
			color: #ffffff;
			background-color: #a8c46c;
			border-color: #a8c46c;
			font-weight: 500;
		}
		}
	}
}

/* 主内容区 */
.main-content {
	flex: 1;
	height: calc(100vh - 180rpx - var(--status-bar-height, 44px));
}

/* 地区地图 */
.region-map {
	width: auto;
	height: 380rpx;
	margin: 0 24rpx 20rpx;
	position: relative;
	border-radius: 20rpx;
	overflow: hidden;
	background-color: #e8f0e4;

	.map-img {
		width: 100%;
		height: 100%;
	}

		.map-info {
			position: absolute;
			left: 24rpx;
			right: 24rpx;
			bottom: 24rpx;
			background-color: rgba(255, 255, 255, 0.9);
			padding: 16rpx 20rpx;
			border-radius: 12rpx;

			.location-row {
				display: flex;
				align-items: center;
				gap: 8rpx;
				margin-bottom: 10rpx;

				.location-icon-text {
					font-size: 22rpx;
				}

				.location-text {
					font-size: 22rpx;
					color: #333;
				}
			}

			.map-desc {
				font-size: 22rpx;
				color: #666;
				line-height: 1.5;
				display: -webkit-box;
				line-clamp: 3;
				-webkit-box-orient: vertical;
				overflow: hidden;
			}
		}
}

/* 动物网格 */
.animal-grid {
	display: grid;
	grid-template-columns: repeat(2, 1fr);
	gap: 20rpx;
	padding: 0 24rpx 30rpx;

	.animal-card {
		background-color: #ffffff;
		border-radius: 20rpx;
		overflow: hidden;
		border: 2rpx solid #eee;
		box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.05);

		.card-image-wrap {
			position: relative;
			width: 100%;
			height: 280rpx;

			.card-image {
				width: 100%;
				height: 100%;
			}

			.card-like-btn {
				position: absolute;
				right: 16rpx;
				bottom: 16rpx;
				width: 56rpx;
				height: 56rpx;
				background-color: rgba(255, 255, 255, 0.95);
				border-radius: 50%;
				display: flex;
				align-items: center;
				justify-content: center;

				.heart-text {
					font-size: 32rpx;
					color: #999;
					line-height: 1;

					&.liked {
						color: #e74c3c;
					}
				}
			}
		}

		.card-info {
			padding: 18rpx 20rpx 20rpx;

			.animal-name {
				font-size: 30rpx;
				font-weight: 600;
				color: #333;
				display: block;
				margin-bottom: 6rpx;
			}

			.animal-family {
				font-size: 22rpx;
				color: #999;
				display: block;
			}
		}
	}
}

/* 加载更多 */
.loading-more {
	text-align: center;
	padding: 24rpx 0;
	
	text {
		font-size: 24rpx;
		color: #999;
	}
}

/* 空状态 */
.empty-state {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	padding-top: 200rpx;

	.empty-icon-text {
		font-size: 100rpx;
		margin-bottom: 24rpx;
	}

	.empty-text {
		font-size: 28rpx;
		color: #999;
	}
}

/* 侧边栏遮罩 */
.sidebar-mask {
	position: fixed;
	top: 0;
	left: 0;
	right: 0;
	bottom: 0;
	background-color: rgba(0, 0, 0, 0.5);
	z-index: 998;
	opacity: 0;
	visibility: hidden;
	transition: all 0.3s ease;

	&.show {
		opacity: 1;
		visibility: visible;
	}
}

/* 侧边栏面板 */
.sidebar-panel {
	position: fixed;
	top: 0;
	right: 0;
	bottom: 0;
	width: 70%;
	max-width: 560rpx;
	background-color: #ffffff;
	z-index: 999;
	transform: translateX(100%);
	transition: transform 0.35s cubic-bezier(0.4, 0, 0.2, 1);
	display: flex;
	flex-direction: column;

	&.show {
		transform: translateX(0);
	}

	.sidebar-header {
		display: flex;
		align-items: center;
		gap: 20rpx;
		padding: 30rpx 30rpx;
		padding-top: calc(30rpx + var(--status-bar-height, 44px));
		border-bottom: 1rpx solid #eee;

		.back-btn {
			width: 56rpx;
			height: 56rpx;
			background-color: #f0f0f0;
			border-radius: 50%;
			display: flex;
			align-items: center;
			justify-content: center;

			.back-text {
				font-size: 40rpx;
				color: #333;
				line-height: 1;
				margin-top: -4rpx;
			}
		}

		.sidebar-title {
			font-size: 34rpx;
			font-weight: 600;
			color: #333;
		}
	}

	.sidebar-content {
		flex: 1;
		padding: 30rpx;
		overflow-y: auto;

		.filter-section {
			margin-bottom: 40rpx;

			.section-title {
				font-size: 28rpx;
				color: #666;
				margin-bottom: 20rpx;
				display: block;
			}

			.filter-tags {
				display: flex;
				flex-wrap: wrap;
				gap: 16rpx;

				.filter-tag {
					padding: 14rpx 30rpx;
					border-radius: 28rpx;
					font-size: 26rpx;
					color: #666;
					background-color: #f5f5f5;
					border: 2rpx solid #e0e0e0;
					transition: all 0.2s;

					&.selected {
						color: #ffffff;
						background-color: #a8c46c;
						border-color: #a8c46c;
						font-weight: 500;
					}
				}
			}
		}
	}

	.sidebar-footer {
		display: flex;
		gap: 20rpx;
		padding: 24rpx 30rpx;
		padding-bottom: calc(24rpx + env(safe-area-inset-bottom));
		border-top: 1rpx solid #eee;

		.reset-btn, .confirm-btn {
			flex: 1;
			height: 84rpx;
			display: flex;
			align-items: center;
			justify-content: center;
			border-radius: 42rpx;
			font-size: 30rpx;
			font-weight: 500;
		}

		.reset-btn {
			background-color: #f5f5f5;
			color: #666;
			border: 2rpx solid #e0e0e0;
		}

		.confirm-btn {
			background-color: #a8c46c;
			color: #ffffff;
		}
	}
}

/* ===== 社区样式 ===== */

/* 社区内容区 */
.community-content {
	flex: 1;
	overflow: hidden;
}

/* 动态卡片 */
.post-card {
	background-color: #ffffff;
	padding: 24rpx;

	.post-header {
		display: flex;
		align-items: center;
		gap: 16rpx;
		margin-bottom: 20rpx;

		.user-avatar {
			width: 80rpx;
			height: 80rpx;
			border-radius: 50%;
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

	.post-actions {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		gap: 30rpx;
		margin-bottom: 16rpx;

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

	.post-content {
		padding-bottom: 16rpx;

		.post-text {
			font-size: 28rpx;
			color: #333;
			line-height: 1.6;
		}
	}
}
</style>
