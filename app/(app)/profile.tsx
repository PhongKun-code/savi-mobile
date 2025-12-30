import { getUserApi } from "@/services/api";
import { useAuthStore } from "@/store/auth";
import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import React from "react";
import {
  Alert,
  Image,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

// --- CONSTANTS ---
const COLORS = {
  primary: "#10B981", // Emerald 500
  background: "#F3F4F6",
  card: "#FFFFFF",
  textMain: "#1F2937",
  textSub: "#6B7280",
  danger: "#EF4444",
  border: "#E5E7EB",
};

export default function Profile() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  // Fetch User Data
  const { data: userData } = useQuery({
    queryKey: ["me"],
    queryFn: async () => (await getUserApi()).data as any,
  });

  const handleLogout = () => {
    Alert.alert("Đăng xuất", "Bạn có chắc chắn muốn đăng xuất?", [
      { text: "Hủy", style: "cancel" },
      {
        text: "Đăng xuất",
        style: "destructive",
        onPress: () => {
          logout();
          router.replace("/login");
        },
      },
    ]);
  };

  // Reusable Menu Item Component
  const MenuItem = ({ icon, label, onPress, isDestructive = false, showBorder = true }: any) => (
    <TouchableOpacity
      style={[styles.menuItem, showBorder && styles.menuItemBorder]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={[styles.iconBox, isDestructive && { backgroundColor: '#FEE2E2' }]}>
        <Feather
          name={icon}
          size={20}
          color={isDestructive ? COLORS.danger : COLORS.primary}
        />
      </View>
      <Text style={[styles.menuText, isDestructive && { color: COLORS.danger, fontWeight: '600' }]}>
        {label}
      </Text>
      <Feather name="chevron-right" size={20} color="#D1D5DB" />
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* 1. Header Background */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Cá Nhân</Text>
      </View>

      <ScrollView
        style={styles.content}
        contentContainerStyle={{ paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* 2. User Profile Card (Overlap Header) */}
        <View style={styles.profileCard}>
          <View style={styles.avatarContainer}>
            <Image
              source={
                userData?.avatar
                  ? { uri: userData.avatar }
                  : require("../../assets/images/savi.png") // Default avatar
              }
              style={styles.avatar}
            />
            {/* <TouchableOpacity style={styles.editAvatarBtn}>
              <Feather name="camera" size={14} color="white" />
            </TouchableOpacity> */}
          </View>
          
          <Text style={styles.userName}>
            {user?.fullName || user?.userName || "Savi User"}
          </Text>
          <Text style={styles.userEmail}>{user?.email || "user@example.com"}</Text>

          {/* <TouchableOpacity 
            style={styles.editProfileBtn}
           //onPress={() => router.push("/profile-edit")} // Giả định có trang này
          >
            <Text style={styles.editProfileText}>Chỉnh sửa hồ sơ</Text>
          </TouchableOpacity> */}
        </View>

        {/* 3. Finance Group (MỚI) */}
        <Text style={styles.sectionTitle}>Tài chính</Text>
        <View style={styles.menuGroup}>
          <MenuItem 
            icon="pie-chart" 
            label="Báo cáo thống kê" 
            onPress={() => router.push("/statistics")} 
          />
          <MenuItem 
            icon="list" 
            label="Quản lý danh mục" 
            onPress={() => router.push("/categories")} 
            showBorder={false}
          />
        </View>

        {/* 4. Account Settings Group */}
        <Text style={styles.sectionTitle}>Tài khoản</Text>
        <View style={styles.menuGroup}>
          <MenuItem 
            icon="lock" 
            label="Đổi mật khẩu" 
            onPress={() => router.push("/forgot")} 
          />
          {/* <MenuItem 
            icon="bell" 
            label="Cài đặt thông báo" 
            onPress={() => {}} 
          />
          <MenuItem 
            icon="shield" 
            label="Bảo mật & Quyền riêng tư" 
            onPress={() => {}} 
            showBorder={false} 
          /> */}
        </View>

        {/* 5. General Settings Group */}
        <Text style={styles.sectionTitle}>Ứng dụng</Text>
        <View style={styles.menuGroup}>
          <MenuItem 
            icon="help-circle" 
            label="Trợ giúp & Hỗ trợ" 
            onPress={() => {}} 
          />
          <MenuItem 
            icon="info" 
            label="Về Savi" 
            onPress={() => {}} 
            showBorder={false} 
          />
        </View>

        {/* 6. Logout Button */}
        <TouchableOpacity
          style={styles.logoutBtn}
          onPress={handleLogout}
          activeOpacity={0.8}
        >
          <Feather name="log-out" size={20} color={COLORS.danger} />
          <Text style={styles.logoutText}>Đăng xuất</Text>
        </TouchableOpacity>

        <Text style={styles.versionText}>Phiên bản 1.0.0</Text>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  // Header
  header: {
    backgroundColor: COLORS.primary,
    height: 180,
    paddingTop: Platform.OS === 'android' ? 40 : 60,
    alignItems: 'center',
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: 'white',
  },
  content: {
    flex: 1,
    marginTop: -80, // Đẩy nội dung lên để Overlap
    paddingHorizontal: 20,
  },
  // Profile Card
  profileCard: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
    marginBottom: 24,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 16,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 4,
    borderColor: '#F0FDF4', // Viền xanh siêu nhạt
  },
  editAvatarBtn: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: COLORS.primary,
    padding: 8,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'white',
  },
  userName: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.textMain,
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    color: COLORS.textSub,
    marginBottom: 16,
  },
  editProfileBtn: {
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: 20,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#D1FAE5',
  },
  editProfileText: {
    color: COLORS.primary,
    fontWeight: '600',
    fontSize: 14,
  },
  // Section & Menu
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textSub,
    marginBottom: 12,
    marginLeft: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  menuGroup: {
    backgroundColor: 'white',
    borderRadius: 16,
    paddingHorizontal: 16,
    marginBottom: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
  },
  menuItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#ECFDF5', // Xanh rất nhạt
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  menuText: {
    flex: 1,
    fontSize: 16,
    color: COLORS.textMain,
    fontWeight: '500',
  },
  // Logout
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEF2F2', // Đỏ rất nhạt
    paddingVertical: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#FECACA',
    marginBottom: 24,
    gap: 8,
  },
  logoutText: {
    color: COLORS.danger,
    fontSize: 16,
    fontWeight: '700',
  },
  versionText: {
    textAlign: 'center',
    color: '#9CA3AF',
    fontSize: 13,
    marginBottom: 20,
  },
});