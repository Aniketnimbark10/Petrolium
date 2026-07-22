// src/screens/MoreScreen.tsx
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types/navigation';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { SafeAreaView } from 'react-native-safe-area-context';
import auth from '@react-native-firebase/auth';

type MoreScreenProps = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'MainTabs'>;
};

const MoreScreen: React.FC<MoreScreenProps> = ({ navigation }) => {
  const currentUser = auth().currentUser;
  const userEmail = currentUser?.email || 'manager@petrolium.com';

  const menuItems = [
    {
      id: 'reports',
      title: 'Reports',
      icon: 'assessment',
      color: '#1a237e',
      onPress: () => navigation.navigate('Reports'),
    },
    {
      id: 'employees',
      title: 'Employee Management',
      icon: 'people',
      color: '#4caf50',
      onPress: () => navigation.navigate('EmployeeManagement'),
    },
    {
      id: 'credit',
      title: 'Credit Parties',
      icon: 'people-outline',
      color: '#ff9800',
      onPress: () => navigation.navigate('CreditParties'),
    },
    {
      id: 'expenses',
      title: 'Expenses',
      icon: 'money-off',
      color: '#f44336',
      onPress: () => navigation.navigate('Expenses'),
    },
    {
      id: 'adjustments',
      title: 'Adjustments',
      icon: 'swap-horiz',
      color: '#9c27b0',
      onPress: () => navigation.navigate('Adjustments'),
    },
    {
      id: 'profile',
      title: 'My Profile',
      icon: 'person',
      color: '#2196f3',
      onPress: () => navigation.navigate('Profile'),
    },
    {
      id: 'tanks',
      title: 'Tank Management',
      icon: 'opacity',
      color: '#009688',
      onPress: () => navigation.navigate('TankManagement'),
    },
    {
      id: 'settings',
      title: 'Settings',
      icon: 'settings',
      color: '#607d8b',
      onPress: () => Alert.alert('Coming Soon', 'Settings page will be available soon'),
    },
    {
      id: 'help',
      title: 'Help & Support',
      icon: 'help',
      color: '#795548',
      onPress: () => Alert.alert('Help & Support', 'Contact support at support@dwarkeshpetroleum.com'),
    },
  ];

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <View style={styles.profileSection}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{userEmail.charAt(0).toUpperCase()}</Text>
          </View>
          <View style={styles.profileText}>
            <Text style={styles.headerTitle}>More Options</Text>
            <Text style={styles.userEmail}>{userEmail}</Text>
          </View>
        </View>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.menuGrid}>
          {menuItems.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={styles.menuItem}
              onPress={item.onPress}
            >
              <View style={[styles.iconContainer, { backgroundColor: item.color + '20' }]}>
                <Icon name={item.icon} size={32} color={item.color} />
              </View>
              <Text style={styles.menuTitle}>{item.title}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.footer}>
          <Text style={styles.versionText}>Version 1.0.0</Text>
          <TouchableOpacity
            style={styles.logoutButton}
            onPress={() => {
              Alert.alert(
                'Logout',
                'Are you sure you want to logout?',
                [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Logout',
                    style: 'destructive',
                    onPress: async () => {
                      try {
                        await auth().signOut();
                        navigation.replace('Login');
                      } catch (err) {
                        Alert.alert('Error', 'Failed to sign out');
                      }
                    },
                  },
                ]
              );
            }}
          >
            <Icon name="logout" size={24} color="#f44336" />
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f6fa',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 16,
    backgroundColor: '#ffffff',
    marginTop: 10,
  },
  profileSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#1a237e',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  profileText: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1a237e',
  },
  userEmail: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  menuGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  menuItem: {
    width: '30%',
    aspectRatio: 1,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  menuTitle: {
    fontSize: 11,
    color: '#333',
    textAlign: 'center',
    fontWeight: '500',
  },
  footer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  versionText: {
    fontSize: 12,
    color: '#999',
    marginBottom: 12,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
    backgroundColor: '#ffffff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  logoutText: {
    fontSize: 16,
    color: '#f44336',
    fontWeight: '600',
  },
});

export default MoreScreen;