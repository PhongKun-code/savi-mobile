import {
  createTransactionApi,
  createUserCategoryApi,
  getDefaultCategoriesApi,
  getUserCategoriesApi,
} from "@/services/api";
import { useAuthStore } from "@/store/auth";
import { Feather } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View
} from "react-native";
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
  inputBg: "#F9FAFB",
};

type TxType = "EXPENSE" | "INCOME";

export default function CreateTransaction() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  
  // --- STATE ---
  const [type, setType] = useState<TxType>("EXPENSE");
  const [note, setNote] = useState("");
  const [amountRaw, setAmountRaw] = useState<string>("");
  
  // Date State
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [showDateModal, setShowDateModal] = useState(false);
  const [tempDate, setTempDate] = useState<Date>(new Date());
  const [showInlinePicker, setShowInlinePicker] = useState(false);

  // Category State
  const [selectedDefaultCategoryId, setSelectedDefaultCategoryId] = useState<string | undefined>();
  const [selectedUserCategoryId, setSelectedUserCategoryId] = useState<string | undefined>();
  const [openCategoryModal, setOpenCategoryModal] = useState(false);
  
  // New Category State
  const [isCreateCategoryOpen, setIsCreateCategoryOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");

  // Image State
  const [pickedImageUri, setPickedImageUri] = useState<string | undefined>();
  const [pickedImagePreviewUri, setPickedImagePreviewUri] = useState<string | undefined>();

  // --- DATA FETCHING ---
  const { data: categoriesData } = useQuery({
    queryKey: ["default-categories", type],
    queryFn: async () => (await getDefaultCategoriesApi(type)).data as any,
  });

  const { data: userCategoriesData } = useQuery({
    queryKey: ["user-categories", type],
    queryFn: async () => (await getUserCategoriesApi(type)).data as any,
  });

  // --- MEMOS ---
  const displayAmount = useMemo(() => {
    if (!amountRaw) return "";
    try {
      return Number(amountRaw).toLocaleString("vi-VN");
    } catch {
      return amountRaw;
    }
  }, [amountRaw]);

  const categories = useMemo(() => {
    const defaults = Array.isArray(categoriesData) ? categoriesData : categoriesData?.data;
    const users = Array.isArray(userCategoriesData) ? userCategoriesData : userCategoriesData?.data;
    const mapUser = (c: any) => ({ id: String(c.id ?? c._id), name: c.name ?? c.title, kind: "user" as const });
    const mapDefault = (c: any) => ({ id: String(c.id ?? c._id), name: c.name ?? c.title, kind: "default" as const });
    return [...(users ?? []).map(mapUser), ...(defaults ?? []).map(mapDefault)];
  }, [categoriesData, userCategoriesData]);

  const selectedCategoryName = useMemo(() => {
    if (selectedUserCategoryId) {
      const cat = categories.find((c) => c.id === selectedUserCategoryId && c.kind === "user");
      return cat?.name;
    }
    if (selectedDefaultCategoryId) {
      const cat = categories.find((c) => c.id === selectedDefaultCategoryId && c.kind === "default");
      return cat?.name;
    }
    return null;
  }, [selectedUserCategoryId, selectedDefaultCategoryId, categories]);

  // --- MUTATIONS ---
  const { mutate: createCategory, isPending: isCreatingCategory } = useMutation({
    mutationFn: async () => {
      if (!newCategoryName.trim()) throw new Error("Vui lòng nhập tên danh mục");
      if (!user?.id) throw new Error("Missing userId");
      
      // SỬA LỖI: Truyền thêm user.id vào đây để khớp với định nghĩa API (2 arguments)
      return (await createUserCategoryApi(user.id, { name: newCategoryName.trim(), type })).data as any;
    },
    onSuccess: (data: any) => {
      Toast.show({ type: "success", text1: "Đã tạo danh mục" });
      setIsCreateCategoryOpen(false);
      const created = data?.data ?? data;
      const createdId = String(created?.id ?? created?._id ?? "");
      setNewCategoryName("");
      
      // Update Cache
      queryClient.invalidateQueries({ queryKey: ["user-categories", type] });
      
      // Auto select new category
      if (createdId) {
        setSelectedUserCategoryId(createdId);
        setSelectedDefaultCategoryId(undefined);
        setOpenCategoryModal(false); 
      }
    },
    onError: (e: any) => {
      Toast.show({ type: "error", text1: "Tạo danh mục thất bại", text2: e?.message });
    },
  });

  const { mutate: submit, isPending } = useMutation({
    mutationFn: async () => {
      if (!user?.id) throw new Error("Missing userId");
      if (!amountRaw) throw new Error("Vui lòng nhập số tiền");
      
      return (await createTransactionApi({
        userId: user.id,
        type,
        amount: Number(amountRaw),
        note,
        date: selectedDate.toISOString(),
        defaultCategoryId: selectedUserCategoryId ? undefined : selectedDefaultCategoryId,
        userCategoryId: selectedUserCategoryId,
        imageData: pickedImageUri,
      })).data;
    },
    onSuccess: () => {
      Toast.show({ type: "success", text1: "Đã tạo giao dịch thành công" });
      queryClient.invalidateQueries({ queryKey: ["wallet"] });
      queryClient.invalidateQueries({ queryKey: ["transactions-today"] });
      queryClient.invalidateQueries({ queryKey: ["transactions-list"] });
      queryClient.invalidateQueries({ queryKey: ["budget-category"] });
      
      // Reset form fields
      setAmountRaw("");
      setNote("");
      setSelectedDate(new Date());
      setSelectedDefaultCategoryId(undefined);
      setSelectedUserCategoryId(undefined);
      setPickedImageUri(undefined);
      setPickedImagePreviewUri(undefined);
      setType("EXPENSE");

      router.back();
    },
    onError: (e: any) => {
      Toast.show({ type: "error", text1: "Tạo thất bại", text2: e?.message });
    },
  });

  // --- HANDLERS ---
  const handleImagePick = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (perm.status !== "granted") {
        Toast.show({ type: "error", text1: "Cần quyền truy cập ảnh" });
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.7,
        base64: true,
      });
      if (!result.canceled && result.assets && result.assets[0]) {
        const a = result.assets[0];
        setPickedImagePreviewUri(a.uri);
        setPickedImageUri(a.base64 || undefined);
      }
    } catch (e: any) {
      Toast.show({ type: "error", text1: "Lỗi chọn ảnh", text2: e?.message });
    }
  };

  // --- RENDER ---
  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* 1. Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity onPress={() => router.back()} style={styles.iconButton}>
            <Feather name="arrow-left" size={24} color="white" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Tạo giao dịch</Text>
          <View style={{ width: 40 }} />
        </View>

        {/* 2. Type Tabs (Segmented Control) */}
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

      <ScrollView style={styles.content} contentContainerStyle={{ paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        
        {/* 3. Form Card */}
        <View style={styles.card}>
            
            {/* Amount Input (Hero) */}
            <View style={styles.amountContainer}>
                <Text style={styles.label}>Số tiền</Text>
                <View style={styles.amountInputWrapper}>
                    <Text style={[styles.currencySymbol, { color: type === 'EXPENSE' ? COLORS.expense : COLORS.income }]}>₫</Text>
                    <TextInput
                        placeholder="0"
                        placeholderTextColor="#D1D5DB"
                        keyboardType="numeric"
                        value={displayAmount}
                        onChangeText={(t) => setAmountRaw((t || "").replace(/\D+/g, ""))}
                        style={[styles.amountInput, { color: type === 'EXPENSE' ? COLORS.expense : COLORS.income }]}
                        autoFocus
                    />
                </View>
            </View>

            <View style={styles.divider} />

            {/* Category Selector */}
            <View style={styles.inputGroup}>
                <Text style={styles.label}>Danh mục</Text>
                <TouchableOpacity 
                    style={styles.selectorBtn}
                    onPress={() => setOpenCategoryModal(true)}
                >
                    <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
                        <View style={[styles.iconBox, { backgroundColor: COLORS.inputBg }]}>
                            <Feather name="grid" size={20} color={COLORS.textSub} />
                        </View>
                        <Text style={[styles.selectorText, !selectedCategoryName && { color: '#9CA3AF' }]}>
                            {selectedCategoryName || "Chọn danh mục"}
                        </Text>
                    </View>
                    <Feather name="chevron-right" size={20} color={COLORS.textSub} />
                </TouchableOpacity>
            </View>

            {/* Date Picker Trigger */}
            <View style={styles.inputGroup}>
                <Text style={styles.label}>Ngày giao dịch</Text>
                <TouchableOpacity 
                    style={styles.selectorBtn}
                    onPress={() => {
                        setTempDate(selectedDate);
                        setShowDateModal(true);
                        setShowInlinePicker(Platform.OS === "ios");
                    }}
                >
                    <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
                        <View style={[styles.iconBox, { backgroundColor: COLORS.inputBg }]}>
                            <Feather name="calendar" size={20} color={COLORS.textSub} />
                        </View>
                        <Text style={styles.selectorText}>
                            {selectedDate.toLocaleDateString("vi-VN", { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                        </Text>
                    </View>
                    <Feather name="chevron-right" size={20} color={COLORS.textSub} />
                </TouchableOpacity>
            </View>

            {/* Note Input */}
            <View style={styles.inputGroup}>
                <Text style={styles.label}>Ghi chú</Text>
                <View style={styles.selectorBtn}>
                    <View style={{flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1}}>
                        <View style={[styles.iconBox, { backgroundColor: COLORS.inputBg }]}>
                            <Feather name="file-text" size={20} color={COLORS.textSub} />
                        </View>
                        <TextInput
                            placeholder="Nhập ghi chú..."
                            placeholderTextColor="#9CA3AF"
                            value={note}
                            onChangeText={setNote}
                            style={styles.inputNote}
                        />
                    </View>
                </View>
            </View>

            {/* Image Picker */}
            <View style={styles.inputGroup}>
                <Text style={styles.label}>Hình ảnh</Text>
                
                {pickedImagePreviewUri ? (
                     <View style={styles.imagePreviewContainer}>
                        <Image source={{ uri: pickedImagePreviewUri }} style={styles.imagePreview} />
                        <View style={styles.imageActions}>
                             <TouchableOpacity onPress={handleImagePick} style={styles.imageActionBtn}>
                                 <Feather name="refresh-cw" size={16} color={COLORS.textMain} />
                                 <Text style={styles.imageActionText}>Đổi</Text>
                             </TouchableOpacity>
                             <TouchableOpacity 
                                onPress={() => {
                                    setPickedImageUri(undefined);
                                    setPickedImagePreviewUri(undefined);
                                }} 
                                style={[styles.imageActionBtn, {backgroundColor: '#FEE2E2'}]}
                            >
                                 <Feather name="trash-2" size={16} color={COLORS.expense} />
                                 <Text style={[styles.imageActionText, {color: COLORS.expense}]}>Xóa</Text>
                             </TouchableOpacity>
                        </View>
                     </View>
                ) : (
                    <TouchableOpacity onPress={handleImagePick} style={styles.uploadBtn}>
                        <Feather name="camera" size={20} color={COLORS.textSub} />
                        <Text style={styles.uploadText}>Thêm hình ảnh</Text>
                    </TouchableOpacity>
                )}
            </View>

        </View>

        {/* 4. Submit Button */}
        <TouchableOpacity
            onPress={() => submit()}
            disabled={isPending}
            style={[
                styles.saveButton, 
                { backgroundColor: type === 'EXPENSE' ? COLORS.expense : COLORS.primary },
                isPending && { opacity: 0.7 }
            ]}
            activeOpacity={0.8}
        >
            {isPending ? (
                <ActivityIndicator color="white" />
            ) : (
                <Text style={styles.saveText}>
                    Lưu khoản {type === 'EXPENSE' ? "Chi" : "Thu"}
                </Text>
            )}
        </TouchableOpacity>

      </ScrollView>

      {/* --- MODALS --- */}

      {/* Category Modal */}
      <Modal
          visible={openCategoryModal}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setOpenCategoryModal(false)}
      >
        <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
                <View style={styles.modalHeader}>
                    <Text style={styles.modalTitle}>Chọn Danh Mục</Text>
                    <TouchableOpacity onPress={() => setOpenCategoryModal(false)}>
                        <Feather name="x" size={24} color={COLORS.textSub} />
                    </TouchableOpacity>
                </View>

                {/* Add New Button */}
                <TouchableOpacity 
                    style={styles.addNewCatBtn}
                    onPress={() => {
                        setOpenCategoryModal(false);
                        setIsCreateCategoryOpen(true);
                    }}
                >
                    <View style={styles.addNewIcon}>
                        <Feather name="plus" size={20} color="white" />
                    </View>
                    <Text style={styles.addNewText}>Tạo danh mục mới</Text>
                </TouchableOpacity>

                <ScrollView style={{maxHeight: 400}} showsVerticalScrollIndicator={false}>
                    {categories.length === 0 ? (
                        <Text style={{textAlign: 'center', color: COLORS.textSub, marginTop: 20}}>Chưa có danh mục nào</Text>
                    ) : (
                        categories.map((c) => {
                            const isSelected = selectedUserCategoryId === c.id || selectedDefaultCategoryId === c.id;
                            return (
                                <TouchableOpacity
                                    key={`${c.kind}-${c.id}`}
                                    onPress={() => {
                                        if (c.kind === "user") {
                                            setSelectedUserCategoryId(c.id);
                                            setSelectedDefaultCategoryId(undefined);
                                        } else {
                                            setSelectedDefaultCategoryId(c.id);
                                            setSelectedUserCategoryId(undefined);
                                        }
                                        setOpenCategoryModal(false);
                                    }}
                                    style={[styles.modalItem, isSelected && styles.modalItemActive]}
                                >
                                    <View style={{flexDirection:'row', alignItems:'center', gap: 12}}>
                                        <View style={[styles.modalIconPlaceholder, isSelected && {backgroundColor: COLORS.primary}]}>
                                            <Text style={[styles.modalInitial, isSelected && {color: 'white'}]}>{c.name.charAt(0).toUpperCase()}</Text>
                                        </View>
                                        <View>
                                            <Text style={[styles.modalItemText, isSelected && {color: COLORS.primary, fontWeight: '700'}]}>{c.name}</Text>
                                            <Text style={styles.modalSubText}>{c.kind === 'default' ? 'Mặc định' : 'Cá nhân'}</Text>
                                        </View>
                                    </View>
                                    {isSelected && <Feather name="check" size={20} color={COLORS.primary} />}
                                </TouchableOpacity>
                            );
                        })
                    )}
                </ScrollView>
            </View>
        </View>
      </Modal>

      {/* Create Category Modal */}
      <Modal
        visible={isCreateCategoryOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsCreateCategoryOpen(false)}
      >
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.modalOverlayCenter}>
            <TouchableWithoutFeedback onPress={() => setIsCreateCategoryOpen(false)}>
                <View style={styles.modalBackdrop} />
            </TouchableWithoutFeedback>
            <View style={styles.createCatContent}>
                <Text style={styles.createCatTitle}>Tạo danh mục mới</Text>
                <Text style={{color: COLORS.textSub, marginBottom: 12}}>Loại: {type === 'EXPENSE' ? 'Chi tiêu' : 'Thu nhập'}</Text>
                
                <TextInput
                    placeholder="Nhập tên danh mục..."
                    value={newCategoryName}
                    onChangeText={setNewCategoryName}
                    style={styles.createCatInput}
                    autoFocus
                />
                
                <View style={styles.createCatActions}>
                    <TouchableOpacity onPress={() => setIsCreateCategoryOpen(false)} style={styles.btnCancel}>
                        <Text style={styles.btnCancelText}>Hủy</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => createCategory()} style={styles.btnCreate}>
                        {isCreatingCategory ? <ActivityIndicator color="white"/> : <Text style={styles.btnCreateText}>Tạo</Text>}
                    </TouchableOpacity>
                </View>
            </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Date Picker Modal */}
      <Modal
        visible={showDateModal}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setShowDateModal(false)}
      >
        <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { paddingBottom: 30 }]}>
                <View style={styles.modalHeader}>
                    <TouchableOpacity onPress={() => setShowDateModal(false)}>
                        <Text style={{fontSize: 16, color: COLORS.textSub}}>Hủy</Text>
                    </TouchableOpacity>
                    <Text style={styles.modalTitle}>Chọn ngày</Text>
                    <TouchableOpacity 
                        onPress={() => {
                            setSelectedDate(tempDate);
                            setShowDateModal(false);
                            setShowInlinePicker(false);
                        }}
                    >
                        <Text style={{fontSize: 16, color: COLORS.primary, fontWeight: '700'}}>Xong</Text>
                    </TouchableOpacity>
                </View>
                
                <View style={{alignItems: 'center', marginTop: 10}}>
                     {showInlinePicker ? (
                        <DateTimePicker
                            value={tempDate}
                            mode="date"
                            display="spinner"
                            onChange={(_e, d) => d && setTempDate(d)}
                            style={{height: 150, width: '100%'}}
                        />
                     ) : (
                        <DateTimePicker
                            value={tempDate}
                            mode="date"
                            display="default"
                            onChange={(_e, d) => {
                                if(d) {
                                    setTempDate(d);
                                    setSelectedDate(d);
                                }
                                setShowDateModal(false);
                            }}
                        />
                     )}
                </View>
            </View>
        </View>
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
    justifyContent: "space-between",
    alignItems: "center",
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
  content: {
    flex: 1,
    marginTop: -20, // Overlap effect
    paddingHorizontal: 16,
  },
  card: {
    backgroundColor: "white",
    borderRadius: 16,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    marginBottom: 24,
  },
  // Form Inputs
  amountContainer: {
      alignItems: 'center',
      paddingVertical: 10,
  },
  label: {
      fontSize: 13,
      color: COLORS.textSub,
      marginBottom: 4,
      fontWeight: '500',
  },
  amountInputWrapper: {
      flexDirection: 'row',
      alignItems: 'center',
  },
  currencySymbol: {
      fontSize: 24,
      fontWeight: '600',
      marginRight: 4,
  },
  amountInput: {
      fontSize: 32,
      fontWeight: '800',
      minWidth: 100,
      textAlign: 'center',
  },
  divider: {
      height: 1,
      backgroundColor: '#F3F4F6',
      marginVertical: 12,
  },
  inputGroup: {
      marginBottom: 8,
  },
  selectorBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 8,
  },
  iconBox: {
      width: 36,
      height: 36,
      borderRadius: 10,
      alignItems: 'center',
      justifyContent: 'center',
  },
  selectorText: {
      fontSize: 16,
      color: COLORS.textMain,
      fontWeight: '500',
  },
  inputNote: {
      flex: 1,
      fontSize: 16,
      color: COLORS.textMain,
      paddingVertical: 4,
  },
  // Image Upload
  uploadBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#F9FAFB',
      borderWidth: 1,
      borderColor: '#E5E7EB',
      borderStyle: 'dashed',
      borderRadius: 12,
      paddingVertical: 12,
      gap: 8,
      marginTop: 8,
  },
  uploadText: {
      color: COLORS.textSub,
      fontWeight: '600',
  },
  imagePreviewContainer: {
      marginTop: 8,
  },
  imagePreview: {
      width: '100%',
      height: 200,
      borderRadius: 12,
      backgroundColor: '#F3F4F6',
      resizeMode: 'cover',
  },
  imageActions: {
      flexDirection: 'row',
      gap: 12,
      marginTop: 8,
  },
  imageActionBtn: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#F3F4F6',
      paddingVertical: 8,
      borderRadius: 8,
      gap: 6,
  },
  imageActionText: {
      fontSize: 13,
      fontWeight: '600',
      color: COLORS.textMain,
  },
  // Submit Button
  saveButton: {
      borderRadius: 16,
      height: 56,
      alignItems: 'center',
      justifyContent: 'center',
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.2,
      shadowRadius: 8,
      elevation: 4,
  },
  saveText: {
      color: 'white',
      fontSize: 18,
      fontWeight: '700',
  },
  // Modals
  modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.5)',
      justifyContent: 'flex-end',
  },
  modalContent: {
      backgroundColor: 'white',
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      padding: 20,
      minHeight: 400,
  },
  modalHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 16,
      borderBottomWidth: 1,
      borderBottomColor: COLORS.border,
      paddingBottom: 12,
  },
  modalTitle: {
      fontSize: 18,
      fontWeight: '700',
      color: COLORS.textMain,
  },
  modalItem: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: '#F9FAFB',
  },
  modalItemActive: {
      backgroundColor: '#F0FDF4',
      paddingHorizontal: 8,
      borderRadius: 8,
      borderBottomWidth: 0,
  },
  modalIconPlaceholder: {
      width: 36, height: 36, borderRadius: 18, backgroundColor: '#F3F4F6', alignItems: 'center', justifyContent: 'center'
  },
  modalInitial: {
      fontSize: 16, fontWeight: '700', color: COLORS.textSub
  },
  modalItemText: {
      fontSize: 16, color: COLORS.textMain, fontWeight: '500'
  },
  modalSubText: {
      fontSize: 12, color: COLORS.textSub
  },
  // Add new cat btn
  addNewCatBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 12,
      marginBottom: 8,
      gap: 12,
  },
  addNewIcon: {
      width: 36, height: 36, borderRadius: 18, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center'
  },
  addNewText: {
      fontSize: 16, fontWeight: '600', color: COLORS.primary
  },
  // Create Modal Center
  modalOverlayCenter: {
      flex: 1,
      justifyContent: 'center',
      paddingHorizontal: 24,
  },
  modalBackdrop: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: 'rgba(0,0,0,0.5)',
  },
  createCatContent: {
      backgroundColor: 'white',
      borderRadius: 16,
      padding: 20,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.25,
      shadowRadius: 10,
      elevation: 10,
  },
  createCatTitle: {
      fontSize: 18, fontWeight: '700', color: COLORS.textMain, marginBottom: 4,
  },
  createCatInput: {
      borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, paddingHorizontal: 16, height: 48, fontSize: 16, marginBottom: 20, backgroundColor: '#F9FAFB'
  },
  createCatActions: {
      flexDirection: 'row', gap: 12
  },
  btnCancel: {
      flex: 1, height: 44, borderRadius: 10, backgroundColor: '#F3F4F6', alignItems: 'center', justifyContent: 'center'
  },
  btnCancelText: {
      fontWeight: '600', color: COLORS.textMain
  },
  btnCreate: {
      flex: 1, height: 44, borderRadius: 10, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center'
  },
  btnCreateText: {
      fontWeight: '600', color: 'white'
  },
});