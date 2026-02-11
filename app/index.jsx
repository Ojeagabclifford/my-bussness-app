import React, { useState, useEffect } from 'react';
import { 
  View, Text, TextInput, TouchableOpacity, StyleSheet, 
  ActivityIndicator, Alert, ScrollView, KeyboardAvoidingView, Platform 
} from 'react-native';
import { useRouter } from 'expo-router';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  sendPasswordResetEmail, 
  onAuthStateChanged 
} from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore'; 
import { auth, db } from '../firebaseConfig'; 


export default function AuthScreen() {
  const router = useRouter();
  
  const [mode, setMode] = useState('login'); 

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [checkingUser, setCheckingUser] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        // Clear stale local caches on sign-in to avoid showing previous user's data
        (async () => {
          try {
            await AsyncStorage.multiRemove([
              'inventory',
              'sales_history',
              'custom_categories',
              'notes',
              'debtors',
              'creditors',
              'expense_categories',
              'business_profile'
            ]);
          } catch (e) {
            console.warn('Failed to clear local cache on sign-in', e);
          } finally {
            router.replace('/dashboard');
          }
        })();
      } else {
        // Clear local cached user data when no user is signed in to avoid leaking previous user info
        (async () => {
          try {
            await AsyncStorage.multiRemove([
              'inventory',
              'sales_history',
              'custom_categories',
              'notes',
              'debtors',
              'creditors',
              'expense_categories',
              'business_profile'
            ]);
          } catch (e) {
            console.warn('Failed to clear local cache on auth change', e);
          } finally {
            setCheckingUser(false);
          }
        })();
      }
    });
    return unsubscribe;
  }, []);

  // --- NEW: ERROR TRANSLATOR ---
  const getErrorMessage = (error) => {
    console.log("Firebase Error:", error.code); // Look at your terminal for this!
    
    switch (error.code) {
      case 'auth/invalid-credential':
        return "Incorrect Email or Password.";
      case 'auth/user-not-found':
        return "No account found with this email.";
      case 'auth/wrong-password':
        return "Incorrect Password.";
      case 'auth/email-already-in-use':
        return "This email is already registered.";
      case 'auth/invalid-email':
        return "The email address is invalid.";
      case 'auth/weak-password':
        return "Password must be at least 6 characters.";
      case 'auth/network-request-failed':
        return "Network error. Check your internet.";
      default:
        return error.message; // Fallback to raw error
    }
  };

  const handleLogin = async () => {
    setError('');
    if (!email || !password) {
      setError('Please enter email and password.');
      return;
    }
    if (email.length < 5 || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
      setEmail('');
      setPassword('');
    } catch (error) {
      setError(getErrorMessage(error));
      setLoading(false);
    }
  };

  const handleSignUp = async () => {
    setError('');
    if (!fullName || !email || !phone || !password || !confirmPassword) {
      setError('Please fill all fields.');
      return;
    }
    if (fullName.length < 2) {
      setError('Name must be at least 2 characters.');
      return;
    }
    if (email.length < 5 || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (phone.length < 10) {
      setError('Please enter a valid phone number.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      await setDoc(doc(db, "users", user.uid), {
        fullName: fullName,
        email: email,
        phone: phone,
        createdAt: new Date().toISOString(),
        role: 'admin'
      });

      Alert.alert("Success", "Account created! Welcome.");
      setFullName('');
      setEmail('');
      setPhone('');
      setPassword('');
      setConfirmPassword('');
    } catch (error) {
      setError(getErrorMessage(error));
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    setError('');
    if (!email) {
      setError('Please enter your email address.');
      return;
    }
    if (email.length < 5 || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    setLoading(true);
    try {
      await sendPasswordResetEmail(auth, email);
      Alert.alert("Email Sent", "Check your inbox for a password reset link.");
      setMode('login');
      setEmail('');
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  if (checkingUser) {
    return (
      <View style={[styles.container, {justifyContent:'center'}]}>
        <ActivityIndicator size="large" color="#2b6cb0" />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
      style={{flex:1}}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        
        <View style={styles.iconCircle}>
          <FontAwesome name={mode === 'signup' ? "user-plus" : "lock"} size={50} color="#2b6cb0" />
        </View>

        <Text style={styles.title}>
          {mode === 'login' && "Business Login"}
          {mode === 'signup' && "Create Account"}
          {mode === 'forgot' && "Reset Password"}
        </Text>

        {mode === 'signup' && (
          <>
            <View style={styles.inputContainer}>
              <FontAwesome name="user" size={20} color="gray" style={styles.inputIcon} />
              <TextInput style={styles.input} placeholder="Full Name" value={fullName} onChangeText={setFullName} />
            </View>

            <View style={styles.inputContainer}>
              <FontAwesome name="phone" size={20} color="gray" style={styles.inputIcon} />
              <TextInput style={styles.input} placeholder="Phone Number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
            </View>
          </>
        )}

        <View style={styles.inputContainer}>
          <FontAwesome name="envelope" size={18} color="gray" style={styles.inputIcon} />
          <TextInput 
            style={styles.input} 
            placeholder="Email Address" 
            value={email} 
            onChangeText={setEmail} 
            autoCapitalize="none" 
            keyboardType="email-address"
          />
        </View>

        {mode !== 'forgot' && (
          <View style={styles.inputContainer}>
            <FontAwesome name="lock" size={24} color="gray" style={styles.inputIcon} />
            <TextInput 
              style={styles.input} 
              placeholder="Password" 
              value={password} 
              onChangeText={setPassword} 
              secureTextEntry={!showPassword}
            />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={{ padding: 5 }}>
              <FontAwesome name={showPassword ? "eye" : "eye-slash"} size={18} color="gray" />
            </TouchableOpacity>
          </View>
        )}

        {mode === 'signup' && (
          <View style={styles.inputContainer}>
            <FontAwesome name="lock" size={24} color="gray" style={styles.inputIcon} />
            <TextInput 
              style={styles.input} 
              placeholder="Confirm Password" 
              value={confirmPassword} 
              onChangeText={setConfirmPassword} 
              secureTextEntry={!showConfirmPassword}
            />
            <TouchableOpacity onPress={() => setShowConfirmPassword(!showConfirmPassword)} style={{ padding: 5 }}>
              <FontAwesome name={showConfirmPassword ? "eye" : "eye-slash"} size={18} color="gray" />
            </TouchableOpacity>
          </View>
        )}

        {error ? (
          <View style={styles.errorBox}>
            <FontAwesome name="exclamation-circle" size={16} color="#d32f2f" style={{ marginRight: 10 }} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {loading ? (
          <ActivityIndicator size="large" color="#2b6cb0" style={{ marginTop: 20 }} />
        ) : (
          <View style={{width: '100%', marginTop: 10}}>
            
            <TouchableOpacity 
              style={styles.mainBtn} 
              onPress={
                mode === 'login' ? handleLogin : 
                mode === 'signup' ? handleSignUp : 
                handleForgotPassword
              }
            >
              <Text style={styles.btnText}>
                {mode === 'login' && "LOGIN"}
                {mode === 'signup' && "CREATE ACCOUNT"}
                {mode === 'forgot' && "SEND RESET LINK"}
              </Text>
            </TouchableOpacity>

            {mode === 'login' && (
              <>
                <TouchableOpacity onPress={() => setMode('forgot')} style={{alignSelf:'flex-end', marginTop: 15}}>
                  <Text style={{color:'#2b6cb0', fontWeight:'bold'}}>Forgot Password?</Text>
                </TouchableOpacity>

                <View style={styles.divider} />

                <TouchableOpacity onPress={() => setMode('signup')} style={styles.secondaryBtn}>
                  <Text style={styles.secondaryText}>Create New Account</Text>
                </TouchableOpacity>
              </>
            )}

            {(mode === 'signup' || mode === 'forgot') && (
              <TouchableOpacity onPress={() => setMode('login')} style={styles.secondaryBtn}>
                <Text style={styles.secondaryText}>Back to Login</Text>
              </TouchableOpacity>
            )}

          </View>
        )}

      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f7fa' },
  scrollContainer: { flexGrow: 1, justifyContent: 'center', padding: 30, alignItems: 'center' },
  iconCircle: { width: 90, height: 90, backgroundColor: '#e2e8f0', borderRadius: 45, justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
  title: { fontSize: 28, fontWeight: 'bold', color: '#2d3748', marginBottom: 30 },
  inputContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'white', borderRadius: 10, marginBottom: 15, paddingHorizontal: 15, elevation: 2, height: 50, width: '100%' },
  inputIcon: { marginRight: 15, width: 20, textAlign: 'center' },
  input: { flex: 1, fontSize: 16, color: '#333', height: '100%' },
  errorBox: { flexDirection: 'row', backgroundColor: '#ffebee', borderRadius: 8, padding: 12, marginBottom: 15, borderLeftWidth: 4, borderLeftColor: '#d32f2f', width: '100%', alignItems: 'center' },
  errorText: { color: '#d32f2f', fontWeight: '600', fontSize: 14, flex: 1 },
  mainBtn: { backgroundColor: '#2b6cb0', padding: 15, borderRadius: 10, alignItems: 'center', elevation: 3, width: '100%' },
  btnText: { color: 'white', fontWeight: 'bold', fontSize: 16, letterSpacing: 1 },
  secondaryBtn: { marginTop: 20, padding: 10, alignItems: 'center' },
  secondaryText: { color: '#4a5568', fontWeight: 'bold', fontSize: 16 },
  divider: { height: 1, backgroundColor: '#ccc', width: '100%', marginVertical: 20 }
});