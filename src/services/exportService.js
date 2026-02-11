import AsyncStorage from '@react-native-async-storage/async-storage';

class ExportService {
  async exportToPDF(data, type = 'products') {
    // Simple text-based export for now
    let content = '';

    if (type === 'products') {
      content = this.generateProductsText(data);
    } else if (type === 'sales') {
      content = this.generateSalesText(data);
    } else if (type === 'financial') {
      content = this.generateFinancialText(data);
    }

    // In a real app, you'd use a PDF library or share functionality
    // For now, just return the content
    return content;
  }

  generateProductsText(products) {
    let text = 'PRODUCTS INVENTORY REPORT\n';
    text += '=' .repeat(50) + '\n\n';

    products.forEach(product => {
      text += `Name: ${product.name || 'N/A'}\n`;
      text += `Category: ${product.category || 'N/A'}\n`;
      text += `Stock: ${product.stock || 0}\n`;
      text += `Selling Price: ₦${(product.sellingPrice || 0).toLocaleString()}\n`;
      text += `Cost Price: ₦${(product.costPrice || 0).toLocaleString()}\n`;
      text += `Barcode: ${product.barcode || 'N/A'}\n`;
      text += '-'.repeat(30) + '\n\n';
    });

    text += `Generated on: ${new Date().toLocaleDateString()}\n`;
    return text;
  }

  generateSalesText(sales) {
    let text = 'SALES REPORT\n';
    text += '=' .repeat(50) + '\n\n';

    const totalRevenue = sales.reduce((sum, sale) => sum + (sale.amount || 0), 0);
    const totalProfit = sales.reduce((sum, sale) => sum + (sale.profit || 0), 0);

    text += `Total Revenue: ₦${totalRevenue.toLocaleString()}\n`;
    text += `Total Profit: ₦${totalProfit.toLocaleString()}\n`;
    text += `Total Transactions: ${sales.length}\n\n`;

    sales.forEach(sale => {
      text += `Date: ${sale.date || 'N/A'}\n`;
      text += `Customer: ${sale.customerName || 'Walk-in Customer'}\n`;
      text += `Amount: ₦${(sale.amount || 0).toLocaleString()}\n`;
      text += `Profit: ₦${(sale.profit || 0).toLocaleString()}\n`;
      text += `Payment: ${sale.paymentMethod || 'Cash'}\n`;
      if (sale.items) {
        text += `Items: ${sale.items.map(item => `${item.name} (${item.qty})`).join(', ')}\n`;
      }
      text += '-'.repeat(30) + '\n\n';
    });

    text += `Generated on: ${new Date().toLocaleDateString()}\n`;
    return text;
  }

  generateFinancialText(data) {
    const { revenue, expenses, profit, period } = data;

    let text = 'FINANCIAL REPORT\n';
    text += '=' .repeat(50) + '\n\n';
    text += `Period: ${period}\n\n`;
    text += `Total Revenue: ₦${revenue.toLocaleString()}\n`;
    text += `Total Expenses: ₦${expenses.toLocaleString()}\n`;
    text += `Net Profit: ₦${profit.toLocaleString()}\n\n`;
    text += `Generated on: ${new Date().toLocaleDateString()}\n`;

    return text;
  }

  async exportToCSV(data, type = 'products') {
    let csvContent = '';

    if (type === 'products') {
      csvContent = this.generateProductsCSV(data);
    } else if (type === 'sales') {
      csvContent = this.generateSalesCSV(data);
    }

    return csvContent;
  }

  generateProductsCSV(products) {
    const headers = ['Name', 'Category', 'Stock', 'Selling Price', 'Cost Price', 'Barcode'];
    const rows = products.map(product => [
      product.name || 'N/A',
      product.category || 'N/A',
      product.stock || 0,
      product.sellingPrice || 0,
      product.costPrice || 0,
      product.barcode || 'N/A'
    ]);

    return [headers, ...rows].map(row => row.join(',')).join('\n');
  }

  generateSalesCSV(sales) {
    const headers = ['Date', 'Customer', 'Amount', 'Profit', 'Payment Method', 'Items'];
    const rows = sales.map(sale => [
      sale.date || 'N/A',
      sale.customerName || 'Walk-in Customer',
      sale.amount || 0,
      sale.profit || 0,
      sale.paymentMethod || 'Cash',
      sale.items ? sale.items.map(item => `${item.name}(${item.qty})`).join('; ') : 'N/A'
    ]);

    return [headers, ...rows].map(row => row.join(',')).join('\n');
  }
}

export default new ExportService();