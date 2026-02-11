import AsyncStorage from '@react-native-async-storage/async-storage';

class NotificationService {
  constructor() {
    this.isInitialized = false;
  }

  async initialize() {
    if (this.isInitialized) return true;

    // Mock initialization - in a real app this would request permissions
    console.log('Notification service initialized (mock)');
    this.isInitialized = true;
    return true;
  }

  async scheduleLowStockAlert(productName, currentStock, minStock) {
    const notificationsEnabled = await AsyncStorage.getItem('notifications');
    if (notificationsEnabled !== 'true') return;

    // Mock notification - in a real app this would show a system notification
    console.log(`🔔 Low Stock Alert: ${productName} is running low (${currentStock} remaining, minimum: ${minStock})`);

    // Store notification for display in app
    const notification = {
      id: Date.now().toString(),
      title: 'Low Stock Alert ⚠️',
      body: `${productName} is running low (${currentStock} remaining, minimum: ${minStock})`,
      timestamp: new Date().toISOString(),
      type: 'low_stock'
    };

    await this.storeNotification(notification);
  }

  async scheduleDailyReport() {
    const notificationsEnabled = await AsyncStorage.getItem('notifications');
    if (notificationsEnabled !== 'true') return;

    // Mock daily report notification
    console.log('🔔 Daily Business Report: Check your daily sales summary and performance');

    const notification = {
      id: 'daily-report-' + Date.now(),
      title: 'Daily Business Report 📊',
      body: 'Check your daily sales summary and performance',
      timestamp: new Date().toISOString(),
      type: 'daily_report'
    };

    await this.storeNotification(notification);
  }

  async scheduleWeeklyReport() {
    const notificationsEnabled = await AsyncStorage.getItem('notifications');
    if (notificationsEnabled !== 'true') return;

    // Mock weekly report notification
    console.log('🔔 Weekly Business Summary: Review your weekly performance and insights');

    const notification = {
      id: 'weekly-report-' + Date.now(),
      title: 'Weekly Business Summary 📈',
      body: 'Review your weekly performance and insights',
      timestamp: new Date().toISOString(),
      type: 'weekly_report'
    };

    await this.storeNotification(notification);
  }

  async sendSaleNotification(amount, customerName = 'Customer') {
    const notificationsEnabled = await AsyncStorage.getItem('notifications');
    if (notificationsEnabled !== 'true') return;

    // Mock sale notification
    console.log(`🔔 New Sale: ₦${amount.toLocaleString()} from ${customerName}`);

    const notification = {
      id: 'sale-' + Date.now(),
      title: 'New Sale! 💰',
      body: `₦${amount.toLocaleString()} from ${customerName}`,
      timestamp: new Date().toISOString(),
      type: 'sale'
    };

    await this.storeNotification(notification);
  }

  async sendExpenseAlert(amount, category) {
    const notificationsEnabled = await AsyncStorage.getItem('notifications');
    if (notificationsEnabled !== 'true') return;

    // Mock expense notification
    console.log(`🔔 Expense Recorded: ₦${amount.toLocaleString()} spent on ${category}`);

    const notification = {
      id: 'expense-' + Date.now(),
      title: 'Expense Recorded 💸',
      body: `₦${amount.toLocaleString()} spent on ${category}`,
      timestamp: new Date().toISOString(),
      type: 'expense'
    };

    await this.storeNotification(notification);
  }

  async storeNotification(notification) {
    try {
      const existingNotifications = await AsyncStorage.getItem('app_notifications');
      const notifications = existingNotifications ? JSON.parse(existingNotifications) : [];

      notifications.unshift(notification); // Add to beginning

      // Keep only last 50 notifications
      if (notifications.length > 50) {
        notifications.splice(50);
      }

      await AsyncStorage.setItem('app_notifications', JSON.stringify(notifications));
    } catch (error) {
      console.error('Error storing notification:', error);
    }
  }

  async getNotifications() {
    try {
      const notifications = await AsyncStorage.getItem('app_notifications');
      return notifications ? JSON.parse(notifications) : [];
    } catch (error) {
      console.error('Error getting notifications:', error);
      return [];
    }
  }

  async clearNotifications() {
    await AsyncStorage.removeItem('app_notifications');
  }

  async cancelAllScheduledNotifications() {
    // Mock - in a real app this would cancel system notifications
    console.log('All scheduled notifications cancelled (mock)');
  }

  async getScheduledNotifications() {
    // Mock - return empty array
    return [];
  }
}

export default new NotificationService();