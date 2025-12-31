/**
 * App Structure Guide
 * 
 * /app - Expo Router navigation (file-based routing)
 *   ├── _layout.jsx - Root layout
 *   ├── index.jsx - Home screen
 *   └── /screens - Screen routes
 *       ├── _layout.jsx - Screens navigation layout
 *       ├── products.jsx
 *       ├── categories.jsx
 *       ├── inventory.jsx
 *       ├── dashboard.jsx
 *       ├── analytics.jsx
 *       ├── history.jsx
 *       ├── expenses.jsx
 *       └── settings.jsx
 *
 * /src - Source code organization
 *   ├── /components - Reusable components
 *   │   ├── LoadingSpinner.jsx
 *   │   └── ErrorMessage.jsx
 *   ├── /screens - Screen implementations (optional)
 *   ├── /services - API and external service calls
 *   │   └── api.js - Centralized REST API client
 *   ├── /hooks - Custom React hooks
 *   │   └── useFetch.js - Data fetching hook
 *   ├── /context - React Context for state management
 *   ├── /styles - Shared stylesheets
 *   │   └── homeStyles.js
 *   └── /types - TypeScript/JSDoc types
 *
 * How to use:
 * 1. Import components from src/components/
 * 2. Import screens from src/screens/ or use direct route navigation
 * 3. Use API service from src/services/api.js for all API calls
 * 4. Use useFetch hook for data fetching with loading/error handling
 * 5. Create context providers in src/context/ for global state
 */

export default {
  // This is a documentation file, no exports needed
};
