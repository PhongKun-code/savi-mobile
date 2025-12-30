import {
  getBudgetCategoriesApi,
  getTransactionsApi,
  getUserApi,
  getUserWalletApi,
} from "@/services/api";
import { useAuthStore } from "@/store/auth";
import { Ionicons } from "@expo/vector-icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import React from "react";
import {
  FlatList,
  Image,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
const getTodayRange = () => {
  const now = new Date();

  const start = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    0, 0, 0, 0
  );

  const end = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    23, 59, 59, 999
  );

  return {
    startISO: start.toISOString(),
    endISO: end.toISOString(),
  };
};

const Home = () => {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();

  const refreshData = () => {
    queryClient.invalidateQueries({ queryKey: ["me"] });
    queryClient.invalidateQueries({ queryKey: ["wallet"] });
    try {
      const today = new Date();
      const yyyy = today.getFullYear();
      const mm = String(today.getMonth() + 1).padStart(2, "0");
      const dd = String(today.getDate()).padStart(2, "0");
      const createdAtStart = `${yyyy}-${mm}-${dd}`;
      if (userData?.userId) {
        queryClient.invalidateQueries({
          queryKey: ["transactions-today", userData.userId, createdAtStart],
        });
      } else {
        queryClient.invalidateQueries({ queryKey: ["transactions-today"] });
      }
    } catch {}
  };

  const { data: userData } = useQuery({
    queryKey: ["me"],
    queryFn: async () =>
      (await getUserApi()).data as {
        userId: string;
        username: string;
        email: string;
      },
    staleTime: 0, // Always fetch fresh data
    refetchOnMount: true, // Refetch when component mounts
  });

  const { data: walletData, isLoading: walletLoading } = useQuery({
    queryKey: ["wallet"],
    queryFn: async () =>
      (await getUserWalletApi()).data as {
        message: string;
        data: { totalBalance: string };
      },
    staleTime: 0, // Always fetch fresh data
    refetchOnMount: true, // Refetch when component mounts
  });
  const balance = Number(walletData?.data?.totalBalance ?? 0).toLocaleString(
    "vi-VN"
  );
  const router = useRouter();

  // Compute today's date (YYYY-MM-DD)
  const { startISO, endISO } = getTodayRange();

const { data: todayTx } = useQuery({
  queryKey: ["transactions-today", userData?.userId],
  enabled: Boolean(userData?.userId),
  queryFn: async () =>
    (
      await getTransactionsApi(userData!.userId, {
        createdAtStart: startISO,
        createdAtEnd: endISO,
      })
    ).data,
});


  // Budgets for Home (horizontal list)
  const { data: budgetsData, isFetching: isFetchingBudgets } = useQuery({
    queryKey: ["budget-category"],
    queryFn: async () => (await getBudgetCategoriesApi()).data as any,
    staleTime: 0,
    refetchOnMount: true,
  });
  const budgets: Array<{
    id: string;
    amount: string | number;
    usage?: string | number;
    startDate?: string;
    defaultCategory?: { name?: string } | null;
  }> = Array.isArray(budgetsData?.data)
    ? budgetsData.data
    : Array.isArray(budgetsData)
    ? budgetsData
    : [];

  return (
    <View style={{ flex: 1 }}>
      {/* Header */}
      <View
        style={{
          paddingTop: 54,
          paddingBottom: 16,
          paddingHorizontal: 16,
          backgroundColor: "#34d399",
        }}
      >
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <View style={{ flex: 1 }}>
            <Text style={{ color: "white" }}>
              Hi {userData?.username ?? ""}
            </Text>
            <Text style={{ color: "white", marginTop: 6 }}>
              Số tiền của bạn
            </Text>
            <Text style={{ color: "white", fontSize: 28, fontWeight: "900" }}>
              {walletLoading ? "..." : `$ ${balance} VND`}
            </Text>
          </View>
          <TouchableOpacity
            onPress={refreshData}
            style={{
              backgroundColor: "rgba(255,255,255,0.2)",
              padding: 8,
              borderRadius: 8,
            }}
          >
            <Text style={{ color: "white", fontSize: 12 }}>Refresh</Text>
          </TouchableOpacity>
        </View>

        {/* Quick actions */}
        <View
          style={{
            marginTop: 16,
            flexDirection: "row",
            justifyContent: "space-between",
          }}
        >
          {[
            {
              label: "Tạo giao dịch",
              icon: require("../../assets/images/note.png"),
              go: "/create",
            },
            {
              label: "Voice",
              icon: require("../../assets/images/voice.png"),
              go: "/add",
            },
            {
              label: "Kế hoạch",
              icon: require("../../assets/images/planning.png"),
              go: "/budgetCategory",
            },
          ].map((a) => (
            <TouchableOpacity
              key={a.label}
              onPress={() => a.go && router.push(a.go as any)}
              style={{ alignItems: "center", width: "31%" }}
              activeOpacity={0.8}
            >
              <View
                style={{
                  width: "100%",
                  height: 72,
                  borderRadius: 16,
                  backgroundColor: "#C8FF8C",
                  alignItems: "center",
                  justifyContent: "center",
                  shadowColor: "#000",
                  shadowOpacity: 0.12,
                  shadowRadius: 8,
                  shadowOffset: { width: 0, height: 2 },
                  elevation: 2,
                }}
              >
                <Image
                  source={a.icon}
                  style={{ width: 24, height: 24, tintColor: "white" }}
                />
                <Text
                  style={{ color: "white", marginTop: 6, fontWeight: "600" }}
                >
                  {a.label}
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Budgets section */}
      <View style={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 }}>
        <View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12}}>
            <Text style={{ fontWeight: "700", fontSize: 16, color: '#1F2937' }}>Ngân sách của bạn</Text>
            <TouchableOpacity onPress={() => router.push("/budgetCategory")}>
                <Text style={{ color: "#10B981", fontWeight: "600", fontSize: 14 }}>Quản lý</Text>
            </TouchableOpacity>
        </View>
        
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingRight: 16 }}>
          {(budgets || []).map((b: any) => {
            const amount = Number(b.amount ?? 0);
            const usage = Number(b.usage ?? 0);
            const ratio = amount > 0 ? Math.min(usage / amount, 1) : 0;
            const percentageRaw = amount > 0 ? (usage / amount) * 100 : 0;
            const remaining = amount - usage;

            // Logic màu sắc trạng thái
            let statusColor = "#10B981"; // Xanh (Ổn định)
            let statusLabel = "Ổn định";
            
            // Nếu Backend đã trả về status thì dùng, không thì tự tính
            if (b.status === 'EXCEEDED' || percentageRaw >= 100) {
                statusColor = "#EF4444"; // Đỏ (Vượt mức)
                statusLabel = "Vượt mức";
            } else if (b.status === 'WARNING' || percentageRaw >= 90) {
                statusColor = "#F59E0B"; // Cam (Cảnh báo)
                statusLabel = "Cảnh báo";
            }

            return (
              <TouchableOpacity
                key={b.id}
                activeOpacity={0.8}
                onPress={() =>
                  router.push({
                    pathname: "/budgetCategory-detail", // Đảm bảo đường dẫn này đúng với file bạn đã tạo
                    params: {
                      id: String(b.id),
                      name: b.category?.name || b.defaultCategory?.name || "Budget",
                      amount: String(amount),
                      usage: String(usage),
                      startDate: b.startDate || "",
                      endDate: b.endDate || "",
                      defaultCategoryId: String(b.defaultCategoryId || ""),
                      userCategoryId: String(b.categoryId || ""),
                      isOverspent: (remaining < 0).toString()
                    },
                  })
                }
                style={{
                  width: 240,
                  marginRight: 12,
                  backgroundColor: "white",
                  borderRadius: 16,
                  padding: 16,
                  shadowColor: "#000",
                  shadowOpacity: 0.05,
                  shadowRadius: 8,
                  shadowOffset: { width: 0, height: 2 },
                  elevation: 3,
                  borderLeftWidth: 4,
                  borderLeftColor: statusColor
                }}
              >
                {/* Header Card */}
                <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                   <View style={{flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1}}>
                      <View style={{ 
                          width: 32, height: 32, borderRadius: 10, 
                          backgroundColor: statusColor + '15', // 15% opacity
                          alignItems: 'center', justifyContent: 'center' 
                      }}>
                          {/* Dùng Emoji hoặc Icon thư viện */}
                          <Text style={{ fontSize: 16 }}>{percentageRaw >= 100 ? "🚨" : percentageRaw >= 90 ? "⚠️" : "💰"}</Text>
                      </View>
                      <Text style={{ fontWeight: "700", fontSize: 15, color: '#374151', flex: 1 }} numberOfLines={1}>
                        {b.category?.name || b.defaultCategory?.name || "Ngân sách"}
                      </Text>
                   </View>
                </View>

                {/* Date Range */}
                <Text style={{ color: "#9CA3AF", fontSize: 12, marginBottom: 8 }}>
                  {(() => {
                    try {
                      const d1 = new Date(b.startDate || "");
                      const d2 = new Date(b.endDate || "");
                      return `${d1.getDate()}/${d1.getMonth() + 1} - ${d2.getDate()}/${d2.getMonth() + 1}/${d2.getFullYear()}`;
                    } catch { return ""; }
                  })()}
                </Text>

                {/* Money Info */}
                <Text style={{ fontSize: 20, fontWeight: "800", color: '#1F2937', marginBottom: 2 }}>
                  {amount.toLocaleString("vi-VN")} <Text style={{fontSize: 12, fontWeight: '500', color: '#9CA3AF'}}>VND</Text>
                </Text>
                
                <View style={{flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8}}>
                    <Text style={{ fontSize: 12, color: '#6B7280' }}>
                        Đã dùng: {usage.toLocaleString("vi-VN")}
                    </Text>
                    <Text style={{ fontSize: 12, color: remaining < 0 ? '#EF4444' : '#10B981', fontWeight: '600' }}>
                        {remaining < 0 ? 'Vượt: ' : 'Còn: '}{Math.abs(remaining).toLocaleString("vi-VN")}
                    </Text>
                </View>

                {/* Progress Bar */}
                <View
                  style={{
                    height: 8,
                    backgroundColor: "#F3F4F6",
                    borderRadius: 4,
                    overflow: "hidden",
                  }}
                >
                  <View
                    style={{
                      width: `${ratio * 100}%`,
                      height: "100%",
                      backgroundColor: statusColor,
                      borderRadius: 4,
                    }}
                  />
                </View>
                
                {/* Status Text */}
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
                    <Text style={{ fontSize: 11, color: statusColor, fontWeight: '600' }}>
                        {statusLabel}
                    </Text>
                    <Text style={{ fontSize: 11, color: '#6B7280', fontWeight: '600' }}>
                        {Math.round(percentageRaw)}%
                    </Text>
                </View>

              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Transactions section - today */}
      <ScrollView style={{ paddingHorizontal: 16, paddingTop: 16 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <Text style={{ fontWeight: "700" }}>Giao dịch hôm nay</Text>
          <TouchableOpacity 
  onPress={() => router.push("/transactions")}
  style={{ 
    flexDirection: 'row', 
    alignItems: 'center',
    gap: 4 // Khoảng cách giữa chữ và icon
  }}
>
  <Text style={{ color: "#10b981", fontWeight: "600", fontSize: 14 }}>
    Tất cả
  </Text>
  <Ionicons name="chevron-forward" size={16} color="#10b981" />
</TouchableOpacity>
        </View>
        {!todayTx || !todayTx.data || todayTx.data.length === 0 ? (
          <View
            style={{
              backgroundColor: "white",
              borderRadius: 12,
              padding: 16,
              marginTop: 8,
              alignItems: "center",
            }}
          >
            <Text style={{ color: "#6b7280", textAlign: "center" }}>
              Hôm nay bạn chưa tiêu gì, hãy tiêu tiền đi!
            </Text>
          </View>
        ) : (
          <View style={{ marginTop: 8 }}>
            <FlatList
              style={{ flexGrow: 0 }}
              contentContainerStyle={{ paddingBottom: 8 }}
              scrollEnabled ={false}
              //nestedScrollEnabled
              showsVerticalScrollIndicator={false}
              data={todayTx.data}
              keyExtractor={(item: any) => String(item.id)}
              renderItem={({ item }: any) => {
                const isIncome = item.type === "INCOME";
                const amountSigned = `${isIncome ? "+" : "-"} ${Number(
                  item.amount
                ).toLocaleString("vi-VN")} VND`;
                const typeLabel = isIncome ? "Thu nhập" : "Chi tiêu";
                return (
                  
                  <View
                    style={{
                      backgroundColor: "white",
                      borderRadius: 12,
                      padding: 12,
                      marginBottom: 8,
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 10,
                    }}
                  >
                    <Image
                      source={require("../../assets/images/transaction.png")}
                      style={{
                        width: 32,
                        height: 32,
                        tintColor: isIncome ? "#22c55e" : "#ef4444",
                      }}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontWeight: "700" }}>{typeLabel}</Text>
                      <Text
                        style={{
                          color: isIncome ? "#22c55e" : "#ef4444",
                          fontWeight: "700",
                          marginTop: 2,
                        }}
                      >
                        {amountSigned}
                      </Text>
                      <Text style={{ color: "#6b7280", marginTop: 2 }}>
                        {item.categoryName ?? item.note ?? "Giao dịch"}
                      </Text>
                      <Text style={{ color: "#9ca3af", marginTop: 2 }}>
                        {item.date ?? item.createdAt }
                      </Text>
                    </View>
                  </View>
                );
              }}
            />
          </View>
        )}
        <View style={{ height: 50 }} />
      </ScrollView>
      {/* Floating quick buttons */}
      <View
        pointerEvents="box-none"
        style={{
          position: "absolute",
          right: 16,
          bottom: 100,
          alignItems: "center",
          gap: 14,
        }}
      >
        <TouchableOpacity
          onPress={() => router.push("/add")}
          activeOpacity={0.85}
          style={{
            width: 56,
            height: 56,
            borderRadius: 28,
            backgroundColor: "#22c55e",
            alignItems: "center",
            justifyContent: "center",
            shadowColor: "#000",
            shadowOpacity: 0.15,
            shadowRadius: 8,
            shadowOffset: { width: 0, height: 4 },
            elevation: 4,
            borderWidth: 1,
            borderColor: "rgba(255,255,255,0.3)",
          }}
        >
          <Image
            source={require("../../assets/images/voice.png")}
            style={{ width: 26, height: 26, tintColor: "white" }}
          />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => router.push("/suggest")}
          activeOpacity={0.85}
          style={{
            width: 56,
            height: 56,
            borderRadius: 28,
            backgroundColor: "#22c55e",
            alignItems: "center",
            justifyContent: "center",
            shadowColor: "#000",
            shadowOpacity: 0.15,
            shadowRadius: 8,
            shadowOffset: { width: 0, height: 4 },
            elevation: 4,
            borderWidth: 1,
            borderColor: "rgba(255,255,255,0.3)",
          }}
        >
          <Text style={{ color: "white", fontSize: 20 }}>💬</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default Home;
