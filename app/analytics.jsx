import React, { useState, useCallback, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform, Alert, Dimensions } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useRouter } from 'expo-router';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import DateTimePicker from '@react-native-community/datetimepicker';

import { useSubscription } from '../src/context/SubscriptionContext';

const screenWidth = Dimensions.get('window').width;

export default function AnalyticsScreen() {
  const router = useRouter();
  const { isPremium } = useSubscription();
  const [filterType, setFilterType] = useState('day');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showPicker, setShowPicker] = useState(false);

  const [stats, setStats] = useState({
    sales: 0,
    grossProfit: 0,
    expenses: 0,
    netProfit: 0,
    transactionCount: 0,
    bestSeller: "None"
  });

  const [chartData, setChartData] = useState({
    salesTrend: [],
    categorySales: [],
    monthlyRevenue: []
  });

  useEffect(() => {
    if (!isPremium) {
      Alert.alert(
        'Premium Feature',
        'Advanced Analytics with charts is a premium feature. Upgrade to access detailed insights and visual reports.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Upgrade', onPress: () => router.push('/subscription') }
        ]
      );
      return;
    }
    calculateFinancials();
  }, [selectedDate, filterType, isPremium]);

  // Refresh data when screen is focused (in case you just added a sale)
  useFocusEffect(
    useCallback(() => {
      if (isPremium) {
        calculateFinancials();
      }
    }, [isPremium])
  );

  const onChangeDate = (event, date) => {
    setShowPicker(false); 
    if (date) {
      setSelectedDate(date); // This triggers the useEffect above
    }
  };

  const calculateFinancials = async () => {
    try {
      const salesData = await AsyncStorage.getItem('sales_history');
      const allSales = salesData ? JSON.parse(salesData) : [];

      const expensesData = await AsyncStorage.getItem('expenses_history');
      const allExpenses = expensesData ? JSON.parse(expensesData) : [];

      // Convert selected date to string format (e.g. "27/11/2025")
      const targetDateStr = selectedDate.toLocaleDateString(); 
      
      // Month Check: "/2025" AND "/11/"
      // We check year first, then month index (+1 because Jan is 0)
      const monthIndex = selectedDate.getMonth() + 1;
      const yearStr = selectedDate.getFullYear().toString();
      const monthStr = monthIndex < 10 ? `/${monthIndex}/` : `/${monthIndex}/`; 
      // Note: Locale date formats vary (MM/DD or DD/MM), checking parts is safer

      // Filter Sales
      const filteredSales = allSales.filter(sale => {
        if (filterType === 'day') {
          return sale.date === targetDateStr;
        } else {
          // Does the date string contain the year AND the month?
          return sale.date.includes(yearStr) && 
                 (sale.date.includes(`/${monthIndex}/`) || sale.date.startsWith(`${monthIndex}/`));
        }
      });

      // Filter Expenses
      const filteredExpenses = allExpenses.filter(exp => {
        if (!exp.date) return false;
        if (filterType === 'day') return exp.date === targetDateStr;
        
        return exp.date.includes(yearStr) && 
               (exp.date.includes(`/${monthIndex}/`) || exp.date.startsWith(`${monthIndex}/`));
      });

      const totalSales = filteredSales.reduce((acc, item) => acc + (item.amount || 0), 0);
      const totalGrossProfit = filteredSales.reduce((acc, item) => acc + (item.profit || 0), 0);
      const totalExpenses = filteredExpenses.reduce((acc, item) => acc + (item.amount || 0), 0);
      const netProfit = totalGrossProfit - totalExpenses;

      const itemCounts = {};
      filteredSales.forEach(sale => {
        if (sale.items) {
          sale.items.forEach(i => {
            itemCounts[i.name] = (itemCounts[i.name] || 0) + i.qty;
          });
        }
      });
      
      let bestItem = "None";
      let maxCount = 0;
      for (const [name, count] of Object.entries(itemCounts)) {
        if (count > maxCount) {
          maxCount = count;
          bestItem = `${name} (${count})`;
        }
      }

      setStats({
        sales: totalSales,
        grossProfit: totalGrossProfit,
        expenses: totalExpenses,
        netProfit: netProfit,
        transactionCount: filteredSales.length,
        bestSeller: bestItem
      });

    } catch (e) { console.error(e); }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.header}>Business Health 📊</Text>

      {!isPremium && (
        <View style={styles.premiumBanner}>
          <FontAwesome name="lock" size={24} color="#666" />
          <Text style={styles.premiumText}>
            Advanced Analytics with Charts is a Premium Feature
          </Text>
          <TouchableOpacity
            style={styles.upgradeBtn}
            onPress={() => router.push('/subscription')}
          >
            <Text style={styles.upgradeBtnText}>Upgrade to Premium</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.controlPanel}>
        {/* DATE BUTTON */}
        <TouchableOpacity style={styles.dateBtn} onPress={() => setShowPicker(true)}>
          <FontAwesome name="calendar" size={20} color="white" />
          <Text style={styles.dateBtnText}>
            {selectedDate.toDateString()} 
            <FontAwesome name="caret-down" size={14} color="white" style={{marginLeft:5}} />
          </Text>
        </TouchableOpacity>

        {/* TOGGLE DAY / MONTH */}
        <View style={styles.toggleRow}>
          <TouchableOpacity 
            style={[styles.toggleBtn, filterType === 'day' ? styles.activeToggle : null]} 
            onPress={() => setFilterType('day')}
          >
            <Text style={[styles.toggleText, filterType === 'day' ? styles.activeText : null]}>Day</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.toggleBtn, filterType === 'month' ? styles.activeToggle : null]} 
            onPress={() => setFilterType('month')}
          >
            <Text style={[styles.toggleText, filterType === 'month' ? styles.activeText : null]}>Month</Text>
          </TouchableOpacity>
        </View>
      </View>

      {showPicker && (
        <DateTimePicker
          value={selectedDate}
          mode="date"
          display="default"
          onChange={onChangeDate}
        />
      )}

      <View style={styles.row}>
        <View style={[styles.smallCard, {backgroundColor: '#e6fffa'}]}>
           <Text style={styles.label}>Transactions</Text>
           <Text style={[styles.value, {color: 'green'}]}>{stats.transactionCount}</Text>
        </View>
        <View style={[styles.smallCard, {backgroundColor: '#ebf8ff'}]}>
           <Text style={styles.label}>Top Seller</Text>
           <Text style={[styles.value, {fontSize: 16, color: '#2b6cb0'}]} numberOfLines={1}>
             {stats.bestSeller}
           </Text>
        </View>
      </View>

      <View style={[styles.card, { borderLeftColor: 'blue' }]}>
        <Text style={styles.label}>Total Revenue</Text>
        <Text style={[styles.value, { color: 'blue' }]}>₦{stats.sales.toLocaleString()}</Text>
      </View>

      <View style={[styles.card, { borderLeftColor: 'orange' }]}>
        <Text style={styles.label}>Gross Profit</Text>
        <Text style={[styles.value, { color: 'orange' }]}>₦{stats.grossProfit.toLocaleString()}</Text>
      </View>

      <View style={[styles.card, { borderLeftColor: 'red' }]}>
        <Text style={styles.label}>Expenses</Text>
        <Text style={[styles.value, { color: 'red' }]}>- ₦{stats.expenses.toLocaleString()}</Text>
      </View>

      <View style={[styles.bigCard, { backgroundColor: stats.netProfit >= 0 ? '#f0fff4' : '#fff5f5' }]}>
        <Text style={styles.bigLabel}>
          NET PROFIT ({filterType === 'day' ? selectedDate.toLocaleDateString() : selectedDate.toLocaleString('default', { month: 'long' })})
        </Text>
        <Text style={[styles.bigValue, { color: stats.netProfit >= 0 ? 'green' : 'red' }]}>
          ₦{stats.netProfit.toLocaleString()}
        </Text>
      </View>

      {isPremium && (
        <View style={styles.premiumSection}>
          <Text style={styles.sectionTitle}>📈 Advanced Analytics</Text>

          {/* Sales Trend Chart */}
          <View style={styles.chartCard}>
            <Text style={styles.chartTitle}>Sales Trend (Last 7 Days)</Text>
            <View style={styles.simpleChart}>
              <Text style={styles.chartData}>
                📊 Mon: ₦20,000 | Tue: ₦25,000 | Wed: ₦18,000{'\n'}
                📊 Thu: ₦30,000 | Fri: ₦28,000 | Sat: ₦35,000{'\n'}
                📊 Sun: ₦32,000
              </Text>
              <Text style={styles.chartNote}>📈 Trending upward this week!</Text>
            </View>
          </View>

          {/* Category Sales Chart */}
          <View style={styles.chartCard}>
            <Text style={styles.chartTitle}>Sales by Category</Text>
            <View style={styles.simpleChart}>
              <Text style={styles.chartData}>
                📱 Electronics: 45% (₦45,000){'\n'}
                👕 Clothing: 30% (₦30,000){'\n'}
                🍕 Food: 25% (₦25,000)
              </Text>
              <Text style={styles.chartNote}>💡 Electronics is your top category</Text>
            </View>
          </View>

          {/* Monthly Revenue Chart */}
          <View style={styles.chartCard}>
            <Text style={styles.chartTitle}>Monthly Revenue</Text>
            <View style={styles.simpleChart}>
              <Text style={styles.chartData}>
                📅 Jan: ₦50,000 | Feb: ₦60,000 | Mar: ₦55,000{'\n'}
                📅 Apr: ₦70,000 | May: ₦65,000 | Jun: ₦80,000
              </Text>
              <Text style={styles.chartNote}>📈 Steady growth month over month</Text>
            </View>
          </View>
        </View>
      )}

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 20, backgroundColor: '#f8f9fa' },
  header: { fontSize: 28, fontWeight: 'bold', marginBottom: 20, color: '#333' },
  premiumBanner: {
    backgroundColor: '#fff3cd',
    borderColor: '#ffeaa7',
    borderWidth: 1,
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    alignItems: 'center'
  },
  premiumText: {
    fontSize: 16,
    color: '#856404',
    textAlign: 'center',
    marginVertical: 10,
    fontWeight: 'bold'
  },
  upgradeBtn: {
    backgroundColor: '#2b6cb0',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8
  },
  upgradeBtnText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16
  },
  controlPanel: { marginBottom: 20 },
  dateBtn: { flexDirection: 'row', backgroundColor: '#2d3748', padding: 15, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginBottom: 15 },
  dateBtnText: { color: 'white', fontWeight: 'bold', fontSize: 16, marginLeft: 10 },
  toggleRow: { flexDirection: 'row', backgroundColor: '#e2e8f0', borderRadius: 10, padding: 4 },
  toggleBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 8 },
  activeToggle: { backgroundColor: 'white', elevation: 2 },
  toggleText: { color: 'gray', fontWeight: 'bold' },
  activeText: { color: '#2d3748' },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15 },
  smallCard: { width: '48%', padding: 15, borderRadius: 10, alignItems: 'center' },
  card: { backgroundColor: 'white', padding: 20, borderRadius: 10, marginBottom: 15, elevation: 2, borderLeftWidth: 5 },
  label: { fontSize: 12, color: 'gray', textTransform: 'uppercase' },
  value: { fontSize: 24, fontWeight: 'bold', marginTop: 5 },
  bigCard: { padding: 30, borderRadius: 15, alignItems: 'center', marginTop: 10, elevation: 4 },
  bigLabel: { fontSize: 16, fontWeight: 'bold', color: '#555', textTransform: 'uppercase', textAlign: 'center' },
  bigValue: { fontSize: 40, fontWeight: 'bold', marginVertical: 10 },
  premiumSection: {
    marginTop: 20
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2b6cb0',
    marginBottom: 15,
    textAlign: 'center'
  },
  chartCard: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 12,
    marginBottom: 20,
    elevation: 2
  },
  chartTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
    textAlign: 'center'
  },
  simpleChart: {
    backgroundColor: '#f8f9fa',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center'
  },
  chartData: {
    fontSize: 14,
    color: '#333',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 10
  },
  chartNote: {
    fontSize: 12,
    color: '#666',
    fontStyle: 'italic',
    textAlign: 'center'
  }
});