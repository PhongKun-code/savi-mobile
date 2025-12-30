import { loginApi } from "@/services/api";
import { useAuthStore } from "@/store/auth";
import { Feather } from "@expo/vector-icons"; // Thêm thư viện icon
import { useMutation } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Toast from "react-native-toast-message";

export default function Login() {
  // --- LOGIC CŨ (GIỮ NGUYÊN) ---
  const setCredentials = useAuthStore((s) => s.setCredentials);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const { mutate: doLogin, isPending } = useMutation({
    mutationFn: () => loginApi(email, password).then((r) => r.data),
    onSuccess: (data: any) => {
      const token = data?.access_token as string | undefined;
      const userData = data?.user;

      if (!token) {
        Toast.show({
          type: "error",
          text1: "Đăng nhập thất bại",
          text2: "Không tìm thấy token xác thực",
        });
        return;
      }

      setCredentials({
        user: {
          id: userData?.id || "self",
          userName: userData?.fullName || userData?.email || "User",
          email: userData?.email || email,
          fullName: userData?.fullName,
        },
        token,
      });

      Toast.show({ type: "success", text1: "Đăng nhập thành công!" });
    },
    onError: (e: any) => {
      const message = e?.message || "Đăng nhập thất bại";
      Toast.show({ type: "error", text1: "Lỗi", text2: message });
    },
  });
  // --- HẾT LOGIC CŨ ---

  // --- GIAO DIỆN MỚI (DESIGN) ---
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.container}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. Header Section */}
        <View style={styles.header}>
          <Image
            source={require("../../assets/images/savi.png")}
            style={styles.logo}
          />
          <Text style={styles.appName}>SAVI</Text>
          <Text style={styles.welcomeText}>Chào mừng trở lại!</Text>
          <Text style={styles.subText}>Đăng nhập để tiếp tục quản lý tài chính</Text>
        </View>

        {/* 2. Form Section */}
        <View style={styles.form}>
          {/* Email Input */}
          <View style={styles.inputContainer}>
            <Feather name="mail" size={20} color="#9CA3AF" style={styles.inputIcon} />
            <TextInput
              placeholder="Email"
              placeholderTextColor="#9CA3AF"
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
              style={styles.input}
            />
          </View>

          {/* Password Input */}
          <View style={styles.inputContainer}>
            <Feather name="lock" size={20} color="#9CA3AF" style={styles.inputIcon} />
            <TextInput
              placeholder="Mật khẩu"
              placeholderTextColor="#9CA3AF"
              secureTextEntry={!showPassword}
              value={password}
              onChangeText={setPassword}
              style={styles.input}
            />
            <TouchableOpacity
              onPress={() => setShowPassword((p) => !p)}
              style={styles.eyeIcon}
            >
              <Feather
                name={showPassword ? "eye" : "eye-off"}
                size={20}
                color="#6B7280"
              />
            </TouchableOpacity>
          </View>

          {/* Forgot Password */}
          <TouchableOpacity
            onPress={() => router.push("/reset-password")}
            style={styles.forgotPassBtn}
          >
            <Text style={styles.forgotPassText}>Quên mật khẩu?</Text>
          </TouchableOpacity>

          {/* Login Button */}
          <TouchableOpacity
            onPress={() => doLogin()}
            style={styles.loginBtn}
            activeOpacity={0.8}
            disabled={isPending}
          >
            {isPending ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text style={styles.loginBtnText}>Đăng Nhập</Text>
            )}
          </TouchableOpacity>
        </View>

        {/* 3. Footer Section */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>Chưa có tài khoản? </Text>
          <TouchableOpacity onPress={() => router.push("/signup")}>
            <Text style={styles.signupText}>Đăng ký ngay</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// --- STYLES ---
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  header: {
    alignItems: "center",
    marginBottom: 40,
    marginTop: 60,
  },
  logo: {
    width: 100,
    height: 100,
    resizeMode: "contain",
    marginBottom: 10,
  },
  appName: {
    fontSize: 28,
    fontWeight: "900",
    color: "#10B981", // Emerald Green
    letterSpacing: 3,
    marginBottom: 8,
  },
  welcomeText: {
    fontSize: 22,
    fontWeight: "700",
    color: "#1F2937", // Gray 800
    marginBottom: 8,
  },
  subText: {
    fontSize: 14,
    color: "#6B7280", // Gray 500
  },
  form: {
    marginBottom: 24,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F3F4F6", // Gray 100
    borderRadius: 16,
    height: 56,
    paddingHorizontal: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "transparent", // Có thể đổi màu khi focus nếu muốn
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: "#1F2937",
    height: "100%",
  },
  eyeIcon: {
    padding: 8,
  },
  forgotPassBtn: {
    alignSelf: "flex-end",
    marginBottom: 24,
  },
  forgotPassText: {
    color: "#10B981",
    fontWeight: "600",
    fontSize: 14,
  },
  loginBtn: {
    backgroundColor: "#10B981",
    height: 56,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    // Shadow effect
    shadowColor: "#10B981",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  loginBtnText: {
    color: "white",
    fontSize: 18,
    fontWeight: "700",
  },
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 16,
  },
  footerText: {
    color: "#6B7280",
    fontSize: 15,
  },
  signupText: {
    color: "#10B981",
    fontWeight: "700",
    fontSize: 15,
  },
});