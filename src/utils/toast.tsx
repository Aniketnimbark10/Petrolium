// src/utils/toast.tsx
import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Toast, { ToastConfig, ToastConfigParams } from 'react-native-toast-message';
import Icon from 'react-native-vector-icons/MaterialIcons';

const { width } = Dimensions.get('window');

export const toastConfig: ToastConfig = {
  success: ({ text1, text2 }: ToastConfigParams<any>) => (
    <View style={[styles.toastCard, styles.successCard]}>
      <View style={styles.iconContainer}>
        <Icon name="check-circle" size={24} color="#2e7d32" />
      </View>
      <View style={styles.textContainer}>
        {!!text1 && <Text style={[styles.title, styles.successTitle]}>{text1}</Text>}
        {!!text2 && <Text style={styles.message}>{text2}</Text>}
      </View>
    </View>
  ),

  error: ({ text1, text2 }: ToastConfigParams<any>) => (
    <View style={[styles.toastCard, styles.errorCard]}>
      <View style={styles.iconContainer}>
        <Icon name="error" size={24} color="#c62828" />
      </View>
      <View style={styles.textContainer}>
        {!!text1 && <Text style={[styles.title, styles.errorTitle]}>{text1}</Text>}
        {!!text2 && <Text style={styles.message}>{text2}</Text>}
      </View>
    </View>
  ),

  warning: ({ text1, text2 }: ToastConfigParams<any>) => (
    <View style={[styles.toastCard, styles.warningCard]}>
      <View style={styles.iconContainer}>
        <Icon name="warning" size={24} color="#ef6c00" />
      </View>
      <View style={styles.textContainer}>
        {!!text1 && <Text style={[styles.title, styles.warningTitle]}>{text1}</Text>}
        {!!text2 && <Text style={styles.message}>{text2}</Text>}
      </View>
    </View>
  ),

  info: ({ text1, text2 }: ToastConfigParams<any>) => (
    <View style={[styles.toastCard, styles.infoCard]}>
      <View style={styles.iconContainer}>
        <Icon name="info" size={24} color="#1565c0" />
      </View>
      <View style={styles.textContainer}>
        {!!text1 && <Text style={[styles.title, styles.infoTitle]}>{text1}</Text>}
        {!!text2 && <Text style={styles.message}>{text2}</Text>}
      </View>
    </View>
  ),
};

export const showToast = {
  success: (title: string, message?: string) => {
    Toast.show({
      type: 'success',
      text1: title,
      text2: message,
      position: 'top',
      visibilityTime: 3000,
      // topOffset: 50,
    });
  },
  error: (title: string, message?: string) => {
    Toast.show({
      type: 'error',
      text1: title,
      text2: message,
      position: 'top',
      visibilityTime: 3500,
      // topOffset: 50,
    });
  },
  warning: (title: string, message?: string) => {
    Toast.show({
      type: 'warning',
      text1: title,
      text2: message,
      position: 'top',
      visibilityTime: 3500,
      topOffset: 50,
    });
  },
  info: (title: string, message?: string) => {
    Toast.show({
      type: 'info',
      text1: title,
      text2: message,
      position: 'top',
      visibilityTime: 3000,
      topOffset: 50,
    });
  },
};

const styles = StyleSheet.create({
  toastCard: {
    width: width - 32,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderLeftWidth: 5,
    backgroundColor: '#ffffff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 6,
  },
  successCard: {
    borderLeftColor: '#2e7d32',
    backgroundColor: '#f1f8e9',
  },
  errorCard: {
    borderLeftColor: '#c62828',
    backgroundColor: '#ffebee',
  },
  warningCard: {
    borderLeftColor: '#ef6c00',
    backgroundColor: '#fff3e0',
  },
  infoCard: {
    borderLeftColor: '#1565c0',
    backgroundColor: '#e3f2fd',
  },
  iconContainer: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  textContainer: {
    flex: 1,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
  },
  successTitle: {
    color: '#1b5e20',
  },
  errorTitle: {
    color: '#b71c1c',
  },
  warningTitle: {
    color: '#e65100',
  },
  infoTitle: {
    color: '#0d47a1',
  },
  message: {
    fontSize: 13,
    color: '#424242',
    marginTop: 2,
  },
});
