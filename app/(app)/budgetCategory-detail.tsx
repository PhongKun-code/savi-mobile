import { deleteBudgetCategoryApi, getBudgetCategoryTransactionsApi } from "@/services/api";
import { Feather } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import Toast from "react-native-toast-message";

// --- CONSTANTS ---
const COLORS = {
  primary: "#10B981",
  background: "#F3F4F6",
  card: "#FFFFFF",
  textMain: "#1F2937",
  textSub: "#6B7280",
  success: "#22c55e",   // Xanh (Ổn định)
  warning: "#f59e0b",   // Cam/Vàng (Cảnh báo > 90%)
  danger: "#ef4444",    // Đỏ (Vượt quá)
  border: "#E5E7EB",
};

const formatCurrency = (value: number) =>
  value.toLocaleString("vi-VN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }) + " ₫";

const formatDateLong = (dateString?: string) => {
  if (!dateString) return "--";
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  } catch {
    return dateString;
  }
};

export default function BudgetCategoryDetail() {
  const params = useLocalSearchParams<{
    id?: string;
    name?: string;
    amount?: string;
    usage?: string;
    startDate?: string;
    endDate?: string;
    defaultCategoryId?: string;
    userCategoryId?: string;
  }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);

  // 1. Fetch fresh data from API
  const { data: apiData, isLoading, refetch } = useQuery({
    queryKey: ["budget-detail", params.id],
    queryFn: async () => {
      if (!params.id) throw new Error("Thiếu ID");
      return (await getBudgetCategoryTransactionsApi(params.id)).data;
    },
    enabled: !!params.id,
    refetchOnMount: true,
  });

  const budget = apiData?.data?.budget;

  // 2. Refresh handler
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  // 3. Calculate display values (prefer API data over params)
  const amount = Number(budget?.amount ?? params.amount ?? 0);
  const usage = Number(budget?.usage ?? params.usage ?? 0);
  
  const remaining = amount - usage;
  const percentage = amount > 0 ? (usage / amount) * 100 : 0;
  const ratio = Math.min(percentage / 100, 1);
  
  // Logic xác định màu sắc (Xanh / Vàng / Đỏ)
  const statusInfo = useMemo(() => {
    // Nếu Backend có trả về status thì dùng, không thì tự tính theo %
    if (budget?.status === 'EXCEEDED' || percentage >= 100) {
      return { color: COLORS.danger, label: "Đã chi quá mức", status: 'EXCEEDED' };
    } else if (budget?.status === 'WARNING' || percentage >= 90) {
      return { color: COLORS.warning, label: "Sắp hết hạn mức", status: 'WARNING' };
    } else {
      return { color: COLORS.success, label: "Còn lại", status: 'NORMAL' };
    }
  }, [budget, percentage]);

  const { mutate: deleteBudget, isPending } = useMutation({
    mutationFn: async () => {
      if (!params.id) throw new Error("Thiếu ID hạn mức");
      return (await deleteBudgetCategoryApi(params.id)).data;
    },
    onSuccess: () => {
      Toast.show({ type: "success", text1: "Đã xóa hạn mức" });
      queryClient.invalidateQueries({ queryKey: ["budget-category"] });
      router.back();
    },
    onError: (e: any) => {
      Toast.show({
        type: "Lỗi",
        text1: "Xóa thất bại",
        text2: e?.message || "Vui lòng thử lại",
      });
    },
  });
  
  const handleDeleteConfirm = () => {
    Alert.alert("Xác nhận xóa", "Bạn có chắc chắn muốn xóa ngân sách này không?", [
      { text: "Hủy", style: "cancel" },
      { text: "Xóa", style: "destructive", onPress: () => deleteBudget() }
    ]);
  };

  // Display name, dates from API if available
  const name = budget?.category?.name || budget?.defaultCategory?.name || params.name || "Budget";
  const startDate = budget?.startDate || params.startDate;
  const endDate = budget?.endDate || params.endDate;
  const defaultCategoryId = budget?.defaultCategoryId || params.defaultCategoryId;
  const userCategoryId = budget?.categoryId || params.userCategoryId;

  if (isLoading && !budget && !params.amount) {
     return <View style={[styles.container, { justifyContent: "center", alignItems: "center" }]}><ActivityIndicator size="large" color="#10b981"/></View>;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Chi tiết hạn mức</Text>
        <TouchableOpacity
          onPress={() =>
            router.push({
              pathname: "/edit-budget",
              params: {
                id: params.id ?? "",
                name: name,
                amount: String(amount),
                startDate: startDate ?? "",
                endDate: endDate ?? "",
                defaultCategoryId: defaultCategoryId ?? "",
                userCategoryId: userCategoryId ?? "",
              },
            })
          }
          style={styles.editButton}
        >
          <Text style={styles.editText}>Chỉnh sửa</Text>
        </TouchableOpacity>
      </View>

      <ScrollView 
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#10b981"]} tintColor="#10b981" />
        }
      >
        <View style={styles.card}>
          <View style={styles.titleRow}>
             <View style={[styles.iconBox, { backgroundColor: statusInfo.color }]}>
                <Feather 
                    name={statusInfo.status === "NORMAL" ? "target" : "alert-triangle"} 
                    size={24} 
                    color="white" 
                />
             </View>
             <View style={{flex: 1}}>
                <Text style={styles.cardLabel}>Hạn mức cho</Text>
                <Text style={styles.cardTitle}>{name}</Text>
             </View>
          </View>

          {/* Hiển thị thông báo nếu có cảnh báo */}
          {statusInfo.status !== 'NORMAL' && (
              <View style={[styles.alertBox, { backgroundColor: statusInfo.status === 'EXCEEDED' ? '#FEE2E2' : '#FEF3C7' }]}>
                  <Feather name="info" size={16} color={statusInfo.color} />
                  <Text style={[styles.alertText, { color: statusInfo.color }]}>
                      {budget?.message || (statusInfo.status === 'EXCEEDED' ? "Đã vượt quá hạn mức!" : "Đã sử dụng trên 90% hạn mức!")}
                  </Text>
              </View>
          )}

          <View style={styles.divider} />

          <Text style={styles.amountLabel}>Tổng ngân sách</Text>
          <Text style={styles.amountText}>{formatCurrency(amount)}</Text>
          
          <View style={styles.rowBetween}>
            <View>
              <Text style={styles.subLabel}>Đã chi</Text>
              <Text style={styles.subValue}>{formatCurrency(usage)}</Text>
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <Text
                style={[styles.subLabel, { color: statusInfo.color }]}
              >
                {statusInfo.label}
              </Text>
              <Text
                style={[styles.subValue, { color: statusInfo.color }]}
              >
                {formatCurrency(Math.abs(remaining))}
              </Text>
            </View>
          </View>
          <View style={styles.progressBarContainer}>
            <View
              style={[
                styles.progressBar,
                {
                  width: `${Math.min(ratio * 100, 100)}%`,
                  backgroundColor: statusInfo.color,
                },
              ]}
            />
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoIcon}>📅</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.infoLabel}>
                {formatDateLong(startDate)} - {formatDateLong(endDate)}
              </Text>
              <Text style={styles.infoSubtle}>Khoảng thời gian</Text>
            </View>
          </View>
        </View>

        <View style={styles.buttonsContainer}>
          <TouchableOpacity
            style={[styles.actionButton, styles.transactionsButton]}
            onPress={() =>
              router.push({
                pathname: "/budgetCategory-transactions",
                params: {
                  id: params.id ?? "",
                  name: name,
                },
              })
            }
          >
            <Text style={[styles.actionButtonText, { color: "#16a34a" }]}>Danh sách giao dịch</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, styles.deleteButton]}
            onPress={handleDeleteConfirm}
            disabled={isPending}
          >
            <Text style={[styles.actionButtonText, { color: "#ef4444" }]}>
              {isPending ? "Đang xóa..." : "Xóa hạn mức"}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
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
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#f3f4f6",
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "white",
    alignItems: "center",
    justifyContent: "center",
  },
  backText: {
    fontSize: 22,
    color: "#111827",
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
  },
  editButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: "white",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },
  editText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#111827",
  },
  content: {
    padding: 16,
    gap: 16,
  },
  card: {
    backgroundColor: "white",
    borderRadius: 20,
    padding: 20,
    gap: 16,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  iconBox: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  cardLabel: { fontSize: 13, color: COLORS.textSub },
  cardTitle: { fontSize: 20, fontWeight: "700", color: "#111827" },
  alertBox: { flexDirection: 'row', alignItems: 'center', padding: 10, borderRadius: 8, gap: 8, marginBottom: 12 },
  alertText: { fontSize: 13, fontWeight: '600', flex: 1 },
  amountText: {
    fontSize: 32,
    fontWeight: "800",
    color: "#111827",
  },
  amountLabel: { fontSize: 13, color: COLORS.textSub, textAlign: 'center', marginBottom: 4 },
  divider: { height: 1, backgroundColor: '#F3F4F6', marginBottom: 16 },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  subLabel: {
    fontSize: 14,
    color: "#6b7280",
  },
  subValue: {
    fontSize: 16,
    fontWeight: "600",
    color: "#111827",
  },
  overspentLabel: {
    color: "#ef4444",
  },
  overspentValue: {
    color: "#ef4444",
  },
  remainingLabel: {
    color: "#10b981",
  },
  remainingValue: {
    color: "#10b981",
  },
  progressBarContainer: {
    height: 10,
    backgroundColor: "#e5e7eb",
    borderRadius: 5,
    overflow: "hidden",
  },
  progressBar: {
    height: "100%",
    borderRadius: 5,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  infoIcon: {
    fontSize: 18,
  },
  infoLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: "#111827",
  },
  infoSubtle: {
    fontSize: 13,
    color: "#6b7280",
    marginTop: 2,
  },
  buttonsContainer: {
    gap: 12,
    marginTop: 12,
  },
  actionButton: {
    height: 52,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "white",
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: "600",
  },
  transactionsButton: {
    borderColor: "#bbf7d0",
  },
  deleteButton: {
    borderColor: "#fecaca",
  },
});