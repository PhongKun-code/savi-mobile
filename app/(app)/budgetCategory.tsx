import { getBudgetCategoriesApi } from "@/services/api";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import React, { useMemo } from "react";
import {
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

type BudgetItem = {
  id: string;
  amount: string | number;
  usage?: string | number;
  startDate?: string;
  endDate?: string;
  defaultCategory?: { name?: string } | null;
  category?: { name?: string } | null;
  status?: 'NORMAL' | 'WARNING' | 'EXCEEDED'; 
  percentage?: number;
  message?: string;
};

const formatCurrency = (value: number) =>
  value.toLocaleString("vi-VN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });

const formatDateShort = (date: Date) =>
  `${String(date.getDate()).padStart(2, "0")}/${String(
    date.getMonth() + 1
  ).padStart(2, "0")}`;

export default function BudgetCategory() {
  const router = useRouter();

  const { data, isFetching, refetch } = useQuery({
    queryKey: ["budget-category"],
    queryFn: async () => (await getBudgetCategoriesApi()).data as any,
  });

  const budgets: BudgetItem[] = useMemo(() => {
    if (!data) return [];
    if (Array.isArray(data?.data)) return data.data as BudgetItem[];
    if (Array.isArray(data)) return data as BudgetItem[];
    return [];
  }, [data]);

  const summary = useMemo(() => {
    if (!budgets.length) {
      return {
        totalBudget: 0,
        totalSpent: 0,
        amountLeft: 0,
        dateRangeLabel: "No budgets",
        daysRemainingLabel: "0 days",
      };
    }

    const totalBudget = budgets.reduce(
      (sum, b) => sum + Number(b.amount ?? 0),
      0
    );
    const totalSpent = budgets.reduce(
      (sum, b) => sum + Number(b.usage ?? 0),
      0
    );
    const amountLeft = totalBudget - totalSpent;

    const startDates = budgets
      .map((b) => (b.startDate ? new Date(b.startDate) : null))
      .filter(Boolean) as Date[];
    const endDates = budgets
      .map((b) => (b.endDate ? new Date(b.endDate) : null))
      .filter(Boolean) as Date[];

    const earliestStart = startDates.length
      ? new Date(Math.min(...startDates.map((d) => d.getTime())))
      : null;
    const latestEnd = endDates.length
      ? new Date(Math.max(...endDates.map((d) => d.getTime())))
      : null;

    const today = new Date();
    const msPerDay = 1000 * 60 * 60 * 24;
    const daysRemaining = latestEnd
      ? Math.max(
          0,
          Math.ceil((latestEnd.getTime() - today.getTime()) / msPerDay)
        )
      : 0;

    const dateRangeLabel =
      earliestStart && latestEnd
        ? `${formatDateShort(earliestStart)} - ${formatDateShort(latestEnd)}`
        : "Custom period";

    return {
      totalBudget,
      totalSpent,
      amountLeft,
      dateRangeLabel,
      daysRemainingLabel: `${daysRemaining} day${
        daysRemaining === 1 ? "" : "s"
      }`,
    };
  }, [budgets]);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <Text style={styles.backButtonText}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Ngân sách chi tiêu</Text>
        <View style={styles.headerIcons}></View>
      </View>

      {/* Month Selector */}
      {/* <View style={styles.monthSelectorContainer}>
        <View style={styles.monthSelectorTab}>
          <Text style={styles.monthSelectorTextSelected}>Tháng này</Text>
          <View style={styles.monthSelectorUnderline} />
        </View>
        <Text style={styles.monthSelectorDateRange}>
          {summary.dateRangeLabel}
        </Text>
      </View> */}

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollViewContent}
        refreshControl={
          <RefreshControl refreshing={isFetching} onRefresh={refetch} />
        }
      >
        {/* Main Budget Summary Card */}
        <View style={styles.summaryCard}>
          <Text style={styles.summaryCardTitle}>Số tiền bạn có thể dùng</Text>
          <View style={styles.amountDisplayRow}>
            <View style={styles.progressIndicator} />
            <Text style={styles.amountValue}>
              {formatCurrency(summary.amountLeft)}
            </Text>
          </View>
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>
                {formatCurrency(summary.totalBudget)}
              </Text>
              <Text style={styles.statLabel}>Tổng hạn mức</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>
                {formatCurrency(summary.totalSpent)}
              </Text>
              <Text style={styles.statLabel}>Tổng mức chi tiêu</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>
                {" "}
                {summary.daysRemainingLabel}
              </Text>
              <Text style={styles.statLabel}>Số dư còn lại</Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.createBudgetButton}
            onPress={() => router.push("/add-budget")}
          >
            <Text style={styles.createBudgetButtonText}>Tạo hạn mức</Text>
          </TouchableOpacity>
        </View>

        {/* Budget Category List */}
        <View style={styles.categoryList}>
          {!budgets.length ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateText}>
                Bạn chưa có hạn mức chi tiêu nào. Nhấn "Tạo hạn mức" để bắt đầu.
              </Text>
            </View>
          ) : (
            budgets.map((budget) => {
              const amount = Number(budget.amount ?? 0);
              const usage = Number(budget.usage ?? 0);
              const remaining = amount - usage;
              const ratio = amount > 0 ? Math.min(usage / amount, 1) : 0;
              const percentageRaw = amount > 0 ? (usage / amount) * 100 : 0;

              // --- LOGIC MÀU SẮC TRẠNG THÁI ---
              let statusColor = "#10b981"; // Xanh (Mặc định)
              let statusText = "Còn lại";

              // Ưu tiên dùng status từ Backend, nếu không có thì tự tính
              if (budget.status === 'EXCEEDED' || percentageRaw >= 100) {
                  statusColor = "#ef4444"; // Đỏ
                  statusText = "Vượt quá";
              } else if (budget.status === 'WARNING' || percentageRaw >= 90) {
                  statusColor = "#f59e0b"; // Cam/Vàng
                  statusText = "Cảnh báo";
              }

              const categoryName =
                budget.category?.name ||
                budget.defaultCategory?.name ||
                "Budget";

              return (
                <TouchableOpacity
                  style={[
                    styles.categoryCard,
                    // Thêm viền trái màu trạng thái để dễ nhận biết
                    { borderLeftWidth: 4, borderLeftColor: statusColor }
                  ]}
                  key={budget.id}
                  activeOpacity={0.85}
                  onPress={() =>
                    router.push({
                      pathname: "/budgetCategory-detail",
                      params: {
                        id: String(budget.id),
                        name: categoryName,
                        amount: String(amount),
                        usage: String(usage),
                        startDate: budget.startDate || "",
                        endDate: budget.endDate || "",
                        isOverspent: (remaining < 0).toString(),
                        defaultCategoryId: (budget as any).defaultCategoryId || "",
                        userCategoryId: (budget as any).categoryId || "",
                      },
                    })
                  }
                >
                  <View
                    style={[
                      styles.categoryIconContainer,
                      { backgroundColor: statusColor + '20' }, // Màu nền nhạt (20% opacity)
                    ]}
                  >
                    {/* Nếu có icon riêng thì dùng, không thì dùng icon mặc định */}
                    <Image
                      source={require("../../assets/images/transaction.png")}
                      style={[styles.categoryIcon, { tintColor: statusColor }]}
                    />
                  </View>

                  <View style={styles.categoryDetails}>
                    <View style={styles.categoryHeader}>
                      <Text style={styles.categoryName} numberOfLines={1}>{categoryName}</Text>
                      <Text style={styles.categoryAmount}>
                        {formatCurrency(amount)}
                      </Text>
                    </View>

                    {/* Dòng trạng thái: Còn lại / Vượt quá */}
                    <View style={{flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6}}>
                        <Text style={{ fontSize: 12, color: '#6b7280' }}>
                            Đã chi: {formatCurrency(usage)}
                        </Text>
                        <Text
                          style={{
                            fontSize: 12,
                            fontWeight: "700",
                            color: statusColor,
                          }}
                        >
                          {statusText}: {formatCurrency(Math.abs(remaining))}
                        </Text>
                    </View>
                    
                    {/* Progress Bar */}
                    <View style={styles.progressBarContainer}>
                      <View
                        style={[
                          styles.progressBar,
                          {
                            width: `${ratio * 100}%`,
                            backgroundColor: statusColor, // Thanh màu đổi theo trạng thái
                          },
                        ]}
                      />
                    </View>

                    {/* Hiển thị % */}
                    <Text style={{ fontSize: 10, color: statusColor, textAlign: 'right', marginTop: 4, fontWeight: '600' }}>
                       {Math.round(percentageRaw)}%
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })
          )}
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
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "white",
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
  },
  backButton: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  backButtonText: {
    fontSize: 24,
    color: "#111827",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#111827",
    flex: 1,
    textAlign: "center",
  },
  headerIcons: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    width: 32,
    justifyContent: "flex-end",
  },
  iconButton: {
    width: 24,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  iconText: {
    fontSize: 16,
    color: "#6b7280",
  },
  monthSelectorContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "white",
    marginBottom: 8,
  },
  monthSelectorTab: {
    alignItems: "center",
  },
  monthSelectorTextSelected: {
    fontSize: 16,
    fontWeight: "600",
    color: "#111827",
  },
  monthSelectorUnderline: {
    height: 2,
    width: "100%",
    backgroundColor: "#111827",
    marginTop: 4,
  },
  monthSelectorDateRange: {
    fontSize: 14,
    color: "#6b7280",
  },
  scrollView: {
    flex: 1,
  },
  scrollViewContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  summaryCard: {
    backgroundColor: "white",
    borderRadius: 16,
    padding: 20,
    marginTop: 12,
    marginBottom: 16,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  summaryCardTitle: {
    fontSize: 14,
    color: "#6b7280",
    marginBottom: 12,
  },
  amountDisplayRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },
  progressIndicator: {
    width: 4,
    height: 48,
    backgroundColor: "#22c55e",
    borderRadius: 2,
    marginRight: 12,
  },
  amountValue: {
    fontSize: 36,
    fontWeight: "800",
    color: "#22c55e",
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    width: "100%",
    marginBottom: 24,
    paddingVertical: 16,
  },
  statItem: {
    alignItems: "center",
    flex: 1,
  },
  statValue: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: "#6b7280",
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: "#e5e7eb",
    alignSelf: "center",
  },
  createBudgetButton: {
    backgroundColor: "#22c55e",
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 12,
    width: "100%",
    alignItems: "center",
  },
  createBudgetButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "700",
  },
  categoryList: {
    gap: 12,
  },
  categoryCard: {
    flexDirection: "row",
    backgroundColor: "white",
    borderRadius: 12,
    padding: 16,
    alignItems: "flex-start",
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  categoryIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  categoryIcon: {
    width: 24,
    height: 24,
  },
  categoryDetails: {
    flex: 1,
  },
  categoryHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  categoryName: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111827",
  },
  categoryAmount: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111827",
  },
  categoryOverspent: {
    fontSize: 14,
    color: "#ef4444",
    fontWeight: "600",
    marginBottom: 8,
  },
  categoryLeft: {
    fontSize: 14,
    color: "#6b7280",
    fontWeight: "500",
    marginBottom: 8,
  },
  progressBarContainer: {
    height: 6,
    backgroundColor: "#e5e7eb",
    borderRadius: 3,
    overflow: "hidden",
    marginBottom: 6,
  },
  progressBar: {
    height: "100%",
    borderRadius: 3,
  },
  progressBarRed: {
    width: "100%",
    backgroundColor: "#ef4444",
  },
  progressBarGrey: {
    width: "0%",
    backgroundColor: "#9ca3af",
  },
  categoryToday: {
    fontSize: 12,
    color: "#9ca3af",
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    marginTop: 60,
  },
  emptyStateText: {
    color: '#6b7280', // màu xám nhẹ
    fontSize: 14,
    textAlign: 'center',
    marginTop: 8,
  },
});
