import { changePasswordApi } from "@/services/api";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Image, Text, TextInput, TouchableOpacity, View } from "react-native";
import Toast from "react-native-toast-message";

export default function ChangePassword() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);

  const { mutate: changePw, isPending } = useMutation({
    mutationFn: () =>
      changePasswordApi(email, oldPassword, newPassword).then((r) => r.data),
    onSuccess: () => {
      Toast.show({ type: "success", text1: "Đổi mật khẩu thành công" });
      setEmail("");
      setOldPassword("");
      setNewPassword("");
      router.back();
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
          Đổi mật khẩu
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
            placeholder="Mật khẩu cũ"
            placeholderTextColor="#000"
            secureTextEntry={!showOld}
            value={oldPassword}
            onChangeText={setOldPassword}
            style={{ fontSize: 16, flex: 1, color: "#000" }}
          />
          <TouchableOpacity onPress={() => setShowOld((p) => !p)}>
            <Text style={{ color: "#6b7280" }}>
              {showOld ? "Hide" : "Show"}
            </Text>
          </TouchableOpacity>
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
      </View>

      <TouchableOpacity
        onPress={() => changePw()}
        style={{
          height: 52,
          backgroundColor: "#10b981",
          borderRadius: 10,
          alignItems: "center",
          justifyContent: "center",
          marginTop: 16,
        }}
        activeOpacity={0.8}
      >
        <Text style={{ color: "white", fontSize: 16, fontWeight: "700" }}>
          {isPending ? "Loading..." : "Xác nhận đổi mật khẩu"}
        </Text>
      </TouchableOpacity>
    </View>
  );
}
