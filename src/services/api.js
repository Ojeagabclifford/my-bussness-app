/**
 * Central API service for all REST calls
 * Configure your base URL and endpoints here
 */

const BASE_URL = 'http://your-api-url.com/api'; // Change this to your API URL

const API = {
  // Products endpoints
  products: {
    getAll: async () => {
      try {
        const response = await fetch(`${BASE_URL}/products`);
        return await response.json();
      } catch (error) {
        console.error('Error fetching products:', error);
        throw error;
      }
    },
    getById: async (id) => {
      try {
        const response = await fetch(`${BASE_URL}/products/${id}`);
        return await response.json();
      } catch (error) {
        console.error('Error fetching product:', error);
        throw error;
      }
    },
    create: async (productData) => {
      try {
        const response = await fetch(`${BASE_URL}/products`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(productData),
        });
        return await response.json();
      } catch (error) {
        console.error('Error creating product:', error);
        throw error;
      }
    },
    update: async (id, productData) => {
      try {
        const response = await fetch(`${BASE_URL}/products/${id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(productData),
        });
        return await response.json();
      } catch (error) {
        console.error('Error updating product:', error);
        throw error;
      }
    },
    delete: async (id) => {
      try {
        const response = await fetch(`${BASE_URL}/products/${id}`, {
          method: 'DELETE',
        });
        return await response.json();
      } catch (error) {
        console.error('Error deleting product:', error);
        throw error;
      }
    },
  },

  // Categories endpoints
  categories: {
    getAll: async () => {
      try {
        const response = await fetch(`${BASE_URL}/categories`);
        return await response.json();
      } catch (error) {
        console.error('Error fetching categories:', error);
        throw error;
      }
    },
    create: async (categoryData) => {
      try {
        const response = await fetch(`${BASE_URL}/categories`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(categoryData),
        });
        return await response.json();
      } catch (error) {
        console.error('Error creating category:', error);
        throw error;
      }
    },
  },

  // Inventory endpoints
  inventory: {
    getAll: async () => {
      try {
        const response = await fetch(`${BASE_URL}/inventory`);
        return await response.json();
      } catch (error) {
        console.error('Error fetching inventory:', error);
        throw error;
      }
    },
    update: async (productId, quantity) => {
      try {
        const response = await fetch(`${BASE_URL}/inventory/${productId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ quantity }),
        });
        return await response.json();
      } catch (error) {
        console.error('Error updating inventory:', error);
        throw error;
      }
    },
  },

  // Analytics endpoints
  analytics: {
    getDashboard: async () => {
      try {
        const response = await fetch(`${BASE_URL}/analytics/dashboard`);
        return await response.json();
      } catch (error) {
        console.error('Error fetching analytics:', error);
        throw error;
      }
    },
  },
};

export default API;
