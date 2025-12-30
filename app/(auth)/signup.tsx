import { signupApi } from "@/services/api";
import { useAuthStore } from "@/store/auth";
import { Feather } from "@expo/vector-icons"; // Thêm bộ icon
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "expo-router";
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

export default function SignUp() {
  // --- LOGIC CŨ (GIỮ NGUYÊN) ---
  const router = useRouter();
  const setCredentials = useAuthStore((s) => s.setCredentials);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const { mutate: doSignUp, isPending } = useMutation({
    mutationFn: () => signupApi(name, email, password).then((r) => r.data),
    onSuccess: (data: any) => {
      Toast.show({
        type: "success",
        text1: "Đăng ký thành công",
        text2: "Vui lòng kiểm tra email để xác thực",
      });
      router.replace({
        pathname: "/verify",
        params: { email: email },
      });
    },
    onError: (e: any) => {
      Toast.show({
        type: "error",
        text1: "Đăng ký thất bại",
        text2: e?.message || "",
      });
    },
  });

  const canSubmit = name.trim() && email.trim() && password.length >= 6;
  // --- HẾT LOGIC CŨ ---

  // --- GIAO DIỆN MỚI ---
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
          <Text style={styles.title}>Tạo tài khoản mới</Text>
          <Text style={styles.subTitle}>Tham gia cộng đồng quản lý tài chính</Text>
        </View>

        {/* 2. Form Section */}
        <View style={styles.form}>
          {/* Full Name Input */}
          <View style={styles.inputContainer}>
            <Feather name="user" size={20} color="#9CA3AF" style={styles.inputIcon} />
            <TextInput
              placeholder="Họ và tên"
              placeholderTextColor="#9CA3AF"
              value={name}
              onChangeText={setName}
              style={styles.input}
            />
          </View>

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
              placeholder="Mật khẩu (tối thiểu 6 ký tự)"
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

          {/* Sign Up Button */}
          <TouchableOpacity
            onPress={() => doSignUp()}
            disabled={!canSubmit || isPending}
            style={[
              styles.signupBtn,
              { backgroundColor: canSubmit ? "#10B981" : "#D1D5DB" }, // Green vs Gray
              { elevation: canSubmit ? 5 : 0 } // Shadow only when active
            ]}
            activeOpacity={0.8}
          >
            {isPending ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text style={styles.signupBtnText}>Đăng Ký</Text>
            )}
          </TouchableOpacity>
        </View>

        {/* 3. Footer Section */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>Đã có tài khoản? </Text>
          <TouchableOpacity onPress={() => router.push("/login")}>
            <Text style={styles.loginLink}>Đăng nhập</Text>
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
    marginBottom: 32,
    marginTop: 40,
  },
  logo: {
    width: 90,
    height: 90,
    resizeMode: "contain",
    marginBottom: 10,
  },
  appName: {
    fontSize: 24,
    fontWeight: "900",
    color: "#10B981",
    letterSpacing: 2,
    marginBottom: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    color: "#1F2937", // Gray 800
    marginBottom: 4,
  },
  subTitle: {
    fontSize: 14,
    color: "#6B7280", // Gray 500
  },
  form: {
    marginBottom: 24,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F3F4F6", // Gray 100 background
    borderRadius: 16,
    height: 56,
    paddingHorizontal: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "transparent",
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
  signupBtn: {
    height: 56,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
    // Shadow props handled dynamically inline based on canSubmit
    shadowColor: "#10B981",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  signupBtnText: {
    color: "white",
    fontSize: 18,
    fontWeight: "700",
  },
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 8,
  },
  footerText: {
    color: "#6B7280",
    fontSize: 15,
  },
  loginLink: {
    color: "#10B981",
    fontWeight: "700",
    fontSize: 15,
  },
});