import { analyzeSpendingAiApi } from "@/services/api";
import { useAuthStore } from "@/store/auth";
import { Ionicons } from '@expo/vector-icons'; // Dùng icon của Expo
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Dimensions,
    Image,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from "react-native";
import Markdown from 'react-native-markdown-display'; // Cần cài thư viện này

const { width } = Dimensions.get('window');

export default function SuggestScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const [analysis, setAnalysis] = useState<string | null>(null);
  
  // State tạo hiệu ứng loading text
  const [loadingText, setLoadingText] = useState("Đang kết nối...");

  const {
    mutate: analyze,
    isPending,
    error,
  } = useMutation({
    mutationFn: async () => (await analyzeSpendingAiApi()).data,
    onSuccess: (data) => {
      const message =
        typeof data === "string" ? data : data?.message ?? data?.data ?? "";
      setAnalysis(message || "Trợ lý chưa có câu trả lời.");
    },
  });

  // Hiệu ứng chữ loading thay đổi
  useEffect(() => {
    if (isPending) {
        const texts = ["Đang đọc dữ liệu ví...", "Đang phân tích xu hướng...", "Đang tổng hợp lời khuyên..."];
        let i = 0;
        const interval = setInterval(() => {
            setLoadingText(texts[i % texts.length]);
            i++;
        }, 1500);
        return () => clearInterval(interval);
    }
  }, [isPending]);

  const actions = [
    {
      id: "analyze",
      label: "Phân tích chi tiêu",
      desc: "Xem xu hướng & lời khuyên",
      icon: "analytics-outline",
      color: "#34d399", // Violet
      promptType: "ANALYZE",
      go: () => {
        setAnalysis(null);
        analyze();
      },
    }
    // {
    //   id: "score",
    //   label: "Chấm điểm ví",
    //   desc: "Sắp ra mắt",
    //   icon: "ribbon-outline",
    //   color: "#10b981", // Emerald
    //   promptType: "SCORE",
    //   go: () => {},
    //   setScore: true
    // },
    // // Thêm các action khác nếu cần
    // {
    //   id:"forecast",
    //   label: "Dự báo chi tiêu",
    //   desc: "Sắp ra mắt",
    //   icon: "trending-up-outline",
    //   color: "#f59e0b", // Amber
    //   promptType: "FORECAST",
    //   go: () => {},
    //   disabled: true
    // },
    // {
    //   id:"waste",
    //   label: "Phát hiện lãng phí", 
    //   desc: "Tìm điểm lãng phí chi tiêu",
    //   icon:"search-circle-outline",
    //   color: "#ef4444", // Red
    //   promptType: "WASTE",  
    //   go: () => {},
    //   disabled: true
    // }
  ];

  return (
    <View style={{ flex: 1, backgroundColor: "#F9FAFB" }}>
      <StatusBar barStyle="dark-content" />
      
      {/* Header với Background cong nhẹ */}
      <View style={{ 
          backgroundColor: "#34d399", 
          paddingTop: 50, 
          paddingBottom: 30,
          borderBottomLeftRadius: 30,
          borderBottomRightRadius: 30,
          paddingHorizontal: 20
      }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <TouchableOpacity 
                onPress={() => router.back()}
                style={{ backgroundColor: 'rgba(255,255,255,0.2)', padding: 8, borderRadius: 12 }}
            >
                <Ionicons name="arrow-back" size={24} color="white" />
            </TouchableOpacity>
            <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
                 <Text style={{color: 'white', fontWeight: 'bold', fontSize: 18}}>Moni AI</Text>
                 <View style={{width: 8, height: 8, borderRadius: 4, backgroundColor: '#22c55e'}} />
            </View>
            <View style={{width: 40}} /> 
        </View>

        {/* Avatar & Welcome */}
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 24, gap: 16 }}>
            <View style={{ 
                width: 60, height: 60, borderRadius: 30, backgroundColor: 'white', 
                alignItems: 'center', justifyContent: 'center',
                borderWidth: 3, borderColor: 'rgba(255,255,255,0.3)'
            }}>
                <Image 
                    source={require("../../assets/images/logo.png")} // Thay bằng icon robot/logo app
                    style={{width: 40, height: 40}}
                    resizeMode="contain" 
                />
            </View>
            <View>
                <Text style={{color: 'rgba(255,255,255,0.8)', fontSize: 14}}>Xin chào,</Text>
                <Text style={{color: 'white', fontWeight: '800', fontSize: 20}}>
                    {user?.fullName || "Bạn của tôi"}
                </Text>
            </View>
        </View>
      </View>

      <ScrollView 
        style={{ flex: 1 }} 
        contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        
        {/* Section: Actions Grid */}
        <Text style={{fontSize: 16, fontWeight: '700', color: '#374151', marginBottom: 12}}>
            Tôi có thể giúp gì?
        </Text>
        
        <View style={{ flexDirection: 'row', gap: 12, marginBottom: 24 }}>
            {actions.map((item, index) => (
                <TouchableOpacity
                    key={index}
                    activeOpacity={0.8}
                    onPress={item.go}
                    //disabled={item.disabled}
                    style={{
                        flex: 1,
                        backgroundColor: 'white',
                        padding: 16,
                        borderRadius: 20,
                        gap: 12,
                       // opacity: item.disabled ? 0.6 : 1,
                        // Shadow
                        shadowColor: "#000",
                        shadowOffset: { width: 0, height: 4 },
                        shadowOpacity: 0.05,
                        shadowRadius: 10,
                        elevation: 2,
                    }}
                >
                    <View style={{
                        width: 40, height: 40, borderRadius: 12, 
                        backgroundColor: item.color + '20', // thêm opacity 20%
                        alignItems: 'center', justifyContent: 'center'
                    }}>
                        <Ionicons name={item.icon as any} size={22} color={item.color} />
                    </View>
                    <View>
                        <Text style={{fontWeight: '700', color: '#1f2937'}}>{item.label}</Text>
                        <Text style={{fontSize: 11, color: '#9ca3af', marginTop: 2}}>{item.desc}</Text>
                    </View>
                </TouchableOpacity>
            ))}
        </View>

        {/* Section: Result Area */}
        <View>
            <Text style={{fontSize: 16, fontWeight: '700', color: '#374151', marginBottom: 12}}>
                Kết quả phân tích
            </Text>

            {/* Empty State */}
            {!isPending && !analysis && !error && (
                <View style={{ 
                    backgroundColor: 'white', borderRadius: 24, padding: 40, 
                    alignItems: 'center', justifyContent: 'center', borderStyle: 'dashed', borderWidth: 2, borderColor: '#e5e7eb'
                }}>
                    <Ionicons name="sparkles-outline" size={48} color="#d1d5db" />
                    <Text style={{textAlign: 'center', color: '#9ca3af', marginTop: 16}}>
                        Chọn một hành động phía trên để Moni bắt đầu phân tích nhé!
                    </Text>
                </View>
            )}

            {/* Loading State */}
            {isPending && (
                <View style={{ backgroundColor: 'white', borderRadius: 24, padding: 30, alignItems: 'center', gap: 16 }}>
                    <ActivityIndicator size="large" color="#34d399" />
                    <Text style={{ color: '#6b7280', fontStyle: 'italic' }}>
                        {loadingText}
                    </Text>
                </View>
            )}

            {/* Error State */}
            {error && (
                 <View style={{ backgroundColor: '#fee2e2', borderRadius: 24, padding: 20, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <Ionicons name="alert-circle" size={24} color="#ef4444" />
                    <Text style={{ color: '#b91c1c', flex: 1 }}>
                        Có lỗi kết nối. Vui lòng kiểm tra mạng và thử lại.
                    </Text>
                </View>
            )}

            {/* Success State */}
            {analysis && (
                <View style={{ 
                    backgroundColor: 'white', 
                    borderRadius: 24, 
                    padding: 20,
                    shadowColor: "#34d399",
                    shadowOffset: { width: 0, height: 10 },
                    shadowOpacity: 0.1,
                    shadowRadius: 20,
                    elevation: 5,
                }}>
                    <View style={{flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16, borderBottomWidth: 1, borderBottomColor: '#f3f4f6', paddingBottom: 12}}>
                        <Ionicons name="chatbubble-ellipses" size={20} color="#34d399" />
                        <Text style={{fontWeight: '700', color: '#34d399'}}>Góc nhìn của Moni</Text>
                    </View>
                    
                    {/* Render Markdown để văn bản đẹp hơn */}
                    <Markdown style={markdownStyles}>
                        {analysis}
                    </Markdown>
                    
                    <View style={{marginTop: 20, paddingTop: 16, borderTopWidth: 1, borderTopColor: '#f3f4f6'}}>
                        <Text style={{fontSize: 12, color: '#34d399', fontStyle: 'italic', textAlign: 'center'}}>
                            * Phân tích dựa trên dữ liệu giao dịch gần đây của bạn.
                        </Text>
                    </View>
                </View>
            )}
        </View>

      </ScrollView>
    </View>
  );
}

// Style riêng cho Markdown
const markdownStyles = StyleSheet.create({
    body: { fontSize: 15, lineHeight: 24, color: '#374151' },
    heading1: { fontSize: 20, fontWeight: 'bold', color: '#111827', marginBottom: 10 },
    heading2: { fontSize: 18, fontWeight: 'bold', color: '#111827', marginTop: 10, marginBottom: 8 },
    strong: { fontWeight: 'bold', color: '#34d399' },
    list_item: { marginBottom: 6 },
});