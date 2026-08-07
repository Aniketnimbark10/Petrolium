// App.tsx
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { StatusBar } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import Toast from 'react-native-toast-message';
import { toastConfig } from './src/utils/toast';

// Auth Screens
import SplashScreen from './src/screens/SplashScreen';
import LoginScreen from './src/screens/LoginScreen';

// Main Tab Screens
import DashboardScreen from './src/screens/DashboardScreen';
import DailyRegisterScreen from './src/screens/DailyRegisterScreen';
import PumpReadingsScreen from './src/screens/PumpReadingsScreen';
import PaymentsScreen from './src/screens/PaymentsScreen';
import MoreScreen from './src/screens/MoreScreen';

// Sub Screens
import CreateRegisterScreen from './src/screens/CreateRegisterScreen';
import AddPumpReadingScreen from './src/screens/AddPumpReadingScreen';
import PaymentCollectionScreen from './src/screens/PaymentCollectionScreen';
import ExpensesScreen from './src/screens/ExpensesScreen';
import AdjustmentsScreen from './src/screens/AdjustmentsScreen';
import CreditPartiesScreen from './src/screens/CreditPartiesScreen';
import EmployeeManagementScreen from './src/screens/EmployeeManagementScreen';
import AddEmployeeScreen from './src/screens/AddEmployeeScreen';
import ReportsScreen from './src/screens/ReportsScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import RegisterDetailScreen from './src/screens/RegisterDetailScreen';
import TankManagementScreen from './src/screens/TankManagementScreen';

import {
  RootStackParamList,
  TabParamList,
} from './src/types/navigation';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();

const MainTabNavigator = () => {
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ color, size }) => {
          let iconName = '';

          switch (route.name) {
            case 'Dashboard':
              iconName = 'dashboard';
              break;
            case 'DailyRegister':
              iconName = 'calendar-today';
              break;
            case 'PumpReadings':
              iconName = 'local-gas-station';
              break;
            case 'Payments':
              iconName = 'payment';
              break;
            case 'More':
              iconName = 'more-horiz';
              break;
            default:
              iconName = 'circle';
          }

          return (
            <Icon
              name={iconName}
              size={size}
              color={color}
            />
          );
        },

        tabBarActiveTintColor: '#1a237e',
        tabBarInactiveTintColor: '#999',

        tabBarStyle: {
          backgroundColor: '#ffffff',
          borderTopWidth: 1,
          borderTopColor: '#e0e0e0',

          // Safe Area Support
          height: 60 + insets.bottom,
          paddingBottom: Math.max(insets.bottom, 8),
          paddingTop: 8,
        },

        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '500',
        },

        headerShown: false,
      })}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
      />

      <Tab.Screen
        name="DailyRegister"
        component={DailyRegisterScreen}
      />

      <Tab.Screen
        name="PumpReadings"
        component={PumpReadingsScreen}
      />

      <Tab.Screen
        name="Payments"
        component={PaymentsScreen}
      />

      <Tab.Screen
        name="More"
        component={MoreScreen}
      />
    </Tab.Navigator>
  );
};

const App: React.FC = () => {
  return (
    <SafeAreaProvider>
      <StatusBar
        barStyle="dark-content"
        backgroundColor="#ffffff"
      />

      <NavigationContainer>
        <Stack.Navigator
          initialRouteName="Splash"
          screenOptions={{
            headerShown: false,
            animation: 'slide_from_right',
          }}
        >
          {/* Auth */}
          <Stack.Screen
            name="Splash"
            component={SplashScreen}
          />

          <Stack.Screen
            name="Login"
            component={LoginScreen}
          />

          {/* Main Tabs */}
          <Stack.Screen
            name="MainTabs"
            component={MainTabNavigator}
          />

          {/* Daily Register */}
          <Stack.Screen
            name="CreateRegister"
            component={CreateRegisterScreen}
          />

          <Stack.Screen
            name="RegisterDetail"
            component={RegisterDetailScreen}
          />

          {/* Pump Readings */}
          <Stack.Screen
            name="PumpReadingEntry"
            component={AddPumpReadingScreen}
          />

          {/* Payments */}
          <Stack.Screen
            name="PaymentCollection"
            component={PaymentCollectionScreen}
          />

          <Stack.Screen
            name="Expenses"
            component={ExpensesScreen}
          />

          <Stack.Screen
            name="Adjustments"
            component={AdjustmentsScreen}
          />

          <Stack.Screen
            name="CreditParties"
            component={CreditPartiesScreen}
          />

          {/* Employees */}
          <Stack.Screen
            name="EmployeeManagement"
            component={EmployeeManagementScreen}
          />

          <Stack.Screen
            name="AddEmployee"
            component={AddEmployeeScreen}
          />

          {/* Reports */}
          <Stack.Screen
            name="Reports"
            component={ReportsScreen}
          />

          <Stack.Screen
            name="Profile"
            component={ProfileScreen}
          />

          <Stack.Screen
            name="TankManagement"
            component={TankManagementScreen}
          />
        </Stack.Navigator>
      </NavigationContainer>
      <Toast config={toastConfig} />
    </SafeAreaProvider>
  );
};

export default App;