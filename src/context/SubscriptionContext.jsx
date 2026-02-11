import React, { createContext, useContext, useState, useEffect } from 'react';
import subscriptionService from '../services/subscription';

const SubscriptionContext = createContext();

export const useSubscription = () => {
  const context = useContext(SubscriptionContext);
  if (!context) {
    throw new Error('useSubscription must be used within a SubscriptionProvider');
  }
  return context;
};

export const SubscriptionProvider = ({ children }) => {
  const [isPremium, setIsPremium] = useState(false);
  const [subscriptionStatus, setSubscriptionStatus] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    initializeSubscription();
  }, []);

  const initializeSubscription = async () => {
    try {
      await subscriptionService.initialize();
      await loadSubscriptionStatus();
      await loadProducts();
    } catch (error) {
      console.error('Failed to initialize subscription:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadSubscriptionStatus = async () => {
    const status = await subscriptionService.getSubscriptionStatus();
    setSubscriptionStatus(status);
    setIsPremium(subscriptionService.isPremiumUser());
  };

  const loadProducts = async () => {
    const prods = await subscriptionService.getProducts();
    setProducts(prods);
  };

  const purchaseProduct = async (productId) => {
    const result = await subscriptionService.purchaseProduct(productId);
    if (result.success) {
      await loadSubscriptionStatus(); // Refresh status after purchase
    }
    return result;
  };

  const restorePurchases = async () => {
    const result = await subscriptionService.restorePurchases();
    if (result.success) {
      await loadSubscriptionStatus();
    }
    return result;
  };

  const value = {
    isPremium,
    subscriptionStatus,
    products,
    loading,
    purchaseProduct,
    restorePurchases,
    refreshStatus: loadSubscriptionStatus
  };

  return (
    <SubscriptionContext.Provider value={value}>
      {children}
    </SubscriptionContext.Provider>
  );
};