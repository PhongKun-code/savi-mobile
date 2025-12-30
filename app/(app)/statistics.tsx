import {
  getDefaultCategoriesApi,
  getTransactionsApi,
  getUserApi,
  getUserCategoriesApi,
} from "@/services/api";
import { useQuery } from "@tanstack/react-query";
import * as FileSystem from "expo-file-system";
import * as MediaLibrary from "expo-media-library";
import * as Print from "expo-print";
import { useFocusEffect, useRouter } from "expo-router";
import * as Sharing from "expo-sharing";
import React, { useCallback, useMemo, useState } from "react";
import {
  Alert,
  Dimensions,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { BarChart } from "react-native-chart-kit";
import Svg, { Circle, G, Path } from "react-native-svg";

const screenWidth = Dimensions.get("window").width;

// Donut Chart Component
const DonutChart = ({
  data,
  size = 120,
  strokeWidth = 20,
  total,
  type,
}: {
  data: Array<{ name: string; amount: number; percentage: number }>;
  size?: number;
  strokeWidth?: number;
  total: number;
  type: "income" | "expense";
}) => {
  const radius = (size - strokeWidth) / 2;
  const center = size / 2;
  const circumference = 2 * Math.PI * radius;

  let currentAngle = -90; // Start from top
  const categoryColors = [
    "#14b8a6", // teal
    "#06b6d4", // cyan
    "#3b82f6", // blue
    "#8b5cf6", // violet
    "#a855f7", // purple
    "#ec4899", // pink
    "#f43f5e", // rose
    "#ef4444", // red
    "#f97316", // orange
    "#f59e0b", // amber
    "#eab308", // yellow
    "#84cc16", // lime
    "#22c55e", // green
    "#10b981", // emerald
  ];

  const paths: Array<{
    path: string;
    color: string;
    percentage: number;
    startAngle: number;
    endAngle: number;
  }> = [];

  data.forEach((item, index) => {
    const percentage = item.percentage;
    const angle = (percentage / 100) * 360;
    const startAngle = currentAngle;
    const endAngle = currentAngle + angle;

    const startAngleRad = (startAngle * Math.PI) / 180;
    const endAngleRad = (endAngle * Math.PI) / 180;

    const x1 = center + radius * Math.cos(startAngleRad);
    const y1 = center + radius * Math.sin(startAngleRad);
    const x2 = center + radius * Math.cos(endAngleRad);
    const y2 = center + radius * Math.sin(endAngleRad);

    const largeArcFlag = angle > 180 ? 1 : 0;

    const path = `M ${center} ${center} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2} ${y2} Z`;

    paths.push({
      path,
      color: categoryColors[index % categoryColors.length],
      percentage,
      startAngle,
      endAngle,
    });

    currentAngle = endAngle;
  });

  return (
    
    <View style={{ alignItems: "center" }}>
      <View style={{ position: "relative", width: size, height: size }}>
        <Svg width={size} height={size}>
          <G>
            {paths.map((pathData, index) => (
              <Path
                key={index}
                d={pathData.path}
                fill={pathData.color}
                opacity={0.8}
              />
            ))}
            {/* Inner circle for donut effect */}
            <Circle
              cx={center}
              cy={center}
              r={radius - strokeWidth / 2}
              fill="white"
            />
          </G>
        </Svg>
        <View
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          {data.length === 1 ? (
            <Text style={{ fontSize: 20, fontWeight: "800", color: "#111827" }}>
              100%
            </Text>
          ) : (
            <View style={{ alignItems: "center" }}>
              <Text
                style={{ fontSize: 16, fontWeight: "800", color: "#111827" }}
              >
                {data.length > 0 ? Math.round(data[0].percentage) : 0}%
              </Text>
            </View>
          )}
        </View>
      </View>
      {/* Legend with category names and percentages */}
      <View style={{ marginTop: 12, width: "100%", paddingHorizontal: 4 }}>
        {data.length === 1 ? (
          <View style={{ alignItems: "center", marginTop: 8 }}>
            <Text
              style={{
                fontSize: 14,
                fontWeight: "600",
                color: categoryColors[0],
                marginBottom: 4,
              }}
            >
              {data[0].name}
            </Text>
            <Text style={{ fontSize: 16, fontWeight: "800", color: "#111827" }}>
              100%
            </Text>
          </View>
        ) : (
          data.slice(0, 2).map((item, index) => (
            <View
              key={index}
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginBottom: 12,
                justifyContent: index === 0 ? "flex-start" : "flex-end",
              }}
            >
              {index === 0 && (
                <View style={{ alignItems: "flex-start" }}>
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: "700",
                      color: categoryColors[index % categoryColors.length],
                      marginBottom: 4,
                    }}
                  >
                    {Math.round(item.percentage)}%
                  </Text>
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: "600",
                      color: categoryColors[index % categoryColors.length],
                    }}
                  >
                    {item.name}
                  </Text>
                </View>
              )}
              {index === 1 && (
                <View style={{ alignItems: "flex-end" }}>
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: "600",
                      color: categoryColors[index % categoryColors.length],
                      marginBottom: 4,
                    }}
                  >
                    {item.name}
                  </Text>
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: "700",
                      color: "#374151",
                    }}
                  >
                    {Math.round(item.percentage)}%
                  </Text>
                </View>
              )}
            </View>
          ))
        )}
      </View>
    </View>
  );
};

export default function Statistics() {
  const router = useRouter();
  const [selectedPeriod, setSelectedPeriod] = useState<"monthly" | "yearly">(
    "monthly"
  );
  const [selectedTab, setSelectedTab] = useState<"expense" | "income">(
    "expense"
  );
  const [currentDate, setCurrentDate] = useState(new Date());

  const { data: userData } = useQuery({
    queryKey: ["me"],
    queryFn: async () => (await getUserApi()).data as any,
    refetchOnMount: true,
    refetchOnWindowFocus: true,
  });

  // Fetch all categories to map categoryId/defaultCategoryId to name
  const { data: defaultExpenseCategories } = useQuery({
    queryKey: ["default-categories", "EXPENSE"],
    queryFn: async () => (await getDefaultCategoriesApi("EXPENSE")).data as any,
  });

  const { data: defaultIncomeCategories } = useQuery({
    queryKey: ["default-categories", "INCOME"],
    queryFn: async () => (await getDefaultCategoriesApi("INCOME")).data as any,
  });

  const { data: userCategories } = useQuery({
    queryKey: ["user-categories"],
    queryFn: async () => (await getUserCategoriesApi()).data as any,
  });

  // Create category map for quick lookup
  const categoryMap = useMemo(() => {
    const map: { [key: string]: string } = {};

    // Map default categories
    const defaultExpense = Array.isArray(defaultExpenseCategories)
      ? defaultExpenseCategories
      : defaultExpenseCategories?.data ?? [];
    const defaultIncome = Array.isArray(defaultIncomeCategories)
      ? defaultIncomeCategories
      : defaultIncomeCategories?.data ?? [];

    [...defaultExpense, ...defaultIncome].forEach((cat: any) => {
      if (cat.id) map[`default-${cat.id}`] = cat.name ?? "";
    });

    // Map user categories
    const userCats = Array.isArray(userCategories)
      ? userCategories
      : userCategories?.data ?? [];
    userCats.forEach((cat: any) => {
      if (cat.id) map[`user-${cat.id}`] = cat.name ?? "";
    });

    return map;
  }, [defaultExpenseCategories, defaultIncomeCategories, userCategories]);

  // Get current month/year data for statistics
  const currentMonth = currentDate.toISOString().slice(0, 7); // YYYY-MM format
  const currentYear = currentDate.getFullYear().toString();

  const startOfMonth = `${currentMonth}-01`;
  const endOfMonth = new Date(
    currentDate.getFullYear(),
    currentDate.getMonth() + 1,
    0
  )
    .toISOString()
    .slice(0, 10);

  const startOfYear = `${currentYear}-01-01`;
  const endOfYear = `${currentYear}-12-31`;

  // Calculate previous month for comparison
  const previousMonthDate = new Date(currentDate);
  previousMonthDate.setMonth(previousMonthDate.getMonth() - 1);
  const previousMonth = previousMonthDate.toISOString().slice(0, 7); // YYYY-MM format
  const startOfPreviousMonth = `${previousMonth}-01`;
  const endOfPreviousMonth = new Date(
    previousMonthDate.getFullYear(),
    previousMonthDate.getMonth() + 1,
    0
  )
    .toISOString()
    .slice(0, 10);

  // Navigation functions
  const goToPreviousPeriod = () => {
    const newDate = new Date(currentDate);
    if (selectedPeriod === "monthly") {
      newDate.setMonth(newDate.getMonth() - 1);
    } else {
      newDate.setFullYear(newDate.getFullYear() - 1);
    }
    setCurrentDate(newDate);
  };

  const goToNextPeriod = () => {
    const newDate = new Date(currentDate);
    if (selectedPeriod === "monthly") {
      newDate.setMonth(newDate.getMonth() + 1);
    } else {
      newDate.setFullYear(newDate.getFullYear() + 1);
    }
    setCurrentDate(newDate);
  };

  // Export PDF function
  // Export PDF function
  const exportToPDF = async () => {
    try {
      const periodText =
        selectedPeriod === "monthly"
          ? `Tháng ${currentDate.getMonth() + 1}/${currentDate.getFullYear()}`
          : `Năm ${currentDate.getFullYear()}`;
      
      const now = new Date();
      const generatedDate = `Ngày tạo: ${now.getDate().toString().padStart(2, '0')}/${(now.getMonth() + 1).toString().padStart(2, '0')}/${now.getFullYear()} lúc ${now.getHours()}:${now.getMinutes().toString().padStart(2, '0')}`;

      // Tạo các hàng cho bảng
      const tableRows = currentItems.map((tx: any) => {
        const isIncome = tx.type === "INCOME";
        const amount = Number(tx.amount) || 0;
        const amountFormatted = amount.toLocaleString("vi-VN");
        const dateStr = tx.date ?? tx.createdAt ?? "";
        
        let dateDisplay = "--";
        let timeDisplay = "";
        
        if (dateStr) {
            const d = new Date(dateStr);
            dateDisplay = d.toLocaleDateString("vi-VN");
            timeDisplay = d.toLocaleTimeString("vi-VN", { hour: '2-digit', minute: '2-digit' });
        }

        const categoryName = tx.categoryName ?? tx.category?.name ?? tx.defaultCategory?.name ?? "Khác";
        const note = tx.note ? `<div class="note">${tx.note}</div>` : "";

        return `
          <tr>
            <td class="col-date">
                <div class="date-main">${dateDisplay}</div>
                <div class="date-sub">${timeDisplay}</div>
            </td>
            <td class="col-desc">
                <div class="cat-name">${categoryName}</div>
                ${note}
            </td>
            <td class="col-type">
                <span class="badge ${isIncome ? 'badge-in' : 'badge-out'}">
                    ${isIncome ? 'Thu nhập' : 'Chi tiêu'}
                </span>
            </td>
            <td class="col-amount ${isIncome ? 'text-in' : 'text-out'}">
                ${isIncome ? '+' : '-'}${amountFormatted} ₫
            </td>
          </tr>
        `;
      }).join("");

      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <style>
            
            body { font-family: 'Helvitica', sans-serif; margin: 0; padding: 40px; color: #1F2937; -webkit-print-color-adjust: exact; }
            
            /* Header */
            .header { display: flex; justify-content: space-between; align-items: flex-start; padding-bottom: 20px; border-bottom: 2px solid #10B981; margin-bottom: 30px; }
            .brand { font-size: 32px; font-weight: 800; color: #10B981; letter-spacing: -1px; text-transform: uppercase; }
            .report-info { text-align: right; }
            .report-name { font-size: 20px; font-weight: 700; margin: 0 0 5px 0; }
            .report-meta { font-size: 13px; color: #6B7280; }

            /* Summary Cards */
            .summary { display: flex; gap: 20px; margin-bottom: 40px; }
            .card { flex: 1; background: #F9FAFB; border: 1px solid #E5E7EB; border-radius: 12px; padding: 20px; }
            .card-label { font-size: 12px; color: #6B7280; text-transform: uppercase; font-weight: 600; margin-bottom: 8px; }
            .card-value { font-size: 22px; font-weight: 700; }
            .val-in { color: #10B981; }
            .val-out { color: #EF4444; }
            .val-net { color: #1F2937; }

            /* Table */
            .section-title { font-size: 16px; font-weight: 700; margin-bottom: 15px; color: #374151; border-left: 4px solid #10B981; padding-left: 10px; }
            table { width: 100%; border-collapse: collapse; font-size: 14px; }
            th { text-align: left; padding: 12px 16px; background-color: #F3F4F6; color: #4B5563; font-weight: 600; text-transform: uppercase; font-size: 11px; border-bottom: 1px solid #E5E7EB; }
            td { padding: 16px; border-bottom: 1px solid #F3F4F6; vertical-align: top; }
            tr:last-child td { border-bottom: none; }
            
            /* Columns */
            .col-date { width: 120px; }
            .date-main { font-weight: 500; color: #374151; }
            .date-sub { font-size: 12px; color: #9CA3AF; margin-top: 2px; }
            
            .col-desc { }
            .cat-name { font-weight: 600; color: #111827; }
            .note { font-size: 13px; color: #6B7280; margin-top: 4px; font-style: italic; }
            
            .col-type { width: 100px; text-align: center; }
            .badge { padding: 4px 10px; border-radius: 20px; font-size: 11px; font-weight: 600; }
            .badge-in { background-color: #D1FAE5; color: #065F46; }
            .badge-out { background-color: #FEE2E2; color: #991B1B; }
            
            .col-amount { width: 150px; text-align: right; font-weight: 700; }
            .text-in { color: #10B981; }
            .text-out { color: #EF4444; }

            /* Footer */
            .footer { margin-top: 50px; padding-top: 20px; border-top: 1px solid #E5E7EB; text-align: center; font-size: 12px; color: #9CA3AF; }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="brand">SAVI</div>
            <div class="report-info">
              <h1 class="report-name">BÁO CÁO TÀI CHÍNH</h1>
              <div class="report-meta">Kỳ báo cáo: ${periodText}</div>
              <div class="report-meta">${generatedDate}</div>
            </div>
          </div>

          <div class="summary">
            <div class="card">
              <div class="card-label">Tổng Thu Nhập</div>
              <div class="card-value val-in">+${stats.totalIncome.toLocaleString("vi-VN")} ₫</div>
            </div>
            <div class="card">
              <div class="card-label">Tổng Chi Tiêu</div>
              <div class="card-value val-out">-${stats.totalExpense.toLocaleString("vi-VN")} ₫</div>
            </div>
            <div class="card">
              <div class="card-label">Số Dư Ròng</div>
              <div class="card-value val-net">${stats.netIncome >= 0 ? '+' : ''}${stats.netIncome.toLocaleString("vi-VN")} ₫</div>
            </div>
          </div>

          <div class="section-title">CHI TIẾT GIAO DỊCH (${currentItems.length})</div>
          
          <table>
            <thead>
              <tr>
                <th>Thời gian</th>
                <th>Danh mục / Diễn giải</th>
                <th style="text-align: center;">Loại</th>
                <th style="text-align: right;">Số tiền</th>
              </tr>
            </thead>
            <tbody>
              ${tableRows}
            </tbody>
          </table>

          <div class="footer">
            Báo cáo được xuất tự động từ ứng dụng Savi Finance.
          </div>
        </body>
        </html>
      `;

      const { uri } = await Print.printToFileAsync({
        html: htmlContent,
        base64: false,
      });

      // --- LOGIC LƯU FILE (GIỮ NGUYÊN NHƯ CŨ) ---
      const periodTextShort =
        selectedPeriod === "monthly"
          ? `${currentDate.getFullYear()}-${String(
              currentDate.getMonth() + 1
            ).padStart(2, "0")}`
          : `${currentDate.getFullYear()}`;
      const fileName = `savi-report-${selectedPeriod}-${periodTextShort}.pdf`;

      if (Platform.OS === "android") {
        try {
          const SAF = (FileSystem as any).StorageAccessFramework;
          const perm = await SAF.requestDirectoryPermissionsAsync();
          if (perm.granted) {
            const base64 = await FileSystem.readAsStringAsync(uri, {
              encoding: (FileSystem as any).EncodingType.Base64,
            });
            const fileUri = await SAF.createFileAsync(
              perm.directoryUri,
              fileName,
              "application/pdf"
            );
            await FileSystem.writeAsStringAsync(fileUri, base64, {
              encoding: (FileSystem as any).EncodingType.Base64,
            });
            Alert.alert("Thành công", "Đã lưu file PDF vào thư mục bạn chọn.");
            return;
          }
        } catch {}
        
        try {
          const permML = await MediaLibrary.requestPermissionsAsync();
          if (permML.status === "granted") {
            const asset = await MediaLibrary.createAssetAsync(uri);
            await MediaLibrary.createAlbumAsync("Download", asset, false);
            Alert.alert("Thành công", "Đã lưu file PDF vào thư mục Download.");
            return;
          }
        } catch {}
        
        await Sharing.shareAsync(uri, {
          UTI: "com.adobe.pdf",
          mimeType: "application/pdf",
        });
        return;
      }

      await Sharing.shareAsync(uri, {
        UTI: "com.adobe.pdf",
        mimeType: "application/pdf",
      });
    } catch (error) {
      console.error("Error generating PDF:", error);
      Alert.alert("Lỗi", "Không thể tạo file PDF. Vui lòng thử lại.");
    }
  };

  const { data: monthlyTxData, refetch: refetchMonthly } = useQuery({
    queryKey: ["transactions-monthly-stats", userData?.userId, currentMonth],
    enabled: Boolean(userData?.userId),
    queryFn: async () =>
      (
        await getTransactionsApi(userData!.userId, {
          createdAtStart: startOfMonth,
          createdAtEnd: endOfMonth,
        })
      ).data as { data?: any[] } | any[],
    staleTime: 0,
    refetchOnMount: true,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
  });

  const { data: yearlyTxData, refetch: refetchYearly } = useQuery({
    queryKey: ["transactions-yearly-stats", userData?.userId, currentYear],
    enabled: Boolean(userData?.userId),
    queryFn: async () =>
      (
        await getTransactionsApi(userData!.userId, {
          createdAtStart: startOfYear,
          createdAtEnd: endOfYear,
        })
      ).data as { data?: any[] } | any[],
    staleTime: 0,
    refetchOnMount: true,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
  });

  // Fetch previous month data for comparison (only for monthly view)
  const { data: previousMonthTxData } = useQuery({
    queryKey: [
      "transactions-previous-month-stats",
      userData?.userId,
      previousMonth,
    ],
    enabled: Boolean(userData?.userId) && selectedPeriod === "monthly",
    queryFn: async () =>
      (
        await getTransactionsApi(userData!.userId, {
          createdAtStart: startOfPreviousMonth,
          createdAtEnd: endOfPreviousMonth,
        })
      ).data as { data?: any[] } | any[],
    staleTime: 0,
  });

  // Refetch data when screen is focused
  useFocusEffect(
    useCallback(() => {
      if (userData?.userId) {
        if (selectedPeriod === "monthly") {
          refetchMonthly();
        } else {
          refetchYearly();
        }
      }
    }, [userData?.userId, selectedPeriod, refetchMonthly, refetchYearly])
  );

  const monthlyItems: any[] = Array.isArray(monthlyTxData)
    ? (monthlyTxData as any[])
    : (monthlyTxData as any)?.data ?? [];

  const yearlyItems: any[] = Array.isArray(yearlyTxData)
    ? (yearlyTxData as any[])
    : (yearlyTxData as any)?.data ?? [];

  const previousMonthItems: any[] = Array.isArray(previousMonthTxData)
    ? (previousMonthTxData as any[])
    : (previousMonthTxData as any)?.data ?? [];

  const currentItems =
    selectedPeriod === "monthly" ? monthlyItems : yearlyItems;

  // Calculate statistics
  const stats = useMemo(() => {
    let totalIncome = 0;
    let totalExpense = 0;
    let transactionCount = currentItems.length;

    currentItems.forEach((tx) => {
      const amount = Number(tx.amount) || 0;
      if (tx.type === "INCOME") {
        totalIncome += amount;
      } else {
        totalExpense += amount;
      }
    });

    return {
      totalIncome,
      totalExpense,
      netIncome: totalIncome - totalExpense,
      transactionCount,
    };
  }, [currentItems]);

  // Calculate previous month statistics for comparison
  const previousMonthStats = useMemo(() => {
    if (selectedPeriod !== "monthly") {
      return { totalIncome: 0, totalExpense: 0 };
    }

    let totalIncome = 0;
    let totalExpense = 0;

    previousMonthItems.forEach((tx) => {
      const amount = Number(tx.amount) || 0;
      if (tx.type === "INCOME") {
        totalIncome += amount;
      } else {
        totalExpense += amount;
      }
    });

    return { totalIncome, totalExpense };
  }, [previousMonthItems, selectedPeriod]);

  // Calculate comparison (difference)
  const comparison = useMemo(() => {
    if (selectedPeriod !== "monthly") {
      return null;
    }

    const incomeDiff = stats.totalIncome - previousMonthStats.totalIncome;
    const expenseDiff = stats.totalExpense - previousMonthStats.totalExpense;
    const netDiff =
      stats.netIncome -
      (previousMonthStats.totalIncome - previousMonthStats.totalExpense);

    return {
      incomeDiff,
      expenseDiff,
      netDiff,
    };
  }, [stats, previousMonthStats, selectedPeriod]);

  // Category Report: Phân tích danh sách giao dịch theo category
  // Nhóm tất cả giao dịch theo category và tính tổng amount cho mỗi category
  const categoryData = useMemo(() => {
    const incomeCategories: {
      [key: string]: { amount: number; name: string; count: number };
    } = {};
    const expenseCategories: {
      [key: string]: { amount: number; name: string; count: number };
    } = {};

    // Duyệt qua tất cả giao dịch và nhóm theo category
    currentItems.forEach((tx: any) => {
      const amount = Number(tx.amount) || 0;

      // Lấy tên category từ giao dịch
      // Ưu tiên: category?.name > defaultCategory?.name > map từ categoryId/defaultCategoryId > categoryName > "Khác"
      let categoryName =
        tx.category?.name ?? tx.defaultCategory?.name ?? tx.categoryName;

      // Nếu không có categoryName, thử map từ categoryId hoặc defaultCategoryId
      if (!categoryName) {
        if (tx.categoryId) {
          categoryName = categoryMap[`user-${tx.categoryId}`];
        } else if (tx.defaultCategoryId) {
          categoryName = categoryMap[`default-${tx.defaultCategoryId}`];
        }
      }

      // Fallback to "Khác" nếu vẫn không có
      categoryName = categoryName ?? "Khác";
      const categoryKey = categoryName;

      // Phân loại theo INCOME hoặc EXPENSE
      if (tx.type === "INCOME") {
        // Nhóm giao dịch thu nhập theo category
        if (!incomeCategories[categoryKey]) {
          incomeCategories[categoryKey] = {
            amount: 0,
            name: categoryName,
            count: 0,
          };
        }
        incomeCategories[categoryKey].amount += amount;
        incomeCategories[categoryKey].count += 1;
      } else {
        // Nhóm giao dịch chi tiêu theo category
        if (!expenseCategories[categoryKey]) {
          expenseCategories[categoryKey] = {
            amount: 0,
            name: categoryName,
            count: 0,
          };
        }
        expenseCategories[categoryKey].amount += amount;
        expenseCategories[categoryKey].count += 1;
      }
    });

    const incomeArray = Object.values(incomeCategories)
      .map((cat) => ({
        ...cat,
        percentage:
          stats.totalIncome > 0 ? (cat.amount / stats.totalIncome) * 100 : 0,
      }))
      .sort((a, b) => b.amount - a.amount);

    const expenseArray = Object.values(expenseCategories)
      .map((cat) => ({
        ...cat,
        percentage:
          stats.totalExpense > 0 ? (cat.amount / stats.totalExpense) * 100 : 0,
      }))
      .sort((a, b) => b.amount - a.amount);

    return { income: incomeArray, expense: expenseArray };
  }, [currentItems, stats, categoryMap]);

  // Color palette for categories
  const categoryColors = [
    "#14b8a6", // teal
    "#06b6d4", // cyan
    "#3b82f6", // blue
    "#8b5cf6", // violet
    "#a855f7", // purple
    "#ec4899", // pink
    "#f43f5e", // rose
    "#ef4444", // red
    "#f97316", // orange
    "#f59e0b", // amber
    "#eab308", // yellow
    "#84cc16", // lime
    "#22c55e", // green
    "#10b981", // emerald
  ];

  const getCategoryColor = (index: number) => {
    return categoryColors[index % categoryColors.length];
  };

  const barChartData = useMemo(() => {
    // Group by months for yearly view or by weeks for monthly view
    const data: { [key: string]: { income: number; expense: number } } = {};

    currentItems.forEach((tx) => {
      const date = new Date(tx.date ?? tx.createdAt ?? "");
      let key: string;

      if (selectedPeriod === "yearly") {
        key = `${date.getMonth() + 1}`;
      } else {
        const week = Math.ceil(date.getDate() / 7);
        key = `Tuần ${week}`;
      }

      if (!data[key]) {
        data[key] = { income: 0, expense: 0 };
      }

      const amount = Number(tx.amount) || 0;
      if (tx.type === "INCOME") {
        data[key].income += amount;
      } else {
        data[key].expense += amount;
      }
    });

    const labels = Object.keys(data).sort();
    const incomeData = labels.map((label) => data[label].income);
    const expenseData = labels.map((label) => data[label].expense);

    return {
      labels,
      datasets: [
        {
          data: selectedTab === "income" ? incomeData : expenseData,
          color: (opacity = 1) =>
            selectedTab === "income"
              ? `rgba(34, 197, 94, ${opacity})`
              : `rgba(239, 68, 68, ${opacity})`,
        },
      ],
    };
  }, [currentItems, selectedPeriod, selectedTab]);

  const chartConfig = {
    backgroundColor: "#ffffff",
    backgroundGradientFrom: "#ffffff",
    backgroundGradientTo: "#ffffff",
    decimalPlaces: 0,
    color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
    labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
    formatYLabel: (value: string) => {
      const num = Number(value);
      if (num >= 1000000) {
        return `${(num / 1000000).toFixed(1)}M`;
      } else if (num >= 1000) {
        return `${(num / 1000).toFixed(1)}K`;
      }
      return num.toLocaleString("vi-VN");
    },
    formatTopBarValue: (value: number) => {
      if (value >= 1000000) {
        return `${(value / 1000000).toFixed(1)}M`;
      } else if (value >= 1000) {
        return `${(value / 1000).toFixed(1)}K`;
      }
      return value.toLocaleString("vi-VN");
    },
    style: {
      borderRadius: 16,
    },
    propsForDots: {
      r: "6",
      strokeWidth: "2",
      stroke: "#ffa726",
    },
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: "#f4f4f5" }}>
      {/* Header */}
      
      <View
        style={{
          paddingTop: 54,
          paddingBottom: 16,
          paddingHorizontal: 16,
          backgroundColor: "#34d399",
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={{ color: "white", fontSize: 18 }}>←</Text>
        </TouchableOpacity>

        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <TouchableOpacity
            onPress={() => setSelectedPeriod("monthly")}
            style={{
              paddingHorizontal: 16,
              paddingVertical: 8,
              borderRadius: 20,
              backgroundColor:
                selectedPeriod === "monthly"
                  ? "#f97316"
                  : "rgba(255,255,255,0.2)",
            }}
          >
            <Text style={{ color: "white", fontWeight: "600" }}>
              Hàng Tháng
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setSelectedPeriod("yearly")}
            style={{
              paddingHorizontal: 16,
              paddingVertical: 8,
              borderRadius: 20,
              backgroundColor:
                selectedPeriod === "yearly"
                  ? "#f97316"
                  : "rgba(255,255,255,0.2)",
              marginLeft: 8,
            }}
          >
            <Text style={{ color: "white", fontWeight: "600" }}>Hàng Năm</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity onPress={exportToPDF}>
          <Text style={{ color: "white", fontSize: 18 }}>Xuất file</Text>
        </TouchableOpacity>
      </View>

      {/* Date Navigation */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: 16,
          paddingVertical: 12,
          backgroundColor: "white",
        }}
      >
        <TouchableOpacity onPress={goToPreviousPeriod}>
          <Text style={{ fontSize: 18 }}>‹</Text>
        </TouchableOpacity>
        <Text style={{ fontSize: 16, fontWeight: "600" }}>
          {selectedPeriod === "monthly"
            ? `${currentDate.getMonth() + 1}/${currentDate.getFullYear()} (01/${
                currentDate.getMonth() + 1
              }-${new Date(
                currentDate.getFullYear(),
                currentDate.getMonth() + 1,
                0
              ).getDate()}/${currentDate.getMonth() + 1})`
            : `${currentDate.getFullYear()} (01/01-31/12)`}
        </Text>
        <TouchableOpacity onPress={goToNextPeriod}>
          <Text style={{ fontSize: 18 }}>›</Text>
        </TouchableOpacity>
      </View>

      {/* Financial Summary Cards */}
      <View
        style={{
          flexDirection: "row",
          paddingHorizontal: 16,
          paddingTop: 16,
          gap: 12,
        }}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: "white",
            borderRadius: 12,
            padding: 16,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <View>
            <Text style={{ color: "#6b7280", fontSize: 14 }}>Thu nhập</Text>
            <Text style={{ color: "#3b82f6", fontSize: 18, fontWeight: "800" }}>
              {stats.totalIncome.toLocaleString("vi-VN", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </Text>
          </View>
        </View>
        <View
          style={{
            flex: 1,
            backgroundColor: "white",
            borderRadius: 12,
            padding: 16,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <View>
            <Text style={{ color: "#6b7280", fontSize: 14 }}>Chi tiêu</Text>
            <Text style={{ color: "#ef4444", fontSize: 18, fontWeight: "800" }}>
              {stats.totalExpense.toLocaleString("vi-VN", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </Text>
          </View>
        </View>
      </View>

      {/* Comparison with Previous Month */}
      {selectedPeriod === "monthly" && comparison && (
        <View
          style={{
            paddingHorizontal: 16,
            paddingTop: 12,
          }}
        >
          <TouchableOpacity
            style={{
              backgroundColor: "white",
              borderRadius: 12,
              padding: 16,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <View
              style={{ flexDirection: "row", alignItems: "center", flex: 1 }}
            >
              <Text style={{ fontSize: 20, marginRight: 12 }}>📊</Text>
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    fontSize: 14,
                    color: "#6b7280",
                    marginBottom: 4,
                  }}
                >
                  {selectedTab === "expense" ? "Chi tiêu" : "Thu nhập"} so với
                  tháng trước
                </Text>
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "700",
                    color: (() => {
                      const diff =
                        selectedTab === "expense"
                          ? comparison.expenseDiff
                          : comparison.incomeDiff;
                      // For expense: increase = red (bad), decrease = green (good)
                      // For income: increase = green (good), decrease = red (bad)
                      if (selectedTab === "expense") {
                        return diff >= 0 ? "#ef4444" : "#22c55e";
                      } else {
                        return diff >= 0 ? "#22c55e" : "#ef4444";
                      }
                    })(),
                  }}
                >
                  {(selectedTab === "expense"
                    ? comparison.expenseDiff
                    : comparison.incomeDiff) >= 0
                    ? "Tăng"
                    : "Giảm"}{" "}
                  {Math.abs(
                    selectedTab === "expense"
                      ? comparison.expenseDiff
                      : comparison.incomeDiff
                  ).toLocaleString("vi-VN")}
                  ₫
                </Text>
              </View>
            </View>
            <Text
              style={{
                fontSize: 18,
                color: (() => {
                  const diff =
                    selectedTab === "expense"
                      ? comparison.expenseDiff
                      : comparison.incomeDiff;
                  // For expense: increase = red (bad), decrease = green (good)
                  // For income: increase = green (good), decrease = red (bad)
                  if (selectedTab === "expense") {
                    return diff >= 0 ? "#ef4444" : "#22c55e";
                  } else {
                    return diff >= 0 ? "#22c55e" : "#ef4444";
                  }
                })(),
              }}
            >
              {(selectedTab === "expense"
                ? comparison.expenseDiff
                : comparison.incomeDiff) >= 0
                ? "↑"
                : "↓"}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Donut Charts */}
      <View
        style={{
          backgroundColor: "white",
          paddingVertical: 16,
          paddingHorizontal: 16,
        }}
      >
        <Text
          style={{
            fontSize: 18,
            fontWeight: "700",
            marginBottom: 16,
            paddingHorizontal: 8,
          }}
        >
          Báo cáo danh mục
        </Text>

        {/* Income/Expense Tabs */}
        <View
          style={{
            flexDirection: "row",
            backgroundColor: "#f3f4f6",
            borderRadius: 12,
            padding: 4,
            marginBottom: 24,
          }}
        >
          <TouchableOpacity
            onPress={() => setSelectedTab("expense")}
            style={{
              flex: 1,
              paddingVertical: 12,
              borderRadius: 8,
              backgroundColor:
                selectedTab === "expense" ? "white" : "transparent",
              alignItems: "center",
              shadowColor: selectedTab === "expense" ? "#000" : "transparent",
              shadowOffset: { width: 0, height: 1 },
              shadowOpacity: 0.1,
              shadowRadius: 2,
              elevation: selectedTab === "expense" ? 2 : 0,
            }}
          >
            <Text
              style={{
                fontSize: 16,
                fontWeight: "600",
                color: selectedTab === "expense" ? "#ef4444" : "#6b7280",
              }}
            >
              Chi tiêu
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setSelectedTab("income")}
            style={{
              flex: 1,
              paddingVertical: 12,
              borderRadius: 8,
              backgroundColor:
                selectedTab === "income" ? "white" : "transparent",
              alignItems: "center",
              shadowColor: selectedTab === "income" ? "#000" : "transparent",
              shadowOffset: { width: 0, height: 1 },
              shadowOpacity: 0.1,
              shadowRadius: 2,
              elevation: selectedTab === "income" ? 2 : 0,
            }}
          >
            <Text
              style={{
                fontSize: 16,
                fontWeight: "600",
                color: selectedTab === "income" ? "#22c55e" : "#6b7280",
              }}
            >
              Thu nhập
            </Text>
          </TouchableOpacity>
        </View>

        {/* Single Donut Chart - changes based on selectedTab */}
        <View style={{ alignItems: "center", marginBottom: 24 }}>
          <DonutChart
            data={
              selectedTab === "income"
                ? categoryData.income.length > 0
                  ? categoryData.income
                  : [{ name: "Khác", amount: 0, percentage: 100 }]
                : categoryData.expense.length > 0
                ? categoryData.expense
                : [{ name: "Khác", amount: 0, percentage: 100 }]
            }
            size={200}
            strokeWidth={30}
            total={
              selectedTab === "income" ? stats.totalIncome : stats.totalExpense
            }
            type={selectedTab}
          />
        </View>

        {/* Category Detail List */}
        <View style={{ marginBottom: 24 }}>
          <Text
            style={{
              fontSize: 16,
              fontWeight: "600",
              marginBottom: 12,
              paddingHorizontal: 8,
            }}
          >
            Chi tiết theo danh mục
          </Text>
          {(selectedTab === "income"
            ? categoryData.income.length > 0
              ? categoryData.income
              : []
            : categoryData.expense.length > 0
            ? categoryData.expense
            : []
          ).map((category, index) => (
            <View
              key={`${category.name}-${index}`}
              style={{
                backgroundColor: "#f9fafb",
                borderRadius: 12,
                padding: 16,
                marginBottom: 8,
                flexDirection: "row",
                alignItems: "center",
                borderLeftWidth: 4,
                borderLeftColor: getCategoryColor(index),
              }}
            >
              <View
                style={{
                  width: 12,
                  height: 12,
                  borderRadius: 6,
                  backgroundColor: getCategoryColor(index),
                  marginRight: 12,
                }}
              />
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    fontSize: 15,
                    fontWeight: "700",
                    color: "#111827",
                    marginBottom: 4,
                  }}
                >
                  {category.name}
                </Text>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <Text
                    style={{
                      fontSize: 16,
                      fontWeight: "800",
                      color: selectedTab === "income" ? "#22c55e" : "#ef4444",
                    }}
                  >
                    {category.amount.toLocaleString("vi-VN")} ₫
                  </Text>
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 8,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: "600",
                        color: "#6b7280",
                      }}
                    >
                      {category.count} giao dịch
                    </Text>
                    <View
                      style={{
                        backgroundColor:
                          selectedTab === "income"
                            ? "rgba(34, 197, 94, 0.1)"
                            : "rgba(239, 68, 68, 0.1)",
                        paddingHorizontal: 8,
                        paddingVertical: 4,
                        borderRadius: 6,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: "700",
                          color:
                            selectedTab === "income" ? "#22c55e" : "#ef4444",
                        }}
                      >
                        {Math.round(category.percentage)}%
                      </Text>
                    </View>
                  </View>
                </View>
              </View>
            </View>
          ))}
          {(selectedTab === "income"
            ? categoryData.income.length
            : categoryData.expense.length) === 0 && (
            <View
              style={{
                backgroundColor: "#f9fafb",
                borderRadius: 12,
                padding: 24,
                alignItems: "center",
              }}
            >
              <Text style={{ color: "#6b7280", fontSize: 14 }}>
                Chưa có dữ liệu cho danh mục này
              </Text>
            </View>
          )}
        </View>

        {/* Bar Chart */}
        <View style={{ alignItems: "center" }}>
          <Text style={{ fontSize: 16, fontWeight: "600", marginBottom: 16 }}>
            Xu hướng {selectedTab === "expense" ? "chi tiêu" : "thu nhập"}
          </Text>
          <BarChart
            data={barChartData}
            width={screenWidth - 32}
            height={220}
            chartConfig={chartConfig}
            verticalLabelRotation={30}
            showValuesOnTopOfBars
            fromZero
            yAxisLabel=""
            yAxisSuffix=""
          />
        </View>
      </View>
    </ScrollView>
  );
}
