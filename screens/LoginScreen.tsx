// You will need to install expo-auth-session and expo-web-browser
// `npx expo install expo-auth-session expo-web-browser expo-crypto`
import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, KeyboardAvoidingView, Platform } from 'react-native';
import firebase from 'firebase/compat/app';
import 'firebase/compat/auth';
import Icon from '../components/Icon';
import { auth, db } from '../services/firebase';
import { useTheme } from '../App';
import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';

WebBrowser.maybeCompleteAuthSession();

// IMPORTANT: Replace with your own client IDs from Google Cloud Console
const GOOGLE_CONFIG = {
    clientId: 'YOUR_EXPO_CLIENT_ID_HERE',
    iosClientId: 'YOUR_IOS_CLIENT_ID_HERE',
    androidClientId: 'YOUR_ANDROID_CLIENT_ID_HERE',
};

const LoginScreen: React.FC = () => {
  const { colors } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSigningUp, setIsSigningUp] = useState(false);
  const [name, setName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isGoogleConfigured = GOOGLE_CONFIG.clientId !== 'YOUR_EXPO_CLIENT_ID_HERE';

  const [request, response, promptAsync] = Google.useIdTokenAuthRequest(GOOGLE_CONFIG);

  useEffect(() => {
    if (response?.type === 'success') {
      setIsLoading(true);
      const { id_token } = response.params;
      const credential = firebase.auth.GoogleAuthProvider.credential(id_token);
      auth.signInWithCredential(credential).catch(e => {
          setError(e.message.replace('Firebase: ', ''));
          setIsLoading(false);
      });
      // onAuthStateChanged in App.tsx will handle the rest
    } else if (response?.type === 'error') {
        setError(response.error?.message || "Google Sign-In failed.");
    }
  }, [response]);
  
  const handleAuthAction = async () => {
    setIsLoading(true);
    setError(null);
    try {
      if (isSigningUp) {
        if (!name.trim()) throw new Error("Please enter your full name.");
        const userCredential = await auth.createUserWithEmailAndPassword(email, password);
        const user = userCredential.user;
        if (!user) throw new Error("Could not create user.");
        // The user document and initial home data will be created by the onAuthStateChanged listener in App.tsx
        // This ensures it happens for all sign-up methods.
      } else {
        await auth.signInWithEmailAndPassword(email, password);
      }
    } catch (e: any) {
      setError(e.message.replace('Firebase: ', ''));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView 
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={[styles.container, { backgroundColor: colors.background }]}
    >
      <View style={styles.innerContainer}>
        <Text style={[styles.title, { color: colors.primary }]}>Aura Home</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Your Home, Your Rules.</Text>
      </View>
      <View style={styles.formContainer}>
        {isSigningUp && (
          <TextInput
            placeholder="Full Name"
            value={name}
            onChangeText={setName}
            placeholderTextColor={colors.textSecondary}
            style={[styles.input, { backgroundColor: colors.card, color: colors.text, borderColor: colors.border }]}
          />
        )}
        <TextInput
          placeholder="Email Address"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          placeholderTextColor={colors.textSecondary}
          style={[styles.input, { backgroundColor: colors.card, color: colors.text, borderColor: colors.border }]}
        />
        <TextInput
          placeholder="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          placeholderTextColor={colors.textSecondary}
          style={[styles.input, { backgroundColor: colors.card, color: colors.text, borderColor: colors.border }]}
        />

        {error && <Text style={styles.errorText}>{error}</Text>}

        <TouchableOpacity onPress={handleAuthAction} disabled={isLoading} style={[styles.button, { backgroundColor: colors.primary }]}>
          {isLoading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonText}>{isSigningUp ? 'Create Account' : 'Login'}</Text>}
        </TouchableOpacity>

        <View style={styles.dividerContainer}>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <Text style={[styles.dividerText, { color: colors.textSecondary }]}>OR</Text>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
        </View>

        <TouchableOpacity 
            onPress={() => promptAsync()} 
            disabled={isLoading || !request || !isGoogleConfigured} 
            style={[
                styles.googleButton, 
                { backgroundColor: colors.card, borderColor: colors.border },
                !isGoogleConfigured && { opacity: 0.5 }
            ]}
        >
          <Icon name="google-g" width={20} height={20} />
          <Text style={[styles.googleButtonText, { color: colors.text }]}>Sign in with Google</Text>
        </TouchableOpacity>
        {!isGoogleConfigured && <Text style={styles.warningText}>Google Sign-In is not configured.</Text>}

        <View style={styles.toggleContainer}>
          <Text style={{ color: colors.textSecondary }}>
            {isSigningUp ? 'Already have an account?' : "Don't have an account?"}
          </Text>
          <TouchableOpacity onPress={() => { setIsSigningUp(!isSigningUp); setError(null); }}>
            <Text style={[styles.toggleText, { color: colors.primary }]}>
              {isSigningUp ? ' Log In' : ' Sign Up'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 24 },
  innerContainer: { alignItems: 'center', marginBottom: 40 },
  formContainer: { width: '100%' },
  title: { fontSize: 40, fontWeight: 'bold' },
  subtitle: { fontSize: 16, marginTop: 8 },
  input: { width: '100%', height: 50, borderWidth: 1, borderRadius: 8, paddingHorizontal: 16, marginBottom: 16 },
  button: { width: '100%', height: 50, borderRadius: 8, alignItems: 'center', justifyContent: 'center', },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' },
  errorText: { color: '#ef4444', textAlign: 'center', marginBottom: 12 },
  warningText: { color: '#f59e0b', textAlign: 'center', marginTop: 8, fontSize: 12 },
  dividerContainer: { flexDirection: 'row', alignItems: 'center', marginVertical: 24 },
  divider: { flex: 1, height: 1, },
  dividerText: { marginHorizontal: 16, fontSize: 12 },
  googleButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', width: '100%', height: 50, borderWidth: 1, borderRadius: 8 },
  googleButtonText: { marginLeft: 12, fontSize: 16, fontWeight: '600' },
  toggleContainer: { flexDirection: 'row', justifyContent: 'center', marginTop: 24 },
  toggleText: { fontWeight: 'bold', fontSize: 14 }
});

export default LoginScreen;
