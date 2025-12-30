import {
  createBudgetCategoryApi,
  getDefaultCategoriesApi,
  getUserCategoriesApi,
} from "@/services/api";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from "react-native";
import Toast from "react-native-toast-message";

const formatDateShort = (date: Date) =>
  `${String(date.getDate()).padStart(2, "0")}/${String(
    date.getMonth() + 1
  ).padStart(2, "0")}`;

const isSameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

export default function AddBudget() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const today = useMemo(() => new Date(), []);
  const firstDayOfMonth = useMemo(
    () => new Date(today.getFullYear(), today.getMonth(), 1),
    [today]
  );
  const lastDayOfMonth = useMemo(
    () => new Date(today.getFullYear(), today.getMonth() + 1, 0),
    [today]
  );

  const [selectedCategory, setSelectedCategory] = useState<{
    kind: "default" | "user";
    id: string;
    name: string;
  } | null>(null);
  const [openCategoryDropdown, setOpenCategoryDropdown] = useState(false);
  const [amountRaw, setAmountRaw] = useState<string>("");
  const [repeatBudget, setRepeatBudget] = useState(false);
  const [startDate, setStartDate] = useState<Date>(firstDayOfMonth);
  const [endDate, setEndDate] = useState<Date>(lastDayOfMonth);
  const [showDateModal, setShowDateModal] = useState(false);
  const [tempStartDate, setTempStartDate] = useState<Date>(firstDayOfMonth);
  const [tempEndDate, setTempEndDate] = useState<Date>(lastDayOfMonth);
  const [activePicker, setActivePicker] = useState<"start" | "end">("start");
  const [showInlinePicker, setShowInlinePicker] = useState(false);

  // Fetch categories (only EXPENSE categories for budget)
  const { data: defaultExpense } = useQuery({
    queryKey: ["default-categories", "EXPENSE"],
    queryFn: async () => (await getDefaultCategoriesApi("EXPENSE")).data as any,
  });
  const { data: userCategories } = useQuery({
    queryKey: ["user-categories"],
    queryFn: async () => (await getUserCategoriesApi()).data as any,
  });

  const allCategories = useMemo(() => {
    const defaults: Array<{
      id: string;
      name: string;
      type?: "EXPENSE" | "INCOME";
    }> = [...((defaultExpense?.data ?? defaultExpense) || [])];
    const users: Array<{
      id: string;
      name: string;
      type?: "EXPENSE" | "INCOME";
    }> = (userCategories?.data ?? userCategories) || [];
    const list = [
      ...defaults.map((c) => ({
        kind: "default" as const,
        id: String((c as any).id),
        name: (c as any).name,
        type: (c as any).type,
      })),
      ...users
        .filter((c: any) => c.type === "EXPENSE")
        .map((c) => ({
          kind: "user" as const,
          id: String((c as any).id),
          name: (c as any).name,
          type: (c as any).type,
        })),
    ];
    return list.filter((c) => c.type === "EXPENSE");
  }, [defaultExpense, userCategories]);

  const displayAmount = useMemo(() => {
    if (!amountRaw) return "0";
    try {
      return Number(amountRaw).toLocaleString("vi-VN");
    } catch {
      return amountRaw;
    }
  }, [amountRaw]);

  const isDefaultRange =
    isSameDay(startDate, firstDayOfMonth) && isSameDay(endDate, lastDayOfMonth);

  const selectedRangeLabel = `${formatDateShort(startDate)} - ${formatDateShort(
    endDate
  )}`;
  const periodLabel = `${
    isDefaultRange ? "Tháng này" : "Custom"
  } (${selectedRangeLabel})`;

  const isFormValid =
    Boolean(selectedCategory) &&
    Boolean(amountRaw) &&
    Number(amountRaw) > 0 &&
    startDate <= endDate;

  const handleOpenDateModal = () => {
    setTempStartDate(startDate);
    setTempEndDate(endDate);
    setShowDateModal(true);
    setShowInlinePicker(Platform.OS === "ios");
  };

  const handleDateChange = (_event: any, date?: Date) => {
    if (!date) {
      if (Platform.OS !== "ios") setShowInlinePicker(false);
      return;
    }

    if (activePicker === "start") {
      setTempStartDate(date);
      if (date > tempEndDate) {
        setTempEndDate(date);
      }
    } else {
      setTempEndDate(date);
      if (date < tempStartDate) {
        setTempStartDate(date);
      }
    }

    if (Platform.OS !== "ios") {
      setShowInlinePicker(false);
    }
  };

  const applyDateSelection = () => {
    setStartDate(tempStartDate);
    setEndDate(tempEndDate);
    setShowDateModal(false);
    setShowInlinePicker(false);
  };

  const cancelDateSelection = () => {
    setShowDateModal(false);
    setShowInlinePicker(false);
  };

  const resetForm = () => {
    setSelectedCategory(null);
    setOpenCategoryDropdown(false);
    setAmountRaw("");
    setRepeatBudget(false);
    setStartDate(firstDayOfMonth);
    setEndDate(lastDayOfMonth);
    setTempStartDate(firstDayOfMonth);
    setTempEndDate(lastDayOfMonth);
    setShowDateModal(false);
    setShowInlinePicker(false);
  };

  const handleCancel = () => {
    resetForm();
    router.replace("/budgetCategory");
  };

  const { mutate: createBudget, isPending } = useMutation({
    mutationFn: async () => {
      if (!selectedCategory) throw new Error("Missing category");
      if (!amountRaw) throw new Error("Missing amount");
      const amountNumber = Number(amountRaw);
      if (!amountNumber) throw new Error("Amount must be greater than 0");

      const start = new Date(startDate);
      start.setHours(0, 0, 0, 0);
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);

      const payload: {
        defaultCategoryId?: string;
        userCategoryId?: string;
        amount: number;
        startDate: string;
        endDate: string;
        repeat?: boolean;
      } = {
        amount: amountNumber,
        startDate: start.toISOString(),
        endDate: end.toISOString(),
      };

      if (selectedCategory.kind === "default") {
        payload.defaultCategoryId = selectedCategory.id;
      } else {
        payload.userCategoryId = selectedCategory.id;
      }

      if (repeatBudget) {
        payload.repeat = true;
      }

      return (await createBudgetCategoryApi(payload)).data;
    },
    onSuccess: () => {
      Toast.show({ type: "success", text1: "Budget created" });
      queryClient.invalidateQueries({ queryKey: ["budget-category"] });
      resetForm();
      router.replace("/budgetCategory");
    },
    onError: (e: any) => {
      Toast.show({
        type: "error",
        text1: "Create failed",
        text2: e?.message || "Vui lòng thử lại",
      });
    },
  });

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={handleCancel}
          style={styles.cancelButton}
        >
          <Text style={styles.cancelButtonText}>Hủy bỏ</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Thêm hạn mức</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollViewContent}
      >
        {/* Main Card */}
        <View style={styles.mainCard}>
          {/* Select Category */}
          <TouchableOpacity
            onPress={() => setOpenCategoryDropdown((v) => !v)}
            style={styles.inputRow}
          >
            <View style={styles.iconPlaceholder} />
            <Text
              style={[
                styles.inputText,
                selectedCategory
                  ? styles.inputTextSelected
                  : styles.inputTextPlaceholder,
              ]}
            >
              {selectedCategory?.name || "Chọn danh mục"}
            </Text>
            <Text style={styles.arrowIcon}>›</Text>
          </TouchableOpacity>

          {openCategoryDropdown && (
            <View style={styles.dropdownContainer}>
              <ScrollView
                nestedScrollEnabled={true}
                showsVerticalScrollIndicator={true}
                style={styles.dropdownScroll}
              >
                {allCategories.map((c) => (
                  <TouchableOpacity
                    key={`${(c as any).kind}-${c.id}`}
                    onPress={() => {
                      setSelectedCategory(c);
                      setOpenCategoryDropdown(false);
                    }}
                    style={styles.dropdownItem}
                  >
                    <Text style={styles.dropdownItemText}>{c.name}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          {/* Amount */}
          <View style={styles.amountSection}>
            <Text style={styles.label}>Số tiền</Text>
            <View style={styles.amountInputRow}>
              <View style={styles.vndButton}>
                <Text style={styles.vndText}>VND</Text>
              </View>
              <TextInput
                style={styles.amountInput}
                keyboardType="numeric"
                placeholder="0"
                placeholderTextColor="#111827"
                value={displayAmount}
                onChangeText={(t) => {
                  const digits = (t || "").replace(/\D+/g, "");
                  setAmountRaw(digits);
                }}
              />
            </View>
          </View>

          {/* Date Range */}
          <TouchableOpacity
            style={styles.inputRow}
            onPress={handleOpenDateModal}
          >
            <Text style={styles.calendarIcon}>📅</Text>
            <Text style={styles.inputText}>{periodLabel}</Text>
            <Text style={styles.arrowIcon}>›</Text>
          </TouchableOpacity>
        </View>

        {/* Repeat Budget Toggle */}
        {/* <View style={styles.repeatCard}>
          <View style={styles.repeatContent}>
            <Text style={styles.repeatTitle}>Repeat this budget</Text>
            <Text style={styles.repeatSubtitle}>
              Budget will renew automatically.
            </Text>
          </View>
          <Switch
            value={repeatBudget}
            onValueChange={setRepeatBudget}
            trackColor={{ false: "#d1d5db", true: "#22c55e" }}
            thumbColor={repeatBudget ? "#ffffff" : "#f3f4f6"}
          />
        </View> */}

        {/* Save Button */}
        <TouchableOpacity
          style={[
            styles.saveButton,
            isFormValid ? styles.saveButtonActive : styles.saveButtonDisabled,
          ]}
          disabled={!isFormValid || isPending}
          onPress={() => createBudget()}
        >
          <Text
            style={[
              styles.saveButtonText,
              isFormValid
                ? styles.saveButtonTextActive
                : styles.saveButtonTextDisabled,
            ]}
          >
            {isPending ? "Đang lưu..." : "Lưu"}
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Date Modal */}
      <Modal
        visible={showDateModal}
        animationType="slide"
        onRequestClose={cancelDateSelection}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={cancelDateSelection}>
              <Text style={styles.modalHeaderBack}>‹</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Tùy chỉnh</Text>
            <TouchableOpacity
              onPress={applyDateSelection}
              disabled={tempStartDate > tempEndDate}
              style={{ opacity: tempStartDate > tempEndDate ? 0.4 : 1 }}
            >
              <Text style={styles.modalDoneText}>Hoàn thành</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.modalContent}>
            <TouchableOpacity
              style={styles.modalRow}
              onPress={() => {
                setActivePicker("start");
                setShowInlinePicker(true);
              }}
            >
              <View>
                <Text style={styles.modalRowLabel}>Starting date</Text>
                <Text style={styles.modalRowValue}>
                  {formatDateShort(tempStartDate)}
                </Text>
              </View>
              <Text style={styles.arrowIcon}>›</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.modalRow}
              onPress={() => {
                setActivePicker("end");
                setShowInlinePicker(true);
              }}
            >
              <View>
                <Text style={styles.modalRowLabel}>End date</Text>
                <Text style={styles.modalRowValue}>
                  {formatDateShort(tempEndDate)}
                </Text>
              </View>
              <Text style={styles.arrowIcon}>›</Text>
            </TouchableOpacity>

            {showInlinePicker && (
              <DateTimePicker
                value={activePicker === "start" ? tempStartDate : tempEndDate}
                mode="date"
                display={Platform.OS === "ios" ? "spinner" : "default"}
                onChange={handleDateChange}
              />
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f3f4f6",
    paddingTop: 44,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "white",
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
  },
  cancelButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: "white",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },
  cancelButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#111827",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#111827",
  },
  scrollView: {
    flex: 1,
  },
  scrollViewContent: {
    padding: 16,
    gap: 12,
  },
  mainCard: {
    backgroundColor: "white",
    borderRadius: 12,
    padding: 16,
    gap: 16,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
  },
  iconPlaceholder: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#e5e7eb",
    marginRight: 12,
  },
  inputText: {
    flex: 1,
    fontSize: 16,
    color: "#111827",
    fontWeight: "500",
  },
  inputTextSelected: {
    color: "#111827",
  },
  inputTextPlaceholder: {
    color: "#9ca3af",
  },
  arrowIcon: {
    fontSize: 20,
    color: "#6b7280",
    marginLeft: 8,
  },
  dropdownContainer: {
    marginTop: 8,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 10,
    maxHeight: 200,
    overflow: "hidden",
    backgroundColor: "white",
  },
  dropdownScroll: {
    maxHeight: 200,
  },
  dropdownItem: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f3f4f6",
  },
  dropdownItemText: {
    fontSize: 16,
    color: "#111827",
    fontWeight: "500",
  },
  amountSection: {
    marginTop: 8,
  },
  label: {
    fontSize: 14,
    color: "#6b7280",
    marginBottom: 8,
  },
  amountInputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  vndButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: "#f3f4f6",
    borderRadius: 8,
  },
  vndText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#6b7280",
  },
  amountInput: {
    flex: 1,
    fontSize: 24,
    fontWeight: "700",
    color: "#111827",
    paddingVertical: 8,
  },
  calendarIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  repeatCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "white",
    borderRadius: 12,
    padding: 16,
  },
  repeatContent: {
    flex: 1,
  },
  repeatTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#111827",
    marginBottom: 4,
  },
  repeatSubtitle: {
    fontSize: 14,
    color: "#6b7280",
  },
  saveButton: {
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  saveButtonActive: {
    backgroundColor: "#22c55e",
  },
  saveButtonDisabled: {
    backgroundColor: "#9ca3af",
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: "700",
  },
  saveButtonTextActive: {
    color: "white",
  },
  saveButtonTextDisabled: {
    color: "white",
  },
  modalContainer: {
    flex: 1,
    backgroundColor: "#f3f4f6",
    paddingTop: 44,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "white",
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
  },
  modalHeaderBack: {
    fontSize: 28,
    color: "#111827",
    fontWeight: "600",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
  },
  modalDoneText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#10b981",
  },
  modalContent: {
    padding: 16,
    gap: 12,
  },
  modalRow: {
    backgroundColor: "white",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 18,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  modalRowLabel: {
    fontSize: 14,
    color: "#6b7280",
    marginBottom: 4,
  },
  modalRowValue: {
    fontSize: 16,
    fontWeight: "600",
    color: "#111827",
  },
});
