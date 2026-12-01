package com.sanem.security.crypto;

import org.junit.jupiter.api.Test;

import java.util.Base64;

import static org.junit.jupiter.api.Assertions.*;

/** RNF12 – configuração da chave e conversão automática dos campos da entidade. */
class DataEncryptionServiceTest {

    private static final String KEY = Base64.getEncoder().encodeToString(new byte[32]);

    @Test
    void naoIniciaSemChave() {
        assertThrows(IllegalStateException.class, () -> new DataEncryptionService(""));
        assertThrows(IllegalStateException.class, () -> new DataEncryptionService("   "));
        assertThrows(IllegalStateException.class, () -> new DataEncryptionService(null));
    }

    @Test
    void converterGravaCifradoELeEmClaro() {
        new DataEncryptionService(KEY);
        EncryptedStringConverter converter = new EncryptedStringConverter();

        String noBanco = converter.convertToDatabaseColumn("87326891010");
        assertTrue(noBanco.startsWith(FieldEncryptor.PREFIX));
        assertEquals("87326891010", converter.convertToEntityAttribute(noBanco));
        assertNull(converter.convertToDatabaseColumn(null));
    }

    @Test
    void indiceDoDocumentoIgnoraMascara() {
        DataEncryptionService service = new DataEncryptionService(KEY);
        assertEquals(service.documentIndex("87326891010"), service.documentIndex("873.268.910-10"));
        assertNull(service.documentIndex(null));
        assertNull(service.documentIndex(""));
    }
}
