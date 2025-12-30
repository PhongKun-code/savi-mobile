import {
  deleteTransactionApi,
  getDefaultCategoriesApi,
  getTransactionsApi,
  getUserApi,
  getUserCategoriesApi,
} from "@/services/api";
import { Feather } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  Image,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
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

// ... (Giữ nguyên type Txn)
type Txn = {
  id: string | number;
  amount: number | string;
  type?: "EXPENSE" | "INCOME" | string;
  note?: string;
  categoryName?: string;
  date?: string;
  createdAt?: string;
  image?: string | null;
};

export default function Transactions() {
  const router = useRouter();
  const [filter, setFilter] = useState<"ALL" | "EXPENSE" | "INCOME">("ALL");
  const [selectedCategory, setSelectedCategory] = useState<{
    kind: "default" | "user";
    id: string;
    name: string;
    type?: "EXPENSE" | "INCOME";
  } | null>(null);
  const [openCategoryDropdown, setOpenCategoryDropdown] = useState(false);
  const queryClient = useQueryClient();

  // --- LOGIC GIỮ NGUYÊN ---
  const { mutate: deleteTx } = useMutation({
    mutationFn: async (id: string | number) => (await deleteTransactionApi(id)).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transactions-list"] });
      queryClient.invalidateQueries({ queryKey: ["transactions-today"] });
      queryClient.invalidateQueries({ queryKey: ["wallet"] });
    },
  });

  const { data: userData } = useQuery({
    queryKey: ["me"],
    queryFn: async () => (await getUserApi()).data as any,
  });

  const queryKey = useMemo(
    () => [
      "transactions-list",
      userData?.userId,
      filter,
      selectedCategory?.kind ?? "none",
      selectedCategory?.id ?? "",
    ],
    [userData?.userId, filter, selectedCategory?.kind, selectedCategory?.id]
  );

  const { data: defaultExpense } = useQuery({ queryKey: ["default-categories", "EXPENSE"], queryFn: async () => (await getDefaultCategoriesApi("EXPENSE")).data as any });
  const { data: defaultIncome } = useQuery({ queryKey: ["default-categories", "INCOME"], queryFn: async () => (await getDefaultCategoriesApi("INCOME")).data as any });
  const { data: userCategories } = useQuery({ queryKey: ["user-categories"], queryFn: async () => (await getUserCategoriesApi()).data as any });

  const allCategories = useMemo(() => {
    const defaults: Array<{ id: string; name: string; type?: "EXPENSE" | "INCOME" }> = [
      ...((defaultExpense?.data ?? defaultExpense) || []),
      ...((defaultIncome?.data ?? defaultIncome) || []),
    ];
    const users: Array<{ id: string; name: string; type?: "EXPENSE" | "INCOME" }> = (userCategories?.data ?? userCategories) || [];
    return [
      ...defaults.map((c) => ({ kind: "default" as const, id: String((c as any).id), name: (c as any).name, type: (c as any).type })),
      ...users.map((c) => ({ kind: "user" as const, id: String((c as any).id), name: (c as any).name, type: (c as any).type })),
    ];
  }, [defaultExpense, defaultIncome, userCategories]);

  const { data: txData, isFetching, refetch } = useQuery({
    queryKey,
    enabled: Boolean(userData?.userId),
    queryFn: async () =>
      (await getTransactionsApi(userData!.userId, {
        type: filter === "ALL" ? undefined : filter,
        categoryId: selectedCategory?.kind === "user" ? selectedCategory.id : undefined,
        defaultCategoryId: selectedCategory?.kind === "default" ? selectedCategory.id : undefined,
      })).data as { data?: Txn[] } | Txn[],
    staleTime: 0,
    refetchOnMount: true,
  });

  const items: Txn[] = Array.isArray(txData) ? (txData as Txn[]) : (txData as any)?.data ?? [];

  const groupedTransactions = useMemo(() => {
    const groups: Record<string, { date: Date; dateKey: string; dayKey: string; transactions: Txn[]; totalAmount: number }> = {};
    items.forEach((item) => {
      const dateStr = item.date ?? item.createdAt ?? "";
      if (!dateStr) return;
      try {
        const date = new Date(dateStr);
        const dateKey = date.toISOString().split("T")[0];
        const dayKey = `${date.getDate()}-${date.getMonth()}-${date.getFullYear()}`;
        if (!groups[dayKey]) {
          groups[dayKey] = { date, dateKey, dayKey, transactions: [], totalAmount: 0 };
        }
        const amount = Number(item.amount) || 0;
        const isIncome = item.type === "INCOME";
        groups[dayKey].transactions.push(item);
        groups[dayKey].totalAmount += isIncome ? amount : -amount;
      } catch {}
    });
    return Object.values(groups).sort((a, b) => b.date.getTime() - a.date.getTime());
  }, [items]);

  const isToday = (date: Date) => {
    const today = new Date();
    return date.getDate() === today.getDate() && date.getMonth() === today.getMonth() && date.getFullYear() === today.getFullYear();
  };

  const formatDateHeader = (date: Date) => {
    const day = date.getDate();
    const month = date.getMonth() + 1;
    const year = date.getFullYear();
    const today = isToday(date);
    const dayOfWeek = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"][date.getDay()];
    return { day, month, year, today, dayOfWeek };
  };

  // --- UI RENDER ---
  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      {/* 1. Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Feather name="arrow-left" size={24} color="white" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Lịch sử giao dịch</Text>
          <View style={{ width: 40 }} /> 
        </View>

        {/* 2. Filter Tabs (Segmented Control) */}
        <View style={styles.tabContainer}>
          {(["ALL", "EXPENSE", "INCOME"] as const).map((item) => {
            const active = filter === item;
            let label = "Tất cả";
            if (item === "EXPENSE") label = "Chi tiêu";
            if (item === "INCOME") label = "Thu nhập";
            return (
              <TouchableOpacity
                key={item}
                onPress={() => setFilter(item)}
                style={[styles.tabButton, active && styles.tabButtonActive]}
              >
                <Text style={[styles.tabText, active && styles.tabTextActive]}>{label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* 3. Content Area */}
      <View style={styles.contentContainer}>
        {/* Category Filter Bar (Đã thiết kế lại để không bị che) */}
        <View style={styles.filterBarContainer}>
             <Text style={styles.filterLabel}>Lọc theo danh mục:</Text>
             <TouchableOpacity
                onPress={() => setOpenCategoryDropdown(true)}
                style={[
                    styles.categoryFilterBtn,
                    selectedCategory && styles.categoryFilterBtnActive // Đổi màu nếu đang lọc
                ]}
                activeOpacity={0.7}
            >
                <View style={{flexDirection:'row', alignItems:'center', gap: 8, flex: 1}}>
                    <View style={[
                        styles.filterIconBox, 
                        selectedCategory && { backgroundColor: 'white' }
                    ]}>
                        <Feather 
                            name={selectedCategory ? "check" : "filter"} 
                            size={14} 
                            color={selectedCategory ? COLORS.primary : COLORS.textSub} 
                        />
                    </View>
                    <Text style={[
                        styles.categoryFilterText, 
                        selectedCategory && { color: 'white', fontWeight: '700' }
                    ]}>
                        {selectedCategory ? selectedCategory.name : "Tất cả danh mục"}
                    </Text>
                </View>
                <Feather name="chevron-down" size={16} color={selectedCategory ? "white" : COLORS.textSub} />
            </TouchableOpacity>
        </View>

        {/* Modal Selector (Giữ nguyên logic) */}
        <Modal
          animationType="fade"
          transparent={true}
          visible={openCategoryDropdown}
          onRequestClose={() => setOpenCategoryDropdown(false)}
        >
          <TouchableOpacity 
            style={styles.modalOverlay} 
            activeOpacity={1} 
            onPress={() => setOpenCategoryDropdown(false)}
          >
            <TouchableWithoutFeedback>
              <View style={styles.modalContent}>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Chọn danh mục lọc</Text>
                  <TouchableOpacity onPress={() => setOpenCategoryDropdown(false)}>
                    <Feather name="x" size={24} color={COLORS.textSub} />
                  </TouchableOpacity>
                </View>
                
                <ScrollView style={{ maxHeight: 400 }} showsVerticalScrollIndicator={false}>
                  <TouchableOpacity
                    onPress={() => {
                      setSelectedCategory(null);
                      setOpenCategoryDropdown(false);
                    }}
                    style={[styles.modalItem, !selectedCategory && styles.modalItemActive]}
                  >
                    <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
                      <View style={[styles.modalIconPlaceholder, !selectedCategory && {backgroundColor: COLORS.primary}]}>
                         <Feather name="grid" size={18} color={!selectedCategory ? "white" : COLORS.textSub} />
                      </View>
                      <Text style={[styles.modalItemText, !selectedCategory && { color: COLORS.primary, fontWeight: "700" }]}>
                        Tất cả danh mục
                      </Text>
                    </View>
                    {!selectedCategory && <Feather name="check" size={20} color={COLORS.primary} />}
                  </TouchableOpacity>
                  
                  <View style={styles.divider} />
                  
                  {allCategories.map((c) => (
                    <TouchableOpacity
                      key={`${c.kind}-${c.id}`}
                      onPress={() => {
                        setSelectedCategory(c);
                        setOpenCategoryDropdown(false);
                      }}
                      style={[styles.modalItem, selectedCategory?.id === c.id && selectedCategory?.kind === c.kind && styles.modalItemActive]}
                    >
                      <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
                         <View style={[
                             styles.modalIconPlaceholder, 
                             selectedCategory?.id === c.id && selectedCategory?.kind === c.kind && {backgroundColor: COLORS.primary}
                         ]}>
                             <Feather name={c.type === 'INCOME' ? "arrow-down-left" : "arrow-up-right"} size={18} color={selectedCategory?.id === c.id && selectedCategory?.kind === c.kind ? "white" : (c.type === 'INCOME' ? COLORS.income : COLORS.expense)} />
                         </View>
                         <View>
                             <Text style={[styles.modalItemText, selectedCategory?.id === c.id && selectedCategory?.kind === c.kind && { color: COLORS.primary, fontWeight: '700' }]}>
                                 {c.name}
                             </Text>
                             <Text style={styles.modalItemSubText}>
                                 {c.type === "INCOME" ? "Thu nhập" : "Chi tiêu"}
                             </Text>
                         </View>
                      </View>
                      {selectedCategory?.id === c.id && selectedCategory?.kind === c.kind && (
                        <Feather name="check" size={20} color={COLORS.primary} />
                      )}
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            </TouchableWithoutFeedback>
          </TouchableOpacity>
        </Modal>

        {/* 4. Transaction List */}
        {groupedTransactions.length === 0 ? (
            <View style={styles.emptyState}>
                <Image source={require("../../assets/images/transaction.png")} style={{width: 80, height: 80, opacity: 0.2, tintColor: COLORS.textSub, marginBottom: 16}} />
                <Text style={styles.emptyText}>Chưa có giao dịch nào</Text>
            </View>
        ) : (
            <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{ paddingBottom: 40 }}
            showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={isFetching} onRefresh={refetch} tintColor={COLORS.primary} />}
            >
            {groupedTransactions.map((group) => {
                const { day, month, year, today, dayOfWeek } = formatDateHeader(group.date);
                const totalFormatted = `${group.totalAmount > 0 ? "+" : ""}${group.totalAmount.toLocaleString("vi-VN")} ₫`;
                const totalColor = group.totalAmount > 0 ? COLORS.income : group.totalAmount < 0 ? COLORS.expense : COLORS.textSub;

                return (
                <View key={group.dayKey} style={styles.dateGroup}>
                    {/* Date Header */}
                    <View style={styles.dateHeader}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                            <View style={styles.calendarIcon}>
                                <Text style={styles.dateDay}>{String(day).padStart(2, '0')}</Text>
                                <Text style={styles.dateMonthShort}>T{month}</Text>
                            </View>
                            <View>
                                <Text style={styles.dateTitle}>{today ? "Hôm nay" : `Thứ ${dayOfWeek}`}</Text>
                                <Text style={styles.dateSub}>{day} tháng {month}, {year}</Text>
                            </View>
                        </View>
                        <View style={styles.totalBadge}>
                            <Text style={[styles.dateTotal, { color: totalColor }]}>{totalFormatted}</Text>
                        </View>
                    </View>

                    {/* Items in Group */}
                    <View style={styles.card}>
                    {group.transactions.map((item, index) => {
                        const isIncome = item.type === "INCOME";
                        const amountFormatted = item.amount.toLocaleString("vi-VN");

                        return (
                        <TouchableOpacity
                            key={`${item.id}-${index}`}
                            onPress={() => router.push({
                                pathname: "/transaction-detail",
                                params: {
                                    id: String(item.id),
                                    amount: String(item.amount),
                                    note: String(item.note ?? ""),
                                    type: String(item.type ?? ""),
                                    categoryName: String(item.categoryName ?? ""),
                                    date: String(item.date ?? item.createdAt ?? ""),
                                    image: item.image ? String(item.image) : undefined,
                                },
                            })}
                            style={[
                                styles.transactionItem,
                                index !== group.transactions.length - 1 && styles.itemDivider
                            ]}
                        >
                            {/* Icon */}
                            <View style={[styles.iconWrapper, { backgroundColor: isIncome ? "#DCFCE7" : "#FEE2E2" }]}>
                                <Image 
                                    source={require("../../assets/images/transaction.png")} 
                                    style={{ width: 20, height: 20, tintColor: isIncome ? COLORS.income : COLORS.expense }} 
                                />
                            </View>

                            {/* Info */}
                            <View style={{ flex: 1, marginRight: 8 }}>
                                <Text style={styles.itemCategory} numberOfLines={1}>{item.categoryName ?? item.note ?? "Giao dịch"}</Text>
                                {item.note ? <Text style={styles.itemNote} numberOfLines={1}>{item.note}</Text> : null}
                            </View>

                            {/* Amount */}
                            <Text style={[styles.itemAmount, { color: isIncome ? COLORS.income : COLORS.expense }]}>
                                {isIncome ? "+" : "-"}{amountFormatted}
                            </Text>
                        </TouchableOpacity>
                        );
                    })}
                    </View>
                </View>
                );
            })}
            </ScrollView>
        )}
      </View>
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
    zIndex: 20,
  },
  headerTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "white",
  },
  backButton: {
    padding: 8,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 12,
  },
  // Tabs
  tabContainer: {
    flexDirection: "row",
    backgroundColor: "rgba(0,0,0,0.1)",
    borderRadius: 12,
    marginHorizontal: 16,
    padding: 4,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: "center",
  },
  tabButtonActive: {
    backgroundColor: "white",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  tabText: {
    color: "rgba(255,255,255,0.8)",
    fontWeight: "600",
    fontSize: 14,
  },
  tabTextActive: {
    color: COLORS.primary,
    fontWeight: "700",
  },
  // Content Area
  contentContainer: {
    flex: 1,
    paddingHorizontal: 16,
    marginTop: 16, // Tạo khoảng cách rõ ràng với header để không bị che
  },
  // Filter Bar
  filterBarContainer: {
    marginBottom: 16,
  },
  filterLabel: {
    fontSize: 13,
    color: COLORS.textSub,
    marginBottom: 6,
    marginLeft: 4,
  },
  categoryFilterBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "white",
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  categoryFilterBtnActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterIconBox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryFilterText: {
    fontSize: 14,
    color: COLORS.textMain,
    fontWeight: '500',
  },
  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  modalContent: {
    backgroundColor: "white",
    borderRadius: 16,
    padding: 16,
    maxHeight: 500,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingBottom: 12,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textMain,
  },
  modalItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  modalItemActive: {
    backgroundColor: '#F0FDF4',
  },
  modalIconPlaceholder: {
    width: 36, 
    height: 36, 
    borderRadius: 18, 
    backgroundColor: '#F3F4F6', 
    alignItems: 'center', 
    justifyContent: 'center'
  },
  modalItemText: {
    fontSize: 15,
    color: COLORS.textMain,
    fontWeight: '500',
  },
  modalItemSubText: {
    fontSize: 12,
    color: COLORS.textSub,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 4,
  },
  // List
  dateGroup: {
    marginBottom: 20,
  },
  dateHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    paddingHorizontal: 4,
  },
  calendarIcon: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: '#EFF6FF', // Xanh nhạt
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#DBEAFE',
  },
  dateDay: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1D4ED8', // Xanh đậm hơn
    lineHeight: 18,
  },
  dateMonthShort: {
    fontSize: 10,
    fontWeight: '600',
    color: '#60A5FA',
    textTransform: 'uppercase',
  },
  dateTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textMain,
  },
  dateSub: {
    fontSize: 12,
    color: COLORS.textSub,
  },
  totalBadge: {
    backgroundColor: 'white',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  dateTotal: {
    fontSize: 13,
    fontWeight: '700',
  },
  card: {
    backgroundColor: "white",
    borderRadius: 16,
    padding: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  transactionItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
  },
  itemDivider: {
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
  itemCategory: {
    fontSize: 15,
    fontWeight: "600",
    color: COLORS.textMain,
    marginBottom: 2,
  },
  itemNote: {
    fontSize: 13,
    color: COLORS.textSub,
  },
  itemAmount: {
    fontSize: 15,
    fontWeight: "700",
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 80,
  },
  emptyText: {
    color: COLORS.textSub,
    fontSize: 15,
    fontWeight: '500',
  },
});