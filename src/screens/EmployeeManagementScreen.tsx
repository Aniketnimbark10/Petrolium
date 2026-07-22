// src/screens/EmployeeManagementScreen.tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  RefreshControl,
  Alert,
  Modal,
  TextInput,
  Switch,
  ActivityIndicator,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList, Employee } from '../types/navigation';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { firestore } from '../services/firebase';
import { useIsFocused } from '@react-navigation/native';

type EmployeeManagementScreenProps = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'EmployeeManagement'>;
};

const EmployeeManagementScreen: React.FC<EmployeeManagementScreenProps> = ({ navigation }) => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const isFocused = useIsFocused();

  useEffect(() => {
    if (!isFocused) return;

    const unsubscribe = firestore()
      .collection('employees')
      .onSnapshot((snapshot) => {
        if (!snapshot) {
          setLoading(false);
          return;
        }
        const list: Employee[] = [];
        snapshot.forEach((doc) => {
          const data = doc.data();
          list.push({
            id: doc.id,
            name: data.name || '',
            role: data.role || 'Attendant',
            phone: data.phone || '',
            email: data.email || '',
            address: data.address || '',
            joiningDate: data.joiningDate || '',
            salary: Number(data.salary || 0),
            status: data.status || 'active',
            shift: data.shift || 'Morning',
          });
        });
        setEmployees(list);
        setLoading(false);
      }, (error) => {
        console.error('Error fetching employees:', error);
        setLoading(false);
      });

    return () => unsubscribe();
  }, [isFocused]);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      const snap = await firestore().collection('employees').get();
      const list: Employee[] = [];
      snap.forEach((doc) => {
        const data = doc.data();
        list.push({
          id: doc.id,
          name: data.name || '',
          role: data.role || 'Attendant',
          phone: data.phone || '',
          email: data.email || '',
          address: data.address || '',
          joiningDate: data.joiningDate || '',
          salary: Number(data.salary || 0),
          status: data.status || 'active',
          shift: data.shift || 'Morning',
        });
      });
      setEmployees(list);
    } catch (err) {
      console.error(err);
    } finally {
      setRefreshing(false);
    }
  };

  const handleAddEmployee = () => {
    navigation.navigate('AddEmployee', { employeeId: undefined });
  };

  const handleEditEmployee = (employee: Employee) => {
    navigation.navigate('AddEmployee', { employeeId: employee.id });
  };

  const handleToggleStatus = (employee: Employee) => {
    const nextStatus = employee.status === 'active' ? 'inactive' : 'active';
    Alert.alert(
      `${employee.status === 'active' ? 'Deactivate' : 'Activate'} Employee`,
      `Are you sure you want to ${employee.status === 'active' ? 'deactivate' : 'activate'} ${employee.name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: async () => {
            try {
              await firestore().collection('employees').doc(employee.id).update({ status: nextStatus });
              Alert.alert('Success', `Employee status updated to ${nextStatus} successfully`);
            } catch (err) {
              Alert.alert('Error', 'Failed to update employee status');
            }
          },
        },
      ]
    );
  };

  const getRoleIcon = (role: string) => {
    switch(role) {
      case 'Manager': return 'person-outline';
      case 'Supervisor': return 'supervisor-account';
      case 'Attendant': return 'local-gas-station';
      case 'Cashier': return 'attach-money';
      case 'Cleaner': return 'cleaning-services';
      default: return 'person';
    }
  };

  const getShiftColor = (shift: string) => {
    switch(shift) {
      case 'Morning': return '#ff9800';
      case 'Evening': return '#2196f3';
      case 'Night': return '#1a237e';
      case 'Rotational': return '#9c27b0';
      default: return '#999';
    }
  };

  const renderEmployeeItem = ({ item }: { item: Employee }) => (
    <View style={styles.employeeCard}>
      <View style={styles.employeeHeader}>
        <View style={styles.employeeInfo}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{item.name.charAt(0)}</Text>
          </View>
          <View>
            <Text style={styles.employeeName}>{item.name}</Text>
            <View style={styles.employeeRoleContainer}>
              <Icon name={getRoleIcon(item.role)} size={14} color="#666" />
              <Text style={styles.employeeRole}>{item.role}</Text>
            </View>
          </View>
        </View>
        <View style={[
          styles.statusBadge,
          item.status === 'active' ? styles.statusActive : styles.statusInactive
        ]}>
          <Text style={styles.statusText}>
            {item.status.toUpperCase()}
          </Text>
        </View>
      </View>

      <View style={styles.employeeDetails}>
        <View style={styles.detailItem}>
          <Icon name="phone" size={16} color="#666" />
          <Text style={styles.detailText}>{item.phone}</Text>
        </View>
        <View style={styles.detailItem}>
          <Icon name="email" size={16} color="#666" />
          <Text style={styles.detailText}>{item.email}</Text>
        </View>
        <View style={styles.detailItem}>
          <Icon name="calendar-today" size={16} color="#666" />
          <Text style={styles.detailText}>Joined: {item.joiningDate}</Text>
        </View>
        <View style={styles.detailItem}>
          <Icon name="attach-money" size={16} color="#666" />
          <Text style={styles.detailText}>₹{item.salary.toLocaleString()}</Text>
        </View>
        <View style={styles.detailItem}>
          <Icon name="schedule" size={16} color={getShiftColor(item.shift)} />
          <Text style={[styles.detailText, { color: getShiftColor(item.shift) }]}>
            {item.shift} Shift
          </Text>
        </View>
      </View>

      <View style={styles.employeeActions}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => handleEditEmployee(item)}
        >
          <Icon name="edit" size={20} color="#1a237e" />
          <Text style={styles.actionText}>Edit</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionButton, styles.actionButtonDanger]}
          onPress={() => handleToggleStatus(item)}
        >
          <Icon 
            name={item.status === 'active' ? 'block' : 'check-circle'} 
            size={20} 
            color={item.status === 'active' ? '#f44336' : '#4caf50'} 
          />
          <Text style={[
            styles.actionText,
            item.status === 'active' ? styles.actionTextDanger : styles.actionTextSuccess
          ]}>
            {item.status === 'active' ? 'Deactivate' : 'Activate'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const filteredEmployees = employees.filter(emp =>
    emp.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    emp.role.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#1a237e" />
        <Text style={{ marginTop: 12, color: '#666' }}>Loading employees...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Icon name="arrow-back" size={24} color="#1a237e" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Employee Management</Text>
        <TouchableOpacity style={styles.addButton} onPress={handleAddEmployee}>
          <Icon name="add" size={24} color="#ffffff" />
        </TouchableOpacity>
      </View>

      <View style={styles.searchContainer}>
        <Icon name="search" size={20} color="#666" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search employees..."
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{employees.length}</Text>
          <Text style={styles.statLabel}>Total</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={[styles.statNumber, { color: '#4caf50' }]}>
            {employees.filter(e => e.status === 'active').length}
          </Text>
          <Text style={styles.statLabel}>Active</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={[styles.statNumber, { color: '#f44336' }]}>
            {employees.filter(e => e.status === 'inactive').length}
          </Text>
          <Text style={styles.statLabel}>Inactive</Text>
        </View>
      </View>

      <FlatList
        data={filteredEmployees}
        renderItem={renderEmployeeItem}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
      />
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
    marginTop: 10
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1a237e',
  },
  addButton: {
    backgroundColor: '#1a237e',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    marginHorizontal: 16,
    marginTop: 16,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 16,
    color: '#333',
  },
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginTop: 16,
    gap: 8,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#ffffff',
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  statNumber: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1a237e',
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  employeeCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginTop: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  employeeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  employeeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#1a237e',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  employeeName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  employeeRoleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  employeeRole: {
    fontSize: 12,
    color: '#666',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusActive: {
    backgroundColor: '#e8f5e9',
  },
  statusInactive: {
    backgroundColor: '#ffebee',
  },
  statusText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#333',
  },
  employeeDetails: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#f0f0f0',
    paddingVertical: 10,
    gap: 6,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailText: {
    fontSize: 13,
    color: '#333',
  },
  employeeActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 10,
    gap: 12,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#f5f6fa',
  },
  actionButtonDanger: {
    backgroundColor: '#ffebee',
  },
  actionText: {
    fontSize: 12,
    color: '#1a237e',
  },
  actionTextDanger: {
    color: '#f44336',
  },
  actionTextSuccess: {
    color: '#4caf50',
  },
});

export default EmployeeManagementScreen;