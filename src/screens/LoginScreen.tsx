// src/screens/LoginScreen.tsx
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  Switch,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types/navigation';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { SafeAreaView } from 'react-native-safe-area-context';

type LoginScreenProps = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Login'>;
};

const LoginScreen: React.FC<LoginScreenProps> = ({ navigation }) => {
  const [mobileNumber, setMobileNumber] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // src/screens/LoginScreen.tsx (Updated navigation)
  // Replace the handleLogin function with this:

  const handleLogin = async () => {
    // if (!mobileNumber || !password) {
    //   Alert.alert('Error', 'Please fill all fields');
    //   return;
    // }

    setIsLoading(true);
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1500));

      if (rememberMe) {
        await AsyncStorage.setItem('userCredentials', JSON.stringify({
          mobileNumber,
          password,
        }));
      }

      // Navigate to MainTabs instead of Dashboard
      navigation.replace('MainTabs');
    } catch (error) {
      Alert.alert('Error', 'Login failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };
  return (
    <SafeAreaView style={styles.safeContainer} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.logoHeaderContainer}>
          <View style={styles.logoBadge}>
            <Icon name="explore" size={32} color="#1a237e" />
          </View>
          <Text style={styles.logoBrandText}>NICHE</Text>
          <Text style={styles.logoSubtext}>Petroleum Solutions</Text>
        </View>

        <View style={styles.header}>
          <Text style={styles.welcomeText}>Hello, Manager</Text>
          <Text style={styles.title}>Welcome Back!</Text>
          <Text style={styles.subtitle}>Login to continue</Text>
        </View>

        <View style={styles.form}>
          <View style={styles.inputContainer}>
            <Icon name="phone" size={24} color="#666" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="Mobile Number"
              value={mobileNumber}
              onChangeText={setMobileNumber}
              keyboardType="phone-pad"
              maxLength={10}
            />
          </View>

          <View style={styles.inputContainer}>
            <Icon name="lock" size={24} color="#666" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
            />
            <TouchableOpacity
              onPress={() => setShowPassword(!showPassword)}
              style={styles.eyeIcon}
            >
              <Icon
                name={showPassword ? 'visibility' : 'visibility-off'}
                size={24}
                color="#666"
              />
            </TouchableOpacity>
          </View>

          <View style={styles.rememberContainer}>
            <View style={styles.rememberMe}>
              <Switch
                value={rememberMe}
                onValueChange={setRememberMe}
                trackColor={{ false: '#ddd', true: '#1a237e' }}
              />
              <Text style={styles.rememberText}>Remember me</Text>
            </View>
            <TouchableOpacity>
              <Text style={styles.forgotText}>Forgot Password?</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[styles.loginButton, isLoading && styles.loginButtonDisabled]}
            onPress={handleLogin}
            disabled={isLoading}
          >
            <Text style={styles.loginButtonText}>
              {isLoading ? 'Logging in...' : 'Login'}
            </Text>
          </TouchableOpacity>

          <View style={styles.outletsSection}>
            <Text style={styles.outletsTitle}>COMPATIBLE OUTLETS</Text>
            <View style={styles.outletsGrid}>
              <View style={[styles.outletBadge, { borderColor: '#1565c0' }]}>
                <Text style={[styles.outletText, { color: '#1565c0' }]}>HPCL</Text>
              </View>
              <View style={[styles.outletBadge, { borderColor: '#0d47a1' }]}>
                <Text style={[styles.outletText, { color: '#0d47a1' }]}>BPCL</Text>
              </View>
              <View style={[styles.outletBadge, { borderColor: '#ff6f00' }]}>
                <Text style={[styles.outletText, { color: '#ff6f00' }]}>IOCL</Text>
              </View>
              <View style={[styles.outletBadge, { borderColor: '#00695c' }]}>
                <Text style={[styles.outletText, { color: '#00695c' }]}>JIO-BP</Text>
              </View>
              <View style={[styles.outletBadge, { borderColor: '#e65100' }]}>
                <Text style={[styles.outletText, { color: '#e65100' }]}>NAYARA</Text>
              </View>
              <View style={[styles.outletBadge, { borderColor: '#2e7d32' }]}>
                <Text style={[styles.outletText, { color: '#2e7d32' }]}>GUJARAT GAS</Text>
              </View>
            </View>
          </View>

          {/* <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>or login with</Text>
            <View style={styles.dividerLine} />
          </View> */}

          {/* <View style={styles.socialContainer}>
            <TouchableOpacity style={styles.socialButton}>
              <Icon name="fingerprint" size={28} color="#1a237e" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.socialButton}>
              <Icon name="face" size={28} color="#1a237e" />
            </TouchableOpacity>
          </View> */}

          {/* <View style={styles.signupContainer}>
            <Text style={styles.signupText}>Don't have an account? </Text>
            <TouchableOpacity>
              <Text style={styles.signupLink}>Sign Up</Text>
            </TouchableOpacity>
          </View> */}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 40,

  },
  header: {
    marginBottom: 40,
    alignItems: 'center'
  },
  welcomeText: {
    fontSize: 14,
    color: '#1a237e',
    marginBottom: 4,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#1a237e',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
  },
  form: {
    flex: 1,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 12,
    paddingHorizontal: 16,
    marginBottom: 16,
    height: 56,
    backgroundColor: '#f8f9fa',
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#333',
  },
  eyeIcon: {
    padding: 4,
  },
  rememberContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  rememberMe: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rememberText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 8,
  },
  forgotText: {
    fontSize: 14,
    color: '#1a237e',
    fontWeight: '500',
  },
  loginButton: {
    backgroundColor: '#1a237e',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 20,
  },
  loginButtonDisabled: {
    opacity: 0.7,
  },
  loginButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 20,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#ddd',
  },
  dividerText: {
    paddingHorizontal: 16,
    color: '#666',
    fontSize: 14,
  },
  socialContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 16,
    marginBottom: 24,
  },
  socialButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: '#ddd',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
  },
  signupContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 10,
  },
  signupText: {
    color: '#666',
    fontSize: 14,
  },
  signupLink: {
    color: '#1a237e',
    fontSize: 14,
    fontWeight: '600',
  },
  logoHeaderContainer: {
    alignItems: 'center',
    marginBottom: 24,
    marginTop: 20,
  },
  logoBadge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#e8eaf6',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#1a237e',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  logoBrandText: {
    fontSize: 24,
    fontWeight: '900',
    color: '#1a237e',
    letterSpacing: 2,
    marginTop: 8,
  },
  logoSubtext: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
    letterSpacing: 1,
  },
  outletsSection: {
    marginTop: 32,
    alignItems: 'center',
  },
  outletsTitle: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#999',
    letterSpacing: 1.5,
    marginBottom: 12,
  },
  outletsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    maxWidth: 320,
  },
  outletBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    backgroundColor: '#ffffff',
  },
  outletText: {
    fontSize: 11,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  safeContainer: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
});

export default LoginScreen;