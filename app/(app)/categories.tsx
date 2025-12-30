import {
  deleteUserCategoryApi,
  getDefaultCategoriesApi,
  getUserCategoriesApi,
  updateUserCategoryApi
} from "@/services/api";
import { Feather } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { SwipeListView } from "react-native-swipe-list-view";
import Toast from "react-native-toast-message";

// --- CONSTANTS ---
const COLORS = {
  primary: "#10B981", // Emerald 500
  background: "#F3F4F6",
  card: "#FFFFFF",
  textMain: "#1F2937",
  textSub: "#6B7280",
  income: "#22c55e",
  expense: "#ef4444",
  border: "#E5E7EB",
  danger: "#EF4444",
};

type TxType = "EXPENSE" | "INCOME";

type CategoryItem = {
  id: string;
  name: string;
  kind: "default" | "user";
};

export default function CategoriesScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [type, setType] = useState<TxType>("EXPENSE");
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [categoryName, setCategoryName] = useState("");
  const [modalMode, setModalMode] = useState<"add" | "edit">("add");

  // --- DATA FETCHING ---
  const { data: defaultCategoriesData, isFetching: isFetchingDefault } = useQuery({
    queryKey: ["default-categories", type],
    queryFn: async () => (await getDefaultCategoriesApi(type)).data as any,
  });

  const { data: userCategoriesData, isFetching: isFetchingUser } = useQuery({
    queryKey: ["user-categories", type],
    queryFn: async () => (await getUserCategoriesApi(type)).data as any,
  });

  const list: CategoryItem[] = useMemo(() => {
    const mapData = (data: any, kind: "default" | "user") => {
      const arr = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [];
      return arr.map((c: any) => ({
        id: String(c.id ?? c._id),
        name: c.name ?? c.title,
        kind,
      }));
    };
    const defaults = mapData(defaultCategoriesData, "default");
    const users = mapData(userCategoriesData, "user");
    return [...defaults, ...users];
  }, [defaultCategoriesData, userCategoriesData]);

  const isFetching = isFetchingDefault || isFetchingUser;

  // --- MUTATIONS ---
  const { mutate: remove } = useMutation({
    mutationFn: async (id: string) => (await deleteUserCategoryApi(id)).data,
    onSuccess: () => {
      Toast.show({ type: "success", text1: "Đã xoá danh mục" });
      queryClient.invalidateQueries({ queryKey: ["user-categories", type] });
    },
    onError: (e: any) => Toast.show({ type: "error", text1: "Xoá thất bại", text2: e?.message }),
  });

  const { mutate: update, isPending: isUpdating } = useMutation({
    mutationFn: async ({ id, name }: { id: string; name: string }) =>
      (await updateUserCategoryApi(id, { name })).data,
    onSuccess: () => {
      Toast.show({ type: "success", text1: "Đã cập nhật danh mục" });
      queryClient.invalidateQueries({ queryKey: ["user-categories", type] });
      handleCloseModal();
    },
    onError: (e: any) => Toast.show({ type: "error", text1: "Cập nhật thất bại", text2: e?.message }),
  });

  // --- HANDLERS ---
  const handleEditCategory = (item: CategoryItem) => {
    if (item.kind === "default") {
      Toast.show({ type: "info", text1: "Danh mục mặc định", text2: "Bạn không thể chỉnh sửa danh mục hệ thống" });
      return;
    }
    setSelectedCategory({ id: item.id, name: item.name });
    setCategoryName(item.name);
    setModalMode("edit");
    setIsModalVisible(true);
  };

  const handleAddCategory = () => {
    setCategoryName("");
    setSelectedCategory(null);
    setModalMode("add");
    setIsModalVisible(true);
  };

  const handleSaveCategory = () => {
    if (!categoryName.trim()) {
      Toast.show({ type: "error", text1: "Vui lòng nhập tên danh mục" });
      return;
    }
    if (modalMode === "edit" && selectedCategory) {
      update({ id: selectedCategory.id, name: categoryName.trim() });
    } else {
      // Logic Create (Bạn cần thêm API create vào services/api.ts)
      // create({ name: categoryName.trim(), type });
      Toast.show({ type: "info", text1: "Tính năng thêm mới", text2: "Vui lòng tích hợp API Create User Category" });
      handleCloseModal();
    }
  };

  const handleCloseModal = () => {
    setIsModalVisible(false);
    setSelectedCategory(null);
    setCategoryName("");
    Keyboard.dismiss();
  };

  // --- RENDER UI ---
  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* 1. Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity onPress={() => router.back()} style={styles.iconButton}>
            <Feather name="arrow-left" size={24} color="white" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Quản lý danh mục</Text>
          <View style={{ width: 40 }} />
        </View>

        {/* 2. Tabs Switcher */}
        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tabBtn, type === "EXPENSE" && styles.tabBtnActive]}
            onPress={() => setType("EXPENSE")}
          >
            <Text style={[styles.tabText, type === "EXPENSE" && styles.tabTextActive]}>Khoản Chi</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tabBtn, type === "INCOME" && styles.tabBtnActive]}
            onPress={() => setType("INCOME")}
          >
            <Text style={[styles.tabText, type === "INCOME" && styles.tabTextActive]}>Khoản Thu</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 3. List */}
      <View style={styles.contentContainer}>
        <SwipeListView
          data={list}
          keyExtractor={(i) => `${i.kind}-${i.id}`}
          rightOpenValue={-80}
          disableRightSwipe={true} // Chỉ cho phép vuốt trái để xóa
          contentContainerStyle={{ paddingBottom: 100, paddingTop: 8 }}
          refreshControl={
            <RefreshControl
              refreshing={isFetching}
              onRefresh={() => {
                queryClient.invalidateQueries({ queryKey: ["default-categories", type] });
                queryClient.invalidateQueries({ queryKey: ["user-categories", type] });
              }}
              tintColor={COLORS.primary}
            />
          }
          ListEmptyComponent={() => (
            <View style={styles.emptyState}>
              <Feather name="list" size={48} color={COLORS.textSub} style={{ opacity: 0.3 }} />
              <Text style={styles.emptyText}>{isFetching ? "Đang tải..." : "Chưa có danh mục nào"}</Text>
            </View>
          )}
          renderItem={({ item }) => {
            const isDefault = item.kind === "default";
            // Lấy chữ cái đầu làm avatar
            const initial = item.name ? item.name.charAt(0).toUpperCase() : "?";
            
            return (
              <TouchableOpacity
                activeOpacity={isDefault ? 1 : 0.7}
                onPress={() => handleEditCategory(item)}
                style={styles.itemCard}
              >
                <View style={[styles.iconPlaceholder, { backgroundColor: type === 'EXPENSE' ? '#FEE2E2' : '#DCFCE7' }]}>
                   <Text style={{ fontSize: 18, fontWeight: '700', color: type === 'EXPENSE' ? COLORS.expense : COLORS.income }}>
                      {initial}
                   </Text>
                </View>
                
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemName}>{item.name}</Text>
                  <Text style={styles.itemSub}>
                    {isDefault ? "Mặc định hệ thống" : "Danh mục của bạn"}
                  </Text>
                </View>

                {isDefault ? (
                  <Feather name="lock" size={16} color="#9CA3AF" />
                ) : (
                  <Feather name="edit-2" size={16} color={COLORS.primary} />
                )}
              </TouchableOpacity>
            );
          }}
          renderHiddenItem={({ item }) => {
            if (item.kind === "default") return null; // Không cho xóa default
            return (
              <View style={styles.rowBack}>
                <TouchableOpacity
                  style={styles.deleteBtn}
                  onPress={() => remove(String(item.id))}
                >
                  <Feather name="trash-2" size={24} color="white" />
                </TouchableOpacity>
              </View>
            );
          }}
        />
      </View>

      {/* 4. FAB - Add Button */}
      {/* <TouchableOpacity 
        style={styles.fab} 
        activeOpacity={0.8}
        onPress={handleAddCategory}
      >
        <Feather name="plus" size={30} color="white" />
      </TouchableOpacity> */}

      {/* 5. Modal Edit/Add */}
      <Modal
        visible={isModalVisible}
        transparent
        animationType="fade"
        onRequestClose={handleCloseModal}
      >
        <KeyboardAvoidingView 
           behavior={Platform.OS === "ios" ? "padding" : "height"}
           style={styles.modalOverlay}
        >
           <TouchableWithoutFeedback onPress={handleCloseModal}>
             <View style={styles.modalBackdrop} />
           </TouchableWithoutFeedback>
           
           <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                 <Text style={styles.modalTitle}>
                   {modalMode === 'edit' ? 'Chỉnh sửa danh mục' : 'Thêm danh mục mới'}
                 </Text>
                 <TouchableOpacity onPress={handleCloseModal}>
                    <Feather name="x" size={24} color={COLORS.textSub} />
                 </TouchableOpacity>
              </View>

              <View style={styles.inputContainer}>
                 <Text style={styles.inputLabel}>Tên danh mục</Text>
                 <TextInput
                    placeholder="Ví dụ: Mua sắm, Ăn uống..."
                    value={categoryName}
                    onChangeText={setCategoryName}
                    style={styles.input}
                    autoFocus
                 />
              </View>

              <View style={styles.modalActions}>
                 <TouchableOpacity 
                    style={styles.btnCancel} 
                    onPress={handleCloseModal}
                 >
                    <Text style={styles.btnCancelText}>Hủy</Text>
                 </TouchableOpacity>
                 <TouchableOpacity 
                    style={styles.btnSave} 
                    onPress={handleSaveCategory}
                    disabled={isUpdating}
                 >
                    <Text style={styles.btnSaveText}>
                        {isUpdating ? "Đang lưu..." : "Lưu"}
                    </Text>
                 </TouchableOpacity>
              </View>
           </View>
        </KeyboardAvoidingView>
      </Modal>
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
    paddingTop: Platform.OS === 'android' ? 40 : 50,
    paddingBottom: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
    zIndex: 10,
  },
  headerTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "white",
  },
  iconButton: {
    padding: 8,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 12,
  },
  // Tabs
  tabContainer: {
    flexDirection: "row",
    backgroundColor: "rgba(0,0,0,0.1)",
    borderRadius: 12,
    marginHorizontal: 16,
    padding: 4,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: "center",
  },
  tabBtnActive: {
    backgroundColor: "white",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  tabText: {
    color: "rgba(255,255,255,0.8)",
    fontWeight: "600",
    fontSize: 14,
  },
  tabTextActive: {
    color: COLORS.primary,
    fontWeight: "700",
  },
  // Content
  contentContainer: {
    flex: 1,
    marginTop: -15, // Overlap Header
    paddingHorizontal: 16,
  },
  // List Item
  itemCard: {
    backgroundColor: "white",
    borderRadius: 16,
    padding: 16,
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  iconPlaceholder: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  itemName: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.textMain,
  },
  itemSub: {
    fontSize: 12,
    color: COLORS.textSub,
    marginTop: 2,
  },
  // Hidden Item (Delete)
  rowBack: {
    alignItems: "center",
    backgroundColor: "transparent",
    flex: 1,
    flexDirection: "row",
    justifyContent: "flex-end",
    marginBottom: 10,
    paddingLeft: 15,
  },
  deleteBtn: {
    backgroundColor: COLORS.danger,
    width: 80,
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 16,
    marginRight: 2, // Spacing
  },
  // Empty State
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 100,
    gap: 12,
  },
  emptyText: {
    color: COLORS.textSub,
    fontSize: 14,
  },
  // FAB
  fab: {
    position: 'absolute',
    bottom: 30,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  // Modal
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textMain,
  },
  inputContainer: {
    marginBottom: 24,
  },
  inputLabel: {
    fontSize: 14,
    color: COLORS.textSub,
    marginBottom: 8,
    fontWeight: '500',
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    height: 48,
    fontSize: 16,
    color: COLORS.textMain,
    backgroundColor: '#F9FAFB',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
  },
  btnCancel: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnCancelText: {
    color: COLORS.textMain,
    fontWeight: '600',
    fontSize: 16,
  },
  btnSave: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnSaveText: {
    color: 'white',
    fontWeight: '700',
    fontSize: 16,
  },
});