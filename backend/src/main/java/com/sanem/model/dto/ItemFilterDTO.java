package com.sanem.model.dto;

public record ItemFilterDTO(
        String searchTerm,
        Long minQuantity,
        Long maxQuantity,
        Boolean lowStock,
        Long categoryId,
        String category,
        // NAO renomear para "size": GET /api/item recebe Pageable + ItemFilterDTO na mesma rota,
        // entao o Spring preencheria este filtro com o "size" da paginacao (ex.: size=200)
        // e a lista de estoque voltaria sempre vazia.
        String itemSize,
        String conservationState,
        String gender,
        String type,
        String conditionStatus,
        String location
) {
    public static ItemFilterDTO empty() {
        return new ItemFilterDTO(null, null, null, null, null, null, null, null, null, null, null, null);
    }
}
