import React from "react";
import { View, TextInput, StyleSheet, TouchableOpacity } from "react-native";
import { Search, SlidersHorizontal } from "lucide-react-native";
import { useApp } from "../context/AppContext";

interface MobileSearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  onSubmit?: () => void;
  onFilterPress?: () => void;
  onPress?: () => void;
  autoFocus?: boolean;
  showFilterButton?: boolean;
  placeholder?: string;
}

export function MobileSearchBar({
  value,
  onChangeText,
  onSubmit,
  onFilterPress,
  onPress,
  autoFocus = false,
  showFilterButton = true,
  placeholder,
}: MobileSearchBarProps) {
  const { colors, t } = useApp();

  const content = (
    <View
      style={[
        styles.inputWrapper,
        {
          backgroundColor: colors.inputBg,
          borderColor: colors.border,
        },
      ]}
    >
      <Search size={16} color={colors.textMuted} style={styles.searchIcon} />
      {onPress ? (
        <TextInput
          value={value}
          editable={false}
          pointerEvents="none"
          placeholder={placeholder || t.searchPlaceholder}
          placeholderTextColor={colors.textMuted}
          style={[styles.input, { color: colors.textPrimary }]}
        />
      ) : (
        <TextInput
          value={value}
          onChangeText={onChangeText}
          onSubmitEditing={onSubmit}
          autoFocus={autoFocus}
          placeholder={placeholder || t.searchPlaceholder}
          placeholderTextColor={colors.textMuted}
          style={[styles.input, { color: colors.textPrimary }]}
          returnKeyType="search"
          clearButtonMode="while-editing"
        />
      )}
      {showFilterButton && (
        <TouchableOpacity
          onPress={onFilterPress}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          style={[styles.filterButton, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          <SlidersHorizontal size={15} color={colors.textSecondary} />
        </TouchableOpacity>
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      {onPress ? (
        <TouchableOpacity activeOpacity={0.85} onPress={onPress}>
          {content}
        </TouchableOpacity>
      ) : (
        content
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 14,
    marginBottom: 14,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 46,
  },
  searchIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 13,
    fontWeight: "500",
    paddingVertical: 0,
  },
  filterButton: {
    padding: 6,
    borderRadius: 12,
    borderWidth: 1,
    marginLeft: 6,
  },
});
