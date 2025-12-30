import { forgotPasswordApi, resetPasswordApi } from "@/services/api";
import { useMutation } from "@tanstack/react-query";
import { router } from "expo-router";
import React, { useState } from "react";
import { Image, Text, TextInput, TouchableOpacity, View } from "react-native";
import Toast from "react-native-toast-message";

export default function ResetPassword() {
  const [step, setStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showNew, setShowNew] = useState(false);

  const { mutate: requestReset, isPending: isSending } = useMutation({
    mutationFn: () => forgotPasswordApi(email).then((r) => r.data),
    onSuccess: () => {
      Toast.show({ type: "success", text1: "Đã gửi mã đổi mật khẩu" });
      setStep(2);
    },
    onError: (e: any) => {
      Toast.show({ type: "error", text1: "Gửi thất bại", text2: e?.message });
    },
  });

  const { mutate: doReset, isPending: isReseting } = useMutation({
    mutationFn: () =>
      resetPasswordApi(email, code, newPassword).then((r) => r.data),
    onSuccess: () => {
      Toast.show({ type: "success", text1: "Đổi mật khẩu thành công" });
      router.replace("/login");
    },
    onError: (e: any) => {
      Toast.show({
        type: "error",
        text1: "Đổi mật khẩu thất bại",
        text2: e?.message,
      });
    },
  });

  return (
    <View style={{ flex: 1, paddingHorizontal: 20, paddingTop: 72 }}>
      <View style={{ alignItems: "center", marginBottom: 32 }}>
        <Text style={{ color: "#059669", fontWeight: "700" }}>
          Khôi phục mật khẩu
        </Text>
        <Text
          style={{
            fontSize: 28,
            fontWeight: "800",
            color: "#059669",
            marginTop: 4,
          }}
        >
          Reset
        </Text>
      </View>

      <View style={{ alignItems: "center", marginBottom: 28 }}>
        <Image
          source={require("../../assets/images/savi.png")}
          style={{ width: 120, height: 120, resizeMode: "contain" }}
        />
        <Text
          style={{
            marginTop: 8,
            fontSize: 32,
            fontWeight: "800",
            letterSpacing: 2,
            color: "#10b981",
          }}
        >
          SAVI
        </Text>
      </View>

      {step === 1 ? (
        <View style={{ gap: 12 }}>
          <View
            style={{
              borderWidth: 1,
              borderColor: "#e5e7eb",
              borderRadius: 10,
              paddingHorizontal: 14,
              height: 48,
              justifyContent: "center",
            }}
          >
            <TextInput
              placeholder="Email"
              placeholderTextColor="#000"
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
              style={{ fontSize: 16 }}
            />
          </View>

          <TouchableOpacity
            onPress={() => requestReset()}
            style={{
              height: 52,
              backgroundColor: "#10b981",
              borderRadius: 10,
              alignItems: "center",
              justifyContent: "center",
              marginTop: 8,
            }}
            activeOpacity={0.8}
          >
            <Text style={{ color: "white", fontSize: 16, fontWeight: "700" }}>
              {isSending ? "Đang gửi..." : "Gửi mã xác thực"}
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={{ gap: 12 }}>
          <View
            style={{
              borderWidth: 1,
              borderColor: "#e5e7eb",
              borderRadius: 10,
              paddingHorizontal: 14,
              height: 48,
              justifyContent: "center",
            }}
          >
            <TextInput
              placeholder="Mã xác thực"
              placeholderTextColor="#000"
              value={code}
              onChangeText={setCode}
              style={{ fontSize: 16 }}
            />
          </View>

          <View
            style={{
              borderWidth: 1,
              borderColor: "#e5e7eb",
              borderRadius: 10,
              paddingHorizontal: 14,
              height: 48,
              flexDirection: "row",
              alignItems: "center",
            }}
          >
            <TextInput
              placeholder="Mật khẩu mới"
              placeholderTextColor="#000"
              secureTextEntry={!showNew}
              value={newPassword}
              onChangeText={setNewPassword}
              style={{ fontSize: 16, flex: 1, color: "#000" }}
            />
            <TouchableOpacity onPress={() => setShowNew((p) => !p)}>
              <Text style={{ color: "#6b7280" }}>
                {showNew ? "Hide" : "Show"}
              </Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            onPress={() => doReset()}
            style={{
              height: 52,
              backgroundColor: "#10b981",
              borderRadius: 10,
              alignItems: "center",
              justifyContent: "center",
              marginTop: 8,
            }}
            activeOpacity={0.8}
          >
            <Text style={{ color: "white", fontSize: 16, fontWeight: "700" }}>
              {isReseting ? "Đang đổi..." : "Xác nhận đổi mật khẩu"}
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}
