// utils/api.js

export const fetchUsers = async () => {
  try {
    const response = await fetch('https://jsonplaceholder.typicode.com/users');
    
    // Check if the network request failed (e.g. 404 error)
    if (!response.ok) {
      throw new Error('Network response was not ok');
    }

    const json = await response.json();
    return json; // <--- WE RETURN THE DATA
  } catch (error) {
    console.error("API Error:", error);
    throw error; // Throw it back so the component knows it failed
  }
};