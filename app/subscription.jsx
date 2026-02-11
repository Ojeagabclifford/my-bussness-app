import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Platform
} from 'react-native';
import { useRouter } from 'expo-router';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useSubscription } from '../src/context/SubscriptionContext';
import LoadingSpinner from '../src/components/LoadingSpinner';

const SubscriptionScreen = () => {
  const router = useRouter();
  const {
    isPremium,
    subscriptionStatus,
    products,
    loading,
    purchaseProduct,
    restorePurchases
  } = useSubscription();

  const [purchaseLoading, setPurchaseLoading] = useState(false);

  const handlePurchase = async (productId) => {
    setPurchaseLoading(true);
    try {
      const result = await purchaseProduct(productId);
      if (result.success) {
        Alert.alert(
          'Success!',
          'Thank you for subscribing to Premium!',
          [{ text: 'OK' }]
        );
      } else {
        Alert.alert('Purchase Failed', result.error || 'Something went wrong');
      }
    } catch (error) {
      Alert.alert('Error', 'Purchase failed. Please try again.');
    } finally {
      setPurchaseLoading(false);
    }
  };

  const handleRestore = async () => {
    setPurchaseLoading(true);
    try {
      const result = await restorePurchases();
      if (result.success) {
        Alert.alert('Success', 'Purchases restored successfully!');
      } else {
        Alert.alert('Restore Failed', result.error || 'No purchases to restore');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to restore purchases');
    } finally {
      setPurchaseLoading(false);
    }
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Premium Features</Text>
        <Text style={styles.subtitle}>
          Unlock advanced features for your business
        </Text>
      </View>

      {isPremium ? (
        <View style={styles.premiumStatus}>
          <FontAwesome name="star" size={24} color="#FFD700" />
          <Text style={styles.premiumText}>Premium Active</Text>
          <Text style={styles.premiumSubtext}>
            {subscriptionStatus?.productId === 'premium_lifetime' ? 'Lifetime Access' :
             subscriptionStatus?.productId === 'premium_yearly' ? 'Yearly Subscription' :
             'Monthly Subscription'}
          </Text>
        </View>
      ) : (
        <View style={styles.freeStatus}>
          <FontAwesome name="lock" size={24} color="#666" />
          <Text style={styles.freeText}>Free Plan</Text>
          <Text style={styles.freeSubtext}>Upgrade to access premium features</Text>
        </View>
      )}

      <View style={styles.featuresSection}>
        <Text style={styles.sectionTitle}>Premium Features Include:</Text>

        <View style={styles.featureList}>
          <View style={styles.featureItem}>
            <FontAwesome name="chart-bar" size={20} color="#2b6cb0" />
            <Text style={styles.featureText}>Advanced Analytics & Charts</Text>
          </View>

          <View style={styles.featureItem}>
            <FontAwesome name="cloud" size={20} color="#2b6cb0" />
            <Text style={styles.featureText}>Cloud Backup & Sync</Text>
          </View>

          <View style={styles.featureItem}>
            <FontAwesome name="bell" size={20} color="#2b6cb0" />
            <Text style={styles.featureText}>Push Notifications</Text>
          </View>

          <View style={styles.featureItem}>
            <FontAwesome name="file-pdf-o" size={20} color="#2b6cb0" />
            <Text style={styles.featureText}>PDF/Excel Export</Text>
          </View>

          <View style={styles.featureItem}>
            <FontAwesome name="users" size={20} color="#2b6cb0" />
            <Text style={styles.featureText}>Multi-User Support</Text>
          </View>

          <View style={styles.featureItem}>
            <FontAwesome name="barcode" size={20} color="#2b6cb0" />
            <Text style={styles.featureText}>Advanced Barcode Scanning</Text>
          </View>

          <View style={styles.featureItem}>
            <FontAwesome name="line-chart" size={20} color="#2b6cb0" />
            <Text style={styles.featureText}>Financial Reports</Text>
          </View>

          <View style={styles.featureItem}>
            <FontAwesome name="support" size={20} color="#2b6cb0" />
            <Text style={styles.featureText}>Priority Support</Text>
          </View>
        </View>
      </View>

      {!isPremium && (
        <View style={styles.pricingSection}>
          <Text style={styles.sectionTitle}>Choose Your Plan:</Text>

          {products.map((product) => (
            <TouchableOpacity
              key={product.productId}
              style={styles.planCard}
              onPress={() => handlePurchase(product.productId)}
              disabled={purchaseLoading}
            >
              <View style={styles.planHeader}>
                <Text style={styles.planName}>
                  {product.productId === 'premium_monthly' ? 'Monthly' :
                   product.productId === 'premium_yearly' ? 'Yearly' :
                   'Lifetime'}
                </Text>
                <Text style={styles.planPrice}>
                  {product.priceString}
                </Text>
              </View>

              <Text style={styles.planDescription}>
                {product.productId === 'premium_monthly' ? 'Perfect for trying premium features' :
                 product.productId === 'premium_yearly' ? 'Best value for serious businesses' :
                 'One-time payment, lifetime access'}
              </Text>

              {purchaseLoading && (
                <ActivityIndicator size="small" color="#2b6cb0" />
              )}
            </TouchableOpacity>
          ))}

          <TouchableOpacity
            style={styles.restoreButton}
            onPress={handleRestore}
            disabled={purchaseLoading}
          >
            <Text style={styles.restoreText}>Restore Purchases</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.contactSection}>
        <Text style={styles.contactTitle}>Need Help?</Text>
        <Text style={styles.contactText}>
          Contact us at support@businessmanager.com for any questions about premium features.
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2b6cb0',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginTop: 8,
  },
  premiumStatus: {
    backgroundColor: '#fff',
    margin: 20,
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFD700',
  },
  premiumText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFD700',
    marginTop: 8,
  },
  premiumSubtext: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  freeStatus: {
    backgroundColor: '#fff',
    margin: 20,
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  freeText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#666',
    marginTop: 8,
  },
  freeSubtext: {
    fontSize: 14,
    color: '#999',
    marginTop: 4,
  },
  featuresSection: {
    backgroundColor: '#fff',
    margin: 20,
    marginTop: 0,
    padding: 20,
    borderRadius: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2b6cb0',
    marginBottom: 16,
  },
  featureList: {
    gap: 12,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  featureText: {
    fontSize: 16,
    color: '#333',
    marginLeft: 12,
    flex: 1,
  },
  pricingSection: {
    backgroundColor: '#fff',
    margin: 20,
    marginTop: 0,
    padding: 20,
    borderRadius: 12,
  },
  planCard: {
    backgroundColor: '#f8f9fa',
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  planHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  planName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2b6cb0',
  },
  planPrice: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#28a745',
  },
  planDescription: {
    fontSize: 14,
    color: '#666',
  },
  restoreButton: {
    backgroundColor: '#6c757d',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 16,
  },
  restoreText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  contactSection: {
    backgroundColor: '#fff',
    margin: 20,
    marginTop: 0,
    padding: 20,
    borderRadius: 12,
    marginBottom: 40,
  },
  contactTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2b6cb0',
    marginBottom: 8,
  },
  contactText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
});

export default SubscriptionScreen;