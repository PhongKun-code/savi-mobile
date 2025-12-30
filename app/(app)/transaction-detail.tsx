import { deleteTransactionApi } from "@/services/api";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useMemo } from "react";
import {
  Alert,
  Image,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Toast from "react-native-toast-message";

export default function TransactionDetail() {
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

  const isIncome = params.type === "INCOME";
  const amount = Number(params.amount || 0);
  const amountFormatted = useMemo(() => {
    return amount.toLocaleString("vi-VN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }, [amount]);

  const formattedDate = useMemo(() => {
    const dateStr = params.date || "";
    if (!dateStr) return "";
    try {
      const date = new Date(dateStr);
      const dayNames = [
        "Chủ nhật",
        "Thứ hai",
        "Thứ ba",
        "Thứ tư",
        "Thứ 5",
        "Thứ 6",
        "Thứ 7",
      ];
      const monthNames = [
        "Tháng Một",
        "Tháng Hai",
        "Tháng Ba",
        "Tháng Tư",
        "Tháng Năm",
        "Tháng Sáu",
        "Tháng Bảy",
        "Tháng Tám",
        "Tháng Chín",
        "Tháng Mười",
        "Thang Mười Một",
        "Tháng Mười Hai",
      ];
      const dayName = dayNames[date.getDay()];
      const day = date.getDate();
      const month = monthNames[date.getMonth()];
      const year = date.getFullYear();
      return `${dayName}, ${day} ${month} ${year}`;
    } catch {
      return dateStr;
    }
  }, [params.date]);

  const { mutate: deleteTx, isPending: isDeleting } = useMutation({
    mutationFn: async (id: string | number) =>
      (await deleteTransactionApi(id)).data,
    onSuccess: () => {
      Toast.show({ type: "success", text1: "Đã xóa giao dịch" });
      queryClient.invalidateQueries({ queryKey: ["transactions-list"] });
      queryClient.invalidateQueries({ queryKey: ["transactions-today"] });
      queryClient.invalidateQueries({ queryKey: ["wallet"] });
      router.push("/transactions");
    },
    onError: (e: any) => {
      Toast.show({
        type: "error",
        text1: "Xóa thất bại",
        text2: e?.message,
      });
    },
  });

  const handleDelete = () => {
    if (!params.id) return;
    Alert.alert("Xác nhận xóa", "Bạn có chắc chắn muốn xóa giao dịch này?", [
      { text: "Hủy", style: "cancel" },
      {
        text: "Xóa",
        style: "destructive",
        onPress: () => deleteTx(params.id!),
      },
    ]);
  };

  const handleEdit = () => {
    router.push({
      pathname: "/transaction-edit",
      params: {
        id: params.id,
        amount: params.amount,
        note: params.note,
        type: params.type,
        categoryName: params.categoryName,
        date: params.date,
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
          onPress={() => router.push("/transactions")}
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
        <TouchableOpacity
          onPress={handleEdit}
          style={{
            paddingHorizontal: 16,
            paddingVertical: 8,
            backgroundColor: "white",
            borderRadius: 8,
            borderWidth: 1,
            borderColor: "#e5e7eb",
          }}
        >
          <Text style={{ fontWeight: "700", color: "#111827" }}>Chỉnh sửa</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 16, gap: 12 }}
      >
        {/* Transaction Details Card */}
        <View
          style={{
            backgroundColor: "white",
            borderRadius: 12,
            padding: 20,
          }}
        >
          {/* Category Icon and Name */}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              marginBottom: 20,
            }}
          >
            <View
              style={{
                width: 56,
                height: 56,
                borderRadius: 28,
                backgroundColor: isIncome ? "#fef3c7" : "#374151",
                alignItems: "center",
                justifyContent: "center",
                marginRight: 12,
              }}
            >
              <Image
                source={require("../../assets/images/transaction.png")}
                style={{
                  width: 28,
                  height: 28,
                  tintColor: isIncome ? "#f59e0b" : "white",
                }}
              />
            </View>
            <Text
              style={{
                fontSize: 24,
                fontWeight: "800",
                color: "#111827",
              }}
            >
              {params.categoryName || "Giao dịch"}
            </Text>
          </View>

          {/* Amount */}
          <Text
            style={{
              fontSize: 32,
              fontWeight: "800",
              color: isIncome ? "#3b82f6" : "#ef4444",
              marginBottom: 16,
            }}
          >
            {amountFormatted}
          </Text>

          {/* Date */}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              marginBottom: 12,
            }}
          >
            <Text style={{ fontSize: 16, color: "#6b7280", marginRight: 8 }}>
              📅
            </Text>
            <Text style={{ fontSize: 14, color: "#6b7280" }}>
              {formattedDate || "Chưa có ngày"}
            </Text>
          </View>

          {/* Note */}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              marginBottom: params.image ? 16 : 0,
            }}
          >
            <Text style={{ fontSize: 14, color: "#6b7280" }}>Ghi chú:</Text>
            {params.note ? (
              <Text
                style={{
                  fontSize: 14,
                  color: "#111827",
                  marginLeft: 8,
                  fontWeight: "500",
                }}
              >
                {params.note}
              </Text>
            ) : null}
          </View>

          {/* Image */}
          {params.image && (
            <View
              style={{
                marginTop: 12,
                borderRadius: 12,
                overflow: "hidden",
                backgroundColor: "#f3f4f6",
              }}
            >
              <Image
                source={{
                  uri: params.image,
                }}
                style={{
                  width: "100%",
                  height: 300,
                  resizeMode: "cover",
                }}
              />
            </View>
          )}
        </View>

        {/* Action Buttons Card */}
        <View
          style={{
            backgroundColor: "white",
            borderRadius: 12,
            padding: 16,
            gap: 12,
          }}
        >
          {/* Delete Button */}
          <TouchableOpacity
            onPress={handleDelete}
            disabled={isDeleting}
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              paddingVertical: 12,
              opacity: isDeleting ? 0.6 : 1,
            }}
          >
            <Text
              style={{
                fontSize: 16,
                fontWeight: "700",
                color: "#ef4444",
              }}
            >
              Xóa giao dịch
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}
