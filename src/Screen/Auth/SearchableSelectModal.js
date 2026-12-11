import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Modal from 'react-native-modal';
import Feather from 'react-native-vector-icons/Feather';
import Colorpath from '../../Themes/Colorpath';
import normalize from '../../Utils/Helpers/Dimen';
import styles from './EmailCodeAuth.styles';

const SearchableSelectModal = ({
  visible,
  title,
  options = [],
  selectedValue,
  loading = false,
  searchPlaceholder = 'Search...',
  emptyText = 'No options found',
  onSelect,
  onClose,
}) => {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(item =>
      String(item?.label || '').toLowerCase().includes(q),
    );
  }, [options, query]);

  const handleClose = () => {
    setQuery('');
    onClose?.();
  };

  return (
    <Modal
      isVisible={visible}
      onBackdropPress={handleClose}
      onBackButtonPress={handleClose}
      avoidKeyboard={true}
      style={styles.modalRoot}
    >
      <View style={styles.modalSheet}>
        <View style={styles.modalHandle} />
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>{title}</Text>
          <TouchableOpacity
            onPress={handleClose}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Feather name="x" size={normalize(20)} color="#475569" />
          </TouchableOpacity>
        </View>

        <View style={styles.modalSearchLine}>
          <Feather name="search" size={normalize(16)} color="#64748B" />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={searchPlaceholder}
            placeholderTextColor="#94A3B8"
            style={styles.modalSearchInput}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery('')}>
              <Feather name="x-circle" size={normalize(16)} color="#94A3B8" />
            </TouchableOpacity>
          )}
        </View>

        {loading ? (
          <View style={styles.modalEmpty}>
            <ActivityIndicator size="small" color={Colorpath.ButtonColr} />
          </View>
        ) : (
          <FlatList
            data={filtered}
            keyExtractor={(item, idx) => `${String(item?.value ?? idx)}-${idx}`}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => {
              const active = String(item.value) === String(selectedValue);
              return (
                <TouchableOpacity
                  style={[
                    styles.modalOptionRow,
                    active && styles.modalOptionRowActive,
                  ]}
                  onPress={() => {
                    setQuery('');
                    onSelect?.(item);
                  }}
                >
                  <Text
                    style={[
                      styles.modalOptionText,
                      active && styles.modalOptionTextActive,
                    ]}
                  >
                    {item.label}
                  </Text>
                  {active && (
                    <Feather
                      name="check"
                      size={normalize(17)}
                      color={Colorpath.ButtonColr}
                    />
                  )}
                </TouchableOpacity>
              );
            }}
            ListEmptyComponent={
              <View style={styles.modalEmpty}>
                <Text style={styles.modalEmptyText}>{emptyText}</Text>
              </View>
            }
          />
        )}
      </View>
    </Modal>
  );
};

export default SearchableSelectModal;
