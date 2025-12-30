import { getBudgetCategoryTransactionsApi } from "@/services/api";
import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useMemo } from "react";
import {
  Image,
  Platform,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";

// --- CONSTANTS ---
const COLORS = {
  primary: "#10B981", // Emerald 500
  background: "#F3F4F6",
  card: "#FFFFFF",
  textMain: "#1F2937",
  textSub: "#6B7280",
  income: "#22c55e",
  expense: "#ef4444",
  border: "#E5E7EB",
};

type BudgetTx = {
  id: string;
  type?: string;
  amount?: string | number;
  note?: string;
  date?: string;
  createdAt?: string;
  defaultCategory?: { name?: string } | null;
  category?: { name?: string } | null;
};

const formatCurrency = (value: number) =>
  value.toLocaleString("vi-VN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }) + " ₫";

const formatDateHeader = (date: Date) => {
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  const isSameDay = (d1: Date, d2: Date) =>
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate();

  let label = date.toLocaleDateString("vi-VN", {
    month: "long",
    year: "numeric",
  });
  let subtitle = "";
  
  const dayOfWeek = ["Chủ Nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"][date.getDay()];

  if (isSameDay(date, today)) {
    label = "Hôm nay";
    subtitle = `Tháng ${date.getMonth() + 1}, ${date.getFullYear()}`;
  } else if (isSameDay(date, yesterday)) {
    label = "Hôm qua";
    subtitle = `Tháng ${date.getMonth() + 1}, ${date.getFullYear()}`;
  } else {
    label = dayOfWeek;
    subtitle = `Tháng ${date.getMonth() + 1}, ${date.getFullYear()}`;
  }

  return {
    day: String(date.getDate()).padStart(2, "0"),
    label,
    subtitle,
  };
};

export default function BudgetCategoryTransactions() {
  const params = useLocalSearchParams<{
    id?: string;
    name?: string;
  }>();
  const router = useRouter();

  const { data, isFetching, refetch } = useQuery({
    queryKey: ["budget-category-transactions", params.id],
    enabled: Boolean(params.id),
    queryFn: async () =>
      (await getBudgetCategoryTransactionsApi(params.id!)).data as any,
  });

  const grouped = useMemo(() => {
    const txList: BudgetTx[] = Array.isArray(data?.data?.transactions)
      ? data.data.transactions
      : [];

    const groups: Record<
      string,
      {
        key: string;
        date: Date;
        total: number;
        items: BudgetTx[];
      }
    > = {};

    txList.forEach((tx) => {
      const dateStr = tx.date || tx.createdAt;
      if (!dateStr) return;
      const date = new Date(dateStr);
      const key = date.toISOString().split("T")[0];
      if (!groups[key]) {
        groups[key] = {
          key,
          date,
          total: 0,
          items: [],
        };
      }
      const amount = Number(tx.amount ?? 0);
      groups[key].total += tx.type === "INCOME" ? amount : -amount;
      groups[key].items.push(tx);
    });

    return Object.values(groups).sort(
      (a, b) => b.date.getTime() - a.date.getTime()
    );
  }, [data]);

  const totalSpent = useMemo(() => {
    const txList: BudgetTx[] = Array.isArray(data?.data?.transactions)
      ? data.data.transactions
      : [];
    // Ở đây giả sử trong budget thì hầu hết là chi tiêu (expense) nên cộng dồn amount
    // Nếu có income trong budget (hoàn tiền) thì cần check type
    return txList.reduce((sum, tx) => {
        const amount = Number(tx.amount ?? 0);
        return sum + (tx.type === 'INCOME' ? -amount : amount); // Income giảm chi tiêu
    }, 0);
  }, [data]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      {/* 1. Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
            <TouchableOpacity
            onPress={() => router.back()} // Dùng back để quay lại màn detail
            style={styles.iconButton}
            >
            <Feather name="arrow-left" size={24} color="white" />
            </TouchableOpacity>
            <Text style={styles.headerTitle} numberOfLines={1}>
                {params.name ?? "Danh sách giao dịch"}
            </Text>
            <View style={{ width: 40 }} />
        </View>
      </View>

      <ScrollView
        style={styles.content}
        contentContainerStyle={{ paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isFetching} onRefresh={refetch} tintColor={COLORS.primary} colors={[COLORS.primary]} />
        }
      >
        {/* 2. Summary Card */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryIconBox}>
             <Feather name="list" size={24} color={COLORS.primary} />
          </View>
          <View style={{flex: 1}}>
             <Text style={styles.summaryLabel}>
                {Array.isArray(data?.data?.transactions)
                ? `${data.data.transactions.length} giao dịch`
                : "0 giao dịch"}
             </Text>
             <Text style={styles.summaryTitle}>Tổng chi tiêu</Text>
          </View>
          <Text style={styles.summaryAmount}>
            {formatCurrency(totalSpent)}
          </Text>
        </View>

        {/* 3. Transaction List Grouped */}
        {grouped.map((group) => {
          const header = formatDateHeader(group.date);
          const groupTotalFormatted = `${group.total > 0 ? "+" : ""}${formatCurrency(group.total)}`;
          const totalColor = group.total > 0 ? COLORS.income : COLORS.expense;

          return (
            <View style={styles.groupCard} key={group.key}>
              {/* Date Header */}
              <View style={styles.groupHeader}>
                <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
                    <View style={styles.dateBox}>
                        <Text style={styles.groupDay}>{header.day}</Text>
                    </View>
                    <View>
                        <Text style={styles.groupLabel}>{header.label}</Text>
                        <Text style={styles.groupSubtitle}>{header.subtitle}</Text>
                    </View>
                </View>
                <Text style={[styles.groupTotal, { color: totalColor }]}>
                  {groupTotalFormatted}
                </Text>
              </View>

              <View style={styles.divider} />

              {/* Items */}
              {group.items.map((item, index) => {
                const isIncome = item.type === "INCOME";
                const amountNumber = Number(item.amount ?? 0);
                
                return (
                  <TouchableOpacity 
                    key={item.id}
                    style={[styles.transactionRow, index === group.items.length - 1 && { borderBottomWidth: 0 }]}
                    activeOpacity={0.7}
                    // Có thể thêm onPress để xem chi tiết giao dịch nếu muốn
                    onPress={() => router.push({
                        pathname: "/transaction-detail",
                        params: {
                            id: item.id,
                            amount: String(item.amount),
                            note: item.note,
                            type: item.type,
                            categoryName: item.category?.name || item.defaultCategory?.name,
                            date: item.date
                        }
                    })}
                  >
                    <View style={[styles.iconWrapper, { backgroundColor: isIncome ? "#DCFCE7" : "#FEE2E2" }]}>
                         <Image 
                            source={require("../../assets/images/transaction.png")} 
                            style={{ width: 20, height: 20, tintColor: isIncome ? COLORS.income : COLORS.expense }} 
                        />
                    </View>
                    
                    <View style={{ flex: 1, marginRight: 8 }}>
                      <Text style={styles.transactionName} numberOfLines={1}>
                        {item.defaultCategory?.name ||
                          item.category?.name ||
                          item.note ||
                          "Giao dịch"}
                      </Text>
                      {item.note ? (
                          <Text style={styles.transactionNote} numberOfLines={1}>
                            {item.note}
                          </Text>
                      ) : null}
                    </View>

                    <Text
                      style={[
                        styles.transactionAmount,
                        { color: isIncome ? COLORS.income : COLORS.expense },
                      ]}
                    >
                      {isIncome ? "+" : "-"}{formatCurrency(amountNumber)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          );
        })}

        {!isFetching && !grouped.length && (
          <View style={styles.emptyState}>
            <Feather name="inbox" size={48} color="#E5E7EB" />
            <Text style={styles.emptyStateText}>
              Chưa có giao dịch nào trong hạn mức này.
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  // Header
  header: {
    backgroundColor: COLORS.primary,
    paddingTop: Platform.OS === 'android' ? 40 : 50,
    paddingBottom: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
    zIndex: 10,
  },
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "white",
    flex: 1,
    textAlign: 'center',
  },
  iconButton: {
    padding: 8,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 12,
  },
  // Content
  content: {
    flex: 1,
    marginTop: 10, // Overlap
    paddingHorizontal: 16,
  },
  // Summary Card
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: "white",
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    marginTop: 12, // Thêm margin top để đẩy xuống 1 tí
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    gap: 12,
  },
  summaryIconBox: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: '#ECFDF5',
      alignItems: 'center',
      justifyContent: 'center',
  },
  summaryLabel: {
    fontSize: 13,
    color: COLORS.textSub,
    marginBottom: 2,
  },
  summaryTitle: {
      fontSize: 15,
      fontWeight: '600',
      color: COLORS.textMain,
  },
  summaryAmount: {
    fontSize: 18,
    fontWeight: "800",
    color: COLORS.expense,
  },
  // Group Card
  groupCard: {
    backgroundColor: "white",
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  groupHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  dateBox: {
      width: 36,
      height: 36,
      borderRadius: 10,
      backgroundColor: '#F3F4F6',
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: '#E5E7EB',
  },
  groupDay: {
    fontSize: 16,
    fontWeight: "800",
    color: COLORS.textMain,
  },
  groupLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textMain,
  },
  groupSubtitle: {
    fontSize: 12,
    color: COLORS.textSub,
  },
  groupTotal: {
    fontSize: 15,
    fontWeight: "700",
  },
  divider: {
      height: 1,
      backgroundColor: '#F3F4F6',
      marginBottom: 8,
  },
  // Item
  transactionRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  iconWrapper: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  transactionName: {
    fontSize: 15,
    fontWeight: "600",
    color: COLORS.textMain,
    marginBottom: 2,
  },
  transactionNote: {
    fontSize: 13,
    color: COLORS.textSub,
  },
  transactionAmount: {
    fontSize: 15,
    fontWeight: "700",
  },
  // Empty
  emptyState: {
    marginTop: 60,
    alignItems: "center",
    justifyContent: 'center',
    gap: 12,
  },
  emptyStateText: {
    color: COLORS.textSub,
    fontSize: 14,
  },
});