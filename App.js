import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, View, Text } from 'react-native';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import { AppProvider, useApp } from './src/store';
import { C } from './src/theme';
import Onboarding from './src/screens/Onboarding';
import Home from './src/screens/Home';
import Schedule from './src/screens/Schedule';
import Plan from './src/screens/Plan';
import ExerciseDetail from './src/screens/ExerciseDetail';
import Trainer from './src/screens/Trainer';
import Complete from './src/screens/Complete';
import Progress from './src/screens/Progress';
import Settings from './src/screens/Settings';
import AlarmRing from './src/screens/AlarmRing';
import WorkoutDetail from './src/screens/WorkoutDetail';

const Stack = createNativeStackNavigator();
const Tabs = createBottomTabNavigator();
export const navRef = createNavigationContainerRef();

const theme = { dark: true, colors: { primary: C.accent, background: C.bg, card: C.card, text: C.text, border: C.border, notification: C.accent } };
const icons = { Home: '🏠', Schedule: '📅', Plan: '📋', Progress: '📈', Settings: '⚙️' };

function Main() {
  return (
    <Tabs.Navigator screenOptions={({ route }) => ({
      headerShown: false, tabBarStyle: { backgroundColor: C.card, borderTopColor: C.border, height: 62, paddingBottom: 8 },
      tabBarActiveTintColor: C.accent, tabBarInactiveTintColor: C.dim,
      tabBarIcon: () => <Text style={{ fontSize: 18 }}>{icons[route.name]}</Text>,
    })}>
      <Tabs.Screen name="Home" component={Home} />
      <Tabs.Screen name="Schedule" component={Schedule} />
      <Tabs.Screen name="Plan" component={Plan} />
      <Tabs.Screen name="Progress" component={Progress} />
      <Tabs.Screen name="Settings" component={Settings} />
    </Tabs.Navigator>
  );
}

function Root() {
  const { ready, profile, error } = useApp();
  const pendingAlarm = useRef(false);

  useEffect(() => {
    const open = () => { if (navRef.isReady()) navRef.navigate('AlarmRing'); else pendingAlarm.current = true; };
    // alarm fired while app is open, or notification tapped (fallback path without native module)
    const a = Notifications.addNotificationReceivedListener((n) => { if (n.request.content.data?.alarm) open(); });
    const b = Notifications.addNotificationResponseReceivedListener((r) => { if (r.notification.request.content.data?.alarm) open(); });
    return () => { a.remove(); b.remove(); };
  }, []);

  if (!ready) return <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={C.accent} size="large" /></View>;
  if (error) return <View style={{ flex: 1, backgroundColor: C.bg, padding: 24, justifyContent: 'center' }}><Text style={{ color: C.danger, fontSize: 16 }}>Could not open local storage: {error}</Text></View>;

  return (
    <NavigationContainer ref={navRef} theme={theme}
      linking={{ prefixes: ['aifit://'], config: { screens: { AlarmRing: 'alarm' } } }}
      onReady={() => { if (pendingAlarm.current) { pendingAlarm.current = false; navRef.navigate('AlarmRing'); } }}>
      <Stack.Navigator screenOptions={{ headerStyle: { backgroundColor: C.card }, headerTintColor: C.text, contentStyle: { backgroundColor: C.bg } }}>
        {!profile ? (
          <Stack.Screen name="Onboarding" component={Onboarding} options={{ headerShown: false }} />
        ) : (
          <>
            <Stack.Screen name="Main" component={Main} options={{ headerShown: false }} />
            <Stack.Screen name="ExerciseDetail" component={ExerciseDetail} options={{ title: 'Exercise' }} />
            <Stack.Screen name="Trainer" component={Trainer} options={{ headerShown: false, gestureEnabled: false }} />
            <Stack.Screen name="Complete" component={Complete} options={{ headerShown: false, gestureEnabled: false }} />
            <Stack.Screen name="AlarmRing" component={AlarmRing} options={{ headerShown: false, gestureEnabled: false }} />
            <Stack.Screen name="WorkoutDetail" component={WorkoutDetail} options={{ title: 'Workout' }} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <AppProvider><Root /></AppProvider>
    </SafeAreaProvider>
  );
}
