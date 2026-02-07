// You need to install react-navigation:
// npx expo install @react-navigation/native @react-navigation/bottom-tabs react-native-screens react-native-safe-area-context
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, ActivityIndicator, Alert } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Icon from '../components/Icon';
import { useAuth, useTheme } from '../App';
import DeviceSwitch from '../components/DeviceSwitch';
import VoltageChart from '../components/VoltageChart';
import { askGeminiFaq } from '../services/geminiService';
import { Home, Room, VoltageDataPoint, Device } from '../types';
import { SafeAreaView } from 'react-native-safe-area-context';
import { rtdb, db } from '../services/firebase';
import firebase from 'firebase/compat/app';

// --- Mock Data ---
const dailyData: VoltageDataPoint[] = Array.from({length: 12}, (_, i) => ({ name: `${i*2}:00`, voltage: 220 + Math.random() * 5 - 2.5 }));
const weeklyData: VoltageDataPoint[] = [{ name: 'Mon', voltage: 221.3 }, { name: 'Tue', voltage: 219.8 }, { name: 'Wed', voltage: 222.1 }, { name: 'Thu', voltage: 220.5 }, { name: 'Fri', voltage: 219.4 }, { name: 'Sat', voltage: 223.0 }, { name: 'Sun', voltage: 222.5 }];
const monthlyData: VoltageDataPoint[] = [{ name: 'W1', voltage: 221.1 }, { name: 'W2', voltage: 220.4 }, { name: 'W3', voltage: 219.7 }, { name: 'W4', voltage: 222.3 }];

// --- Screen Components ---

const Header: React.FC<{title: string}> = ({ title }) => {
    const { colors } = useTheme();
    return <Text style={[styles.headerTitle, { color: colors.text }]}>{title}</Text>
}

function HomeScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const [homes, setHomes] = useState<Home[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedHome, setSelectedHome] = useState<Home | null>(null);
  const [isAddingRoom, setIsAddingRoom] = useState(false);
  const [newRoomName, setNewRoomName] = useState("");

  // Listen to Firestore for home data changes
  useEffect(() => {
    if (!user) return;
    
    const homesRef = db.collection('users').doc(user.uid).collection('homes');
    const unsubscribe = homesRef.onSnapshot(snapshot => {
        const homesData = snapshot.docs.map(doc => doc.data() as Home);
        setHomes(homesData);
        // If a home is selected, update its state from the new data
        if (selectedHome) {
            const updatedSelectedHome = homesData.find(h => h.id === selectedHome.id);
            setSelectedHome(updatedSelectedHome || null);
        }
        setIsLoading(false);
    }, error => {
        console.error("Error fetching homes from Firestore: ", error);
        Alert.alert("Error", "Could not load your home data.");
        setIsLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  // Listen to Realtime Database for device state changes
  useEffect(() => {
    const allDeviceIds = homes.flatMap(h => h.rooms.flatMap(r => r.devices.map(d => d.id)));
    if (allDeviceIds.length === 0) return;

    const deviceRefs: { ref: firebase.database.Reference; listener: (snapshot: firebase.database.DataSnapshot) => void; }[] = [];
    
    allDeviceIds.forEach(deviceId => {
        const deviceRef = rtdb.ref(`devices/${deviceId}/state`);
        const listener = (snapshot: firebase.database.DataSnapshot) => {
            const state = snapshot.val();
            if (state && typeof state.isOn === 'boolean') {
                setHomes(prevHomes =>
                    prevHomes.map(h => ({
                        ...h,
                        rooms: h.rooms.map(r => ({
                            ...r,
                            devices: r.devices.map(d =>
                                d.id === deviceId ? { ...d, isOn: state.isOn } : d
                            ),
                        })),
                    }))
                );
            }
        };
        deviceRef.on('value', listener);
        deviceRefs.push({ ref: deviceRef, listener });
    });

    // Cleanup: Detach all listeners when the component unmounts or homes change
    return () => {
        deviceRefs.forEach(({ ref, listener }) => ref.off('value', listener));
    };
  }, [homes]);


  const handleToggleDevice = (deviceId: string, currentIsOn: boolean) => {
    rtdb.ref(`devices/${deviceId}/state`).update({ isOn: !currentIsOn })
      .catch(error => {
        console.error("Firebase write failed: ", error);
        Alert.alert("Error", "Could not update the device state. Please check your connection.");
      });
  };
    
  const handleRemoveRoom = (homeId: string, roomId: string) => {
      Alert.alert("Delete Room", "Are you sure you want to delete this room?", [
          { text: "Cancel", style: "cancel" },
          // FIX: The onPress handler for Alert.alert cannot be an async function directly.
          // Wrapped the async logic in a standard function that calls an async IIFE to allow 'await'.
          { text: "Delete", style: "destructive", onPress: () => {
              (async () => {
                if (!user) return;
                const homeRef = db.collection('users').doc(user.uid).collection('homes').doc(homeId);
                const doc = await homeRef.get();
                if (!doc.exists) return;
                const currentHome = doc.data() as Home;
                const updatedRooms = currentHome.rooms.filter(r => r.id !== roomId);
                await homeRef.update({ rooms: updatedRooms });
              })();
          }}
      ])
  };

  const handleAddRoom = async (homeId: string) => {
    if (newRoomName.trim() && user) {
        const newRoom: Room = { id: `room-${Date.now()}`, name: newRoomName.trim(), devices: [] };
        const homeRef = db.collection('users').doc(user.uid).collection('homes').doc(homeId);
        await homeRef.update({
            rooms: firebase.firestore.FieldValue.arrayUnion(newRoom)
        });
        setNewRoomName("");
        setIsAddingRoom(false);
    }
  };
  
  if (isLoading) {
    return (
        <SafeAreaView style={[styles.screenContainer, { backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center'}]}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={{ color: colors.textSecondary, marginTop: 16 }}>Loading your homes...</Text>
        </SafeAreaView>
    );
  }
  
  if (selectedHome) {
    const currentHomeState = homes.find(h => h.id === selectedHome.id) || selectedHome;
    return (
      <SafeAreaView style={[styles.screenContainer, { backgroundColor: colors.background }]}>
        <ScrollView contentContainerStyle={styles.contentContainer}>
          <TouchableOpacity onPress={() => setSelectedHome(null)} style={styles.backButton}>
            <Icon name="chevron-left" color={colors.textSecondary} />
            <Text style={[styles.backButtonText, {color: colors.textSecondary}]}>All Homes</Text>
          </TouchableOpacity>
          <Header title={currentHomeState.name} />
          {currentHomeState.rooms.map(room => (
            <View key={room.id} style={[styles.card, {backgroundColor: colors.card}]}>
              <View style={styles.cardHeader}>
                <Text style={[styles.cardTitle, {color: colors.text}]}>{room.name}</Text>
                <TouchableOpacity onPress={() => handleRemoveRoom(currentHomeState.id, room.id)}><Icon name="trash" color="#ef4444" width={20} height={20}/></TouchableOpacity>
              </View>
              {room.devices.length > 0 ? room.devices.map(device => (
                <View key={device.id} style={styles.deviceRow}>
                  <View style={{flexDirection: 'row', alignItems: 'center'}}>
                    <Icon name={device.type === 'light' ? 'lightbulb' : 'fan'} color={colors.textSecondary} />
                    <Text style={[styles.deviceName, {color: colors.text}]}>{device.name}</Text>
                  </View>
                  <DeviceSwitch isOn={device.isOn} onToggle={() => handleToggleDevice(device.id, device.isOn)} />
                </View>
              )) : <Text style={{color: colors.textSecondary}}>No devices in this room.</Text>}
            </View>
          ))}
          {isAddingRoom ? (
             <View style={[styles.card, {backgroundColor: colors.card}]}>
                 <TextInput autoFocus value={newRoomName} onChangeText={setNewRoomName} placeholder="Enter new room name" placeholderTextColor={colors.textSecondary} style={[styles.input, {backgroundColor: colors.background, color: colors.text, borderColor: colors.border}]} />
                 <View style={{flexDirection: 'row', gap: 8, marginTop: 8}}>
                     <TouchableOpacity onPress={() => handleAddRoom(currentHomeState.id)} style={[styles.modalButton, {backgroundColor: colors.primary}]}><Text style={{color: 'white', fontWeight: 'bold'}}>Save</Text></TouchableOpacity>
                     <TouchableOpacity onPress={() => setIsAddingRoom(false)} style={[styles.modalButton, {backgroundColor: colors.border}]}><Text style={{color: colors.text, fontWeight: 'bold'}}>Cancel</Text></TouchableOpacity>
                 </View>
             </View>
          ) : (
            <TouchableOpacity onPress={() => setIsAddingRoom(true)} style={[styles.addButtonDashed, {borderColor: colors.border}]}>
                <Icon name="plus" color={colors.textSecondary} />
                <Text style={{color: colors.textSecondary, marginLeft: 8}}>Add Room</Text>
            </TouchableOpacity>
          )}
        </ScrollView>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={[styles.screenContainer, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.contentContainer}>
        <Header title="My Homes" />
        {homes.length > 0 ? homes.map(home => (
          <TouchableOpacity key={home.id} onPress={() => setSelectedHome(home)} style={[styles.card, {backgroundColor: colors.card}]}>
            <View style={styles.cardHeader}>
              <View>
                <Text style={[styles.cardTitle, {color: colors.text}]}>{home.name}</Text>
                <Text style={{color: colors.textSecondary}}>{home.rooms.length} rooms, {home.rooms.reduce((acc, room) => acc + room.devices.length, 0)} devices</Text>
              </View>
              <Icon name="chevron-right" color={colors.textSecondary} />
            </View>
          </TouchableOpacity>
        )) : (
            <View style={[styles.card, {backgroundColor: colors.card, alignItems: 'center'}]}>
                <Text style={[styles.cardTitle, {color: colors.text}]}>Welcome to Aura Home</Text>
                <Text style={{color: colors.textSecondary, textAlign: 'center', marginTop: 8}}>You don't have any homes yet. Add one to get started!</Text>
            </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function GraphsScreen() {
    const { colors } = useTheme();
    const [timeRange, setTimeRange] = useState<'Daily' | 'Weekly' | 'Monthly'>('Daily');
    const dataMap = { 'Daily': dailyData, 'Weekly': weeklyData, 'Monthly': monthlyData };
    
    return (
        <SafeAreaView style={[styles.screenContainer, { backgroundColor: colors.background }]}>
            <ScrollView contentContainerStyle={styles.contentContainer}>
                <Header title="Voltage Monitor" />
                <View style={[styles.card, {backgroundColor: colors.card, flexDirection: 'row', padding: 8}]}>
                    {(['Daily', 'Weekly', 'Monthly'] as const).map(range => (
                        <TouchableOpacity key={range} onPress={() => setTimeRange(range)} style={[styles.segmentButton, timeRange === range && [styles.segmentButtonActive, {backgroundColor: colors.background}]]}>
                            <Text style={{color: timeRange === range ? colors.primary : colors.textSecondary, fontWeight: '600'}}>{range}</Text>
                        </TouchableOpacity>
                    ))}
                </View>
                <View style={[styles.card, {backgroundColor: colors.card}]}>
                     <VoltageChart data={dataMap[timeRange]} />
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

function AddDeviceScreen() {
    const { colors } = useTheme();
    const [ssid, setSsid] = useState('');
    const [password, setPassword] = useState('');
    const [message, setMessage] = useState('');
    const [isConnecting, setIsConnecting] = useState(false);

    const handleAdd = () => {
        if (!ssid) { setMessage('SSID cannot be empty.'); return; }
        setIsConnecting(true);
        setMessage(`Connecting to ${ssid}...`);
        setTimeout(() => {
            setMessage('Device added successfully!');
            setSsid(''); setPassword(''); setIsConnecting(false);
            setTimeout(() => setMessage(''), 3000);
        }, 2000);
    };
    
    return (
         <SafeAreaView style={[styles.screenContainer, { backgroundColor: colors.background }]}>
            <ScrollView contentContainerStyle={styles.contentContainer}>
                <Header title="Add New Device"/>
                <TouchableOpacity style={[styles.button, {backgroundColor: colors.primary}]}>
                    <Text style={styles.buttonText}>Scan for ESP8266 Modules</Text>
                </TouchableOpacity>

                <View style={styles.dividerContainer}><View style={[styles.divider, {backgroundColor: colors.border}]}/><Text style={[styles.dividerText, {color: colors.textSecondary}]}>OR CONNECT MANUALLY</Text><View style={[styles.divider, {backgroundColor: colors.border}]}/></View>

                <TextInput placeholder="Device SSID (e.g., ESP-Smart-Light)" value={ssid} onChangeText={setSsid} placeholderTextColor={colors.textSecondary} style={[styles.input, {backgroundColor: colors.card, color: colors.text, borderColor: colors.border}]} />
                <TextInput placeholder="Wi-Fi Password" value={password} onChangeText={setPassword} secureTextEntry placeholderTextColor={colors.textSecondary} style={[styles.input, {backgroundColor: colors.card, color: colors.text, borderColor: colors.border}]} />

                <TouchableOpacity onPress={handleAdd} disabled={isConnecting} style={[styles.button, {backgroundColor: colors.text, marginTop: 8 }]}>
                   {isConnecting ? <ActivityIndicator color={colors.background}/> : <Text style={[styles.buttonText, {color: colors.background}]}>Connect Device</Text>}
                </TouchableOpacity>
                {message && <Text style={{color: 'green', textAlign: 'center', marginTop: 16}}>{message}</Text>}
            </ScrollView>
        </SafeAreaView>
    );
}

function ProfileScreen() {
    const { user, logout } = useAuth();
    const { theme, toggleTheme, colors } = useTheme();
    const [faqQuestion, setFaqQuestion] = useState('');
    const [faqAnswer, setFaqAnswer] = useState('');
    const [isThinking, setIsThinking] = useState(false);

    const handleFaqSubmit = async () => {
        if (!faqQuestion.trim()) return;
        setIsThinking(true);
        setFaqAnswer('');
        try {
            const answer = await askGeminiFaq(faqQuestion);
            // Add a trim() to ensure we don't display just whitespace
            if (answer && answer.trim()) {
                setFaqAnswer(answer);
            } else {
                // Provide a user-friendly message if the API returns an empty or whitespace response
                setFaqAnswer("I'm sorry, I couldn't find an answer for that. Please try rephrasing your question.");
            }
        } catch (error) {
            // This will catch any unexpected errors during the API call or processing
            console.error("Error submitting FAQ question:", error);
            setFaqAnswer("Sorry, I encountered an error while trying to get an answer. Please try again later.");
        } finally {
            // Ensure the 'thinking' state is always turned off
            setIsThinking(false);
        }
    };
    
    const ProfileItem: React.FC<{icon: string, label: string, action?: () => void, hasArrow?: boolean}> = ({icon, label, action, hasArrow=true}) => (
        <TouchableOpacity onPress={action} style={[styles.profileItem, {backgroundColor: colors.card}]}>
            <Icon name={icon} color={colors.primary}/>
            <Text style={[styles.profileItemText, {color: colors.text}]}>{label}</Text>
            {hasArrow && <Icon name="chevron-right" color={colors.textSecondary}/>}
        </TouchableOpacity>
    );
    
    return (
        <SafeAreaView style={[styles.screenContainer, { backgroundColor: colors.background }]}>
            <ScrollView contentContainerStyle={styles.contentContainer}>
                <View style={styles.profileHeader}>
                    <View style={[styles.avatar, {backgroundColor: colors.primary}]}><Text style={styles.avatarText}>{user?.name.charAt(0)}</Text></View>
                    <View>
                        <Text style={[styles.profileName, {color: colors.text}]}>{user?.name}</Text>
                        <Text style={{color: colors.textSecondary}}>{user?.email}</Text>
                    </View>
                </View>
                
                <View style={[styles.profileItem, {backgroundColor: colors.card}]}>
                    <Icon name={theme === 'dark' ? 'moon' : 'sun'} color={colors.primary}/>
                    <Text style={[styles.profileItemText, {color: colors.text}]}>Dark Mode</Text>
                    <DeviceSwitch isOn={theme === 'dark'} onToggle={toggleTheme} />
                </View>
                <ProfileItem icon="user" label="About" action={() => Alert.alert("About Aura Home", "Version 1.1.0\nA modern smart home solution.")}/>

                <View style={[styles.card, {backgroundColor: colors.card}]}>
                    <Text style={{fontWeight: '600', color: colors.text, marginBottom: 4}}>Help & FAQ <Text style={{color: colors.primary}}>(AI Powered)</Text></Text>
                    <Text style={{color: colors.textSecondary, fontSize: 12, marginBottom: 12}}>Ask about adding a device, room, or checking voltage.</Text>
                    <View style={{flexDirection: 'row', gap: 8}}>
                        <TextInput value={faqQuestion} onChangeText={setFaqQuestion} placeholder="Ask a question..." placeholderTextColor={colors.textSecondary} style={[styles.input, {flex: 1, height: 40, marginBottom: 0, fontSize: 14, backgroundColor: colors.background}]}/>
                        <TouchableOpacity onPress={handleFaqSubmit} disabled={isThinking} style={[styles.sendButton, {backgroundColor: colors.primary}]} >
                            {isThinking ? <ActivityIndicator color="white" size="small"/> : <Icon name="send" color="white" width={20} height={20}/>}
                        </TouchableOpacity>
                    </View>
                    {isThinking && !faqAnswer && <Text style={{color: colors.textSecondary, marginTop: 12}}>Aura AI is thinking...</Text>}
                    {faqAnswer && <Text style={[styles.faqAnswer, {backgroundColor: colors.background, color: colors.text}]}>{faqAnswer}</Text>}
                </View>

                <ProfileItem icon="logout" label="Logout" action={logout} hasArrow={false}/>
                <Text style={styles.versionText}>App Version 1.1.0</Text>
            </ScrollView>
        </SafeAreaView>
    );
}

// --- Main App Component with Bottom Tab Navigator ---
const Tab = createBottomTabNavigator();

const MainApp: React.FC = () => {
  const { colors, theme } = useTheme();

  return (
    <Tab.Navigator
        screenOptions={({ route }) => ({
            headerShown: false,
            tabBarIcon: ({ focused, color, size }) => {
                let iconName = 'home';
                if (route.name === 'Home') iconName = 'home';
                else if (route.name === 'Graphs') iconName = 'chart';
                else if (route.name === 'Add Device') iconName = 'plus-circle';
                else if (route.name === 'Profile') iconName = 'user';
                return <Icon name={iconName} color={color} width={size} height={size} />;
            },
            tabBarActiveTintColor: colors.primary,
            tabBarInactiveTintColor: colors.textSecondary,
            tabBarStyle: {
                backgroundColor: colors.card,
                borderTopColor: colors.border,
            },
            tabBarLabelStyle: {
                fontWeight: '600',
            }
        })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Graphs" component={GraphsScreen} />
      <Tab.Screen name="Add Device" component={AddDeviceScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
};


const styles = StyleSheet.create({
    screenContainer: { flex: 1 },
    contentContainer: { padding: 16, paddingBottom: 32, },
    headerTitle: { fontSize: 32, fontWeight: 'bold', marginBottom: 24, },
    card: { borderRadius: 12, padding: 16, marginBottom: 16, },
    cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
    cardTitle: { fontSize: 18, fontWeight: 'bold', },
    backButton: { flexDirection: 'row', alignItems: 'center', marginBottom: 16, },
    backButtonText: { fontWeight: '600', marginLeft: 4, },
    deviceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, },
    deviceName: { fontSize: 16, marginLeft: 12, },
    addButtonDashed: { height: 50, borderRadius: 12, borderWidth: 2, borderStyle: 'dashed', justifyContent: 'center', alignItems: 'center', flexDirection: 'row', marginTop: 8},
    input: { height: 50, borderWidth: 1, borderRadius: 8, paddingHorizontal: 16, marginBottom: 16, fontSize: 16, },
    modalButton: { flex: 1, padding: 12, borderRadius: 8, alignItems: 'center'},
    segmentButton: { flex: 1, paddingVertical: 10, borderRadius: 8, },
    segmentButtonActive: { shadowColor: "#000", shadowOffset: { width: 0, height: 1, }, shadowOpacity: 0.1, shadowRadius: 2, elevation: 3, },
    button: { width: '100%', height: 50, borderRadius: 8, alignItems: 'center', justifyContent: 'center', },
    buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' },
    dividerContainer: { flexDirection: 'row', alignItems: 'center', marginVertical: 24 },
    divider: { flex: 1, height: 1, },
    dividerText: { marginHorizontal: 16, fontSize: 12, fontWeight: '600', letterSpacing: 0.5 },
    profileHeader: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 24, },
    avatar: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', },
    avatarText: { color: 'white', fontSize: 24, fontWeight: 'bold' },
    profileName: { fontSize: 22, fontWeight: 'bold' },
    profileItem: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 12, marginBottom: 12, },
    profileItemText: { flex: 1, fontSize: 16, fontWeight: '600', marginLeft: 16, },
    sendButton: { width: 40, height: 40, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
    faqAnswer: { marginTop: 12, padding: 12, borderRadius: 8, },
    versionText: { textAlign: 'center', color: '#94a3b8', marginTop: 16, fontSize: 12 },
});

export default MainApp;