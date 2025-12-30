import {
  getDefaultCategoriesApi,
  getUserCategoriesApi,
  updateTransactionApi,
} from "@/services/api";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import {
  Modal,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Toast from "react-native-toast-message";

export default function TransactionEdit() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    id?: string;
    amount?: string;
    note?: string;
    type?: string;
    categoryName?: string;
    date?: string;
    image?: string;
  }>();
  const queryClient = useQueryClient();

  const [amountRaw, setAmountRaw] = useState<string>(() => {
    const initial = params.amount ? String(params.amount) : "";
    return initial.replace(/\D+/g, "");
  });
  const displayAmount = useMemo(() => {
    if (!amountRaw) return "";
    try {
      return Number(amountRaw).toLocaleString("vi-VN");
    } catch {
      return amountRaw;
    }
  }, [amountRaw]);
  const [note, setNote] = useState<string>(
    params.note ? String(params.note) : ""
  );

  // Date state
  const [selectedDate, setSelectedDate] = useState<Date>(() => {
    try {
      return params.date ? new Date(String(params.date)) : new Date();
    } catch {
      return new Date();
    }
  });
  const [showDateModal, setShowDateModal] = useState(false);
  const [tempDate, setTempDate] = useState<Date>(() => selectedDate);
  const [showInlinePicker, setShowInlinePicker] = useState(false);

  const [type, setType] = useState<"EXPENSE" | "INCOME">(
    params.type === "INCOME" || params.type === "EXPENSE"
      ? (params.type as any)
      : "EXPENSE"
  );

  const [selectedCategory, setSelectedCategory] = useState<{
    kind: "default" | "user";
    id: string;
    name: string;
    type?: "EXPENSE" | "INCOME";
  } | null>(null);
  const [openDropdown, setOpenDropdown] = useState(false);

  // Update state when params change
  useEffect(() => {
    // Update amount
    const initialAmount = params.amount ? String(params.amount) : "";
    setAmountRaw(initialAmount.replace(/\D+/g, ""));

    // Update note
    setNote(params.note ? String(params.note) : "");

    // Update type
    if (params.type === "INCOME" || params.type === "EXPENSE") {
      setType(params.type as "EXPENSE" | "INCOME");
    }
  }, [params.id, params.amount, params.note, params.type]);

  // Reset selected category when transaction ID changes (different transaction)
  useEffect(() => {
    setSelectedCategory(null);
  }, [params.id]);

  // Fetch categories
  const { data: defaultExpense } = useQuery({
    queryKey: ["default-categories", "EXPENSE"],
    queryFn: async () => (await getDefaultCategoriesApi("EXPENSE")).data as any,
  });
  const { data: defaultIncome } = useQuery({
    queryKey: ["default-categories", "INCOME"],
    queryFn: async () => (await getDefaultCategoriesApi("INCOME")).data as any,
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
    }> = [
      ...((defaultExpense?.data ?? defaultExpense) || []),
      ...((defaultIncome?.data ?? defaultIncome) || []),
    ];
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
      ...users.map((c) => ({
        kind: "user" as const,
        id: String((c as any).id),
        name: (c as any).name,
        type: (c as any).type,
      })),
    ];
    return list.filter((c) => c.type === type);
  }, [defaultExpense, defaultIncome, userCategories, type]);

  // Set selected category from params.categoryName when categories are loaded or params change
  useEffect(() => {
    if (params.categoryName && allCategories.length > 0) {
      const foundCategory = allCategories.find(
        (c) => c.name === params.categoryName
      );
      if (foundCategory) {
        setSelectedCategory(foundCategory);
      } else {
        // If category not found, reset to null
        setSelectedCategory(null);
      }
    } else if (!params.categoryName) {
      // If no categoryName in params, reset to null
      setSelectedCategory(null);
    }
  }, [params.categoryName, allCategories]);

  const { mutate: save, isPending } = useMutation({
    mutationFn: async () => {
      if (!params.id) throw new Error("Missing transaction id");
      const payload: {
        amount?: number;
        note?: string;
        type?: "EXPENSE" | "INCOME";
        categoryId?: string;
        defaultCategoryId?: string;
        userCategoryId?: string;
        date?: string;
      } = {};
      if (amountRaw !== "") payload.amount = Number(amountRaw);
      if (note !== undefined) payload.note = note;
      // Type is fixed (not editable), still include original type for safety
      if (type) payload.type = type;
      if (selectedCategory) {
        if (selectedCategory.kind === "default")
          payload.defaultCategoryId = selectedCategory.id;
        if (selectedCategory.kind === "user")
          payload.categoryId = selectedCategory.id;
      }
      // attach date
      payload.date = selectedDate.toISOString();
      return (await updateTransactionApi(params.id, payload)).data;
    },
    onSuccess: () => {
      Toast.show({ type: "success", text1: "Đã cập nhật" });
      // refresh lists
      queryClient.invalidateQueries({ queryKey: ["transactions-list"] });
      queryClient.invalidateQueries({ queryKey: ["transactions-today"] });
      queryClient.invalidateQueries({ queryKey: ["wallet"] });
      // Navigate back to transaction detail with updated data
      router.push({
        pathname: "/transaction-detail",
        params: {
          id: params.id,
          amount: String(amountRaw),
          note: note,
          type: type,
          categoryName: selectedCategory?.name || params.categoryName || "",
          date: selectedDate.toISOString(),
          image: params.image,
        },
      });
    },
    onError: (e: any) => {
      Toast.show({
        type: "error",
        text1: "Cập nhật thất bại",
        text2: e?.message,
      });
    },
  });

  const handleBack = () => {
    router.push({
      pathname: "/transaction-detail",
      params: {
        id: params.id,
        amount: params.amount,
        note: params.note,
        type: params.type,
        categoryName: params.categoryName,
        date: params.date,
        image: params.image,
      },
    });
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#f3f4f6" }}>
      {/* Header */}
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          paddingHorizontal: 16,
          paddingTop: 22,
          paddingBottom: 12,
          backgroundColor: "#f3f4f6",
        }}
      >
        <TouchableOpacity
          onPress={handleBack}
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: "#e5e7eb",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{ fontSize: 20, color: "#111827" }}>‹</Text>
        </TouchableOpacity>
        <Text style={{ fontSize: 18, fontWeight: "800", color: "#111827" }}>
          Sửa giao dịch
        </Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 16, gap: 12 }}
      >

      {/* Amount */}
      <View
        style={{
          backgroundColor: "white",
          borderRadius: 12,
          padding: 12,
          borderWidth: 1,
          borderColor: "#e5e7eb",
        }}
      >
        <Text style={{ color: "#6b7280", marginBottom: 6 }}>Số tiền</Text>
        <TextInput
          keyboardType="numeric"
          placeholder="0"
          placeholderTextColor="#000"
          value={displayAmount}
          onChangeText={(t) => setAmountRaw((t || "").replace(/\D+/g, ""))}
          style={{
            borderWidth: 1,
            borderColor: "#e5e7eb",
            borderRadius: 10,
            paddingHorizontal: 12,
            height: 44,
          }}
        />
      </View>

      {/* Date picker */}
      <View
        style={{
          backgroundColor: "white",
          borderRadius: 12,
          padding: 12,
          borderWidth: 1,
          borderColor: "#e5e7eb",
        }}
      >
        <Text style={{ color: "#6b7280", marginBottom: 10 }}>Ngày</Text>
        <TouchableOpacity
          onPress={() => {
            setTempDate(selectedDate);
            setShowDateModal(true);
            setShowInlinePicker(Platform.OS === "ios");
          }}
          style={{
            borderWidth: 1,
            borderColor: "#e5e7eb",
            borderRadius: 10,
            paddingHorizontal: 12,
            height: 44,
            justifyContent: "center",
          }}
        >
          <Text style={{ fontWeight: "700", color: "#111827" }}>
            {(() => {
              try {
                return selectedDate.toLocaleDateString("vi-VN");
              } catch {
                return "Chọn ngày";
              }
            })()}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Category picker */}
      <View
        style={{
          backgroundColor: "white",
          borderRadius: 12,
          padding: 12,
          borderWidth: 1,
          borderColor: "#e5e7eb",
        }}
      >
        <Text style={{ color: "#6b7280", marginBottom: 10 }}>Danh mục</Text>
        <TouchableOpacity
          onPress={() => setOpenDropdown((v) => !v)}
          style={{
            borderWidth: 1,
            borderColor: "#e5e7eb",
            borderRadius: 10,
            paddingHorizontal: 12,
            height: 44,
            justifyContent: "center",
          }}
        >
          <Text style={{ fontWeight: "700", color: "#111827" }}>
            {selectedCategory?.name || params.categoryName || "Chọn danh mục"}
          </Text>
        </TouchableOpacity>
        {openDropdown && (
          <View
            style={{
              marginTop: 8,
              borderWidth: 1,
              borderColor: "#e5e7eb",
              borderRadius: 10,
              maxHeight: 300,
              overflow: "hidden",
            }}
          >
            <ScrollView
              nestedScrollEnabled={true}
              showsVerticalScrollIndicator={true}
              style={{ maxHeight: 220 }}
              keyboardShouldPersistTaps="handled"
            >
              {allCategories.map((c) => (
                <TouchableOpacity
                  key={`${c.kind}-${c.id}`}
                  onPress={() => {
                    setSelectedCategory(c);
                    setOpenDropdown(false);
                  }}
                  style={{ paddingHorizontal: 12, paddingVertical: 12 }}
                >
                  <Text style={{ color: "#111827", fontWeight: "600" }}>
                    {c.name}
                  </Text>
                  <Text style={{ color: "#6b7280", marginTop: 2 }}>
                    {c.type === "INCOME" ? "Thu nhập" : "Chi tiêu"} •{" "}
                    {c.kind === "default" ? "Mặc định" : "Cá nhân"}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}
      </View>

      {/* Note */}
      <View
        style={{
          backgroundColor: "white",
          borderRadius: 12,
          padding: 12,
          borderWidth: 1,
          borderColor: "#e5e7eb",
        }}
      >
        <Text style={{ color: "#6b7280", marginBottom: 6 }}>Ghi chú</Text>
        <TextInput
          placeholder="Nhập ghi chú"
          placeholderTextColor="#000"
          value={note}
          onChangeText={setNote}
          style={{
            borderWidth: 1,
            borderColor: "#e5e7eb",
            borderRadius: 10,
            paddingHorizontal: 12,
            height: 44,
          }}
        />
      </View>

      <View style={{ height: 8 }} />

      <TouchableOpacity
        onPress={() => save()}
        disabled={isPending}
        style={{
          height: 48,
          borderRadius: 10,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#10b981",
          opacity: isPending ? 0.6 : 1,
        }}
      >
        <Text style={{ color: "white", fontWeight: "800" }}>Lưu</Text>
      </TouchableOpacity>
      </ScrollView>
      {/* Date Modal */}
      <Modal
        visible={showDateModal}
        animationType="slide"
        onRequestClose={() => setShowDateModal(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: "#f3f4f6",
            paddingTop: 44,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingHorizontal: 16,
              paddingVertical: 12,
              backgroundColor: "white",
              borderBottomWidth: 1,
              borderBottomColor: "#e5e7eb",
            }}
          >
            <TouchableOpacity onPress={() => setShowDateModal(false)}>
              <Text style={{ fontSize: 26, color: "#111827" }}>‹</Text>
            </TouchableOpacity>
            <Text style={{ fontSize: 18, fontWeight: "700" }}>Chọn ngày</Text>
            <TouchableOpacity
              onPress={() => {
                setSelectedDate(tempDate);
                setShowDateModal(false);
                setShowInlinePicker(false);
              }}
            >
              <Text style={{ fontSize: 16, fontWeight: "600", color: "#10b981" }}>
                Done
              </Text>
            </TouchableOpacity>
          </View>
          <View style={{ padding: 16 }}>
            <TouchableOpacity
              style={{
                backgroundColor: "white",
                borderRadius: 12,
                paddingHorizontal: 16,
                paddingVertical: 18,
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
              }}
              onPress={() => setShowInlinePicker(true)}
            >
              <Text style={{ fontSize: 16, fontWeight: "600", color: "#111827" }}>
                {(() => {
                  try {
                    return tempDate.toLocaleDateString("vi-VN");
                  } catch {
                    return "";
                  }
                })()}
              </Text>
              <Text style={{ color: "#6b7280" }}>›</Text>
            </TouchableOpacity>
            {showInlinePicker && (
              <DateTimePicker
                value={tempDate}
                mode="date"
                display={Platform.OS === "ios" ? "spinner" : "default"}
                onChange={(_e, d) => {
                  if (d) setTempDate(d);
                  if (Platform.OS !== "ios") setShowInlinePicker(false);
                }}
              />
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}
