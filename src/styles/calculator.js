import { StyleSheet } from "react-native";

export default StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#fff',
    justifyContent: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 30,
    color: '#333',
  },

  imageWrapper: {
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 25,
  },

  image: {
    alignSelf: "center",
    width: 120,
    height: 120,
    borderRadius: 60,
    marginBottom: 20,
    borderWidth: 2,
    borderColor: "#007bff",
  },

  titleSecondary: {
    fontSize: 30,
    fontWeight: "bold",
    color: "#222",
    textAlign: "center",
    marginBottom: 8,
  },

  subtitle: {
    fontSize: 16,
    color: "#555",
    textAlign: "center",
    marginBottom: 25,
  },
  buttonRow: {
    flexDirection: 'row', // <--- This makes them sit side-by-side
    marginTop: 20,
    alignItems: 'center',
  },
  // Update your existing button style to remove 'marginTop' since the row handles it


  button: {
    backgroundColor: '#007bff', // Blue color
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    // marginTop: 20,
  },
  buttonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  resultBox: {
    marginTop: 30,
    padding: 20,
    backgroundColor: '#e6fffa', // Light green background
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#38b2ac', // Darker green border
  },
  resultLabel: {
    fontSize: 16,
    color: '#555',
  },
  resultValue: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#2c7a7b', // Dark Green text
    marginTop: 5,
  },

  buttonTextSecondary: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },

  // ⭐ Beautiful Body Text
  text: {
    fontSize: 18,
    backgroundColor: "#e3f2fd",
    padding: 12,
    borderRadius: 8,
    marginVertical: 8,
    color: "#0a2540",
  },

  profileBox: {
    height: 110,
    width: 110,
    borderRadius: 55,
    alignSelf: "center",
    marginBottom: 20,
    backgroundColor: "#d0e2ff",
  },
label: {
    fontSize: 16,
    marginBottom: 5,
    marginTop: 10,
    fontWeight: '600',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 15,
    borderRadius: 10,
    fontSize: 18,
    backgroundColor: '#f9f9f9',
  },

  // ⭐ Added: Hire Me Button
  hireButton: {
    backgroundColor: "black",
    paddingVertical: 12,
    paddingHorizontal: 25,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 25,
  },

  hireButtonText: {
    color: "white",
    fontSize: 18,
    fontWeight: "bold",
  },
  message: {
  marginTop: 20,
  color: '#007bff',
  fontSize: 16,
  textAlign: 'center',
  fontWeight: '600',
},
historyItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    backgroundColor: 'white',
  },
  historyText: {
    fontSize: 16,
    color: '#555',
  },
  historyAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'green',
  },
  dashboardCard: {
    backgroundColor: '#2d3748', // Dark Blue/Grey
    padding: 20,
    borderRadius: 15,
    alignItems: 'center',
    marginBottom: 20,
    elevation: 5, // Shadow for Android
    shadowColor: '#000', // Shadow for iOS
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
  },
  dashboardLabel: {
    color: '#a0aec0',
    fontSize: 14,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  dashboardValue: {
    color: '#fff',
    fontSize: 36,
    fontWeight: 'bold',
    marginTop: 5,
  },
});
