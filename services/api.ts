import api from "@/services/axios.customize";


export const loginApi = (email: string, password: string) => {
    const url = "/auth/login";
    return api.post(url, { email, password });
}

export const signupApi = (fullName: string, email: string, password: string) => {
    const url = "/user/create";
    return api.post(url, { fullName, email, password });
}

export const changePasswordApi = (userEmail: string, oldPassword: string, newPassword: string) => {
    return api.post(`/user/change-password`, { userEmail, oldPassword, newPassword });
}

export const forgotPasswordApi = (email: string) => {
    return api.post(`/user/forgot-password`, { email });
}

export const resetPasswordApi = (email: string, code: string, newPassword: string) => {
    return api.post(`/user/reset-password`, { email, code, newPassword });
}

export const verifySignupApi = (code: string, email: string) => {
    const url = "/user/verify";
    return api.post(url, { code, email });
}

export const getUserApi = () => {
    return api.get("/auth/profile");
}


export const getUserWalletApi = () => {
    return api.get("/wallet");
}

export const createTransactionSpeechApi = (transcript: string) => {
    const url = "/transaction/ai-create";
    return api.post(url, { transcript });
}

export const getTransactionsApi = (
    userId: string,
    params: { type?: string; createdAtStart?: string; createdAtEnd?: string; startDate?: string; endDate?: string; categoryId?: string; defaultCategoryId?: string }
) => {
    return api.get(`/transaction/${userId}/transactions`, { params });
}

export const getDefaultCategoriesApi = (type: "EXPENSE" | "INCOME") => {
    return api.get(`/category/default`, { params: { type } });
}



export const createUserCategoryApi = (
    userId: string,
    payload: { name: string; type: "EXPENSE" | "INCOME"; isDefault?: boolean }
) => {
    return api.post(`/user-category`, payload);
}

export const getUserCategoriesApi = (type?: "EXPENSE" | "INCOME") => {
    return api.get(`/user-category`, { params: { type } });
}

export const deleteUserCategoryApi = (id: string | number) => {
    return api.delete(`/user-category/${id}`);
}

export const updateUserCategoryApi = (
    id: string | number,
    payload: { name: string }
) => {
    return api.patch(`/user-category/${id}`, payload);
}

export type CreateTransactionPayload = {
    userId: string;
    type: "EXPENSE" | "INCOME";
    amount: number;
    note?: string;
    categoryId?: string;
    date?: string;
    defaultCategoryId?: string;
    userCategoryId?: string;
    imageUrl?: string;
    imageData?: string;
};

export const createTransactionApi = (payload: CreateTransactionPayload) => {
    // Backend expects x-www-form-urlencoded per your payload screenshot
    const params = new URLSearchParams();
    Object.entries(payload as any).forEach(([k, v]) => {
        if (v !== undefined && v !== null) params.append(k, String(v));
    });
    return api.post(`/transaction`, params, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    });
}

export const updateTransactionApi = (
    id: string | number,
    payload: {
        amount?: number;
        note?: string;
        type?: "EXPENSE" | "INCOME";
        categoryId?: string; // user category id
        defaultCategoryId?: string; // default category id
        userCategoryId?: string; // alias if backend expects this name
        date?: string;
    }
) => {
    const params = new URLSearchParams();
    if (payload.amount !== undefined) params.append('amount', String(payload.amount));
    if (payload.note !== undefined) params.append('note', String(payload.note));
    if (payload.type !== undefined) params.append('type', String(payload.type));
    if (payload.categoryId !== undefined) params.append('categoryId', String(payload.categoryId));
    if (payload.defaultCategoryId !== undefined) params.append('defaultCategoryId', String(payload.defaultCategoryId));
    if (payload.userCategoryId !== undefined) params.append('userCategoryId', String(payload.userCategoryId));
    if ((payload as any).date !== undefined) params.append('date', String((payload as any).date));
    return api.patch(`/transaction/${id}`, params, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    });
}

export const deleteTransactionApi = (id: string | number) => {
    return api.delete(`/transaction/${id}`);
}

export const createBudgetCategoryApi = (payload: {
    defaultCategoryId?: string;
    userCategoryId?: string;
    amount: number;
    startDate: string;
    endDate: string;
}) => {
    return api.post(`/budget-category`, payload);
}

export const getBudgetCategoriesApi = (params?: {
    startDate?: string;
    endDate?: string;
}) => {
    return api.get(`/budget-category`, { params });
}

export const deleteBudgetCategoryApi = (id: string | number) => {
    return api.delete(`/budget-category/${id}`);
}

export const getBudgetCategoryTransactionsApi = (id: string | number) => {
    return api.get(`/budget-category/${id}/transactions`);
}

export const updateBudgetCategoryApi = (
    id: string | number,
    payload: {
        defaultCategoryId?: string;
        userCategoryId?: string;
        amount?: number;
        startDate?: string;
        endDate?: string;
        repeat?: boolean;
    }
) => {
    return api.patch(`/budget-category/${id}`, payload);
}

export const analyzeSpendingAiApi = () => {
    return api.get(`/gemini/analyze`, {
        responseType: "text",
        headers: {
            Accept: "text/plain",
        },
        transformResponse: [(data) => data],
    });
}

// Duplicate removed; using user/change-password version above