import React, { useState, useMemo, createContext, useContext, useEffect, useCallback } from 'react';
import { Appearance, StatusBar, StyleSheet, View, Text } from 'react-native';
import LoginScreen from './screens/LoginScreen';
import MainApp from './screens/MainApp';
import { User, Home } from './types';
import { auth, db } from './services/firebase';
import Icon from './components/Icon';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from './constants/Colors';

// --- Contexts ---
type Theme = 'light' | 'dark';

interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
  colors: typeof Colors.light,
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used within a ThemeProvider");
  return context;
};

interface AuthContextType {
  user: User | null;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider");
  return context;
};

const Stack = createNativeStackNavigator();

const LoadingScreen = () => {
    const { colors } = useTheme();
    return (
        <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
            <Icon name="home" className="w-16 h-16 text-primary-500" color={Colors.light.primary} width={64} height={64} />
            <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Loading Aura Home...</Text>
        </View>
    );
};


// --- App Component ---
const App: React.FC = () => {
  const [theme, setTheme] = useState<Theme>('light');
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load theme from storage on initial load
  useEffect(() => {
    const loadTheme = async () => {
      const storedTheme = await AsyncStorage.getItem('theme') as Theme | null;
      const systemColorScheme = Appearance.getColorScheme();
      // FIX: Ensure systemTheme is strictly 'light' or 'dark' to match the Theme type.
      // `Appearance.getColorScheme()` can return values other than 'light' or 'dark' on some platforms.
      const systemTheme: Theme = systemColorScheme === 'dark' ? 'dark' : 'light';
      setTheme(storedTheme || systemTheme);
    };
    loadTheme();
  }, []);
  
  // Persist theme changes
  const toggleTheme = useCallback(() => {
    setTheme(prevTheme => {
      const newTheme = prevTheme === 'light' ? 'dark' : 'light';
      AsyncStorage.setItem('theme', newTheme);
      return newTheme;
    });
  }, []);

  // Listen for Firebase auth changes
  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (firebaseUser) => {
      if (firebaseUser) {
        const userDocRef = db.collection("users").doc(firebaseUser.uid);
        const userDocSnap = await userDocRef.get();
        if (userDocSnap.exists) {
          setUser(userDocSnap.data() as User);
        } else {
          // Create new user
          const newUser: User = {
            uid: firebaseUser.uid,
            name: firebaseUser.displayName || "Anonymous User",
            email: firebaseUser.email || "",
          };
          await userDocRef.set(newUser);
          
          // Seed initial data for the new user
          const defaultHome: Home = { 
              id: 'home1', 
              name: 'My Modern Apartment', 
              rooms: [
                { id: 'room1', name: 'Living Room', devices: [
                    { id: 'fan-living-ceiling', name: 'Ceiling Fan', type: 'fan', isOn: false }, 
                    { id: 'light-living-main', name: 'Main Lights', type: 'light', isOn: true }
                ]},
                { id: 'room2', name: 'Kitchen', devices: [
                    { id: 'light-kitchen-counter', name: 'Counter LEDs', type: 'light', isOn: true }
                ]}
              ]
          };
          await userDocRef.collection("homes").doc(defaultHome.id).set(defaultHome);
          
          setUser(newUser);
        }
      } else {
        setUser(null);
      }
      setIsLoading(false);
    });
    return () => unsubscribe();
  }, []);


  const handleLogout = () => {
    auth.signOut().catch(error => {
        console.error("Error signing out: ", error);
    });
  };

  const authContextValue = useMemo(() => ({ user, logout: handleLogout }), [user]);
  
  const themeColors = theme === 'dark' ? Colors.dark : Colors.light;

  const navTheme = useMemo(() => ({
      dark: theme === 'dark',
      colors: {
        ...(theme === 'dark' ? DarkTheme.colors : DefaultTheme.colors),
        background: themeColors.background,
        card: themeColors.card,
        text: themeColors.text,
        primary: themeColors.primary,
        border: themeColors.border,
      },
    }),
    [theme, themeColors],
  );

  return (
    <AuthContext.Provider value={authContextValue}>
      <ThemeContext.Provider value={{ theme, toggleTheme, colors: themeColors }}>
         <SafeAreaProvider>
            <StatusBar barStyle={theme === 'dark' ? 'light-content' : 'dark-content'} backgroundColor={themeColors.background} />
                <NavigationContainer theme={navTheme}>
                    <Stack.Navigator screenOptions={{ headerShown: false }}>
                        {isLoading ? (
                            <Stack.Screen name="Loading" component={LoadingScreen} />
                        ) : user ? (
                            <Stack.Screen name="MainApp" component={MainApp} />
                        ) : (
                            <Stack.Screen name="Login" component={LoginScreen} />
                        )}
                    </Stack.Navigator>
                </NavigationContainer>
         </SafeAreaProvider>
      </ThemeContext.Provider>
    </AuthContext.Provider>
  );
};

const styles = StyleSheet.create({
    loadingContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    loadingText: {
        marginTop: 16,
        fontSize: 16,
    }
});

export default App;
