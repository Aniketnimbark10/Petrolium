// src/screens/SplashScreen.tsx
import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  Animated,
  Dimensions,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types/navigation';
import { auth } from '../services/firebase';

type SplashScreenProps = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Splash'>;
};

const SplashScreen: React.FC<SplashScreenProps> = ({ navigation }) => {
  const fadeAnim = new Animated.Value(0);
  const scaleAnim = new Animated.Value(0.5);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 4,
        useNativeDriver: true,
      }),
    ]).start();

    setTimeout(() => {
      const currentUser = auth().currentUser;
      if (currentUser) {
        navigation.replace('MainTabs');
      } else {
        navigation.replace('Login');
      }
    }, 2000);
  }, []);

  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.content,
          {
            opacity: fadeAnim,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        {/* <Image
          source={require('../assets/logo.png')}
          style={styles.logo}
          defaultSource={require('../assets/logo.png')}
        /> */}
        <Text style={styles.title}>SMART PETROLEUM PUMP MANAGEMENT SYSTEM...</Text>
        {/* <Text style={styles.subtitle}>Smart Petrol Pump Management System</Text> */}
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading...</Text>
          <Animated.View
            style={[
              styles.loadingBar,
              {
                width: fadeAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['0%', '100%'],
                }),
              },
            ]}
          />
        </View>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a237e',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  logo: {
    width: 120,
    height: 120,
    marginBottom: 20,
    tintColor: '#ffffff',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 8,
    letterSpacing: 1,
    textAlign: 'center'
  },
  subtitle: {
    fontSize: 16,
    color: '#b3c6e7',
    marginBottom: 40,
    textAlign: 'center',
  },
  loadingContainer: {
    width: '100%',
    maxWidth: 300,
  },
  loadingText: {
    color: '#ffffff',
    fontSize: 14,
    marginBottom: 8,
  },
  loadingBar: {
    height: 3,
    backgroundColor: '#4caf50',
    borderRadius: 2,
  },
});

export default SplashScreen;