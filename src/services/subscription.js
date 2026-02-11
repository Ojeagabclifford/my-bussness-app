import AsyncStorage from '@react-native-async-storage/async-storage';

class SubscriptionService {
  constructor() {
    this.subscriptionStatus = null;
  }

  async initialize() {
    // Mock initialization - in real app this would connect to payment processor
    console.log('Subscription service initialized');
    return true;
  }

  async getProducts() {
    // Mock products for demonstration
    return [
      {
        productId: 'premium_monthly',
        title: 'Premium Monthly',
        description: 'Monthly premium subscription',
        priceString: '$4.99'
      },
      {
        productId: 'premium_yearly',
        title: 'Premium Yearly',
        description: 'Yearly premium subscription',
        priceString: '$49.99'
      },
      {
        productId: 'premium_lifetime',
        title: 'Premium Lifetime',
        description: 'Lifetime premium access',
        priceString: '$99.99'
      }
    ];
  }

  async purchaseProduct(productId) {
    try {
      // Mock purchase - in real app this would process payment
      console.log(`Mock purchasing ${productId}`);

      const subscriptionData = {
        productId: productId,
        purchaseTime: Date.now(),
        acknowledged: true,
        mock: true // Mark as mock purchase
      };

      await AsyncStorage.setItem('subscription', JSON.stringify(subscriptionData));
      this.subscriptionStatus = subscriptionData;

      return { success: true, message: 'Mock purchase successful!' };
    } catch (error) {
      console.error('Mock purchase failed:', error);
      return { success: false, error: error.message };
    }
  }

  async verifyPurchase(purchase) {
    // For mock purchases, just store locally
    if (purchase.acknowledged) {
      const subscriptionData = {
        productId: purchase.productId,
        purchaseTime: purchase.purchaseTime,
        acknowledged: true,
        mock: true
      };

      await AsyncStorage.setItem('subscription', JSON.stringify(subscriptionData));
      this.subscriptionStatus = subscriptionData;
    }
  }

  async getSubscriptionStatus() {
    if (this.subscriptionStatus) {
      return this.subscriptionStatus;
    }

    try {
      const stored = await AsyncStorage.getItem('subscription');
      if (stored) {
        this.subscriptionStatus = JSON.parse(stored);
        return this.subscriptionStatus;
      }
    } catch (error) {
      console.error('Error getting subscription status:', error);
    }

    return null;
  }

  async restorePurchases() {
    // Mock restore - in real app this would restore from payment processor
    const status = await this.getSubscriptionStatus();
    if (status) {
      return { success: true, message: 'Mock purchases restored!' };
    } else {
      return { success: false, error: 'No purchases to restore' };
    }
  }

  isPremiumUser() {
    const status = this.subscriptionStatus;
    if (!status) return false;

    // For mock purchases, always return true if any subscription exists
    if (status.mock) {
      return true;
    }

    // Check if subscription is still valid
    const now = Date.now();
    const purchaseTime = status.purchaseTime;

    if (status.productId === 'premium_lifetime') {
      return true; // Lifetime is forever
    } else if (status.productId === 'premium_yearly') {
      return (now - purchaseTime) < (365 * 24 * 60 * 60 * 1000); // 1 year
    } else if (status.productId === 'premium_monthly') {
      return (now - purchaseTime) < (30 * 24 * 60 * 60 * 1000); // 30 days
    }

    return false;
  }

  async disconnect() {
    // Mock disconnect
    console.log('Subscription service disconnected');
  }
}

export default new SubscriptionService();