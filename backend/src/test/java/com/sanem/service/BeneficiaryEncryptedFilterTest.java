package com.sanem.service;

import com.sanem.model.dto.BeneficiaryFilterDTO;
import com.sanem.model.entity.Beneficiary;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

/**
 * RNF12 – com CPF, telefone e dados socioeconômicos criptografados no banco, as buscas parciais
 * passam a ser feitas em memória sobre os valores já descriptografados.
 */
class BeneficiaryEncryptedFilterTest {

    private static Beneficiary beneficiary(String cpf, String phone, String socio) {
        Beneficiary b = new Beneficiary();
        b.setCpf(cpf);
        b.setPhone(phone);
        b.setSocioeconomicData(socio);
        return b;
    }

    private final Beneficiary marta = beneficiary("87326891010", "11911112222", "Mãe solteira, desempregada");
    private final Beneficiary jose = beneficiary("54676836082", "11922223333", "Idoso, recebe BPC");
    private final List<Beneficiary> todos = List.of(marta, jose);

    private static BeneficiaryFilterDTO filtro(String cpf, String phone, String socio) {
        return new BeneficiaryFilterDTO(null, cpf, phone, socio, null);
    }

    @Test
    void semFiltroDevolveTodos() {
        assertEquals(todos, BeneficiaryService.applyEncryptedFieldFilters(todos, filtro(null, null, null)));
        assertEquals(todos, BeneficiaryService.applyEncryptedFieldFilters(todos, filtro(" ", "", null)));
    }

    @Test
    void filtraPorParteDoCpfComOuSemMascara() {
        assertEquals(List.of(marta), BeneficiaryService.applyEncryptedFieldFilters(todos, filtro("873", null, null)));
        assertEquals(List.of(marta), BeneficiaryService.applyEncryptedFieldFilters(todos, filtro("873.268", null, null)));
    }

    @Test
    void cpfCompletoFicaParaOIndiceCegoNoBanco() {
        // CPF completo é resolvido pelo cpf_hash na consulta SQL, não em memória
        assertEquals(todos, BeneficiaryService.applyEncryptedFieldFilters(todos, filtro("546.768.360-82", null, null)));
    }

    @Test
    void filtraPorTelefoneEDadosSocioeconomicos() {
        assertEquals(List.of(jose), BeneficiaryService.applyEncryptedFieldFilters(todos, filtro(null, "(11) 92222", null)));
        assertEquals(List.of(jose), BeneficiaryService.applyEncryptedFieldFilters(todos, filtro(null, null, "BPC")));
        assertEquals(List.of(), BeneficiaryService.applyEncryptedFieldFilters(todos, filtro("873", null, "bpc")));
    }
}
