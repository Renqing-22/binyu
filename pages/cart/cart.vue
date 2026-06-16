<template>
  <view class="cart-container">
    <!-- 顶部搜索栏 -->
    <view class="search-bar">
      <view class="search-input-wrapper">
        <input 
          type="text" 
          v-model="keyword" 
          placeholder="搜索购物车中的课程名称..."
          class="search-input"
        />
        <text v-if="keyword" @click="clearKeyword" class="clear-btn">✕</text>
        <view @click="handleSearch" class="search-btn">
          <image src="/static/icon/search.png" class="search-icon-img" mode="aspectFit"></image>
        </view>
      </view>
      <text class="manage-btn" @click="toggleManage">{{ isManageMode ? '完成' : '管理' }}</text>
    </view>

    <!-- 购物车列表 -->
    <scroll-view scroll-y class="cart-list" v-if="displayItems.length > 0">
      <view 
        v-for="item in displayItems" 
        :key="item.cart_id"
        class="cart-item"
      >
        <!-- 勾选/管理选择 -->
        <view class="select-box" v-if="!isManageMode" @click="toggleSelect(item)">
          <view class="check-circle" :class="{ 'checked': item.selected }">
            <text v-if="item.selected" class="check-icon">✓</text>
          </view>
        </view>
        <view class="select-box" v-else @click="toggleManageSelect(item)">
          <view class="check-circle manage-check" :class="{ 'checked': manageSelectedIds.includes(item.cart_id) }">
            <text v-if="manageSelectedIds.includes(item.cart_id)" class="check-icon">✓</text>
          </view>
        </view>
        <!-- 课程封面 -->
        <image 
          :src="getImageUrl(item.cover)" 
          class="course-cover"
          mode="aspectFill"
          @click="goToDetail(item.course_id)"
        ></image>
        <!-- 课程信息 -->
        <view class="course-info" @click="goToDetail(item.course_id)">
          <text class="course-title">{{ item.title }}</text>
          <text class="course-instructor">{{ item.instructor }}</text>
          <view class="course-bottom">
            <text class="course-price">¥{{ item.price }}</text>
            <text v-if="!isManageMode" class="delete-btn" @click.stop="removeItem(item.cart_id)">删除</text>
          </view>
        </view>
      </view>
    </scroll-view>

    <!-- 空购物车 -->
    <view class="empty-cart" v-else>
      <image src="/static/icon/cart.png" class="empty-icon" mode="aspectFit"></image>
      <text class="empty-text">{{ keyword ? '未找到相关课程' : '购物车是空的' }}</text>
      <view class="go-shop-btn" @click="goToCourse">去逛逛</view>
    </view>

    <!-- 底部结算栏（正常模式） -->
    <view class="checkout-bar" v-if="displayItems.length > 0 && !isManageMode">
      <view class="select-all" @click="toggleSelectAll">
        <view class="check-circle" :class="{ 'checked': isAllSelected }">
          <text v-if="isAllSelected" class="check-icon">✓</text>
        </view>
        <text class="select-text">全选</text>
      </view>
      <view class="total-wrap">
        <text class="total-label">合计:</text>
        <text class="total-price">¥{{ totalPrice }}</text>
      </view>
      <view class="checkout-btn" :class="{ 'disabled': selectedCount === 0 }" @click="handleCheckout">
        <text>结算({{ selectedCount }})</text>
      </view>
    </view>

    <!-- 底部管理栏（管理模式） -->
    <view class="manage-bar" v-if="displayItems.length > 0 && isManageMode">
      <view class="select-all" @click="toggleManageSelectAll">
        <view class="check-circle" :class="{ 'checked': manageSelectedIds.length === displayItems.length && displayItems.length > 0 }">
          <text v-if="manageSelectedIds.length === displayItems.length && displayItems.length > 0" class="check-icon">✓</text>
        </view>
        <text class="select-text">全选</text>
      </view>
      <view class="manage-actions">
        <view class="delete-selected-btn" :class="{ 'disabled': manageSelectedIds.length === 0 }" @click="batchDelete">
          <text>删除所选({{ manageSelectedIds.length }})</text>
        </view>
        <view class="clear-all-btn" @click="clearAll">清空购物车</view>
      </view>
    </view>
  </view>
</template>

<script>
import config from '@/common/config.js'
export default {
  data() {
    return {
      cartItems: [],
      apiBaseUrl: config.baseUrl,
      keyword: '',            // 搜索关键词
      isManageMode: false,    // 管理模式
      manageSelectedIds: []   // 管理模式下选中的 cart_id 列表
    }
  },
  computed: {
    userId() {
      return uni.getStorageSync('currentUserId');
    },
    displayItems() {
      if (!this.keyword.trim()) return this.cartItems;
      const kw = this.keyword.trim().toLowerCase();
      return this.cartItems.filter(item => 
        (item.title && item.title.toLowerCase().includes(kw)) ||
        (item.instructor && item.instructor.toLowerCase().includes(kw))
      );
    },
    isAllSelected() {
      return this.cartItems.length > 0 && this.cartItems.every(item => item.selected);
    },
    selectedCount() {
      return this.cartItems.filter(item => item.selected).length;
    },
    totalPrice() {
      return this.cartItems
        .filter(item => item.selected)
        .reduce((sum, item) => sum + parseFloat(item.price || 0), 0)
        .toFixed(2);
    }
  },
  onShow() {
    this.loadCart();
  },
  methods: {
    async loadCart() {
      try {
        const res = await uni.request({
          url: `${this.apiBaseUrl}/api/cart/list`,
          method: 'GET',
          data: { user_id: this.userId }
        });
        if (res.statusCode === 200 && res.data.code === 200) {
          this.cartItems = (res.data.data || []).map(item => ({
            ...item,
            selected: item.selected === 1
          }));
        }
      } catch (error) {
        console.error('加载购物车失败:', error);
      }
    },
    async toggleSelect(item) {
      const newSelected = !item.selected;
      item.selected = newSelected;
      try {
        await uni.request({
          url: `${this.apiBaseUrl}/api/cart/select/${item.cart_id}`,
          method: 'PUT',
          data: { selected: newSelected }
        });
      } catch (error) {
        console.error('更新选中状态失败:', error);
      }
    },
    async toggleSelectAll() {
      const newSelected = !this.isAllSelected;
      this.cartItems.forEach(item => item.selected = newSelected);
      try {
        await uni.request({
          url: `${this.apiBaseUrl}/api/cart/selectAll`,
          method: 'PUT',
          data: { user_id: this.userId, selected: newSelected }
        });
      } catch (error) {
        console.error('全选失败:', error);
      }
    },
    async removeItem(cartId) {
      uni.showModal({
        title: '确认删除',
        content: '确定从购物车移除该课程？',
        success: async (res) => {
          if (res.confirm) {
            try {
              await uni.request({
                url: `${this.apiBaseUrl}/api/cart/remove/${cartId}`,
                method: 'DELETE'
              });
              this.loadCart();
            } catch (error) {
              console.error('删除失败:', error);
            }
          }
        }
      });
    },
    async handleCheckout() {
      if (this.selectedCount === 0) {
        uni.showToast({ title: '请选择要结算的课程', icon: 'none' });
        return;
      }
      uni.showModal({
        title: '确认结算',
        content: `共 ${this.selectedCount} 门课程，合计 ¥${this.totalPrice}`,
        confirmText: '确认支付',
        success: async (res) => {
          if (res.confirm) {
            try {
              const result = await uni.request({
                url: `${this.apiBaseUrl}/api/cart/checkout`,
                method: 'POST',
                data: { user_id: this.userId }
              });
              if (result.statusCode === 200 && result.data.code === 200) {
                uni.showToast({ title: '结算成功！', icon: 'success' });
                this.loadCart();
              } else {
                uni.showToast({ title: result.data.message || '结算失败', icon: 'none' });
              }
            } catch (error) {
              console.error('结算失败:', error);
              uni.showToast({ title: '结算失败', icon: 'none' });
            }
          }
        }
      });
    },
    goToDetail(courseId) {
      uni.navigateTo({ url: `/pages/course-detail/course-detail?id=${courseId}` });
    },
    goToCourse() {
      uni.switchTab({ url: '/pages/course/course' });
    },
    getImageUrl(path) {
      if (!path) return '/static/default.png';
      if (path.startsWith('http')) return path;
      return `${this.apiBaseUrl}${path}`;
    },
    // 搜索
    handleSearch() {
      // 本地过滤，displayItems computed 自动响应 keyword
    },
    clearKeyword() {
      this.keyword = '';
    },
    // 切换管理模式
    toggleManage() {
      this.isManageMode = !this.isManageMode;
      this.manageSelectedIds = [];
    },
    // 管理模式下选中/取消
    toggleManageSelect(item) {
      const idx = this.manageSelectedIds.indexOf(item.cart_id);
      if (idx > -1) {
        this.manageSelectedIds.splice(idx, 1);
      } else {
        this.manageSelectedIds.push(item.cart_id);
      }
    },
    // 管理模式下全选/取消全选
    toggleManageSelectAll() {
      if (this.manageSelectedIds.length === this.displayItems.length) {
        this.manageSelectedIds = [];
      } else {
        this.manageSelectedIds = this.displayItems.map(item => item.cart_id);
      }
    },
    // 批量删除
    async batchDelete() {
      if (this.manageSelectedIds.length === 0) return;
      uni.showModal({
        title: '确认删除',
        content: `确定删除选中的 ${this.manageSelectedIds.length} 门课程？`,
        success: async (res) => {
          if (res.confirm) {
            try {
              const result = await uni.request({
                url: `${this.apiBaseUrl}/api/cart/batchRemove`,
                method: 'POST',
                data: { cart_ids: this.manageSelectedIds }
              });
              if (result.statusCode === 200 && result.data.code === 200) {
                uni.showToast({ title: '删除成功', icon: 'success' });
                this.manageSelectedIds = [];
                this.isManageMode = false;
                this.loadCart();
              } else {
                uni.showToast({ title: result.data.message || '删除失败', icon: 'none' });
              }
            } catch (error) {
              console.error('批量删除失败:', error);
              uni.showToast({ title: '删除失败', icon: 'none' });
            }
          }
        }
      });
    },
    // 清空购物车
    async clearAll() {
      uni.showModal({
        title: '清空购物车',
        content: '确定清空购物车中的所有课程？',
        success: async (res) => {
          if (res.confirm) {
            try {
              const result = await uni.request({
                url: `${this.apiBaseUrl}/api/cart/clear`,
                method: 'POST',
                data: { user_id: this.userId }
              });
              if (result.statusCode === 200 && result.data.code === 200) {
                uni.showToast({ title: '购物车已清空', icon: 'success' });
                this.manageSelectedIds = [];
                this.isManageMode = false;
                this.loadCart();
              } else {
                uni.showToast({ title: result.data.message || '清空失败', icon: 'none' });
              }
            } catch (error) {
              console.error('清空购物车失败:', error);
              uni.showToast({ title: '清空失败', icon: 'none' });
            }
          }
        }
      });
    }
  }
}
</script>

<style lang="scss">
.cart-container {
  min-height: 100vh;
  background: #f5f5f5;
  padding: 0 30rpx 180rpx;
}
.cart-list {
  padding: 10rpx 0;
}
.cart-item {
  display: flex;
  align-items: center;
  background: #ffffff;
  border-radius: 16rpx;
  padding: 20rpx 30rpx;
  margin-bottom: 20rpx;
}
.select-box {
  margin-right: 16rpx;
  flex-shrink: 0;
}
.check-circle {
  width: 40rpx;
  height: 40rpx;
  border-radius: 50%;
  border: 2rpx solid #cccccc;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;

  &.checked {
    background: #ff6600;
    border-color: #ff6600;
  }
}
.check-icon {
  color: #ffffff;
  font-size: 24rpx;
  font-weight: bold;
}
.course-cover {
  width: 180rpx;
  height: 130rpx;
  border-radius: 12rpx;
  flex-shrink: 0;
  margin-right: 20rpx;
}
.course-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-height: 130rpx;
}
.course-title {
  font-size: 28rpx;
  color: #333333;
  font-weight: 500;
  line-height: 1.4;
  display: -webkit-box;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.course-instructor {
  font-size: 24rpx;
  color: #999999;
  margin-top: 8rpx;
}
.course-bottom {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 12rpx;
}
.course-price {
  font-size: 32rpx;
  color: #ff6600;
  font-weight: bold;
}
.delete-btn {
  font-size: 24rpx;
  color: #999999;
  padding: 4rpx 12rpx;
}

// 空购物车
.empty-cart {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding-top: 200rpx;
}
.empty-icon {
  width: 160rpx;
  height: 160rpx;
  opacity: 0.4;
}
.empty-text {
  font-size: 28rpx;
  color: #999999;
  margin-top: 30rpx;
}
.go-shop-btn {
  margin-top: 40rpx;
  padding: 16rpx 60rpx;
  background: #ff6600;
  color: #ffffff;
  font-size: 28rpx;
  border-radius: 40rpx;
}

// 底部结算栏
.checkout-bar {
  position: fixed;
  bottom: 40rpx;
  left: 30rpx;
  right: 30rpx;
  height: 100rpx;
  background: #ffffff;
  border-radius: 50rpx;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.08);
  display: flex;
  align-items: center;
  padding: 0 30rpx;
  box-sizing: border-box;
}
.select-all {
  display: flex;
  align-items: center;
  margin-right: 20rpx;
}
.select-text {
  font-size: 26rpx;
  color: #666666;
  margin-left: 12rpx;
}
.total-wrap {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  margin-right: 20rpx;
}
.total-label {
  font-size: 26rpx;
  color: #333333;
}
.total-price {
  font-size: 34rpx;
  color: #ff6600;
  font-weight: bold;
  margin-left: 8rpx;
}
.checkout-btn {
  height: 72rpx;
  line-height: 72rpx;
  padding: 0 40rpx;
  background: #ff6600;
  color: #ffffff;
  font-size: 28rpx;
  border-radius: 36rpx;
  text-align: center;

  &.disabled {
    background: #cccccc;
  }
}

// 搜索栏
.search-bar {
  display: flex;
  align-items: center;
  padding: 24rpx 0 6rpx;
  margin-bottom: 8rpx;
}
.search-input-wrapper {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 8rpx;
}
.search-input {
  flex: 1;
  height: 70rpx;
  padding: 0 10rpx;
  border: 2rpx solid #e0e0e0;
  border-radius: 30rpx;
  font-size: 28rpx;
  background: #ffffff;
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
}
.search-btn {
  width: 70rpx;
  height: 70rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.search-icon-img {
  width: 40rpx;
  height: 40rpx;
}
.manage-btn {
  font-size: 28rpx;
  color: #ff6600;
  margin-left: 8rpx;
  flex-shrink: 0;
  padding: 0 8rpx;
}

// 管理模式下勾选框样式
.manage-check {
  border: 2rpx solid #ff6600;
  &.checked {
    background: #ff6600;
    border-color: #ff6600;
  }
}

// 底部管理栏
.manage-bar {
  position: fixed;
  bottom: 40rpx;
  left: 30rpx;
  right: 30rpx;
  height: 100rpx;
  background: #ffffff;
  border-radius: 50rpx;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.08);
  display: flex;
  align-items: center;
  padding: 0 30rpx;
  box-sizing: border-box;
}
.manage-actions {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8rpx;
}
.delete-selected-btn {
  height: 64rpx;
  line-height: 64rpx;
  padding: 0 30rpx;
  background: #ff6600;
  color: #ffffff;
  font-size: 26rpx;
  border-radius: 32rpx;
  &.disabled {
    background: #cccccc;
  }
}
.clear-all-btn {
  height: 64rpx;
  line-height: 64rpx;
  padding: 0 24rpx;
  background: #f5f5f5;
  color: #666666;
  font-size: 26rpx;
  border-radius: 32rpx;
  border: 2rpx solid #e0e0e0;
}
</style>
