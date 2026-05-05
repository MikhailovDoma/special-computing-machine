import { createApp } from 'vue'

const tg = window.Telegram.WebApp;
tg.ready();
tg.expand();

const API_URL = '/api';

createApp({
  data() {
    return {
      shopName: 'Магазин',
      categories: [],
      products: [],
      selectedCategory: null,
      cart: [],
      showCheckout: false,
      submitting: false,
      checkoutForm: {
        name: '',
        phone: '',
        address: '',
        comment: ''
      },
      currency: '₽'
    }
  },
  
  computed: {
    filteredProducts() {
      if (!this.selectedCategory) {
        return this.products;
      }
      return this.products.filter(p => p.category_id === this.selectedCategory);
    },
    
    cartItemCount() {
      return this.cart.reduce((sum, item) => sum + item.quantity, 0);
    },
    
    cartTotal() {
      const total = this.cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
      return this.formatPrice(total);
    }
  },
  
  async mounted() {
    // Get user info from Telegram
    const user = tg.initDataUnsafe?.user;
    if (user) {
      await this.authenticate(user);
    }
    
    await Promise.all([
      this.loadSettings(),
      this.loadCategories(),
      this.loadProducts()
    ]);
  },
  
  methods: {
    async authenticate(user) {
      try {
        const response = await fetch(`${API_URL}/auth/auth`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            telegram_id: String(user.id),
            username: user.username,
            first_name: user.first_name,
            last_name: user.last_name
          })
        });
        
        const data = await response.json();
        if (data.success) {
          localStorage.setItem('token', data.token);
          localStorage.setItem('user', JSON.stringify(data.user));
        }
      } catch (error) {
        console.error('Auth error:', error);
      }
    },
    
    async loadSettings() {
      try {
        const response = await fetch(`${API_URL}/settings`);
        const settings = await response.json();
        
        if (settings.shop_name) {
          this.shopName = settings.shop_name.value;
        }
        if (settings.currency) {
          this.currency = settings.currency.value;
        }
      } catch (error) {
        console.error('Load settings error:', error);
      }
    },
    
    async loadCategories() {
      try {
        const response = await fetch(`${API_URL}/categories`);
        this.categories = await response.json();
      } catch (error) {
        console.error('Load categories error:', error);
      }
    },
    
    async loadProducts() {
      try {
        const response = await fetch(`${API_URL}/products`);
        this.products = await response.json();
      } catch (error) {
        console.error('Load products error:', error);
      }
    },
    
    formatPrice(price) {
      return `${price} ${this.currency}`;
    },
    
    addToCart(product) {
      const existingItem = this.cart.find(item => item.product.id === product.id);
      
      if (existingItem) {
        existingItem.quantity++;
      } else {
        this.cart.push({
          product,
          quantity: 1
        });
      }
      
      // Haptic feedback
      if (tg.HapticFeedback) {
        tg.HapticFeedback.impactOccurred('light');
      }
    },
    
    decreaseQuantity(product) {
      const index = this.cart.findIndex(item => item.product.id === product.id);
      
      if (index !== -1) {
        this.cart[index].quantity--;
        
        if (this.cart[index].quantity <= 0) {
          this.cart.splice(index, 1);
        }
      }
    },
    
    async submitOrder() {
      if (!this.checkoutForm.name || !this.checkoutForm.phone) {
        tg.showAlert('Пожалуйста, заполните имя и телефон');
        return;
      }
      
      this.submitting = true;
      
      try {
        const user = tg.initDataUnsafe?.user;
        const items = this.cart.map(item => ({
          product_id: item.product.id,
          quantity: item.quantity
        }));
        
        const response = await fetch(`${API_URL}/orders`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            telegram_id: String(user?.id),
            items,
            customer_name: this.checkoutForm.name,
            customer_phone: this.checkoutForm.phone,
            customer_address: this.checkoutForm.address,
            comment: this.checkoutForm.comment
          })
        });
        
        const data = await response.json();
        
        if (data.success) {
          tg.showAlert(`Заказ #${data.order.id} успешно оформлен!`);
          this.cart = [];
          this.showCheckout = false;
          this.checkoutForm = { name: '', phone: '', address: '', comment: '' };
          
          // Close web app after successful order
          setTimeout(() => {
            tg.close();
          }, 2000);
        } else {
          tg.showAlert(data.error || 'Ошибка при оформлении заказа');
        }
      } catch (error) {
        console.error('Submit order error:', error);
        tg.showAlert('Произошла ошибка при оформлении заказа');
      } finally {
        this.submitting = false;
      }
    }
  }
}).mount('#app');
