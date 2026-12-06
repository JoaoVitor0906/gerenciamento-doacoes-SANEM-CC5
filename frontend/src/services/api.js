// API Service para comunicação com o backend
import { API_CONFIG } from "../config/api"
import authService from "./authService"

// Evento disparado após POST/PUT/PATCH/DELETE bem-sucedidos
export const DATA_CHANGED_EVENT = "sanem:data-changed"

const buildPageQuery = (filters, page, size, sort) => {
    const clean = Object.fromEntries(
        Object.entries(filters || {}).filter(([, value]) => value !== "" && value !== null && value !== undefined)
    )
    const params = new URLSearchParams({ ...clean, page: String(page), size: String(size) })
    if (sort) params.set("sort", sort)
    return params.toString()
}

class ApiService {
    constructor() {
        this.baseURL = API_CONFIG.BASE_URL
    }

    // Método genérico para fazer requisições
    async request(endpoint, options = {}) {
        const url = `${this.baseURL}${endpoint}`

        // Obter token de autenticação
        const token = authService.getToken()
        const authHeader = token ? { Authorization: `Bearer ${token}` } : {};

        const config = {
            headers: {
                "Content-Type": "application/json",
                ...authHeader,
                ...options.headers
            },
            ...options
        }

        try {
            const response = await fetch(url, config)

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                const apiError = new Error(
                    errorData?.details || errorData?.message || errorData?.error || `HTTP error! status: ${response.status}`
                );
                apiError.status = response.status;
                apiError.response = errorData;
                throw apiError;
            }

            // Qualquer escrita bem-sucedida pode ter alterado o estoque (doação,
            // retirada, ajuste...). Avisa o sino de notificações para recarregar (RF19).
            const method = (config.method || "GET").toUpperCase()
            if (method !== "GET" && typeof window !== "undefined") {
                window.dispatchEvent(new Event(DATA_CHANGED_EVENT))
            }

            if (response.status === 204) {
                return null
            }

            return await response.json()
        } catch (error) {
            console.error(`API Error [${endpoint}]:`, error)

            const isNetworkError =
                error.message === "Failed to fetch" ||
                error.name === "TypeError"

            if (isNetworkError) {
                const errorMessage = `Não foi possível conectar ao servidor. Verifique se o backend está rodando em ${this.baseURL}`
                console.error(errorMessage)
                throw new Error(errorMessage)
            }

            throw error
        }
    }

    // Métodos para Doadores
    async getDonors(filters = {}) {
        const queryParams = new URLSearchParams(filters).toString()
        const endpoint = `/donor/all${queryParams ? `?${queryParams}` : ""}`
        return this.request(endpoint)
    }

    async getDonorsPage(filters = {}, page = 0, size = 10) {
        return this.request(`/donor?${buildPageQuery(filters, page, size, "donorId,asc")}`)
    }

    // RNF05: busca paginada no servidor (evita carregar todos os doadores na tela de doação)
    async searchDonors(term, size = 20) {
        const value = (term || "").trim()
        if (!value) return []
        const isDocument = /^[\d.\-/]+$/.test(value)
        const params = new URLSearchParams({ page: "0", size: String(size) })
        params.set(isDocument ? "cpfCnpj" : "name", isDocument ? value.replace(/\D/g, "") : value)
        const page = await this.request(`/donor?${params.toString()}`)
        return page?.content || []
    }

    async getDonor(id) {
        return this.request(`/donor/${id}`)
    }

    async createDonor(donorData) {
        return this.request("/donor", {
            method: "POST",
            body: JSON.stringify(donorData)
        })
    }

    async updateDonor(id, donorData) {
        return this.request(`/donor/${id}`, {
            method: "PUT",
            body: JSON.stringify(donorData)
        })
    }

    async deleteDonor(id) {
        return this.request(`/donor/${id}`, {
            method: "DELETE"
        })
    }

    // Métodos para Itens (Estoque)
    async getItems(filters = {}) {
        // O "size" aqui e o tamanho da pagina; o tamanho da peca vai como "itemSize".
        const query = new URLSearchParams({
            page: "0",
            size: "200",
            ...toItemFilterParams(filters)
        }).toString()
        const page = await this.request(`/item?${query}`)
        return page?.content || []
    }

    async getItemsPage(filters = {}, page = 0, size = 10) {
        const { size: itemSize, ...otherFilters } = filters
        if (itemSize) otherFilters.itemSize = itemSize
        return this.request(`/item?${buildPageQuery(otherFilters, page, size, "itemId,asc")}`)
    }

    async getItem(id) {
        return this.request(`/item/${id}`)
    }

    async createItem(itemData) {
        return this.request("/item", {
            method: "POST",
            body: JSON.stringify(itemData)
        })
    }

    async updateItem(id, itemData) {
        return this.request(`/item/${id}`, {
            method: "PUT",
            body: JSON.stringify(itemData)
        })
    }

    async deleteItem(id) {
        return this.request(`/item/${id}`, {
            method: "DELETE"
        })
    }

    async generateItemLabel(id) {
        return this.request(`/item/${id}/label`)
    }

    // Métodos para Doações
    async getDonations(filters = {}) {
        const queryParams = new URLSearchParams(filters).toString()
        const endpoint = `/donation/${queryParams ? `?${queryParams}` : ""}`
        return this.request(endpoint)
    }

    async getDonationAttendants() {
        return this.request("/donation/attendants")
    }

    async getDonationsPage(filters = {}, page = 0, size = 50) {
        const query = buildPageQuery(filters, page, size, "donationDate,desc")
        return this.request(`/donation/page?${query}`)
    }

    async getDonation(id) {
        return this.request(`/donation/${id}`)
    }

    async createDonation(donationData) {
        return this.request("/donation", {
            method: "POST",
            body: JSON.stringify(donationData)
        })
    }

    async deleteDonation(id) {
        return this.request(`/donation/${id}`, {
            method: "DELETE"
        })
    }

    // Métodos para Usuários
    async getMyProfile() {
        return this.request("/user/me")
    }

    async updateMyProfile(profileData) {
        return this.request("/user/me/profile", {
            method: "PUT",
            body: JSON.stringify(profileData)
        })
    }

    async acceptPrivacyConsent() {
        return this.request("/user/me/consent", { method: "POST" })
    }

    async revokePrivacyConsent() {
        return this.request("/user/me/consent", { method: "DELETE" })
    }

    async getMyPrivacyData() {
        return this.request("/user/me/privacy-data")
    }

    async getMyPrivacyRequests() {
        return this.request("/privacy-request/me")
    }

    async getPrivacyRequests(page = 0, size = 20) {
        return this.request(`/privacy-request?page=${page}&size=${size}&sort=createdAt,desc`)
    }

    async updatePrivacyRequest(id, updateData) {
        return this.request(`/privacy-request/${id}`, {
            method: "PATCH",
            body: JSON.stringify(updateData)
        })
    }

    async createPrivacyRequest(requestData) {
        return this.request("/privacy-request/me", {
            method: "POST",
            body: JSON.stringify(requestData)
        })
    }

    async changeMyPassword(passwordData) {
        return this.request("/user/me/password", {
            method: "PATCH",
            body: JSON.stringify(passwordData)
        })
    }

    async getUsers() {
        return this.request("/user/all")
    }

    async getUsersPage(filters = {}, page = 0, size = 10) {
        return this.request(`/user?${buildPageQuery(filters, page, size, "userId,asc")}`)
    }

    async getUser(id) {
        return this.request(`/user/${id}`)
    }

    async createUser(userData) {
        return this.request("/user", {
            method: "POST",
            body: JSON.stringify(userData)
        })
    }

    async updateUser(id, userData) {
        return this.request(`/user/${id}`, {
            method: "PUT",
            body: JSON.stringify(userData)
        })
    }

    async deleteUser(id) {
        return this.request(`/user/${id}`, {
            method: "DELETE"
        })
    }

    // Métodos para Categorias
    async getCategories(filters = {}) {
        const queryParams = new URLSearchParams(filters).toString()
        const endpoint = `/category/all${queryParams ? `?${queryParams}` : ""}`
        return this.request(endpoint)
    }

    async getCategory(id) {
        return this.request(`/category/${id}`)
    }

    async createCategory(categoryData) {
        return this.request("/category", {
            method: "POST",
            body: JSON.stringify(categoryData)
        })
    }

    async updateCategory(id, categoryData) {
        return this.request(`/category/${id}`, {
            method: "PUT",
            body: JSON.stringify(categoryData)
        })
    }

    async deleteCategory(id) {
        return this.request(`/category/${id}`, {
            method: "DELETE"
        })
    }

    // Métodos para Perfis
    async getProfiles(filters = {}) {
        const queryParams = new URLSearchParams(filters).toString()
        const endpoint = `/profile/all${queryParams ? `?${queryParams}` : ""}`
        return this.request(endpoint)
    }

    async getProfile(id) {
        return this.request(`/profile/${id}`)
    }

    async createProfile(profileData) {
        return this.request("/profile", {
            method: "POST",
            body: JSON.stringify(profileData)
        })
    }

    async updateProfile(id, profileData) {
        return this.request(`/profile/${id}`, {
            method: "PUT",
            body: JSON.stringify(profileData)
        })
    }

    async deleteProfile(id) {
        return this.request(`/profile/${id}`, {
            method: "DELETE"
        })
    }

    // Métodos para Cartões
    async getCards(filters = {}) {
        const queryParams = new URLSearchParams(filters).toString()
        const endpoint = `/card/all${queryParams ? `?${queryParams}` : ""}`
        return this.request(endpoint)
    }

    async getCard(id) {
        return this.request(`/card/${id}`)
    }

    async createCard(cardData) {
        return this.request("/card", {
            method: "POST",
            body: JSON.stringify(cardData)
        })
    }

    async updateCard(id, cardData) {
        return this.request(`/card/${id}`, {
            method: "PUT",
            body: JSON.stringify(cardData)
        })
    }

    async deleteCard(id) {
        return this.request(`/card/${id}`, {
            method: "DELETE"
        })
    }

    async getCardByBeneficiaryId(beneficiaryId) {
        const cards = await this.getCards({ beneficiaryId })
        return cards && cards.length > 0 ? cards[0] : null
    }

    async generateCardForBeneficiary(beneficiaryId) {
        const url = `${this.baseURL}/card/generate/${beneficiaryId}`
        const token = authService.getToken()
        const authHeader = token ? { Authorization: `Bearer ${token}` } : {};

        const response = await fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                ...authHeader
            }
        })

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}))
            throw new Error(
                errorData.message || `HTTP error! status: ${response.status}`
            )
        }

        // Obter o blob do PDF
        const blob = await response.blob()

        // Criar URL do blob e fazer download
        const blobUrl = window.URL.createObjectURL(blob)
        const link = document.createElement("a")
        link.href = blobUrl
        link.download = `cartao_beneficiario_${beneficiaryId}.pdf`
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        window.URL.revokeObjectURL(blobUrl)

        return { success: true }
    }

    // Métodos para Beneficiários
    async getBeneficiaries(filters = {}) {
        const queryParams = new URLSearchParams(filters).toString()
        const endpoint = `/beneficiary/all${queryParams ? `?${queryParams}` : ""}`
        return this.request(endpoint)
    }

    async getBeneficiariesPage(filters = {}, page = 0, size = 10) {
        return this.request(`/beneficiary?${buildPageQuery(filters, page, size, "beneficiaryId,asc")}`)
    }

    // (removed) verifyCpf - frontend uses local validation only

    async getBeneficiary(id) {
        return this.request(`/beneficiary/${id}`)
    }

    async createBeneficiary(beneficiaryData) {
        return this.request("/beneficiary", {
            method: "POST",
            body: JSON.stringify(beneficiaryData)
        })
    }

    async updateBeneficiary(id, beneficiaryData) {
        return this.request(`/beneficiary/${id}`, {
            method: "PUT",
            body: JSON.stringify(beneficiaryData)
        })
    }

    async deleteBeneficiary(id) {
        return this.request(`/beneficiary/${id}`, {
            method: "DELETE"
        })
    }

    async approveBeneficiary(id, status, approverUserId) {
        const endpoint =
            status === "APPROVED"
                ? `/beneficiary/${id}/approve?approverUserId=${approverUserId}`
                : `/beneficiary/${id}/reject?approverUserId=${approverUserId}`

        return this.request(endpoint, {
            method: "PATCH"
        })
    }

    async inactivateBeneficiary(id, approverUserId) {
        return this.request(
            `/beneficiary/${id}/inactivate?approverUserId=${approverUserId}`,
            { method: "PATCH" }
        )
    }

    async reactivateBeneficiary(id, approverUserId) {
        return this.request(
            `/beneficiary/${id}/reactivate?approverUserId=${approverUserId}`,
            { method: "PATCH" }
        )
    }

    // Métodos para Pontos de Coleta
    async getCollectionPoints(filters = {}) {
        const page = await this.getCollectionPointsPage(filters, 0, 200)
        return page?.content || []
    }

    async getCollectionPointsPage(filters = {}, page = 0, size = 50) {
        const query = buildPageQuery(filters, page, size, "name,asc")
        return this.request(`/collection-point?${query}`)
    }

    async getCollectionPoint(id) {
        return this.request(`/collection-point/${id}`)
    }

    async createCollectionPoint(collectionPointData) {
        return this.request("/collection-point", {
            method: "POST",
            body: JSON.stringify(collectionPointData)
        })
    }

    async updateCollectionPoint(id, collectionPointData) {
        return this.request(`/collection-point/${id}`, {
            method: "PUT",
            body: JSON.stringify(collectionPointData)
        })
    }

    async deleteCollectionPoint(id) {
        return this.request(`/collection-point/${id}`, {
            method: "DELETE"
        })
    }

    // Métodos para Demandas Prioritárias (RF20)
    async getPriorityDemands(filters = {}) {
        const clean = Object.fromEntries(
            Object.entries(filters).filter(([, v]) => v !== "" && v !== null && v !== undefined)
        )
        const queryParams = new URLSearchParams(clean).toString()
        return this.request(`/priority-demand/all${queryParams ? `?${queryParams}` : ""}`)
    }

    async getPriorityDemand(id) {
        return this.request(`/priority-demand/${id}`)
    }

    async createPriorityDemand(demandData) {
        return this.request("/priority-demand", {
            method: "POST",
            body: JSON.stringify(demandData)
        })
    }

    async updatePriorityDemand(id, demandData) {
        return this.request(`/priority-demand/${id}`, {
            method: "PUT",
            body: JSON.stringify(demandData)
        })
    }

    async inactivatePriorityDemand(id) {
        return this.request(`/priority-demand/${id}/inactivate`, { method: "PATCH" })
    }

    async reactivatePriorityDemand(id) {
        return this.request(`/priority-demand/${id}/reactivate`, { method: "PATCH" })
    }

    // Métodos para Configuração de Limites de Retirada
    async getWithdrawalLimitConfig() {
        return this.request("/withdrawal-limit-config/active")
    }

    async updateWithdrawalLimitConfig(id, configData) {
        return this.request(`/withdrawal-limit-config/${id}`, {
            method: "PUT",
            body: JSON.stringify(configData)
        })
    }

    async getWithdrawalLimitInfo(beneficiaryId) {
        return this.request(
            `/withdrawal/beneficiary/${beneficiaryId}/limit-info`
        )
    }

    async getBeneficiaryWithdrawals(beneficiaryId) {
        return this.request(`/beneficiary/${beneficiaryId}/withdrawals`)
    }

    async getWithdrawals(filters = {}) {
        const queryParams = new URLSearchParams(filters).toString()
        const endpoint = `/withdrawal/all${queryParams ? `?${queryParams}` : ""}`
        return this.request(endpoint)
    }

    async getWithdrawalsPage(filters = {}, page = 0, size = 10) {
        return this.request(`/withdrawal?${buildPageQuery(filters, page, size, "withdrawalDate,desc")}`)
    }

    async getWithdrawal(id) {
        return this.request(`/withdrawal/${id}`)
    }

    async createWithdrawal(withdrawalData) {
        return this.request("/withdrawal", {
            method: "POST",
            body: JSON.stringify(withdrawalData)
        })
    }

    async deleteWithdrawal(id) {
        return this.request(`/withdrawal/${id}`, {
            method: "DELETE"
        })
    }

    async resetWithdrawalLimit(beneficiaryId) {
        return this.request(`/withdrawal/beneficiary/${beneficiaryId}/reset-limit`, {
            method: "PATCH",
        });
    }

    // Metodos para Exportacao de Relatorios Gerenciais (PDF e CSV)
    async exportReport(type, format, filters = {}) {
        // O relatorio de estoque e filtrado por ItemFilterDTO, entao o tamanho da peca
        // precisa da mesma traducao usada em getItems(), senao o filtro e ignorado
        // e o PDF/CSV sai com todos os tamanhos.
        const normalizedFilters = ITEM_FILTER_REPORT_TYPES.includes(type)
            ? toItemFilterParams(filters)
            : filters;

        const cleanFilters = Object.fromEntries(
            Object.entries(normalizedFilters).filter(([_, v]) => v !== "" && v !== null && v !== undefined)
        );
        const queryParams = new URLSearchParams(cleanFilters).toString();
        const endpoint = `/report/${type}/${format.toLowerCase()}${queryParams ? `?${queryParams}` : ""}`;
        const url = `${this.baseURL}${endpoint}`;

        const token = authService.getToken();
        const authHeader = token ? { Authorization: `Bearer ${token}` } : {};

        const response = await fetch(url, {
            headers: {
                ...authHeader
            }
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.details || errorData.message || `Erro ao exportar relatorio (${response.status})`);
        }

        const blob = await response.blob();
        const blobUrl = window.URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = blobUrl;
        const extension = format.toLowerCase();
        link.download = `relatorio_${type}_${new Date().toISOString().slice(0, 10)}.${extension}`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(blobUrl);

        return { success: true };
    }

    // Métodos para Notificações (RF19 - estoque mínimo)
    async getNotifications({ unreadOnly = false, limit = 20 } = {}) {
        const queryParams = new URLSearchParams({ unreadOnly, limit }).toString()
        return this.request(`/notification?${queryParams}`)
    }

    async getUnreadNotificationCount() {
        return this.request("/notification/unread-count")
    }

    async markNotificationAsRead(id) {
        return this.request(`/notification/${id}/read`, { method: "PATCH" })
    }

    async markAllNotificationsAsRead() {
        return this.request("/notification/read-all", { method: "PATCH" })
    }

    async getLowStockItems() {
        return this.getItems({ lowStock: true })
    }
}


// Instância singleton do serviço
const apiService = new ApiService()
export default apiService
