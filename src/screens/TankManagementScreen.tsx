// src/screens/TankManagementScreen.tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  Modal,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList, FuelTank } from '../types/navigation';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { firestore } from '../services/firebase';
import { showToast } from '../utils/toast';
import {
  subscribeToUserCollection,
  addDocument,
  updateDocument,
  deleteDocument,
} from '../services/firestoreService';

type TankManagementScreenProps = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'MainTabs'>;
};

const TankManagementScreen: React.FC<TankManagementScreenProps> = ({ navigation }) => {
  const [tanks, setTanks] = useState<FuelTank[]>([]);
  const [loading, setLoading] = useState(true);
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [selectedTank, setSelectedTank] = useState<FuelTank | null>(null);

  const [newTank, setNewTank] = useState({
    name: '',
    fuelType: 'Petrol',
    capacity: '',
    currentStock: '',
  });

  const [editData, setEditData] = useState({
    capacity: '',
    currentStock: '',
  });

  const fuelTypes = ['Petrol', 'Diesel', 'Power', 'Turbo', 'CNG'];

  useEffect(() => {
    const unsubscribe = subscribeToUserCollection(
      'tanks',
      (docs) => {
        const list: FuelTank[] = docs.map((data: any) => ({
          id: data.id,
          name: data.name || '',
          fuelType: data.fuelType || 'Petrol',
          capacity: Number(data.capacity || 0),
          currentStock: Number(data.currentStock || 0),
        }));

        list.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
        setTanks(list);
        setLoading(false);
      },
      (err) => {
        console.error(err);
        setLoading(false);
      }
    );

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  const getFuelColor = (type: string) => {
    switch (type) {
      case 'Petrol': return '#ff5722';
      case 'Diesel': return '#4caf50';
      case 'CNG': return '#2196f3';
      case 'Power': return '#9c27b0';
      case 'Turbo': return '#e91e63';
      default: return '#607d8b';
    }
  };

  const handleAddTank = async () => {
    if (!newTank.name || !newTank.capacity || !newTank.currentStock) {
      showToast.error('Error', 'Please fill all fields');
      return;
    }

    const cap = parseFloat(newTank.capacity);
    const stock = parseFloat(newTank.currentStock);

    if (isNaN(cap) || cap <= 0) {
      showToast.error('Error', 'Capacity must be a positive number');
      return;
    }

    if (isNaN(stock) || stock < 0 || stock > cap) {
      showToast.error('Error', 'Current stock must be between 0 and capacity');
      return;
    }

    try {
      await addDocument('tanks', {
        name: newTank.name,
        fuelType: newTank.fuelType,
        capacity: cap,
        currentStock: stock,
      });

      setAddModalVisible(false);
      setNewTank({ name: '', fuelType: 'Petrol', capacity: '', currentStock: '' });
      showToast.success('Success', 'Fuel tank added successfully');
    } catch (err) {
      showToast.error('Error', 'Failed to create tank');
    }
  };

  const handleOpenEdit = (tank: FuelTank) => {
    setSelectedTank(tank);
    setEditData({
      capacity: tank.capacity.toString(),
      currentStock: tank.currentStock.toString(),
    });
    setEditModalVisible(true);
  };

  const handleSaveEdit = async () => {
    if (!selectedTank) return;

    const cap = parseFloat(editData.capacity);
    const stock = parseFloat(editData.currentStock);

    if (isNaN(cap) || cap <= 0) {
      showToast.error('Error', 'Capacity must be a positive number');
      return;
    }

    if (isNaN(stock) || stock < 0 || stock > cap) {
      showToast.error('Error', 'Current stock must be between 0 and capacity');
      return;
    }

    try {
      await updateDocument('tanks', selectedTank.id, {
        capacity: cap,
        currentStock: stock,
      });
      setEditModalVisible(false);
      setSelectedTank(null);
      showToast.success('Success', 'Tank details updated successfully');
    } catch (err) {
      showToast.error('Error', 'Failed to update tank details');
    }
  };

  const handleDeleteTank = async (id: string) => {
    try {
      await deleteDocument('tanks', id);
      showToast.success('Success', 'Tank deleted successfully');
    } catch (err) {
      showToast.error('Error', 'Failed to delete tank');
    }
  };

  const totalCapacity = tanks.reduce((sum, t) => sum + t.capacity, 0);
  const totalStock = tanks.reduce((sum, t) => sum + t.currentStock, 0);
  const overallPercentage = totalCapacity > 0 ? (totalStock / totalCapacity) * 100 : 0;

  const renderTankItem = ({ item }: { item: FuelTank }) => {
    const percentage = item.capacity > 0 ? (item.currentStock / item.capacity) * 100 : 0;
    const fuelColor = getFuelColor(item.fuelType);

    return (
      <View style={styles.tankCard}>
        <View style={styles.tankHeader}>
          <View style={styles.tankTitleContainer}>
            <Icon name="local-gas-station" size={24} color={fuelColor} />
            <View style={{ marginLeft: 8 }}>
              <Text style={styles.tankName}>{item.name}</Text>
              <Text style={[styles.fuelBadgeText, { color: fuelColor }]}>{item.fuelType}</Text>
            </View>
          </View>
          <View style={styles.actionContainer}>
            <TouchableOpacity style={styles.actionIconButton} onPress={() => handleOpenEdit(item)}>
              <Icon name="edit" size={20} color="#1a237e" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionIconButton} onPress={() => handleDeleteTank(item.id)}>
              <Icon name="delete" size={20} color="#f44336" />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.gaugeContainer}>
          <View style={styles.gaugeBackground}>
            <View
              style={[
                styles.gaugeFill,
                { width: `${percentage}%`, backgroundColor: fuelColor }
              ]}
            />
          </View>
          <View style={styles.gaugeLabels}>
            <Text style={styles.gaugePercentage}>{percentage.toFixed(0)}% Full</Text>
            <Text style={styles.gaugeStock}>
              {item.currentStock.toLocaleString()} / {item.capacity.toLocaleString()} LTR
            </Text>
          </View>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]} edges={['top', 'bottom']}>
        <ActivityIndicator size="large" color="#1a237e" />
        <Text style={{ marginTop: 12, color: '#666' }}>Loading tank details...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Icon name="arrow-back" size={24} color="#1a237e" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Tank Size Management</Text>
        <TouchableOpacity style={styles.addButton} onPress={() => setAddModalVisible(true)}>
          <Icon name="add" size={24} color="#ffffff" />
        </TouchableOpacity>
      </View>

      <View style={styles.overallCard}>
        <Text style={styles.overallTitle}>Total Fuel Inventory</Text>
        <View style={styles.overallProgressContainer}>
          <View style={styles.overallProgressBarBg}>
            <View style={[styles.overallProgressBarFill, { width: `${overallPercentage}%` }]} />
          </View>
          <Text style={styles.overallProgressText}>{overallPercentage.toFixed(1)}% Capacity</Text>
        </View>
        <View style={styles.overallStats}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Current Stock</Text>
            <Text style={styles.statVal}>{totalStock.toLocaleString()} L</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Total Capacity</Text>
            <Text style={styles.statVal}>{totalCapacity.toLocaleString()} L</Text>
          </View>
        </View>
      </View>

      <FlatList
        data={tanks}
        renderItem={renderTankItem}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={
          !loading ? (
            <View style={{ padding: 32, alignItems: 'center' }}>
              <Icon name="inbox" size={48} color="#ccc" />
              <Text style={{ color: '#666', marginTop: 8 }}>No fuel tanks available</Text>
            </View>
          ) : null
        }
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
      />

      {/* Add Tank Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={addModalVisible}
        onRequestClose={() => setAddModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Underground Tank</Text>
              <TouchableOpacity onPress={() => setAddModalVisible(false)}>
                <Icon name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.modalLabel}>Tank Name / Label</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="e.g. Tank 3 - Premium Diesel"
                placeholderTextColor="#888888"
                value={newTank.name}
                onChangeText={(text) => setNewTank({ ...newTank, name: text })}
              />

              <Text style={styles.modalLabel}>Fuel / Nozzle Type</Text>
              <View style={styles.fuelContainer}>
                {fuelTypes.map((type) => (
                  <TouchableOpacity
                    key={type}
                    style={[
                      styles.fuelTypeButton,
                      newTank.fuelType === type && styles.fuelTypeButtonActive,
                    ]}
                    onPress={() => setNewTank({ ...newTank, fuelType: type })}
                  >
                    <Text
                      style={[
                        styles.fuelTypeText,
                        newTank.fuelType === type && styles.fuelTypeTextActive,
                      ]}
                    >
                      {type}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.modalLabel}>Tank Capacity (LTR)</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="e.g. 20000"
                placeholderTextColor="#888888"
                keyboardType="numeric"
                value={newTank.capacity}
                onChangeText={(text) => setNewTank({ ...newTank, capacity: text })}
              />

              <Text style={styles.modalLabel}>Current Stock Level (LTR)</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="e.g. 15000"
                placeholderTextColor="#888888"
                keyboardType="numeric"
                value={newTank.currentStock}
                onChangeText={(text) => setNewTank({ ...newTank, currentStock: text })}
              />

              <TouchableOpacity style={styles.submitButton} onPress={handleAddTank}>
                <Text style={styles.submitButtonText}>Create Fuel Tank</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Edit Tank Modal */}
      {selectedTank && (
        <Modal
          animationType="slide"
          transparent={true}
          visible={editModalVisible}
          onRequestClose={() => {
            setEditModalVisible(false);
            setSelectedTank(null);
          }}
        >
          <View style={styles.modalContainer}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Configure Tank Size</Text>
                <TouchableOpacity onPress={() => {
                  setEditModalVisible(false);
                  setSelectedTank(null);
                }}>
                  <Icon name="close" size={24} color="#333" />
                </TouchableOpacity>
              </View>

              <Text style={styles.tankDetailsLabel}>Editing: {selectedTank.name} ({selectedTank.fuelType})</Text>

              <Text style={styles.modalLabel}>Capacity size in LTR (Add manually)</Text>
              <TextInput
                style={styles.modalInput}
                keyboardType="numeric"
                value={editData.capacity}
                onChangeText={(text) => setEditData({ ...editData, capacity: text })}
              />

              <Text style={styles.modalLabel}>Current Stock Level (LTR)</Text>
              <TextInput
                style={styles.modalInput}
                keyboardType="numeric"
                value={editData.currentStock}
                onChangeText={(text) => setEditData({ ...editData, currentStock: text })}
              />

              <TouchableOpacity style={styles.submitButton} onPress={handleSaveEdit}>
                <Text style={styles.submitButtonText}>Update Tank Size</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}
    </SafeAreaView>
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
  overallCard: {
    backgroundColor: '#1a237e',
    margin: 16,
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  overallTitle: {
    color: '#b3c6e7',
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
  },
  overallProgressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  overallProgressBarBg: {
    flex: 1,
    height: 10,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 5,
    overflow: 'hidden',
  },
  overallProgressBarFill: {
    height: '100%',
    backgroundColor: '#4caf50',
  },
  overallProgressText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  overallStats: {
    flexDirection: 'row',
    marginTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
    paddingTop: 16,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statLabel: {
    color: '#b3c6e7',
    fontSize: 12,
  },
  statVal: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 4,
  },
  divider: {
    width: 1,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  tankCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  tankHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  tankTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tankName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  fuelBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  actionContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  actionIconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#f5f6fa',
    justifyContent: 'center',
    alignItems: 'center',
  },
  gaugeContainer: {
    gap: 8,
  },
  gaugeBackground: {
    height: 16,
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
    overflow: 'hidden',
  },
  gaugeFill: {
    height: '100%',
    borderRadius: 8,
  },
  gaugeLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  gaugePercentage: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#333',
  },
  gaugeStock: {
    fontSize: 12,
    color: '#666',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1a237e',
  },
  tankDetailsLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
    fontWeight: '500',
  },
  modalLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    marginBottom: 8,
    marginTop: 12,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: '#333',
  },
  fuelContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  fuelTypeButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
  },
  fuelTypeButtonActive: {
    backgroundColor: '#1a237e',
  },
  fuelTypeText: {
    fontSize: 14,
    color: '#666',
  },
  fuelTypeTextActive: {
    color: '#ffffff',
    fontWeight: '600',
  },
  submitButton: {
    backgroundColor: '#1a237e',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 24,
  },
  submitButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default TankManagementScreen;
