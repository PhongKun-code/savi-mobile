import {
  getDefaultCategoriesApi,
  getUserCategoriesApi,
  updateBudgetCategoryApi,
} from "@/services/api";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import {
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Toast from "react-native-toast-message";

const formatDateShort = (date: Date) =>
  `${String(date.getDate()).padStart(2, "0")}/${String(
    date.getMonth() + 1
  ).padStart(2, "0")}`;

export default function EditBudget() {
  const params = useLocalSearchParams<{
    id?: string;
    name?: string;
    amount?: string;
    startDate?: string;
    endDate?: string;
    defaultCategoryId?: string;
  }>();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [selectedCategory, setSelectedCategory] = useState<{
    kind: "default" | "user";
    id: string;
    name: string;
  } | null>(null);
  const [openCategoryDropdown, setOpenCategoryDropdown] = useState(false);
  const [amountRaw, setAmountRaw] = useState<string>("");
  const [repeatBudget, setRepeatBudget] = useState(false);
  const [startDate, setStartDate] = useState<Date>(new Date());
  const [endDate, setEndDate] = useState<Date>(new Date());
  const [showDateModal, setShowDateModal] = useState(false);
  const [tempStartDate, setTempStartDate] = useState<Date>(new Date());
  const [tempEndDate, setTempEndDate] = useState<Date>(new Date());
  const [activePicker, setActivePicker] = useState<"start" | "end">("start");
  const [showInlinePicker, setShowInlinePicker] = useState(false);

  // Prefill from params
  useEffect(() => {
    const amt = params.amount ? String(params.amount) : "";
    setAmountRaw(amt.replace(/\D+/g, ""));
    if (params.startDate) setStartDate(new Date(String(params.startDate)));
    if (params.endDate) setEndDate(new Date(String(params.endDate)));
    setTempStartDate(params.startDate ? new Date(String(params.startDate)) : new Date());
    setTempEndDate(params.endDate ? new Date(String(params.endDate)) : new Date());
  }, [params.amount, params.startDate, params.endDate]);

  // Fetch categories
  const { data: defaultExpense } = useQuery({
    queryKey: ["default-categories", "EXPENSE"],
    queryFn: async () => (await getDefaultCategoriesApi("EXPENSE")).data as any,
  });
  const { data: userCategories } = useQuery({
    queryKey: ["user-categories"],
    queryFn: async () => (await getUserCategoriesApi()).data as any,
  });

  const allCategories = useMemo(() => {
    const defaults: Array<{ id: string; name: string; type?: string }> = [
      ...((defaultExpense?.data ?? defaultExpense) || []),
    ];
    const users: Array<{ id: string; name: string; type?: string }> =
      (userCategories?.data ?? userCategories) || [];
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

  // Preselect category when data loaded
  useEffect(() => {
    if (!selectedCategory && params.defaultCategoryId && allCategories.length) {
      const found = allCategories.find(
        (c) => c.kind === "default" && c.id === params.defaultCategoryId
      );
      if (found) setSelectedCategory(found);
    }
  }, [params.defaultCategoryId, allCategories, selectedCategory]);

  const displayAmount = useMemo(() => {
    if (!amountRaw) return "0";
    try {
      return Number(amountRaw).toLocaleString("vi-VN");
    } catch {
      return amountRaw;
    }
  }, [amountRaw]);

  const periodLabel = `${formatDateShort(startDate)} - ${formatDateShort(
    endDate
  )}`;

  const isFormValid = Boolean(params.id) && selectedCategory && !!amountRaw;

  const handleOpenDateModal = () => {
    setTempStartDate(startDate);
    setTempEndDate(endDate);
    setShowDateModal(true);
    setShowInlinePicker(Platform.OS === "ios");
  };

  const handleDateChange = (_e: any, date?: Date) => {
    if (!date) {
      if (Platform.OS !== "ios") setShowInlinePicker(false);
      return;
    }
    if (activePicker === "start") setTempStartDate(date);
    else setTempEndDate(date);
    if (Platform.OS !== "ios") setShowInlinePicker(false);
  };

  const applyDate = () => {
    setStartDate(tempStartDate);
    setEndDate(tempEndDate);
    setShowDateModal(false);
    setShowInlinePicker(false);
  };

  const { mutate: submit, isPending } = useMutation({
    mutationFn: async () => {
      if (!params.id) throw new Error("Missing id");

      const start = new Date(startDate);
      start.setHours(0, 0, 0, 0);
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);

      const payload: any = {
        amount: Number(amountRaw),
        startDate: start.toISOString(),
        endDate: end.toISOString(),
      };
      if (selectedCategory?.kind === "default")
        payload.defaultCategoryId = selectedCategory.id;
      else if (selectedCategory)
        payload.userCategoryId = selectedCategory.id;

      return (await updateBudgetCategoryApi(params.id, payload)).data;
    },
    onSuccess: () => {
      Toast.show({ type: "success", text1: "Budget updated" });
      queryClient.invalidateQueries({ queryKey: ["budget-category"] });
      router.replace("/budgetCategory");
    },
    onError: (e: any) => {
      Toast.show({ type: "error", text1: "Update failed", text2: e?.message });
    },
  });

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.replace("/budgetCategory")} style={styles.cancelButton}>
          <Text style={styles.cancelText}>Hủy bỏ</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Chỉnh sửa hạn mức</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, gap: 12 }}>
        <View style={styles.card}>
          {/* Category */}
          <TouchableOpacity
            onPress={() => setOpenCategoryDropdown((v) => !v)}
            style={styles.inputRow}
          >
            <View style={styles.iconPlaceholder} />
            <Text style={styles.inputText}>
              {selectedCategory?.name || "Select category"}
            </Text>
            <Text style={styles.arrow}>›</Text>
          </TouchableOpacity>
          {openCategoryDropdown && (
            <View style={styles.dropdown}>
              <ScrollView style={{ maxHeight: 220 }}>
                {allCategories.map((c) => (
                  <TouchableOpacity
                    key={`${c.kind}-${c.id}`}
                    onPress={() => {
                      setSelectedCategory(c);
                      setOpenCategoryDropdown(false);
                    }}
                    style={styles.dropdownItem}
                  >
                    <Text style={styles.dropdownText}>{c.name}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          {/* Amount */}
          <View>
            <Text style={styles.label}>Số tiền</Text>
            <View style={styles.amountRow}>
              <View style={styles.vndBtn}><Text style={styles.vndText}>VND</Text></View>
              <TextInput
                style={styles.amountInput}
                keyboardType="numeric"
                value={displayAmount}
                onChangeText={(t) => setAmountRaw((t || "").replace(/\D+/g, ""))}
                placeholder="0"
                placeholderTextColor="#111827"
              />
            </View>
          </View>

          {/* Period */}
          <TouchableOpacity style={styles.inputRow} onPress={handleOpenDateModal}>
            <Text style={styles.calendar}>📅</Text>
            <Text style={styles.inputText}>{periodLabel}</Text>
            <Text style={styles.arrow}>›</Text>
          </TouchableOpacity>

          {/* Repeat (kept for parity) */}
          <View style={styles.repeatRow}>
            <View>
              <Text style={styles.repeatTitle}>Lặp lại ngân sách này</Text>
              <Text style={styles.repeatHint}>Ngân sách sẽ tự động gia hạn.</Text>
            </View>
            <Switch value={repeatBudget} onValueChange={setRepeatBudget} />
          </View>
        </View>

        <TouchableOpacity
          style={[styles.saveBtn, isFormValid ? styles.saveBtnActive : styles.saveBtnDisabled]}
          disabled={!isFormValid || isPending}
          onPress={() => submit()}
        >
          <Text style={[styles.saveText, { color: "white" }]}>{isPending ? "Đang lưu..." : "Lưu"}</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Date modal */}
      <Modal visible={showDateModal} animationType="slide" onRequestClose={() => setShowDateModal(false)}>
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setShowDateModal(false)}>
              <Text style={styles.modalBack}>‹</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Custom</Text>
            <TouchableOpacity onPress={applyDate}>
              <Text style={styles.modalDone}>Done</Text>
            </TouchableOpacity>
          </View>
          <View style={{ padding: 16, gap: 12 }}>
            <TouchableOpacity style={styles.modalRow} onPress={() => { setActivePicker("start"); setShowInlinePicker(true); }}>
              <View>
                <Text style={styles.modalLabel}>Starting date</Text>
                <Text style={styles.modalValue}>{formatDateShort(tempStartDate)}</Text>
              </View>
              <Text style={styles.arrow}>›</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.modalRow} onPress={() => { setActivePicker("end"); setShowInlinePicker(true); }}>
              <View>
                <Text style={styles.modalLabel}>End date</Text>
                <Text style={styles.modalValue}>{formatDateShort(tempEndDate)}</Text>
              </View>
              <Text style={styles.arrow}>›</Text>
            </TouchableOpacity>
            {showInlinePicker && (
              <DateTimePicker
                value={activePicker === "start" ? tempStartDate : tempEndDate}
                mode="date"
                display={Platform.OS === "ios" ? "spinner" : "default"}
                onChange={handleDateChange}
              />)
            }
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
    paddingTop: 44 },
  header: { 
    flexDirection: "row", 
    alignItems: "center", 
    justifyContent: "space-between", 
    paddingHorizontal: 16, 
    paddingVertical: 12 },

  cancelButton: { 
    paddingHorizontal: 12, 
    paddingVertical: 6, 
    backgroundColor: "white", 
    borderRadius: 8, 
    borderWidth: 1, 
    borderColor: "#e5e7eb" },

  cancelText: { 
    fontSize: 14, 
    fontWeight: "600", 
    color: "#111827" },

  headerTitle: { 
    fontSize: 18, 
    fontWeight: "800", 
    color: "#111827" },

  card: { 
    backgroundColor: "white", 
    borderRadius: 12, 
    padding: 16, 
    gap: 16 },

  inputRow: { 
    flexDirection: "row", 
    alignItems: "center", 
    paddingVertical: 12 },

  dropdown: { 
    backgroundColor: 'white',
    borderRadius: 8,
    marginTop: 8, 
    borderWidth: 1,
    borderColor: '#e5e7eb', 
    maxHeight: 300,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },

  dropdownItem: { 
    paddingVertical: 10, 
    paddingHorizontal: 12 },

  dropdownText: { 
    fontSize: 16, 
    color: "#111827" },

  iconPlaceholder: { 
    width: 32, 
    height: 32, 
    borderRadius: 16, 
    backgroundColor: "#e5e7eb", 
    marginRight: 12 },

  inputText: { 
    flex: 1, 
    fontSize: 16, 
    color: "#111827", 
    fontWeight: "500" },

  arrow: { 
    fontSize: 20, 
    color: "#6b7280" },

  label: { 
    fontSize: 14, 
    color: "#6b7280", 
    marginBottom: 8 },

  amountRow: { 
    flexDirection: "row", 
    alignItems: "center", 
    gap: 12 },

  vndBtn: { 
    paddingHorizontal: 12, 
    paddingVertical: 8, 
    backgroundColor: "#f3f4f6", 
    borderRadius: 8 },

  vndText: { 
    fontSize: 14, 
    fontWeight: "600", 
    color: "#6b7280" },

  amountInput: { 
    flex: 1, 
    fontSize: 24, 
    fontWeight: "700", 
    color: "#111827", 
    paddingVertical: 8 },

  calendar: { 
    fontSize: 20, 
    marginRight: 12 },

  repeatRow: { 
    flexDirection: "row", 
    alignItems: "center", 
    justifyContent: "space-between" },
  repeatTitle: { 
    fontSize: 16, 
    fontWeight: "600",
    color: "#111827" },
  repeatHint: { 
    fontSize: 14, 
    color: "#6b7280", 
    marginTop: 4 },

  saveBtn: { 
    height: 52, 
    borderRadius: 12, 
    alignItems: "center", 
    justifyContent: "center" },

  saveBtnActive: { 
    backgroundColor: "#22c55e" },

  saveBtnDisabled: { 
    backgroundColor: "#9ca3af" },

  saveText: { 
    fontSize: 16, 
    fontWeight: "700" },

  modalContainer: { 
    flex: 1, 
    backgroundColor: "#f3f4f6", 
    paddingTop: 44 },

  modalHeader: { 
    flexDirection: "row", 
    alignItems: "center", 
    justifyContent: "space-between", 
    paddingHorizontal: 16, 
    paddingVertical: 12, 
    backgroundColor: "white", 
    borderBottomWidth: 1, 
    borderBottomColor: "#e5e7eb" },

  modalBack: { 
    fontSize: 26, 
    color: "#111827" },

  modalTitle: { 
    fontSize: 18, 
    fontWeight: "700", 
    color: "#111827" },

  modalDone: { 
    fontSize: 16, 
    fontWeight: "600", 
    color: "#10b981" },

  modalRow: { 
    backgroundColor: "white", 
    borderRadius: 12, 
    paddingHorizontal: 16, 
    paddingVertical: 18, 
    flexDirection: "row", 
    justifyContent: "space-between", 
    alignItems: "center" },

  modalLabel: { 
    fontSize: 14, 
    color: "#6b7280", 
    marginBottom: 4 },

  modalValue: { 
    fontSize: 16, 
    fontWeight: "600", 
    color: "#111827" },
    
});

