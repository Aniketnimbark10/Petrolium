// src/screens/AddEmployeeScreen.tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Switch,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList, Employee } from '../types/navigation';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { firestore } from '../services/firebase';

type AddEmployeeScreenProps = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'AddEmployee'>;
  route: any;
};

const AddEmployeeScreen: React.FC<AddEmployeeScreenProps> = ({ navigation, route }) => {
  const employeeId = route?.params?.employeeId;
  const isEditing = !!employeeId;
  const [loading, setLoading] = useState(false);

  const [employee, setEmployee] = useState<Partial<Employee>>({
    name: '',
    role: 'Attendant',
    phone: '',
    email: '',
    address: '',
    joiningDate: new Date().toISOString().split('T')[0],
    salary: 0,
    status: 'active',
    shift: 'Morning',
  });

  const roles = ['Manager', 'Supervisor', 'Attendant', 'Cashier', 'Cleaner'];
  const shifts = ['Morning', 'Evening', 'Night', 'Rotational'];

  useEffect(() => {
    if (isEditing) {
      setLoading(true);
      firestore()
        .collection('employees')
        .doc(employeeId)
        .get()
        .then((doc) => {
            const data = doc.data();
            if (data) {
              setEmployee({
                name: data?.name || '',
                role: data?.role || 'Attendant',
                phone: data?.phone || '',
                email: data?.email || '',
                address: data?.address || '',
                joiningDate: data?.joiningDate || '',
                salary: Number(data?.salary || 0),
                status: data?.status || 'active',
                shift: data?.shift || 'Morning',
              });
            }
          setLoading(false);
        })
        .catch((err) => {
          console.error(err);
          setLoading(false);
        });
    }
  }, [employeeId]);

  const validateForm = () => {
    if (!employee.name?.trim()) {
      Alert.alert('Error', 'Please enter employee name');
      return false;
    }
    if (!employee.phone?.trim()) {
      Alert.alert('Error', 'Please enter phone number');
      return false;
    }
    if (employee.phone?.length !== 10) {
      Alert.alert('Error', 'Please enter a valid 10-digit phone number');
      return false;
    }
    if (!employee.email?.trim()) {
      Alert.alert('Error', 'Please enter email address');
      return false;
    }
    if (!employee.salary) {
      Alert.alert('Error', 'Please enter salary amount');
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    Alert.alert(
      isEditing ? 'Update Employee' : 'Add Employee',
      `Are you sure you want to ${isEditing ? 'update' : 'add'} this employee?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: async () => {
            setLoading(true);
            try {
              const data = {
                name: employee.name,
                role: employee.role,
                phone: employee.phone,
                email: employee.email,
                address: employee.address,
                joiningDate: employee.joiningDate,
                salary: Number(employee.salary || 0),
                status: employee.status,
                shift: employee.shift,
              };

              if (isEditing) {
                await firestore().collection('employees').doc(employeeId).update(data);
              } else {
                await firestore().collection('employees').add(data);
              }

              Alert.alert('Success', `Employee ${isEditing ? 'updated' : 'added'} successfully`);
              navigation.goBack();
            } catch (err) {
              Alert.alert('Error', 'Failed to save employee data');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Icon name="arrow-back" size={24} color="#1a237e" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {isEditing ? 'Edit Employee' : 'Add Employee'}
        </Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <Text style={styles.label}>Full Name</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter full name"
            value={employee.name}
            onChangeText={(text) => setEmployee({ ...employee, name: text })}
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Role</Text>
          <View style={styles.roleContainer}>
            {roles.map((role) => (
              <TouchableOpacity
                key={role}
                style={[
                  styles.roleButton,
                  employee.role === role && styles.roleButtonActive,
                ]}
                onPress={() => setEmployee({ ...employee, role: role as Employee['role'] })}
              >
                <Text
                  style={[
                    styles.roleText,
                    employee.role === role && styles.roleTextActive,
                  ]}
                >
                  {role}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Phone Number</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter phone number"
            keyboardType="phone-pad"
            maxLength={10}
            value={employee.phone}
            onChangeText={(text) => setEmployee({ ...employee, phone: text })}
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Email Address</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter email address"
            keyboardType="email-address"
            value={employee.email}
            onChangeText={(text) => setEmployee({ ...employee, email: text })}
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Address</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Enter address"
            multiline
            numberOfLines={3}
            value={employee.address}
            onChangeText={(text) => setEmployee({ ...employee, address: text })}
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Joining Date</Text>
          <TouchableOpacity style={styles.dateInput}>
            <Text style={styles.dateText}>{employee.joiningDate}</Text>
            <Icon name="calendar-today" size={24} color="#666" />
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Shift</Text>
          <View style={styles.shiftContainer}>
            {shifts.map((shift) => (
              <TouchableOpacity
                key={shift}
                style={[
                  styles.shiftButton,
                  employee.shift === shift && styles.shiftButtonActive,
                ]}
                onPress={() => setEmployee({ ...employee, shift: shift as Employee['shift'] })}
              >
                <Text
                  style={[
                    styles.shiftText,
                    employee.shift === shift && styles.shiftTextActive,
                  ]}
                >
                  {shift}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Monthly Salary (₹)</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter monthly salary"
            keyboardType="numeric"
            value={employee.salary?.toString()}
            onChangeText={(text) => setEmployee({ ...employee, salary: parseFloat(text) || 0 })}
          />
        </View>

        {isEditing && (
          <View style={styles.card}>
            <View style={styles.switchContainer}>
              <Text style={styles.switchLabel}>Status</Text>
              <View style={styles.switchWrapper}>
                <Text style={styles.switchStatus}>
                  {employee.status === 'active' ? 'Active' : 'Inactive'}
                </Text>
                <Switch
                  value={employee.status === 'active'}
                  onValueChange={(value) => 
                    setEmployee({ ...employee, status: value ? 'active' : 'inactive' })
                  }
                  trackColor={{ false: '#ddd', true: '#1a237e' }}
                />
              </View>
            </View>
          </View>
        )}

        <TouchableOpacity style={styles.submitButton} onPress={handleSubmit}>
          <Text style={styles.submitButtonText}>
            {isEditing ? 'Update Employee' : 'Add Employee'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f6fa',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1a237e',
  },
  placeholder: {
    width: 32,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: '#333',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  roleContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  roleButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
  },
  roleButtonActive: {
    backgroundColor: '#1a237e',
  },
  roleText: {
    fontSize: 14,
    color: '#666',
  },
  roleTextActive: {
    color: '#ffffff',
  },
  shiftContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  shiftButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
  },
  shiftButtonActive: {
    backgroundColor: '#1a237e',
  },
  shiftText: {
    fontSize: 14,
    color: '#666',
  },
  shiftTextActive: {
    color: '#ffffff',
  },
  dateInput: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  dateText: {
    fontSize: 16,
    color: '#333',
  },
  switchContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  switchLabel: {
    fontSize: 14,
    color: '#333',
  },
  switchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  switchStatus: {
    fontSize: 14,
    color: '#666',
  },
  submitButton: {
    backgroundColor: '#1a237e',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 24,
  },
  submitButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
  },
});

export default AddEmployeeScreen;