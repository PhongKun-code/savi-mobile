
import { getTransactionsApi, getUserApi } from "@/services/api";
import { useQuery } from "@tanstack/react-query";
import React, { useMemo, useState } from "react";
import { FlatList, Image, Text, View } from "react-native";
import { Calendar } from "react-native-calendars";

type Txn = {
  id: string | number;
  amount: number | string;
  type?: "EXPENSE" | "INCOME" | string;
  note?: string;
  categoryName?: string;
  date?: string;
  createdAt?: string;
};

// Custom day component to show transaction count
const CustomDayComponent = ({
  date,
  state,
  marking,
  transactionCount,
  onPress,
}: any) => {
  const isToday = state === "today";
  const isSelected = marking?.selected;
  const hasTransactions = transactionCount > 0;

  return (
    <View
      style={{ alignItems: "center", justifyContent: "center", height: 40 }}
    >
      <Text
        onPress={() => onPress(date)}
        style={{
          color: isSelected
            ? "orange"
            : isToday
            ? "#10b981"
            : hasTransactions
            ? "#10b981"
            : "#000",
          fontWeight: isSelected ? "bold" : hasTransactions ? "bold" : "normal",
          fontSize: 16,
        }}
      >
        {date.day}
      </Text>
      {hasTransactions && (
        <Text
          onPress={() => onPress(date)}
          style={{
            color: "#10b981",
            fontSize: 10,
            fontWeight: "bold",
            marginTop: 2,
          }}
        >
          {transactionCount}
        </Text>
      )}
    </View>
  );
};

export default function Schedule() {
  const getLocalDateString = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

  const todayStr = getLocalDateString();

  //const todayStr = new Date().toISOString().slice(0, 10);
  const [selected, setSelected] = useState<string>(todayStr);
  const [filter, setFilter] = useState<"ALL" | "EXPENSE" | "INCOME">("ALL");
  // const [currentMonth, setCurrentMonth] = useState<string>(
  //   new Date().toISOString().slice(0, 7) // YYYY-MM format
  // );
const [currentMonth, setCurrentMonth] = useState<string>(
  getLocalDateString().slice(0, 7)
);

  const { data: userData } = useQuery({
    queryKey: ["me"],
    queryFn: async () => (await getUserApi()).data as any,
    refetchOnMount: true,
    refetchOnWindowFocus: true,
  });

  // Query for monthly transactions to show transaction counts on calendar
  const monthlyTxKey = useMemo(
    () => ["transactions-by-month", userData?.userId, currentMonth],
    [userData?.userId, currentMonth]
  );

  const { data: monthlyTxData } = useQuery({
    queryKey: monthlyTxKey,
    enabled: Boolean(userData?.userId && currentMonth),
    queryFn: async () => {
      const startOfMonth = `${currentMonth}-01`;
      const endOfMonth = new Date(
        new Date(startOfMonth).getFullYear(),
        new Date(startOfMonth).getMonth() + 1,
        0
      )
        .toISOString()
        .slice(0, 10);

      return (
        await getTransactionsApi(userData!.userId, {
          createdAtStart: startOfMonth,
          createdAtEnd: endOfMonth,
        })
      ).data as { data?: Txn[] } | Txn[];
    },
    staleTime: 0,
    refetchOnMount: true,
    refetchOnWindowFocus: true,
  });

  // Query for selected day transactions
  const txKey = useMemo(
    () => ["transactions-by-day", userData?.userId, selected, filter],
    [userData?.userId, selected, filter]
  );
const getLocalDayRange = (dateStr: string) => {
  const start = new Date(`${dateStr}T00:00:00`);
  const end = new Date(`${dateStr}T23:59:59.999`);

  return {
    start: start.toISOString(),
    end: end.toISOString(),
  };
};
const { start, end } = getLocalDayRange(selected);
  const { data: txData } = useQuery({
    queryKey: txKey,
    enabled: Boolean(userData?.userId && selected),
    queryFn: async () =>
      (
        await getTransactionsApi(userData!.userId, {
          createdAtStart: start,
          createdAtEnd: end,
          type: filter === "ALL" ? undefined : filter,
        })
      ).data as { data?: Txn[] } | Txn[],
    staleTime: 0,
    refetchOnMount: true,
    refetchOnWindowFocus: true,
  });

  const items: Txn[] = Array.isArray(txData)
    ? (txData as Txn[])
    : (txData as any)?.data ?? [];

  const monthlyItems: Txn[] = Array.isArray(monthlyTxData)
    ? (monthlyTxData as Txn[])
    : (monthlyTxData as any)?.data ?? [];

  // Đếm số giao dịch cho mỗi ngày trong tháng
  const transactionCounts = useMemo(() => {
    const counts: { [key: string]: number } = {};
    monthlyItems.forEach((tx) => {
      const dateStr = tx.date ?? tx.createdAt ?? "";
      if (dateStr) {
        const date = getLocalDateString(new Date(dateStr));

        counts[date] = (counts[date] || 0) + 1;
      }
    });
    return counts;
  }, [monthlyItems]);

  // Create marked dates for calendar
  const markedDates = useMemo(() => {
    const marked: any = {
      [selected]: { selected: true, selectedColor: "#10b981" },
    };

    // Add transaction counts for days with transactions
    Object.entries(transactionCounts).forEach(([date, count]) => {
      if (date !== selected) {
        marked[date] = {
          marked: true,
          dotColor: "#10b981",
          customStyles: {
            container: {
              backgroundColor: count > 0 ? "#f0fdf4" : "transparent",
              borderRadius: 8,
            },
            text: {
              color: count > 0 ? "#10b981" : "#000",
              fontWeight: count > 0 ? "bold" : "normal",
            },
          },
        };
      }
    });

    return marked;
  }, [selected, transactionCounts]);

  const totals = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const t of items) {
      const amount = Number(t.amount) || 0;
      if (t.type === "INCOME") income += amount;
      else expense += amount;
    }
    return { income, expense, total: income - expense };
  }, [items]);

  return (
    <View style={{ flex: 1 }}>
      {/* Calendar */}
      <Calendar
        current={selected}
        onDayPress={(d: any) => setSelected(d.dateString)}
        onMonthChange={(month: any) => {
          const monthStr = month.dateString.slice(0, 7); // YYYY-MM format
          setCurrentMonth(monthStr);
        }}
        markedDates={markedDates}
        theme={{
          todayTextColor: "#10b981",
          selectedDayBackgroundColor: "#10b981",
        }}
        markingType="custom"
        dayComponent={({ date, state, marking }: any) => (
          <CustomDayComponent
            date={date}
            state={state}
            marking={marking}
            transactionCount={transactionCounts[date.dateString] || 0}
            onPress={(d: any) => setSelected(d.dateString)}
          />
        )}
      />

      {/* Summary Row */}
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-around",
          paddingVertical: 12,
          borderBottomWidth: 1,
          borderColor: "#e5e7eb",
        }}
      >
        <View style={{ alignItems: "center" }}>
          <Text style={{ color: "#6b7280" }}>Thu nhập</Text>
          <Text style={{ color: "#22c55e", fontWeight: "800" }}>
            {totals.income.toLocaleString("vi-VN")}đ
          </Text>
        </View>
        <View style={{ alignItems: "center" }}>
          <Text style={{ color: "#6b7280" }}>Chi tiêu</Text>
          <Text style={{ color: "#ef4444", fontWeight: "800" }}>
            {totals.expense.toLocaleString("vi-VN")}đ
          </Text>
        </View>
        <View style={{ alignItems: "center" }}>
          <Text style={{ color: "#6b7280" }}>Tổng</Text>
          <Text style={{ color: "#111827", fontWeight: "800" }}>
            {totals.total >= 0 ? "+" : "-"}
            {Math.abs(totals.total).toLocaleString("vi-VN")}đ
          </Text>
        </View>
      </View>

      {/* Filter and List for selected day */}
      <View style={{ flex: 1, paddingTop: 8 }}>
        {/* Filter */}
        <View style={{ flexDirection: "row", gap: 8, paddingHorizontal: 16 }}>
          {(
            [
              { key: "ALL", label: "Tất cả" },
              { key: "EXPENSE", label: "Chi tiêu" },
              { key: "INCOME", label: "Thu nhập" },
            ] as const
          ).map((b) => {
            const active = filter === b.key;
            return (
              <View
                key={b.key}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: 999,
                  backgroundColor: active ? "#10b981" : "#e5e7eb",
                }}
              >
                <Text
                  onPress={() => setFilter(b.key)}
                  style={{
                    color: active ? "white" : "#111827",
                    fontWeight: "700",
                  }}
                >
                  {b.label}
                </Text>
              </View>
            );
          })}
        </View>

        {/* List */}
        <FlatList
          style={{ marginTop: 8 }}
          data={items}
          keyExtractor={(item: Txn) => String(item.id)}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }}
          ListEmptyComponent={() => (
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
                Không có giao dịch trong ngày này.
              </Text>
            </View>
          )}
          renderItem={({ item }) => {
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
                  marginTop: 8,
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
                    {(() => {
                      const dateStr = item.date ?? item.createdAt ?? "";
                      if (!dateStr) return "";
                      try {
                        const date = new Date(dateStr);
                        return date.toLocaleDateString("vi-VN", {
                          day: "2-digit",
                          month: "2-digit",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        });
                      } catch {
                        return dateStr;
                      }
                    })()}
                  </Text>
                </View>
              </View>
            );
          }}
        />
      </View>
    </View>
  );
}
