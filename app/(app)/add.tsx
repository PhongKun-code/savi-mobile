import { createTransactionSpeechApi } from "@/services/api";
import { useMutation, useQueryClient } from "@tanstack/react-query";
//import { useKeepAwake } from 'expo-keep-awake';
import { useRouter } from "expo-router";
import {
  ExpoSpeechRecognitionModule,
  useSpeechRecognitionEvent,
} from "expo-speech-recognition";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Linking,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from "react-native";
import Toast from "react-native-toast-message";
export default function AddQuick() {
  const router = useRouter();
  // Màn hình sẽ luôn sáng khi người dùng đang ở trang này
  //useKeepAwake();
  const [text, setText] = useState("");
  const [listening, setListening] = useState(false);
  const [permissionStatus, setPermissionStatus] = useState<string>("checking");

  // Dùng useRef cho timeout để tránh re-render và dễ clear
  const silenceTimer = useRef<any>(null);
  
  const queryClient = useQueryClient();

  // Hàm reset thời gian chờ im lặng
  const resetSilenceTimer = () => {
    if (silenceTimer.current) clearTimeout(silenceTimer.current);
    
    // Nếu không nói gì trong 3 giây thì tự tắt
    silenceTimer.current = setTimeout(() => {
      console.log("Phát hiện im lặng, tự động dừng.");
      stop();
    }, 3000); 
  };

  useSpeechRecognitionEvent("start", () => {
    setListening(true);
    resetSilenceTimer(); // Bắt đầu đếm ngược khi bắt đầu nghe
  });

  useSpeechRecognitionEvent("end", () => {
    setListening(false);
    if (silenceTimer.current) clearTimeout(silenceTimer.current);
  });

  useSpeechRecognitionEvent("result", (e) => {
    // Mỗi khi có kết quả mới (người dùng đang nói), reset lại timer
    resetSilenceTimer(); 

    const last = e.results?.at(-1);
    if (last?.transcript) {
      // Nối thêm vào văn bản cũ thay vì ghi đè (tuỳ logic bạn muốn)
      // Ở đây tôi giữ logic ghi đè của bạn vì usually speech engine trả về full sentence
      setText(last.transcript);
    }
  });

  useSpeechRecognitionEvent("error", (e) => {
    setListening(false);
    if (silenceTimer.current) clearTimeout(silenceTimer.current);
    
    // Bỏ qua lỗi "No speech detected" để tránh spam Toast nếu người dùng chỉ im lặng
    if (e.message !== "No speech detected") {
        Toast.show({
        type: "error",
        text1: "Lỗi nhận dạng",
        text2: e.message,
        });
    }
  });

  useEffect(() => {
    const checkPermission = async () => {
      // Sử dụng hàm của thư viện để check quyền chuẩn trên cả iOS/Android
      const result = await ExpoSpeechRecognitionModule.getPermissionsAsync();
      setPermissionStatus(result.status);
    };

    checkPermission();

    return () => {
      ExpoSpeechRecognitionModule.stop();
      if (silenceTimer.current) clearTimeout(silenceTimer.current);
    };
  }, []);

  const requestPermission = async () => {
    // Hàm này hỗ trợ cả iOS (Info.plist) và Android
    const result = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
    setPermissionStatus(result.status);
    
    if (result.granted) {
      Toast.show({ type: "success", text1: "Đã cấp quyền micro!" });
    } else {
        // Nếu bị từ chối vĩnh viễn, mở cài đặt
        if (!result.canAskAgain) {
            Linking.openSettings();
        }
    }
  };

  const start = async () => {
    try {
      const perms = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!perms.granted) {
        Toast.show({ type: "error", text1: "Thiếu quyền micro" });
        return;
      }

      await ExpoSpeechRecognitionModule.start({
        lang: "vi-VN",
        interimResults: true,
        maxAlternatives: 1,
        // Android: true giúp nhận dạng liên tục tốt hơn, nhưng false tương thích rộng hơn
        requiresOnDeviceRecognition: false, 
        // iOS: Thêm context category
        iosCategory: {
            category: "playAndRecord",
            mode: "measurement",
            categoryOptions: ["allowBluetooth", "defaultToSpeaker"]
        }
      });
    } catch (e: any) {
      console.log("Start error:", e);
    }
  };

  const stop = async () => {
    try {
      if (silenceTimer.current) clearTimeout(silenceTimer.current);
      await ExpoSpeechRecognitionModule.stop();
    } catch {}
  };

  const { mutate: submit, isPending } = useMutation({
    mutationFn: () => createTransactionSpeechApi(text).then((r) => r.data),
    onSuccess: () => {
      Toast.show({ type: "success", text1: "Đã tạo giao dịch!" });
      setText("");
      stop(); // Dừng mic nếu đang bật
      
      queryClient.invalidateQueries({ queryKey: ["wallet"] });
      queryClient.invalidateQueries({ queryKey: ["me"] });
      queryClient.invalidateQueries({ queryKey: ["transactions-today"] });
      queryClient.invalidateQueries({ queryKey: ["budget-category"] });

      // Có thể back về home luôn nếu muốn
      // router.back(); 
    },
    onError: (e: any) => {
      Toast.show({
        type: "error",
        text1: "Tạo thất bại",
        text2: e?.response?.data?.message || "Không hiểu ý định câu nói",
      });
    },
  });

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: "#22c55e",
        paddingTop: 44,
        paddingHorizontal: 24,
        paddingBottom: 32,
        justifyContent: "space-between",
      }}
    >
      {/* Header */}
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={{ fontSize: 32, color: "white" }}>×</Text>
        </TouchableOpacity>
        <Text style={{ fontSize: 20, fontWeight: "700", color: "white" }}>
          Ghi nhanh bằng giọng nói
        </Text>
        <View style={{ width: 32 }} />
      </View>

      <View style={{ alignItems: "center", gap: 20, marginTop: 16 }}>
        {/* Giữ nguyên phần UI hiển thị hướng dẫn của bạn ở đây */}
        <View
          style={{
            width: 120, height: 120, borderRadius: 60,
            backgroundColor: listening ? "rgba(255,255,255,0.4)" : "rgba(255,255,255,0.25)", // Hiệu ứng khi đang nghe
            alignItems: "center", justifyContent: "center",
            borderWidth: listening ? 2 : 0, borderColor: 'white'
          }}
        >
          <Image
            source={require("../../assets/images/transaction.png")}
            style={{ width: 56, height: 56, tintColor: "#ffffff" }}
          />
        </View>

        <Text
          style={{
            textAlign: "center", color: "white",
            lineHeight: 20, opacity: 0.9,
          }}
        >
          Ví dụ: "Ăn sáng hết ba mươi nghìn"
        </Text>
      </View>

      {permissionStatus !== "granted" && (
        <TouchableOpacity
            onPress={requestPermission}
            style={{
                backgroundColor: 'rgba(0,0,0,0.2)', padding: 10, borderRadius: 8, alignItems: 'center'
            }}
        >
            <Text style={{color: 'white', fontWeight: 'bold'}}>⚠️ Nhấn để cấp quyền Micro</Text>
        </TouchableOpacity>
      )}

      <View
        style={{
          backgroundColor: "rgba(255,255,255,0.35)",
          borderRadius: 16,
          padding: 16,
          marginTop: 24,
          flex: 1, // Để nó giãn ra
          marginBottom: 20
        }}
      >
        <TextInput
          placeholder="Đang nghe..."
          placeholderTextColor="rgba(255,255,255,0.6)"
          value={text}
          onChangeText={setText}
          multiline
          style={{
            flex: 1,
            color: "white",
            fontSize: 18,
            textAlignVertical: 'top'
          }}
        />
      </View>

      <View style={{ alignItems: "center", gap: 16 }}>
        {/* Nút Micro to */}
        <TouchableOpacity
          onPress={listening ? stop : start}
          style={{
            width: 72, height: 72, borderRadius: 36,
            backgroundColor: "white",
            alignItems: "center", justifyContent: "center",
            elevation: 5, shadowColor: '#000', shadowOffset: {width: 0, height: 2}, shadowOpacity: 0.25
          }}
        >
            {listening ? (
                 <Text style={{ fontSize: 32 }}>⬛</Text> // Icon Stop
            ) : (
                 <Text style={{ fontSize: 36 }}>🎤</Text> // Icon Mic
            )}
        </TouchableOpacity>

        <Text style={{ color: "white", fontWeight: "600" }}>
          {listening ? "Đang lắng nghe..." : "Nhấn để nói"}
        </Text>

        <View style={{ flexDirection: "row", gap: 12, width: "100%" }}>
          <TouchableOpacity
            onPress={() => setText('')}
            style={{
              flex: 1, height: 48, borderRadius: 999,
              borderWidth: 1, borderColor: "rgba(255,255,255,0.6)",
              alignItems: "center", justifyContent: "center",
              backgroundColor: "rgba(255,255,255,0.1)",
            }}
          >
            <Text style={{ color: "white", fontWeight: "700" }}>Xoá</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            onPress={() => submit()}
            disabled={!text || isPending}
            style={{
              flex: 2, height: 48, borderRadius: 999,
              alignItems: "center", justifyContent: "center",
              backgroundColor: text ? "white" : "rgba(255,255,255,0.3)",
            }}
          >
            {isPending ? (
              <ActivityIndicator color="#2b9dfd" />
            ) : (
              <Text style={{ color: text ? "#2b9dfd" : "rgba(255,255,255,0.5)", fontWeight: "700" }}>
                GỬI GIAO DỊCH
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}