package com.sanem;

import com.sanem.model.entity.Category;
import com.sanem.service.InventoryService;
import com.sanem.model.dto.ItemFilterDTO;
import com.sanem.model.dto.ItemFormDTO;
import com.sanem.model.entity.Item;
import com.sanem.mapper.ItemCreateMapper;
import com.sanem.mapper.ItemDTOMapper;
import com.sanem.mapper.ItemUpdateMapper;
import com.sanem.repository.ItemRepository;
import com.sanem.service.ItemService;
import com.sanem.util.QRCodeService;
import com.sanem.service.StockAlertService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.jpa.domain.Specification;

import java.util.Arrays;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ItemServiceTest {

    @Mock
    private ItemRepository itemRepository;

    @Mock
    private ItemCreateMapper itemCreateMapper;

    @Mock
    private ItemDTOMapper itemDTOMapper;

    @Mock
    private ItemUpdateMapper itemUpdateMapper;

    @Mock
    private QRCodeService qrCodeService;

    @Mock
    private InventoryService inventoryService;

    @Mock
    private StockAlertService stockAlertService;

    @InjectMocks
    private ItemService itemService;

    @Test
    @DisplayName("RF16: list com ItemFilterDTO deve consultar repositório passando Specification com filtros")
    void testListWithRF16FilterDTO() {
        ItemFilterDTO filter = new ItemFilterDTO(
                "Camiseta",
                1L,
                100L,
                false,
                1L,
                "Roupas",
                "M",
                "Seminovo",
                "Unissex",
                null,
                null,
                null
        );

        Item item = new Item();
        item.setItemId(1L);
        item.setDescription("Camiseta Algodão");
        item.setSize("M");
        item.setConservationState("Seminovo");
        item.setGender("Unissex");

        when(itemRepository.findAll(any(Specification.class))).thenReturn(List.of(item));

        List<Item> result = itemService.list(filter);

        assertNotNull(result);
        assertEquals(1, result.size());
        assertEquals("Camiseta Algodão", result.get(0).getDescription());
        assertEquals("M", filter.itemSize());
        verify(itemRepository, times(1)).findAll(any(Specification.class));
    }

    @Test
    @DisplayName("Regressao: ItemFilterDTO nao pode ter o campo 'size' (colide com o size da paginacao)")
    void testItemFilterDTONaoDeveTerCampoSize() {
        boolean possuiCampoSize = Arrays.stream(ItemFilterDTO.class.getRecordComponents())
                .anyMatch(component -> "size".equals(component.getName()));

        assertFalse(
                possuiCampoSize,
                "ItemFilterDTO nao pode expor o campo 'size': o Spring preencheria o filtro de tamanho da peca "
                        + "com o 'size' da paginacao (ex.: size=200), fazendo a lista de estoque voltar vazia. "
                        + "Use 'itemSize' para o tamanho do item."
        );

        boolean possuiCampoItemSize = Arrays.stream(ItemFilterDTO.class.getRecordComponents())
                .anyMatch(component -> "itemSize".equals(component.getName()));

        assertTrue(possuiCampoItemSize, "ItemFilterDTO deve expor o tamanho do item como 'itemSize'");
    }

    @Test
    @DisplayName("RF16: createAndSave deve salvar item com atributos completos do RF16")
    void testCreateAndSaveWithRF16Fields() {
        Category category = new Category();
        category.setCategoryId(1L);
        category.setName("Roupas");

        ItemFormDTO formDTO = new ItemFormDTO(
                "Jaqueta de Couro",
                5L,
                "TAG-JAQ-01",
                null,
                1L,
                "G",
                "Usado - Bom estado",
                "Masculino",
                "Casaco",
                "Bom",
                "Medianeira"
        );

        Item itemToSave = new Item();
        itemToSave.setDescription("Jaqueta de Couro");
        itemToSave.setTagCode("TAG-JAQ-01");
        itemToSave.setCategory(category);
        itemToSave.setSize("G");
        itemToSave.setConservationState("Usado - Bom estado");
        itemToSave.setGender("Masculino");
        itemToSave.setStockQuantity(5L);

        when(itemCreateMapper.convert(formDTO)).thenReturn(itemToSave);
        when(itemRepository.save(itemToSave)).thenReturn(itemToSave);

        Item saved = itemService.createAndSave(formDTO);

        assertNotNull(saved);
        assertEquals("Jaqueta de Couro", saved.getDescription());
        assertEquals("G", saved.getSize());
        assertEquals("Usado - Bom estado", saved.getConservationState());
        assertEquals("Masculino", saved.getGender());
        assertEquals(category, saved.getCategory());
        verify(itemRepository).save(itemToSave);
    }
}
